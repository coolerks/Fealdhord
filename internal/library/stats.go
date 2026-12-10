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

type StatsRepository interface {
	RecordReadingHeartbeat(context.Context, string, string, int64, time.Time, time.Time) (database.ReadingHeartbeatResult, error)
	GetReadingStats(context.Context, database.ReadingStatsFilter) (database.ReadingStatsSnapshot, error)
	GetReadingDayDetail(context.Context, string) (database.ReadingDayDetail, error)
	ResetReadingStats(context.Context) error
	ArticleUpdateStats(context.Context, database.ArticleStatsQuery) (database.ArticleStatsSnapshot, error)
}

type ArticleStatsResponse struct {
	OK        bool                           `json:"ok"`
	Data      *database.ArticleStatsSnapshot `json:"data,omitempty"`
	Error     *app.AppError                  `json:"error,omitempty"`
	RequestID string                         `json:"request_id"`
}

type RecordReadingHeartbeatRequest struct {
	SessionID        string `json:"session_id"`
	ArticleID        string `json:"article_id"`
	DeltaSeconds     int64  `json:"delta_seconds"`
	SessionStartedAt int64  `json:"session_started_at"`
	ObservedAt       int64  `json:"observed_at"`
}

type ReadingHeartbeatResponse struct {
	OK        bool                             `json:"ok"`
	Data      *database.ReadingHeartbeatResult `json:"data,omitempty"`
	Error     *app.AppError                    `json:"error,omitempty"`
	RequestID string                           `json:"request_id"`
}

type GetReadingStatsRequest struct {
	Range       string `json:"range"`
	HeatmapYear int    `json:"heatmap_year"`
}

type ReadingStatsResponse struct {
	OK        bool                           `json:"ok"`
	Data      *database.ReadingStatsSnapshot `json:"data,omitempty"`
	Error     *app.AppError                  `json:"error,omitempty"`
	RequestID string                         `json:"request_id"`
}

type GetReadingDayDetailRequest struct {
	DayKey string `json:"day_key"`
}

type ReadingDayDetailResponse struct {
	OK        bool                       `json:"ok"`
	Data      *database.ReadingDayDetail `json:"data,omitempty"`
	Error     *app.AppError              `json:"error,omitempty"`
	RequestID string                     `json:"request_id"`
}

type ResetReadingStatsResponse struct {
	OK        bool          `json:"ok"`
	Error     *app.AppError `json:"error,omitempty"`
	RequestID string        `json:"request_id"`
}

func (s *Service) statsRepository() (StatsRepository, error) {
	repo, ok := s.repository.(StatsRepository)
	if !ok {
		return nil, errors.New("stats repository not available")
	}
	return repo, nil
}

// RecordReadingHeartbeat 记录一次阅读器活跃心跳。
func (s *Service) RecordReadingHeartbeat(ctx context.Context, req RecordReadingHeartbeatRequest) ReadingHeartbeatResponse {
	id := rand.Text()
	repo, err := s.statsRepository()
	if err != nil {
		return ReadingHeartbeatResponse{OK: false, Error: safeError(err), RequestID: id}
	}
	if req.SessionStartedAt <= 0 || req.ObservedAt < req.SessionStartedAt || req.ObservedAt > time.Now().Add(2*time.Second).UnixMilli() {
		return ReadingHeartbeatResponse{OK: false, Error: safeError(database.ErrInvalidInput), RequestID: id}
	}
	res, err := repo.RecordReadingHeartbeat(ctx, req.SessionID, req.ArticleID, req.DeltaSeconds,
		time.UnixMilli(req.SessionStartedAt), time.UnixMilli(req.ObservedAt))
	if err != nil {
		if !errors.Is(err, database.ErrNotFound) {
			slog.WarnContext(ctx, "记录阅读心跳失败", "component", "stats", "article_id", req.ArticleID, "error", err)
		}
		return ReadingHeartbeatResponse{OK: false, Error: safeError(err), RequestID: id}
	}
	slog.DebugContext(ctx, "已记录阅读心跳",
		"component", "stats",
		"article_id", req.ArticleID,
		"duration_seconds", res.DurationSeconds,
		"is_reread", res.IsReread,
	)
	return ReadingHeartbeatResponse{OK: true, Data: &res, RequestID: id}
}

// GetReadingStats 返回阅读总览、热力图、分类/订阅/重读排行及 AI 使用统计。
func (s *Service) GetReadingStats(ctx context.Context, req GetReadingStatsRequest) ReadingStatsResponse {
	id := rand.Text()
	start := time.Now()
	repo, err := s.statsRepository()
	if err != nil {
		return ReadingStatsResponse{OK: false, Error: safeError(err), RequestID: id}
	}
	snap, err := repo.GetReadingStats(ctx, database.ReadingStatsFilter{
		Range:       req.Range,
		HeatmapYear: req.HeatmapYear,
		Now:         time.Now(),
	})
	if err != nil {
		slog.ErrorContext(ctx, "查询阅读统计失败", "component", "stats", "range", req.Range, "error", err)
		return ReadingStatsResponse{OK: false, Error: safeError(err), RequestID: id}
	}
	slog.DebugContext(ctx, "读取统计完成",
		"component", "stats",
		"range", snap.Range,
		"heatmap_year", snap.HeatmapYear,
		"duration_ms", time.Since(start).Milliseconds(),
	)
	return ReadingStatsResponse{OK: true, Data: &snap, RequestID: id}
}

// GetReadingDayDetail 返回某一天的阅读明细。
func (s *Service) GetReadingDayDetail(ctx context.Context, req GetReadingDayDetailRequest) ReadingDayDetailResponse {
	id := rand.Text()
	repo, err := s.statsRepository()
	if err != nil {
		return ReadingDayDetailResponse{OK: false, Error: safeError(err), RequestID: id}
	}
	detail, err := repo.GetReadingDayDetail(ctx, req.DayKey)
	if err != nil {
		slog.WarnContext(ctx, "读取单日统计失败", "component", "stats", "day_key", req.DayKey, "error", err)
		return ReadingDayDetailResponse{OK: false, Error: safeError(err), RequestID: id}
	}
	return ReadingDayDetailResponse{OK: true, Data: &detail, RequestID: id}
}

// ResetReadingStats 清空阅读时长与重读统计会话。
func (s *Service) ResetReadingStats(ctx context.Context) ResetReadingStatsResponse {
	id := rand.Text()
	repo, err := s.statsRepository()
	if err != nil {
		return ResetReadingStatsResponse{OK: false, Error: safeError(err), RequestID: id}
	}
	if err := repo.ResetReadingStats(ctx); err != nil {
		slog.ErrorContext(ctx, "重置阅读统计失败", "component", "stats", "error", err)
		return ResetReadingStatsResponse{OK: false, Error: safeError(err), RequestID: id}
	}
	slog.InfoContext(ctx, "已重置阅读统计数据", "component", "stats")
	return ResetReadingStatsResponse{OK: true, RequestID: id}
}

// GetArticleStats 返回文章库的按日更新频次、订阅源与分类分布统计。
func (s *Service) GetArticleStats(ctx context.Context, req database.ArticleStatsQuery) ArticleStatsResponse {
	id := rand.Text()
	start := time.Now()
	repo, err := s.statsRepository()
	if err != nil {
		return ArticleStatsResponse{OK: false, Error: safeError(err), RequestID: id}
	}
	snap, err := repo.ArticleUpdateStats(ctx, req)
	if err != nil {
		if !errors.Is(err, database.ErrInvalidInput) {
			slog.ErrorContext(ctx, "查询文章更新频次统计失败", "component", "stats", "scope", req.Scope.Kind, "error", err)
		}
		return ArticleStatsResponse{OK: false, Error: safeError(err), RequestID: id}
	}
	slog.DebugContext(ctx, "文章更新频次统计完成",
		"component", "stats",
		"scope", snap.Scope.Kind,
		"in_range", snap.InRange,
		"days", len(snap.Daily),
		"duration_ms", time.Since(start).Milliseconds(),
	)
	return ArticleStatsResponse{OK: true, Data: &snap, RequestID: id}
}
