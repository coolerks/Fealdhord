package appagent

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"strings"
	"sync"

	"github.com/modelcontextprotocol/go-sdk/auth"
	"github.com/modelcontextprotocol/go-sdk/oauthex"
)

var errMCPOAuthRequired = errors.New("MCPOAuthRequired")

type oauthIssuer struct {
	issuer    string
	supported bool
}

func (i oauthIssuer) accepts(iss string) bool {
	if i.supported {
		return iss != "" && iss == i.issuer
	}
	return iss == ""
}

// SDK 的 AuthorizationArgs 只公开授权 URL。旁读同一次发现响应，只有 SDK
// 校验通过并调用 fetcher 后才把 issuer 绑定到 state，不额外请求元数据。
type oauthMetadataTransport struct {
	http.RoundTripper
	issuer oauthIssuer
}

func (t *oauthMetadataTransport) RoundTrip(req *http.Request) (*http.Response, error) {
	// 重定向后仍按最初的发现 URL 判断响应类型。
	original := req
	for original.Response != nil && original.Response.Request != nil {
		original = original.Response.Request
	}
	resp, err := t.RoundTripper.RoundTrip(req)
	if err != nil || req.Method != http.MethodGet || resp.StatusCode != http.StatusOK ||
		!(strings.Contains(original.URL.Path, "/.well-known/oauth-authorization-server") || strings.Contains(original.URL.Path, "/.well-known/openid-configuration")) {
		return resp, err
	}
	// 与 go-sdk 的授权服务器元数据上限一致。
	const limit = 1 << 20
	data, err := io.ReadAll(io.LimitReader(resp.Body, limit+1))
	resp.Body.Close()
	if err != nil || len(data) > limit {
		return nil, errors.New("MCPOAuthFailed")
	}
	resp.Body = io.NopCloser(bytes.NewReader(data))
	var meta oauthex.AuthServerMeta
	if json.Unmarshal(data, &meta) == nil {
		t.issuer = oauthIssuer{meta.Issuer, meta.AuthorizationResponseIssParameterSupported}
	}
	return resp, nil
}

// 仅在连接和发现期间允许等待浏览器。运行期只保留挑战，不保留请求或工具参数。
type mcpOAuthFlow struct {
	auth.OAuthHandler
	mu          sync.Mutex
	interactive bool
	metadata    *oauthMetadataTransport
	resource    string
	challenge   *http.Response
}

func (f *mcpOAuthFlow) Authorize(ctx context.Context, req *http.Request, resp *http.Response) error {
	f.mu.Lock()
	defer f.mu.Unlock()
	if f.interactive {
		f.metadata.issuer = oauthIssuer{}
		return f.OAuthHandler.Authorize(ctx, req, resp)
	}
	defer resp.Body.Close()
	challenges := resp.Header.Values("WWW-Authenticate")
	if resp.StatusCode == http.StatusForbidden {
		parsed, _ := oauthex.ParseWWWAuthenticate(challenges)
		requiresScope := false
		for _, c := range parsed {
			if c.Scheme == "bearer" && c.Params["error"] == "insufficient_scope" {
				requiresScope = true
				break
			}
		}
		if !requiresScope {
			return errors.New("PermissionDenied")
		}
	}
	f.challenge = &http.Response{StatusCode: resp.StatusCode, Header: http.Header{"Www-Authenticate": challenges}, Body: http.NoBody}
	slog.DebugContext(ctx, "MCP 需要用户重新授权", "component", "appagent", "code", "MCPOAuthRequired", "status", resp.StatusCode)
	return errMCPOAuthRequired
}

func (f *mcpOAuthFlow) finishInteraction() {
	f.mu.Lock()
	f.interactive = false
	f.mu.Unlock()
}

// 用户主动重新授权时用新监听器处理上一次挑战，不重新执行工具。
func (a *Platform) pendingOAuthChallenge(config ClientConfig) *http.Response {
	a.mu.Lock()
	conn := a.clients[config.ID]
	a.mu.Unlock()
	if conn == nil || conn.target.Endpoint != config.Endpoint || conn.oauthFlow == nil {
		return nil
	}
	return conn.oauthFlow.pendingChallenge()
}

func (f *mcpOAuthFlow) pendingChallenge() *http.Response {
	f.mu.Lock()
	defer f.mu.Unlock()
	return f.challenge
}
