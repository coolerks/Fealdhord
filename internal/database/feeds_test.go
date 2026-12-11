package database

import (
	"context"
	"errors"
	"path/filepath"
	"strings"
	"testing"

	"github.com/pressly/goose/v3"
)

func TestFeedCommitAtomicValidatorsAndStates(t *testing.T) {
	s := testStore(t)
	ctx := context.Background()
	input := SubscriptionInput{URL: "https://example.test/feed", Title: "订阅"}
	id, err := s.AddSubscription(ctx, input, []ArticleInput{{GUID: "one", Title: "原文", Text: "原文"}}, FeedCheck{At: 100, Next: 200, ETag: "v1"})
	if err != nil {
		t.Fatal(err)
	}
	rows, _ := s.ListArticles(ctx, 10)
	articleID := rows[0].ID
	s.SetRead(ctx, articleID, true)
	s.SetFavorite(ctx, articleID, true)
	_, err = s.CommitFeed(ctx, id, input.URL, []ArticleInput{{GUID: "new", Title: "不应留下"}, {GUID: "invalid", Title: strings.Repeat("x", 4097)}}, FeedCheck{At: 200, Next: 300, ETag: "bad"})
	if !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("无效批次未失败 %v", err)
	}
	rows, _ = s.ListArticles(ctx, 10)
	sub, _ := s.GetSubscription(ctx, id)
	if len(rows) != 1 || sub.ETag != "v1" {
		t.Fatal("文章或 validator 部分提交")
	}
	_, err = s.CommitFeed(ctx, id, input.URL, []ArticleInput{{GUID: "one", Title: "更新", Text: "更新正文"}}, FeedCheck{At: 200, Next: 300, ETag: "v2"})
	if err != nil {
		t.Fatal(err)
	}
	rows, _ = s.ListArticles(ctx, 10)
	if rows[0].ID != articleID || rows[0].IsRead != 1 || rows[0].IsFavorite != 1 || rows[0].SortAt != 100 {
		t.Fatal("重复刷新重置身份或状态")
	}
	_, err = s.CommitFeed(ctx, id, input.URL, nil, FeedCheck{At: 300, Next: 400, NotModified: true})
	if err != nil {
		t.Fatal(err)
	}
	stored, _ := s.queries.GetArticle(ctx, articleID)
	sub, _ = s.GetSubscription(ctx, id)
	if stored.FetchedAt != 100 || sub.ETag != "v2" || *sub.SuccessAt != 300 {
		t.Fatal("304 改了文章或清空 validator")
	}
}
func TestSubscriptionRevisionArchiveRestoreAndStaleRefresh(t *testing.T) {
	s := testStore(t)
	ctx := context.Background()
	input := SubscriptionInput{URL: "https://example.test/feed", Title: "原名"}
	id, err := s.AddSubscription(ctx, input, nil, FeedCheck{At: 100, Next: 200, ETag: "v1"})
	if err != nil {
		t.Fatal(err)
	}
	duplicate, err := s.AddSubscription(ctx, SubscriptionInput{URL: input.URL, Title: "不覆盖"}, nil, FeedCheck{At: 101})
	if err != nil || duplicate != id {
		t.Fatal("重复订阅身份分叉")
	}
	current, _ := s.GetSubscription(ctx, id)
	if current.Title != "原名" {
		t.Fatal("重复添加覆盖名称")
	}
	changed := input
	changed.URL = "https://example.test/new"
	changed.Title = "新名"
	if err = s.UpdateSubscription(ctx, id, current.Revision-1, changed); !errors.Is(err, ErrConflict) {
		t.Fatal("过期编辑成功")
	}
	if err = s.UpdateSubscription(ctx, id, current.Revision, changed); err != nil {
		t.Fatal(err)
	}
	if _, err = s.CommitFeed(ctx, id, input.URL, nil, FeedCheck{At: 200, ETag: "stale"}); !errors.Is(err, ErrConflict) {
		t.Fatal("旧 URL 刷新覆盖新订阅")
	}
	current, _ = s.GetSubscription(ctx, id)
	if current.ETag != "" {
		t.Fatal("URL 改动未清旧 validator")
	}
	if err = s.ArchiveFeed(ctx, id, current.Revision); err != nil {
		t.Fatal(err)
	}
	if _, err = s.CommitFeed(ctx, id, changed.URL, nil, FeedCheck{At: 200}); !errors.Is(err, ErrConflict) {
		t.Fatal("归档源仍提交")
	}
	current, _ = s.GetSubscription(ctx, id)
	if err = s.RestoreSubscription(ctx, id, current.Revision); err != nil {
		t.Fatal(err)
	}
	restored, _ := s.GetSubscription(ctx, id)
	if restored.Archived || restored.ID != id {
		t.Fatal("恢复没有复用身份")
	}
}

func TestDueSubscriptionsUsesCurrentIntervalAndPreservesBackoff(t *testing.T) {
	s := testStore(t)
	ctx := context.Background()
	input := SubscriptionInput{URL: "https://example.test/feed", Title: "订阅"}
	id, err := s.AddSubscription(ctx, input, nil, FeedCheck{At: 100, Next: 1000})
	if err != nil {
		t.Fatal(err)
	}

	assertDue := func(at, interval int64, want bool) {
		t.Helper()
		feeds, err := s.DueSubscriptions(ctx, at, interval)
		if err != nil {
			t.Fatal(err)
		}
		if (len(feeds) == 1 && feeds[0].ID == id) != want {
			t.Fatalf("到期检查不符: at=%d interval=%d feeds=%+v", at, interval, feeds)
		}
	}
	assertDue(200, 100, true)
	assertDue(1000, 1500, false)
	if err := s.FailSubscription(ctx, id, input.URL, "timeout", "超时", 200, 400); err != nil {
		t.Fatal(err)
	}
	assertDue(399, 100, false)
	assertDue(400, 1500, true)
}

func TestReorderFeeds(t *testing.T) {
	s := testStore(t)
	ctx := context.Background()
	f1, err := s.AddSubscription(ctx, SubscriptionInput{URL: "https://example.test/1", Title: "Alpha"}, nil, FeedCheck{At: 100})
	if err != nil {
		t.Fatal(err)
	}
	f2, err := s.AddSubscription(ctx, SubscriptionInput{URL: "https://example.test/2", Title: "Beta"}, nil, FeedCheck{At: 100})
	if err != nil {
		t.Fatal(err)
	}
	f3, err := s.AddSubscription(ctx, SubscriptionInput{URL: "https://example.test/3", Title: "Gamma"}, nil, FeedCheck{At: 100})
	if err != nil {
		t.Fatal(err)
	}
	if err := s.ReorderFeeds(ctx, []string{f3, f1, f2}); err != nil {
		t.Fatal(err)
	}
	subs, err := s.Subscriptions(ctx, false)
	if err != nil {
		t.Fatal(err)
	}
	if len(subs) != 3 || subs[0].ID != f3 || subs[1].ID != f1 || subs[2].ID != f2 {
		t.Fatalf("订阅排序未生效: %+v", subs)
	}
	nav, err := s.Navigation(ctx)
	if err != nil {
		t.Fatal(err)
	}
	if len(nav.Feeds) != 3 || nav.Feeds[0].ID != f3 || nav.Feeds[1].ID != f1 || nav.Feeds[2].ID != f2 {
		t.Fatalf("侧栏订阅排序未生效: %+v", nav.Feeds)
	}
}

func TestRestrictedTargetsMigrationPreservesExistingSubscription(t *testing.T) {
	ctx := t.Context()
	file := filepath.Join(t.TempDir(), "feeds-v47.db")
	old, err := openWithMigrations(ctx, file, sqlMigrationsBefore(t, "00048"), goose.WithGoMigrations(
		goose.NewGoMigration(21, &goose.GoFunc{RunTx: repairNotificationSchema}, nil),
		goose.NewGoMigration(22, &goose.GoFunc{RunTx: repairAISchema}, nil),
		goose.NewGoMigration(47, &goose.GoFunc{RunTx: migrateArticleAIProfiles}, nil),
	))
	if err != nil {
		t.Fatal(err)
	}
	const address = "http://nas.internal/rss"
	id, err := old.EnsureFeed(ctx, address, "存量订阅")
	closeErr := old.Close()
	if err != nil || closeErr != nil {
		t.Fatalf("准备旧库失败：%v, %v", err, closeErr)
	}

	store, err := Open(ctx, file)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = store.Close() })
	row, err := store.GetSubscription(ctx, id)
	if err != nil || row.URL != address || row.Title != "存量订阅" {
		t.Fatalf("迁移后订阅异常：%+v, %v", row, err)
	}
	targets, err := store.FeedRestrictedTargets(ctx, id, address)
	if err != nil || targets != nil {
		t.Fatalf("旧订阅不应获得隐式授权：%v, %v", targets, err)
	}
	backups, err := filepath.Glob(file + ".backups/before-v47-*.db")
	if err != nil || len(backups) != 1 {
		t.Fatalf("升级前未保存快照：%v, %v", backups, err)
	}
}
