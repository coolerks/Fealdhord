package library

import (
	"context"
	"crypto/rand"
	"errors"
	"log/slog"
	"time"

	"github.com/coolerks/Fealdhord/internal/app"
	"github.com/coolerks/Fealdhord/internal/database"
)

type BatchRepository interface {
	PreviewMarkQueryRead(context.Context, database.ArticleQuery, *int64, string) (int64, error)
	MarkQueryRead(context.Context, database.ArticleQuery, *int64, string) ([]string, error)
	BatchSetRead(context.Context, []string, bool) ([]string, error)
	BatchSetFavorite(context.Context, []string, bool) (int64, error)
	ApplyAutoRead(context.Context, database.AutoReadPolicy) (int64, error)
}

type MarkQueryReadRequest struct {
	Query      QueryRequest `json:"query"`
	BeforeDays int          `json:"before_days,omitempty"`
	BeforeISO  string       `json:"before_iso,omitempty"`
	Basis      string       `json:"basis,omitempty"` // "fetched_at" | "sort_at"
	DryRun     bool         `json:"dry_run,omitempty"`
}

type MarkQueryReadData struct {
	Affected   int64    `json:"affected"`
	ArticleIDs []string `json:"article_ids,omitempty"`
	DryRun     bool     `json:"dry_run,omitempty"`
}

type MarkQueryReadResult struct {
	OK        bool               `json:"ok"`
	Data      *MarkQueryReadData `json:"data,omitempty"`
	Error     *app.AppError      `json:"error,omitempty"`
	RequestID string             `json:"request_id"`
}

type BatchReadRequest struct {
	ArticleIDs []string `json:"article_ids"`
	Value      bool     `json:"value"`
}

type BatchReadData struct {
	Affected   int64    `json:"affected"`
	ArticleIDs []string `json:"article_ids"`
}

type BatchReadResult struct {
	OK        bool           `json:"ok"`
	Data      *BatchReadData `json:"data,omitempty"`
	Error     *app.AppError  `json:"error,omitempty"`
	RequestID string         `json:"request_id"`
}

type BatchFavoriteRequest struct {
	ArticleIDs []string `json:"article_ids"`
	Value      bool     `json:"value"`
}

type AutoReadRequest struct {
	Enabled       bool   `json:"enabled"`
	Days          int    `json:"days"`
	Basis         string `json:"basis"`
	SkipFavorites bool   `json:"skip_favorites"`
}

func resolveBeforeCutoff(days int, iso string) (*int64, error) {
	if days < 0 || days > 3650 {
		return nil, database.ErrInvalidInput
	}
	if iso != "" {
		parsed, err := time.Parse(time.RFC3339, iso)
		if err != nil {
			return nil, database.ErrInvalidInput
		}
		ms := parsed.UTC().UnixMilli()
		return &ms, nil
	}
	if days > 0 {
		ms := time.Now().UTC().Add(-time.Duration(days) * 24 * time.Hour).UnixMilli()
		return &ms, nil
	}
	return nil, nil
}

func toDatabaseQuery(req QueryRequest) database.ArticleQuery {
	return database.ArticleQuery{
		Scope:    database.ArticleScope{Kind: req.Scope.Kind, ID: req.Scope.ID},
		Search:   req.Search,
		Read:     req.Read,
		Favorite: req.Favorite,
		Sort:     req.Sort,
		Limit:    req.Limit,
	}
}

func (s *Service) MarkQueryRead(ctx context.Context, request MarkQueryReadRequest) MarkQueryReadResult {
	result := MarkQueryReadResult{RequestID: rand.Text()}
	repo, ok := s.repository.(BatchRepository)
	if !ok || repo == nil {
		result.Error = safeError(errors.New("unavailable"))
		return result
	}
	cutoff, err := resolveBeforeCutoff(request.BeforeDays, request.BeforeISO)
	if err != nil {
		result.Error = safeError(err)
		return result
	}
	basis := request.Basis
	if basis == "" {
		basis = "fetched_at"
	}
	q := toDatabaseQuery(request.Query)
	if request.DryRun {
		count, err := repo.PreviewMarkQueryRead(ctx, q, cutoff, basis)
		if err != nil {
			result.Error = safeError(err)
			return result
		}
		result.OK = true
		result.Data = &MarkQueryReadData{Affected: count, DryRun: true}
		return result
	}
	start := time.Now()
	ids, err := repo.MarkQueryRead(ctx, q, cutoff, basis)
	if err != nil {
		slog.ErrorContext(ctx, "按查询批量标为已读失败", "component", "library", "scope", q.Scope.Kind, "error", err)
		result.Error = safeError(err)
		return result
	}
	slog.InfoContext(ctx, "已按查询批量标为已读", "component", "library", "scope", q.Scope.Kind, "before_days", request.BeforeDays, "affected", len(ids), "duration_ms", time.Since(start).Milliseconds())
	result.OK = true
	result.Data = &MarkQueryReadData{Affected: int64(len(ids)), ArticleIDs: ids}
	return result
}

func (s *Service) BatchSetRead(ctx context.Context, request BatchReadRequest) BatchReadResult {
	result := BatchReadResult{RequestID: rand.Text()}
	repo, ok := s.repository.(BatchRepository)
	if !ok || repo == nil {
		result.Error = safeError(errors.New("unavailable"))
		return result
	}
	if len(request.ArticleIDs) == 0 || len(request.ArticleIDs) > 10000 {
		result.Error = safeError(database.ErrInvalidInput)
		return result
	}
	start := time.Now()
	ids, err := repo.BatchSetRead(ctx, request.ArticleIDs, request.Value)
	if err != nil {
		slog.ErrorContext(ctx, "批量更新已读状态失败", "component", "library", "requested", len(request.ArticleIDs), "value", request.Value, "error", err)
		result.Error = safeError(err)
		return result
	}
	slog.InfoContext(ctx, "已批量更新已读状态", "component", "library", "value", request.Value, "affected", len(ids), "duration_ms", time.Since(start).Milliseconds())
	result.OK = true
	result.Data = &BatchReadData{Affected: int64(len(ids)), ArticleIDs: ids}
	return result
}

func (s *Service) BatchSetFavorite(ctx context.Context, request BatchFavoriteRequest) BatchActionResult {
	result := BatchActionResult{RequestID: rand.Text()}
	repo, ok := s.repository.(BatchRepository)
	if !ok || repo == nil {
		result.Error = safeError(errors.New("unavailable"))
		return result
	}
	if len(request.ArticleIDs) == 0 || len(request.ArticleIDs) > 10000 {
		result.Error = safeError(database.ErrInvalidInput)
		return result
	}
	start := time.Now()
	affected, err := repo.BatchSetFavorite(ctx, request.ArticleIDs, request.Value)
	if err != nil {
		slog.ErrorContext(ctx, "批量更新收藏状态失败", "component", "library", "requested", len(request.ArticleIDs), "value", request.Value, "error", err)
		result.Error = safeError(err)
		return result
	}
	slog.InfoContext(ctx, "已批量更新收藏状态", "component", "library", "value", request.Value, "affected", affected, "duration_ms", time.Since(start).Milliseconds())
	result.OK = true
	result.Data = &BatchActionData{Affected: affected}
	return result
}

func (s *Service) ApplyAutoRead(ctx context.Context, request AutoReadRequest) BatchActionResult {
	result := BatchActionResult{RequestID: rand.Text()}
	affected, err := s.applyAutoRead(ctx, database.AutoReadPolicy{
		Enabled:       request.Enabled,
		Days:          request.Days,
		Basis:         request.Basis,
		SkipFavorites: request.SkipFavorites,
	})
	if err != nil {
		result.Error = safeError(err)
		return result
	}
	result.OK = true
	result.Data = &BatchActionData{Affected: affected}
	return result
}

func (s *Service) applyAutoRead(ctx context.Context, policy database.AutoReadPolicy) (int64, error) {
	repo, ok := s.repository.(BatchRepository)
	if !ok || repo == nil {
		return 0, errors.New("unavailable")
	}
	start := time.Now()
	affected, err := repo.ApplyAutoRead(ctx, policy)
	if err != nil && ctx.Err() == nil {
		slog.ErrorContext(ctx, "执行自动已读失败", "component", "library", "error", err)
	}
	if affected > 0 {
		slog.InfoContext(ctx, "自动已读执行完成", "component", "library", "affected", affected, "duration_ms", time.Since(start).Milliseconds())
	}
	return affected, err
}

// StartAutoRead 在启动、策略变化、刷新结束和常驻定时检查时串行评估策略。
func StartAutoRead(ctx context.Context, service *Service, wake <-chan struct{}, loadPolicy func(context.Context) (database.AutoReadPolicy, bool), changed func()) func() {
	ctx, cancel := context.WithCancel(ctx)
	done := make(chan struct{})
	go func() {
		defer close(done)
		ticker := time.NewTicker(time.Minute)
		defer ticker.Stop()
		for ctx.Err() == nil {
			if policy, ok := loadPolicy(ctx); ok {
				if affected, _ := service.applyAutoRead(ctx, policy); affected > 0 {
					changed()
				}
			}
			select {
			case <-ctx.Done():
				return
			case <-wake:
			case <-ticker.C:
			}
		}
	}()
	return func() {
		cancel()
		<-done
	}
}
