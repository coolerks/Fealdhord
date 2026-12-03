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

type LifecycleRepository interface {
	ArchiveArticles(context.Context, []string) (int64, error)
	RestoreArticles(context.Context, []string) (int64, error)
	DeleteArticlesPermanently(context.Context, []string) (int64, error)
	ListArchivedArticles(context.Context, string, int, int) ([]database.ArchivedArticleRow, int64, error)
}

type ArticleIDsRequest struct {
	ArticleIDs []string `json:"article_ids"`
}

type BatchActionData struct {
	Affected int64 `json:"affected"`
}

type BatchActionResult struct {
	OK        bool             `json:"ok"`
	Data      *BatchActionData `json:"data,omitempty"`
	Error     *app.AppError    `json:"error,omitempty"`
	RequestID string           `json:"request_id"`
}

type ArchivedListRequest struct {
	Search string `json:"search,omitempty"`
	Limit  int    `json:"limit,omitempty"`
	Offset int    `json:"offset,omitempty"`
}

type ArchivedArticle struct {
	ID         string `json:"id"`
	FeedID     string `json:"feed_id"`
	FeedTitle  string `json:"feed_title"`
	Title      string `json:"title"`
	URL        string `json:"url"`
	Summary    string `json:"summary"`
	SortAt     string `json:"sort_at"`
	ArchivedAt string `json:"archived_at"`
}

type ArchivedPage struct {
	Items []ArchivedArticle `json:"items"`
	Total int64             `json:"total"`
}

type ArchivedListResult struct {
	OK        bool          `json:"ok"`
	Data      *ArchivedPage `json:"data,omitempty"`
	Error     *app.AppError `json:"error,omitempty"`
	RequestID string        `json:"request_id"`
}

func (s *Service) ArchiveArticles(ctx context.Context, request ArticleIDsRequest) BatchActionResult {
	result := BatchActionResult{RequestID: rand.Text()}
	repo, ok := s.repository.(LifecycleRepository)
	if !ok || repo == nil {
		result.Error = safeError(errors.New("unavailable"))
		return result
	}
	if len(request.ArticleIDs) == 0 || len(request.ArticleIDs) > 10000 {
		result.Error = safeError(database.ErrInvalidInput)
		return result
	}
	start := time.Now()
	affected, err := repo.ArchiveArticles(ctx, request.ArticleIDs)
	if err != nil {
		slog.ErrorContext(ctx, "归档文章失败", "component", "library", "requested", len(request.ArticleIDs), "error", err)
		result.Error = safeError(err)
		return result
	}
	slog.InfoContext(ctx, "文章已归档", "component", "library", "requested", len(request.ArticleIDs), "affected", affected, "duration_ms", time.Since(start).Milliseconds())
	result.OK = true
	result.Data = &BatchActionData{Affected: affected}
	return result
}

func (s *Service) RestoreArticles(ctx context.Context, request ArticleIDsRequest) BatchActionResult {
	result := BatchActionResult{RequestID: rand.Text()}
	repo, ok := s.repository.(LifecycleRepository)
	if !ok || repo == nil {
		result.Error = safeError(errors.New("unavailable"))
		return result
	}
	if len(request.ArticleIDs) == 0 || len(request.ArticleIDs) > 10000 {
		result.Error = safeError(database.ErrInvalidInput)
		return result
	}
	start := time.Now()
	affected, err := repo.RestoreArticles(ctx, request.ArticleIDs)
	if err != nil {
		slog.ErrorContext(ctx, "恢复已归档文章失败", "component", "library", "requested", len(request.ArticleIDs), "error", err)
		result.Error = safeError(err)
		return result
	}
	slog.InfoContext(ctx, "已归档文章已恢复", "component", "library", "requested", len(request.ArticleIDs), "affected", affected, "duration_ms", time.Since(start).Milliseconds())
	result.OK = true
	result.Data = &BatchActionData{Affected: affected}
	return result
}

func (s *Service) DeleteArticlesPermanently(ctx context.Context, request ArticleIDsRequest) BatchActionResult {
	result := BatchActionResult{RequestID: rand.Text()}
	repo, ok := s.repository.(LifecycleRepository)
	if !ok || repo == nil {
		result.Error = safeError(errors.New("unavailable"))
		return result
	}
	if len(request.ArticleIDs) == 0 || len(request.ArticleIDs) > 10000 {
		result.Error = safeError(database.ErrInvalidInput)
		return result
	}
	start := time.Now()
	affected, err := repo.DeleteArticlesPermanently(ctx, request.ArticleIDs)
	if err != nil {
		slog.ErrorContext(ctx, "永久删除文章失败", "component", "library", "requested", len(request.ArticleIDs), "error", err)
		result.Error = safeError(err)
		return result
	}
	slog.InfoContext(ctx, "文章已永久删除并写入防复活墓碑", "component", "library", "requested", len(request.ArticleIDs), "affected", affected, "duration_ms", time.Since(start).Milliseconds())
	result.OK = true
	result.Data = &BatchActionData{Affected: affected}
	return result
}

func (s *Service) ListArchivedArticles(ctx context.Context, request ArchivedListRequest) ArchivedListResult {
	result := ArchivedListResult{RequestID: rand.Text()}
	repo, ok := s.repository.(LifecycleRepository)
	if !ok || repo == nil {
		result.Error = safeError(errors.New("unavailable"))
		return result
	}
	rows, total, err := repo.ListArchivedArticles(ctx, request.Search, request.Limit, request.Offset)
	if err != nil {
		result.Error = safeError(err)
		return result
	}
	items := make([]ArchivedArticle, 0, len(rows))
	for _, row := range rows {
		items = append(items, ArchivedArticle{
			ID:         row.ID,
			FeedID:     row.FeedID,
			FeedTitle:  row.FeedTitle,
			Title:      row.Title,
			URL:        row.URL,
			Summary:    row.Summary,
			SortAt:     time.UnixMilli(row.SortAt).UTC().Format(time.RFC3339),
			ArchivedAt: time.UnixMilli(row.ArchivedAt).UTC().Format(time.RFC3339),
		})
	}
	result.OK = true
	result.Data = &ArchivedPage{Items: items, Total: total}
	return result
}
