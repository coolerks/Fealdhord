package database

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"testing"

	"github.com/coolerks/Fealdhord/internal/database/sqlc"
)

func TestQueryPaginationScopeSearchAndSnapshot(t *testing.T) {
	s := testStore(t)
	ctx := context.Background()
	f, _ := s.EnsureFeed(ctx, "https://example.test/query", "查询")
	category, _ := s.CreateCategory(ctx, "分类", "")
	ids := []string{}
	for i := range 530 {
		text := "普通文章"
		if i == 0 {
			text = "并发 Go 栈"
		}
		id, err := s.UpsertArticle(ctx, ArticleInput{FeedID: f, GUID: fmt.Sprint(i), Title: fmt.Sprintf("标题 %03d", i), Text: text, FetchedAt: int64(i + 1)})
		if err != nil {
			t.Fatal(err)
		}
		ids = append(ids, id)
	}
	query := ArticleQuery{Limit: 37}
	seen := map[string]bool{}
	pages := 0
	for {
		page, err := s.QueryArticles(ctx, query)
		if err != nil {
			t.Fatal(err)
		}
		for _, row := range page.Items {
			if seen[row.ID] {
				t.Fatal("分页重复")
			}
			seen[row.ID] = true
		}
		pages++
		if pages == 1 {
			if _, err = s.UpsertArticle(ctx, ArticleInput{FeedID: f, GUID: "later", Title: "后来插入旧日期", FetchedAt: 2}); err != nil {
				t.Fatal(err)
			}
		}
		if page.NextCursor == "" {
			break
		}
		query.Cursor = page.NextCursor
	}
	if len(seen) != 530 || pages < 2 {
		t.Fatal("仍受500条上限或混入新文", len(seen), pages)
	}
	page, err := s.QueryArticles(ctx, ArticleQuery{Search: "并发 Go 栈"})
	if err != nil || len(page.Items) != 1 || page.Items[0].ID != ids[0] {
		t.Fatal(page, err)
	}
	if err = s.SetFavorite(ctx, ids[0], true); err != nil {
		t.Fatal(err)
	}
	if err = s.SetRead(ctx, ids[0], true); err != nil {
		t.Fatal(err)
	}
	if err = s.SetMembership(ctx, ids[0], category, "manual", "included", nil); err != nil {
		t.Fatal(err)
	}
	page, err = s.QueryArticles(ctx, ArticleQuery{Scope: ArticleScope{Kind: "category", ID: category}, Read: "read"})
	if err != nil || len(page.Items) != 1 {
		t.Fatal(page, err)
	}
	page, err = s.QueryArticles(ctx, ArticleQuery{Scope: ArticleScope{Kind: "favorites"}})
	if err != nil || len(page.Items) != 1 {
		t.Fatal(page, err)
	}
	page, err = s.QueryArticles(ctx, ArticleQuery{Search: `" : * OR 1=1 --`})
	if err != nil {
		t.Fatal("语法注入进入FTS", err)
	}
	if _, err = s.QueryArticles(ctx, ArticleQuery{Search: strings.Repeat("栈", 513)}); !errors.Is(err, ErrInvalidInput) {
		t.Fatal(err)
	}
}
func TestQueryCursorBindingAndRankGeneration(t *testing.T) {
	s := testStore(t)
	ctx := context.Background()
	f, _ := s.EnsureFeed(ctx, "https://example.test/fts", "搜索")
	for i := range 9 {
		if _, err := s.UpsertArticle(ctx, ArticleInput{FeedID: f, GUID: fmt.Sprint(i), Title: "并发搜索", Text: "Go 并发", FetchedAt: int64(i + 1)}); err != nil {
			t.Fatal(err)
		}
	}
	query := ArticleQuery{Search: "并发", Limit: 2}
	seen := map[string]bool{}
	for {
		page, err := s.QueryArticles(ctx, query)
		if err != nil {
			t.Fatal(err)
		}
		for _, item := range page.Items {
			if seen[item.ID] {
				t.Fatal("排名分页重复")
			}
			seen[item.ID] = true
		}
		if page.NextCursor == "" {
			break
		}
		query.Cursor = page.NextCursor
	}
	if len(seen) != 9 {
		t.Fatal("排名分页漏页", len(seen))
	}
	first, err := s.QueryArticles(ctx, ArticleQuery{Search: "并发", Limit: 2})
	if err != nil {
		t.Fatal(err)
	}
	if _, err = s.QueryArticles(ctx, ArticleQuery{Search: "Go", Cursor: first.NextCursor}); !errors.Is(err, ErrCursorExpired) {
		t.Fatal("跨查询游标被接受", err)
	}
	if _, err = s.QueryArticles(ctx, ArticleQuery{Search: "并发", Cursor: first.NextCursor + "x"}); !errors.Is(err, ErrCursorExpired) {
		t.Fatal("篡改游标被接受", err)
	}
	if err = s.RebuildSearchIndex(ctx); err != nil {
		t.Fatal(err)
	}
	if _, err = s.QueryArticles(ctx, ArticleQuery{Search: "并发", Cursor: first.NextCursor}); !errors.Is(err, ErrCursorExpired) {
		t.Fatal("重建后旧排名仍有效", err)
	}
}
func TestSnapshotExcludesReusedRowID(t *testing.T) {
	s := testStore(t)
	ctx := context.Background()
	f, _ := s.EnsureFeed(ctx, "https://example.test/reuse", "查询")
	ids := []string{}
	for i := range 4 {
		id, err := s.UpsertArticle(ctx, ArticleInput{FeedID: f, GUID: fmt.Sprint(i), Title: "文章", FetchedAt: int64(i + 1)})
		if err != nil {
			t.Fatal(err)
		}
		ids = append(ids, id)
	}
	first, err := s.QueryArticles(ctx, ArticleQuery{Limit: 1})
	if err != nil {
		t.Fatal(err)
	}
	if err = s.DeleteArticle(ctx, ids[3]); err != nil {
		t.Fatal(err)
	}
	newID, err := s.UpsertArticle(ctx, ArticleInput{FeedID: f, GUID: "new", Title: "复用rowid", FetchedAt: 1})
	if err != nil {
		t.Fatal(err)
	}
	page, err := s.QueryArticles(ctx, ArticleQuery{Cursor: first.NextCursor})
	if err != nil {
		t.Fatal(err)
	}
	if len(page.Items) != 3 {
		t.Fatal(len(page.Items))
	}
	for _, row := range page.Items {
		if row.ID == newID {
			t.Fatal("新文章借复用rowid混入旧快照")
		}
	}
}

func TestSearchCandidateLimitDoesNotPretendExhaustion(t *testing.T) {
	s := testStore(t)
	ctx := context.Background()
	f, _ := s.EnsureFeed(ctx, "https://example.test/candidates", "候选")
	for i := range 1002 {
		if _, err := s.UpsertArticle(ctx, ArticleInput{FeedID: f, GUID: fmt.Sprint(i), Title: "news 并发和发控与控制", FetchedAt: int64(i + 1)}); err != nil {
			t.Fatal(err)
		}
	}
	for _, skip := range []bool{false, true} {
		q := ArticleQuery{Search: "news", Limit: 5, SkipTotal: skip}
		page, err := s.QueryArticles(ctx, q)
		if err != nil || len(page.Items) != 5 || page.NextCursor == "" || (!skip && (page.TotalCount != 1000 || !page.SearchLimited)) || (skip && page.TotalCount != 0) {
			t.Fatal(skip, page, err)
		}
		q.Cursor = page.NextCursor
		next, err := s.QueryArticles(ctx, q)
		if err != nil || len(next.Items) != 5 || next.Items[0].ID == page.Items[4].ID || next.TotalCount != 0 {
			t.Fatal(next, err)
		}
	}
	query := ArticleQuery{Search: "并发控制", Limit: 2}
	first, err := s.QueryArticles(ctx, query)
	if err != nil || len(first.Items) != 0 || !first.SearchLimited || first.NextCursor == "" {
		t.Fatal("候选截断被误报为穷尽", first, err)
	}
	query.Cursor = first.NextCursor
	second, err := s.QueryArticles(ctx, query)
	if err != nil || second.NextCursor != "" || len(second.Items) != 0 {
		t.Fatal(second, err)
	}
}

func TestArchivedFeedArticlesReturnToOriginalScopesOnRestore(t *testing.T) {
	s := testStore(t)
	ctx := context.Background()
	feed, err := s.EnsureFeed(ctx, "https://example.test/feed", "订阅")
	if err != nil {
		t.Fatal(err)
	}
	category, err := s.CreateCategory(ctx, "分类", "")
	if err != nil {
		t.Fatal(err)
	}
	article, err := s.UpsertArticle(ctx, ArticleInput{FeedID: feed, GUID: "one", Title: "文章", FetchedAt: 100})
	if err != nil {
		t.Fatal(err)
	}
	if err := s.SetMembership(ctx, article, category, "manual", "included", nil); err != nil {
		t.Fatal(err)
	}
	if err := s.SetFavorite(ctx, article, true); err != nil {
		t.Fatal(err)
	}

	assertVisibility := func(want int) {
		t.Helper()
		search, err := s.QueryArticles(ctx, ArticleQuery{Search: "文章"})
		if err != nil || len(search.Items) != want || search.TotalCount != want {
			t.Fatalf("订阅归档或恢复后的搜索结果不符: %+v, %v", search, err)
		}
		for _, scope := range []ArticleScope{{Kind: "all"}, {Kind: "unread"}, {Kind: "category", ID: category}} {
			page, err := s.QueryArticles(ctx, ArticleQuery{Scope: scope})
			if err != nil || len(page.Items) != want || (want > 0 && page.Items[0].ID != article) {
				t.Fatalf("范围 %s 的文章不符: %+v, %v", scope.Kind, page, err)
			}
		}
		favorites, err := s.QueryArticles(ctx, ArticleQuery{Scope: ArticleScope{Kind: "favorites"}})
		if err != nil || len(favorites.Items) != 1 || favorites.Items[0].ID != article {
			t.Fatalf("收藏应保留: %+v, %v", favorites, err)
		}
		navigation, err := s.Navigation(ctx)
		if err != nil || navigation.Totals.Total != int64(want) || navigation.Totals.Unread != int64(want) {
			t.Fatalf("导航数量不符: %+v, %v", navigation.Totals, err)
		}
	}

	assertVisibility(1)
	subscription, err := s.GetSubscription(ctx, feed)
	if err != nil {
		t.Fatal(err)
	}
	if err := s.ArchiveFeed(ctx, feed, subscription.Revision); err != nil {
		t.Fatal(err)
	}
	assertVisibility(0)
	subscription, err = s.GetSubscription(ctx, feed)
	if err != nil {
		t.Fatal(err)
	}
	if err := s.RestoreSubscription(ctx, feed, subscription.Revision); err != nil {
		t.Fatal(err)
	}
	assertVisibility(1)
}

func TestSearchV2TranslatedPrefixOperatorsSnippetsAndCount(t *testing.T) {
	s := testStore(t)
	ctx := context.Background()
	feed1, err := s.EnsureFeed(ctx, "https://flavio.example/rss", "Flavio Copes")
	if err != nil {
		t.Fatal(err)
	}
	feed2, err := s.EnsureFeed(ctx, "https://openai.example/rss", "OpenAI News")
	if err != nil {
		t.Fatal(err)
	}

	art1, err := s.UpsertArticle(ctx, ArticleInput{
		FeedID:    feed1,
		GUID:      "g1",
		Title:     "Moving the AGI bar",
		Author:    "Flavio",
		Summary:   "Two years ago an autonomous agentic workflow sounded like sci-fi.",
		Text:      "Detailed guide on how Claude Code and Pocketdive control your Mac with voice.",
		FetchedAt: 1000,
	})
	if err != nil {
		t.Fatal(err)
	}
	art2, err := s.UpsertArticle(ctx, ArticleInput{
		FeedID:    feed2,
		GUID:      "g2",
		Title:     "Agentic safety update",
		Author:    "Research Team",
		Summary:   "Safety research for OpenAI agents.",
		Text:      "OpenAI published new evals for autonomous agents.",
		FetchedAt: 2000,
	})
	if err != nil {
		t.Fatal(err)
	}

	// 保存 art1 的中文译文标题与译文摘要
	src, err := s.CurrentTranslationSource(ctx, art1)
	if err != nil {
		t.Fatal(err)
	}
	if err := s.SaveArticleTranslation(ctx, sqlc.SaveArticleTranslationParams{
		ArticleID:         art1,
		TargetLang:        "zh-CN",
		SourceMode:        "summary",
		ContentHash:       src.ContentHash,
		DetectedLang:      "en",
		Status:            "completed",
		TranslatedTitle:   "我们已经超越了对AGI的旧定义",
		TranslatedSummary: "两年前，自主智能体工作流听起来还像科幻小说。",
		BlocksJson:        "[]",
		UpdatedAt:         3000,
	}); err != nil {
		t.Fatal(err)
	}

	// 1. 搜中文译文标题与译文摘要
	page, err := s.QueryArticles(ctx, ArticleQuery{Scope: ArticleScope{Kind: "all"}, Search: "旧定义"})
	if err != nil || len(page.Items) != 1 || page.Items[0].ID != art1 || page.TotalCount != 1 {
		t.Fatalf("中文译文标题搜索失败: items=%d total=%d err=%v", len(page.Items), page.TotalCount, err)
	}
	page, err = s.QueryArticles(ctx, ArticleQuery{Scope: ArticleScope{Kind: "all"}, Search: "智能体"})
	if err != nil || len(page.Items) != 1 || page.Items[0].ID != art1 {
		t.Fatalf("中文译文摘要搜索失败: %+v err=%v", page.Items, err)
	}
	if snippet := page.MatchSnippets[art1]; snippet == nil || snippet.Field != "translated_summary" || len(snippet.Matches) == 0 {
		t.Fatalf("应返回译文摘要命中片段: %+v", snippet)
	}

	// 2. 英文前缀匹配：agent 命中 agentic / agents，并返回 total_count=2
	page, err = s.QueryArticles(ctx, ArticleQuery{Scope: ArticleScope{Kind: "all"}, Search: "agent", Limit: 1})
	if err != nil || len(page.Items) != 1 || page.TotalCount != 2 || page.NextCursor == "" {
		t.Fatalf("英文前缀匹配与总数统计失败: items=%d total=%d next=%q err=%v", len(page.Items), page.TotalCount, page.NextCursor, err)
	}

	// 3. 排除词：agent -OpenAI 只命中 art1
	page, err = s.QueryArticles(ctx, ArticleQuery{Scope: ArticleScope{Kind: "all"}, Search: "agent -OpenAI"})
	if err != nil || len(page.Items) != 1 || page.Items[0].ID != art1 {
		t.Fatalf("排除词语法失败: items=%d err=%v", len(page.Items), err)
	}

	// 4. 精确短语 + 正文片段提取
	page, err = s.QueryArticles(ctx, ArticleQuery{Scope: ArticleScope{Kind: "all"}, Search: `"Claude Code"`})
	if err != nil || len(page.Items) != 1 || page.Items[0].ID != art1 {
		t.Fatalf("精确短语搜索失败: items=%d err=%v", len(page.Items), err)
	}
	if snippet := page.MatchSnippets[art1]; snippet == nil || snippet.Field != "content" || len(snippet.Matches) == 0 {
		t.Fatalf("应返回正文命中片段: %+v", snippet)
	}

	// 5. 字段限定：feed: 与 author:
	page, err = s.QueryArticles(ctx, ArticleQuery{Scope: ArticleScope{Kind: "all"}, Search: "feed:Flavio"})
	if err != nil || len(page.Items) != 1 || page.Items[0].ID != art1 {
		t.Fatalf("feed: 字段搜索失败: items=%d err=%v", len(page.Items), err)
	}
	page, err = s.QueryArticles(ctx, ArticleQuery{Scope: ArticleScope{Kind: "all"}, Search: "author:Research"})
	if err != nil || len(page.Items) != 1 || page.Items[0].ID != art2 {
		t.Fatalf("author: 字段搜索失败: items=%d err=%v", len(page.Items), err)
	}
}

func TestSearchFullSummaryAndMixedFieldsAgreeWithBatch(t *testing.T) {
	s := testStore(t)
	ctx := context.Background()
	f, err := s.EnsureFeed(ctx, "https://sample.test/rss", "日报Tech")
	if err != nil {
		t.Fatal(err)
	}
	id, err := s.UpsertArticle(ctx, ArticleInput{FeedID: f, GUID: "one", Title: "解读AGI news chair", Author: "作者Bob", Summary: strings.Repeat("长", 501) + "关键词DeepLearn", Text: "agentic", FetchedAt: 100})
	if err != nil {
		t.Fatal(err)
	}
	for term, want := range map[string]int{"title:AGI": 1, "title:解读AGI": 1, "title:Bob": 0, "feed:tech": 1, "author:bo": 1, "summary:关键词": 1, "summary:deep": 1, "news -关键词": 0, "news -ai": 1, "news -cha": 0, "news -title:agi": 0, "news -agent": 0, "news -title:agent": 1, "ai": 0} {
		q := ArticleQuery{Search: term, Scope: ArticleScope{Kind: "all"}}
		page, err := s.QueryArticles(ctx, q)
		if err != nil || page.TotalCount != want || len(page.Items) != want {
			t.Fatalf("%s list=%d total=%d err=%v", term, len(page.Items), page.TotalCount, err)
		}
		if want == 1 && (page.Items[0].ID != id || len([]rune(page.Items[0].Summary)) != 500) {
			t.Fatal(term)
		}
		ids, err := s.findUnreadIDsForQuery(ctx, q, nil, "sort_at")
		if err != nil || len(ids) != want || want == 1 && ids[0] != id {
			t.Fatalf("%s batch=%v err=%v", term, ids, err)
		}
	}
}

func TestSearchSyncRollbackAndRetry(t *testing.T) {
	s := testStore(t)
	ctx := context.Background()
	f, err := s.EnsureFeed(ctx, "https://sample.test/rss", "Daily")
	if err != nil {
		t.Fatal(err)
	}
	input := ArticleInput{FeedID: f, GUID: "one", Title: "original", FetchedAt: 100}
	id, err := s.UpsertArticle(ctx, input)
	if err != nil {
		t.Fatal(err)
	}
	src, err := s.CurrentTranslationSource(ctx, id)
	if err != nil {
		t.Fatal(err)
	}
	tr := sqlc.SaveArticleTranslationParams{ArticleID: id, TargetLang: "zh-CN", SourceMode: "summary", ContentHash: src.ContentHash, DetectedLang: "en", Status: "completed", TranslatedTitle: "译文", BlocksJson: "[]", UpdatedAt: 200}
	if _, err = s.db.Exec("CREATE TRIGGER fail_sync BEFORE UPDATE OF search_feed_title ON articles BEGIN SELECT RAISE(ABORT,'sync failed'); END"); err != nil {
		t.Fatal(err)
	}
	if err = s.SaveCurrentArticleTranslation(ctx, tr); err == nil {
		t.Fatal("索引失败仍返回成功")
	}
	if _, err = s.GetArticleTranslation(ctx, id, "zh-CN", "summary"); !errors.Is(err, ErrNotFound) {
		t.Fatal(err)
	}
	input.GUID = "two"
	input.Title = "second"
	if _, err = s.UpsertArticle(ctx, input); err == nil {
		t.Fatal("文章写入未回滚")
	}
	sub, err := s.GetSubscription(ctx, f)
	if err != nil {
		t.Fatal(err)
	}
	if err = s.UpdateSubscription(ctx, f, sub.Revision, SubscriptionInput{URL: sub.URL, Title: "Changed"}); err == nil {
		t.Fatal("改名未回滚")
	}
	sub, err = s.GetSubscription(ctx, f)
	if err != nil || sub.Title != "Daily" {
		t.Fatal(sub.Title, err)
	}
	if _, err = s.db.Exec("DROP TRIGGER fail_sync"); err != nil {
		t.Fatal(err)
	}
	if err = s.SaveCurrentArticleTranslation(ctx, tr); err != nil {
		t.Fatal(err)
	}
	for term, want := range map[string]int{"second": 0, "title:译文": 1, "feed:daily": 1} {
		page, err := s.QueryArticles(ctx, ArticleQuery{Search: term})
		if err != nil || page.TotalCount != want {
			t.Fatal(term, page.TotalCount, err)
		}
	}
}

func TestUnreadTimeIndexPaginationBothDirections(t *testing.T) {
	s := testStore(t)
	ctx := t.Context()
	f, err := s.EnsureFeed(ctx, "https://sample.test/sort", "Feed")
	if err != nil {
		t.Fatal(err)
	}
	for i := range 12 {
		id, err := s.UpsertArticle(ctx, ArticleInput{FeedID: f, GUID: fmt.Sprint(i), FetchedAt: int64(i/2 + 1)})
		if err != nil {
			t.Fatal(err)
		}
		if i%3 == 0 {
			if err = s.SetRead(ctx, id, true); err != nil {
				t.Fatal(err)
			}
		}
	}
	var asc []string
	for _, order := range []string{"published_asc", "published_desc"} {
		q := ArticleQuery{Scope: ArticleScope{Kind: "unread"}, Sort: order, Limit: 3}
		var ids []string
		for {
			page, err := s.QueryArticles(ctx, q)
			if err != nil {
				t.Fatal(err)
			}
			for _, item := range page.Items {
				if item.IsRead != 0 {
					t.Fatal(item.ID)
				}
				ids = append(ids, item.ID)
			}
			if page.NextCursor == "" {
				break
			}
			if len(ids) > 8 {
				t.Fatal(ids)
			}
			q.Cursor = page.NextCursor
		}
		if len(ids) != 8 {
			t.Fatal(ids)
		}
		if asc == nil {
			asc = ids
		} else {
			for i, id := range ids {
				if asc[7-i] != id {
					t.Fatal(asc, ids)
				}
			}
		}
	}
}

func TestSearchRankReuseKeepsLiveStateAndPageBounds(t *testing.T) {
	s := testStore(t)
	ctx := context.Background()
	feed := seedFeed(t, s, "https://example.test/rank")
	add := func(i int) string {
		return seedArticle(t, s, ArticleInput{FeedID: feed, GUID: fmt.Sprint(i), Title: "并发 news", FetchedAt: int64(i)})
	}
	for i := 1; i <= 6; i++ {
		add(i)
	}
	q := ArticleQuery{Search: "并发", Limit: 1, SkipTotal: true}
	get := func() QueryPage {
		t.Helper()
		page, err := s.QueryArticles(ctx, q)
		if err != nil || len(page.Items) != q.Limit {
			t.Fatalf("搜索分页失败：%+v %v", page, err)
		}
		return page
	}
	first := get().Items[0].ID
	if err := s.SetRead(ctx, first, true); err != nil {
		t.Fatal(err)
	}
	if err := s.SetFavorite(ctx, first, true); err != nil {
		t.Fatal(err)
	}
	if row := get().Items[0]; row.ID != first || row.IsRead != 1 || row.IsFavorite != 1 {
		t.Fatal(row)
	}
	q.Limit = 3
	get()
	q.SkipTotal = false
	if page := get(); page.TotalCount != 6 || page.NextCursor == "" {
		t.Fatal(page)
	}
	newest := add(7)
	if page := get(); page.TotalCount != 7 || page.Items[0].ID != newest {
		t.Fatal(page)
	}
}
