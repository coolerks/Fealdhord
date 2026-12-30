package appagent

import (
	"context"
	"net/http"
	"net/http/httptest"
	"os"
	"testing"
	"time"

	"github.com/modelcontextprotocol/go-sdk/mcp"
)

func protocolFixture(version string) *mcp.Server {
	opts := &mcp.ServerOptions{}
	if version != "" {
		opts.SupportedProtocolVersions = []string{version}
	}
	srv := mcp.NewServer(&mcp.Implementation{Name: "fixture", Version: "1"}, opts)
	mcp.AddTool(srv, &mcp.Tool{Name: "echo"}, func(context.Context, *mcp.CallToolRequest, struct{}) (*mcp.CallToolResult, any, error) {
		return &mcp.CallToolResult{Content: []mcp.Content{&mcp.TextContent{Text: "ok"}}}, nil, nil
	})
	return srv
}

func TestProtocolStdioChild(t *testing.T) {
	version := os.Getenv("FEALDHORD_TEST_MCP_VERSION")
	if version == "" {
		return
	}
	if err := protocolFixture(version).Run(context.Background(), &mcp.StdioTransport{}); err != nil {
		os.Exit(1)
	}
	os.Exit(0)
}

func TestMCPClientProtocol(t *testing.T) {
	exe, err := os.Executable()
	if err != nil {
		t.Fatal(err)
	}
	check := func(t *testing.T, c ClientConfig, want string) {
		t.Helper()
		ctx, cancel := context.WithTimeout(t.Context(), 10*time.Second)
		defer cancel()
		p := NewPlatform(NewRegistry(), t.TempDir())
		p.credentials = mockMCPClientCredentials{}
		defer p.Shutdown()
		c.Name = "fixture"
		st, err := p.ConnectMCP(ctx, c)
		if err != nil {
			t.Fatal(err)
		}
		p.mu.Lock()
		session := p.clients[st.ID].session
		p.mu.Unlock()
		if got := session.InitializeResult().ProtocolVersion; got != want {
			t.Fatalf("negotiated %s, want %s", got, want)
		}
		if len(p.ChatTools("chat")) != 1 {
			t.Fatal("missing chat tool")
		}
		result, err := session.CallTool(ctx, &mcp.CallToolParams{Name: "echo", Arguments: struct{}{}})
		if err != nil || result.IsError || len(result.Content) != 1 || result.Content[0].(*mcp.TextContent).Text != "ok" {
			t.Fatalf("call: %v %v", result, err)
		}
	}
	for _, v := range compatibilityVersions {
		t.Run("stdio/"+v, func(t *testing.T) {
			check(t, ClientConfig{Command: exe, Args: []string{"-test.run=^TestProtocolStdioChild$"}, Environment: []ClientValue{{Name: "FEALDHORD_TEST_MCP_VERSION", Value: v}}, WorkingDirectory: t.TempDir()}, v)
		})
		t.Run("http/"+v, func(t *testing.T) {
			srv := protocolFixture(v)
			h := httptest.NewServer(mcp.NewStreamableHTTPHandler(func(*http.Request) *mcp.Server { return srv }, &mcp.StreamableHTTPOptions{Stateless: true, JSONResponse: true}))
			defer h.Close()
			check(t, ClientConfig{Endpoint: h.URL + "/mcp"}, v)
		})
	}
	t.Run("stateful-SSE", func(t *testing.T) {
		srv := protocolFixture("")
		h := httptest.NewServer(mcp.NewStreamableHTTPHandler(func(*http.Request) *mcp.Server { return srv }, nil))
		defer h.Close()
		check(t, ClientConfig{Endpoint: h.URL + "/mcp"}, "2025-11-25")
	})
}
