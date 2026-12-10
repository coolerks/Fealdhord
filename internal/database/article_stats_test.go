package database

import (
	"context"
	"path/filepath"
	"testing"
	"time"
)

func TestArticleQueryTimeBoundsAndUpdateStats(t *testing.T) {
	ctx := context.Background()
	store, err := Open(ctx, filepath.Join(t.TempDir(), "stats-tools.db"))
	if err != nil {
		t.Fatalf("open store: %v", err)
	}
	t.Cleanup(func() { _ = store.Close() })

	now := time.Now().In(time.Local)
	todayStart := time.Date(now.Year(), now.Month(), now.Day(), 10, 0, 0, 0, time.Local)
	yesterday := todayStart.AddDate(0, 0, -1)
	tenDaysAgo := todayStart.AddDate(0, 0, -10)

	_, err = store.db.ExecContext(ctx, `INSERT INTO feeds(id, title, url, normalized_url, created_at, updated_at) VALUES
		('feed-a', 'Feed A', 'https://a.example/rss', 'https://a.example/rss', 1, 1),
		('feed-b', 'Feed B', 'https://b.example/rss', 'https://b.example/rss', 1, 1)`)
	if err != nil {
		t.Fatalf("insert feeds: %v", err)
	}
	_, err = store.db.ExecContext(ctx, `INSERT INTO articles(id, feed_id, dedup_key, guid, url, title, summary, content_hash, sort_at, updated_at, fetched_at) VALUES
		('art-1', 'feed-a', 'd1', 'g1', 'https://a.example/1', 'Today 1', 's1', 'h1', ?, 1, 1),
		('art-2', 'feed-a', 'd2', 'g2', 'https://a.example/2', 'Today 2', 's2', 'h2', ?, 1, 1),
		('art-3', 'feed-b', 'd3', 'g3', 'https://b.example/3', 'Yesterday', 's3', 'h3', ?, 1, 1),
		('art-4', 'feed-b', 'd4', 'g4', 'https://b.example/4', 'Old', 's4', 'h4', ?, 1, 1)`,
		todayStart.UnixMilli(),
		todayStart.Add(time.Hour).UnixMilli(),
		yesterday.UnixMilli(),
		tenDaysAgo.UnixMilli(),
	)
	if err != nil {
		t.Fatalf("insert articles: %v", err)
	}
	_, err = store.db.ExecContext(ctx, `INSERT INTO reading_states(article_id, is_read, updated_at) VALUES ('art-1', 1, 1)`)
	if err != nil {
		t.Fatalf("insert reading_states: %v", err)
	}

	// 1. QueryArticles 按 since/until 筛选今日文章
	todayStr := todayStart.Format("2006-01-02")
	page, err := store.QueryArticles(ctx, ArticleQuery{
		Scope: ArticleScope{Kind: "all"},
		Since: todayStr,
		Until: todayStr,
		Sort:  "published_desc",
		Limit: 20,
	})
	if err != nil {
		t.Fatalf("QueryArticles with since/until: %v", err)
	}
	if len(page.Items) != 2 {
		t.Fatalf("expected 2 articles for today, got %d", len(page.Items))
	}

	// 非法时间区间拒绝
	if _, err := store.QueryArticles(ctx, ArticleQuery{
		Scope: ArticleScope{Kind: "all"},
		Since: todayStr,
		Until: yesterday.Format("2006-01-02"),
	}); err == nil {
		t.Fatalf("expected error when since > until")
	}

	// 2. ArticleUpdateStats 统计近 7 天更新频次与来源分布
	days := 7
	snap, err := store.ArticleUpdateStats(ctx, ArticleStatsQuery{Days: &days})
	if err != nil {
		t.Fatalf("ArticleUpdateStats: %v", err)
	}
	if snap.Total != 4 || snap.Unread != 3 {
		t.Fatalf("unexpected totals: total=%d unread=%d", snap.Total, snap.Unread)
	}
	if snap.InRange != 3 || snap.InRangeRead != 1 {
		t.Fatalf("unexpected 7d range: in_range=%d read=%d", snap.InRange, snap.InRangeRead)
	}
	if len(snap.Daily) != 2 || snap.Daily[0].Date != todayStr || snap.Daily[0].Count != 2 || snap.Daily[0].Unread != 1 {
		t.Fatalf("unexpected daily stats: %+v", snap.Daily)
	}
	if len(snap.ByFeed) != 2 || snap.ByFeed[0].FeedID != "feed-a" || snap.ByFeed[0].Count != 2 {
		t.Fatalf("unexpected by_feed stats: %+v", snap.ByFeed)
	}
}
