package appagent

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"errors"
	"io"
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
	for _, tc := range []struct {
		method string
		root   bool
	}{{"initialize", false}, {"tools/list", true}, {"tools/call", false}} {
		t.Run(tc.method, func(t *testing.T) { testMCPOAuthFlow(t, tc.method, tc.root, false) })
	}
}

func TestMCPOAuthOIDCInsufficientScope(t *testing.T) {
	testMCPOAuthFlow(t, "tools/call", false, true)
}

func testMCPOAuthFlow(t *testing.T, method string, root, oidcStepUp bool) {
	var (
		mu               sync.Mutex
		registeredID     = "dcr-client-1"
		registeredURI    string
		issuedCode       = "auth-code-xyz"
		expectedChlg     string
		validAccessTok   = "oauth-access-token-1"
		validRefreshTok  = "oauth-refresh-token-1"
		calls, refreshes atomic.Int32
	)

	mcpSrv := mcp.NewServer(&mcp.Implementation{Name: "MockOAuthMCP", Version: "1.0.0"}, nil)
	mcp.AddTool(mcpSrv, &mcp.Tool{Name: "echo_note", Description: "Echo a note"}, func(_ context.Context, _ *mcp.CallToolRequest, args struct{ Text string }) (*mcp.CallToolResult, any, error) {
		return &mcp.CallToolResult{Content: []mcp.Content{&mcp.TextContent{Text: args.Text}}}, nil, nil
	})
	mcpHandler := mcp.NewStreamableHTTPHandler(func(*http.Request) *mcp.Server { return mcpSrv }, nil)

	var srv *httptest.Server
	resource := func() string {
		if root {
			return srv.URL
		}
		return srv.URL + "/mcp"
	}
	mux := http.NewServeMux()
	mux.HandleFunc("/.well-known/oauth-protected-resource", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{
			"resource":              resource(),
			"authorization_servers": []string{srv.URL},
		})
	})
	mux.HandleFunc("/.well-known/oauth-protected-resource/mcp", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{
			"resource":              resource(),
			"authorization_servers": []string{srv.URL},
		})
	})
	metadataPath := "/.well-known/oauth-authorization-server"
	if oidcStepUp {
		metadataPath = "/.well-known/openid-configuration"
	}
	mux.HandleFunc(metadataPath, func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{
			"issuer":                                         srv.URL,
			"authorization_endpoint":                         srv.URL + "/authorize",
			"token_endpoint":                                 srv.URL + "/token",
			"registration_endpoint":                          srv.URL + "/register",
			"response_types_supported":                       []string{"code"},
			"grant_types_supported":                          []string{"authorization_code", "refresh_token"},
			"code_challenge_methods_supported":               []string{"S256"},
			"scopes_supported":                               []string{"read", "offline_access"},
			"token_endpoint_auth_methods_supported":          []string{"none"},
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
		if r.Form.Get("resource") != resource() {
			t.Errorf("wrong resource for %s", r.Form.Get("grant_type"))
			w.WriteHeader(400)
			return
		}
		if r.Form.Get("grant_type") == "refresh_token" && r.Form.Get("refresh_token") == validRefreshTok {
			refreshes.Add(1)
			w.Header().Set("Content-Type", "application/json")
			json.NewEncoder(w).Encode(map[string]any{"access_token": validAccessTok, "refresh_token": "rotated", "expires_in": 3600})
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
		body, _ := io.ReadAll(r.Body)
		r.Body.Close()
		r.Body = io.NopCloser(bytes.NewReader(body))
		if bytes.Contains(body, []byte("tools/call")) {
			calls.Add(1)
		}
		if bytes.Contains(body, []byte(method)) && r.Header.Get("Authorization") != "Bearer "+validAccessTok {
			if oidcStepUp {
				w.Header().Set("WWW-Authenticate", `Bearer error="insufficient_scope", scope="read", resource_metadata="`+srv.URL+`/.well-known/oauth-protected-resource"`)
				w.WriteHeader(http.StatusForbidden)
				return
			}
			w.Header().Set("WWW-Authenticate", `Bearer resource_metadata="`+srv.URL+`/.well-known/oauth-protected-resource"`)
			w.WriteHeader(http.StatusUnauthorized)
			return
		}
		mcpHandler.ServeHTTP(w, r)
	})

	srv = httptest.NewServer(mux)
	defer srv.Close()
	defer srv.CloseClientConnections()

	dir := t.TempDir()
	creds := mockMCPClientCredentials{}
	platform := NewPlatform(NewRegistry(), dir)
	platform.credentials = creds
	defer platform.Shutdown()

	// 1. 首次通过桌面回环回调完成 OAuth 2.1 授权与连接
	attemptID := "oauth-attempt-1"
	type connectRes struct {
		status ClientStatus
		err    error
	}
	done := make(chan connectRes, 1)
	cfg := ClientConfig{Name: "Notion Mock", Endpoint: srv.URL + "/mcp", AuthMode: "oauth", AttemptID: attemptID, NewConnection: true}
	invoke := func(id string) error {
		platform.mu.Lock()
		conn := platform.clients[id]
		platform.mu.Unlock()
		ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
		defer cancel()
		_, err := conn.chatTools()[0].invoke(ctx, json.RawMessage(`{"Text":"mock"}`))
		return err
	}
	if method == "tools/call" {
		st, err := platform.ConnectMCP(t.Context(), cfg)
		if err != nil {
			t.Fatal(err)
		}
		if err := invoke(st.ID); !errors.Is(err, errMCPOAuthRequired) {
			t.Fatalf("expected interactive challenge, got %v", err)
		}
		if platform.MCPOAuthStatus(attemptID).Status != "" {
			t.Fatal("reused expired login attempt")
		}
		cfg.ID = st.ID
		cfg.NewConnection = false
		cfg.OAuthForceLogin = true
		attemptID = "oauth-retry"
		cfg.AttemptID = attemptID
	}
	go func() { st, err := platform.ConnectMCP(t.Context(), cfg); done <- connectRes{st, err} }()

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

	if q.Get("resource") != resource() {
		t.Fatal("wrong authorization resource")
	}
	// 缺失或错误的 issuer 不得消费有效 state，也不得显示第三方错误。
	for _, issuerParam := range []string{"", "&iss=", "&iss=" + url.QueryEscape(srv.URL+"/other")} {
		bad, err := http.Get(redirectURI + "?state=" + url.QueryEscape(state) + "&error=access_denied&error_description=untrusted-marker" + issuerParam)
		if err != nil {
			t.Fatal(err)
		}
		body, _ := io.ReadAll(bad.Body)
		bad.Body.Close()
		if bad.StatusCode != 400 || bytes.Contains(body, []byte("untrusted-marker")) {
			t.Fatal("invalid issuer accepted or untrusted description rendered")
		}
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

	if method == "tools/call" {
		if calls.Load() != 1 {
			t.Fatal("tool replayed during login")
		}
		if err := invoke(res.status.ID); err != nil || calls.Load() != 2 {
			t.Fatalf("authorized call failed: %v", err)
		}
	}
	// 重启后用实际持久化的资源刷新，拒绝与首次授权不一致的目标。
	platform.Shutdown()
	reopened := NewPlatform(NewRegistry(), dir)
	reopened.credentials = creds
	defer reopened.Shutdown()
	saved, err := reopened.savedClients()
	if err != nil {
		t.Fatal(err)
	}
	old := saved[res.status.ID]
	secrets, err := reopened.loadClientSecrets(old)
	if err != nil {
		t.Fatal(err)
	}
	if secrets.OAuth.Resource != resource() {
		t.Fatal("wrong persisted resource")
	}
	secrets.OAuth.Expiry = time.Now().Add(-time.Minute)
	if err := reopened.persistClientSecrets(old, saved, secrets); err != nil {
		t.Fatal(err)
	}
	// 2. 重连已有 OAuth 连接时应直接复用钥匙串 Token，无需再次拉起浏览器
	reconnected, err := reopened.ConnectMCP(context.Background(), ClientConfig{
		ID:       res.status.ID,
		Name:     "Notion Mock",
		Endpoint: srv.URL + "/mcp",
		AuthMode: "oauth",
	})
	if err != nil || !reconnected.Connected || !reconnected.Config.OAuthAuthorized {
		t.Fatalf("expected seamless reconnect with stored OAuth token, got status=%+v err=%v", reconnected, err)
	}

	if refreshes.Load() != 1 {
		t.Fatal("refresh missing")
	}
	// 迟到的刷新任务不能覆盖新引用或删除后的记录。
	reopened.persistUpdatedOAuthSecret(&oauthRefreshGuard{}, old.ID, old.Endpoint, old.SecretRef, &mcpOAuthSecret{AccessToken: "stale"})
	saved, err = reopened.savedClients()
	if err != nil {
		t.Fatal(err)
	}
	rotated, err := reopened.loadClientSecrets(saved[res.status.ID])
	if err != nil || rotated.OAuth == nil || rotated.OAuth.RefreshToken != "rotated" {
		t.Fatal("refresh rotation lost")
	}
	if method != "initialize" {
		latest := saved[res.status.ID]
		if err := reopened.ForgetMCP(latest.ID); err != nil {
			t.Fatal(err)
		}
		reopened.persistUpdatedOAuthSecret(&oauthRefreshGuard{}, latest.ID, latest.Endpoint, latest.SecretRef, &mcpOAuthSecret{AccessToken: "stale"})
		remaining, err := reopened.savedClients()
		if err != nil || len(remaining) != 0 || len(creds) != 0 {
			t.Fatal("late refresh restored forgotten credentials")
		}
		return
	}
	// 3. 等待浏览器授权期间调用 CancelMCPConnect 应立即终止
	cancelAttempt := "oauth-attempt-cancel"
	cancelDone := make(chan error, 1)
	go func() {
		_, err := reopened.ConnectMCP(context.Background(), ClientConfig{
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
		if reopened.MCPOAuthStatus(cancelAttempt).Status == "waiting" {
			break
		}
		time.Sleep(20 * time.Millisecond)
	}
	if !reopened.CancelMCPConnect(cancelAttempt) {
		t.Fatal("expected CancelMCPConnect to cancel waiting OAuth flow")
	}
	if err := <-cancelDone; err == nil || !strings.Contains(err.Error(), "Cancelled") {
		t.Fatalf("expected Cancelled error, got %v", err)
	}
}

func TestMCPOAuthFailedEditPreservesOriginalTokenAndRefreshIncludesResource(t *testing.T) {
	// 1. 验证从 OAuth HTTP 切换回 stdio 不会触发校验失败，且自动清空 AuthMode
	switched := ClientConfig{
		Name:     "Switched",
		Command:  "npx",
		AuthMode: "oauth",
	}
	if err := switched.validate(); err != nil {
		t.Fatalf("expected stdio switch validation to succeed, got %v", err)
	}
	if switched.AuthMode != "" {
		t.Fatalf("expected AuthMode to be cleared on stdio, got %q", switched.AuthMode)
	}

	// 2. 验证刷新 Token 请求携带 RFC 8707 resource 参数
	var gotResource string
	var gotGrantType string
	refreshSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_ = r.ParseForm()
		gotGrantType = r.Form.Get("grant_type")
		gotResource = r.Form.Get("resource")
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{
			"access_token":  "refreshed-access-token",
			"token_type":    "Bearer",
			"refresh_token": "refreshed-refresh-token",
			"expires_in":    3600,
		})
	}))
	defer refreshSrv.Close()

	rt := &oauthResourceRefreshTransport{
		base:     http.DefaultTransport,
		tokenURL: refreshSrv.URL + "/token",
		resource: "https://mcp.example.com/mcp",
	}
	form := url.Values{}
	form.Set("grant_type", "refresh_token")
	form.Set("refresh_token", "old-refresh")
	req, err := http.NewRequest(http.MethodPost, refreshSrv.URL+"/token", strings.NewReader(form.Encode()))
	if err != nil {
		t.Fatalf("new request: %v", err)
	}
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	resp, err := rt.RoundTrip(req)
	if err != nil {
		t.Fatalf("roundtrip refresh: %v", err)
	}
	_ = resp.Body.Close()
	if gotGrantType != "refresh_token" || gotResource != "https://mcp.example.com/mcp" {
		t.Fatalf("expected refresh_token with resource, got grant_type=%q resource=%q", gotGrantType, gotResource)
	}

	// 3. 验证编辑已有 OAuth 连接 A -> B（B 换取新 Token 后 MCP 握手失败）时，不会覆写 A 在钥匙串中的原 Token
	platform := NewPlatform(NewRegistry(), t.TempDir())
	platform.credentials = mockMCPClientCredentials{}

	// 先在持久化层写入一个已授权的 OAuth 连接 A
	origEndpoint := "https://a.example.com/mcp"
	origCfg := ClientConfig{
		ID:       "mcp-existing-a",
		Name:     "Server A",
		Endpoint: origEndpoint,
		AuthMode: "oauth",
	}
	origCfg.defaults()
	values := map[string]ClientConfig{}
	if err := platform.persistClientSecrets(origCfg, values, clientSecrets{
		OAuth: &mcpOAuthSecret{
			AccessToken:  "token-A",
			RefreshToken: "refresh-A",
			TokenURL:     "https://a.example.com/token",
			ClientID:     "client-A",
			Resource:     origEndpoint,
		},
	}); err != nil {
		t.Fatalf("persist A: %v", err)
	}

	// 模拟一个 OAuth 换取 Token 成功、但 MCP /mcp 返回 500 导致握手失败的服务 B
	var srvB *httptest.Server
	muxB := http.NewServeMux()
	muxB.HandleFunc("/.well-known/oauth-protected-resource", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{
			"resource":              srvB.URL + "/mcp",
			"authorization_servers": []string{srvB.URL},
		})
	})
	muxB.HandleFunc("/.well-known/oauth-authorization-server", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{
			"issuer":                                         srvB.URL,
			"authorization_endpoint":                         srvB.URL + "/authorize",
			"token_endpoint":                                 srvB.URL + "/token",
			"registration_endpoint":                          srvB.URL + "/register",
			"response_types_supported":                       []string{"code"},
			"grant_types_supported":                          []string{"authorization_code", "refresh_token"},
			"code_challenge_methods_supported":               []string{"S256"},
			"token_endpoint_auth_methods_supported":          []string{"none"},
			"authorization_response_iss_parameter_supported": true,
		})
	})
	muxB.HandleFunc("/register", func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			RedirectURIs []string `json:"redirect_uris"`
		}
		_ = json.NewDecoder(r.Body).Decode(&req)
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusCreated)
		_ = json.NewEncoder(w).Encode(map[string]any{
			"client_id":                  "client-B",
			"redirect_uris":              req.RedirectURIs,
			"grant_types":                []string{"authorization_code", "refresh_token"},
			"response_types":             []string{"code"},
			"token_endpoint_auth_method": "none",
		})
	})
	muxB.HandleFunc("/token", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{
			"access_token":  "token-B",
			"token_type":    "Bearer",
			"refresh_token": "refresh-B",
			"expires_in":    3600,
		})
	})
	muxB.HandleFunc("/mcp", func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("Authorization") != "Bearer token-B" {
			w.Header().Set("WWW-Authenticate", `Bearer resource_metadata="`+srvB.URL+`/.well-known/oauth-protected-resource"`)
			w.WriteHeader(http.StatusUnauthorized)
			return
		}
		// 拿到 B 的 Token 后 MCP 握手失败
		w.WriteHeader(http.StatusInternalServerError)
	})
	srvB = httptest.NewServer(muxB)
	defer srvB.Close()
	defer srvB.CloseClientConnections()

	attemptID := "oauth-edit-fail-b"
	editDone := make(chan error, 1)
	go func() {
		retries := 0
		_, err := platform.ConnectMCP(context.Background(), ClientConfig{
			ID:                origCfg.ID,
			Name:              "Server A",
			Endpoint:          srvB.URL + "/mcp",
			AuthMode:          "oauth",
			AttemptID:         attemptID,
			ConnectionRetries: &retries,
		})
		editDone <- err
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
		t.Fatal("expected OAuth authURL for server B")
	}
	parsed, _ := url.Parse(authURL)
	cbURL := parsed.Query().Get("redirect_uri") + "?code=code-B&state=" + url.QueryEscape(parsed.Query().Get("state")) + "&iss=" + url.QueryEscape(srvB.URL)
	cbResp, err := http.Get(cbURL)
	if err != nil {
		t.Fatalf("callback B failed: %v", err)
	}
	_ = cbResp.Body.Close()

	if err := <-editDone; err == nil {
		t.Fatal("expected edit to server B to fail after MCP 500")
	}

	// 验证原连接 A 的配置与钥匙串 Token 未被 B 覆盖
	savedAfter, err := platform.savedClients()
	if err != nil {
		t.Fatalf("savedClients: %v", err)
	}
	gotA := savedAfter[origCfg.ID]
	if gotA.Endpoint != origEndpoint {
		t.Fatalf("expected endpoint to remain %q, got %q", origEndpoint, gotA.Endpoint)
	}
	secretsAfter, err := platform.loadClientSecrets(gotA)
	if err != nil {
		t.Fatalf("loadClientSecrets: %v", err)
	}
	if secretsAfter.OAuth == nil || secretsAfter.OAuth.AccessToken != "token-A" {
		t.Fatalf("expected original token-A to be preserved, got %+v", secretsAfter.OAuth)
	}
}
