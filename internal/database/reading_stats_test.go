package database

import (
	"context"
	"path/filepath"
	"testing"
	"time"
)

func TestReadingStatsThresholdsRereadAndAggregation(t *testing.T) {
	ctx := context.Background()
	store, err := Open(ctx, filepath.Join(t.TempDir(), "stats.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = store.Close() })

	feedID, err := store.EnsureFeed(ctx, "https://example.com/stats.xml", "技术周刊")
	if err != nil {
		t.Fatal(err)
	}
	art1, err := store.UpsertArticle(ctx, ArticleInput{
		FeedID: feedID, GUID: "s-1", Title: "深入理解数据库索引", URL: "https://example.com/s/1",
	})
	if err != nil {
		t.Fatal(err)
	}
	art2, err := store.UpsertArticle(ctx, ArticleInput{
		FeedID: feedID, GUID: "s-2", Title: "只点标为已读的文章", URL: "https://example.com/s/2",
	})
	if err != nil {
		t.Fatal(err)
	}
	// 手动标记已读不应计入实际阅读文章数
	if err := store.SetRead(ctx, art2, true); err != nil {
		t.Fatal(err)
	}

	base := time.Date(2026, 12, 7, 10, 0, 0, 0, time.Local)

	// 1. 短于 15 秒的停留不计入有效阅读
	resShort, err := store.RecordReadingHeartbeat(ctx, "sess-short", art1, 10, base)
	if err != nil {
		t.Fatal(err)
	}
	if resShort.Effective || resShort.IsReread {
		t.Fatalf("expected short session to be non-effective, got %+v", resShort)
	}

	// 2. 有效首次阅读（分段心跳合计 30 秒）
	if _, err := store.RecordReadingHeartbeat(ctx, "sess-1", art1, 15, base.Add(2*time.Minute)); err != nil {
		t.Fatal(err)
	}
	res1, err := store.RecordReadingHeartbeat(ctx, "sess-1", art1, 15, base.Add(2*time.Minute+15*time.Second))
	if err != nil {
		t.Fatal(err)
	}
	if !res1.Effective || res1.IsReread || res1.DurationSeconds != 30 {
		t.Fatalf("unexpected first effective session: %+v", res1)
	}

	// 3. 间隔 10 分钟（<= 30 分钟）再次打开：不算重读
	resSoon, err := store.RecordReadingHeartbeat(ctx, "sess-2", art1, 20, base.Add(12*time.Minute))
	if err != nil {
		t.Fatal(err)
	}
	if !resSoon.Effective || resSoon.IsReread {
		t.Fatalf("expected <= 30m reopen not to be reread: %+v", resSoon)
	}

	// 4. 间隔 45 分钟（> 30 分钟）再次打开并阅读 25 秒：计为重读
	resReread, err := store.RecordReadingHeartbeat(ctx, "sess-3", art1, 25, base.Add(60*time.Minute))
	if err != nil {
		t.Fatal(err)
	}
	if !resReread.Effective || !resReread.IsReread {
		t.Fatalf("expected > 30m reopen to be reread: %+v", resReread)
	}

	// 写入一条模拟 AI 摘要记录以验证 AI 统计聚合
	if _, err := store.db.ExecContext(ctx,
		`INSERT INTO article_summaries(article_id, source_mode, source_version, status, summary_text, model_id, han_limit, english_limit, updated_at, target_lang)
		 VALUES(?, 'reader', 'v1', 'generated', '测试摘要', 'claude-sonnet', 0, 0, ?, 'zh-CN')`,
		art1, base.UTC().UnixMilli(),
	); err != nil {
		t.Fatal(err)
	}

	snap, err := store.GetReadingStats(ctx, ReadingStatsFilter{
		Range:       "30d",
		HeatmapYear: 0,
		Now:         base.Add(2 * time.Hour),
	})
	if err != nil {
		t.Fatal(err)
	}

	// 总阅读时长只含有效会话：30 + 20 + 25 = 75 秒（不含 10 秒短会话）
	if snap.Overview.TotalReadingSeconds != 75 {
		t.Fatalf("expected 75s total reading, got %d", snap.Overview.TotalReadingSeconds)
	}
	// 只统计 art1，不统计仅 SetRead 的 art2
	if snap.Overview.ArticlesRead != 1 {
		t.Fatalf("expected 1 effective article read, got %d", snap.Overview.ArticlesRead)
	}
	if snap.Overview.RereadCount != 1 || snap.Overview.RereadArticles != 1 {
		t.Fatalf("expected 1 reread count/article, got %+v", snap.Overview)
	}
	if snap.Overview.CurrentStreakDays != 1 {
		t.Fatalf("expected current streak 1, got %d", snap.Overview.CurrentStreakDays)
	}
	if len(snap.Feeds) != 1 || snap.Feeds[0].Title != "技术周刊" || snap.Feeds[0].ReadingSeconds != 75 {
		t.Fatalf("unexpected feed stats: %+v", snap.Feeds)
	}
	if len(snap.RereadArticles) != 1 || snap.RereadArticles[0].RereadCount != 1 {
		t.Fatalf("unexpected reread leaderboard: %+v", snap.RereadArticles)
	}
	if snap.AI.SummaryCount != 1 || snap.AI.TotalCalls != 1 {
		t.Fatalf("unexpected AI stats: %+v", snap.AI)
	}

	// 按日明细检查
	dayKey := base.Local().Format("2006-01-02")
	detail, err := store.GetReadingDayDetail(ctx, dayKey)
	if err != nil {
		t.Fatal(err)
	}
	if detail.ReadingSeconds != 75 || detail.ArticlesRead != 1 || len(detail.Articles) != 1 || !detail.Articles[0].HasReread {
		t.Fatalf("unexpected day detail: %+v", detail)
	}

	// 重置统计
	if err := store.ResetReadingStats(ctx); err != nil {
		t.Fatal(err)
	}
	afterReset, err := store.GetReadingStats(ctx, ReadingStatsFilter{Range: "30d", Now: base.Add(2 * time.Hour)})
	if err != nil {
		t.Fatal(err)
	}
	if afterReset.Overview.TotalReadingSeconds != 0 || afterReset.Overview.ArticlesRead != 0 {
		t.Fatalf("expected zeroed reading stats after reset, got %+v", afterReset.Overview)
	}
}
