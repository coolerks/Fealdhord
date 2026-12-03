package library

import (
	"bytes"
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"log/slog"
	"net/url"
	"strings"
	"sync"
	"time"

	readability "codeberg.org/readeck/go-readability/v2"
	"github.com/coolerks/Fealdhord/internal/app"
	"github.com/coolerks/Fealdhord/internal/database"
	"github.com/coolerks/Fealdhord/internal/feed"
	"github.com/coolerks/Fealdhord/internal/netpolicy"
	"golang.org/x/net/html"
)

type ReadLaterRepository interface {
	EnsureReadLaterFeed(context.Context) (string, error)
	UpsertArticle(context.Context, database.ArticleInput) (string, error)
	SaveReaderDocument(context.Context, string, database.ReaderDocument) error
}

type WebFetchRequest struct {
	URL     string `json:"url"`
	Offset  int    `json:"offset,omitempty"`
	Limit   int    `json:"limit,omitempty"`
	Version string `json:"version,omitempty"`
}

type WebFetchData struct {
	URL             string `json:"url"`
	Title           string `json:"title"`
	Author          string `json:"author,omitempty"`
	Excerpt         string `json:"excerpt,omitempty"`
	Content         string `json:"content"`
	Version         string `json:"version"`
	Offset          int    `json:"offset"`
	NextOffset      int    `json:"next_offset,omitempty"`
	TotalChars      int    `json:"total_chars"`
	HasMore         bool   `json:"has_more"`
	UntrustedSource bool   `json:"untrusted_source"`
}

type WebFetchResult struct {
	OK        bool          `json:"ok"`
	Data      *WebFetchData `json:"data,omitempty"`
	Error     *app.AppError `json:"error,omitempty"`
	RequestID string        `json:"request_id"`
}

type SaveURLItem struct {
	URL         string `json:"url"`
	Title       string `json:"title,omitempty"`
	PublishedAt string `json:"published_at,omitempty"` // RFC3339 或 YYYY-MM-DD
}

type SaveURLRequest struct {
	URL         string        `json:"url,omitempty"`
	Title       string        `json:"title,omitempty"`
	FeedID      string        `json:"feed_id,omitempty"`
	PublishedAt string        `json:"published_at,omitempty"`
	Items       []SaveURLItem `json:"items,omitempty"`
}

type SavedURLOutcome struct {
	URL       string `json:"url"`
	ArticleID string `json:"article_id,omitempty"`
	Title     string `json:"title,omitempty"`
	Error     string `json:"error,omitempty"`
}

type SaveURLData struct {
	FeedID  string            `json:"feed_id"`
	Saved   int               `json:"saved"`
	Failed  int               `json:"failed"`
	Results []SavedURLOutcome `json:"results"`
}

type SaveURLResult struct {
	OK        bool          `json:"ok"`
	Data      *SaveURLData  `json:"data,omitempty"`
	Error     *app.AppError `json:"error,omitempty"`
	RequestID string        `json:"request_id"`
}

type extractedWebPage struct {
	URL     string
	Title   string
	Author  string
	Excerpt string
	HTML    string
	Text    string
	Version string
}

func (s *Service) fetchAndExtractWebPage(ctx context.Context, rawURL string) (extractedWebPage, *app.AppError) {
	if s.exportHooks.fetcher == nil {
		return extractedWebPage{}, &app.AppError{Code: "Unavailable", Message: "网络抓取服务不可用。"}
	}
	canonical, err := netpolicy.NormalizeURL(strings.TrimSpace(rawURL))
	if err != nil {
		return extractedWebPage{}, &app.AppError{Code: "ValidationError", Message: "请输入有效的 http 或 https 网页链接。"}
	}
	fetchCtx, cancel := context.WithTimeout(ctx, 25*time.Second)
	defer cancel()
	resp, err := s.exportHooks.fetcher.Fetch(fetchCtx, canonical, netpolicy.Request{
		MaxBytes: 5 << 20,
		Timeout:  25 * time.Second,
		Accept:   "text/html,application/xhtml+xml,text/plain;q=0.8",
	})
	if err != nil {
		return extractedWebPage{}, feed.SafeError(err)
	}
	if resp.Status < 200 || resp.Status >= 300 {
		return extractedWebPage{}, &app.AppError{Code: "NetworkError", Message: "目标网页返回异常状态码。", Retryable: true}
	}

	doc, err := html.Parse(bytes.NewReader(resp.Body))
	if err != nil {
		return extractedWebPage{}, &app.AppError{Code: "ContentError", Message: "无法解析网页 HTML 内容。"}
	}
	base, err := url.Parse(resp.URL)
	if err != nil {
		return extractedWebPage{}, &app.AppError{Code: "ContentError", Message: "无法解析目标网页地址。"}
	}
	parser := readability.NewParser()
	parser.MaxElemsToParse = 100000
	parsed, err := parser.ParseAndMutate(doc, base)
	if err != nil {
		return extractedWebPage{}, &app.AppError{Code: "ContentError", Message: "无法提取该网页的正文内容。"}
	}
	var htmlBuf, textBuf bytes.Buffer
	_ = parsed.RenderHTML(&htmlBuf)
	_ = parsed.RenderText(&textBuf)
	text := strings.TrimSpace(textBuf.String())
	if text == "" {
		return extractedWebPage{}, &app.AppError{Code: "ContentError", Message: "该网页未提取到可读正文。"}
	}
	safeHTML := feed.SanitizeBody(htmlBuf.String(), resp.URL)
	if len(safeHTML)+len(text) > 4<<20 {
		return extractedWebPage{}, &app.AppError{Code: "ContentError", Message: "提取的网页内容超过大小限制。"}
	}
	title := strings.TrimSpace(parsed.Title())
	if title == "" {
		title = base.Host + base.Path
	}
	excerpt := strings.TrimSpace(parsed.Excerpt())
	if excerpt == "" {
		runes := []rune(text)
		if len(runes) > 240 {
			excerpt = string(runes[:240]) + "…"
		} else {
			excerpt = text
		}
	}
	sum := sha256.Sum256([]byte(resp.URL + "\x00" + text))
	return extractedWebPage{
		URL:     resp.URL,
		Title:   title,
		Author:  strings.TrimSpace(parsed.Byline()),
		Excerpt: excerpt,
		HTML:    safeHTML,
		Text:    text,
		Version: hex.EncodeToString(sum[:8]),
	}, nil
}

// FetchWebPage 经 netpolicy 安全抓取并提取任意网页正文，支持按版本分页返回（只读）。
func (s *Service) FetchWebPage(ctx context.Context, request WebFetchRequest) WebFetchResult {
	result := WebFetchResult{RequestID: rand.Text()}
	if request.Offset < 0 {
		result.Error = safeError(database.ErrInvalidInput)
		return result
	}
	limit := request.Limit
	if limit <= 0 {
		limit = 12000
	}
	if limit > 32000 {
		limit = 32000
	}
	start := time.Now()
	page, appErr := s.fetchAndExtractWebPage(ctx, request.URL)
	if appErr != nil {
		slog.WarnContext(ctx, "读取外部网页失败", "component", "library", "code", appErr.Code, "duration_ms", time.Since(start).Milliseconds())
		result.Error = appErr
		return result
	}
	if request.Version != "" && request.Version != page.Version {
		result.Error = &app.AppError{Code: "Conflict", Message: "网页内容已变化，请从开头重新读取。", Retryable: true}
		return result
	}
	runes := []rune(page.Text)
	total := len(runes)
	offset := min(request.Offset, total)
	end := min(offset+limit, total)
	hasMore := end < total
	nextOffset := 0
	if hasMore {
		nextOffset = end
	}
	slog.InfoContext(ctx, "已抓取并提取外部网页", "component", "library", "total_chars", total, "offset", offset, "duration_ms", time.Since(start).Milliseconds())
	result.OK = true
	result.Data = &WebFetchData{
		URL:             page.URL,
		Title:           page.Title,
		Author:          page.Author,
		Excerpt:         page.Excerpt,
		Content:         string(runes[offset:end]),
		Version:         page.Version,
		Offset:          offset,
		NextOffset:      nextOffset,
		TotalChars:      total,
		HasMore:         hasMore,
		UntrustedSource: true,
	}
	return result
}

func parseFlexibleDate(raw string) (*int64, error) {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return nil, nil
	}
	for _, layout := range []string{time.RFC3339, "2006-01-02T15:04", "2006-01-02"} {
		if parsed, err := time.Parse(layout, raw); err == nil {
			ms := parsed.UTC().UnixMilli()
			return &ms, nil
		}
	}
	return nil, database.ErrInvalidInput
}

// SaveWebURL 保存单个或批量网页为文章（默认存入「稍后读」系统订阅，可指定订阅和发布日期）。
func (s *Service) SaveWebURL(ctx context.Context, request SaveURLRequest) SaveURLResult {
	result := SaveURLResult{RequestID: rand.Text()}
	repo, ok := s.repository.(ReadLaterRepository)
	if !ok || repo == nil {
		result.Error = safeError(errors.New("unavailable"))
		return result
	}

	items := make([]SaveURLItem, 0, len(request.Items)+1)
	if strings.TrimSpace(request.URL) != "" {
		items = append(items, SaveURLItem{
			URL:         strings.TrimSpace(request.URL),
			Title:       strings.TrimSpace(request.Title),
			PublishedAt: strings.TrimSpace(request.PublishedAt),
		})
	}
	for _, item := range request.Items {
		if strings.TrimSpace(item.URL) != "" {
			items = append(items, item)
		}
	}
	if len(items) == 0 || len(items) > 50 {
		result.Error = safeError(database.ErrInvalidInput)
		return result
	}

	feedID := strings.TrimSpace(request.FeedID)
	if feedID == "" {
		var err error
		feedID, err = repo.EnsureReadLaterFeed(ctx)
		if err != nil {
			slog.ErrorContext(ctx, "初始化稍后读系统订阅失败", "component", "library", "error", err)
			result.Error = safeError(err)
			return result
		}
	}

	start := time.Now()
	outcomes := make([]SavedURLOutcome, len(items))
	sem := make(chan struct{}, 3)
	var wg sync.WaitGroup

	for i, item := range items {
		wg.Add(1)
		go func(idx int, target SaveURLItem) {
			defer wg.Done()
			select {
			case sem <- struct{}{}:
				defer func() { <-sem }()
			case <-ctx.Done():
				outcomes[idx] = SavedURLOutcome{URL: target.URL, Error: "操作已取消"}
				return
			}

			pubAt, err := parseFlexibleDate(target.PublishedAt)
			if err != nil {
				outcomes[idx] = SavedURLOutcome{URL: target.URL, Error: "发布日期格式无效"}
				return
			}
			page, appErr := s.fetchAndExtractWebPage(ctx, target.URL)
			if appErr != nil {
				outcomes[idx] = SavedURLOutcome{URL: target.URL, Error: appErr.Message}
				return
			}
			title := strings.TrimSpace(target.Title)
			if title == "" {
				title = page.Title
			}
			now := time.Now().UTC().UnixMilli()
			if pubAt == nil {
				pubAt = &now
			}
			input := database.ArticleInput{
				FeedID:              feedID,
				GUID:                page.URL,
				Title:               title,
				URL:                 page.URL,
				Author:              page.Author,
				Summary:             page.Excerpt,
				HTML:                page.HTML,
				Text:                page.Text,
				PublishedAt:         pubAt,
				FetchedAt:           now,
				FeedContentExplicit: true,
				BypassTombstone:     true,
			}
			articleID, err := repo.UpsertArticle(ctx, input)
			if err != nil {
				outcomes[idx] = SavedURLOutcome{URL: target.URL, Error: safeError(err).Message}
				return
			}
			// 同步写入 Reader 缓存，确保打开阅读模式秒开
			sum := sha256.Sum256([]byte(input.Title + "\n" + input.Author + "\n" + input.Summary + "\n" + input.HTML + "\n" + input.Text))
			_ = repo.SaveReaderDocument(ctx, articleID, database.ReaderDocument{
				HTML:    page.HTML,
				Text:    page.Text,
				URL:     page.URL,
				Hash:    hex.EncodeToString(sum[:]),
				Version: "go-readability/v2.1.3",
			})
			outcomes[idx] = SavedURLOutcome{URL: page.URL, ArticleID: articleID, Title: title}
		}(i, item)
	}
	wg.Wait()

	saved, failed := 0, 0
	for _, o := range outcomes {
		if o.ArticleID != "" {
			saved++
		} else {
			failed++
		}
	}
	slog.InfoContext(ctx, "保存网页完成", "component", "library", "feed_id", feedID, "saved", saved, "failed", failed, "duration_ms", time.Since(start).Milliseconds())
	result.OK = true
	result.Data = &SaveURLData{
		FeedID:  feedID,
		Saved:   saved,
		Failed:  failed,
		Results: outcomes,
	}
	return result
}
