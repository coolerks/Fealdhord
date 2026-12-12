package articleai

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"strings"
	"time"

	"github.com/coolerks/Fealdhord/internal/ai"
	"github.com/coolerks/Fealdhord/internal/assessment"
)

// 草案无写权限，只有桌面明确执行 ApplyPolicy 才修改配置。
type Proposal struct {
	Policy assessment.Policy `json:"policy"`
	Reason string            `json:"reason"`
}

const draftSchema = `{"type":"object","properties":{"preference":{"type":"string"},"weights":{"type":"array","items":{"type":"integer"}},"minimumScore":{"type":"integer"},"minimumQuality":{"type":"integer"},"reason":{"type":"string"}},"required":["preference","weights","minimumScore","minimumQuality","reason"],"additionalProperties":false}`

func parseProposal(r *ai.ModelResponse) (Proposal, error) {
	invalid := code("InvalidModelOutput")
	if r == nil || r.FinishReason != "stop" || len(r.Message.ToolCalls) > 0 {
		return Proposal{}, invalid
	}
	var text strings.Builder
	for _, b := range r.Message.Content {
		if b.Type != "text" || text.Len()+len(b.Text) > 16384 {
			return Proposal{}, invalid
		}
		text.WriteString(b.Text)
	}
	var v struct {
		Preference                   *string
		Weights                      []*int
		MinimumScore, MinimumQuality *int
		Reason                       string
	}
	decoder := json.NewDecoder(strings.NewReader(text.String()))
	decoder.DisallowUnknownFields()
	if decoder.Decode(&v) != nil || decoder.Decode(new(any)) != io.EOF || v.Preference == nil || v.MinimumScore == nil || v.MinimumQuality == nil || len(v.Weights) != 5 || strings.TrimSpace(v.Reason) == "" || len(v.Reason) > 2048 {
		return Proposal{}, invalid
	}
	p := assessment.Policy{Preference: strings.TrimSpace(*v.Preference), MinimumScore: *v.MinimumScore, MinimumQuality: *v.MinimumQuality}
	for _, w := range v.Weights {
		if w == nil {
			return Proposal{}, invalid
		}
		p.Weights = append(p.Weights, *w)
	}
	if !p.Valid() {
		return Proposal{}, invalid
	}
	return Proposal{Policy: p, Reason: v.Reason}, nil
}

func (a *API) DraftPolicy(ctx context.Context, message string, current assessment.Policy) (Proposal, error) {
	s := a.service
	if s == nil {
		return Proposal{}, code("StorageError")
	}
	message = strings.TrimSpace(message)
	if message == "" || len(message) > 4096 || !current.Valid() {
		return Proposal{}, code("ValidationError")
	}
	select {
	case s.gate <- struct{}{}:
		defer func() { <-s.gate }()
	default:
		return Proposal{}, code("Busy")
	}
	snapshot, err := s.store.ArticleAISnapshot(ctx, "", "featured", true)
	if err != nil {
		return Proposal{}, publicError(err)
	}
	if pause := s.pauses.get(snapshot.ProviderID, time.Now()); pause.code != "" {
		return Proposal{}, code(pause.code)
	}
	model, adapter, err := s.resolver.ResolveArticleModel(ctx, "featured", snapshot.ModelID, snapshot.ModelRevision, snapshot.ProviderRevision)
	if err != nil {
		return Proposal{}, err
	}
	data, _ := json.Marshal(map[string]any{"request": message, "draft": current})
	budget := ai.ContextBudget(model.Metadata)
	output := min(1200, budget.OutputReserve)
	req := ai.ModelRequest{Model: model.Name, Budget: budget, MaxOutputTokens: &output, System: `为用户设计 RSS 精选规则。根据 request 修订 draft，保留未要求更改的偏好。只返回 JSON：preference 为可直接使用的中文阅读偏好，写清关注、降权、明确排除条件，不凭空添加兴趣，通用偏好可为空。weights 按个人相关性、内容质量、实用与启发、领域重要性、信息增量依次给五个非负整数，总和100，第一项小于100（无偏好时自动忽略）。minimumScore 综合门槛、minimumQuality 质量门槛均为0到100的整数，默认75和60。reason 用简短中文解释调整和取舍。不要声称已应用或调用任何工具。`, Messages: []ai.Message{{Role: "user", Content: []ai.ContentBlock{{Type: "text", Text: string(data)}}}}}
	if model.Metadata.StructuredOutput {
		req.OutputSchema = &ai.OutputSchema{Name: "scoring_policy", Schema: json.RawMessage(draftSchema)}
	}
	response, err := s.generateEvaluation(ctx, true, snapshot, adapter, &req)
	if err != nil && req.OutputSchema != nil && ai.RejectedOutputSchema(err) {
		req.OutputSchema = nil
		response, err = s.generateEvaluation(ctx, true, snapshot, adapter, &req)
	}
	if err != nil {
		var e *ai.ModelError
		if errors.As(err, &e) {
			slog.WarnContext(ctx, "生成精选方案失败", "component", "articleai", "code", e.Code)
			return Proposal{}, code(e.Code)
		}
		return Proposal{}, code("GenerationError")
	}
	proposal, err := parseProposal(response)
	if err != nil {
		slog.WarnContext(ctx, "精选方案格式不合法", "component", "articleai", "model_id", model.ID)
		return Proposal{}, err
	}
	slog.InfoContext(ctx, "已生成精选规则草案", "component", "articleai", "model_id", model.ID)
	return proposal, nil
}

func (a *API) ApplyPolicy(ctx context.Context, p assessment.Policy) error {
	if a.service == nil {
		return code("StorageError")
	}
	if err := a.service.store.SavePolicy(ctx, p); err != nil {
		return publicError(err)
	}
	slog.InfoContext(ctx, "已应用精选方案", "component", "articleai", "minimum_score", p.MinimumScore, "minimum_quality", p.MinimumQuality)
	if a.service.changed != nil {
		a.service.changed()
	}
	return nil
}
