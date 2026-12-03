package database

import (
	"context"
	"path/filepath"
	"testing"
	"time"
)

func TestBatchReadMarkQueryReadAndAutoReadOverrides(t *testing.T) {
	ctx := context.Background()
	store, err := Open(ctx, filepath.Join(t.TempDir(), "batch-read.db"))
	if err != nil {
		t.Fatalf("Open: %v", err)
	}
	t.Cleanup(func() { _ = store.Close() })

	feedGlobal, err := store.EnsureFeed(ctx, "https://example.com/global.xml", "Global Feed")
	if err != nil {
		t.Fatal(err)
	}
	feedOff, err := store.EnsureFeed(ctx, "https://example.com/off.xml", "Off Feed")
	if err != nil {
		t.Fatal(err)
	}
	feedCustom, err := store.EnsureFeed(ctx, "https://example.com/custom.xml", "Custom Feed")
	if err != nil {
		t.Fatal(err)
	}

	// 配置 feedOff=off, feedCustom=custom(1天, sort_at, 不跳过收藏)
	subOff, _ := store.GetSubscription(ctx, feedOff)
	if err := store.UpdateSubscription(ctx, feedOff, subOff.Revision, SubscriptionInput{
		URL: subOff.URL, Title: subOff.Title, AutoReadMode: "off",
	}); err != nil {
		t.Fatalf("update feedOff: %v", err)
	}
	subCustom, _ := store.GetSubscription(ctx, feedCustom)
	oneDay := int64(1)
	dontSkip := false
	if err := store.UpdateSubscription(ctx, feedCustom, subCustom.Revision, SubscriptionInput{
		URL: subCustom.URL, Title: subCustom.Title, AutoReadMode: "custom", AutoReadDays: &oneDay, AutoReadBasis: "sort_at", AutoReadSkipFavorites: &dontSkip,
	}); err != nil {
		t.Fatalf("update feedCustom: %v", err)
	}

	now := time.Now().UTC()
	old10d := now.Add(-10 * 24 * time.Hour).UnixMilli()
	old2d := now.Add(-2 * 24 * time.Hour).UnixMilli()
	recent := now.Add(-2 * time.Hour).UnixMilli()

	// Global feed: 1篇10天前未读普通，1篇10天前未读收藏，1篇2小时前未读
	a1, _ := store.UpsertArticle(ctx, ArticleInput{FeedID: feedGlobal, GUID: "g1", Title: "Old Normal", URL: "https://example.com/g1", FetchedAt: old10d, PublishedAt: &old10d})
	a2, _ := store.UpsertArticle(ctx, ArticleInput{FeedID: feedGlobal, GUID: "g2", Title: "Old Fav", URL: "https://example.com/g2", FetchedAt: old10d, PublishedAt: &old10d})
	_ = store.SetFavorite(ctx, a2, true)
	a3, _ := store.UpsertArticle(ctx, ArticleInput{FeedID: feedGlobal, GUID: "g3", Title: "Recent", URL: "https://example.com/g3", FetchedAt: recent, PublishedAt: &recent})

	// Off feed: 1篇10天前未读
	b1, _ := store.UpsertArticle(ctx, ArticleInput{FeedID: feedOff, GUID: "o1", Title: "Off Old", URL: "https://example.com/o1", FetchedAt: old10d, PublishedAt: &old10d})

	// Custom feed: 1篇拉取时间很新但发布时间2天前的收藏文章
	c1, _ := store.UpsertArticle(ctx, ArticleInput{FeedID: feedCustom, GUID: "c1", Title: "Custom Old Pub Fav", URL: "https://example.com/c1", FetchedAt: recent, PublishedAt: &old2d})
	_ = store.SetFavorite(ctx, c1, true)

	// 1. 执行自动已读（全局 7 天，按 fetched_at，跳过收藏）
	affected, err := store.ApplyAutoRead(ctx, AutoReadPolicy{
		Enabled: true, Days: 7, Basis: "fetched_at", SkipFavorites: true,
	})
	if err != nil {
		t.Fatalf("ApplyAutoRead: %v", err)
	}
	// 应该只标已读 a1（全局旧普通）和 c1（自定义按 sort_at 1天且不跳过收藏）
	if affected != 2 {
		t.Fatalf("expected 2 auto-read articles, got %d", affected)
	}

	// 2. 测试 BatchSetRead 撤销与幂等
	reverted, err := store.BatchSetRead(ctx, []string{a1, a3}, false)
	if err != nil {
		t.Fatalf("BatchSetRead undo: %v", err)
	}
	if len(reverted) != 1 || reverted[0] != a1 {
		t.Fatalf("expected only a1 reverted to unread, got %v", reverted)
	}

	// 3. 测试 PreviewMarkQueryRead 和 MarkQueryRead
	readOnlyQuery := ArticleQuery{Scope: ArticleScope{Kind: "feed", ID: feedGlobal}, Read: "read"}
	if count, err := store.PreviewMarkQueryRead(ctx, readOnlyQuery, nil, "fetched_at"); err != nil || count != 0 {
		t.Fatalf("filter read in preview: count=%d err=%v", count, err)
	}
	if changed, err := store.MarkQueryRead(ctx, readOnlyQuery, nil, "fetched_at"); err != nil || len(changed) != 0 {
		t.Fatalf("filter read in batch: changed=%v err=%v", changed, err)
	}
	preview, err := store.PreviewMarkQueryRead(ctx, ArticleQuery{Scope: ArticleScope{Kind: "feed", ID: feedGlobal}}, nil, "fetched_at")
	if err != nil || preview != 3 {
		t.Fatalf("expected 3 unread in feedGlobal, got %d err=%v", preview, err)
	}
	changed, err := store.MarkQueryRead(ctx, ArticleQuery{Scope: ArticleScope{Kind: "feed", ID: feedGlobal}}, nil, "fetched_at")
	if err != nil || len(changed) != 3 {
		t.Fatalf("MarkQueryRead: len=%d err=%v", len(changed), err)
	}
	// b1 应仍为未读
	previewOff, err := store.PreviewMarkQueryRead(ctx, ArticleQuery{Scope: ArticleScope{Kind: "feed", ID: feedOff}}, nil, "fetched_at")
	if err != nil || previewOff != 1 || b1 == "" {
		t.Fatalf("expected feedOff still 1 unread, got %d err=%v", previewOff, err)
	}
}
