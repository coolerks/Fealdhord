package today

import (
	"context"
	"database/sql"
	"path/filepath"
	"testing"
	"time"

	"github.com/coolerks/Fealdhord/internal/ai"
	"github.com/coolerks/Fealdhord/internal/aiconfig"
	"github.com/coolerks/Fealdhord/internal/database"
	_ "modernc.org/sqlite"
)

type stubModel struct {
	text string
}

func (m *stubModel) Generate(_ context.Context, _ *ai.ModelRequest) (*ai.ModelResponse, error) {
	return &ai.ModelResponse{
		FinishReason: "stop",
		Message:      ai.Message{Role: "assistant", Content: []ai.ContentBlock{{Type: "text", Text: m.text}}},
	}, nil
}

func (m *stubModel) Stream(context.Context, *ai.ModelRequest) (<-chan ai.ModelEvent, error) {
	panic("not used")
}

type stubResolver struct {
	model ai.Model
}

func (r *stubResolver) Resolve(_ context.Context, _ string) (aiconfig.Model, ai.Model, error) {
	return aiconfig.Model{Name: "test-model", DisplayName: "测试模型"}, r.model, nil
}

func openTestStore(t *testing.T) (*database.Store, *sql.DB) {
	t.Helper()
	dbPath := filepath.Join(t.TempDir(), "test.db")
	store, err := database.Open(context.Background(), dbPath)
	if err != nil {
		t.Fatalf("open db: %v", err)
	}
	rawDB, err := sql.Open("sqlite", dbPath)
	if err != nil {
		t.Fatalf("open raw db: %v", err)
	}
	t.Cleanup(func() {
		_ = rawDB.Close()
		_ = store.Close()
	})
	return store, rawDB
}

func seedFeed(t *testing.T, db *sql.DB, id, title, url string) {
	t.Helper()
	now := time.Now().UTC().UnixMilli()
	_, err := db.Exec(`INSERT INTO feeds(id, title, url, normalized_url, created_at, updated_at) VALUES(?, ?, ?, ?, ?, ?)`, id, title, url, url, now, now)
	if err != nil {
		t.Fatalf("seed feed %s: %v", id, err)
	}
}

func seedArticle(t *testing.T, db *sql.DB, id, feedID, title, summary string, sortAt time.Time) {
	t.Helper()
	ms := sortAt.UnixMilli()
	_, err := db.Exec(`
		INSERT INTO articles(id, feed_id, title, url, summary, content_text, published_at, fetched_at, sort_at, content_hash, dedup_key)
		VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`, id, feedID, title, "https://example.com/"+id, summary, summary, ms, ms, ms, "hash-"+id, "dedup-"+id)
	if err != nil {
		t.Fatalf("seed article %s: %v", id, err)
	}
}

func TestSnapshotSmartWindowRareGemsAndTopics(t *testing.T) {
	store, rawDB := openTestStore(t)
	now := time.Date(2026, 12, 13, 14, 0, 0, 0, time.Local)
	svc := New(store, nil)
	svc.nowFunc = func() time.Time { return now }

	seedFeed(t, rawDB, "f-rare", "独立技术博客", "https://rare.example.com/rss")
	seedFeed(t, rawDB, "f-busy", "科技快讯", "https://busy.example.com/rss")

	// 低频源今天发 1 篇，近 30 天仅 1 篇；高频源近 30 天发 6 篇，今天发 2 篇
	seedArticle(t, rawDB, "a1", "f-rare", "DeepSeek 推理优化实战", "详解模型量化与缓存优化", now.Add(-2*time.Hour))
	seedArticle(t, rawDB, "a2", "f-busy", "DeepSeek 新版本基准评测", "对比多项推理指标", now.Add(-1*time.Hour))
	seedArticle(t, rawDB, "a3", "f-busy", "前端构建工具提速报告", "Vite 8 性能分析", now.Add(-3*time.Hour))
	for i := 0; i < 5; i++ {
		seedArticle(t, rawDB, "old-"+string(rune('a'+i)), "f-busy", "历史快讯", "摘要", now.AddDate(0, 0, -(i+3)))
	}

	snap, err := svc.Snapshot(context.Background(), SnapshotRequest{})
	if err != nil {
		t.Fatalf("snapshot failed: %v", err)
	}
	if !snap.IsToday {
		t.Fatalf("expected IsToday=true")
	}
	if snap.Stats.TotalArticles != 3 {
		t.Fatalf("expected 3 articles, got %d", snap.Stats.TotalArticles)
	}
	if len(snap.Picks) == 0 {
		t.Fatalf("expected picks to be non-empty")
	}
	if len(snap.RareGems) != 1 || snap.RareGems[0].Article.FeedID != "f-rare" {
		t.Fatalf("expected 1 rare gem from f-rare, got %+v", snap.RareGems)
	}
	foundTopic := false
	for _, tp := range snap.Topics {
		if tp.Kind == "keyword" && len(tp.Articles) >= 2 {
			foundTopic = true
		}
	}
	if !foundTopic {
		t.Fatalf("expected cross-feed keyword topic cluster for DeepSeek, got %+v", snap.Topics)
	}

	// 排除 f-busy 后应只剩 1 篇
	filtered, err := svc.Snapshot(context.Background(), SnapshotRequest{ExcludedFeeds: []string{"f-busy"}})
	if err != nil {
		t.Fatalf("filtered snapshot failed: %v", err)
	}
	if filtered.Stats.TotalArticles != 1 {
		t.Fatalf("expected 1 article after excluding f-busy, got %d", filtered.Stats.TotalArticles)
	}
}

func TestSnapshotEmptyFallbackAndNearestActiveDate(t *testing.T) {
	store, rawDB := openTestStore(t)
	now := time.Date(2026, 12, 13, 14, 0, 0, 0, time.Local)
	svc := New(store, nil)
	svc.nowFunc = func() time.Time { return now }

	seedFeed(t, rawDB, "f1", "周更专栏", "https://weekly.example.com/rss")
	seedArticle(t, rawDB, "a-old", "f1", "上周深度文章", "内容", time.Date(2026, 12, 8, 10, 0, 0, 0, time.Local))

	snap, err := svc.Snapshot(context.Background(), SnapshotRequest{})
	if err != nil {
		t.Fatalf("empty snapshot failed: %v", err)
	}
	if snap.WindowMode != "empty" {
		t.Fatalf("expected window_mode=empty, got %s", snap.WindowMode)
	}
	if snap.NearestActiveDate != "2026-12-08" {
		t.Fatalf("expected nearest_active_date=2026-12-08, got %s", snap.NearestActiveDate)
	}
}

func TestGenerateBriefingAndCache(t *testing.T) {
	store, rawDB := openTestStore(t)
	now := time.Date(2026, 12, 13, 14, 0, 0, 0, time.Local)
	model := &stubModel{
		text: `{"summary":{"text":"今日聚焦模型推理与前端构建。","refs":[1,2]},"highlights":[{"text":"DeepSeek 推理优化引发关注","refs":[1]}],"topics":[{"text":"AI 推理优化","refs":[1]}],"questions":[{"text":"本次优化主要降低了哪部分延迟？","refs":[1]}]}`,
	}
	svc := New(store, &stubResolver{model: model})
	svc.nowFunc = func() time.Time { return now }

	seedFeed(t, rawDB, "f1", "技术周刊", "https://tech.example.com/rss")
	seedArticle(t, rawDB, "a1", "f1", "DeepSeek 推理优化", "摘要1", now.Add(-1*time.Hour))
	seedArticle(t, rawDB, "a2", "f1", "前端构建提速", "摘要2", now.Add(-2*time.Hour))

	brief, err := svc.GenerateBriefing(context.Background(), BriefingRequest{})
	if err != nil {
		t.Fatalf("generate briefing failed: %v", err)
	}
	if brief.Report == nil || brief.Report.Summary.Text == "" {
		t.Fatalf("expected non-empty briefing report")
	}

	// 再次快照应携带缓存简报
	snap, err := svc.Snapshot(context.Background(), SnapshotRequest{})
	if err != nil {
		t.Fatalf("snapshot after briefing failed: %v", err)
	}
	if snap.Briefing == nil || snap.Briefing.Stale {
		t.Fatalf("expected fresh cached briefing in snapshot, got %+v", snap.Briefing)
	}
}

func TestSnapshotBatchCategoriesIconsAndHistory(t *testing.T) {
	s, raw := openTestStore(t)
	ctx := t.Context()
	now := time.Date(2026, 12, 13, 14, 0, 0, 0, time.Local)
	svc := New(s, nil)
	svc.nowFunc = func() time.Time { return now }
	seedFeed(t, raw, "f", "Feed", "https://example.test/rss")
	if _, err := raw.Exec("UPDATE feeds SET icon_url='icon' WHERE id='f'"); err != nil {
		t.Fatal(err)
	}
	seedArticle(t, raw, "current", "f", "one", "body", now)
	seedArticle(t, raw, "other", "f", "two", "body", now.Add(-time.Hour))
	seedArticle(t, raw, "past", "f", "old", "body", now.AddDate(-1, 0, 0))
	for _, name := range []string{"B", "A", "C"} {
		cat, err := s.CreateCategory(ctx, name, "")
		if err != nil {
			t.Fatal(err)
		}
		if err = s.SetMembership(ctx, "current", cat, "manual", "included", nil); err != nil {
			t.Fatal(err)
		}
	}
	snap, err := svc.Snapshot(ctx, SnapshotRequest{})
	if err != nil {
		t.Fatal(err)
	}
	if len(snap.Articles) != 2 || snap.Articles[0].CategoryName != "A" || snap.Articles[1].CategoryID != "" || snap.FeedIcons["f"] != "icon" || snap.Articles[0].FeedIcon != "" {
		t.Fatal(snap.Articles, snap.FeedIcons)
	}
	if len(snap.OnThisDay) == 0 || snap.OnThisDay[0].ArticleID != "past" {
		t.Fatal(snap.OnThisDay)
	}
	past := now.AddDate(-1, 0, 0).UnixMilli()
	if _, err = raw.Exec("INSERT INTO favorites(article_id,created_at) VALUES('other',?)", past); err != nil {
		t.Fatal(err)
	}
	h, err := s.CreateHighlight(ctx, database.HighlightInput{ArticleID: "current", TargetSide: "original", BlockID: "b0", Exact: "body", Color: "#fde68a"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err = raw.Exec("UPDATE article_highlights SET created_at=? WHERE id=?", past, h.ID); err != nil {
		t.Fatal(err)
	}
	history, err := s.ListOnThisDay(ctx, now, 6)
	if err != nil || len(history) != 3 || history[0].HighlightID != h.ID || history[1].ArticleID != "other" || history[2].ArticleID != "past" {
		t.Fatal(history, err)
	}
	earlier, err := svc.EarlierArticles(ctx, EarlierRequest{BeforeSortAt: now.UnixMilli()})
	if err != nil || earlier.FeedIcons["f"] != "icon" {
		t.Fatal(earlier, err)
	}
}
