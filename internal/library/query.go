package library

import (
	"context"
	"crypto/rand"
	"errors"
	"log/slog"
	"strings"
	"time"
	"unicode"
	"unicode/utf16"

	"github.com/coolerks/Fealdhord/internal/app"
	"github.com/coolerks/Fealdhord/internal/database"
	"github.com/coolerks/Fealdhord/internal/database/sqlc"
)

type QueryRequest = database.ArticleQuery

type queryRepository interface {
	QueryArticles(context.Context, database.ArticleQuery) (database.QueryPage, error)
}

type articleMetadataRepository interface {
	ArticleMetadata(context.Context, string) (sqlc.ListArticlesRow, error)
}

type ArticleMetadataResult struct {
	OK        bool          `json:"ok"`
	Data      *Article      `json:"data,omitempty"`
	Error     *app.AppError `json:"error,omitempty"`
	RequestID string        `json:"request_id"`
}

// GetArticleMetadata 按 ID 读取阅读器所需的有界元数据。
func (s *Service) GetArticleMetadata(ctx context.Context, request IDRequest) ArticleMetadataResult {
	result := ArticleMetadataResult{RequestID: rand.Text()}
	if request.ArticleID == "" || len(request.ArticleID) > 256 {
		result.Error = safeError(database.ErrInvalidInput)
		return result
	}
	repo, ok := s.repository.(articleMetadataRepository)
	if !ok {
		result.Error = safeError(database.ErrInvalidInput)
		return result
	}
	row, err := repo.ArticleMetadata(ctx, request.ArticleID)
	if err != nil {
		if !errors.Is(err, database.ErrNotFound) {
			slog.ErrorContext(ctx, "读取文章元数据失败", "component", "library", "article_id", request.ArticleID, "error", err)
		}
		result.Error = safeError(err)
		return result
	}
	items := []Article{projectArticle(row, s.coverAllowed == nil || s.coverAllowed(ctx))}
	s.attachTranslations(ctx, items)
	result.OK, result.Data = true, &items[0]
	return result
}

type translationSummaryRepository interface {
	ArticleTranslationSummaries(context.Context, []string) (map[string]database.ArticleTranslationSummary, error)
}

func (s *Service) attachTranslations(ctx context.Context, items []Article) {
	if len(items) == 0 {
		return
	}
	repo, ok := s.repository.(translationSummaryRepository)
	if !ok {
		return
	}
	ids := make([]string, len(items))
	for i := range items {
		ids[i] = items[i].ID
	}
	summaries, err := repo.ArticleTranslationSummaries(ctx, ids)
	if err != nil || len(summaries) == 0 {
		return
	}
	for i := range items {
		if tr, exists := summaries[items[i].ID]; exists {
			items[i].TranslatedTitle = tr.Title
			items[i].TranslatedSummary = tr.Summary
		}
	}
}

func projectArticle(row sqlc.ListArticlesRow, covers bool) Article {
	article := Article{Revision: row.Revision, ID: row.ID, FeedID: row.FeedID, URL: row.Url, Title: row.Title, FeedTitle: row.FeedTitle, Summary: row.Summary, SortAt: time.UnixMilli(row.SortAt).UTC().Format(time.RFC3339Nano), IsRead: row.IsRead == 1, IsFavorite: row.IsFavorite == 1, TitleMatches: []TextRange{}}
	if covers && row.CoverUrl.Valid && strings.HasPrefix(row.CoverUrl.String, "/media/") {
		cover := &Cover{URL: row.CoverUrl.String, Alt: row.CoverAlt.String}
		if row.CoverWidth.Valid && row.CoverWidth.Int64 > 0 {
			value := row.CoverWidth.Int64
			cover.Width = &value
		}
		if row.CoverHeight.Valid && row.CoverHeight.Int64 > 0 {
			value := row.CoverHeight.Int64
			cover.Height = &value
		}
		article.Cover = cover
	}
	return article
}

// titleMatches 返回 UTF-16 偏移，对应 JavaScript slice；从纯文本生成，绝不注入 snippet HTML。
func titleMatches(title, search string) []TextRange {
	runes := []rune(title)
	matched := make([]bool, len(runes))
	for _, term := range database.SearchTerms(search) {
		needle := []rune(term)
		for start := 0; start+len(needle) <= len(runes); start++ {
			found := true
			for index, r := range needle {
				if unicode.ToLower(runes[start+index]) != r {
					found = false
					break
				}
			}
			if found {
				for index := range needle {
					matched[start+index] = true
				}
			}
		}
	}
	result := []TextRange{}
	offset := 0
	for i := 0; i < len(runes); {
		if !matched[i] {
			offset += len(utf16.Encode(runes[i : i+1]))
			i++
			continue
		}
		start := offset
		for i < len(runes) && matched[i] {
			offset += len(utf16.Encode(runes[i : i+1]))
			i++
		}
		result = append(result, TextRange{Start: start, End: offset})
	}
	return result
}
func (s *Service) Query(ctx context.Context, request QueryRequest) ListResult {
	out := ListResult{RequestID: rand.Text()}
	repository, ok := s.repository.(queryRepository)
	if !ok {
		out.Error = safeError(database.ErrInvalidInput)
		return out
	}
	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	page, err := repository.QueryArticles(ctx, request)
	if err != nil {
		out.Error = safeError(err)
		return out
	}
	result := &Page{Items: []Article{}, HasMore: page.NextCursor != "", NextCursor: page.NextCursor, SnapshotID: page.SnapshotID, SearchLimited: page.SearchLimited, TotalCount: page.TotalCount}
	covers := s.coverAllowed == nil || s.coverAllowed(ctx)
	for _, row := range page.Items {
		article := projectArticle(row, covers)
		if assessment, ok := page.Featured[row.ID]; ok {
			article.Featured = &assessment
		}
		if request.Search != "" {
			article.TitleMatches = titleMatches(row.Title, request.Search)
			if snippet, ok := page.MatchSnippets[row.ID]; ok {
				article.MatchSnippet = snippet
			}
		}
		result.Items = append(result.Items, article)
	}
	s.attachTranslations(ctx, result.Items)
	if request.Search != "" {
		for i := range result.Items {
			if result.Items[i].TranslatedTitle != "" {
				if matches := titleMatches(result.Items[i].TranslatedTitle, request.Search); len(matches) > 0 {
					result.Items[i].TranslatedTitleMatches = matches
				}
			}
		}
	}
	out.OK = true
	out.Data = result
	return out
}

type IndexResult struct {
	OK        bool          `json:"ok"`
	Error     *app.AppError `json:"error,omitempty"`
	RequestID string        `json:"request_id"`
}

func (s *Service) RebuildSearch(ctx context.Context) IndexResult {
	start := time.Now()
	out := IndexResult{RequestID: rand.Text()}
	repository, ok := s.repository.(interface{ RebuildSearchIndex(context.Context) error })
	if !ok {
		out.Error = safeError(database.ErrInvalidInput)
		return out
	}
	if err := repository.RebuildSearchIndex(ctx); err != nil {
		slog.ErrorContext(ctx, "重建全文搜索索引失败", "component", "library", "error", err, "duration_ms", time.Since(start).Milliseconds())
		out.Error = safeError(err)
		return out
	}
	slog.InfoContext(ctx, "重建全文搜索索引完成", "component", "library", "duration_ms", time.Since(start).Milliseconds())
	out.OK = true
	return out
}
