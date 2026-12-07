package database

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"sort"
	"strings"
	"time"
)

const (
	// MinEffectiveReadingSeconds 单次有效阅读门槛：>= 15 秒才计入统计。
	MinEffectiveReadingSeconds int64 = 15
	// RereadGapMillis 同一篇文章间隔超过 30 分钟再次阅读计为一次重读。
	RereadGapMillis int64 = 30 * 60 * 1000
	// MaxHeartbeatDeltaSeconds 单次心跳允许上报的最大增量，防止时钟跳变或休眠污染。
	MaxHeartbeatDeltaSeconds int64 = 120
)

type ReadingHeartbeatResult struct {
	SessionID       string `json:"session_id"`
	DurationSeconds int64  `json:"duration_seconds"`
	IsReread        bool   `json:"is_reread"`
	Effective       bool   `json:"effective"`
}

type ReadingStatsFilter struct {
	Range       string // "7d" | "30d" | "1y" | "all"
	HeatmapYear int    // 0 表示近 52 周，否则为具体自然年
	Now         time.Time
}

type ReadingOverview struct {
	TotalReadingSeconds int64 `json:"total_reading_seconds"`
	DailyAverageSeconds int64 `json:"daily_average_seconds"`
	ArticlesRead        int64 `json:"articles_read"`
	TotalSessions       int64 `json:"total_sessions"`
	RereadCount         int64 `json:"reread_count"`
	RereadArticles      int64 `json:"reread_articles"`
	CurrentStreakDays   int   `json:"current_streak_days"`
	LongestStreakDays   int   `json:"longest_streak_days"`
	ActiveDays          int   `json:"active_days"`
}

type ReadingHeatmapDay struct {
	DayKey         string `json:"day_key"`
	ReadingSeconds int64  `json:"reading_seconds"`
	ArticlesRead   int64  `json:"articles_read"`
	ArticlesAdded  int64  `json:"articles_added"`
	AICalls        int64  `json:"ai_calls"`
}

type ReadingCategoryStat struct {
	CategoryID     string `json:"category_id"`
	Name           string `json:"name"`
	Color          string `json:"color"`
	ReadingSeconds int64  `json:"reading_seconds"`
	ArticlesRead   int64  `json:"articles_read"`
	Sessions       int64  `json:"sessions"`
}

type ReadingFeedStat struct {
	FeedID         string `json:"feed_id"`
	Title          string `json:"title"`
	ReadingSeconds int64  `json:"reading_seconds"`
	ArticlesRead   int64  `json:"articles_read"`
	Sessions       int64  `json:"sessions"`
}

type RereadArticleStat struct {
	ArticleID      string `json:"article_id"`
	Title          string `json:"title"`
	FeedTitle      string `json:"feed_title"`
	ReadSessions   int64  `json:"read_sessions"`
	RereadCount    int64  `json:"reread_count"`
	ReadingSeconds int64  `json:"reading_seconds"`
	LastReadAt     int64  `json:"last_read_at"`
}

type AIFeatureStat struct {
	Feature      string `json:"feature"` // "chat" | "translation" | "summary" | "evaluation"
	Label        string `json:"label"`
	Calls        int64  `json:"calls"`
	InputTokens  int64  `json:"input_tokens"`
	OutputTokens int64  `json:"output_tokens"`
}

type AIModelStat struct {
	Model        string `json:"model"`
	Calls        int64  `json:"calls"`
	InputTokens  int64  `json:"input_tokens"`
	OutputTokens int64  `json:"output_tokens"`
}

type AIUsageStats struct {
	TotalCalls       int64           `json:"total_calls"`
	InputTokens      int64           `json:"input_tokens"`
	OutputTokens     int64           `json:"output_tokens"`
	ChatTurns        int64           `json:"chat_turns"`
	ToolCalls        int64           `json:"tool_calls"`
	TranslationCount int64           `json:"translation_count"`
	SummaryCount     int64           `json:"summary_count"`
	EvaluationCount  int64           `json:"evaluation_count"`
	ByFeature        []AIFeatureStat `json:"by_feature"`
	ByModel          []AIModelStat   `json:"by_model"`
}

type ReadingStatsSnapshot struct {
	Range              string                `json:"range"`
	HeatmapYear        int                   `json:"heatmap_year"`
	HeatmapStart       string                `json:"heatmap_start"`
	HeatmapEnd         string                `json:"heatmap_end"`
	AvailableYears     []int                 `json:"available_years"`
	Overview           ReadingOverview       `json:"overview"`
	Heatmap            []ReadingHeatmapDay   `json:"heatmap"`
	Categories         []ReadingCategoryStat `json:"categories"`
	Feeds              []ReadingFeedStat     `json:"feeds"`
	RereadArticles     []RereadArticleStat   `json:"reread_articles"`
	HourlyDistribution []int64               `json:"hourly_distribution"`
	AI                 AIUsageStats          `json:"ai"`
}

type ReadingDayArticle struct {
	ArticleID      string `json:"article_id"`
	Title          string `json:"title"`
	FeedTitle      string `json:"feed_title"`
	ReadingSeconds int64  `json:"reading_seconds"`
	Sessions       int64  `json:"sessions"`
	HasReread      bool   `json:"has_reread"`
}

type ReadingDayDetail struct {
	DayKey         string              `json:"day_key"`
	ReadingSeconds int64               `json:"reading_seconds"`
	ArticlesRead   int64               `json:"articles_read"`
	ArticlesAdded  int64               `json:"articles_added"`
	AICalls        int64               `json:"ai_calls"`
	Articles       []ReadingDayArticle `json:"articles"`
}

// RecordReadingHeartbeat 以采集时间归集活跃秒数，只有整次会话达到门槛后才计入统计。
func (s *Store) RecordReadingHeartbeat(ctx context.Context, sessionID, articleID string, deltaSeconds int64, startedAt, endedAt time.Time) (ReadingHeartbeatResult, error) {
	sessionID = strings.TrimSpace(sessionID)
	articleID = strings.TrimSpace(articleID)
	result := ReadingHeartbeatResult{SessionID: sessionID}
	if sessionID == "" || articleID == "" || startedAt.IsZero() || endedAt.Before(startedAt) {
		return result, ErrInvalidInput
	}
	deltaSeconds = min(deltaSeconds, MaxHeartbeatDeltaSeconds, int64(endedAt.Sub(startedAt)/time.Second))
	if deltaSeconds <= 0 {
		return result, nil
	}

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return result, err
	}
	defer func() { _ = tx.Rollback() }()

	var resetAt int64
	if err := tx.QueryRowContext(ctx, "SELECT reset_at FROM reading_stats_state WHERE id = 1").Scan(&resetAt); err != nil {
		return result, err
	}
	if startedAt.UnixMilli() <= resetAt {
		return result, nil
	}

	var existingArticle string
	var duration, reread int64
	err = tx.QueryRowContext(ctx, `SELECT article_id, duration_seconds, is_reread
		FROM article_reading_sessions WHERE id = ?`, sessionID).Scan(&existingArticle, &duration, &reread)
	switch {
	case errors.Is(err, sql.ErrNoRows):
		var exists int
		if err := tx.QueryRowContext(ctx, "SELECT 1 FROM articles WHERE id = ?", articleID).Scan(&exists); err != nil {
			if errors.Is(err, sql.ErrNoRows) {
				return result, ErrNotFound
			}
			return result, err
		}
		var lastEffective sql.NullInt64
		err = tx.QueryRowContext(ctx, `SELECT MAX(last_active_at) FROM article_reading_sessions
			WHERE article_id = ? AND duration_seconds >= ?`, articleID, MinEffectiveReadingSeconds).Scan(&lastEffective)
		if err != nil {
			return result, err
		}
		if lastEffective.Valid && startedAt.UnixMilli()-lastEffective.Int64 > RereadGapMillis {
			reread = 1
		}
		_, err = tx.ExecContext(ctx, `INSERT INTO article_reading_sessions
			(id, article_id, started_at, last_active_at, duration_seconds, is_reread, day_key)
			VALUES (?, ?, ?, ?, ?, ?, ?)`,
			sessionID, articleID, startedAt.UnixMilli(), endedAt.UnixMilli(), deltaSeconds, reread, startedAt.Local().Format(time.DateOnly))
	case err != nil:
		return result, err
	case existingArticle != articleID:
		return result, ErrInvalidInput
	default:
		_, err = tx.ExecContext(ctx, `UPDATE article_reading_sessions
			SET duration_seconds = duration_seconds + ?, last_active_at = MAX(last_active_at, ?) WHERE id = ?`,
			deltaSeconds, endedAt.UnixMilli(), sessionID)
	}
	if err != nil {
		return result, err
	}

	// 每次最多 120 秒。按每个活跃秒的中点定位本地日历和小时，覆盖跨午夜与时区偏移变化。
	type slot struct {
		day  string
		hour int
	}
	buckets := make(map[slot]int64, 2)
	begin := endedAt.Add(-time.Duration(deltaSeconds) * time.Second)
	for second := range deltaSeconds {
		local := begin.Add(time.Duration(second)*time.Second + 500*time.Millisecond).Local()
		buckets[slot{day: local.Format(time.DateOnly), hour: local.Hour()}]++
	}
	for key, seconds := range buckets {
		_, err := tx.ExecContext(ctx, `INSERT INTO article_reading_activity(session_id, day_key, hour, duration_seconds)
			VALUES (?, ?, ?, ?)
			ON CONFLICT(session_id, day_key, hour) DO UPDATE SET duration_seconds = duration_seconds + excluded.duration_seconds`,
			sessionID, key.day, key.hour, seconds)
		if err != nil {
			return result, err
		}
	}
	if err := tx.Commit(); err != nil {
		return result, err
	}
	result.DurationSeconds = duration + deltaSeconds
	result.IsReread = reread == 1
	result.Effective = result.DurationSeconds >= MinEffectiveReadingSeconds
	return result, nil
}

// ResetReadingStats 同时清空会话和按时段归集的记录，并丢弃重置前会话的迟到心跳。
func (s *Store) ResetReadingStats(ctx context.Context) error {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback() }()
	if _, err := tx.ExecContext(ctx, "UPDATE reading_stats_state SET reset_at = ? WHERE id = 1", time.Now().UnixMilli()); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, "DELETE FROM article_reading_sessions"); err != nil {
		return err
	}
	return tx.Commit()
}

func resolveStatsRange(rangeKey string, now time.Time) (normalized string, sinceMs int64, spanDays int) {
	local := now.Local()
	todayStart := time.Date(local.Year(), local.Month(), local.Day(), 0, 0, 0, 0, local.Location())
	switch rangeKey {
	case "7d":
		return "7d", todayStart.AddDate(0, 0, -6).UTC().UnixMilli(), 7
	case "1y":
		return "1y", todayStart.AddDate(0, 0, -364).UTC().UnixMilli(), 365
	case "all":
		return "all", 0, 0
	default:
		return "30d", todayStart.AddDate(0, 0, -29).UTC().UnixMilli(), 30
	}
}

func resolveHeatmapWindow(year int, now time.Time) (startDate, endDate time.Time) {
	local := now.Local()
	today := time.Date(local.Year(), local.Month(), local.Day(), 0, 0, 0, 0, local.Location())
	if year > 0 {
		start := time.Date(year, time.January, 1, 0, 0, 0, 0, local.Location())
		end := time.Date(year, time.December, 31, 0, 0, 0, 0, local.Location())
		return start, end
	}
	// 近 52 周：从 52 周前的周日到今天
	start := today.AddDate(0, 0, -364)
	start = start.AddDate(0, 0, -int(start.Weekday()))
	return start, today
}

// GetReadingStats 聚合阅读总览、热力图、分类/订阅/重读排行、24 小时时段及 AI 用量统计。
func (s *Store) GetReadingStats(ctx context.Context, filter ReadingStatsFilter) (ReadingStatsSnapshot, error) {
	now := filter.Now
	if now.IsZero() {
		now = time.Now()
	}
	rangeKey, sinceMs, spanDays := resolveStatsRange(filter.Range, now)
	var sinceKey string
	if sinceMs != 0 {
		sinceKey = time.UnixMilli(sinceMs).Local().Format(time.DateOnly)
	}
	hmStart, hmEnd := resolveHeatmapWindow(filter.HeatmapYear, now)
	hmStartKey := hmStart.Format("2006-01-02")
	hmEndKey := hmEnd.Format("2006-01-02")
	hmStartMs := hmStart.UTC().UnixMilli()
	hmEndExclusiveMs := hmEnd.AddDate(0, 0, 1).UTC().UnixMilli()

	snap := ReadingStatsSnapshot{
		Range:              rangeKey,
		HeatmapYear:        filter.HeatmapYear,
		HeatmapStart:       hmStartKey,
		HeatmapEnd:         hmEndKey,
		AvailableYears:     []int{},
		Heatmap:            []ReadingHeatmapDay{},
		Categories:         []ReadingCategoryStat{},
		Feeds:              []ReadingFeedStat{},
		RereadArticles:     []RereadArticleStat{},
		HourlyDistribution: make([]int64, 24),
		AI: AIUsageStats{
			ByFeature: []AIFeatureStat{},
			ByModel:   []AIModelStat{},
		},
	}

	// 1. 总览统计（仅统计有效阅读 >= 15 秒）
	if err := s.db.QueryRowContext(ctx, `
		SELECT
			COALESCE(SUM(activity.duration_seconds), 0),
			COUNT(DISTINCT session.article_id),
			COUNT(DISTINCT session.id),
			COUNT(DISTINCT CASE WHEN session.is_reread = 1 THEN session.id END),
			COUNT(DISTINCT CASE WHEN session.is_reread = 1 THEN session.article_id END),
			COUNT(DISTINCT activity.day_key)
		FROM article_reading_activity activity
		JOIN article_reading_sessions session ON session.id = activity.session_id
		WHERE session.duration_seconds >= ? AND activity.day_key >= ?
	`, MinEffectiveReadingSeconds, sinceKey).Scan(
		&snap.Overview.TotalReadingSeconds,
		&snap.Overview.ArticlesRead,
		&snap.Overview.TotalSessions,
		&snap.Overview.RereadCount,
		&snap.Overview.RereadArticles,
		&snap.Overview.ActiveDays,
	); err != nil {
		return snap, fmt.Errorf("overview query: %w", err)
	}

	if snap.Overview.TotalReadingSeconds > 0 {
		denom := spanDays
		if denom <= 0 {
			denom = snap.Overview.ActiveDays
		}
		if denom > 0 {
			snap.Overview.DailyAverageSeconds = snap.Overview.TotalReadingSeconds / int64(denom)
		}
	}

	// 2. 连续阅读天数（Streak）与可选年份
	streakDays, err := s.loadEffectiveReadingDays(ctx)
	if err != nil {
		return snap, err
	}
	snap.Overview.CurrentStreakDays, snap.Overview.LongestStreakDays = computeStreaks(streakDays, now.Local())

	yearsSet := map[int]struct{}{now.Local().Year(): {}}
	for _, d := range streakDays {
		if len(d) >= 4 {
			if y, err := time.Parse("2006-01-02", d); err == nil {
				yearsSet[y.Year()] = struct{}{}
			}
		}
	}
	if err := s.collectArticleAndAIYears(ctx, yearsSet); err != nil {
		return snap, err
	}
	for y := range yearsSet {
		snap.AvailableYears = append(snap.AvailableYears, y)
	}
	sort.Sort(sort.Reverse(sort.IntSlice(snap.AvailableYears)))

	// 3. 热力图按天聚合（先建日期桶，再填充 4 个维度）
	dayMap := make(map[string]*ReadingHeatmapDay, 372)
	for cur := hmStart; !cur.After(hmEnd); cur = cur.AddDate(0, 0, 1) {
		k := cur.Format("2006-01-02")
		dayMap[k] = &ReadingHeatmapDay{DayKey: k}
	}

	// 3a. 热力图：阅读时长 + 有效阅读文章数
	rows, err := s.db.QueryContext(ctx, `
		SELECT activity.day_key, SUM(activity.duration_seconds), COUNT(DISTINCT session.article_id)
		FROM article_reading_activity activity
		JOIN article_reading_sessions session ON session.id = activity.session_id
		WHERE session.duration_seconds >= ? AND activity.day_key BETWEEN ? AND ?
		GROUP BY activity.day_key
	`, MinEffectiveReadingSeconds, hmStartKey, hmEndKey)
	if err != nil {
		return snap, fmt.Errorf("heatmap reading query: %w", err)
	}
	for rows.Next() {
		var day string
		var secs, cnt int64
		if err := rows.Scan(&day, &secs, &cnt); err != nil {
			_ = rows.Close()
			return snap, err
		}
		if bucket, ok := dayMap[day]; ok {
			bucket.ReadingSeconds = secs
			bucket.ArticlesRead = cnt
		}
	}
	_ = rows.Close()

	// 3b. 热力图：当天新增文章数（articles.fetched_at）
	addedRows, err := s.db.QueryContext(ctx, `
		SELECT fetched_at FROM articles WHERE fetched_at >= ? AND fetched_at < ?
	`, hmStartMs, hmEndExclusiveMs)
	if err != nil {
		return snap, fmt.Errorf("heatmap added query: %w", err)
	}
	for addedRows.Next() {
		var ts int64
		if err := addedRows.Scan(&ts); err != nil {
			_ = addedRows.Close()
			return snap, err
		}
		k := time.UnixMilli(ts).Local().Format("2006-01-02")
		if bucket, ok := dayMap[k]; ok {
			bucket.ArticlesAdded++
		}
	}
	_ = addedRows.Close()

	// 4. 24 小时时段分布
	hourRows, err := s.db.QueryContext(ctx, `
		SELECT activity.hour, SUM(activity.duration_seconds)
		FROM article_reading_activity activity
		JOIN article_reading_sessions session ON session.id = activity.session_id
		WHERE session.duration_seconds >= ? AND activity.day_key >= ?
		GROUP BY activity.hour
	`, MinEffectiveReadingSeconds, sinceKey)
	if err != nil {
		return snap, fmt.Errorf("hourly query: %w", err)
	}
	for hourRows.Next() {
		var hour int
		var secs int64
		if err := hourRows.Scan(&hour, &secs); err != nil {
			_ = hourRows.Close()
			return snap, err
		}
		snap.HourlyDistribution[hour] = secs
	}
	_ = hourRows.Close()

	// 5. 按分类统计
	catRows, err := s.db.QueryContext(ctx, `
		SELECT
			COALESCE(c.id, ''),
			COALESCE(c.name, '未分类'),
			COALESCE(c.color, ''),
			COALESCE(SUM(activity.duration_seconds), 0) AS total_sec,
			COUNT(DISTINCT s.article_id) AS article_cnt,
			COUNT(DISTINCT s.id) AS session_cnt
		FROM article_reading_activity activity
		JOIN article_reading_sessions s ON s.id = activity.session_id
		LEFT JOIN effective_article_categories eac ON eac.article_id = s.article_id
		LEFT JOIN categories c ON c.id = eac.category_id
		WHERE s.duration_seconds >= ? AND activity.day_key >= ?
		GROUP BY COALESCE(c.id, ''), COALESCE(c.name, '未分类'), COALESCE(c.color, '')
		ORDER BY total_sec DESC, article_cnt DESC
		LIMIT 20
	`, MinEffectiveReadingSeconds, sinceKey)
	if err != nil {
		return snap, fmt.Errorf("category stats query: %w", err)
	}
	for catRows.Next() {
		var item ReadingCategoryStat
		if err := catRows.Scan(&item.CategoryID, &item.Name, &item.Color, &item.ReadingSeconds, &item.ArticlesRead, &item.Sessions); err != nil {
			_ = catRows.Close()
			return snap, err
		}
		snap.Categories = append(snap.Categories, item)
	}
	_ = catRows.Close()

	// 6. 按订阅源排行 Top 15
	feedRows, err := s.db.QueryContext(ctx, `
		SELECT
			a.feed_id,
			COALESCE(f.title, '未知订阅'),
			COALESCE(SUM(activity.duration_seconds), 0) AS total_sec,
			COUNT(DISTINCT s.article_id) AS article_cnt,
			COUNT(DISTINCT s.id) AS session_cnt
		FROM article_reading_activity activity
		JOIN article_reading_sessions s ON s.id = activity.session_id
		JOIN articles a ON a.id = s.article_id
		LEFT JOIN feeds f ON f.id = a.feed_id
		WHERE s.duration_seconds >= ? AND activity.day_key >= ?
		GROUP BY a.feed_id, COALESCE(f.title, '未知订阅')
		ORDER BY total_sec DESC, article_cnt DESC
		LIMIT 15
	`, MinEffectiveReadingSeconds, sinceKey)
	if err != nil {
		return snap, fmt.Errorf("feed stats query: %w", err)
	}
	for feedRows.Next() {
		var item ReadingFeedStat
		if err := feedRows.Scan(&item.FeedID, &item.Title, &item.ReadingSeconds, &item.ArticlesRead, &item.Sessions); err != nil {
			_ = feedRows.Close()
			return snap, err
		}
		snap.Feeds = append(snap.Feeds, item)
	}
	_ = feedRows.Close()

	// 7. 重复阅读榜 Top 15
	rereadRows, err := s.db.QueryContext(ctx, `
		SELECT
			s.article_id,
			COALESCE(a.title, '无标题文章'),
			COALESCE(f.title, ''),
			COUNT(DISTINCT s.id) AS read_sessions,
			COUNT(DISTINCT CASE WHEN s.is_reread = 1 THEN s.id END) AS reread_cnt,
			COALESCE(SUM(activity.duration_seconds), 0) AS total_sec,
			MAX(s.last_active_at) AS last_read_at
		FROM article_reading_activity activity
		JOIN article_reading_sessions s ON s.id = activity.session_id
		JOIN articles a ON a.id = s.article_id
		LEFT JOIN feeds f ON f.id = a.feed_id
		WHERE s.duration_seconds >= ? AND activity.day_key >= ?
		GROUP BY s.article_id, a.title, f.title
		HAVING reread_cnt > 0 OR read_sessions > 1
		ORDER BY reread_cnt DESC, total_sec DESC
		LIMIT 15
	`, MinEffectiveReadingSeconds, sinceKey)
	if err != nil {
		return snap, fmt.Errorf("reread stats query: %w", err)
	}
	for rereadRows.Next() {
		var item RereadArticleStat
		if err := rereadRows.Scan(&item.ArticleID, &item.Title, &item.FeedTitle, &item.ReadSessions, &item.RereadCount, &item.ReadingSeconds, &item.LastReadAt); err != nil {
			_ = rereadRows.Close()
			return snap, err
		}
		snap.RereadArticles = append(snap.RereadArticles, item)
	}
	_ = rereadRows.Close()

	// 8. AI 使用情况统计 + 填充热力图 AI 活跃次数
	aiStats, err := s.loadAIUsageStats(ctx, sinceMs, hmStartMs, hmEndExclusiveMs, dayMap)
	if err != nil {
		return snap, fmt.Errorf("ai stats query: %w", err)
	}
	snap.AI = aiStats

	// 按日期顺序输出热力图数组
	for cur := hmStart; !cur.After(hmEnd); cur = cur.AddDate(0, 0, 1) {
		snap.Heatmap = append(snap.Heatmap, *dayMap[cur.Format("2006-01-02")])
	}

	return snap, nil
}

// GetReadingDayDetail 返回某一天的阅读文章明细及当天指标。
func (s *Store) GetReadingDayDetail(ctx context.Context, dayKey string) (ReadingDayDetail, error) {
	dayKey = strings.TrimSpace(dayKey)
	dayTime, err := time.ParseInLocation("2006-01-02", dayKey, time.Local)
	if err != nil {
		return ReadingDayDetail{}, fmt.Errorf("无效日期格式: %s", dayKey)
	}
	startMs := dayTime.UTC().UnixMilli()
	endMs := dayTime.AddDate(0, 0, 1).UTC().UnixMilli()

	detail := ReadingDayDetail{
		DayKey:   dayKey,
		Articles: []ReadingDayArticle{},
	}

	rows, err := s.db.QueryContext(ctx, `
		WITH article_totals AS (
			SELECT session.article_id, a.title, COALESCE(f.title, '') AS feed_title,
				SUM(activity.duration_seconds) AS reading_seconds, COUNT(DISTINCT session.id) AS sessions,
				MAX(session.is_reread) AS has_reread
			FROM article_reading_activity activity
			JOIN article_reading_sessions session ON session.id = activity.session_id
			JOIN articles a ON a.id = session.article_id
			LEFT JOIN feeds f ON f.id = a.feed_id
			WHERE session.duration_seconds >= ? AND activity.day_key = ?
			GROUP BY session.article_id, a.title, f.title
		)
		SELECT *, SUM(reading_seconds) OVER (), COUNT(*) OVER ()
		FROM article_totals ORDER BY reading_seconds DESC, article_id LIMIT 50
	`, MinEffectiveReadingSeconds, dayKey)
	if err != nil {
		return detail, err
	}
	for rows.Next() {
		var item ReadingDayArticle
		if err := rows.Scan(&item.ArticleID, &item.Title, &item.FeedTitle, &item.ReadingSeconds, &item.Sessions,
			&item.HasReread, &detail.ReadingSeconds, &detail.ArticlesRead); err != nil {
			_ = rows.Close()
			return detail, err
		}
		detail.Articles = append(detail.Articles, item)
	}
	if err := rows.Err(); err != nil {
		return detail, err
	}
	if err := rows.Close(); err != nil {
		return detail, err
	}
	if err := s.db.QueryRowContext(ctx, `SELECT COUNT(*) FROM articles WHERE fetched_at >= ? AND fetched_at < ?`,
		startMs, endMs).Scan(&detail.ArticlesAdded); err != nil {
		return detail, err
	}
	err = s.db.QueryRowContext(ctx, aiUsageSQL+`SELECT COUNT(*) FROM usage`, startMs, endMs).Scan(&detail.AICalls)
	return detail, err
}

func (s *Store) loadEffectiveReadingDays(ctx context.Context) ([]string, error) {
	rows, err := s.db.QueryContext(ctx, `
		SELECT DISTINCT activity.day_key
		FROM article_reading_activity activity
		JOIN article_reading_sessions session ON session.id = activity.session_id
		WHERE session.duration_seconds >= ?
		ORDER BY activity.day_key ASC
	`, MinEffectiveReadingSeconds)
	if err != nil {
		return nil, err
	}
	defer func() { _ = rows.Close() }()
	var days []string
	for rows.Next() {
		var d string
		if err := rows.Scan(&d); err != nil {
			return nil, err
		}
		days = append(days, d)
	}
	return days, rows.Err()
}

func (s *Store) collectArticleAndAIYears(ctx context.Context, years map[int]struct{}) error {
	var minArticle, maxArticle sql.NullInt64
	if err := s.db.QueryRowContext(ctx, `SELECT MIN(fetched_at), MAX(fetched_at) FROM articles`).Scan(&minArticle, &maxArticle); err == nil {
		if minArticle.Valid && maxArticle.Valid {
			y1 := time.UnixMilli(minArticle.Int64).Local().Year()
			y2 := time.UnixMilli(maxArticle.Int64).Local().Year()
			for y := y1; y <= y2 && y <= time.Now().Local().Year()+1; y++ {
				if y >= 2000 {
					years[y] = struct{}{}
				}
			}
		}
	}
	return nil
}

func computeStreaks(sortedDays []string, nowLocal time.Time) (current int, longest int) {
	if len(sortedDays) == 0 {
		return 0, 0
	}
	daySet := make(map[string]struct{}, len(sortedDays))
	var parsed []time.Time
	for _, s := range sortedDays {
		t, err := time.ParseInLocation("2006-01-02", s, nowLocal.Location())
		if err != nil {
			continue
		}
		daySet[s] = struct{}{}
		parsed = append(parsed, t)
	}
	if len(parsed) == 0 {
		return 0, 0
	}
	run := 1
	longest = 1
	for i := 1; i < len(parsed); i++ {
		diff := int(parsed[i].Sub(parsed[i-1]).Hours()/24 + 0.5)
		if diff == 1 {
			run++
			if run > longest {
				longest = run
			}
		} else if diff > 1 {
			run = 1
		}
	}

	today := time.Date(nowLocal.Year(), nowLocal.Month(), nowLocal.Day(), 0, 0, 0, 0, nowLocal.Location())
	cursor := today
	if _, ok := daySet[cursor.Format("2006-01-02")]; !ok {
		// 如果今天还没读，但昨天读了，连续天数依然保持
		cursor = today.AddDate(0, 0, -1)
	}
	for {
		if _, ok := daySet[cursor.Format("2006-01-02")]; !ok {
			break
		}
		current++
		cursor = cursor.AddDate(0, 0, -1)
	}
	return current, longest
}

// 单日、热力图和总览共用记录来源和时间边界。摘要记录目前没有 Token 字段。
const aiUsageSQL = `
	WITH usage(feature, model, input_tokens, output_tokens, used_at) AS (
		SELECT 'chat', model_name, input_tokens, output_tokens, created_at FROM chat_usage_records
		WHERE created_at >= ?1 AND (?2 = 0 OR created_at < ?2)
		UNION ALL
		SELECT 'translation', model_id, COALESCE(input_tokens, 0), COALESCE(output_tokens, 0), updated_at FROM article_translations
		WHERE (status IN ('ready', 'partial', 'completed') OR input_tokens > 0 OR output_tokens > 0)
		  AND updated_at >= ?1 AND (?2 = 0 OR updated_at < ?2)
		UNION ALL
		SELECT 'summary', model_id, 0, 0, updated_at FROM article_summaries
		WHERE status = 'generated' AND updated_at >= ?1 AND (?2 = 0 OR updated_at < ?2)
		UNION ALL
		SELECT 'evaluation', model_id, COALESCE(input_tokens, 0), COALESCE(output_tokens, 0), evaluated_at FROM article_ai_results
		WHERE evaluated_at >= ?1 AND (?2 = 0 OR evaluated_at < ?2)
	)
`

func (s *Store) loadAIUsageStats(
	ctx context.Context,
	sinceMs int64,
	hmStartMs int64,
	hmEndExclusiveMs int64,
	dayMap map[string]*ReadingHeatmapDay,
) (AIUsageStats, error) {
	stats := AIUsageStats{ByFeature: []AIFeatureStat{
		{Feature: "chat", Label: "AI 对话"},
		{Feature: "translation", Label: "正文翻译"},
		{Feature: "summary", Label: "文章摘要"},
		{Feature: "evaluation", Label: "自动评估"},
	}}
	features := make(map[string]*AIFeatureStat, len(stats.ByFeature))
	for i := range stats.ByFeature {
		feature := &stats.ByFeature[i]
		features[feature.Feature] = feature
	}
	byModel := map[string]*AIModelStat{}
	rows, err := s.db.QueryContext(ctx, aiUsageSQL+`SELECT * FROM usage`, min(sinceMs, hmStartMs), int64(0))
	if err != nil {
		return stats, err
	}
	for rows.Next() {
		var feature, model string
		var input, output, timestamp int64
		if err := rows.Scan(&feature, &model, &input, &output, &timestamp); err != nil {
			_ = rows.Close()
			return stats, err
		}
		if timestamp >= hmStartMs && timestamp < hmEndExclusiveMs {
			if day := dayMap[time.UnixMilli(timestamp).Local().Format(time.DateOnly)]; day != nil {
				day.AICalls++
			}
		}
		if timestamp < sinceMs {
			continue
		}
		f := features[feature]
		f.Calls++
		f.InputTokens += input
		f.OutputTokens += output
		model = strings.TrimSpace(model)
		if model == "" {
			model = "未记录模型"
		}
		if byModel[model] == nil {
			byModel[model] = &AIModelStat{Model: model}
		}
		m := byModel[model]
		m.Calls++
		m.InputTokens += input
		m.OutputTokens += output
	}
	if err := rows.Err(); err != nil {
		return stats, err
	}
	if err := rows.Close(); err != nil {
		return stats, err
	}
	if err := s.db.QueryRowContext(ctx, `SELECT COUNT(*) FROM chat_tool_audit WHERE started_at >= ?`, sinceMs).Scan(&stats.ToolCalls); err != nil {
		return stats, err
	}
	stats.ChatTurns = features["chat"].Calls
	stats.TranslationCount = features["translation"].Calls
	stats.SummaryCount = features["summary"].Calls
	stats.EvaluationCount = features["evaluation"].Calls
	for _, f := range stats.ByFeature {
		stats.TotalCalls += f.Calls
		stats.InputTokens += f.InputTokens
		stats.OutputTokens += f.OutputTokens
	}

	models := make([]AIModelStat, 0, len(byModel))
	for _, m := range byModel {
		models = append(models, *m)
	}
	sort.Slice(models, func(i, j int) bool {
		ti := models[i].InputTokens + models[i].OutputTokens
		tj := models[j].InputTokens + models[j].OutputTokens
		if ti != tj {
			return ti > tj
		}
		if models[i].Calls != models[j].Calls {
			return models[i].Calls > models[j].Calls
		}
		return models[i].Model < models[j].Model
	})
	if len(models) > 15 {
		models = models[:15]
	}
	stats.ByModel = models

	return stats, nil
}
