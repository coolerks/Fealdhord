package appagent

import (
	"context"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/modelcontextprotocol/go-sdk/mcp"
)

func TestMCPOAuth21ConnectReconnectAndCancel(t *testing.T) {
	var (
		mu              sync.Mutex
		registeredID    = "dcr-client-1"
		registeredURI   string
		issuedCode      = "auth-code-xyz"
		expectedChlg    string
		validAccessTok  = "oauth-access-token-1"
		validRefreshTok = "oauth-refresh-token-1"
		authCalls       atomic.Int32
	)

	mcpSrv := mcp.NewServer(&mcp.Implementation{Name: "MockOAuthMCP", Version: "1.0.0"}, nil)
	mcp.AddTool(mcpSrv, &mcp.Tool{Name: "echo_note", Description: "Echo a note"}, func(_ context.Context, _ *mcp.CallToolRequest, args struct{ Text string }) (*mcp.CallToolResult, any, error) {
		return &mcp.CallToolResult{Content: []mcp.Content{&mcp.TextContent{Text: args.Text}}}, nil, nil
	})
	mcpHandler := mcp.NewStreamableHTTPHandler(func(*http.Request) *mcp.Server { return mcpSrv }, nil)

	var srv *httptest.Server
	mux := http.NewServeMux()
	mux.HandleFunc("/.well-known/oauth-protected-resource", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{
			"resource":              srv.URL + "/mcp",
			"authorization_servers": []string{srv.URL},
		})
	})
	mux.HandleFunc("/.well-known/oauth-protected-resource/mcp", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{
			"resource":              srv.URL + "/mcp",
			"authorization_servers": []string{srv.URL},
		})
	})
	mux.HandleFunc("/.well-known/oauth-authorization-server", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{
			"issuer":                                srv.URL,
			"authorization_endpoint":                srv.URL + "/authorize",
			"token_endpoint":                        srv.URL + "/token",
			"registration_endpoint":                 srv.URL + "/register",
			"response_types_supported":              []string{"code"},
			"grant_types_supported":                 []string{"authorization_code", "refresh_token"},
			"code_challenge_methods_supported":             []string{"S256"},
			"scopes_supported":                             []string{"read", "offline_access"},
			"token_endpoint_auth_methods_supported":        []string{"none"},
			"authorization_response_iss_parameter_supported": true,
		})
	})
	mux.HandleFunc("/register", func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			RedirectURIs []string `json:"redirect_uris"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil || len(req.RedirectURIs) == 0 {
			w.WriteHeader(http.StatusBadRequest)
			return
		}
		mu.Lock()
		registeredURI = req.RedirectURIs[0]
		mu.Unlock()
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusCreated)
		_ = json.NewEncoder(w).Encode(map[string]any{
			"client_id":                  registeredID,
			"redirect_uris":              req.RedirectURIs,
			"grant_types":                []string{"authorization_code", "refresh_token"},
			"response_types":             []string{"code"},
			"token_endpoint_auth_method": "none",
		})
	})
	mux.HandleFunc("/token", func(w http.ResponseWriter, r *http.Request) {
		if err := r.ParseForm(); err != nil {
			w.WriteHeader(http.StatusBadRequest)
			return
		}
		if r.Form.Get("grant_type") != "authorization_code" {
			w.WriteHeader(http.StatusBadRequest)
			return
		}
		if r.Form.Get("code") != issuedCode {
			w.WriteHeader(http.StatusBadRequest)
			return
		}
		verifier := r.Form.Get("code_verifier")
		sum := sha256.Sum256([]byte(verifier))
		computed := base64.RawURLEncoding.EncodeToString(sum[:])
		mu.Lock()
		wantChlg := expectedChlg
		mu.Unlock()
		if wantChlg != "" && computed != wantChlg {
			w.WriteHeader(http.StatusBadRequest)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{
			"access_token":  validAccessTok,
			"token_type":    "Bearer",
			"refresh_token": validRefreshTok,
			"expires_in":    3600,
		})
	})
	mux.HandleFunc("/mcp", func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("Authorization") != "Bearer "+validAccessTok {
			w.Header().Set("WWW-Authenticate", `Bearer resource_metadata="`+srv.URL+`/.well-known/oauth-protected-resource"`)
			w.WriteHeader(http.StatusUnauthorized)
			return
		}
		mcpHandler.ServeHTTP(w, r)
	})

	srv = httptest.NewServer(mux)
	defer srv.Close()
	defer srv.CloseClientConnections()

	platform := NewPlatform(NewRegistry(), t.TempDir())
	platform.credentials = mockMCPClientCredentials{}

	// 1. 首次通过桌面回环回调完成 OAuth 2.1 授权与连接
	attemptID := "oauth-attempt-1"
	type connectRes struct {
		status ClientStatus
		err    error
	}
	done := make(chan connectRes, 1)
	go func() {
		st, err := platform.ConnectMCP(context.Background(), ClientConfig{
			Name:          "Notion Mock",
			Endpoint:      srv.URL + "/mcp",
			AuthMode:      "oauth",
			AttemptID:     attemptID,
			NewConnection: true,
		})
		done <- connectRes{status: st, err: err}
	}()

	var authURL string
	deadline := time.Now().Add(5 * time.Second)
	for time.Now().Before(deadline) {
		st := platform.MCPOAuthStatus(attemptID)
		if st.Status == "waiting" && st.AuthURL != "" {
			authURL = st.AuthURL
			break
		}
		time.Sleep(20 * time.Millisecond)
	}
	if authURL == "" {
		t.Fatalf("expected OAuth AuthURL to be populated")
	}
	authCalls.Add(1)

	parsedAuth, err := url.Parse(authURL)
	if err != nil {
		t.Fatalf("parse authURL: %v", err)
	}
	q := parsedAuth.Query()
	state := q.Get("state")
	redirectURI := q.Get("redirect_uri")
	mu.Lock()
	expectedChlg = q.Get("code_challenge")
	gotRegURI := registeredURI
	mu.Unlock()
	if state == "" || redirectURI == "" || redirectURI != gotRegURI {
		t.Fatalf("unexpected oauth query: state=%q redirect=%q reg=%q", state, redirectURI, gotRegURI)
	}

	// 模拟浏览器完成授权后重定向回 127.0.0.1 临时回调端口
	cbURL := redirectURI + "?code=" + url.QueryEscape(issuedCode) + "&state=" + url.QueryEscape(state) + "&iss=" + url.QueryEscape(srv.URL)
	resp, err := http.Get(cbURL)
	if err != nil {
		t.Fatalf("callback request failed: %v", err)
	}
	_ = resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("expected callback HTTP 200, got %d", resp.StatusCode)
	}

	res := <-done
	if res.err != nil {
		t.Fatalf("ConnectMCP oauth failed: %v", res.err)
	}
	if !res.status.Connected || !res.status.Config.OAuthAuthorized || len(res.status.Tools) != 1 || res.status.Tools[0] != "echo_note" {
		t.Fatalf("unexpected oauth client status: %+v", res.status)
	}

	// 2. 重连已有 OAuth 连接时应直接复用钥匙串 Token，无需再次拉起浏览器
	reconnected, err := platform.ConnectMCP(context.Background(), ClientConfig{
		ID:       res.status.ID,
		Name:     "Notion Mock",
		Endpoint: srv.URL + "/mcp",
		AuthMode: "oauth",
	})
	if err != nil || !reconnected.Connected || !reconnected.Config.OAuthAuthorized {
		t.Fatalf("expected seamless reconnect with stored OAuth token, got status=%+v err=%v", reconnected, err)
	}

	// 3. 等待浏览器授权期间调用 CancelMCPConnect 应立即终止
	cancelAttempt := "oauth-attempt-cancel"
	cancelDone := make(chan error, 1)
	go func() {
		_, err := platform.ConnectMCP(context.Background(), ClientConfig{
			Name:          "Notion Cancel",
			Endpoint:      srv.URL + "/mcp",
			AuthMode:      "oauth",
			AttemptID:     cancelAttempt,
			NewConnection: true,
		})
		cancelDone <- err
	}()
	deadline = time.Now().Add(5 * time.Second)
	for time.Now().Before(deadline) {
		if platform.MCPOAuthStatus(cancelAttempt).Status == "waiting" {
			break
		}
		time.Sleep(20 * time.Millisecond)
	}
	if !platform.CancelMCPConnect(cancelAttempt) {
		t.Fatal("expected CancelMCPConnect to cancel waiting OAuth flow")
	}
	if err := <-cancelDone; err == nil || !strings.Contains(err.Error(), "Cancelled") {
		t.Fatalf("expected Cancelled error, got %v", err)
	}
}
