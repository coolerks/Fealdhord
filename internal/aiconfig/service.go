// Package aiconfig manages local model configuration and credential references.
package aiconfig

import (
	"context"
	"crypto/rand"
	"database/sql"
	"encoding/json"
	"errors"
	"log/slog"
	"net/url"
	"regexp"
	"strings"
	"sync"
	"time"

	"github.com/coolerks/Fealdhord/internal/ai"
	"github.com/coolerks/Fealdhord/internal/database/sqlc"
	"github.com/zalando/go-keyring"
	"modernc.org/sqlite"
	sqlite3 "modernc.org/sqlite/lib"
)

type Service struct {
	db           *sqlc.Queries
	credentials  CredentialStore
	catalog      *ai.CatalogIndex
	credentialMu sync.Mutex
}

func New(db *sqlc.Queries, credentials CredentialStore) *Service {
	return &Service{db: db, credentials: credentials}
}

func (s *Service) SetCatalog(index *ai.CatalogIndex) { s.catalog = index }

type Provider struct {
	ID            string `json:"id"`
	Name          string `json:"name"`
	Protocol      string `json:"protocol"`
	BaseURL       string `json:"baseUrl"`
	Enabled       bool   `json:"enabled"`
	HasCredential bool   `json:"hasCredential"`
	Revision      int64  `json:"revision"`
}

type ProviderInput struct {
	Provider
	APIKey *string `json:"apiKey"` // nil 保留，空字符串清除。
}

type Model struct {
	ID              string           `json:"id"`
	ProviderID      string           `json:"providerId"`
	Name            string           `json:"name"`
	DisplayName     string           `json:"displayName"`
	Enabled         bool             `json:"enabled"`
	Revision        int64            `json:"revision"`
	ReasoningLevels []ReasoningLevel `json:"reasoningLevels"`
	Metadata        ai.Metadata      `json:"metadata,omitzero"`
}

type ReasoningLevel struct {
	Label string `json:"label"`
	Value string `json:"value"`
}

const maxReasoningLevels = 16

var reasoningLevelValue = regexp.MustCompile(`^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$`)

func encodeReasoningLevels(levels []ReasoningLevel) (string, error) {
	if len(levels) > maxReasoningLevels {
		return "", configError("InvalidReasoningLevels")
	}
	normalized := make([]ReasoningLevel, 0, len(levels))
	seen := make(map[string]bool, len(levels))
	for _, level := range levels {
		level.Label = strings.TrimSpace(level.Label)
		level.Value = strings.TrimSpace(level.Value)
		if level.Label == "" || len([]rune(level.Label)) > 32 || !reasoningLevelValue.MatchString(level.Value) || seen[level.Value] {
			return "", configError("InvalidReasoningLevels")
		}
		seen[level.Value] = true
		normalized = append(normalized, level)
	}
	data, err := json.Marshal(normalized)
	return string(data), err
}

type Assignment struct {
	Task    string `json:"task"`
	ModelID string `json:"modelId"`
}

type Snapshot struct {
	Providers   []Provider   `json:"providers"`
	Models      []Model      `json:"models"`
	Assignments []Assignment `json:"assignments"`
}

func publicProvider(row sqlc.AiProvider) Provider {
	return Provider{ID: row.ID, Name: row.Name, Protocol: row.Protocol, BaseURL: row.BaseUrl,
		Enabled: row.Enabled != 0, HasCredential: row.CredentialRef != "", Revision: row.Revision}
}

func publicModel(row sqlc.AiModel) Model {
	levels := []ReasoningLevel{}
	var metadata ai.Metadata
	_ = json.Unmarshal([]byte(row.Metadata), &metadata)
	_ = json.Unmarshal([]byte(row.ReasoningLevels), &levels)
	return Model{ID: row.ID, ProviderID: row.ProviderID, Name: row.Model, DisplayName: row.DisplayName,
		Enabled: row.Enabled != 0, Revision: row.Revision, ReasoningLevels: levels, Metadata: metadata}
}

func (s *Service) modelWithMetadata(row sqlc.AiModel, baseURL string) Model {
	model := publicModel(row)
	model.Metadata = model.Metadata.WithFallback(s.catalog.Match(model.Name))
	if model.Metadata.Brand == "" {
		model.Metadata.Brand = ai.ProviderBrand(baseURL)
	}
	return model
}

func (s *Service) List(ctx context.Context) (Snapshot, error) {
	out := Snapshot{Providers: []Provider{}, Models: []Model{}, Assignments: []Assignment{}}
	providers, err := s.db.ListAIProviders(ctx)
	if err != nil {
		return out, storageError(err)
	}
	models, err := s.db.ListAIModels(ctx)
	if err != nil {
		return out, storageError(err)
	}
	assignments, err := s.db.ListModelAssignments(ctx)
	if err != nil {
		return out, storageError(err)
	}
	bases := make(map[string]string, len(providers))
	for _, row := range providers {
		out.Providers = append(out.Providers, publicProvider(row))
		bases[row.ID] = row.BaseUrl
	}
	for _, row := range models {
		out.Models = append(out.Models, s.modelWithMetadata(row, bases[row.ProviderID]))
	}
	for _, row := range assignments {
		out.Assignments = append(out.Assignments, Assignment{Task: row.TaskType, ModelID: row.ModelID})
	}
	return out, nil
}

func endpoint(base string) (*url.URL, error) {
	u, err := url.Parse(strings.TrimSpace(base))
	if err != nil || u.Hostname() == "" || (u.Scheme != "http" && u.Scheme != "https") ||
		u.User != nil || u.Fragment != "" || u.ForceQuery || u.RawQuery != "" {
		return nil, configError("ValidationError")
	}
	return u, nil
}

func (s *Service) SaveProvider(ctx context.Context, input ProviderInput) (Provider, error) {
	input.Name = strings.TrimSpace(input.Name)
	u, err := endpoint(input.BaseURL)
	if err != nil || input.Name == "" || len(input.Name) > 200 ||
		(input.APIKey != nil && (len(*input.APIKey) > 2048 || strings.ContainsAny(*input.APIKey, "\r\n\x00"))) {
		return Provider{}, configError("ValidationError")
	}
	switch input.Protocol {
	case "chat_completions", "responses", "messages":
	default:
		return Provider{}, configError("ValidationError")
	}
	if u.Path == "" || u.Path == "/" {
		u.Path = "/v1"
	}
	s.credentialMu.Lock()
	defer s.credentialMu.Unlock()
	var previous sqlc.AiProvider
	if input.ID != "" {
		previous, err = s.db.GetAIProvider(ctx, input.ID)
		if err != nil {
			return Provider{}, conflictError(err)
		}
		if previous.Revision != input.Revision {
			return Provider{}, configError("Conflict")
		}
		old, err := endpoint(previous.BaseUrl)
		if err != nil {
			return Provider{}, err
		}
		if previous.CredentialRef != "" && input.APIKey == nil &&
			(old.Scheme != u.Scheme || !strings.EqualFold(old.Host, u.Host) || previous.Protocol != input.Protocol) {
			return Provider{}, configError("CredentialRequired")
		}
	}

	ref := previous.CredentialRef
	if input.APIKey != nil {
		ref = ""
		if *input.APIKey != "" {
			ref = rand.Text()
			if s.credentials.Set(ref, *input.APIKey) != nil {
				slog.ErrorContext(ctx, "保存 AI 服务凭据失败", "component", "aiconfig", "provider_id", input.ID, "code", "CredentialError")
				return Provider{}, configError("CredentialError")
			}
		}
	}
	now := time.Now().UTC().UnixMilli()
	var row sqlc.AiProvider
	if input.ID == "" {
		row, err = s.db.CreateAIProvider(ctx, sqlc.CreateAIProviderParams{ID: rand.Text(), Name: input.Name, Protocol: input.Protocol,
			BaseUrl: u.String(), CredentialRef: ref, Enabled: flag(input.Enabled), CreatedAt: now, UpdatedAt: now})
	} else {
		row, err = s.db.UpdateAIProvider(ctx, sqlc.UpdateAIProviderParams{ID: input.ID, Revision: input.Revision, Name: input.Name, Protocol: input.Protocol,
			BaseUrl: u.String(), CredentialRef: ref, Enabled: flag(input.Enabled), UpdatedAt: now})
	}
	if err != nil {
		if ref != "" && ref != previous.CredentialRef {
			s.deleteProviderCredential(ctx, input.ID, ref)
		}
		return Provider{}, logConfigWriteError(ctx, "保存 AI 服务失败", "provider_id", input.ID, conflictError(err))
	}
	if previous.CredentialRef != "" && previous.CredentialRef != ref {
		s.deleteProviderCredential(ctx, row.ID, previous.CredentialRef)
	}
	slog.InfoContext(ctx, "已保存 AI 服务", "component", "aiconfig", "provider_id", row.ID, "enabled", row.Enabled != 0, "protocol", row.Protocol, "revision", row.Revision)
	return publicProvider(row), nil
}

func (s *Service) deleteProviderCredential(ctx context.Context, providerID, ref string) {
	if err := s.credentials.Delete(ref); err != nil && !errors.Is(err, keyring.ErrNotFound) {
		slog.ErrorContext(ctx, "清理 AI 服务凭据失败", "component", "aiconfig", "provider_id", providerID, "code", "CredentialError")
	}
}

func logConfigWriteError(ctx context.Context, message, idKey, id string, err error) error {
	code := err.Error()
	level := slog.LevelWarn
	switch code {
	case "StorageError":
		level = slog.LevelError
	case "Cancelled":
		level = slog.LevelDebug
	}
	slog.Log(ctx, level, message, "component", "aiconfig", idKey, id, "code", code)
	return err
}

func (s *Service) DeleteProvider(ctx context.Context, id string, revision int64) error {
	s.credentialMu.Lock()
	defer s.credentialMu.Unlock()
	row, err := s.db.GetAIProvider(ctx, id)
	if err != nil {
		return conflictError(err)
	}
	count, err := s.db.DeleteAIProvider(ctx, sqlc.DeleteAIProviderParams{ID: id, Revision: revision})
	if err != nil {
		return logConfigWriteError(ctx, "删除 AI 服务失败", "provider_id", id, storageError(err))
	}
	if count != 1 {
		return logConfigWriteError(ctx, "删除 AI 服务失败", "provider_id", id, configError("Conflict"))
	}
	if row.CredentialRef != "" {
		s.deleteProviderCredential(ctx, id, row.CredentialRef)
	}
	slog.InfoContext(ctx, "已删除 AI 服务", "component", "aiconfig", "provider_id", id, "revision", revision)
	return nil
}

func (s *Service) SaveModel(ctx context.Context, input Model) (Model, error) {
	input.Name, input.DisplayName = strings.TrimSpace(input.Name), strings.TrimSpace(input.DisplayName)
	if input.ProviderID == "" || input.Name == "" || len(input.Name) > 300 || len(input.DisplayName) > 200 {
		return Model{}, configError("ValidationError")
	}
	if input.DisplayName == "" {
		input.DisplayName = input.Name
	}
	levels, err := encodeReasoningLevels(input.ReasoningLevels)
	if err != nil {
		return Model{}, err
	}
	if input.Metadata.Context < 0 || input.Metadata.Context > 10_000_000 || input.Metadata.InputLimit < 0 || input.Metadata.InputLimit > 10_000_000 ||
		input.Metadata.OutputLimit < 0 || input.Metadata.OutputLimit > 10_000_000 || (input.Metadata.Context > 0 && max(input.Metadata.InputLimit, input.Metadata.OutputLimit) > input.Metadata.Context) {
		return Model{}, configError("ValidationError")
	}
	metadata, err := json.Marshal(input.Metadata)
	if err != nil || len(metadata) > 4096 {
		return Model{}, configError("ValidationError")
	}
	now := time.Now().UTC().UnixMilli()
	var row sqlc.AiModel
	if input.ID == "" {
		row, err = s.db.CreateAIModel(ctx, sqlc.CreateAIModelParams{ID: rand.Text(), ProviderID: input.ProviderID,
			Model: input.Name, DisplayName: input.DisplayName, Enabled: flag(input.Enabled), CreatedAt: now, UpdatedAt: now, ReasoningLevels: levels, Metadata: string(metadata)})
	} else {
		row, err = s.db.UpdateAIModel(ctx, sqlc.UpdateAIModelParams{ID: input.ID, ProviderID: input.ProviderID, Revision: input.Revision,
			Model: input.Name, DisplayName: input.DisplayName, Enabled: flag(input.Enabled), UpdatedAt: now, ReasoningLevels: levels, Metadata: string(metadata)})
	}
	if err != nil {
		return Model{}, logConfigWriteError(ctx, "保存 AI 模型失败", "model_id", input.ID, conflictError(err))
	}
	slog.InfoContext(ctx, "已保存 AI 模型", "component", "aiconfig", "provider_id", row.ProviderID, "model_id", row.ID, "enabled", row.Enabled != 0, "revision", row.Revision)
	return publicModel(row), nil
}

func (s *Service) DeleteModel(ctx context.Context, id string, revision int64) error {
	count, err := s.db.DeleteAIModel(ctx, sqlc.DeleteAIModelParams{ID: id, Revision: revision})
	if err != nil {
		return logConfigWriteError(ctx, "删除 AI 模型失败", "model_id", id, storageError(err))
	}
	if count != 1 {
		return logConfigWriteError(ctx, "删除 AI 模型失败", "model_id", id, configError("Conflict"))
	}
	slog.InfoContext(ctx, "已删除 AI 模型", "component", "aiconfig", "model_id", id, "revision", revision)
	return nil
}

func (s *Service) Assign(ctx context.Context, task, modelID string) error {
	switch task {
	case "chat", "classification", "summary", "translation", "featured", "overview":
	default:
		return configError("ValidationError")
	}
	if modelID == "" {
		if err := s.db.ClearModelAssignment(ctx, task); err != nil {
			slog.ErrorContext(ctx, "清除模型用途分配失败", "component", "aiconfig", "task", task, "error", err)
			return storageError(err)
		}
		slog.InfoContext(ctx, "已清除模型用途分配", "component", "aiconfig", "task", task)
		return nil
	}
	count, err := s.db.SetModelAssignment(ctx, sqlc.SetModelAssignmentParams{TaskType: task, ModelID: modelID})
	if err != nil {
		slog.ErrorContext(ctx, "设置模型用途分配失败", "component", "aiconfig", "task", task, "model_id", modelID, "error", err)
		return storageError(err)
	}
	if count != 1 {
		slog.WarnContext(ctx, "模型用途分配目标不可用", "component", "aiconfig", "task", task, "model_id", modelID)
		return configError("ConfigurationError")
	}
	slog.InfoContext(ctx, "已更新模型用途分配", "component", "aiconfig", "task", task, "model_id", modelID)
	return nil
}

func (s *Service) AssignedModel(ctx context.Context, task string) (Model, error) {
	row, err := s.db.ResolveModelAssignment(ctx, task)
	if errors.Is(err, sql.ErrNoRows) {
		return Model{}, configError("ConfigurationError")
	}
	if err != nil {
		return Model{}, storageError(err)
	}
	return s.modelWithMetadata(row.AiModel, row.AiProvider.BaseUrl), nil
}

func (s *Service) Resolve(ctx context.Context, task string) (Model, ai.Model, error) {
	if task == "overview" {
		// 只有未分配时才沿用摘要模型，已停用的分配仍应报错。
		assignments, err := s.db.ListModelAssignments(ctx)
		if err != nil {
			return Model{}, nil, storageError(err)
		}
		task = "summary"
		for _, item := range assignments {
			if item.TaskType == "overview" {
				task = "overview"
				break
			}
		}
	}
	return s.resolve(ctx, task, "", 0, 0)
}

func (s *Service) ResolveArticleModel(ctx context.Context, task, id string, modelRevision, providerRevision int64) (Model, ai.Model, error) {
	return s.resolve(ctx, task, id, modelRevision, providerRevision)
}

func (s *Service) resolve(ctx context.Context, task, id string, modelRevision, providerRevision int64) (Model, ai.Model, error) {
	s.credentialMu.Lock()
	defer s.credentialMu.Unlock()
	row, err := s.db.ResolveModelAssignment(ctx, task)
	if errors.Is(err, sql.ErrNoRows) {
		return Model{}, nil, configError("ConfigurationError")
	}
	if err != nil {
		return Model{}, nil, storageError(err)
	}
	if id != "" && (row.AiModel.ID != id || row.AiModel.Revision != modelRevision || row.AiProvider.Revision != providerRevision) {
		return Model{}, nil, configError("Conflict")
	}
	return s.adapter(row.AiProvider, row.AiModel)
}

func (s *Service) TestConnection(ctx context.Context, modelID string) error {
	start := time.Now()
	model, adapter, err := s.ResolveEnabledModel(ctx, modelID)
	if err != nil {
		slog.WarnContext(ctx, "AI 模型连通性测试解析失败", "component", "aiconfig", "model_id", modelID, "error", err)
		return err
	}
	limit := 32
	ctx, cancel := context.WithTimeout(ctx, 20*time.Second)
	defer cancel()
	_, err = adapter.Generate(ctx, &ai.ModelRequest{Model: model.Name, MaxOutputTokens: &limit, Messages: []ai.Message{{Role: "user", Content: []ai.ContentBlock{{Type: "text", Text: "Reply OK."}}}}})
	if err != nil {
		slog.WarnContext(ctx, "AI 模型连通性测试失败", "component", "aiconfig", "model_id", modelID, "model", model.Name, "error", err, "duration_ms", time.Since(start).Milliseconds())
		return err
	}
	slog.InfoContext(ctx, "AI 模型连通性测试成功", "component", "aiconfig", "model_id", modelID, "model", model.Name, "duration_ms", time.Since(start).Milliseconds())
	return nil
}

func (s *Service) ResolveEnabledModel(ctx context.Context, id string) (Model, ai.Model, error) {
	s.credentialMu.Lock()
	defer s.credentialMu.Unlock()
	row, err := s.db.GetEnabledAIModel(ctx, id)
	if errors.Is(err, sql.ErrNoRows) {
		return Model{}, nil, configError("ConfigurationError")
	}
	if err != nil {
		return Model{}, nil, storageError(err)
	}
	return s.adapter(row.AiProvider, row.AiModel)
}

func (s *Service) adapter(p sqlc.AiProvider, model sqlc.AiModel) (Model, ai.Model, error) {
	key, err := s.providerKey(p)
	if err != nil {
		return Model{}, nil, err
	}
	var adapter ai.Model
	switch p.Protocol {
	case "chat_completions":
		adapter, err = ai.NewChatCompletions(p.BaseUrl, key, nil)
	case "responses":
		adapter, err = ai.NewResponses(p.BaseUrl, key, nil)
	case "messages":
		adapter, err = ai.NewMessages(p.BaseUrl, key, nil)
	default:
		err = configError("ConfigurationError")
	}
	return s.modelWithMetadata(model, p.BaseUrl), adapter, err
}

// providerKey requires credentialMu while reading a saved provider.
func (s *Service) providerKey(p sqlc.AiProvider) (string, error) {
	if p.CredentialRef == "" {
		return "", nil
	}
	key, err := s.credentials.Get(p.CredentialRef)
	if err != nil {
		return "", configError("CredentialError")
	}
	return key, nil
}

func configError(code string) error { return &ai.ModelError{Code: code} }

func conflictError(err error) error {
	var sqliteErr *sqlite.Error
	if errors.Is(err, sql.ErrNoRows) || (errors.As(err, &sqliteErr) && sqliteErr.Code() == sqlite3.SQLITE_CONSTRAINT_UNIQUE) {
		return configError("Conflict")
	}
	if errors.As(err, &sqliteErr) && sqliteErr.Code() == sqlite3.SQLITE_CONSTRAINT_FOREIGNKEY {
		return configError("ConfigurationError")
	}
	return storageError(err)
}

func storageError(err error) error {
	switch {
	case errors.Is(err, context.Canceled):
		return configError("Cancelled")
	case errors.Is(err, context.DeadlineExceeded):
		return configError("Timeout")
	default:
		return configError("StorageError")
	}
}

func flag(enabled bool) int64 {
	if enabled {
		return 1
	}
	return 0
}
