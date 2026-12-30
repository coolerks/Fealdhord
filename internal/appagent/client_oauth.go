package appagent

import (
	"bytes"
	"context"

	"errors"
	"fmt"
	"html"
	"io"
	"log/slog"
	"net"
	"net/http"
	"net/url"
	"strings"
	"sync"
	"time"

	"github.com/modelcontextprotocol/go-sdk/auth"
	"github.com/modelcontextprotocol/go-sdk/oauthex"
	"golang.org/x/oauth2"
)

const mcpOAuthInteractiveTimeout = 5 * time.Minute

// MCPOAuthState 描述一次 MCP OAuth 2.1 授权尝试的前端可观测状态（不含任何敏感 Token）。
type MCPOAuthState struct {
	Status  string `json:"status"`            // "" | "waiting" | "authorized" | "failed"
	AuthURL string `json:"authUrl,omitempty"` // 待在浏览器中打开的授权链接
	Error   string `json:"error,omitempty"`
}

type mcpOAuthSecret struct {
	AccessToken  string    `json:"accessToken,omitempty"`
	TokenType    string    `json:"tokenType,omitempty"`
	RefreshToken string    `json:"refreshToken,omitempty"`
	Expiry       time.Time `json:"expiry,omitempty"`
	ClientID     string    `json:"clientId,omitempty"`
	ClientSecret string    `json:"clientSecret,omitempty"`
	TokenURL     string    `json:"tokenUrl,omitempty"`
	AuthURL      string    `json:"authUrl,omitempty"`
	AuthStyle    int       `json:"authStyle,omitempty"`
	Scopes       []string  `json:"scopes,omitempty"`
	RedirectURL  string    `json:"redirectUrl,omitempty"`
	Resource     string    `json:"resource,omitempty"`
}

// oauthRefreshGuard 控制后台 Token 刷新何时允许回写钥匙串，防止未提交或已过期的连接覆写他人凭据。
type oauthRefreshGuard struct {
	mu        sync.Mutex
	enabled   bool
	clientID  string
	endpoint  string
	secretRef string
}

func (g *oauthRefreshGuard) enable(clientID, endpoint, secretRef string) {
	if g == nil {
		return
	}
	g.mu.Lock()
	g.enabled = clientID != "" && endpoint != ""
	g.clientID = clientID
	g.endpoint = endpoint
	g.secretRef = secretRef
	g.mu.Unlock()
}

func (g *oauthRefreshGuard) updateSecretRef(expectedRef, nextRef string) {
	if g == nil {
		return
	}
	g.mu.Lock()
	if g.secretRef == expectedRef {
		g.secretRef = nextRef
	}
	g.mu.Unlock()
}

func (g *oauthRefreshGuard) snapshot() (enabled bool, clientID, endpoint, secretRef string) {
	if g == nil {
		return false, "", "", ""
	}
	g.mu.Lock()
	defer g.mu.Unlock()
	return g.enabled, g.clientID, g.endpoint, g.secretRef
}

type mcpOAuthCallbackResult struct {
	Code  string
	State string
	Iss   string
	Err   string
}

type oauthCallback struct {
	issuer oauthIssuer
	ch     chan mcpOAuthCallbackResult
}

type mcpOAuthCoordinator struct {
	mu        sync.Mutex
	attempts  map[string]MCPOAuthState
	callbacks map[string]oauthCallback
}

func newMCPOAuthCoordinator() *mcpOAuthCoordinator {
	return &mcpOAuthCoordinator{
		attempts:  make(map[string]MCPOAuthState),
		callbacks: make(map[string]oauthCallback),
	}
}

func (c *mcpOAuthCoordinator) setAttempt(attemptID string, state MCPOAuthState) {
	if attemptID == "" {
		return
	}
	c.mu.Lock()
	c.attempts[attemptID] = state
	c.mu.Unlock()
}

func (c *mcpOAuthCoordinator) getAttempt(attemptID string) MCPOAuthState {
	if attemptID == "" {
		return MCPOAuthState{}
	}
	c.mu.Lock()
	defer c.mu.Unlock()
	return c.attempts[attemptID]
}

func (c *mcpOAuthCoordinator) clearAttempt(attemptID string) {
	if attemptID == "" {
		return
	}
	c.mu.Lock()
	delete(c.attempts, attemptID)
	c.mu.Unlock()
}

func (c *mcpOAuthCoordinator) registerState(state string, issuer oauthIssuer) (<-chan mcpOAuthCallbackResult, func()) {
	ch := make(chan mcpOAuthCallbackResult, 1)
	c.mu.Lock()
	c.callbacks[state] = oauthCallback{issuer, ch}
	c.mu.Unlock()
	cleanup := func() {
		c.mu.Lock()
		if cur, ok := c.callbacks[state]; ok && cur.ch == ch {
			delete(c.callbacks, state)
		}
		c.mu.Unlock()
	}
	return ch, cleanup
}

func (c *mcpOAuthCoordinator) resolveState(state string, res mcpOAuthCallbackResult) bool {
	c.mu.Lock()
	callback, ok := c.callbacks[state]
	if !ok || !callback.issuer.accepts(res.Iss) {
		c.mu.Unlock()
		return false
	}
	delete(c.callbacks, state)
	c.mu.Unlock()
	ch := callback.ch
	select {
	case ch <- res:
	default:
	}
	return true
}

func (a *Platform) oauthCoordinator() *mcpOAuthCoordinator {
	a.mu.Lock()
	defer a.mu.Unlock()
	if a.oauth == nil {
		a.oauth = newMCPOAuthCoordinator()
	}
	return a.oauth
}

// MCPOAuthStatus 查询指定连接尝试的 OAuth 2.1 授权状态。
func (a *Platform) MCPOAuthStatus(attemptID string) MCPOAuthState {
	return a.oauthCoordinator().getAttempt(attemptID)
}

// HandleMCPOAuthCallback 处理桌面回环下的 MCP OAuth 2.1 重定向回调。
func (a *Platform) HandleMCPOAuthCallback(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "Method Not Allowed", http.StatusMethodNotAllowed)
		return
	}
	q := r.URL.Query()
	state := q.Get("state")
	code := strings.TrimSpace(q.Get("code"))
	iss := q.Get("iss")

	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("X-Content-Type-Options", "nosniff")

	if state == "" || len(q["state"]) != 1 || len(q["iss"]) > 1 || (q.Has("iss") && iss == "") {
		w.WriteHeader(http.StatusBadRequest)
		_, _ = w.Write([]byte(renderOAuthCallbackHTML(
			false,
			"授权响应无效，请返回折栈重试。",
			"Invalid authorization response. Please return to Fealdhord and try again.",
		)))
		return
	}

	res := mcpOAuthCallbackResult{
		Code:  code,
		State: state,
		Iss:   iss,
	}
	if q.Has("error") {
		res.Err = "MCPOAuthFailed"
	} else if code == "" {
		res.Err = "missing_code"
	}

	if !a.oauthCoordinator().resolveState(state, res) {
		w.WriteHeader(http.StatusBadRequest)
		_, _ = w.Write([]byte(renderOAuthCallbackHTML(
			false,
			"授权响应无效或会话已结束，请返回折栈重新发起连接。",
			"Invalid response or inactive authorization session. Return to Fealdhord to retry.",
		)))
		return
	}

	if res.Err != "" {
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte(renderOAuthCallbackHTML(
			false,
			"请返回折栈查看连接结果。",
			"Return to Fealdhord to check the connection status.",
		)))
		return
	}
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write([]byte(renderOAuthCallbackHTML(
		true,
		"已收到授权响应，请返回折栈查看连接结果。",
		"Authorization response received. Return to Fealdhord to check the connection status.",
	)))
}

func renderOAuthCallbackHTML(ok bool, zhMessage, enMessage string) string {
	title := "Authorization Received · Fealdhord"
	heading := "已收到授权响应 · Authorization Received"
	accent := "#16a34a"
	autoClose := "<script>setTimeout(function(){window.close()},1500)</script>"
	if !ok {
		title = "Authorization Failed · Fealdhord"
		heading = "授权未完成 · Authorization Incomplete"
		accent = "#dc2626"
		autoClose = ""
	}
	return fmt.Sprintf(`<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>%s</title>
<style>
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;background:#f7f7f8;color:#18181b;padding:24px}
.card{max-width:440px;width:100%%;background:#fff;border:1px solid #e4e4e7;border-radius:14px;padding:28px 24px;text-align:center;box-shadow:0 4px 20px rgba(0,0,0,.04)}
.dot{width:12px;height:12px;border-radius:999px;background:%s;margin:0 auto 14px}
h1{margin:0 0 10px;font-size:16px;font-weight:600}
p{margin:0 0 6px;font-size:13px;line-height:1.6;color:#52525b;word-break:break-word}
p.en{font-size:12px;color:#71717a;margin-bottom:0}
</style>
</head>
<body>
<div class="card"><div class="dot"></div><h1>%s</h1><p>%s</p><p class="en">%s</p></div>
%s
</body>
</html>`, html.EscapeString(title), accent, html.EscapeString(heading), html.EscapeString(zhMessage), html.EscapeString(enMessage), autoClose)
}

func validateOAuthRedirectBase(raw string) (string, error) {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return "", nil
	}
	parsed, err := url.Parse(trimmed)
	if err != nil || (parsed.Scheme != "http" && parsed.Scheme != "https") || parsed.Host == "" || parsed.User != nil {
		return "", errClientConfig
	}
	if parsed.Path != "" && parsed.Path != "/" {
		return "", errClientConfig
	}
	if parsed.RawQuery != "" || parsed.Fragment != "" {
		return "", errClientConfig
	}
	return parsed.Scheme + "://" + parsed.Host, nil
}

func isLoopbackHost(host string) bool {
	h := strings.TrimSpace(host)
	if strings.EqualFold(h, "localhost") {
		return true
	}
	ip := net.ParseIP(h)
	return ip != nil && ip.IsLoopback()
}

// oauthResourceRefreshTransport 在 refresh_token 刷新请求中按 RFC 8707 补齐 resource 参数。
type oauthResourceRefreshTransport struct {
	base     http.RoundTripper
	tokenURL string
	resource string
}

func (t *oauthResourceRefreshTransport) RoundTrip(req *http.Request) (*http.Response, error) {
	if t.resource != "" && req.Method == http.MethodPost && req.Body != nil &&
		(t.tokenURL == "" || req.URL.String() == t.tokenURL) {
		body, err := io.ReadAll(req.Body)
		_ = req.Body.Close()
		if err != nil {
			return nil, err
		}
		if values, parseErr := url.ParseQuery(string(body)); parseErr == nil &&
			values.Get("grant_type") == "refresh_token" && values.Get("resource") == "" {
			values.Set("resource", t.resource)
			body = []byte(values.Encode())
		}
		cloned := req.Clone(req.Context())
		cloned.Body = io.NopCloser(bytes.NewReader(body))
		cloned.ContentLength = int64(len(body))
		cloned.GetBody = func() (io.ReadCloser, error) {
			return io.NopCloser(bytes.NewReader(body)), nil
		}
		return t.base.RoundTrip(cloned)
	}
	return t.base.RoundTrip(req)
}

type persistingOAuthTokenSource struct {
	mu       sync.Mutex
	base     oauth2.TokenSource
	meta     mcpOAuthSecret
	onUpdate func(*mcpOAuthSecret)
}

func (p *persistingOAuthTokenSource) Token() (*oauth2.Token, error) {
	p.mu.Lock()
	defer p.mu.Unlock()
	tok, err := p.base.Token()
	if err != nil {
		return nil, err
	}
	changed := tok.AccessToken != p.meta.AccessToken ||
		(tok.RefreshToken != "" && tok.RefreshToken != p.meta.RefreshToken) ||
		!tok.Expiry.Equal(p.meta.Expiry)
	if changed {
		p.meta.AccessToken = tok.AccessToken
		if tok.TokenType != "" {
			p.meta.TokenType = tok.TokenType
		}
		if tok.RefreshToken != "" {
			p.meta.RefreshToken = tok.RefreshToken
		}
		p.meta.Expiry = tok.Expiry
		if p.onUpdate != nil {
			copied := p.meta
			p.onUpdate(&copied)
		}
	}
	return tok, nil
}

func oauthSecretToToken(s *mcpOAuthSecret) *oauth2.Token {
	if s == nil || s.AccessToken == "" {
		return nil
	}
	tokenType := s.TokenType
	if tokenType == "" {
		tokenType = "Bearer"
	}
	return &oauth2.Token{
		AccessToken:  s.AccessToken,
		TokenType:    tokenType,
		RefreshToken: s.RefreshToken,
		Expiry:       s.Expiry,
	}
}

func oauthSecretToConfig(s *mcpOAuthSecret) *oauth2.Config {
	if s == nil || s.ClientID == "" || s.TokenURL == "" {
		return nil
	}
	return &oauth2.Config{
		ClientID:     s.ClientID,
		ClientSecret: s.ClientSecret,
		RedirectURL:  s.RedirectURL,
		Scopes:       append([]string(nil), s.Scopes...),
		Endpoint: oauth2.Endpoint{
			AuthURL:   s.AuthURL,
			TokenURL:  s.TokenURL,
			AuthStyle: oauth2.AuthStyle(s.AuthStyle),
		},
	}
}

func (a *Platform) persistUpdatedOAuthSecret(guard *oauthRefreshGuard, clientID, expectedEndpoint, expectedSecretRef string, updated *mcpOAuthSecret) {
	if clientID == "" || updated == nil || updated.AccessToken == "" {
		return
	}
	a.clientEdit.Lock()
	defer a.clientEdit.Unlock()
	values, err := a.savedClients()
	if err != nil {
		return
	}
	cfg, ok := values[clientID]
	if !ok || cfg.AuthMode != "oauth" || cfg.Endpoint != expectedEndpoint || cfg.SecretRef != expectedSecretRef {
		return
	}
	secrets, err := a.loadClientSecrets(cfg)
	if err != nil {
		return
	}
	copied := *updated
	secrets.OAuth = &copied
	if err := a.persistClientSecrets(cfg, values, secrets); err != nil {
		slog.Warn("刷新 MCP OAuth Token 持久化失败", "component", "appagent", "connection_id", clientID, "error", err)
		return
	}
	guard.updateSecretRef(expectedSecretRef, values[clientID].SecretRef)
}

// newMCPOAuthHandler 构建基于 MCP OAuth 2.1 规范的授权处理器。
// 初始连接阶段 refreshGuard 处于关闭态，仅更新候选 secrets.OAuth；连接提交落盘后再启用后台刷新回写。
func (a *Platform) newMCPOAuthHandler(
	config ClientConfig,
	secrets *clientSecrets,
	baseTransport *http.Transport,
) (*mcpOAuthFlow, *oauthRefreshGuard, func(), error) {
	endpoint, err := safeEndpoint(config.Endpoint)
	if err != nil {
		return nil, nil, nil, err
	}
	if endpoint.Scheme != "https" && !isLoopbackHost(endpoint.Hostname()) {
		return nil, nil, nil, errors.New("HTTPSRequiredForCredential")
	}

	redirectBase, err := validateOAuthRedirectBase(config.OAuthRedirectBase)
	if err != nil {
		return nil, nil, nil, err
	}

	var (
		redirectURL string
		cleanupFn   = func() {}
	)

	if config.AttemptID == "" {
		// 后台仅复用令牌，SDK 需要有效的回调格式，但禁止进入交互流。
		redirectURL = "http://127.0.0.1/oauth/callback"
	} else if redirectBase != "" {
		redirectURL = redirectBase + "/auth/mcp-oauth/callback"
	} else {
		ln, listenErr := net.Listen("tcp", "127.0.0.1:0")
		if listenErr != nil {
			return nil, nil, nil, fmt.Errorf("MCPOAuthCallbackListenFailed: %w", listenErr)
		}
		addr := ln.Addr().(*net.TCPAddr)
		redirectURL = fmt.Sprintf("http://127.0.0.1:%d/oauth/callback", addr.Port)
		mux := http.NewServeMux()
		mux.HandleFunc("/oauth/callback", a.HandleMCPOAuthCallback)
		srv := &http.Server{
			Handler:           mux,
			ReadHeaderTimeout: 10 * time.Second,
		}
		go func() { _ = srv.Serve(ln) }()
		var closeOnce sync.Once
		cleanupFn = func() {
			closeOnce.Do(func() {
				_ = srv.Close()
			})
		}
	}

	flow := &mcpOAuthFlow{interactive: config.AttemptID != "", metadata: &oauthMetadataTransport{RoundTripper: baseTransport}}
	oauthHTTP := &http.Client{
		Transport: flow.metadata,
		Timeout:   30 * time.Second,
	}
	resourceURI := endpoint.String()
	newRefreshHTTPClient := func(tokenURL, resource string) *http.Client {
		if resource == "" {
			resource = resourceURI
		}
		return &http.Client{
			Transport: &oauthResourceRefreshTransport{
				base:     baseTransport,
				tokenURL: tokenURL,
				resource: resource,
			},
			Timeout: 30 * time.Second,
		}
	}

	guard := &oauthRefreshGuard{}
	coordinator := a.oauthCoordinator()
	var persistMu sync.Mutex
	onTokenUpdate := func(next *mcpOAuthSecret) {
		persistMu.Lock()
		copied := *next
		secrets.OAuth = &copied
		persistMu.Unlock()
		if enabled, clientID, ep, secretRef := guard.snapshot(); enabled {
			go a.persistUpdatedOAuthSecret(guard, clientID, ep, secretRef, &copied)
		}
	}

	var initialTS oauth2.TokenSource
	var preregistered *oauthex.ClientCredentials
	if secrets.OAuth != nil {
		if cfg := oauthSecretToConfig(secrets.OAuth); cfg != nil {
			if tok := oauthSecretToToken(secrets.OAuth); tok != nil {
				refreshClient := newRefreshHTTPClient(cfg.Endpoint.TokenURL, secrets.OAuth.Resource)
				baseCtx := context.WithValue(context.Background(), oauth2.HTTPClient, refreshClient)
				meta := *secrets.OAuth
				if meta.Resource == "" {
					meta.Resource = resourceURI
				}
				initialTS = &persistingOAuthTokenSource{
					base:     cfg.TokenSource(baseCtx, tok),
					meta:     meta,
					onUpdate: onTokenUpdate,
				}
			}
		}
		if secrets.OAuth.ClientID != "" && (secrets.OAuth.RedirectURL == "" || secrets.OAuth.RedirectURL == redirectURL) {
			preregistered = &oauthex.ClientCredentials{
				ClientID: secrets.OAuth.ClientID,
			}
			if secrets.OAuth.ClientSecret != "" {
				preregistered.ClientSecretAuth = &oauthex.ClientSecretAuth{
					ClientSecret: secrets.OAuth.ClientSecret,
				}
			}
		}
	}

	handlerCfg := &auth.AuthorizationCodeHandlerConfig{
		PreregisteredClient: preregistered,
		DynamicClientRegistrationConfig: &auth.DynamicClientRegistrationConfig{
			Metadata: &oauthex.ClientRegistrationMetadata{
				ClientName:              "Fealdhord",
				RedirectURIs:            []string{redirectURL},
				GrantTypes:              []string{"authorization_code", "refresh_token"},
				ResponseTypes:           []string{"code"},
				TokenEndpointAuthMethod: "none",
			},
		},
		RedirectURL:         redirectURL,
		RequestRefreshToken: true,
		Client:              oauthHTTP,
		InitialTokenSource:  initialTS,
		AuthorizationCodeFetcher: func(ctx context.Context, args *auth.AuthorizationArgs) (*auth.AuthorizationResult, error) {
			if config.AttemptID == "" {
				return nil, errors.New("MCPOAuthRequired")
			}
			parsed, parseErr := url.Parse(args.URL)
			if parseErr != nil {
				return nil, errors.New("MCPOAuthFailed")
			}
			state := strings.TrimSpace(parsed.Query().Get("state"))
			if state == "" {
				return nil, errors.New("MCPOAuthFailed")
			}

			flow.resource = parsed.Query().Get("resource")
			if flow.resource == "" {
				return nil, errors.New("MCPOAuthFailed")
			}
			ch, unregister := coordinator.registerState(state, flow.metadata.issuer)
			defer unregister()

			coordinator.setAttempt(config.AttemptID, MCPOAuthState{
				Status:  "waiting",
				AuthURL: args.URL,
			})
			slog.Info("等待用户在浏览器中完成 MCP OAuth 2.1 授权",
				"component", "appagent",
				"connection_id", config.ID,
				"attempt_id", config.AttemptID,
			)

			timer := time.NewTimer(mcpOAuthInteractiveTimeout)
			defer timer.Stop()

			select {
			case res := <-ch:
				if res.Err != "" {
					coordinator.setAttempt(config.AttemptID, MCPOAuthState{Status: "failed", Error: "MCPOAuthFailed"})
					return nil, fmt.Errorf("MCPOAuthFailed: %s", res.Err)
				}
				return &auth.AuthorizationResult{
					Code:  res.Code,
					State: res.State,
					Iss:   res.Iss,
				}, nil
			case <-ctx.Done():
				coordinator.setAttempt(config.AttemptID, MCPOAuthState{Status: "failed", Error: "Cancelled"})
				return nil, errors.New("Cancelled")
			case <-timer.C:
				coordinator.setAttempt(config.AttemptID, MCPOAuthState{Status: "failed", Error: "MCPOAuthTimeout"})
				return nil, errors.New("MCPOAuthTimeout")
			}
		},
		NewTokenSource: func(ctx context.Context, oauthCfg *oauth2.Config, tok *oauth2.Token) (oauth2.TokenSource, error) {
			next := mcpOAuthSecret{
				AccessToken:  tok.AccessToken,
				TokenType:    tok.TokenType,
				RefreshToken: tok.RefreshToken,
				Expiry:       tok.Expiry,
				ClientID:     oauthCfg.ClientID,
				ClientSecret: oauthCfg.ClientSecret,
				TokenURL:     oauthCfg.Endpoint.TokenURL,
				AuthURL:      oauthCfg.Endpoint.AuthURL,
				AuthStyle:    int(oauthCfg.Endpoint.AuthStyle),
				Scopes:       append([]string(nil), oauthCfg.Scopes...),
				RedirectURL:  oauthCfg.RedirectURL,
				Resource:     flow.resource,
			}
			onTokenUpdate(&next)
			if config.AttemptID != "" {
				coordinator.setAttempt(config.AttemptID, MCPOAuthState{Status: "authorized"})
			}
			refreshClient := newRefreshHTTPClient(oauthCfg.Endpoint.TokenURL, next.Resource)
			baseCtx := context.WithValue(context.Background(), oauth2.HTTPClient, refreshClient)
			return &persistingOAuthTokenSource{
				base:     oauthCfg.TokenSource(baseCtx, tok),
				meta:     next,
				onUpdate: onTokenUpdate,
			}, nil
		},
	}

	handler, err := auth.NewAuthorizationCodeHandler(handlerCfg)
	if err != nil {
		cleanupFn()
		return nil, nil, nil, fmt.Errorf("MCPOAuthFailed: %w", err)
	}
	flow.OAuthHandler = handler
	return flow, guard, func() {
		flow.finishInteraction()
		cleanupFn()
	}, nil
}
