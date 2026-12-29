package database

import (
	"context"
	"database/sql"
	"errors"
	"testing"
)

func TestCategoryNavigationCountsAndManualPriority(t *testing.T) {
	s := testStore(t)
	ctx := context.Background()
	f, _ := s.EnsureFeed(ctx, "https://example.test/nav", "订阅")
	parent, err := s.SaveCategory(ctx, CategoryInput{Name: "父", Icon: "book", Color: "#123abc", Description: "说明"})
	if err != nil {
		t.Fatal(err)
	}
	child, err := s.SaveCategory(ctx, CategoryInput{Name: "子", ParentID: parent, SortPosition: 1})
	if err != nil {
		t.Fatal(err)
	}
	if err = s.SetFeedCategories(ctx, f, []string{parent, child}, true); err != nil {
		t.Fatal(err)
	}
	id, err := s.UpsertArticle(ctx, ArticleInput{FeedID: f, GUID: "one", Title: "文章"})
	if err != nil {
		t.Fatal(err)
	}
	nav, err := s.Navigation(ctx)
	if err != nil {
		t.Fatal(err)
	}
	if nav.Totals.Total != 1 || nav.Totals.Unread != 1 || len(nav.Categories) != 2 || nav.Categories[0].Total != 1 || nav.Feeds[0].Unread != 1 {
		t.Fatal(nav)
	}
	if err = s.SetMembership(ctx, id, parent, "manual", "excluded", nil); err != nil {
		t.Fatal(err)
	}
	if err = s.SetRead(ctx, id, true); err != nil {
		t.Fatal(err)
	}
	if err = s.SetFavorite(ctx, id, true); err != nil {
		t.Fatal(err)
	}
	nav, _ = s.Navigation(ctx)
	if nav.Totals.Total != 1 || nav.Totals.Favorites != 1 || nav.Totals.Unread != 0 || nav.Categories[0].Total != 0 {
		t.Fatal(nav)
	}
	if err = s.ResetManualMembership(ctx, id, parent); err != nil {
		t.Fatal(err)
	}
	states, err := s.ArticleMemberships(ctx, id)
	if err != nil || !states[0].Effective || states[0].Manual != "auto" {
		t.Fatal(states, err)
	}
	info := nav.Categories[0]
	if _, err = s.SaveCategory(ctx, CategoryInput{ID: parent, Revision: info.Revision - 1, Name: "旧编辑"}); !errors.Is(err, ErrConflict) {
		t.Fatal(err)
	}
	if _, err = s.SaveCategory(ctx, CategoryInput{ID: parent, Revision: info.Revision, Name: info.Name, ParentID: child}); err == nil {
		t.Fatal("未阻止环")
	}
	preview, err := s.PreviewCategoryDeletion(ctx, parent)
	if err != nil {
		t.Fatal(err)
	}
	if preview.Children != 1 || preview.Articles != 1 || preview.Feeds != 1 {
		t.Fatal(preview)
	}
	if _, err = s.SaveCategory(ctx, CategoryInput{Name: "新子", ParentID: parent}); err != nil {
		t.Fatal(err)
	}
	if err = s.DeleteCategoryChecked(ctx, preview); !errors.Is(err, ErrConflict) {
		t.Fatal("过期删除预览被执行", err)
	}
	preview, _ = s.PreviewCategoryDeletion(ctx, parent)
	if err = s.DeleteCategoryChecked(ctx, preview); err != nil {
		t.Fatal(err)
	}
	nav, _ = s.Navigation(ctx)
	if nav.Totals.Total != 1 || nav.Totals.Favorites != 1 {
		t.Fatal("删除分类误删文章", nav)
	}
	for _, cat := range nav.Categories {
		if cat.ParentID != "" {
			t.Fatal("子项未迁到父级", cat)
		}
	}
}
func TestDeleteCategoryConflictRollsBackChildren(t *testing.T) {
	s := testStore(t)
	ctx := context.Background()
	parent, _ := s.CreateCategory(ctx, "父", "")
	s.CreateCategory(ctx, "重名", "")
	s.CreateCategory(ctx, "重名", parent)
	preview, err := s.PreviewCategoryDeletion(ctx, parent)
	if err != nil {
		t.Fatal(err)
	}
	if err = s.DeleteCategoryChecked(ctx, preview); err == nil {
		t.Fatal("子项重名应原子失败")
	}
	nav, err := s.Navigation(ctx)
	if err != nil || len(nav.Categories) != 3 {
		t.Fatal(nav, err)
	}
}
func TestFeedCategoryFutureOnlySurvivesRefresh(t *testing.T) {
	s := testStore(t)
	ctx := context.Background()
	a, _ := s.CreateCategory(ctx, "旧分类", "")
	b, _ := s.CreateCategory(ctx, "新分类", "")
	f, err := s.AddSubscription(ctx, SubscriptionInput{URL: "https://example.test/future", Title: "源", CategoryIDs: []string{a}}, []ArticleInput{{GUID: "old", Title: "旧文"}}, FeedCheck{At: 100})
	if err != nil {
		t.Fatal(err)
	}
	old, _ := s.GetSubscription(ctx, f)
	future := false
	if err = s.UpdateSubscription(ctx, f, old.Revision, SubscriptionInput{URL: old.URL, Title: old.Title, CategoryIDs: []string{b}, ApplyExisting: &future}); err != nil {
		t.Fatal(err)
	}
	current, _ := s.GetSubscription(ctx, f)
	if err = s.UpdateSubscription(ctx, f, current.Revision, SubscriptionInput{URL: current.URL, Title: "只改名", CategoryIDs: []string{b}}); err != nil {
		t.Fatal(err)
	}
	if _, err = s.UpsertArticle(ctx, ArticleInput{FeedID: f, GUID: "old", Title: "旧文更新"}); err != nil {
		t.Fatal(err)
	}
	first, _ := s.EffectiveMembers(ctx, a)
	newMembers, _ := s.EffectiveMembers(ctx, b)
	if len(first) != 1 || len(newMembers) != 0 {
		t.Fatal("刷新重分配了仅未来生效的旧文章", first, newMembers)
	}
	if _, err = s.UpsertArticle(ctx, ArticleInput{FeedID: f, GUID: "new", Title: "新文"}); err != nil {
		t.Fatal(err)
	}
	newMembers, _ = s.EffectiveMembers(ctx, b)
	if len(newMembers) != 1 {
		t.Fatal("新文未继承新分类")
	}
}

func TestReorderCategories(t *testing.T) {
	s := testStore(t)
	ctx := context.Background()
	a, err := s.CreateCategory(ctx, "A", "")
	if err != nil {
		t.Fatal(err)
	}
	b, err := s.CreateCategory(ctx, "B", "")
	if err != nil {
		t.Fatal(err)
	}
	c, err := s.CreateCategory(ctx, "C", "")
	if err != nil {
		t.Fatal(err)
	}
	if err := s.ReorderCategories(ctx, []CategoryOrderItem{
		{ID: c, ParentID: "", SortPosition: 0},
		{ID: a, ParentID: "", SortPosition: 1},
		{ID: b, ParentID: c, SortPosition: 0},
	}); err != nil {
		t.Fatal(err)
	}
	nav, err := s.Navigation(ctx)
	if err != nil {
		t.Fatal(err)
	}
	var roots []string
	var bParent string
	for _, cat := range nav.Categories {
		if cat.ParentID == "" {
			roots = append(roots, cat.ID)
		}
		if cat.ID == b {
			bParent = cat.ParentID
		}
	}
	if len(roots) != 2 || roots[0] != c || roots[1] != a || bParent != c {
		t.Fatalf("分类排序与层级未生效: roots=%v bParent=%s", roots, bParent)
	}
}

func TestDeleteCategoryRequiresFreshImpactCounts(t *testing.T) {
	ctx := t.Context()
	s := testStore(t)
	category, err := s.SaveCategory(ctx, CategoryInput{Name: "Example"})
	if err != nil {
		t.Fatal(err)
	}
	feed, err := s.AddSubscription(ctx, SubscriptionInput{Title: "RSS", URL: "https://example.test/feed"}, []ArticleInput{{GUID: "one", Title: "one"}}, FeedCheck{At: 100})
	if err != nil {
		t.Fatal(err)
	}
	before, err := s.PreviewCategoryDeletion(ctx, category)
	if err != nil {
		t.Fatal(err)
	}
	if err := s.SetFeedCategories(ctx, feed, []string{category}, true); err != nil {
		t.Fatal(err)
	}
	after, err := s.PreviewCategoryDeletion(ctx, category)
	if err != nil {
		t.Fatal(err)
	}
	if before.Articles != 0 || before.Feeds != 0 || after.Articles != 1 || after.Feeds != 1 || before.TreeRevision != after.TreeRevision {
		t.Fatalf("unexpected fixture: before=%+v after=%+v", before, after)
	}
	if err := s.DeleteCategoryChecked(ctx, before); !errors.Is(err, ErrConflict) {
		t.Fatalf("stale impact accepted: %v", err)
	}
	if err := s.DeleteCategoryChecked(ctx, after); err != nil {
		t.Fatalf("updated preview rejected: %v", err)
	}
	rows, err := s.ListArticles(ctx, 10)
	if err != nil || len(rows) != 1 || rows[0].FeedID != feed {
		t.Fatalf("deleting associations affected the article: %+v %v", rows, err)
	}
}

func TestNavigationDeltasBatchRefreshAndReconnection(t *testing.T) {
	s := testStore(t)
	ctx := t.Context()
	must := func(err error) {
		t.Helper()
		if err != nil {
			t.Fatal(err)
		}
	}
	url := "https://example.test/nav"
	f, err := s.EnsureFeed(ctx, url, "Feed")
	must(err)
	cat, err := s.CreateCategory(ctx, "A", "")
	must(err)
	must(s.SetFeedCategories(ctx, f, []string{cat}, true))
	add := func(guid string) string {
		ids, err := s.CommitFeed(ctx, f, url, []ArticleInput{{GUID: guid, Title: guid}}, FeedCheck{At: 100, Next: 200})
		must(err)
		return ids[0]
	}
	a, b := add("a"), add("b")
	assert := func(total, unread, favs int64) {
		t.Helper()
		n, err := s.Navigation(ctx)
		must(err)
		if n.Totals != (NavTotals{Total: total, Unread: unread, Favorites: favs}) || len(n.Feeds) != 1 || len(n.Categories) != 1 || n.Feeds[0].Total != total || n.Feeds[0].Unread != unread || n.Categories[0].Total != total || n.Categories[0].Unread != unread {
			t.Fatalf("want %d %d %d, got %+v", total, unread, favs, n)
		}
	}
	assert(2, 2, 0)
	must(s.SetRead(ctx, a, true))
	must(s.SetRead(ctx, a, true))
	must(s.SetFavorite(ctx, b, true))
	must(s.SetFavorite(ctx, b, true))
	assert(2, 1, 1)
	must(s.SetRead(ctx, a, false))
	assert(2, 2, 1)
	_, err = s.BatchSetRead(ctx, []string{a, b, a}, true)
	must(err)
	_, err = s.BatchSetFavorite(ctx, []string{a, b}, true)
	must(err)
	assert(2, 0, 2)
	tx, err := s.db.BeginTx(ctx, nil)
	must(err)
	_, err = tx.Exec("DELETE FROM favorites")
	must(err)
	_, err = tx.Exec("UPDATE reading_states SET is_read=0")
	must(err)
	must(tx.Rollback())
	assert(2, 0, 2)
	_, err = s.BatchSetRead(ctx, []string{a, b}, false)
	must(err)
	_, err = s.BatchSetFavorite(ctx, []string{a, b}, false)
	must(err)
	assert(2, 2, 0)
	add("c")
	assert(3, 3, 0)
	must(s.SetFavorite(ctx, a, true))
	_, err = s.ArchiveArticles(ctx, []string{a})
	must(err)
	assert(2, 2, 0)
	_, err = s.RestoreArticles(ctx, []string{a})
	must(err)
	assert(3, 3, 1)
	other, err := sql.Open("sqlite", s.path)
	must(err)
	_, err = other.Exec("DELETE FROM favorites")
	must(err)
	must(other.Close())
	assert(3, 3, 0)
	s.db.SetMaxIdleConns(0)
	assert(3, 3, 0)
}
