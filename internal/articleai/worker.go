package articleai

import (
	"context"
	"errors"
	"log/slog"
	"sync"
	"time"

	"github.com/coolerks/Fealdhord/internal/ai"
	"github.com/coolerks/Fealdhord/internal/database"
)

type backgroundPause struct {
	until time.Time
	code  string
}

type backgroundPauses struct {
	mu        sync.Mutex
	budget    backgroundPause
	providers map[string]backgroundPause
}

func (p *backgroundPauses) get(providerID string, now time.Time) backgroundPause {
	p.mu.Lock()
	defer p.mu.Unlock()
	pause := p.providers[providerID]
	if pause.until.Before(p.budget.until) {
		pause = p.budget
	}
	if pause.until.After(now) {
		return pause
	}
	return backgroundPause{}
}

func (p *backgroundPauses) put(providerID string, pause backgroundPause) {
	p.mu.Lock()
	defer p.mu.Unlock()
	if providerID == "" {
		p.budget = pause
		return
	}
	if p.providers == nil {
		p.providers = make(map[string]backgroundPause)
	}
	p.providers[providerID] = pause
}

func (s *Service) Start(ctx context.Context) func() {
	ctx, cancel := context.WithCancel(ctx)
	done := make(chan struct{})
	go func() {
		defer close(done)
		if err := s.store.RecoverAssessments(ctx); err != nil {
			slog.ErrorContext(ctx, "恢复评估队列失败", "component", "articleai", "error", err)
		}
		ticker := time.NewTicker(15 * time.Second)
		defer ticker.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				s.runBackground(ctx, time.Now())
			}
		}
	}()
	return func() { cancel(); <-done }
}

func (s *Service) runBackground(ctx context.Context, now time.Time) {
	for _, task := range []string{"classification", "featured"} {
		if ctx.Err() != nil || s.pauses.get("", now).until.After(now) {
			return
		}
		work, err := s.store.NextArticleAI(ctx, task, now.Add(-database.ArticleAIWindow), now)
		if errors.Is(err, database.ErrArticleAIDisabled) || errors.Is(err, database.ErrArticleAIModel) {
			continue
		}
		if err != nil {
			slog.ErrorContext(ctx, "查询文章 AI 后台任务失败", "component", "articleai", "task", task, "error", err)
			continue
		}
		if work.ArticleID == "" || work.ReadyAt.After(now) || s.pauses.get(work.ProviderID, now).until.After(now) {
			continue
		}

		id, claimErr := s.store.ClaimAssessment(ctx, work, task)
		if claimErr != nil {
			if !errors.Is(claimErr, database.ErrConflict) {
				slog.ErrorContext(ctx, "领取评估失败", "component", "articleai", "error", claimErr)
			}
			continue
		}
		_, err = s.runEvaluation(ctx, Request{ArticleID: work.ArticleID, Task: task, target: work.Target, force: work.ItemID != 0, profile: work.Profile}, work.ProviderID)
		state, reason := "done", ""
		if err != nil {
			state, reason = "failed", "StorageError"
			var cause *ai.ModelError
			if errors.As(err, &cause) {
				reason = cause.Code
			}
			switch reason {
			case "Busy", "BudgetExceeded", "RateLimitError", "AuthenticationError", "CredentialError", "Cancelled", "Disabled":
				state = "queued"
				if work.ItemID == 0 {
					state = "cancelled"
				}
			}
			if ctx.Err() != nil && work.ItemID != 0 {
				state = "queued"
			}
		}
		if e := s.store.FinishAssessment(context.WithoutCancel(ctx), id, state, reason); e != nil {
			slog.ErrorContext(ctx, "保存评估进度失败", "component", "articleai", "error", e)
		}
		var failure *ai.ModelError
		if !errors.As(err, &failure) {
			continue
		}
		finished := time.Now()
		switch failure.Code {
		case "RateLimitError":
			s.pauses.put(work.ProviderID, backgroundPause{finished.Add(max(time.Minute, failure.RetryAfter)), failure.Code})
		case "BudgetExceeded":
			s.pauses.put("", backgroundPause{finished.Add(time.Minute), failure.Code})
		case "AuthenticationError", "CredentialError":
			s.pauses.put(work.ProviderID, backgroundPause{finished.Add(5 * time.Minute), failure.Code})
		case "Busy", "Conflict", "Disabled", "Cancelled", "NotFound":
		default:
			if err := s.store.DeferArticleAI(ctx, work.ArticleID, task, finished.Add(30*time.Minute)); err != nil {
				slog.ErrorContext(ctx, "延期文章 AI 后台任务失败", "component", "articleai", "task", task, "article_id", work.ArticleID, "error", err)
			}
		}
	}
}

type FeaturedStatus struct {
	State   string `json:"state"`
	Code    string `json:"code,omitempty"`
	RetryAt int64  `json:"retryAt,omitempty"`
}

func (s *Service) FeaturedStatus(ctx context.Context) (FeaturedStatus, error) {
	now := time.Now()
	work, err := s.store.NextArticleAI(ctx, "featured", now.Add(-database.ArticleAIWindow), now)
	switch {
	case errors.Is(err, database.ErrArticleAIDisabled):
		return FeaturedStatus{State: "disabled"}, nil
	case errors.Is(err, database.ErrArticleAIModel):
		return FeaturedStatus{State: "unconfigured"}, nil
	case err != nil:
		return FeaturedStatus{}, publicError(err)
	case work.ArticleID == "":
		return FeaturedStatus{State: "ready"}, nil
	}
	pause := s.pauses.get(work.ProviderID, now)
	if work.ReadyAt.After(pause.until) {
		pause = backgroundPause{work.ReadyAt, "ArticleDeferred"}
	}
	if pause.until.After(now) {
		return FeaturedStatus{State: "paused", Code: pause.code, RetryAt: pause.until.UnixMilli()}, nil
	}
	return FeaturedStatus{State: "pending"}, nil
}

type API struct{ service *Service }

func NewAPI(service *Service) *API { return &API{service: service} }

func (a *API) Settings(ctx context.Context) (Settings, error) {
	if a.service == nil {
		return Settings{}, code("StorageError")
	}
	return a.service.Settings(ctx)
}

func (a *API) Save(ctx context.Context, input Settings) (Settings, error) {
	if a.service == nil {
		return Settings{}, code("StorageError")
	}
	return a.service.Save(ctx, input)
}

func (a *API) SetTranslationMethod(ctx context.Context, engine, modelID string, revision int64) (Settings, error) {
	if a.service == nil {
		return Settings{}, code("StorageError")
	}
	return a.service.SetTranslationMethod(ctx, engine, modelID, revision)
}

func (a *API) Evaluate(ctx context.Context, input Request) (Result, error) {
	if a.service == nil {
		return Result{}, code("StorageError")
	}
	return a.service.Evaluate(ctx, input)
}

func (a *API) FeaturedStatus(ctx context.Context) (FeaturedStatus, error) {
	if a.service == nil {
		return FeaturedStatus{}, code("StorageError")
	}
	return a.service.FeaturedStatus(ctx)
}

// FeaturedAssessment reads a stored score without requesting a model.
func (a *API) FeaturedAssessment(ctx context.Context, articleID string) (database.FeaturedAssessment, error) {
	if a.service == nil {
		return database.FeaturedAssessment{}, code("StorageError")
	}
	if articleID == "" || len(articleID) > 128 {
		return database.FeaturedAssessment{}, code("ValidationError")
	}
	assessment, err := a.service.store.FeaturedAssessment(ctx, articleID)
	return assessment, publicError(err)
}
