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

type HighlightRepository interface {
	CreateHighlight(context.Context, database.HighlightInput) (database.HighlightRow, error)
	UpdateHighlight(context.Context, string, string, string) (database.HighlightRow, error)
	DeleteHighlight(context.Context, string) error
	MarkHighlightOrphaned(context.Context, string, bool) error
	ListArticleHighlights(context.Context, string) ([]database.HighlightRow, error)
	ListAllHighlights(context.Context, string, *int64, int, int) ([]database.HighlightRow, int64, error)
	ListHighlightsForExport(context.Context) ([]database.HighlightRow, error)
}

type Highlight struct {
	ID             string `json:"id"`
	ArticleID      string `json:"article_id"`
	ArticleTitle   string `json:"article_title"`
	ArticleURL     string `json:"article_url"`
	FeedTitle      string `json:"feed_title"`
	ContentVersion string `json:"content_version"`
	TargetSide     string `json:"target_side"`
	TargetLang     string `json:"target_lang"`
	BlockID        string `json:"block_id"`
	Exact          string `json:"exact"`
	Prefix         string `json:"prefix"`
	Suffix         string `json:"suffix"`
	StartOffset    int64  `json:"start_offset"`
	Color          string `json:"color"`
	Note           string `json:"note"`
	Orphaned       bool   `json:"orphaned"`
	CreatedAt      string `json:"created_at"`
	UpdatedAt      string `json:"updated_at"`
}

type CreateHighlightRequest struct {
	ArticleID      string `json:"article_id"`
	ContentVersion string `json:"content_version,omitempty"`
	TargetSide     string `json:"target_side,omitempty"`
	TargetLang     string `json:"target_lang,omitempty"`
	BlockID        string `json:"block_id,omitempty"`
	Exact          string `json:"exact"`
	Prefix         string `json:"prefix,omitempty"`
	Suffix         string `json:"suffix,omitempty"`
	StartOffset    int64  `json:"start_offset,omitempty"`
	Color          string `json:"color,omitempty"`
	Note           string `json:"note,omitempty"`
}

type UpdateHighlightRequest struct {
	ID    string `json:"id"`
	Color string `json:"color,omitempty"`
	Note  string `json:"note"`
}

type HighlightIDRequest struct {
	ID string `json:"id"`
}

type ListHighlightsRequest struct {
	ArticleID string `json:"article_id,omitempty"`
	Search    string `json:"search,omitempty"`
	SinceDays int    `json:"since_days,omitempty"`
	Limit     int    `json:"limit,omitempty"`
	Offset    int    `json:"offset,omitempty"`
}

type HighlightResult struct {
	OK        bool          `json:"ok"`
	Data      *Highlight    `json:"data,omitempty"`
	Error     *app.AppError `json:"error,omitempty"`
	RequestID string        `json:"request_id"`
}

type HighlightListData struct {
	Items []Highlight `json:"items"`
	Total int64       `json:"total"`
}

type HighlightListResult struct {
	OK        bool               `json:"ok"`
	Data      *HighlightListData `json:"data,omitempty"`
	Error     *app.AppError      `json:"error,omitempty"`
	RequestID string             `json:"request_id"`
}

type ExportHighlightsRequest struct {
	ArticleID string `json:"article_id,omitempty"`
}

type ExportMarkdownData struct {
	Markdown string `json:"markdown"`
	Count    int    `json:"count"`
}

type ExportMarkdownResult struct {
	OK        bool                `json:"ok"`
	Data      *ExportMarkdownData `json:"data,omitempty"`
	Error     *app.AppError       `json:"error,omitempty"`
	RequestID string              `json:"request_id"`
}

func projectHighlight(row database.HighlightRow) Highlight {
	return Highlight{
		ID:             row.ID,
		ArticleID:      row.ArticleID,
		ArticleTitle:   row.ArticleTitle,
		ArticleURL:     row.ArticleURL,
		FeedTitle:      row.FeedTitle,
		ContentVersion: row.ContentVersion,
		TargetSide:     row.TargetSide,
		TargetLang:     row.TargetLang,
		BlockID:        row.BlockID,
		Exact:          row.Exact,
		Prefix:         row.Prefix,
		Suffix:         row.Suffix,
		StartOffset:    row.StartOffset,
		Color:          row.Color,
		Note:           row.Note,
		Orphaned:       row.Orphaned,
		CreatedAt:      time.UnixMilli(row.CreatedAt).UTC().Format(time.RFC3339),
		UpdatedAt:      time.UnixMilli(row.UpdatedAt).UTC().Format(time.RFC3339),
	}
}

func (s *Service) CreateHighlight(ctx context.Context, request CreateHighlightRequest) HighlightResult {
	result := HighlightResult{RequestID: rand.Text()}
	repo, ok := s.repository.(HighlightRepository)
	if !ok || repo == nil {
		result.Error = safeError(errors.New("unavailable"))
		return result
	}
	row, err := repo.CreateHighlight(ctx, database.HighlightInput{
		ArticleID:      request.ArticleID,
		ContentVersion: request.ContentVersion,
		TargetSide:     request.TargetSide,
		TargetLang:     request.TargetLang,
		BlockID:        request.BlockID,
		Exact:          request.Exact,
		Prefix:         request.Prefix,
		Suffix:         request.Suffix,
		StartOffset:    request.StartOffset,
		Color:          request.Color,
		Note:           request.Note,
	})
	if err != nil {
		slog.WarnContext(ctx, "创建文章高亮失败", "component", "library", "article_id", request.ArticleID, "error", err)
		result.Error = safeError(err)
		return result
	}
	slog.InfoContext(ctx, "已创建文章高亮", "component", "library", "highlight_id", row.ID, "article_id", row.ArticleID, "side", row.TargetSide)
	dto := projectHighlight(row)
	result.OK = true
	result.Data = &dto
	return result
}

func (s *Service) UpdateHighlight(ctx context.Context, request UpdateHighlightRequest) HighlightResult {
	result := HighlightResult{RequestID: rand.Text()}
	repo, ok := s.repository.(HighlightRepository)
	if !ok || repo == nil {
		result.Error = safeError(errors.New("unavailable"))
		return result
	}
	row, err := repo.UpdateHighlight(ctx, request.ID, request.Color, request.Note)
	if err != nil {
		result.Error = safeError(err)
		return result
	}
	dto := projectHighlight(row)
	result.OK = true
	result.Data = &dto
	return result
}

func (s *Service) DeleteHighlight(ctx context.Context, request HighlightIDRequest) BatchActionResult {
	result := BatchActionResult{RequestID: rand.Text()}
	repo, ok := s.repository.(HighlightRepository)
	if !ok || repo == nil {
		result.Error = safeError(errors.New("unavailable"))
		return result
	}
	if err := repo.DeleteHighlight(ctx, request.ID); err != nil {
		result.Error = safeError(err)
		return result
	}
	slog.InfoContext(ctx, "已删除文章高亮", "component", "library", "highlight_id", request.ID)
	result.OK = true
	result.Data = &BatchActionData{Affected: 1}
	return result
}

func (s *Service) ListHighlights(ctx context.Context, request ListHighlightsRequest) HighlightListResult {
	result := HighlightListResult{RequestID: rand.Text()}
	repo, ok := s.repository.(HighlightRepository)
	if !ok || repo == nil {
		result.Error = safeError(errors.New("unavailable"))
		return result
	}
	if request.ArticleID != "" {
		rows, err := repo.ListArticleHighlights(ctx, request.ArticleID)
		if err != nil {
			result.Error = safeError(err)
			return result
		}
		items := make([]Highlight, 0, len(rows))
		for _, row := range rows {
			items = append(items, projectHighlight(row))
		}
		result.OK = true
		result.Data = &HighlightListData{Items: items, Total: int64(len(items))}
		return result
	}
	var since *int64
	if request.SinceDays > 0 {
		ms := time.Now().UTC().Add(-time.Duration(request.SinceDays) * 24 * time.Hour).UnixMilli()
		since = &ms
	}
	rows, total, err := repo.ListAllHighlights(ctx, request.Search, since, request.Limit, request.Offset)
	if err != nil {
		result.Error = safeError(err)
		return result
	}
	items := make([]Highlight, 0, len(rows))
	for _, row := range rows {
		items = append(items, projectHighlight(row))
	}
	result.OK = true
	result.Data = &HighlightListData{Items: items, Total: total}
	return result
}

func (s *Service) ExportHighlightsMarkdown(ctx context.Context, request ExportHighlightsRequest) ExportMarkdownResult {
	result := ExportMarkdownResult{RequestID: rand.Text()}
	start := time.Now()
	repo, ok := s.repository.(HighlightRepository)
	if !ok || repo == nil {
		result.Error = safeError(errors.New("unavailable"))
		return result
	}
	var rows []database.HighlightRow
	var err error
	if request.ArticleID != "" {
		rows, err = repo.ListArticleHighlights(ctx, request.ArticleID)
	} else {
		rows, err = repo.ListHighlightsForExport(ctx)
	}
	if err != nil {
		slog.ErrorContext(ctx, "导出高亮笔记失败", "component", "library", "article_id", request.ArticleID, "error", err)
		result.Error = safeError(err)
		return result
	}
	result.OK = true
	result.Data = &ExportMarkdownData{
		Markdown: database.FormatHighlightsMarkdown(rows),
		Count:    len(rows),
	}
	slog.InfoContext(ctx, "高亮笔记已生成 Markdown", "component", "library", "article_id", request.ArticleID, "affected", len(rows), "duration_ms", time.Since(start).Milliseconds())
	return result
}
