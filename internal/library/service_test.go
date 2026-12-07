package library

import (
	"context"
	"encoding/json"
	"fmt"
	"github.com/coolerks/Fealdhord/internal/database"
	"path/filepath"
	"strings"
	"sync/atomic"
	"testing"
	"time"
)

func TestBoundedMetadataDetailAndPersistentState(t *testing.T) {
	ctx := context.Background()
	file := filepath.Join(t.TempDir(), "library.db")
	store, err := database.Open(ctx, file)
	if err != nil {
		t.Fatal(err)
	}
	feed, err := store.EnsureFeed(ctx, "https://example.test/rss", "测试订阅")
	if err != nil {
		t.Fatal(err)
	}
	body := strings.Repeat("完整正文不可截断。", 800)
	id, err := store.UpsertArticle(ctx, database.ArticleInput{FeedID: feed, GUID: "1", Title: "第一篇", Text: body, FetchedAt: 100})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := store.UpsertArticle(ctx, database.ArticleInput{FeedID: feed, GUID: "2", Title: "第二篇", Text: body, FetchedAt: 200}); err != nil {
		t.Fatal(err)
	}
	service := NewService(store)
	page := service.List(ctx, ListRequest{Limit: 1})
	if !page.OK || len(page.Data.Items) != 1 || !page.Data.HasMore || page.RequestID == "" {
		t.Fatalf("有界读取错误：%+v", page)
	}
	encoded, err := json.Marshal(page)
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(string(encoded), "完整正文") {
		t.Fatal("列表夹带完整正文")
	}
	detail := service.Get(ctx, IDRequest{ArticleID: id})
	if !detail.OK || detail.Data.ContentText != body {
		t.Fatal("按需正文丢失")
	}
	if got := service.SetRead(ctx, StateRequest{ArticleID: id, Value: true}); !got.OK {
		t.Fatal(got)
	}
	if got := service.SetFavorite(ctx, StateRequest{ArticleID: id, Value: true}); !got.OK {
		t.Fatal(got)
	}
	metadata := service.GetArticleMetadata(ctx, IDRequest{ArticleID: id})
	if !metadata.OK || metadata.Data.ID != id || metadata.Data.Title != "第一篇" ||
		metadata.Data.FeedTitle != "测试订阅" || !metadata.Data.IsRead || !metadata.Data.IsFavorite {
		t.Fatalf("首屏之外的文章元数据丢失：%+v", metadata)
	}
	if missing := service.GetArticleMetadata(ctx, IDRequest{ArticleID: "missing"}); missing.OK || missing.Error.Code != "NotFound" {
		t.Fatalf("不存在的文章返回 %+v", missing)
	}
	if err := store.Close(); err != nil {
		t.Fatal(err)
	}
	reopened, err := database.Open(ctx, file)
	if err != nil {
		t.Fatal(err)
	}
	defer reopened.Close()
	restored := NewService(reopened).List(ctx, ListRequest{})
	if !restored.OK {
		t.Fatal(restored)
	}
	for _, article := range restored.Data.Items {
		if article.ID == id && (!article.IsRead || !article.IsFavorite) {
			t.Fatal("重开丢失领域状态")
		}
	}
}

func TestExportAllHighlightsAcrossPageLimit(t *testing.T) {
	ctx := context.Background()
	store, err := database.Open(ctx, filepath.Join(t.TempDir(), "library.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer store.Close()
	feedID, err := store.EnsureFeed(ctx, "https://example.test/rss", "测试订阅")
	if err != nil {
		t.Fatal(err)
	}
	id, err := store.UpsertArticle(ctx, database.ArticleInput{FeedID: feedID, GUID: "notes", Title: "笔记"})
	if err != nil {
		t.Fatal(err)
	}
	for index := range 501 {
		if _, err := store.CreateHighlight(ctx, database.HighlightInput{ArticleID: id, Exact: fmt.Sprintf("摘录 %d", index)}); err != nil {
			t.Fatal(err)
		}
	}
	export := NewService(store).ExportHighlightsMarkdown(ctx, ExportHighlightsRequest{})
	if !export.OK || export.Data.Count != 501 || !strings.Contains(export.Data.Markdown, "> 摘录 0\n") ||
		!strings.Contains(export.Data.Markdown, "> 摘录 500\n") {
		t.Fatal("导出全部笔记丢失条目", export.Error)
	}
}

func TestAutoReadRunsAfterPolicyChangeWhileOpen(t *testing.T) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	store, err := database.Open(ctx, filepath.Join(t.TempDir(), "library.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer store.Close()
	feedID, err := store.EnsureFeed(ctx, "https://example.test/rss", "测试订阅")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := store.UpsertArticle(ctx, database.ArticleInput{
		FeedID: feedID, GUID: "older", Title: "旧文章", FetchedAt: time.Now().Add(-48 * time.Hour).UnixMilli(),
	}); err != nil {
		t.Fatal(err)
	}
	var enabled atomic.Bool
	wake, loaded, changed := make(chan struct{}, 1), make(chan struct{}, 2), make(chan struct{}, 1)
	stop := StartAutoRead(ctx, NewService(store), wake, func(context.Context) (database.AutoReadPolicy, bool) {
		policy := database.AutoReadPolicy{Enabled: enabled.Load(), Days: 1, Basis: "fetched_at"}
		loaded <- struct{}{}
		return policy, true
	}, func() { changed <- struct{}{} })
	defer stop()
	select {
	case <-loaded:
	case <-ctx.Done():
		t.Fatal("启动时未加载自动已读偏好")
	}
	enabled.Store(true)
	wake <- struct{}{}
	select {
	case <-changed:
	case <-ctx.Done():
		t.Fatal("偏好变更没有触发已读")
	}
	rows, err := store.ListArticles(ctx, 1)
	if err != nil || len(rows) != 1 || rows[0].IsRead == 0 {
		t.Fatalf("已读状态未写入: rows=%v err=%v", rows, err)
	}
}
func TestBoundaryErrorsAreSafe(t *testing.T) {
	ctx := context.Background()
	if got := NewService(nil).List(ctx, ListRequest{}); got.OK || got.Data != nil || got.Error.Code != "DatabaseError" {
		t.Fatal("不可用仓储被当空库")
	}
	store, err := database.Open(ctx, filepath.Join(t.TempDir(), "library.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer store.Close()
	service := NewService(store)
	if got := service.List(ctx, ListRequest{Limit: 501}); got.OK || got.Error.Code != "ValidationError" {
		t.Fatal("超限读取未拒绝")
	}
	if got := service.Get(ctx, IDRequest{ArticleID: "missing"}); got.OK || got.Error.Code != "NotFound" {
		t.Fatal("缺失文章错误")
	}
	if got := service.SetFavorite(ctx, StateRequest{ArticleID: "missing", Value: true}); got.OK || got.Error.Code != "NotFound" {
		t.Fatal("无效状态目标未拒绝")
	}
	cancelled, cancel := context.WithCancel(ctx)
	cancel()
	if got := service.List(cancelled, ListRequest{}); got.OK || got.Error.Code != "Cancelled" {
		t.Fatalf("取消语义丢失：%+v", got)
	}
}
