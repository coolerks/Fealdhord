package database

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"time"
)

type TodayArticleRow struct {
	ID                string
	FeedID            string
	FeedTitle         string
	FeedIcon          string
	Title             string
	URL               string
	Author            string
	Summary           string
	CoverURL          string
	CoverCacheKey     string
	CategoryID        string
	CategoryName      string
	CategoryColor     string
	SortAt            int64
	PublishedAt       int64
	IsRead            bool
	IsFavorite        bool
	CharCount         int
	Score             *int
	ScoreReason       string
	TranslatedTitle   string
	TranslatedSummary string
	TranslationStatus string
}

type TodayDayMark struct {
	DateKey      string `json:"date_key"`
	ArticleCount int    `json:"article_count"`
	ReadSeconds  int64  `json:"read_seconds"`
	NoteCount    int    `json:"note_count"`
}

type TodayWeekDay struct {
	DateKey        string `json:"date_key"`
	Label          string `json:"label"`
	ReadingSeconds int64  `json:"reading_seconds"`
	ArticlesRead   int    `json:"articles_read"`
	Active         bool   `json:"active"`
}

type TodayReadingPaceRow struct {
	ReadingSeconds int64          `json:"reading_seconds"`
	ArticlesRead   int            `json:"articles_read"`
	StreakDays     int            `json:"streak_days"`
	WeekDays       []TodayWeekDay `json:"week_days"`
}

type TodayFeedActivityRow struct {
	FeedID       string `json:"feed_id"`
	Title        string `json:"title"`
	Icon         string `json:"icon"`
	ArticleCount int    `json:"article_count"`
	UnreadCount  int    `json:"unread_count"`
}

type TodayFailedFeedRow struct {
	FeedID     string `json:"feed_id"`
	Title      string `json:"title"`
	Icon       string `json:"icon"`
	ErrorCount int    `json:"error_count"`
	LastError  string `json:"last_error"`
}

type TodayOnThisDayItem struct {
	Kind        string `json:"kind"` // "favorite" | "highlight" | "article"
	PeriodLabel string `json:"period_label"`
	DateKey     string `json:"date_key"`
	ArticleID   string `json:"article_id"`
	Title       string `json:"title"`
	FeedTitle   string `json:"feed_title"`
	Quote       string `json:"quote,omitempty"`
	Note        string `json:"note,omitempty"`
	Color       string `json:"color,omitempty"`
	HighlightID string `json:"highlight_id,omitempty"`
}

type TodayBriefingRow struct {
	DateKey     string
	Fingerprint string
	ReportJSON  string
	SourcesJSON string
	ModelName   string
	GeneratedAt int64
}

func appendExclusionClauses(clauses []string, args []any, excludedCategories, excludedFeeds []string) ([]string, []any) {
	if len(excludedFeeds) > 0 {
		raw, _ := json.Marshal(excludedFeeds)
		clauses = append(clauses, "a.feed_id NOT IN (SELECT value FROM json_each(?))")
		args = append(args, string(raw))
	}
	if len(excludedCategories) > 0 {
		raw, _ := json.Marshal(excludedCategories)
		clauses = append(clauses, "NOT EXISTS (SELECT 1 FROM effective_article_categories ec WHERE ec.article_id=a.id AND ec.category_id IN (SELECT value FROM json_each(?)))")
		args = append(args, string(raw))
	}
	return clauses, args
}

func (s *Store) translationTargetLang(ctx context.Context) string {
	var lang string
	err := s.db.QueryRowContext(ctx, `SELECT COALESCE(translation_target_lang, 'zh-CN') FROM article_ai_settings WHERE id = 1`).Scan(&lang)
	if err != nil || strings.TrimSpace(lang) == "" {
		return "zh-CN"
	}
	return strings.TrimSpace(lang)
}

func (s *Store) ListTodayArticles(ctx context.Context, startMs, endMs int64, excludedCategories, excludedFeeds []string, limit int) ([]TodayArticleRow, error) {
	if limit <= 0 || limit > 200 {
		limit = 80
	}
	targetLang := s.translationTargetLang(ctx)
	clauses := []string{
		"a.archived_at IS NULL",
		"f.archived_at IS NULL",
		"COALESCE(f.system_kind, '') != ?",
		"a.sort_at >= ?",
		"a.sort_at <= ?",
	}
	args := []any{targetLang, SystemKindReadLater, startMs, endMs}
	clauses, args = appendExclusionClauses(clauses, args, excludedCategories, excludedFeeds)
	args = append(args, limit)

	return s.queryTodayArticleRows(ctx, clauses, args)
}

func (s *Store) ListEarlierArticles(ctx context.Context, beforeSortAt int64, onlyUnread bool, excludedCategories, excludedFeeds []string, limit int) ([]TodayArticleRow, error) {
	if limit <= 0 || limit > 100 {
		limit = 20
	}
	targetLang := s.translationTargetLang(ctx)
	clauses := []string{
		"a.archived_at IS NULL",
		"f.archived_at IS NULL",
		"COALESCE(f.system_kind, '') != ?",
		"a.sort_at < ?",
	}
	args := []any{targetLang, SystemKindReadLater, beforeSortAt}
	if onlyUnread {
		clauses = append(clauses, "COALESCE(rs.is_read, 0) = 0")
	}
	clauses, args = appendExclusionClauses(clauses, args, excludedCategories, excludedFeeds)
	args = append(args, limit)

	return s.queryTodayArticleRows(ctx, clauses, args)
}

func (s *Store) queryTodayArticleRows(ctx context.Context, clauses []string, args []any) ([]TodayArticleRow, error) {
	query := `
		SELECT
			a.id,
			a.feed_id,
			f.title,
			a.title,
			a.url,
			a.author,
			a.summary,
			COALESCE(m.url, ''),
			COALESCE(m.cache_key, ''),
			a.sort_at,
			COALESCE(a.published_at, a.sort_at),
			CASE WHEN COALESCE(rs.is_read, 0) = 1 THEN 1 ELSE 0 END,
			CASE WHEN fav.article_id IS NOT NULL THEN 1 ELSE 0 END,
			MAX(length(COALESCE(rc.content_text, '')), length(a.content_text), length(a.summary)),
			COALESCE(tr.translated_title, ''),
			COALESCE(tr.translated_summary, ''),
			COALESCE(tr.status, '')
		FROM articles a INDEXED BY articles_sort
		JOIN feeds f ON f.id = a.feed_id
		LEFT JOIN reading_states rs ON rs.article_id = a.id
		LEFT JOIN favorites fav ON fav.article_id = a.id
		LEFT JOIN article_media m ON m.article_id = a.id AND m.status = 'ready'
		LEFT JOIN reader_contents rc ON rc.article_id = a.id
		LEFT JOIN article_translations tr ON tr.article_id = a.id AND tr.target_lang = ? AND tr.source_mode = 'summary'
		WHERE ` + strings.Join(clauses, " AND ") + `
		ORDER BY a.sort_at DESC, a.id DESC
		LIMIT ?`

	tx, err := s.db.BeginTx(ctx, &sql.TxOptions{ReadOnly: true})
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()
	rows, err := tx.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var items []TodayArticleRow
	var ids []string
	for rows.Next() {
		var row TodayArticleRow
		var isRead, isFav int
		if err := rows.Scan(
			&row.ID, &row.FeedID, &row.FeedTitle,
			&row.Title, &row.URL, &row.Author, &row.Summary,
			&row.CoverURL, &row.CoverCacheKey,
			&row.SortAt, &row.PublishedAt, &isRead, &isFav, &row.CharCount,
			&row.TranslatedTitle, &row.TranslatedSummary, &row.TranslationStatus,
		); err != nil {
			return nil, err
		}
		row.IsRead = isRead == 1
		row.IsFavorite = isFav == 1
		items = append(items, row)
		ids = append(ids, row.ID)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	if len(ids) > 0 {
		if err := loadTodayIcons(ctx, tx, items); err != nil {
			return nil, err
		}
		if err := loadTodayCategories(ctx, tx, ids, items); err != nil {
			return nil, err
		}
	}
	if err := tx.Commit(); err != nil {
		return nil, err
	}
	if len(ids) > 0 {
		if scores, err := s.OverviewScores(ctx, ids); err == nil && len(scores) > 0 {
			for i := range items {
				if sc, ok := scores[items[i].ID]; ok {
					v := sc.Score
					items[i].Score = &v
					items[i].ScoreReason = sc.Reason
				}
			}
		}
	}
	return items, nil
}

// 同源多篇共用一份图标字符串，避免逐行复制 data URL。
func loadTodayIcons(ctx context.Context, tx *sql.Tx, items []TodayArticleRow) error {
	feeds := make(map[string]string)
	for _, item := range items {
		feeds[item.FeedID] = ""
	}
	raw, err := json.Marshal(feeds)
	if err != nil {
		return err
	}
	rows, err := tx.QueryContext(ctx, "SELECT id,coalesce(icon_url,'') FROM feeds WHERE id IN (SELECT key FROM json_each(?))", string(raw))
	if err != nil {
		return err
	}
	defer rows.Close()
	for rows.Next() {
		var id, icon string
		if err := rows.Scan(&id, &icon); err != nil {
			return err
		}
		feeds[id] = icon
	}
	if err := rows.Err(); err != nil {
		return err
	}
	for i := range items {
		items[i].FeedIcon = feeds[items[i].FeedID]
	}
	return nil
}

// 只为当前页解析有效分类，按与分类导航一致的顺序选取第一项。
func loadTodayCategories(ctx context.Context, tx *sql.Tx, ids []string, items []TodayArticleRow) error {
	raw, err := json.Marshal(ids)
	if err != nil {
		return err
	}
	rows, err := tx.QueryContext(ctx, `SELECT ec.article_id,c.id,c.name,c.color
 FROM effective_article_categories ec JOIN categories c ON c.id=ec.category_id
 WHERE ec.article_id IN (SELECT value FROM json_each(?))
 ORDER BY c.sort_position,c.name,c.id`, string(raw))
	if err != nil {
		return err
	}
	defer rows.Close()
	byID := make(map[string]*TodayArticleRow, len(items))
	for i := range items {
		byID[items[i].ID] = &items[i]
	}
	for rows.Next() {
		var article, id, name, color string
		if err := rows.Scan(&article, &id, &name, &color); err != nil {
			return err
		}
		if item := byID[article]; item != nil && item.CategoryID == "" {
			item.CategoryID, item.CategoryName, item.CategoryColor = id, name, color
		}
	}
	return rows.Err()
}

func (s *Store) FindNearestActiveDate(ctx context.Context, targetDate time.Time, excludedCategories, excludedFeeds []string) (string, error) {
	dayStart := time.Date(targetDate.Year(), targetDate.Month(), targetDate.Day(), 0, 0, 0, 0, time.Local).UnixMilli()
	dayEnd := time.Date(targetDate.Year(), targetDate.Month(), targetDate.Day(), 23, 59, 59, 999_000_000, time.Local).UnixMilli()

	// 先查早于目标日期的最近一篇
	clauses := []string{
		"a.archived_at IS NULL",
		"f.archived_at IS NULL",
		"COALESCE(f.system_kind, '') != ?",
		"a.sort_at < ?",
	}
	args := []any{SystemKindReadLater, dayStart}
	clauses, args = appendExclusionClauses(clauses, args, excludedCategories, excludedFeeds)

	var sortAt sql.NullInt64
	err := s.db.QueryRowContext(ctx, `SELECT MAX(a.sort_at) FROM articles a INDEXED BY articles_sort JOIN feeds f ON f.id=a.feed_id WHERE `+strings.Join(clauses, " AND "), args...).Scan(&sortAt)
	if err == nil && sortAt.Valid && sortAt.Int64 > 0 {
		return time.UnixMilli(sortAt.Int64).In(time.Local).Format("2006-01-02"), nil
	}

	// 若更早没有，再查晚于目标日期的最近一篇
	clausesAfter := []string{
		"a.archived_at IS NULL",
		"f.archived_at IS NULL",
		"COALESCE(f.system_kind, '') != ?",
		"a.sort_at > ?",
	}
	argsAfter := []any{SystemKindReadLater, dayEnd}
	clausesAfter, argsAfter = appendExclusionClauses(clausesAfter, argsAfter, excludedCategories, excludedFeeds)

	err = s.db.QueryRowContext(ctx, `SELECT MIN(a.sort_at) FROM articles a INDEXED BY articles_sort JOIN feeds f ON f.id=a.feed_id WHERE `+strings.Join(clausesAfter, " AND "), argsAfter...).Scan(&sortAt)
	if err == nil && sortAt.Valid && sortAt.Int64 > 0 {
		return time.UnixMilli(sortAt.Int64).In(time.Local).Format("2006-01-02"), nil
	}
	return "", nil
}

func (s *Store) ListTodayActiveDates(ctx context.Context, monthStart time.Time, excludedCategories, excludedFeeds []string) ([]TodayDayMark, error) {
	firstDay := time.Date(monthStart.Year(), monthStart.Month(), 1, 0, 0, 0, 0, time.Local)
	nextMonth := firstDay.AddDate(0, 1, 0)
	startMs := firstDay.UnixMilli()
	endMs := nextMonth.Add(-time.Millisecond).UnixMilli()

	marks := map[string]*TodayDayMark{}
	getMark := func(key string) *TodayDayMark {
		if m, ok := marks[key]; ok {
			return m
		}
		m := &TodayDayMark{DateKey: key}
		marks[key] = m
		return m
	}

	clauses := []string{
		"a.archived_at IS NULL",
		"f.archived_at IS NULL",
		"COALESCE(f.system_kind, '') != ?",
		"a.sort_at >= ?",
		"a.sort_at <= ?",
	}
	args := []any{SystemKindReadLater, startMs, endMs}
	clauses, args = appendExclusionClauses(clauses, args, excludedCategories, excludedFeeds)

	rows, err := s.db.QueryContext(ctx, `SELECT a.sort_at FROM articles a INDEXED BY articles_sort JOIN feeds f ON f.id=a.feed_id WHERE `+strings.Join(clauses, " AND "), args...)
	if err != nil {
		return nil, err
	}
	for rows.Next() {
		var ts int64
		if err := rows.Scan(&ts); err == nil {
			key := time.UnixMilli(ts).In(time.Local).Format("2006-01-02")
			getMark(key).ArticleCount++
		}
	}
	rows.Close()

	// 当月阅读记录
	prefix := firstDay.Format("2006-01") + "%"
	rRows, err := s.db.QueryContext(ctx, `SELECT day_key, COALESCE(SUM(duration_seconds), 0) FROM article_reading_sessions WHERE duration_seconds >= ? AND day_key LIKE ? GROUP BY day_key`, MinEffectiveReadingSeconds, prefix)
	if err == nil {
		for rRows.Next() {
			var key string
			var secs int64
			if err := rRows.Scan(&key, &secs); err == nil && key != "" {
				getMark(key).ReadSeconds = secs
			}
		}
		rRows.Close()
	}

	// 当月高亮笔记
	hRows, err := s.db.QueryContext(ctx, `SELECT h.updated_at FROM article_highlights h JOIN articles a ON a.id=h.article_id JOIN feeds f ON f.id=a.feed_id WHERE a.archived_at IS NULL AND f.archived_at IS NULL AND h.updated_at >= ? AND h.updated_at <= ?`, startMs, endMs)
	if err == nil {
		for hRows.Next() {
			var ts int64
			if err := hRows.Scan(&ts); err == nil {
				key := time.UnixMilli(ts).In(time.Local).Format("2006-01-02")
				getMark(key).NoteCount++
			}
		}
		hRows.Close()
	}

	out := make([]TodayDayMark, 0, len(marks))
	for _, m := range marks {
		out = append(out, *m)
	}
	return out, nil
}

func (s *Store) ListFeedArticleCountsSince(ctx context.Context, feedIDs []string, sinceMs int64) (map[string]int, error) {
	result := map[string]int{}
	if len(feedIDs) == 0 {
		return result, nil
	}
	raw, err := json.Marshal(feedIDs)
	if err != nil {
		return nil, err
	}
	rows, err := s.db.QueryContext(ctx, `
		SELECT feed_id, COUNT(*)
		FROM articles
		WHERE archived_at IS NULL AND sort_at >= ? AND feed_id IN (SELECT value FROM json_each(?))
		GROUP BY feed_id
	`, sinceMs, string(raw))
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	for rows.Next() {
		var id string
		var cnt int
		if err := rows.Scan(&id, &cnt); err != nil {
			return nil, err
		}
		result[id] = cnt
	}
	return result, rows.Err()
}

func (s *Store) ListFrequentReadFeedIDs(ctx context.Context, sinceMs int64, limit int) (map[string]int, error) {
	result := map[string]int{}
	if limit <= 0 {
		limit = 15
	}
	rows, err := s.db.QueryContext(ctx, `
		SELECT a.feed_id, COUNT(*) AS cnt
		FROM article_reading_sessions s
		JOIN articles a ON a.id = s.article_id
		WHERE s.duration_seconds >= ? AND s.started_at >= ?
		GROUP BY a.feed_id
		ORDER BY cnt DESC
		LIMIT ?
	`, MinEffectiveReadingSeconds, sinceMs, limit)
	if err != nil {
		return result, nil
	}
	defer rows.Close()
	for rows.Next() {
		var id string
		var cnt int
		if err := rows.Scan(&id, &cnt); err == nil {
			result[id] = cnt
		}
	}
	return result, nil
}

var weekdayLabels = []string{"日", "一", "二", "三", "四", "五", "六"}

func (s *Store) TodayReadingPace(ctx context.Context, targetDate time.Time) (TodayReadingPaceRow, error) {
	dateKey := targetDate.Format("2006-01-02")
	weekStart := targetDate.AddDate(0, 0, -6)
	weekStartKey := weekStart.Format("2006-01-02")

	daySecs := map[string]int64{}
	dayArticles := map[string]int{}

	rows, err := s.db.QueryContext(ctx, `
		SELECT day_key, COALESCE(SUM(duration_seconds), 0), COUNT(DISTINCT article_id)
		FROM article_reading_sessions
		WHERE duration_seconds >= ? AND day_key >= ? AND day_key <= ?
		GROUP BY day_key
	`, MinEffectiveReadingSeconds, weekStartKey, dateKey)
	if err == nil {
		for rows.Next() {
			var key string
			var secs int64
			var arts int
			if err := rows.Scan(&key, &secs, &arts); err == nil {
				daySecs[key] = secs
				dayArticles[key] = arts
			}
		}
		rows.Close()
	}

	// 计算截至 targetDate 的连续阅读天数
	streak := 0
	allRows, err := s.db.QueryContext(ctx, `
		SELECT DISTINCT day_key
		FROM article_reading_sessions
		WHERE duration_seconds >= ? AND day_key <= ?
		ORDER BY day_key DESC
		LIMIT 365
	`, MinEffectiveReadingSeconds, dateKey)
	if err == nil {
		activeSet := map[string]bool{}
		for allRows.Next() {
			var k string
			if err := allRows.Scan(&k); err == nil {
				activeSet[k] = true
			}
		}
		allRows.Close()
		cur := time.Date(targetDate.Year(), targetDate.Month(), targetDate.Day(), 0, 0, 0, 0, time.Local)
		if !activeSet[cur.Format("2006-01-02")] {
			// 今天还没读，允许从昨天续上连续天数展示
			cur = cur.AddDate(0, 0, -1)
		}
		for activeSet[cur.Format("2006-01-02")] {
			streak++
			cur = cur.AddDate(0, 0, -1)
		}
	}

	weekDays := make([]TodayWeekDay, 0, 7)
	for i := 6; i >= 0; i-- {
		d := targetDate.AddDate(0, 0, -i)
		k := d.Format("2006-01-02")
		secs := daySecs[k]
		arts := dayArticles[k]
		weekDays = append(weekDays, TodayWeekDay{
			DateKey:        k,
			Label:          "周" + weekdayLabels[d.Weekday()],
			ReadingSeconds: secs,
			ArticlesRead:   arts,
			Active:         secs > 0,
		})
	}

	return TodayReadingPaceRow{
		ReadingSeconds: daySecs[dateKey],
		ArticlesRead:   dayArticles[dateKey],
		StreakDays:     streak,
		WeekDays:       weekDays,
	}, nil
}

func (s *Store) ListReadLaterQueue(ctx context.Context, limit int) ([]TodayArticleRow, error) {
	if limit <= 0 {
		limit = 12
	}
	rows, err := s.db.QueryContext(ctx, `
		SELECT
			a.id,
			a.feed_id,
			f.title,
			COALESCE(f.icon_url, ''),
			a.title,
			a.url,
			a.author,
			a.summary,
			COALESCE(m.url, ''),
			COALESCE(m.cache_key, ''),
			a.sort_at,
			COALESCE(a.published_at, a.sort_at),
			CASE WHEN fav.article_id IS NOT NULL THEN 1 ELSE 0 END,
			MAX(length(COALESCE(rc.content_text, '')), length(a.content_text), length(a.summary))
		FROM articles a
		JOIN feeds f ON f.id = a.feed_id
		LEFT JOIN reading_states rs ON rs.article_id = a.id
		LEFT JOIN favorites fav ON fav.article_id = a.id
		LEFT JOIN article_media m ON m.article_id = a.id AND m.status = 'ready'
		LEFT JOIN reader_contents rc ON rc.article_id = a.id
		WHERE a.archived_at IS NULL AND f.archived_at IS NULL
		  AND f.system_kind = ?
		  AND COALESCE(rs.is_read, 0) = 0
		ORDER BY a.fetched_at ASC, a.id ASC
		LIMIT ?
	`, SystemKindReadLater, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var items []TodayArticleRow
	for rows.Next() {
		var row TodayArticleRow
		var isFav int
		if err := rows.Scan(
			&row.ID, &row.FeedID, &row.FeedTitle, &row.FeedIcon,
			&row.Title, &row.URL, &row.Author, &row.Summary,
			&row.CoverURL, &row.CoverCacheKey,
			&row.SortAt, &row.PublishedAt, &isFav, &row.CharCount,
		); err != nil {
			return nil, err
		}
		row.IsFavorite = isFav == 1
		items = append(items, row)
	}
	return items, rows.Err()
}

// 按高亮日期过滤后再读取文章，避免每个历史时间窗都遍历全部未归档文章。
func (s *Store) todayHighlights(ctx context.Context, suffix string, args ...any) ([]HighlightRow, error) {
	rows, err := s.db.QueryContext(ctx, highlightColumns+`CROSS JOIN articles a ON a.id=h.article_id
 JOIN feeds f ON f.id=a.feed_id `+suffix, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanHighlightRows(rows)
}

func (s *Store) ListHighlightsOnDate(ctx context.Context, startMs, endMs int64, limit int) ([]HighlightRow, error) {
	if limit <= 0 {
		limit = 10
	}
	return s.todayHighlights(ctx, "WHERE a.archived_at IS NULL AND f.archived_at IS NULL AND h.updated_at >= ? AND h.updated_at <= ? ORDER BY h.updated_at DESC, h.id DESC LIMIT ?", startMs, endMs, limit)
}

func (s *Store) ListOnThisDay(ctx context.Context, targetDate time.Time, limit int) ([]TodayOnThisDayItem, error) {
	if limit <= 0 {
		limit = 6
	}
	type candidateWindow struct {
		date  time.Time
		label string
	}
	windows := []candidateWindow{}
	// 往年同月同日（最多回溯 5 年）
	for y := 1; y <= 5; y++ {
		d := targetDate.AddDate(-y, 0, 0)
		windows = append(windows, candidateWindow{date: d, label: fmt.Sprintf("%d 年前今天", y)})
	}
	// 上月同日、上季度同日（帮助新用户也有温故知新体验）
	windows = append(windows,
		candidateWindow{date: targetDate.AddDate(0, -1, 0), label: "上月今天"},
		candidateWindow{date: targetDate.AddDate(0, 0, -7), label: "上周今天"},
	)

	var items []TodayOnThisDayItem
	seen := map[string]bool{}

	for _, w := range windows {
		if len(items) >= limit {
			break
		}
		dayStart := time.Date(w.date.Year(), w.date.Month(), w.date.Day(), 0, 0, 0, 0, time.Local).UnixMilli()
		dayEnd := time.Date(w.date.Year(), w.date.Month(), w.date.Day(), 23, 59, 59, 999_000_000, time.Local).UnixMilli()
		dateKey := w.date.Format("2006-01-02")

		// 1. 当天的高亮笔记
		if hs, err := s.todayHighlights(ctx, "WHERE a.archived_at IS NULL AND f.archived_at IS NULL AND h.created_at >= ? AND h.created_at <= ? ORDER BY h.created_at DESC LIMIT 2", dayStart, dayEnd); err == nil {
			for _, h := range hs {
				key := "h:" + h.ID
				if seen[key] || len(items) >= limit {
					continue
				}
				seen[key] = true
				items = append(items, TodayOnThisDayItem{
					Kind:        "highlight",
					PeriodLabel: w.label,
					DateKey:     dateKey,
					ArticleID:   h.ArticleID,
					Title:       h.ArticleTitle,
					FeedTitle:   h.FeedTitle,
					Quote:       h.Exact,
					Note:        h.Note,
					Color:       h.Color,
					HighlightID: h.ID,
				})
			}
		}

		// 2. 当天收藏的文章
		fRows, err := s.db.QueryContext(ctx, `
			SELECT a.id, a.title, f.title
			FROM favorites fav
			CROSS JOIN articles a ON a.id = fav.article_id
			JOIN feeds f ON f.id = a.feed_id
			WHERE a.archived_at IS NULL AND f.archived_at IS NULL
			  AND fav.created_at >= ? AND fav.created_at <= ?
			ORDER BY fav.created_at DESC LIMIT 2
		`, dayStart, dayEnd)
		if err == nil {
			for fRows.Next() {
				var aid, title, feedTitle string
				if err := fRows.Scan(&aid, &title, &feedTitle); err == nil {
					key := "a:" + aid
					if seen[key] || len(items) >= limit {
						continue
					}
					seen[key] = true
					items = append(items, TodayOnThisDayItem{
						Kind:        "favorite",
						PeriodLabel: w.label,
						DateKey:     dateKey,
						ArticleID:   aid,
						Title:       title,
						FeedTitle:   feedTitle,
					})
				}
			}
			fRows.Close()
		}

		// 3. 当天发布/拉取的文章（仅在往年或上月补充，避免上周普通文章刷屏）
		if w.label != "上周今天" && len(items) < limit {
			aRows, err := s.db.QueryContext(ctx, `
				SELECT a.id, a.title, f.title
				FROM articles a INDEXED BY articles_sort
				JOIN feeds f ON f.id = a.feed_id
				WHERE a.archived_at IS NULL AND f.archived_at IS NULL
				  AND COALESCE(f.system_kind, '') != ?
				  AND a.sort_at >= ? AND a.sort_at <= ?
				ORDER BY a.sort_at DESC LIMIT 2
			`, SystemKindReadLater, dayStart, dayEnd)
			if err == nil {
				for aRows.Next() {
					var aid, title, feedTitle string
					if err := aRows.Scan(&aid, &title, &feedTitle); err == nil {
						key := "a:" + aid
						if seen[key] || len(items) >= limit {
							continue
						}
						seen[key] = true
						items = append(items, TodayOnThisDayItem{
							Kind:        "article",
							PeriodLabel: w.label,
							DateKey:     dateKey,
							ArticleID:   aid,
							Title:       title,
							FeedTitle:   feedTitle,
						})
					}
				}
				aRows.Close()
			}
		}
	}

	return items, nil
}

func (s *Store) ListFeedPulse(ctx context.Context, startMs, endMs int64, excludedFeeds []string) ([]TodayFeedActivityRow, []TodayFailedFeedRow, error) {
	clauses := []string{
		"a.archived_at IS NULL",
		"f.archived_at IS NULL",
		"COALESCE(f.system_kind, '') != ?",
		"a.sort_at >= ?",
		"a.sort_at <= ?",
	}
	args := []any{SystemKindReadLater, startMs, endMs}
	if len(excludedFeeds) > 0 {
		raw, _ := json.Marshal(excludedFeeds)
		clauses = append(clauses, "f.id NOT IN (SELECT value FROM json_each(?))")
		args = append(args, string(raw))
	}

	activeRows, err := s.db.QueryContext(ctx, `
		SELECT
			f.id,
			f.title,
			COALESCE(f.icon_url, ''),
			COUNT(a.id) AS total,
			SUM(CASE WHEN COALESCE(rs.is_read, 0) = 0 THEN 1 ELSE 0 END) AS unread
		FROM articles a INDEXED BY articles_sort
		JOIN feeds f ON f.id = a.feed_id
		LEFT JOIN reading_states rs ON rs.article_id = a.id
		WHERE `+strings.Join(clauses, " AND ")+`
		GROUP BY f.id, f.title, f.icon_url
		ORDER BY total DESC, f.title ASC
		LIMIT 6
	`, args...)
	if err != nil {
		return nil, nil, err
	}
	defer activeRows.Close()

	var active []TodayFeedActivityRow
	for activeRows.Next() {
		var r TodayFeedActivityRow
		if err := activeRows.Scan(&r.FeedID, &r.Title, &r.Icon, &r.ArticleCount, &r.UnreadCount); err != nil {
			return nil, nil, err
		}
		active = append(active, r)
	}
	if err := activeRows.Err(); err != nil {
		return nil, nil, err
	}

	failRows, err := s.db.QueryContext(ctx, `
		SELECT id, title, COALESCE(icon_url, ''), error_count, last_error
		FROM feeds
		WHERE archived_at IS NULL AND COALESCE(system_kind, '') != ? AND error_count > 0
		ORDER BY error_count DESC, updated_at DESC
		LIMIT 6
	`, SystemKindReadLater)
	if err != nil {
		return active, nil, nil
	}
	defer failRows.Close()

	var failed []TodayFailedFeedRow
	for failRows.Next() {
		var r TodayFailedFeedRow
		if err := failRows.Scan(&r.FeedID, &r.Title, &r.Icon, &r.ErrorCount, &r.LastError); err != nil {
			return active, nil, err
		}
		failed = append(failed, r)
	}
	return active, failed, failRows.Err()
}

func (s *Store) GetTodayBriefing(ctx context.Context, dateKey string) (*TodayBriefingRow, error) {
	var row TodayBriefingRow
	err := s.db.QueryRowContext(ctx, `
		SELECT date_key, fingerprint, report_json, sources_json, model_name, generated_at
		FROM today_briefings
		WHERE date_key = ?
	`, dateKey).Scan(&row.DateKey, &row.Fingerprint, &row.ReportJSON, &row.SourcesJSON, &row.ModelName, &row.GeneratedAt)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &row, nil
}

func (s *Store) SaveTodayBriefing(ctx context.Context, row TodayBriefingRow) error {
	s.write.Lock()
	defer s.write.Unlock()
	_, err := s.db.ExecContext(ctx, `
		INSERT INTO today_briefings(date_key, fingerprint, report_json, sources_json, model_name, generated_at)
		VALUES(?, ?, ?, ?, ?, ?)
		ON CONFLICT(date_key) DO UPDATE SET
			fingerprint = excluded.fingerprint,
			report_json = excluded.report_json,
			sources_json = excluded.sources_json,
			model_name = excluded.model_name,
			generated_at = excluded.generated_at
	`, row.DateKey, row.Fingerprint, row.ReportJSON, row.SourcesJSON, row.ModelName, row.GeneratedAt)
	return err
}
