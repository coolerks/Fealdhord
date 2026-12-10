package database

import (
	"context"
	"database/sql"
	"sort"
	"strings"
	"time"
)

type ArticleStatsQuery struct {
	Scope    ArticleScope `json:"scope,omitempty"`
	Days     *int         `json:"days,omitempty"`
	Since    string       `json:"since,omitempty"`
	Until    string       `json:"until,omitempty"`
	TopFeeds int          `json:"top_feeds,omitempty"`
}

type ArticleDailyStat struct {
	Date   string `json:"date"`
	Count  int64  `json:"count"`
	Unread int64  `json:"unread"`
}

type ArticleFeedStat struct {
	FeedID    string `json:"feed_id"`
	FeedTitle string `json:"feed_title"`
	Count     int64  `json:"count"`
	Unread    int64  `json:"unread"`
}

type ArticleCategoryStat struct {
	CategoryID string `json:"category_id"`
	Name       string `json:"name"`
	Count      int64  `json:"count"`
}

type ArticleStatsSnapshot struct {
	Scope       ArticleScope          `json:"scope"`
	RangeDays   int                   `json:"range_days"`
	Since       string                `json:"since,omitempty"`
	Until       string                `json:"until,omitempty"`
	Timezone    string                `json:"timezone"`
	Total       int64                 `json:"total"`
	Unread      int64                 `json:"unread"`
	Favorites   int64                 `json:"favorites"`
	InRange     int64                 `json:"in_range"`
	InRangeRead int64                 `json:"in_range_read"`
	OldestAt    string                `json:"oldest_at,omitempty"`
	NewestAt    string                `json:"newest_at,omitempty"`
	Daily       []ArticleDailyStat    `json:"daily"`
	ByFeed      []ArticleFeedStat     `json:"by_feed"`
	ByCategory  []ArticleCategoryStat `json:"by_category"`
}

// ArticleUpdateStats 返回文章库的总量、时间范围内按日更新频次及按订阅/分类分布。
func (s *Store) ArticleUpdateStats(ctx context.Context, req ArticleStatsQuery) (ArticleStatsSnapshot, error) {
	scope := req.Scope
	if scope.Kind == "" {
		scope.Kind = "all"
	}
	switch scope.Kind {
	case "all", "unread", "favorites":
		if scope.ID != "" {
			return ArticleStatsSnapshot{}, ErrInvalidInput
		}
	case "feed", "category":
		if scope.ID == "" || len(scope.ID) > 256 {
			return ArticleStatsSnapshot{}, ErrInvalidInput
		}
	default:
		return ArticleStatsSnapshot{}, ErrInvalidInput
	}

	topFeeds := req.TopFeeds
	if topFeeds <= 0 {
		topFeeds = 15
	}
	if topFeeds > 50 {
		topFeeds = 50
	}

	now := time.Now().In(time.Local)
	sinceMS, hasSince, err := parseArticleTimeBound(req.Since, false)
	if err != nil {
		return ArticleStatsSnapshot{}, err
	}
	untilMS, hasUntil, err := parseArticleTimeBound(req.Until, true)
	if err != nil {
		return ArticleStatsSnapshot{}, err
	}
	if hasSince && hasUntil && sinceMS > untilMS {
		return ArticleStatsSnapshot{}, ErrInvalidInput
	}

	rangeDays := 30
	if req.Days != nil {
		if *req.Days < 0 || *req.Days > 3650 {
			return ArticleStatsSnapshot{}, ErrInvalidInput
		}
		rangeDays = *req.Days
	} else if hasSince || hasUntil {
		rangeDays = 0
	}
	if !hasSince && rangeDays > 0 {
		startDay := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, time.Local).AddDate(0, 0, -(rangeDays - 1))
		sinceMS = startDay.UnixMilli()
		hasSince = true
	}

	tx, err := s.db.BeginTx(ctx, &sql.TxOptions{ReadOnly: true})
	if err != nil {
		return ArticleStatsSnapshot{}, err
	}
	defer tx.Rollback()

	baseConds := []string{"a.archived_at IS NULL"}
	baseArgs := []any{}
	if scope.Kind != "favorites" {
		baseConds = append(baseConds, "f.archived_at IS NULL")
	}
	if scope.Kind == "feed" {
		baseConds = append(baseConds, "a.feed_id=?")
		baseArgs = append(baseArgs, scope.ID)
	}
	if scope.Kind == "category" {
		baseConds = append(baseConds, "EXISTS(SELECT 1 FROM effective_article_categories ec WHERE ec.article_id=a.id AND ec.category_id=?)")
		baseArgs = append(baseArgs, scope.ID)
	}
	if scope.Kind == "unread" {
		baseConds = append(baseConds, "COALESCE(r.is_read,0)=0")
	}
	if scope.Kind == "favorites" {
		baseConds = append(baseConds, "fav.article_id IS NOT NULL")
	}

	baseWhere := strings.Join(baseConds, " AND ")
	out := ArticleStatsSnapshot{
		Scope:      scope,
		RangeDays:  rangeDays,
		Timezone:   now.Location().String(),
		Daily:      []ArticleDailyStat{},
		ByFeed:     []ArticleFeedStat{},
		ByCategory: []ArticleCategoryStat{},
	}
	if hasSince {
		out.Since = time.UnixMilli(sinceMS).In(time.Local).Format(time.RFC3339)
	}
	if hasUntil {
		out.Until = time.UnixMilli(untilMS).In(time.Local).Format(time.RFC3339)
	}

	var oldest, newest sql.NullInt64
	overviewSQL := `
		SELECT COUNT(*),
		       COALESCE(SUM(CASE WHEN COALESCE(r.is_read,0)=0 THEN 1 ELSE 0 END), 0),
		       COALESCE(SUM(CASE WHEN fav.article_id IS NOT NULL THEN 1 ELSE 0 END), 0),
		       MIN(a.sort_at),
		       MAX(a.sort_at)
		FROM articles a
		JOIN feeds f ON f.id = a.feed_id
		LEFT JOIN reading_states r ON r.article_id = a.id
		LEFT JOIN favorites fav ON fav.article_id = a.id
		WHERE ` + baseWhere
	if err := tx.QueryRowContext(ctx, overviewSQL, baseArgs...).Scan(&out.Total, &out.Unread, &out.Favorites, &oldest, &newest); err != nil {
		return ArticleStatsSnapshot{}, err
	}
	if oldest.Valid {
		out.OldestAt = time.UnixMilli(oldest.Int64).In(time.Local).Format(time.RFC3339)
	}
	if newest.Valid {
		out.NewestAt = time.UnixMilli(newest.Int64).In(time.Local).Format(time.RFC3339)
	}

	rangeConds := append([]string(nil), baseConds...)
	rangeArgs := append([]any(nil), baseArgs...)
	if hasSince {
		rangeConds = append(rangeConds, "a.sort_at>=?")
		rangeArgs = append(rangeArgs, sinceMS)
	}
	if hasUntil {
		rangeConds = append(rangeConds, "a.sort_at<=?")
		rangeArgs = append(rangeArgs, untilMS)
	}
	rangeWhere := strings.Join(rangeConds, " AND ")

	// 按本地时区归集每日更新数与订阅分布（避免 SQLite 时区偏移误差）。
	rows, err := tx.QueryContext(ctx, `
		SELECT a.sort_at, COALESCE(r.is_read,0), a.feed_id, f.title
		FROM articles a
		JOIN feeds f ON f.id = a.feed_id
		LEFT JOIN reading_states r ON r.article_id = a.id
		LEFT JOIN favorites fav ON fav.article_id = a.id
		WHERE `+rangeWhere, rangeArgs...)
	if err != nil {
		return ArticleStatsSnapshot{}, err
	}
	defer rows.Close()

	dailyMap := make(map[string]*ArticleDailyStat)
	feedMap := make(map[string]*ArticleFeedStat)
	for rows.Next() {
		var sortAt int64
		var isRead int
		var feedID, feedTitle string
		if err := rows.Scan(&sortAt, &isRead, &feedID, &feedTitle); err != nil {
			return ArticleStatsSnapshot{}, err
		}
		out.InRange++
		if isRead == 1 {
			out.InRangeRead++
		}
		dayKey := time.UnixMilli(sortAt).In(time.Local).Format("2006-01-02")
		d := dailyMap[dayKey]
		if d == nil {
			d = &ArticleDailyStat{Date: dayKey}
			dailyMap[dayKey] = d
		}
		d.Count++
		if isRead == 0 {
			d.Unread++
		}

		fs := feedMap[feedID]
		if fs == nil {
			fs = &ArticleFeedStat{FeedID: feedID, FeedTitle: feedTitle}
			feedMap[feedID] = fs
		}
		fs.Count++
		if isRead == 0 {
			fs.Unread++
		}
	}
	if err := rows.Err(); err != nil {
		return ArticleStatsSnapshot{}, err
	}

	for _, d := range dailyMap {
		out.Daily = append(out.Daily, *d)
	}
	sort.Slice(out.Daily, func(i, j int) bool { return out.Daily[i].Date > out.Daily[j].Date })

	for _, fs := range feedMap {
		out.ByFeed = append(out.ByFeed, *fs)
	}
	sort.Slice(out.ByFeed, func(i, j int) bool {
		if out.ByFeed[i].Count != out.ByFeed[j].Count {
			return out.ByFeed[i].Count > out.ByFeed[j].Count
		}
		return out.ByFeed[i].FeedTitle < out.ByFeed[j].FeedTitle
	})
	if len(out.ByFeed) > topFeeds {
		out.ByFeed = out.ByFeed[:topFeeds]
	}

	catRows, err := tx.QueryContext(ctx, `
		SELECT c.id, c.name, COUNT(DISTINCT a.id) AS cnt
		FROM articles a
		JOIN feeds f ON f.id = a.feed_id
		LEFT JOIN reading_states r ON r.article_id = a.id
		LEFT JOIN favorites fav ON fav.article_id = a.id
		JOIN effective_article_categories ec ON ec.article_id = a.id
		JOIN categories c ON c.id = ec.category_id
		WHERE `+rangeWhere+`
		GROUP BY c.id, c.name
		ORDER BY cnt DESC, c.name ASC
		LIMIT 30`, rangeArgs...)
	if err != nil {
		return ArticleStatsSnapshot{}, err
	}
	defer catRows.Close()
	for catRows.Next() {
		var item ArticleCategoryStat
		if err := catRows.Scan(&item.CategoryID, &item.Name, &item.Count); err != nil {
			return ArticleStatsSnapshot{}, err
		}
		out.ByCategory = append(out.ByCategory, item)
	}
	if err := catRows.Err(); err != nil {
		return ArticleStatsSnapshot{}, err
	}

	return out, nil
}
