package database

import (
	"context"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"strings"
	"sync"
	"time"

	"github.com/coolerks/Fealdhord/internal/database/sqlc"
)

var ErrCursorExpired = errors.New("查询游标已过期")

const searchTextProjection = "a.title || char(10) || a.author || char(10) || a.summary || char(10) || a.content_text"

type ArticleScope struct {
	Kind string `json:"kind"`
	ID   string `json:"id,omitempty"`
}
type ArticleQuery struct {
	Scope     ArticleScope `json:"scope"`
	SkipTotal bool         `json:"skip_total,omitempty"`
	Search    string       `json:"search,omitempty"`
	Read      string       `json:"read,omitempty"`
	Favorite  *bool        `json:"favorite,omitempty"`
	Since     string       `json:"since,omitempty"`
	Until     string       `json:"until,omitempty"`
	Sort      string       `json:"sort"`
	Cursor    string       `json:"cursor,omitempty"`
	Limit     int          `json:"limit,omitempty"`
}

func parseArticleTimeBound(raw string, endOfDay bool) (int64, bool, error) {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return 0, false, nil
	}
	if t, err := time.ParseInLocation("2006-01-02", trimmed, time.Local); err == nil {
		if endOfDay {
			t = t.AddDate(0, 0, 1).Add(-time.Millisecond)
		}
		return t.UnixMilli(), true, nil
	}
	if t, err := time.Parse(time.RFC3339Nano, trimmed); err == nil {
		return t.UnixMilli(), true, nil
	}
	if t, err := time.Parse(time.RFC3339, trimmed); err == nil {
		return t.UnixMilli(), true, nil
	}
	return 0, false, ErrInvalidInput
}

type QueryPage struct {
	Items                  []sqlc.ListArticlesRow
	Featured               map[string]FeaturedAssessment
	MatchSnippets          map[string]*SearchSnippet
	TotalCount             int
	NextCursor, SnapshotID string
	SearchLimited          bool
}
type queryCursor struct {
	Hash           string  `json:"q"`
	Upper          int64   `json:"u"`
	Generation     int64   `json:"g"`
	At             int64   `json:"a"`
	ID             string  `json:"i"`
	Rank           float64 `json:"r"`
	Since          int64   `json:"since,omitempty"`
	FeatureProfile string  `json:"feature_profile,omitempty"`
	Expires        int64   `json:"e"`
}

func NormalizeArticleQuery(query ArticleQuery) (ArticleQuery, error) {
	query.Search = strings.TrimSpace(query.Search)
	if query.Scope.Kind == "" {
		query.Scope.Kind = "all"
	}
	if query.Limit == 0 {
		query.Limit = 50
	}
	if query.Read == "" {
		query.Read = "all"
	}
	if query.Sort == "" {
		if query.Search != "" {
			query.Sort = "relevance"
		} else {
			query.Sort = "published_desc"
		}
	}
	if query.Search == "" && query.Sort == "relevance" {
		query.Sort = "published_desc"
	}
	if query.Limit < 1 || query.Limit > 200 || len(query.Cursor) > 4096 || len(query.Scope.ID) > 256 {
		return query, ErrInvalidInput
	}
	switch query.Scope.Kind {
	case "all", "unread", "favorites", "featured":
		if query.Scope.ID != "" {
			return query, ErrInvalidInput
		}
	case "feed", "category":
		if query.Scope.ID == "" {
			return query, ErrInvalidInput
		}
	default:
		return query, ErrInvalidInput
	}
	if query.Read != "all" && query.Read != "read" && query.Read != "unread" {
		return query, ErrInvalidInput
	}
	if query.Sort != "published_desc" && query.Sort != "published_asc" && query.Sort != "relevance" {
		return query, ErrInvalidInput
	}
	query.Since = strings.TrimSpace(query.Since)
	query.Until = strings.TrimSpace(query.Until)
	sinceMS, hasSince, err := parseArticleTimeBound(query.Since, false)
	if err != nil {
		return query, err
	}
	untilMS, hasUntil, err := parseArticleTimeBound(query.Until, true)
	if err != nil {
		return query, err
	}
	if hasSince && hasUntil && sinceMS > untilMS {
		return query, ErrInvalidInput
	}
	_, _, err = compileSearch(query.Search)
	return query, err
}
func queryHash(query ArticleQuery) string {
	query.Cursor = ""
	query.Limit = 0
	query.SkipTotal = false
	data, _ := json.Marshal(query)
	sum := sha256.Sum256(data)
	return hex.EncodeToString(sum[:])
}
func (s *Store) encodeCursor(cursor queryCursor) string {
	data, _ := json.Marshal(cursor)
	mac := hmac.New(sha256.New, []byte(s.cursorSecret))
	mac.Write(data)
	return base64.RawURLEncoding.EncodeToString(data) + "." + base64.RawURLEncoding.EncodeToString(mac.Sum(nil))
}
func (s *Store) decodeCursor(raw string) (queryCursor, error) {
	var cursor queryCursor
	parts := strings.Split(raw, ".")
	if len(parts) != 2 {
		return cursor, ErrCursorExpired
	}
	data, err := base64.RawURLEncoding.DecodeString(parts[0])
	if err != nil {
		return cursor, ErrCursorExpired
	}
	signature, err := base64.RawURLEncoding.DecodeString(parts[1])
	if err != nil {
		return cursor, ErrCursorExpired
	}
	mac := hmac.New(sha256.New, []byte(s.cursorSecret))
	mac.Write(data)
	if !hmac.Equal(signature, mac.Sum(nil)) || json.Unmarshal(data, &cursor) != nil || cursor.Expires < time.Now().Unix() {
		return cursor, ErrCursorExpired
	}
	return cursor, nil
}

// 只复用最近一次全库相关性首页的候选顺序，最多 1001 行。
// 不保留查询原文、正文或用户状态。已读、收藏、封面均在当前快照重新关联。
type searchRankCache struct {
	sync.Mutex
	key    searchRankKey
	values []any
}

type searchRankKey struct {
	hash       string
	generation int64
	limit      int
	skipTotal  bool
	archived   [32]byte
}

func (c *searchRankCache) load(key searchRankKey) []any {
	c.Lock()
	defer c.Unlock()
	if c.key != key {
		return nil
	}
	return c.values
}

func (c *searchRankCache) save(key searchRankKey, values []any) {
	c.Lock()
	defer c.Unlock()
	c.key, c.values = key, values
}

// QueryArticles 在同一读事务中读取版本、快照边界和结果，网络绝不进入此事务。
func (s *Store) QueryArticles(ctx context.Context, raw ArticleQuery) (QueryPage, error) {
	out := QueryPage{Items: []sqlc.ListArticlesRow{}}
	query, err := NormalizeArticleQuery(raw)
	if err != nil {
		return out, err
	}
	s.cursorOnce.Do(func() { s.cursorSecret = rand.Text() })
	tx, err := s.db.BeginTx(ctx, &sql.TxOptions{ReadOnly: true})
	if err != nil {
		return out, err
	}
	defer tx.Rollback()
	var generation, upper int64
	if err = tx.QueryRowContext(ctx, "SELECT generation FROM search_state WHERE id=1").Scan(&generation); err != nil {
		return out, err
	}
	if err = tx.QueryRowContext(ctx, "SELECT COALESCE(MAX(rowid),0) FROM articles").Scan(&upper); err != nil {
		return out, err
	}
	featured := query.Scope.Kind == "featured"
	var featureProfile string
	var featureSettings sqlc.ArticleAiSetting
	if featured {
		profile, err := loadArticleAISnapshot(ctx, s.queries.WithTx(tx), "", "featured", false)
		if errors.Is(err, ErrArticleAIDisabled) || errors.Is(err, ErrArticleAIModel) {
			if query.Cursor != "" {
				return out, ErrCursorExpired
			}
			return out, nil
		}
		if err != nil {
			return out, err
		}
		featureProfile = profile.ProfileKey
		featureSettings = profile.Settings
		out.Featured = make(map[string]FeaturedAssessment)
	}
	cursor := queryCursor{Hash: queryHash(query), Upper: upper, Generation: generation, FeatureProfile: featureProfile, Expires: time.Now().Add(30 * time.Minute).Unix()}
	if featured {
		cursor.Since = time.Now().Add(-ArticleAIWindow).UnixMilli()
	}
	if query.Cursor != "" {
		cursor, err = s.decodeCursor(query.Cursor)
		if err != nil || cursor.Hash != queryHash(query) || cursor.FeatureProfile != featureProfile || ((query.Search != "" || featured) && cursor.Generation != generation) {
			return out, ErrCursorExpired
		}
	}
	out.SnapshotID = fmt.Sprintf("%d:%d", cursor.Upper, cursor.Generation)
	parsed, err := parseSearchQuery(query.Search)
	if err != nil {
		return out, err
	}
	match := parsed.FTSMatch
	highlightTerms := SearchTerms(query.Search)
	// 仅标点或纯排除词的非空查询不退化为无界全库查询。
	if query.Search != "" && match == "" {
		return out, nil
	}
	conditions := []string{"a.rowid<=?", "birth.generation<=?"}
	args := []any{cursor.Upper, cursor.Generation}
	if query.Scope.Kind != "favorites" {
		conditions = append(conditions, "f.archived_at IS NULL")
	}
	if query.Scope.Kind == "feed" {
		conditions = append(conditions, "a.feed_id=?")
		args = append(args, query.Scope.ID)
	}
	if query.Scope.Kind == "category" {
		// 按分类一次取出有效文章 ID，避免为每篇候选文章重复查询去重视图。
		conditions = append(conditions, "a.id IN (SELECT ec.article_id FROM effective_article_categories ec WHERE ec.category_id=?)")
		args = append(args, query.Scope.ID)
	}
	conditions = append(conditions, "a.archived_at IS NULL")
	if sinceMS, ok, _ := parseArticleTimeBound(query.Since, false); ok {
		conditions = append(conditions, "a.sort_at>=?")
		args = append(args, sinceMS)
	}
	if untilMS, ok, _ := parseArticleTimeBound(query.Until, true); ok {
		conditions = append(conditions, "a.sort_at<=?")
		args = append(args, untilMS)
	}
	if featured {
		conditions = append(conditions, "a.sort_at>=?", "ar.profile_key=?", featuredAdmission)
		args = append(args, cursor.Since, featureProfile, featureSettings.MinimumImportance, featureSettings.MinimumRelevance)
	}
	if query.Scope.Kind == "unread" || query.Read == "unread" {
		conditions = append(conditions, "COALESCE(r.is_read,0)=0")
	}
	if query.Read == "read" {
		conditions = append(conditions, "COALESCE(r.is_read,0)=1")
	}
	if query.Scope.Kind == "favorites" || (query.Favorite != nil && *query.Favorite) {
		conditions = append(conditions, "fav.article_id IS NOT NULL")
	}
	if query.Favorite != nil && !*query.Favorite {
		conditions = append(conditions, "fav.article_id IS NULL")
	}
	from, join, score := "articles a", "", "0.0"
	summary := "substr(a.summary,1,500)"
	extraCols := ",'','',''"
	if match != "" {
		from = searchFrom
		summary = "a.summary"
		conditions = append(conditions, "article_fts MATCH ?", "article_fts.rank MATCH '"+articleFTSRankExpr+"'")
		args = append(args, match)
		score = "article_fts.rank"
		extraCols = ",a.content_text,a.search_translated_text,a.search_feed_title"
		out.MatchSnippets = make(map[string]*SearchSnippet)
	}
	if match == "" && (query.Scope.Kind == "all" || query.Scope.Kind == "unread" || query.Scope.Kind == "category") && query.Favorite == nil {
		// 不依赖统计信息也能按时间顺序读取当前页，避免归档索引回表后全量排序。
		from = "articles a INDEXED BY articles_sort"
	}
	if featured {
		join += featuredJoins
		score = "-atot.total"
	}
	order := "a.sort_at DESC,a.id DESC"
	if query.Sort == "published_asc" {
		order = "a.sort_at ASC,a.id ASC"
	}
	if query.Sort == "relevance" || featured {
		order = score + " ASC,a.sort_at DESC,a.id DESC"
	}
	if query.Cursor != "" {
		switch {
		case query.Sort == "relevance" || featured:
			conditions = append(conditions, "("+score+">? OR ("+score+"=? AND (a.sort_at<? OR (a.sort_at=? AND a.id<?))))")
			args = append(args, cursor.Rank, cursor.Rank, cursor.At, cursor.At, cursor.ID)
		case query.Sort == "published_asc":
			conditions = append(conditions, "(a.sort_at,a.id)>(?,?)")
			args = append(args, cursor.At, cursor.ID)
		default:
			conditions = append(conditions, "(a.sort_at,a.id)<(?,?)")
			args = append(args, cursor.At, cursor.ID)
		}
	}
	scanLimit := query.Limit + 1
	countTotal := match != "" && query.Cursor == "" && !query.SkipTotal
	if parsed.NeedsPostCheck {
		scanLimit = 1001
	}
	projection := ""
	if featured {
		projection = ",ar.importance,ar.relevance,ar.reason,ar.evaluated_at"
	}
	started := time.Now()
	source := ` FROM ` + from + `  JOIN feeds f ON f.id=a.feed_id JOIN article_query_birth birth ON birth.article_id=a.id
 LEFT JOIN reading_states r ON r.article_id=a.id LEFT JOIN favorites fav ON fav.article_id=a.id
 LEFT JOIN article_media m ON m.article_id=a.id AND m.status='ready' ` + join + `
 WHERE ` + strings.Join(conditions, " AND ")
	// 无需复核时只统计有界候选，正文仅随当前页返回。
	if countTotal && !parsed.NeedsPostCheck {
		if err := tx.QueryRowContext(ctx, "SELECT count(*) FROM (SELECT 1 "+source+" LIMIT 1001)", args...).Scan(&out.TotalCount); err != nil {
			return out, err
		}
		out.SearchLimited = out.TotalCount > 1000
		out.TotalCount = min(out.TotalCount, 1000)
		countTotal = false
	}
	prefix := ""
	var cacheKey searchRankKey
	var candidates []any
	// 首屏快照已覆盖当前事务内的全部文章。先按窄行排序，再只为入选行读取正文及状态。
	if match != "" && query.Sort == "relevance" && query.Scope.Kind == "all" && query.Cursor == "" &&
		query.Read == "all" && query.Favorite == nil && query.Since == "" && query.Until == "" {
		// 订阅归档和恢复不一定改变文章索引代次，须单独绑定可见范围。
		var archived string
		if err := tx.QueryRowContext(ctx, "SELECT json_group_array(id ORDER BY id) FROM feeds WHERE archived_at IS NOT NULL").Scan(&archived); err != nil {
			return out, err
		}
		cacheKey = searchRankKey{
			hash: cursor.Hash, generation: generation, limit: query.Limit,
			skipTotal: query.SkipTotal, archived: sha256.Sum256([]byte(archived)),
		}
		if values := s.searchRanks.load(cacheKey); len(values) > 0 {
			slog.DebugContext(ctx, "复用全文搜索候选排序", "component", "database", "candidate_count", len(values)/2, "generation", generation)
			prefix = "WITH ranked(id,score) AS (VALUES " + strings.Repeat("(?,?),", len(values)/2-1) + "(?,?)) "
			args = values
		} else {
			candidates = make([]any, 0, 2*scanLimit)
			args = []any{match, scanLimit}
			prefix = `WITH ranked AS MATERIALIZED (
			SELECT a.id, article_fts.rank AS score FROM ` + searchFrom + `
			WHERE article_fts MATCH ? AND article_fts.rank MATCH '` + articleFTSRankExpr + `'
			AND a.archived_at IS NULL AND a.feed_id IN (SELECT id FROM feeds WHERE archived_at IS NULL)
			ORDER BY article_fts.rank, a.sort_at DESC, a.id DESC LIMIT ?
		) `
		}
		source = ` FROM ranked CROSS JOIN articles a ON a.id=ranked.id
			JOIN feeds f ON f.id=a.feed_id
			LEFT JOIN reading_states r ON r.article_id=a.id LEFT JOIN favorites fav ON fav.article_id=a.id
			LEFT JOIN article_media m ON m.article_id=a.id AND m.status='ready'`
		score = "ranked.score"
		order = "ranked.score,a.sort_at DESC,a.id DESC"
	}
	statement := prefix + `SELECT a.id,a.title,a.url,a.author,` + summary + `,a.sort_at,a.feed_id,f.title,
 COALESCE(r.is_read,0),CASE WHEN fav.article_id IS NULL THEN 0 ELSE 1 END,
 m.url,m.width,m.height,m.alt,a.revision,` + score + extraCols + projection + `
 ` + source + ` ORDER BY ` + order + ` LIMIT ?`
	args = append(args, scanLimit)
	rows, err := tx.QueryContext(ctx, statement, args...)
	if err != nil {
		return out, err
	}
	scanned := 0
	last := cursor
	pageFull := false
	for rows.Next() {
		row := sqlc.ListArticlesRow{}
		var rank float64
		var contentText, translatedText, searchFeedTitle string
		var assessment FeaturedAssessment
		fields := []any{&row.ID, &row.Title, &row.Url, &row.Author, &row.Summary, &row.SortAt, &row.FeedID, &row.FeedTitle,
			&row.IsRead, &row.IsFavorite, &row.CoverUrl, &row.CoverWidth, &row.CoverHeight, &row.CoverAlt, &row.Revision, &rank, &contentText, &translatedText, &searchFeedTitle}
		if featured {
			fields = append(fields, &assessment.Importance, &assessment.Relevance, &assessment.Reason, &assessment.EvaluatedAt)
		}
		if err = rows.Scan(fields...); err != nil {
			rows.Close()
			return out, err
		}
		if candidates != nil {
			candidates = append(candidates, row.ID, rank)
		}
		if scanned >= 1000 && match != "" {
			out.SearchLimited = true
			if !pageFull {
				out.NextCursor = s.encodeCursor(last)
			}
			break
		}
		scanned++
		doc := searchDoc{
			Title:          row.Title,
			Author:         row.Author,
			Summary:        row.Summary,
			Content:        contentText,
			TranslatedText: translatedText,
			FeedTitle:      searchFeedTitle,
		}
		if doc.FeedTitle == "" {
			doc.FeedTitle = row.FeedTitle
		}
		valid := match == "" || matchesParsedSearch(doc, parsed)
		if !valid {
			if !pageFull {
				last.At = row.SortAt
				last.ID = row.ID
				last.Rank = rank
			}
			continue
		}
		if countTotal {
			out.TotalCount++
		}
		if pageFull {
			continue
		}
		if len(out.Items) == query.Limit {
			out.NextCursor = s.encodeCursor(last)
			pageFull = true
			if !countTotal {
				break
			}
			continue
		}
		last.At = row.SortAt
		last.ID = row.ID
		last.Rank = rank
		if match != "" && len(row.Summary) > 500 {
			chars := []rune(row.Summary)
			if len(chars) > 500 {
				row.Summary = string(chars[:500])
			}
		}
		out.Items = append(out.Items, row)
		if featured {
			out.Featured[row.ID] = assessment
		}
		if match != "" {
			if snippet := BuildSearchSnippet(doc, highlightTerms); snippet != nil {
				out.MatchSnippets[row.ID] = snippet
			}
		}
	}
	if elapsed := time.Since(started); (query.Scope.Kind == "category" || match != "") && elapsed >= 100*time.Millisecond {
		slog.DebugContext(ctx, "文章查询耗时较长", "component", "database", "scope", query.Scope.Kind, "has_search", match != "", "duration_ms", elapsed.Milliseconds(), "scanned", scanned, "total_count", out.TotalCount)
	}
	if err = rows.Err(); err != nil {
		rows.Close()
		return out, err
	}
	if err = rows.Close(); err != nil {
		return out, err
	}
	if err = tx.Commit(); err == nil && len(candidates) > 0 {
		s.searchRanks.save(cacheKey, candidates[:len(candidates):len(candidates)])
	}
	return out, err
}

const featuredJoins = ` JOIN article_ai_results ar ON ar.article_id=a.id AND ar.task='featured' AND ar.content_hash=a.content_hash
 JOIN model_assignments ma ON ma.task_type='featured' AND ma.model_id=ar.model_id
 JOIN ai_models am ON am.id=ma.model_id AND am.enabled=1 AND am.revision=ar.model_revision
 JOIN ai_providers ap ON ap.id=am.provider_id AND ap.enabled=1 AND ap.revision=ar.provider_revision ` + " JOIN scoring_totals atot ON atot.article_id=a.id "
