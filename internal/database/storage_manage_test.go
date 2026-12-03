package database

import (
	"context"
	"errors"
	"os"
	"path/filepath"
	"testing"
	"time"
)

func TestStorageScanCacheCleanCompactAndProtectedArticleCleanup(t *testing.T) {
	ctx := context.Background()
	store, err := Open(ctx, filepath.Join(t.TempDir(), "storage.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = store.Close() })

	feedID, _ := store.EnsureFeed(ctx, "https://example.com/storage.xml", "Storage Feed")
	old := time.Now().UTC().Add(-60 * 24 * time.Hour).UnixMilli()

	// 1. 普通已读旧文章（应被清理）
	plainID, _ := store.UpsertArticle(ctx, ArticleInput{FeedID: feedID, GUID: "s-plain", Title: "Old Promo News", URL: "https://example.com/s1", Text: "promo body", PublishedAt: &old, FetchedAt: old})
	_ = store.SetRead(ctx, plainID, true)
	// 2. 收藏已读旧文章（必须受保护）
	favID, _ := store.UpsertArticle(ctx, ArticleInput{FeedID: feedID, GUID: "s-fav", Title: "Old Promo Fav", URL: "https://example.com/s2", Text: "promo fav", PublishedAt: &old, FetchedAt: old})
	_ = store.SetRead(ctx, favID, true)
	_ = store.SetFavorite(ctx, favID, true)
	// 3. 有高亮的已读旧文章（必须受保护）
	hlID, _ := store.UpsertArticle(ctx, ArticleInput{FeedID: feedID, GUID: "s-hl", Title: "Old Promo Highlight", URL: "https://example.com/s3", Text: "promo hl", PublishedAt: &old, FetchedAt: old})
	_ = store.SetRead(ctx, hlID, true)
	_, _ = store.CreateHighlight(ctx, HighlightInput{ArticleID: hlID, Exact: "promo hl", Note: "keep"})
	// 4. 未读旧文章（ProtectUnread=true 时受保护）
	unreadID, _ := store.UpsertArticle(ctx, ArticleInput{FeedID: feedID, GUID: "s-unread", Title: "Old Promo Unread", URL: "https://example.com/s4", Text: "promo unread", PublishedAt: &old, FetchedAt: old})

	stats, err := store.ScanStorage(ctx)
	if err != nil || stats.ArticleCount != 4 || stats.DatabaseBytes <= 0 || len(stats.TimeBuckets) != 5 {
		t.Fatalf("ScanStorage unexpected: %+v err=%v", stats, err)
	}

	// 清理缓存不删文章
	if _, err := store.CleanCaches(ctx, CleanCacheOptions{ReaderCache: true, TranslationCache: true, SummaryCache: true}); err != nil {
		t.Fatalf("CleanCaches: %v", err)
	}
	if _, _, err := store.CompactDatabase(ctx); err != nil {
		t.Fatalf("CompactDatabase: %v", err)
	}

	// 预览按 30 天 + 关键词 "Promo" 清理
	filter := ArticleCleanupFilter{OlderThanDays: 30, Keyword: "Promo", ProtectUnread: true, ProtectChatReferenced: true}
	preview, err := store.PreviewArticleCleanup(ctx, filter)
	if err != nil || preview.Count != 1 {
		t.Fatalf("expected 1 cleanup candidate (plainID), got %+v err=%v", preview, err)
	}
	if deleted, _, err := store.ExecuteArticleCleanup(ctx, filter, ""); deleted != 0 || !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("missing preview token: deleted=%d err=%v", deleted, err)
	}

	changedFilter := filter
	changedFilter.Keyword = "Old"
	if deleted, _, err := store.ExecuteArticleCleanup(ctx, changedFilter, preview.PreviewToken); deleted != 0 || !errors.Is(err, ErrConflict) {
		t.Fatalf("changed filter: deleted=%d err=%v", deleted, err)
	}
	if err := store.SetFavorite(ctx, plainID, true); err != nil {
		t.Fatal(err)
	}
	if deleted, _, err := store.ExecuteArticleCleanup(ctx, filter, preview.PreviewToken); deleted != 0 || !errors.Is(err, ErrConflict) {
		t.Fatalf("changed protection: deleted=%d err=%v", deleted, err)
	}
	if err := store.SetFavorite(ctx, plainID, false); err != nil {
		t.Fatal(err)
	}

	deleted, snapPath, err := store.ExecuteArticleCleanup(ctx, filter, preview.PreviewToken)
	if err != nil || deleted != 1 || snapPath == "" {
		t.Fatalf("ExecuteArticleCleanup: deleted=%d snap=%q err=%v", deleted, snapPath, err)
	}
	if _, err := os.Stat(snapPath); err != nil {
		t.Fatalf("expected snapshot file created at %s: %v", snapPath, err)
	}

	// 验证其余 3 篇均存活，且被删的 plainID 刷新不复活
	afterStats, _ := store.ScanStorage(ctx)
	if afterStats.ArticleCount != 3 || unreadID == "" {
		t.Fatalf("expected 3 protected articles remaining, got %d", afterStats.ArticleCount)
	}
	resurrected, err := store.CommitFeed(ctx, feedID, "https://example.com/storage.xml", []ArticleInput{{
		GUID: "s-plain", Title: "Old Promo News", URL: "https://example.com/s1",
	}}, FeedCheck{At: time.Now().UTC().UnixMilli(), Next: time.Now().UTC().Add(time.Hour).UnixMilli()})
	if err != nil || len(resurrected) != 0 {
		t.Fatalf("expected cleaned article tombstoned, got ids=%v err=%v", resurrected, err)
	}
}
