package database

import (
	"context"
	"fmt"
	"io/fs"
	"path/filepath"
	"testing"
	"testing/fstest"
	"time"

	"github.com/coolerks/Fealdhord/internal/database/sqlc"
	"github.com/coolerks/Fealdhord/migrations"
	"github.com/pressly/goose/v3"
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
	resShort, err := store.RecordReadingHeartbeat(ctx, "sess-short", art1, 10, base, base.Add(10*time.Second))
	if err != nil {
		t.Fatal(err)
	}
	if resShort.Effective || resShort.IsReread {
		t.Fatalf("expected short session to be non-effective, got %+v", resShort)
	}

	// 2. 有效首次阅读（分段心跳合计 30 秒）
	if _, err := store.RecordReadingHeartbeat(ctx, "sess-1", art1, 15, base.Add(2*time.Minute), base.Add(2*time.Minute+15*time.Second)); err != nil {
		t.Fatal(err)
	}
	res1, err := store.RecordReadingHeartbeat(ctx, "sess-1", art1, 15, base.Add(2*time.Minute), base.Add(2*time.Minute+30*time.Second))
	if err != nil {
		t.Fatal(err)
	}
	if !res1.Effective || res1.IsReread || res1.DurationSeconds != 30 {
		t.Fatalf("unexpected first effective session: %+v", res1)
	}

	// 3. 间隔 10 分钟（<= 30 分钟）再次打开：不算重读
	resSoon, err := store.RecordReadingHeartbeat(ctx, "sess-2", art1, 20, base.Add(12*time.Minute), base.Add(12*time.Minute+20*time.Second))
	if err != nil {
		t.Fatal(err)
	}
	if !resSoon.Effective || resSoon.IsReread {
		t.Fatalf("expected <= 30m reopen not to be reread: %+v", resSoon)
	}

	// 4. 间隔 45 分钟（> 30 分钟）再次打开并阅读 25 秒：计为重读
	resReread, err := store.RecordReadingHeartbeat(ctx, "sess-3", art1, 25, base.Add(time.Hour), base.Add(time.Hour+25*time.Second))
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

func TestReadingStatsAllocateAcrossMidnightAndRejectResetSession(t *testing.T) {
	ctx := t.Context()
	store := testStore(t)
	feed, err := store.EnsureFeed(ctx, "https://example.com/midnight.xml", "午夜")
	if err != nil {
		t.Fatal(err)
	}
	article, err := store.UpsertArticle(ctx, ArticleInput{FeedID: feed, GUID: "midnight"})
	if err != nil {
		t.Fatal(err)
	}
	year, month, day := time.Now().Date()
	midnight := time.Date(year, month, day, 0, 0, 0, 0, time.Local)
	start := midnight.Add(-10 * time.Second)
	end := midnight.Add(5 * time.Second)
	if _, err := store.RecordReadingHeartbeat(ctx, "cross-midnight", article, 15, start, end); err != nil {
		t.Fatal(err)
	}
	for day, expected := range map[string]int64{start.Format(time.DateOnly): 10, end.Format(time.DateOnly): 5} {
		detail, err := store.GetReadingDayDetail(ctx, day)
		if err != nil || detail.ReadingSeconds != expected || detail.ArticlesRead != 1 {
			t.Fatalf("日汇总 %s = %+v, %v", day, detail, err)
		}
	}
	snap, err := store.GetReadingStats(ctx, ReadingStatsFilter{Range: "7d", Now: midnight.AddDate(0, 0, 6)})
	if err != nil || snap.Overview.TotalReadingSeconds != 5 || snap.Overview.TotalSessions != 1 ||
		snap.HourlyDistribution[0] != 5 || snap.HourlyDistribution[23] != 0 || snap.Overview.LongestStreakDays != 2 {
		t.Fatalf("跨日范围汇总 = %+v, %v", snap, err)
	}
	if err := store.ResetReadingStats(ctx); err != nil {
		t.Fatal(err)
	}
	afterReset := time.Now().Add(time.Minute)
	if late, err := store.RecordReadingHeartbeat(ctx, "cross-midnight", article, 15, start, afterReset); err != nil || late.DurationSeconds != 0 {
		t.Fatalf("旧会话迟到心跳 = %+v, %v", late, err)
	}
	if late, err := store.RecordReadingHeartbeat(ctx, "previously-unsent", article, 15, start, end); err != nil || late.DurationSeconds != 0 {
		t.Fatalf("重置前尚未落库的心跳 = %+v, %v", late, err)
	}
	if fresh, err := store.RecordReadingHeartbeat(ctx, "fresh", article, 15, afterReset, afterReset.Add(15*time.Second)); err != nil || !fresh.Effective {
		t.Fatalf("新会话心跳 = %+v, %v", fresh, err)
	}
}

func TestReadingDayDetailTotalsIncludeArticlesBeyondDisplayLimit(t *testing.T) {
	ctx := t.Context()
	store := testStore(t)
	feed, err := store.EnsureFeed(ctx, "https://example.com/reading.xml", "阅读")
	if err != nil {
		t.Fatal(err)
	}
	start := time.Date(2026, 12, 7, 12, 0, 0, 0, time.Local)
	for index := range 51 {
		id, err := store.UpsertArticle(ctx, ArticleInput{FeedID: feed, GUID: fmt.Sprint(index)})
		if err != nil {
			t.Fatal(err)
		}
		if _, err := store.RecordReadingHeartbeat(ctx, id, id, 15, start, start.Add(15*time.Second)); err != nil {
			t.Fatal(err)
		}
	}
	day := start.Format(time.DateOnly)
	got, err := store.GetReadingDayDetail(ctx, day)
	if err != nil || got.ArticlesRead != 51 || got.ReadingSeconds != 765 || len(got.Articles) != 50 {
		t.Fatalf("明细总量 = %d 篇，%d 秒，列表 %d 篇：%v", got.ArticlesRead, got.ReadingSeconds, len(got.Articles), err)
	}
	snap, err := store.GetReadingStats(ctx, ReadingStatsFilter{Now: start})
	if err != nil {
		t.Fatal(err)
	}
	cell := snap.Heatmap[len(snap.Heatmap)-1]
	if cell.DayKey != day || cell.ArticlesRead != got.ArticlesRead || cell.ReadingSeconds != got.ReadingSeconds {
		t.Fatalf("热力图 = %+v", cell)
	}
}

func TestStatsV44UpgradeAndChatBranchUsage(t *testing.T) {
	ctx := t.Context()
	file := filepath.Join(t.TempDir(), "stats-v44.db")
	existingMigrations := fstest.MapFS{}
	entries, err := fs.ReadDir(migrations.Files, ".")
	if err != nil {
		t.Fatal(err)
	}
	for _, entry := range entries {
		name := entry.Name()
		if name >= "00045" {
			continue
		}
		data, err := fs.ReadFile(migrations.Files, name)
		if err != nil {
			t.Fatal(err)
		}
		existingMigrations[name] = &fstest.MapFile{Data: data}
	}
	old, err := openWithMigrations(ctx, file, existingMigrations, goose.WithGoMigrations(
		goose.NewGoMigration(21, &goose.GoFunc{RunTx: repairNotificationSchema}, nil),
		goose.NewGoMigration(22, &goose.GoFunc{RunTx: repairAISchema}, nil),
	))
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = old.Close() }()
	exec := func(store *Store, query string, args ...any) {
		t.Helper()
		if _, err := store.db.ExecContext(ctx, query, args...); err != nil {
			t.Fatal(err)
		}
	}
	now := time.Date(2026, 12, 7, 12, 0, 0, 0, time.Local)
	timestamp := now.UnixMilli()
	day := now.Format(time.DateOnly)
	feed, err := old.EnsureFeed(ctx, "https://example.com/old.xml", "历史")
	if err != nil {
		t.Fatal(err)
	}
	article, _, err := upsertArticle(ctx, old.queries, ArticleInput{FeedID: feed, GUID: "old"})
	if err != nil {
		t.Fatal(err)
	}
	exec(old, `INSERT INTO article_reading_sessions(id,article_id,started_at,last_active_at,duration_seconds,is_reread,day_key)
		VALUES ('old-reading',?,?,?,17,0,?)`, article, timestamp, timestamp, day)
	exec(old, `INSERT INTO conversations(id,scope_type,scope_id,title,created_at,updated_at)
		VALUES ('original','global','','original',?,?)`, timestamp, timestamp)
	exec(old, `INSERT INTO messages(id,conversation_id,position,role,content,status,model_name,reply_details,created_at)
		VALUES ('old-reply','original',1,'assistant','reply','complete','example','{"inputTokens":19,"outputTokens":5}',?)`, timestamp)
	branch := func(store *Store, id, messageID string) {
		t.Helper()
		if _, err := store.BranchChat(ctx, sqlc.CreateChatBranchParams{NewID: id, SourceID: "original", MessageID: messageID, Now: timestamp}); err != nil {
			t.Fatal(err)
		}
	}
	branch(old, "legacy-branch", "old-reply")
	if err := old.Close(); err != nil {
		t.Fatal(err)
	}

	store, err := Open(ctx, file)
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = store.Close() }()
	if backups, err := filepath.Glob(file + ".backups/before-v44-*.db"); err != nil || len(backups) != 1 {
		t.Fatalf("v44 升级快照 = %v, %v", backups, err)
	}
	assertUsage := func(wantCalls, wantTokens int64) {
		t.Helper()
		snap, err := store.GetReadingStats(ctx, ReadingStatsFilter{Now: now})
		if err != nil {
			t.Fatal(err)
		}
		detail, err := store.GetReadingDayDetail(ctx, day)
		if err != nil {
			t.Fatal(err)
		}
		if snap.AI.TotalCalls != wantCalls || snap.AI.InputTokens+snap.AI.OutputTokens != wantTokens ||
			snap.Heatmap[len(snap.Heatmap)-1].AICalls != wantCalls || detail.AICalls != wantCalls ||
			detail.ReadingSeconds != 17 {
			t.Fatalf("用量 = %+v，明细 = %+v", snap.AI, detail)
		}
	}
	assertUsage(1, 24)

	exec(store, `INSERT INTO messages(id,conversation_id,position,role,content,status,model_name,created_at)
		VALUES ('new-reply','original',2,'assistant','','running','example',?)`, timestamp)
	result, err := store.queries.FinishChatMessage(ctx, sqlc.FinishChatMessageParams{
		ID: "new-reply", Status: "complete", Content: "new", ReplyDetails: `{"inputTokens":20,"outputTokens":10}`,
	})
	if err != nil || result != 1 {
		t.Fatalf("完成真实会话消息 = %d, %v", result, err)
	}
	branch(store, "new-branch", "new-reply")
	exec(store, "DELETE FROM conversations WHERE id = 'original'")
	assertUsage(2, 54)
}
