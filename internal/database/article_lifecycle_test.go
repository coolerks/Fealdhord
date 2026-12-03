package database

import (
	"context"
	"database/sql"
	"errors"
	"path/filepath"
	"testing"
	"time"

	"github.com/coolerks/Fealdhord/internal/database/sqlc"
)

func TestArticleArchiveRestoreDeleteTombstoneAndChatReadOnly(t *testing.T) {
	ctx := context.Background()
	store, err := Open(ctx, filepath.Join(t.TempDir(), "lifecycle.db"))
	if err != nil {
		t.Fatalf("Open: %v", err)
	}
	t.Cleanup(func() { _ = store.Close() })

	feedID, err := store.EnsureFeed(ctx, "https://example.com/feed.xml", "Example Feed")
	if err != nil {
		t.Fatalf("EnsureFeed: %v", err)
	}
	now := time.Now().UTC().UnixMilli()
	articleID, err := store.UpsertArticle(ctx, ArticleInput{
		FeedID:    feedID,
		GUID:      "guid-1",
		Title:     "Lifecycle Test Article",
		URL:       "https://example.com/post-1",
		Summary:   "Summary for lifecycle",
		Text:      "Body text for lifecycle search",
		FetchedAt: now,
	})
	if err != nil {
		t.Fatalf("UpsertArticle: %v", err)
	}
	categoryID, err := store.CreateCategory(ctx, "测试分类", "")
	if err != nil {
		t.Fatal(err)
	}
	if err := store.SetMembership(ctx, articleID, categoryID, "manual", "included", nil); err != nil {
		t.Fatal(err)
	}

	// 1. 建一条关联文章的会话
	convID := "conv-lifecycle-1"
	if _, err := store.ChatQueries().CreateConversation(ctx, sqlc.CreateConversationParams{
		ID:        convID,
		ScopeType: "global",
		ScopeID:   "",
		Title:     "Article Chat",
		CreatedAt: now,
		UpdatedAt: now,
	}); err != nil {
		t.Fatalf("CreateConversation: %v", err)
	}
	if _, err := store.db.ExecContext(ctx, `INSERT INTO conversation_context_links (conversation_id, context_type, context_id, context_title, created_at) VALUES (?, 'article', ?, ?, ?)`,
		convID, articleID, "Lifecycle Test Article", now); err != nil {
		t.Fatalf("insert context link: %v", err)
	}

	if reason, err := store.ArticleConversationReadOnly(ctx, convID); err != nil || reason != "" {
		t.Fatalf("expected active article chat writable, got reason=%q err=%v", reason, err)
	}

	// 2. 归档文章
	n, err := store.ArchiveArticles(ctx, []string{articleID})
	if err != nil || n != 1 {
		t.Fatalf("ArchiveArticles: n=%d err=%v", n, err)
	}
	page, err := store.QueryArticles(ctx, ArticleQuery{Scope: ArticleScope{Kind: "all"}, Limit: 20})
	if err != nil || len(page.Items) != 0 {
		t.Fatalf("expected 0 active articles after archive, got %d err=%v", len(page.Items), err)
	}
	if _, err := store.ReaderArticle(ctx, articleID); err != ErrNotFound {
		t.Fatalf("expected ReaderArticle ErrNotFound for archived article, got %v", err)
	}
	if _, err := store.ChatQueries().ChatArticleContext(ctx, articleID); !errors.Is(err, sql.ErrNoRows) {
		t.Fatalf("archived article in AI metadata: %v", err)
	}
	if items, err := store.ChatQueries().ChatCategoryContext(ctx, categoryID); err != nil || len(items) != 0 {
		t.Fatalf("archived article in AI category context: %v %v", items, err)
	}
	if reason, err := store.ArticleConversationReadOnly(ctx, convID); err != nil || reason != "article_archived" {
		t.Fatalf("expected article_archived readonly reason, got reason=%q err=%v", reason, err)
	}

	archived, total, err := store.ListArchivedArticles(ctx, "Lifecycle", 20, 0)
	if err != nil || total != 1 || len(archived) != 1 || archived[0].ID != articleID {
		t.Fatalf("ListArchivedArticles: total=%d len=%d err=%v", total, len(archived), err)
	}

	// 3. 恢复文章，恢复可交互
	if n, err := store.RestoreArticles(ctx, []string{articleID}); err != nil || n != 1 {
		t.Fatalf("RestoreArticles: n=%d err=%v", n, err)
	}
	if reason, err := store.ArticleConversationReadOnly(ctx, convID); err != nil || reason != "" {
		t.Fatalf("expected restored article chat writable, got reason=%q err=%v", reason, err)
	}
	if items, err := store.ChatQueries().ChatCategoryContext(ctx, categoryID); err != nil || len(items) != 1 || items[0].Summary != "Summary for lifecycle" {
		t.Fatalf("restored article missing from AI category context: %v %v", items, err)
	}

	// 4. 永久删除文章 -> 写入墓碑，订阅刷新不复活，关联会话永久只读
	if n, err := store.DeleteArticlesPermanently(ctx, []string{articleID}); err != nil || n != 1 {
		t.Fatalf("DeleteArticlesPermanently: n=%d err=%v", n, err)
	}
	if reason, err := store.ArticleConversationReadOnly(ctx, convID); err != nil || reason != "article_deleted" {
		t.Fatalf("expected article_deleted readonly reason, got reason=%q err=%v", reason, err)
	}

	ids, err := store.CommitFeed(ctx, feedID, "https://example.com/feed.xml", []ArticleInput{{
		GUID:    "guid-1",
		Title:   "Lifecycle Test Article",
		URL:     "https://example.com/post-1",
		Summary: "Should not resurrect",
		Text:    "Should not resurrect",
	}}, FeedCheck{At: now + 1000, Next: now + 60000})
	if err != nil {
		t.Fatalf("CommitFeed after delete: %v", err)
	}
	if len(ids) != 0 {
		t.Fatalf("expected tombstoned article skipped on CommitFeed, got ids=%v", ids)
	}

	// 5. 手动保存绕过墓碑
	reID, err := store.UpsertArticle(ctx, ArticleInput{
		FeedID:          feedID,
		GUID:            "guid-1",
		Title:           "Manually Saved Again",
		URL:             "https://example.com/post-1",
		FetchedAt:       now + 2000,
		BypassTombstone: true,
	})
	if err != nil || reID == "" {
		t.Fatalf("UpsertArticle with BypassTombstone: id=%q err=%v", reID, err)
	}

	// 6. 再次删除并取消订阅再重新订阅 -> 清除墓碑，允许重新入库
	if _, err := store.DeleteArticlesPermanently(ctx, []string{reID}); err != nil {
		t.Fatalf("DeleteArticlesPermanently 2: %v", err)
	}
	sub, err := store.GetSubscription(ctx, feedID)
	if err != nil {
		t.Fatalf("GetSubscription: %v", err)
	}
	if err := store.ArchiveFeed(ctx, feedID, sub.Revision); err != nil {
		t.Fatalf("ArchiveFeed: %v", err)
	}
	if _, err := store.AddSubscription(ctx, SubscriptionInput{
		URL:   "https://example.com/feed.xml",
		Title: "Example Feed",
	}, []ArticleInput{{
		GUID:  "guid-1",
		Title: "Resubscribed Article",
		URL:   "https://example.com/post-1",
	}}, FeedCheck{At: now + 3000, Next: now + 60000}); err != nil {
		t.Fatalf("AddSubscription restore: %v", err)
	}
	page, err = store.QueryArticles(ctx, ArticleQuery{Scope: ArticleScope{Kind: "all"}, Limit: 20})
	if err != nil || len(page.Items) != 1 || page.Items[0].Title != "Resubscribed Article" {
		t.Fatalf("expected resubscribed article restored, got %+v err=%v", page.Items, err)
	}
}
