package articleai

import (
	"context"
	"log/slog"
	"time"

	"github.com/coolerks/Fealdhord/internal/assessment"
)

func (a *API) AssessmentOverview(ctx context.Context, f assessment.Filter) (assessment.Overview, error) {
	if a.service == nil {
		return assessment.Overview{}, code("StorageError")
	}
	out, provider, err := a.service.store.AssessmentOverview(ctx, f)
	if p := a.service.pauses.get(provider, time.Now()); p.code != "" && out.Blocked == "" {
		out.Blocked = p.code
		out.RetryAt = p.until.UnixMilli()
	}
	return out, publicError(err)
}

func (a *API) QueueAssessment(ctx context.Context, f assessment.Filter, expected int) (string, error) {
	if a.service == nil {
		return "", code("StorageError")
	}
	id, err := a.service.store.QueueAssessment(ctx, f, expected)
	if err == nil {
		slog.InfoContext(ctx, "创建文章评估任务", "component", "articleai", "batch", id, "task", f.Task, "count", expected)
	}
	return id, publicError(err)
}

func (a *API) ControlAssessment(ctx context.Context, batch, action string) error {
	if a.service == nil {
		return code("StorageError")
	}
	err := a.service.store.ControlAssessment(ctx, batch, action)
	if err == nil {
		slog.InfoContext(ctx, "变更文章评估任务", "component", "articleai", "batch", batch, "action", action)
	}
	return publicError(err)
}

func (a *API) AssessmentRules(ctx context.Context) (assessment.Rules, error) {
	if a.service == nil {
		return assessment.Rules{}, code("StorageError")
	}
	out, err := a.service.store.AssessmentRules(ctx)
	return out, publicError(err)
}

func (a *API) SaveAssessmentRule(ctx context.Context, r assessment.Rule) error {
	if a.service == nil {
		return code("StorageError")
	}
	err := a.service.store.SaveAssessmentRule(ctx, r)
	if err == nil {
		slog.InfoContext(ctx, "更新文章评估规则", "component", "articleai", "category_id", r.ID)
		if a.service.changed != nil {
			a.service.changed()
		}
	}
	return publicError(err)
}

func (a *API) SaveWeights(ctx context.Context, weights []int) error {
	if a.service == nil {
		return code("StorageError")
	}
	err := a.service.store.SaveWeights(ctx, weights)
	if err == nil {
		slog.InfoContext(ctx, "调整精选评分权重", "component", "articleai")
		if a.service.changed != nil {
			a.service.changed()
		}
	}
	return publicError(err)
}

func (a *API) SaveFeedback(ctx context.Context, article, category string, verdict int) error {
	if a.service == nil {
		return code("StorageError")
	}
	err := a.service.store.SaveFeedback(ctx, article, category, verdict)
	if err == nil {
		slog.InfoContext(ctx, "更新评估反馈", "component", "articleai", "article_id", article, "category_id", category)
		if a.service.changed != nil {
			a.service.changed()
		}
	}
	return publicError(err)
}

func (a *API) QueueAssessments(ctx context.Context, plans []assessment.Plan) ([]string, error) {
	if a.service == nil {
		return nil, code("StorageError")
	}
	ids, err := a.service.store.QueueAssessments(ctx, plans)
	if err == nil {
		slog.InfoContext(ctx, "创建联合评估", "component", "articleai", "batches", ids)
	}
	return ids, publicError(err)
}

func (a *API) TrialAssessment(ctx context.Context, id, task, target string) (Result, error) {
	if a.service == nil {
		return Result{}, code("StorageError")
	}
	return a.service.Evaluate(ctx, Request{ArticleID: id, Task: task, Preview: true, target: target})
}
