package appagent

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/modelcontextprotocol/go-sdk/mcp"
)

func TestMCPConcurrentCommit(t *testing.T) {
	for _, action := range []string{"edit", "pause", "forget", "same-name", "cancel"} {
		t.Run(action, func(t *testing.T) {
			p := NewPlatform(NewRegistry(), t.TempDir())
			creds := mockMCPClientCredentials{}
			p.credentials = creds
			m := mcp.NewServer(&mcp.Implementation{Name: "mock", Version: "1"}, nil)
			mcp.AddTool(m, &mcp.Tool{Name: "one"}, func(context.Context, *mcp.CallToolRequest, struct{}) (*mcp.CallToolResult, any, error) {
				return &mcp.CallToolResult{}, nil, nil
			})
			h := mcp.NewStreamableHTTPHandler(func(*http.Request) *mcp.Server { return m }, nil)
			ready, release := make(chan struct{}), make(chan struct{})
			unblock := sync.OnceFunc(func() { close(release) })
			srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				if r.URL.Path == "/slow" && r.Method == http.MethodPost {
					select {
					case ready <- struct{}{}:
					case <-release:
					}
					<-release
				}
				h.ServeHTTP(w, r)
			}))
			defer srv.Close()
			defer p.Shutdown()
			defer unblock()
			ctx, cancel := context.WithTimeout(t.Context(), 10*time.Second)
			defer cancel()
			cfg := ClientConfig{Name: "Demo", Endpoint: srv.URL + "/slow", ID: "mcp-old", AttemptID: "slow", Bearer: "candidate"}
			if action == "same-name" {
				cfg.ID = ""
				cfg.NewConnection = true
			} else {
				old := ClientConfig{Name: "Demo", ID: cfg.ID, Endpoint: srv.URL + "/old"}
				if err := p.persistClientSecrets(old, map[string]ClientConfig{}, clientSecrets{}); err != nil {
					t.Fatal(err)
				}
			}
			done := make(chan error, 1)
			go func() { _, err := p.ConnectMCP(ctx, cfg); done <- err }()
			select {
			case <-ready:
			case <-ctx.Done():
				t.Fatal(ctx.Err())
			}
			want := "MCPClientConflict"
			switch action {
			case "edit", "same-name":
				fast := cfg
				fast.Endpoint = srv.URL + "/fast"
				fast.AttemptID = "fast"
				fast.Bearer = "winner"
				if _, err := p.ConnectMCP(ctx, fast); err != nil {
					t.Fatal(err)
				}
				if action == "same-name" {
					want = "MCPClientNameExists"
				}
			case "pause":
				if err := p.DisconnectMCP(cfg.ID); err != nil {
					t.Fatal(err)
				}
			case "forget":
				if err := p.ForgetMCP(cfg.ID); err != nil {
					t.Fatal(err)
				}
				want = "MCPClientNotFound"
			case "cancel":
				if _, err := p.ConnectMCP(ctx, cfg); err == nil || err.Error() != "MCPClientConflict" {
					t.Fatal("duplicate attempt accepted")
				}
				if !p.CancelMCPConnect(cfg.AttemptID) {
					t.Fatal("attempt lost")
				}
				want = "Cancelled"
			}
			unblock()
			if err := <-done; err == nil || err.Error() != want {
				t.Fatalf("slow commit: %v, want %s", err, want)
			}
			saved, err := p.savedClients()
			if err != nil {
				t.Fatal(err)
			}
			if action == "forget" {
				if len(saved) != 0 || len(creds) != 0 {
					t.Fatal("deleted client resurrected")
				}
				return
			}
			if len(saved) != 1 {
				t.Fatalf("clients: %d", len(saved))
			}
			for _, c := range saved {
				if c.Paused != (action == "pause") {
					t.Fatal("pause overwritten")
				}
				if action == "edit" || action == "same-name" {
					s, err := p.loadClientSecrets(c)
					if err != nil || !strings.HasSuffix(c.Endpoint, "/fast") || s.Headers["Authorization"] != "Bearer winner" {
						t.Fatal("winning edit or credential overwritten")
					}
				} else if len(creds) != 0 || c.Endpoint != srv.URL+"/old" {
					t.Fatal("candidate persisted")
				}
			}
		})
	}
}

func TestMCPCommitCancellationBoundary(t *testing.T) {
	for _, cancelFirst := range []bool{true, false} {
		p := NewPlatform(NewRegistry(), t.TempDir())
		ctx, cancel := context.WithCancel(t.Context())
		p.attemptCancels["test"] = cancel
		if cancelFirst {
			if !p.CancelMCPConnect("test") || p.beginClientCommit(ctx, "test") {
				t.Fatal("accepted cancellation must prevent commit")
			}
		} else if !p.beginClientCommit(ctx, "test") || p.CancelMCPConnect("test") {
			t.Fatal("commit must make cancellation unavailable")
		}
		cancel()
		p.Shutdown()
	}
}

func TestMCPOAuthRejectedCallback(t *testing.T) {
	p := NewPlatform(NewRegistry(), t.TempDir())
	ch, cleanup := p.oauthCoordinator().registerState("attempt", oauthIssuer{})
	defer cleanup()
	for _, tc := range []struct {
		query  string
		status int
	}{{"&iss=https://unexpected.invalid", 400}, {"", 200}, {"", 400}} {
		w := httptest.NewRecorder()
		p.HandleMCPOAuthCallback(w, httptest.NewRequest("GET", "/oauth/callback?state=attempt&error=external-marker&error_description=external-description"+tc.query, nil))
		if w.Code != tc.status || strings.Contains(w.Body.String(), "external-") {
			t.Fatalf("unexpected callback %d", w.Code)
		}
	}
	select {
	case result := <-ch:
		if result.Err != "MCPOAuthFailed" || result.Iss != "" {
			t.Fatal("untrusted callback consumed")
		}
	default:
		t.Fatal("missing rejection")
	}
}
