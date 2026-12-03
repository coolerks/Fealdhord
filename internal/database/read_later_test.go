package database

import (
	"context"
	"path/filepath"
	"testing"
)

func TestReadLaterSystemFeedAutoHidesWhenEmptyAndShowsWhenPopulated(t *testing.T) {
	ctx := context.Background()
	store, err := Open(ctx, filepath.Join(t.TempDir(), "read-later.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = store.Close() })

	feedID, err := store.EnsureReadLaterFeed(ctx)
	if err != nil || feedID == "" {
		t.Fatalf("EnsureReadLaterFeed: id=%q err=%v", feedID, err)
	}
	// 幂等
	feedID2, err := store.EnsureReadLaterFeed(ctx)
	if err != nil || feedID2 != feedID {
		t.Fatalf("expected idempotent read_later feed id, got %q vs %q", feedID2, feedID)
	}

	// 空数据时导航侧栏自动隐藏
	nav, err := store.Navigation(ctx)
	if err != nil || len(nav.Feeds) != 0 {
		t.Fatalf("expected empty read_later feed hidden in navigation, got %+v err=%v", nav.Feeds, err)
	}

	// 定时刷新队列也不包含系统订阅
	due, err := store.DueSubscriptions(ctx, 1<<60, 1000)
	if err != nil || len(due) != 0 {
		t.Fatalf("expected system feed excluded from DueSubscriptions, got %+v err=%v", due, err)
	}

	// 保存一篇文章后自动显示在侧栏
	_, err = store.UpsertArticle(ctx, ArticleInput{
		FeedID:          feedID,
		GUID:            "https://example.com/saved-1",
		Title:           "Saved Web Article",
		URL:             "https://example.com/saved-1",
		BypassTombstone: true,
	})
	if err != nil {
		t.Fatalf("UpsertArticle: %v", err)
	}
	nav, err = store.Navigation(ctx)
	if err != nil || len(nav.Feeds) != 1 || nav.Feeds[0].ID != feedID || nav.Feeds[0].Title != "稍后读" {
		t.Fatalf("expected read_later feed visible once populated, got %+v err=%v", nav.Feeds, err)
	}
}
