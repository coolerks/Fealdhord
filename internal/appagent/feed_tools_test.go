package appagent

import (
	"context"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"testing"

	"github.com/coolerks/Fealdhord/internal/agentrun"
	"github.com/coolerks/Fealdhord/internal/ai"
	"github.com/coolerks/Fealdhord/internal/database"
	"github.com/coolerks/Fealdhord/internal/feed"
	"github.com/coolerks/Fealdhord/internal/netpolicy"
)

func TestChatDiscoversAndAddsLocalSubscription(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/" {
			http.Redirect(w, r, "/rss", http.StatusFound)
			return
		}
		_, _ = io.WriteString(w, `<rss version="2.0"><channel><title>局域网订阅</title><link>/</link>
			<description>RSS</description><item><guid>post</guid><title>文章</title><link>/post</link></item></channel></rss>`)
	}))
	defer server.Close()
	ctx := agentrun.WithApprovalMode(t.Context(), agentrun.ApprovalBypass)
	store, err := database.Open(ctx, filepath.Join(t.TempDir(), "feed.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer store.Close()
	client := netpolicy.New()
	defer client.CloseIdleConnections()
	registry := Builtins(Services{Feed: feed.NewService(store, client, nil, nil, func(_ context.Context) bool { return false })})

	call := func(name, address string, output any) {
		t.Helper()
		args, err := json.Marshal(map[string]string{"url": address})
		if err != nil {
			t.Fatal(err)
		}
		for _, tool := range registry.ChatTools("chat") {
			if tool.Definition.Name == name {
				result, err := tool.Read(ctx, ai.ToolCall{ArgumentsJSON: string(args)})
				if err != nil {
					t.Fatal(err)
				}
				if err := json.Unmarshal([]byte(result), output); err != nil {
					t.Fatalf("工具返回无效：%s: %v", result, err)
				}
				return
			}
		}
		t.Fatalf("聊天工具 %s 缺失", name)
	}

	var discovered feed.DiscoverResult
	call("feed_discover", server.URL, &discovered)
	if !discovered.OK || discovered.Data == nil || len(discovered.Data.Candidates) != 1 || discovered.Data.Candidates[0].URL != server.URL+"/rss" {
		t.Fatalf("聊天发现局域网订阅失败：%+v", discovered)
	}
	var added feed.Result
	call("feed_add", discovered.Data.Candidates[0].URL, &added)
	if !added.OK || added.Data == nil || added.Data.Title != "局域网订阅" || len(registry.Pending()) != 0 {
		t.Fatalf("聊天添加局域网订阅失败：%+v", added)
	}
	rows, err := store.ListArticles(ctx, 1)
	if err != nil || len(rows) != 1 || rows[0].Url != server.URL+"/post" {
		t.Fatalf("首批文章或内网链接未保存：%+v, %v", rows, err)
	}
}
