// Package articleai evaluates explicitly enabled article intelligence tasks.
package articleai

import (
	"context"
	"database/sql"
	"errors"
	"log/slog"
	"math"
	"strings"
	"time"

	"github.com/coolerks/Fealdhord/internal/ai"
	"github.com/coolerks/Fealdhord/internal/aiconfig"
	"github.com/coolerks/Fealdhord/internal/assessment"
	"github.com/coolerks/Fealdhord/internal/database"
	"github.com/coolerks/Fealdhord/internal/database/sqlc"
)

type Resolver interface {
	ResolveArticleModel(context.Context, string, string, int64, int64) (aiconfig.Model, ai.Model, error)
}

type Service struct {
	store    *database.Store
	resolver Resolver
	gate     chan struct{}
	changed  func()
	pauses   backgroundPauses
}

func New(store *database.Store, resolver Resolver, changed func()) *Service {
	return &Service{store: store, resolver: resolver, gate: make(chan struct{}, 1), changed: changed}
}

type Settings struct {
	Classification        bool             `json:"classification"`
	Featured              bool             `json:"featured"`
	Prompt                string           `json:"prompt"`
	Revision              int64            `json:"revision"`
	RequestsPerHour       int64            `json:"requestsPerHour"`
	TokensPerHour         int64            `json:"tokensPerHour"`
	MinimumImportance     float64          `json:"minimumImportance"`
	MinimumRelevance      float64          `json:"minimumRelevance"`
	AutoTranslate         bool             `json:"autoTranslate"`
	AutoTranslateScope    string           `json:"autoTranslateScope"`
	TranslateOnOpen       bool             `json:"translateOnOpen"`
	TranslationTargetLang string           `json:"translationTargetLang"`
	TranslationPrompt     string           `json:"translationPrompt"`
	TranslationBatchKiB   *int64           `json:"translationBatchKiB,omitempty"`
	TranslationEngine     string           `json:"translationEngine,omitempty"`
	Summary               *SummarySettings `json:"summary,omitempty"`
}

type SummarySettings struct {
	OnOpen       bool  `json:"onOpen"`
	HanLimit     int64 `json:"hanLimit"`
	EnglishLimit int64 `json:"englishLimit"`
}

type Request struct {
	target    string
	force     bool
	profile   string
	ArticleID string `json:"articleId"`
	Task      string `json:"task"`
	Preview   bool   `json:"preview"`
}

type Result struct {
	Evidence   *assessment.Evidence      `json:"evidence,omitempty"`
	Dimensions []float64                 `json:"dimensions,omitempty"`
	Cached     bool                      `json:"cached"`
	Matches    []database.ArticleAIMatch `json:"matches"`
	Scores     database.ArticleAIScores  `json:"scores"`
}

func publicSettings(row sqlc.ArticleAiSetting) Settings {
	scope := row.AutoTranslateScope
	if scope != "full" {
		scope = "summary"
	}
	targetLang := strings.TrimSpace(row.TranslationTargetLang)
	if targetLang == "" {
		targetLang = "zh-CN"
	}
	engine := strings.TrimSpace(row.TranslationEngine)
	if engine == "" {
		engine = "ai"
	}
	return Settings{Classification: row.Classification == 1, Featured: row.Featured == 1, Prompt: row.Prompt, Revision: row.Revision,
		RequestsPerHour: row.RequestsPerHour, TokensPerHour: row.TokensPerHour,
		MinimumImportance: row.MinimumImportance, MinimumRelevance: row.MinimumRelevance,
		AutoTranslate: row.AutoTranslate == 1, AutoTranslateScope: scope,
		TranslateOnOpen: row.TranslateOnOpen == 1, TranslationTargetLang: targetLang,
		TranslationPrompt: row.TranslationPrompt, TranslationBatchKiB: &row.TranslationBatchKib,
		TranslationEngine: engine,
		Summary:           &SummarySettings{OnOpen: row.SummarizeOnOpen == 1, HanLimit: row.SummaryHanLimit, EnglishLimit: row.SummaryEnglishLimit}}
}

func (s *Service) Settings(ctx context.Context) (Settings, error) {
	row, err := s.store.ArticleAISettings(ctx)
	return publicSettings(row), publicError(err)
}

func (s *Service) Save(ctx context.Context, input Settings) (Settings, error) {
	input.Prompt = strings.TrimSpace(input.Prompt)
	input.TranslationPrompt = strings.TrimSpace(input.TranslationPrompt)
	input.TranslationTargetLang = strings.TrimSpace(input.TranslationTargetLang)
	if input.TranslationTargetLang == "" {
		input.TranslationTargetLang = "zh-CN"
	}
	if input.AutoTranslateScope == "" {
		input.AutoTranslateScope = "summary"
	}
	if len(input.Prompt) > 4096 || len(input.TranslationPrompt) > 4096 || len(input.TranslationTargetLang) > 32 ||
		(input.AutoTranslateScope != "summary" && input.AutoTranslateScope != "full") ||
		input.RequestsPerHour < 1 || input.RequestsPerHour > 1000 ||
		input.TokensPerHour < 1000 || input.TokensPerHour > 2000000 ||
		math.IsNaN(input.MinimumImportance) || input.MinimumImportance < 0 || input.MinimumImportance > 1 ||
		math.IsNaN(input.MinimumRelevance) || input.MinimumRelevance < 0 || input.MinimumRelevance > 1 {
		return Settings{}, code("ValidationError")
	}
	var p sqlc.SaveArticleAISettingsParams
	if size := input.TranslationBatchKiB; size != nil {
		if *size < 0 || *size > 1024 {
			return Settings{}, code("ValidationError")
		}
		p.TranslationBatchKib = sql.NullInt64{Int64: *size, Valid: true}
	}
	if engine := strings.TrimSpace(input.TranslationEngine); engine != "" {
		if !validTranslationEngine(engine) {
			return Settings{}, code("ValidationError")
		}
		p.TranslationEngine = sql.NullString{String: engine, Valid: true}
	}
	if summary := input.Summary; summary != nil {
		const maxSafeInteger = 1<<53 - 1
		if summary.HanLimit < 1 || summary.HanLimit > maxSafeInteger || summary.EnglishLimit < 1 || summary.EnglishLimit > maxSafeInteger {
			return Settings{}, code("ValidationError")
		}
		p.SummarizeOnOpen.Valid = true
		if summary.OnOpen {
			p.SummarizeOnOpen.Int64 = 1
		}
		p.SummaryHanLimit = sql.NullInt64{Int64: summary.HanLimit, Valid: true}
		p.SummaryEnglishLimit = sql.NullInt64{Int64: summary.EnglishLimit, Valid: true}
	}
	p.Prompt, p.Revision = input.Prompt, input.Revision
	p.RequestsPerHour, p.TokensPerHour = input.RequestsPerHour, input.TokensPerHour
	p.MinimumImportance, p.MinimumRelevance = input.MinimumImportance, input.MinimumRelevance
	p.AutoTranslateScope = input.AutoTranslateScope
	p.TranslationTargetLang = input.TranslationTargetLang
	p.TranslationPrompt = input.TranslationPrompt
	if input.Classification {
		p.Classification = 1
	}
	if input.Featured {
		p.Featured = 1
	}
	if input.AutoTranslate {
		p.AutoTranslate = 1
	}
	if input.TranslateOnOpen {
		p.TranslateOnOpen = 1
	}
	row, err := s.store.SaveArticleAISettings(ctx, p)
	if err != nil {
		slog.WarnContext(ctx, "保存文章 AI 设置失败", "component", "articleai", "error", publicError(err))
	} else {
		slog.InfoContext(ctx, "已保存文章 AI 设置", "component", "articleai", "classification", input.Classification, "featured", input.Featured, "translation_engine", row.TranslationEngine)
		if s.changed != nil {
			s.changed()
		}
	}
	return publicSettings(row), publicError(err)
}

func validTranslationEngine(engine string) bool {
	switch engine {
	case "ai", "google_free", "google_byok", "microsoft_edge", "microsoft_azure", "alibaba", "caiyun", "baidu", "youdao":
		return true
	default:
		return false
	}
}

func (s *Service) SetTranslationMethod(ctx context.Context, engine, modelID string, revision int64) (Settings, error) {
	if !validTranslationEngine(engine) || (engine == "ai") != (modelID != "") || revision < 0 {
		return Settings{}, code("ValidationError")
	}
	row, err := s.store.SetTranslationMethod(ctx, engine, modelID, revision)
	if err != nil {
		safe := publicError(err)
		slog.WarnContext(ctx, "保存翻译方式失败", "component", "articleai", "engine", engine, "model_id", modelID, "code", safe.Error())
		return Settings{}, safe
	}
	slog.InfoContext(ctx, "已保存翻译方式", "component", "articleai", "engine", engine, "model_id", modelID, "revision", row.Revision)
	if s.changed != nil {
		s.changed()
	}
	return publicSettings(row), nil
}

func (s *Service) Evaluate(ctx context.Context, request Request) (Result, error) {
	return s.runEvaluation(ctx, request, "")
}

func (s *Service) runEvaluation(ctx context.Context, request Request, expectedProvider string) (Result, error) {
	if request.ArticleID == "" || len(request.ArticleID) > 128 {
		return Result{}, code("ValidationError")
	}
	select {
	case s.gate <- struct{}{}:
		defer func() { <-s.gate }()
	default:
		return Result{}, code("Busy")
	}
	return s.evaluate(ctx, request, expectedProvider)
}

func (s *Service) evaluate(ctx context.Context, request Request, expectedProvider string) (result Result, evalErr error) {
	startedAt := time.Now()
	out := Result{Matches: []database.ArticleAIMatch{}}
	snapshot, err := s.store.ArticleAISnapshot(ctx, request.ArticleID, request.Task, request.Preview)
	if err != nil {
		return out, publicError(err)
	}
	if expectedProvider != "" && snapshot.ProviderID != expectedProvider {
		return out, code("Conflict")
	}
	if request.profile != "" && request.profile != snapshot.ProfileKey {
		return out, code("Conflict")
	}
	if !request.Preview && !request.force {
		out.Cached, err = s.store.ArticleAICached(ctx, snapshot)
		if out.Cached || err != nil {
			return out, publicError(err)
		}
	}
	if request.target != "" {
		if request.Task != "classification" {
			return out, code("ValidationError")
		}
		for _, c := range snapshot.Categories {
			if c.ID == request.target {
				snapshot.Target = c.ID
				snapshot.Categories = []sqlc.ArticleAICategoriesRow{c}
				break
			}
		}
		if snapshot.Target == "" {
			return out, code("Conflict")
		}
	}
	if request.Task == "classification" && len(snapshot.Categories) == 0 {
		return out, code("NoCategories")
	}
	// 直接调用（阅读器、桌面单篇和 Agent）也进入进度视图，试跑不改正式状态。
	if !request.Preview && expectedProvider == "" {
		id, claimErr := s.store.ClaimAssessment(ctx, database.ArticleAIWork{ArticleID: request.ArticleID, Profile: snapshot.ProfileKey}, request.Task)
		if claimErr != nil {
			return out, publicError(claimErr)
		}
		defer func() {
			if evalErr == nil {
				return
			}
			reason := "StorageError"
			var failure *ai.ModelError
			if errors.As(evalErr, &failure) {
				reason = failure.Code
			}
			if e := s.store.FinishAssessment(context.WithoutCancel(ctx), id, "failed", reason); e != nil {
				slog.ErrorContext(ctx, "保存单篇评估进度失败", "component", "articleai", "article_id", request.ArticleID, "error", e)
			}
		}()
	}
	model, adapter, err := s.resolver.ResolveArticleModel(ctx, request.Task, snapshot.ModelID, snapshot.ModelRevision, snapshot.ProviderRevision)
	if err != nil {
		return out, err
	}
	groups, err := planEvaluationRequests(snapshot, model)
	if err != nil && model.Metadata.StructuredOutput {
		model.Metadata.StructuredOutput = false
		groups, err = planEvaluationRequests(snapshot, model)
	}
	if err != nil {
		slog.WarnContext(ctx, "文章 AI 请求超过模型上下文预算", "component", "articleai", "article_id", request.ArticleID, "task", request.Task, "model_id", model.ID, "code", "ContextWindowExceeded")
		return out, err
	}
	var input, output sql.NullInt64
	input.Valid, output.Valid = true, true
	for _, group := range groups {
		matches, scores, usage, err := s.evaluateGroup(ctx, request.Preview, snapshot, adapter, group, &out)
		if err != nil {
			slog.WarnContext(ctx, "文章 AI 评估失败", "component", "articleai", "article_id", request.ArticleID, "task", request.Task, "preview", request.Preview, "error", err, "duration_ms", time.Since(startedAt).Milliseconds())
			return out, err
		}
		out.Matches = append(out.Matches, matches...)
		out.Scores = scores
		if usage != nil && usage.InputTokens != nil {
			input.Int64 += int64(*usage.InputTokens)
		} else {
			input.Valid = false
		}
		if usage != nil && usage.OutputTokens != nil {
			output.Int64 += int64(*usage.OutputTokens)
		} else {
			output.Valid = false
		}
	}
	if !request.Preview {
		snapshot.Evidence = out.Evidence
		snapshot.Dimensions = out.Dimensions
		if err := s.store.CommitArticleAI(ctx, snapshot, out.Scores, out.Matches, input, output, time.Now()); err != nil {
			slog.ErrorContext(ctx, "提交文章 AI 评估结果失败", "component", "articleai", "article_id", request.ArticleID, "task", request.Task, "error", err)
			return out, publicError(err)
		}
		if s.changed != nil {
			s.changed()
		}
	}
	slog.InfoContext(ctx, "文章 AI 评估完成", "component", "articleai", "article_id", request.ArticleID, "task", request.Task, "preview", request.Preview, "matches", len(out.Matches), "duration_ms", time.Since(startedAt).Milliseconds())
	return out, nil
}

func (s *Service) evaluateGroup(ctx context.Context, preview bool, snapshot database.ArticleAISnapshot, adapter ai.Model, group evaluationGroup, result *Result) ([]database.ArticleAIMatch, database.ArticleAIScores, *ai.Usage, error) {
	var scores database.ArticleAIScores
	req := group.request
	for attempt := 0; attempt < 2; attempt++ {
		response, err := s.generateEvaluation(ctx, preview, snapshot, adapter, &req)
		if err != nil {
			if attempt > 0 {
				return nil, scores, nil, err
			}
			if req.OutputSchema != nil && ai.RejectedOutputSchema(err) {
				req.OutputSchema = nil
				continue
			}
			retry, _ := ai.IsRetryableError(err)
			if !retry || err.Error() == "RateLimitError" || ctx.Err() != nil {
				return nil, scores, nil, err
			}
			timer := time.NewTimer(300 * time.Millisecond)
			select {
			case <-ctx.Done():
				timer.Stop()
				return nil, scores, nil, publicError(ctx.Err())
			case <-timer.C:
				continue
			}
		}
		matches, parsed, err := parseResult(snapshot.Task, group.categories, response, result)
		if err == nil {
			return matches, parsed, response.Usage, nil
		}
		if response != nil && response.FinishReason == "length" && req.MaxOutputTokens != nil {
			output := min(*req.MaxOutputTokens*2, req.Budget.OutputReserve)
			req.MaxOutputTokens = &output
		}
	}
	return nil, scores, nil, code("InvalidModelOutput")
}

func (s *Service) generateEvaluation(ctx context.Context, preview bool, snapshot database.ArticleAISnapshot, adapter ai.Model, req *ai.ModelRequest) (*ai.ModelResponse, error) {
	countCtx, stopCount := context.WithTimeout(ctx, 10*time.Second)
	estimate, err := ai.FitAndCountInput(countCtx, adapter, req)
	stopCount()
	if err != nil {
		if errors.Is(err, context.Canceled) || errors.Is(err, context.DeadlineExceeded) {
			err = publicError(err)
		}
		return nil, err
	}
	id, err := s.store.StartArticleAIRequest(ctx, snapshot, preview, int64(estimate), time.Now())
	if err != nil {
		return nil, publicError(err)
	}
	callCtx, cancel := context.WithTimeout(ctx, 45*time.Second)
	response, err := adapter.Generate(callCtx, req)
	if callCtx.Err() != nil {
		err = callCtx.Err()
	}
	cancel()
	var input, output sql.NullInt64
	if response != nil && response.Usage != nil {
		if response.Usage.InputTokens != nil {
			input = sql.NullInt64{Int64: int64(*response.Usage.InputTokens), Valid: true}
		}
		if response.Usage.OutputTokens != nil {
			output = sql.NullInt64{Int64: int64(*response.Usage.OutputTokens), Valid: true}
		}
	}
	recordCtx, finishRecord := context.WithTimeout(context.WithoutCancel(ctx), 2*time.Second)
	recordErr := s.store.FinishArticleAIRequest(recordCtx, id, input, output, time.Now())
	finishRecord()
	if recordErr != nil {
		slog.ErrorContext(ctx, "写入文章 AI 请求用量失败", "component", "articleai", "attempt_id", id, "task", snapshot.Task, "error", recordErr)
	}
	if errors.Is(err, context.Canceled) || errors.Is(err, context.DeadlineExceeded) {
		err = publicError(err)
	}
	return response, err
}

func code(value string) error { return &ai.ModelError{Code: value} }

func publicError(err error) error {
	switch {
	case err == nil:
		return nil
	case errors.Is(err, context.Canceled):
		return code("Cancelled")
	case errors.Is(err, context.DeadlineExceeded):
		return code("Timeout")
	case errors.Is(err, database.ErrArticleAIDisabled):
		return code("Disabled")
	case errors.Is(err, database.ErrArticleAIModel):
		return code("ConfigurationError")
	case errors.Is(err, database.ErrArticleAIRequestBudget):
		return code("RequestBudgetExceeded")
	case errors.Is(err, database.ErrArticleAIBudget):
		return code("BudgetExceeded")
	case errors.Is(err, database.ErrArticleAICategories):
		return code("TooManyCategories")
	case errors.Is(err, database.ErrConflict):
		return code("Conflict")
	case errors.Is(err, database.ErrInvalidInput):
		return code("ValidationError")
	case errors.Is(err, database.ErrNotFound):
		return code("NotFound")
	default:
		return code("StorageError")
	}
}
