package chat

import (
	"database/sql"
	"path/filepath"
	"strings"
	"testing"

	"github.com/coolerks/Fealdhord/internal/database"
	"github.com/coolerks/Fealdhord/internal/database/sqlc"
	"github.com/coolerks/Fealdhord/migrations"
	"github.com/pressly/goose/v3"
	_ "modernc.org/sqlite"
)

func TestContextLinkedConversationsLifecycleAndBranch(t *testing.T) {
	ctx := t.Context()
	db, err := database.Open(ctx, filepath.Join(t.TempDir(), "context-links.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()

	service, err := New(ctx, db, nil, nil)
	if err != nil {
		t.Fatal(err)
	}
	defer service.Close()

	feedID, err := db.EnsureFeed(ctx, "https://example.com/arch.xml", "Arch Feed")
	if err != nil {
		t.Fatal(err)
	}
	artID, err := db.UpsertArticle(ctx, database.ArticleInput{
		FeedID: feedID,
		GUID:   "art-100",
		Title:  "深入理解分布式架构",
		URL:    "https://example.com/arch/100",
	})
	if err != nil {
		t.Fatal(err)
	}

	// 1. 创建文章关联会话，验证既在主 AI 侧栏可见，也在文章上下文列表可见
	first, err := service.CreateWithContext(ctx, "关于架构设计的讨论", ContextLink{
		Kind:  "article",
		ID:    artID,
		Title: "深入理解分布式架构",
	})
	if err != nil {
		t.Fatal(err)
	}
	globalList, err := service.List(ctx, Scope{Kind: "global"})
	if err != nil || len(globalList) != 1 || globalList[0].ID != first.ID {
		t.Fatalf("expected linked conversation in global list, got %+v %v", globalList, err)
	}
	articleList, err := service.ListContextConversations(ctx, "article", artID)
	if err != nil || len(articleList) != 1 || articleList[0].ID != first.ID {
		t.Fatalf("expected linked conversation in article list, got %+v %v", articleList, err)
	}

	// 2. 写入带划词引用 QuoteText 的消息，测试分支后映射与 QuoteText 一并继承
	q := db.ChatQueries()
	_, err = db.AppendChatTurn(ctx,
		sqlc.AppendChatMessageParams{
			ID: "u-1", ConversationID: first.ID, Role: "user", Status: "complete",
			Content: "解释这一段", QuoteText: "SELECT * FROM tmanager_tprt_mapping WHERE ID = '0_5625';",
		},
		sqlc.AppendChatMessageParams{
			ID: "a-1", ConversationID: first.ID, Role: "assistant", Status: "running",
		},
		1000,
	)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := q.FinishChatMessage(ctx, sqlc.FinishChatMessageParams{Status: "complete", Content: "这是一条 SQL 查询。", ID: "a-1"}); err != nil {
		t.Fatal(err)
	}

	msgs, err := service.Messages(ctx, first.ID)
	if err != nil || len(msgs) != 2 || msgs[0].QuoteText != "SELECT * FROM tmanager_tprt_mapping WHERE ID = '0_5625';" {
		t.Fatalf("expected quote text persisted on user message, got %+v %v", msgs, err)
	}

	branch, err := service.Branch(ctx, first.ID, "a-1")
	if err != nil {
		t.Fatal(err)
	}
	branchMsgs, err := service.Messages(ctx, branch.ID)
	if err != nil || len(branchMsgs) != 2 || branchMsgs[0].QuoteText != msgs[0].QuoteText {
		t.Fatalf("expected quote text copied to branch, got %+v %v", branchMsgs, err)
	}
	articleList, err = service.ListContextConversations(ctx, "article", artID)
	if err != nil || len(articleList) != 2 || articleList[0].ID != branch.ID {
		t.Fatalf("expected branch to inherit article mapping and sort first, got %+v %v", articleList, err)
	}

	// 3. 验证关联资料包含文章标题与 ID
	links, err := q.ListConversationContextLinks(ctx, branch.ID)
	if err != nil || len(links) != 1 {
		t.Fatalf("expected 1 context link on branch, got %+v %v", links, err)
	}
	data := service.contextLinksData(ctx, links)
	if !strings.Contains(data, `"title":"深入理解分布式架构"`) || !strings.Contains(data, `"id":"`+artID+`"`) {
		t.Fatalf("unexpected article context data: %q", data)
	}

	// 4. 归档分支后，不再出现在文章上下文列表，自动回退到 first
	if err := service.SetArchived(ctx, branch.ID, true); err != nil {
		t.Fatal(err)
	}
	articleList, err = service.ListContextConversations(ctx, "article", artID)
	if err != nil || len(articleList) != 1 || articleList[0].ID != first.ID {
		t.Fatalf("archived conversation should be filtered out, got %+v %v", articleList, err)
	}

	// 5. 删除原会话后，文章上下文列表为空（级联删除映射）
	if err := service.Delete(ctx, first.ID, false); err != nil {
		t.Fatal(err)
	}
	articleList, err = service.ListContextConversations(ctx, "article", artID)
	if err != nil || len(articleList) != 0 {
		t.Fatalf("deleted conversation should be removed from context list, got %+v %v", articleList, err)
	}

	// 6. 分类上下文映射与关联资料
	catConv, err := service.CreateWithContext(ctx, "分类速览", ContextLink{
		Kind:  "category",
		ID:    "cat-tech",
		Title: "技术专栏",
	})
	if err != nil {
		t.Fatal(err)
	}
	catLinks, err := q.ListConversationContextLinks(ctx, catConv.ID)
	if err != nil || len(catLinks) != 1 {
		t.Fatalf("expected 1 category link, got %+v %v", catLinks, err)
	}
	categoryData := service.contextLinksData(ctx, catLinks)
	if !strings.Contains(categoryData, `"title":"技术专栏"`) || !strings.Contains(categoryData, `"id":"cat-tech"`) {
		t.Fatalf("unexpected category context data: %q", categoryData)
	}
}

func TestMigration00040UpgradesLegacyScopedConversations(t *testing.T) {
	ctx := t.Context()
	path := filepath.Join(t.TempDir(), "legacy-v39.db")

	raw, err := sql.Open("sqlite", path)
	if err != nil {
		t.Fatal(err)
	}
	provider, err := goose.NewProvider(goose.DialectSQLite3, raw, migrations.Files)
	if err != nil {
		raw.Close()
		t.Fatal(err)
	}
	if _, err := provider.UpTo(ctx, 39); err != nil {
		raw.Close()
		t.Fatal(err)
	}
	_, err = raw.ExecContext(ctx, `
		INSERT INTO goose_db_version (version_id, is_applied) VALUES (21, 1), (22, 1);
		INSERT INTO conversations (id, scope_type, scope_id, title, created_at, updated_at)
		VALUES
			('legacy-art', 'article', 'art-99', '旧文章会话', 1732500000000, 1732500005000),
			('legacy-cat', 'category', 'cat-88', '旧分类会话', 1732500001000, 1732500006000);
	`)
	if err != nil {
		raw.Close()
		t.Fatal(err)
	}
	if err := raw.Close(); err != nil {
		t.Fatal(err)
	}

	// 触发正式 Open（含升级前快照与 00040 迁移）
	db, err := database.Open(ctx, path)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()

	service, err := New(ctx, db, nil, nil)
	if err != nil {
		t.Fatal(err)
	}
	defer service.Close()

	globalList, err := service.List(ctx, Scope{Kind: "global"})
	if err != nil || len(globalList) != 2 {
		t.Fatalf("expected 2 migrated conversations in global list, got %+v %v", globalList, err)
	}
	artList, err := service.ListContextConversations(ctx, "article", "art-99")
	if err != nil || len(artList) != 1 || artList[0].ID != "legacy-art" {
		t.Fatalf("expected legacy-art mapped to art-99, got %+v %v", artList, err)
	}
	catList, err := service.ListContextConversations(ctx, "category", "cat-88")
	if err != nil || len(catList) != 1 || catList[0].ID != "legacy-cat" {
		t.Fatalf("expected legacy-cat mapped to cat-88, got %+v %v", catList, err)
	}
}
