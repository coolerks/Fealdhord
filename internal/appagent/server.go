package appagent

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"crypto/tls"
	"crypto/x509"
	"encoding/hex"
	"encoding/json"
	"errors"
	"log/slog"
	"maps"
	"net"
	"net/http"
	"net/netip"
	"net/url"
	"os"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"time"

	"github.com/coolerks/Fealdhord/internal/agentrun"
	"github.com/coolerks/Fealdhord/internal/aiconfig"
	"github.com/coolerks/Fealdhord/internal/marketplace"
	"github.com/modelcontextprotocol/go-sdk/mcp"
)

const maxMCPServerSettings = 64 << 10

type ServerConfig struct {
	Enabled     bool     `json:"enabled"`
	External    bool     `json:"external"`
	Address     string   `json:"address"`
	Port        int      `json:"port"`
	TLS         bool     `json:"tls"`
	Certificate string   `json:"certificate"`
	PrivateKey  string   `json:"privateKey"`
	Tools       []string `json:"tools"`
}

type serverSettings struct {
	Config      ServerConfig
	TokenDigest string
	Clients     map[string]clientGrant
}

type clientGrant struct {
	Digest string
	Tools  []string
	Scope  MCPScope
}

type MCPGrant struct {
	Name  string   `json:"name"`
	Tools []string `json:"tools"`
	Scope MCPScope `json:"scope"`
}

type ServerStatus struct {
	Config ServerConfig `json:"config"`
	URL    string       `json:"url"`
}

type sharedHandler struct{ current atomic.Pointer[http.Handler] }

func (h *sharedHandler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	(*h.current.Load()).ServeHTTP(w, r)
}

// A port stays bound while switching TLS or replacing a certificate.
type mcpListener struct {
	net.Listener
	tlsConfig atomic.Pointer[tls.Config]
}

func (l *mcpListener) Accept() (net.Conn, error) {
	conn, err := l.Listener.Accept()
	if err != nil {
		return nil, err
	}
	if config := l.tlsConfig.Load(); config != nil {
		return tls.Server(conn, config), nil
	}
	return conn, nil
}

type Platform struct {
	registry       *Registry
	skillEdit      sync.Mutex
	skillImports   map[string]skillImport
	localFileEdit  sync.Mutex
	shellEdit      sync.Mutex
	dir            string
	mu             sync.Mutex
	oauth          *mcpOAuthCoordinator
	state          serverSettings
	server         *http.Server
	listener       *mcpListener
	stopRequests   context.CancelFunc
	endpoint       string
	clients        map[string]*clientConnection
	credentials    aiconfig.CredentialStore
	clientEdit     sync.Mutex
	clientVersions map[string]uint64 // 由 clientEdit 保护，仅用于进程内提交冲突检测。
	permissionEdit sync.Mutex
	clientLogs     map[string]*clientLogBuffer
	clientAttempts map[string]*clientLogBuffer
	attemptOrder   []string
	attemptCancels map[string]context.CancelFunc
	market         *marketplace.Service
}

func NewPlatform(registry *Registry, dir string) *Platform {
	return newPlatform(registry, dir, false)
}

// NewMarketplacePlatform 在校验已保存的 MCP 工具清单前完成生产工具注册。
func NewMarketplacePlatform(registry *Registry, dir string) *Platform {
	return newPlatform(registry, dir, true)
}

func newPlatform(registry *Registry, dir string, withMarket bool) *Platform {
	a := &Platform{
		registry:       registry,
		dir:            dir,
		clients:        make(map[string]*clientConnection),
		clientVersions: make(map[string]uint64),
		credentials:    aiconfig.SystemCredentials{},
		attemptCancels: make(map[string]context.CancelFunc),
		market:         marketplace.NewService(marketplace.Options{CacheDir: dir}),
	}
	a.cleanSkillPackages()
	registry.auditDir = dir
	if withMarket {
		registerMarketplaceTools(registry, a)
	}
	a.state.Config.Port = 8769
	var stored serverSettings
	if dir != "" {
		filename := filepath.Join(dir, "mcp-server.json")
		if info, err := os.Stat(filename); err == nil && info.Mode().IsRegular() && info.Size() <= maxMCPServerSettings {
			if data, err := os.ReadFile(filename); err == nil && len(data) <= maxMCPServerSettings && json.Unmarshal(data, &stored) == nil {
				// 单类授权不能扩大到合并后的工具。只移除下线入口，其他授权照常恢复。
				if withMarket {
					obsolete := func(name string) bool {
						switch name {
						case "marketplace.search_skills", "marketplace.search_mcp", "marketplace.install_skill", "marketplace.install_mcp":
							return true
						}
						return false
					}
					stored.Config.Tools = slices.DeleteFunc(stored.Config.Tools, obsolete)
					for id, grant := range stored.Clients {
						grant.Tools = slices.DeleteFunc(grant.Tools, obsolete)
						stored.Clients[id] = grant
					}
				}
				a.state = stored
				if stored.Config.Enabled {
					if err := a.configure(stored, true); err != nil {
						slog.Warn("恢复 MCP 服务失败", "component", "appagent", "error", err)
						a.state.Config.Enabled = false
					}
				}
			}
		}
	}
	return a
}

func (a *Platform) Shutdown() {
	a.skillEdit.Lock()
	for id := range a.skillImports {
		a.dropSkillImport(id)
	}
	a.skillEdit.Unlock()
	a.mu.Lock()
	defer a.mu.Unlock()
	if a.stopRequests != nil {
		a.stopRequests()
		a.stopRequests = nil
	}
	for id, cancel := range a.attemptCancels {
		if cancel != nil {
			cancel()
		}
		delete(a.attemptCancels, id)
	}
	if a.server != nil {
		_ = a.server.Close()
		a.server, a.listener = nil, nil
		a.endpoint = ""
	}
	for _, client := range a.clients {
		_ = client.session.Close()
	}
	clear(a.clients)
}

func (a *Platform) ToolList() []Tool                        { return a.registry.Tools() }
func (a *Platform) PendingActions() []PendingAction         { return a.registry.Pending() }
func (a *Platform) DecideAction(id string, allow bool) bool { return a.registry.Decide(id, allow) }
func (a *Platform) PendingQuestions() []PendingQuestion     { return a.registry.PendingQuestions() }
func (a *Platform) AnswerQuestion(id string, answers []UserQuestionAnswer, cancelled bool) bool {
	return a.registry.AnswerQuestion(id, answers, cancelled)
}
func (a *Platform) PendingPlans() []PendingPlan { return a.registry.PendingPlans() }
func (a *Platform) ResolvePlan(id, decision, feedback string) bool {
	return a.registry.ResolvePlan(id, decision, feedback)
}
func (a *Platform) MCPServer() ServerStatus {
	a.mu.Lock()
	defer a.mu.Unlock()
	return ServerStatus{Config: a.state.Config, URL: a.endpoint}
}

func (a *Platform) SaveMCPServer(config ServerConfig) error {
	a.mu.Lock()
	defer a.mu.Unlock()
	next := a.state
	if config.Enabled && !a.state.Config.Enabled && next.TokenDigest == "" && len(next.Clients) == 0 {
		return errors.New("CreateCredentialFirst")
	}
	next.Config = config
	return a.configure(next, true)
}

func (a *Platform) RotateMCPToken() (string, error) {
	a.mu.Lock()
	defer a.mu.Unlock()
	value, digest := newMCPToken()
	next := a.state
	next.TokenDigest = digest
	if err := a.configure(next, false); err != nil {
		return "", err
	}
	return value, nil
}

func atomicJSON(dir, name string, value any) error {
	data, err := json.Marshal(value)
	if err != nil {
		return err
	}
	return atomicFile(dir, name, data)
}

func atomicFile(dir, name string, data []byte) error {
	if err := os.MkdirAll(dir, 0700); err != nil {
		return err
	}
	file, err := os.CreateTemp(dir, "write-*.json")
	if err != nil {
		return err
	}
	defer os.Remove(file.Name())
	_, err = file.Write(data)
	if err = errors.Join(err, file.Close()); err != nil {
		return err
	}
	return os.Rename(file.Name(), filepath.Join(dir, name))
}

func (a *Platform) configure(next serverSettings, reloadCertificate bool) error {
	config := next.Config
	if a.dir == "" || config.Port < 1024 || config.Port > 65535 {
		return errors.New("InvalidServerSettings")
	}
	for _, name := range config.Tools {
		if !slices.ContainsFunc(a.registry.tools, func(tool Tool) bool { return tool.Name == name }) {
			return errors.New("UnknownTool")
		}
	}
	data, err := json.Marshal(next)
	if err != nil || len(data) > maxMCPServerSettings {
		return errors.New("ServerSettingsTooLarge")
	}
	var listener *mcpListener
	var server *http.Server
	var stopRequests context.CancelFunc
	var endpoint string
	if config.Enabled {
		address := netip.MustParseAddr("127.0.0.1")
		if config.External {
			chosen, err := netip.ParseAddr(config.Address)
			if err != nil || chosen.IsUnspecified() || chosen.IsLoopback() || chosen.IsMulticast() || (!config.TLS && !chosen.IsPrivate()) {
				return errors.New("InvalidListenAddress")
			}
			address = chosen
		}
		var tlsConfig *tls.Config
		scheme := "http"
		if config.TLS {
			scheme = "https"
			if !reloadCertificate && a.listener != nil {
				tlsConfig = a.listener.tlsConfig.Load()
			}
			if tlsConfig == nil {
				certificate, err := tls.LoadX509KeyPair(config.Certificate, config.PrivateKey)
				if err != nil {
					return errors.New("InvalidTLSCertificate")
				}
				leaf, err := x509.ParseCertificate(certificate.Certificate[0])
				now := time.Now()
				if err != nil || now.Before(leaf.NotBefore) || !now.Before(leaf.NotAfter) || leaf.VerifyHostname(address.String()) != nil {
					return errors.New("InvalidTLSCertificate")
				}
				tlsConfig = &tls.Config{MinVersion: tls.VersionTLS12, Certificates: []tls.Certificate{certificate}}
			}
		}
		host := net.JoinHostPort(address.String(), strconv.Itoa(config.Port))
		endpoint = scheme + "://" + host + "/mcp"
		if a.server != nil && a.server.Addr == host {
			if atomicFile(a.dir, "mcp-server.json", data) != nil {
				return errors.New("StorageError")
			}
			handler, stop := a.cancellableHandler(next, host, scheme)
			if a.stopRequests != nil {
				a.stopRequests()
			}
			a.listener.tlsConfig.Store(tlsConfig)
			a.server.Handler.(*sharedHandler).current.Store(&handler)
			a.state, a.endpoint, a.stopRequests = next, endpoint, stop
			return nil
		}
		bound, err := net.Listen("tcp", host)
		if err != nil {
			return errors.New("ListenFailed")
		}
		listener = &mcpListener{Listener: bound}
		listener.tlsConfig.Store(tlsConfig)
		handler, stop := a.cancellableHandler(next, host, scheme)
		stopRequests = stop
		shared := &sharedHandler{}
		shared.current.Store(&handler)
		server = &http.Server{Addr: host, Handler: shared, ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 15 * time.Second, WriteTimeout: 150 * time.Second, IdleTimeout: 30 * time.Second, MaxHeaderBytes: 16 << 10}
	}
	if err := atomicFile(a.dir, "mcp-server.json", data); err != nil {
		if stopRequests != nil {
			stopRequests()
		}
		if listener != nil {
			_ = listener.Close()
		}
		return errors.New("StorageError")
	}
	if a.server != nil {
		_ = a.server.Close()
	}
	if a.stopRequests != nil {
		a.stopRequests()
	}
	a.state, a.server, a.listener, a.endpoint, a.stopRequests = next, server, listener, endpoint, stopRequests
	if server != nil {
		go func() { _ = server.Serve(listener) }()
	}
	return nil
}

func (a *Platform) Grants() []MCPGrant {
	a.mu.Lock()
	defer a.mu.Unlock()
	out := make([]MCPGrant, 0, len(a.state.Clients))
	for name, grant := range a.state.Clients {
		out = append(out, MCPGrant{Name: name, Tools: slices.Clone(grant.Tools), Scope: grant.Scope})
	}
	slices.SortFunc(out, func(a, b MCPGrant) int { return strings.Compare(a.Name, b.Name) })
	return out
}

func (a *Platform) SaveGrant(grant MCPGrant, revoke bool) (string, error) {
	return a.saveGrant(grant, revoke, false)
}

func (a *Platform) UpdateGrant(grant MCPGrant) error {
	_, err := a.saveGrant(grant, false, true)
	return err
}

func (a *Platform) saveGrant(grant MCPGrant, revoke, update bool) (string, error) {
	if !clientName.MatchString(grant.Name) {
		return "", errors.New("InvalidClientSettings")
	}
	a.mu.Lock()
	defer a.mu.Unlock()
	next := a.state
	next.Clients = make(map[string]clientGrant, len(a.state.Clients))
	for key, value := range a.state.Clients {
		next.Clients[key] = value
	}
	if revoke {
		delete(next.Clients, grant.Name)
		return "", a.configure(next, false)
	}
	existing, exists := next.Clients[grant.Name]
	if update && !exists {
		return "", errors.New("ClientGrantNotFound")
	}
	if !update && exists {
		return "", errors.New("ClientGrantExists")
	}
	if (grant.Scope.Kind != "" && (grant.Scope.Kind != "feed" && grant.Scope.Kind != "category" || grant.Scope.ID == "")) || len(grant.Scope.ID) > 128 {
		return "", errors.New("InvalidClientScope")
	}
	if !exists && len(next.Clients) >= 32 {
		return "", errors.New("TooManyClients")
	}
	for _, name := range grant.Tools {
		if !slices.Contains(next.Config.Tools, name) || !scopeSupports(grant.Scope, name) {
			return "", errors.New("UnknownTool")
		}
	}
	var value string
	if !update {
		value, existing.Digest = newMCPToken()
	}
	existing.Tools, existing.Scope = slices.Clone(grant.Tools), grant.Scope
	next.Clients[grant.Name] = existing
	if err := a.configure(next, false); err != nil {
		return "", err
	}
	return value, nil
}

func (a *Platform) RotateGrantToken(name string) (string, error) {
	a.mu.Lock()
	defer a.mu.Unlock()
	grant, exists := a.state.Clients[name]
	if !exists {
		return "", errors.New("ClientGrantNotFound")
	}
	value, digest := newMCPToken()
	grant.Digest = digest
	next := a.state
	next.Clients = maps.Clone(next.Clients)
	next.Clients[name] = grant
	if err := a.configure(next, false); err != nil {
		return "", err
	}
	return value, nil
}

func newMCPToken() (string, string) {
	value := rand.Text() + rand.Text()
	digest := sha256.Sum256([]byte(value))
	return value, hex.EncodeToString(digest[:])
}
func (a *Platform) newMCPServer(config ServerConfig, tools []string, scope MCPScope, principal string, results *agentrun.ResultStore) *mcp.Server {
	owner := rand.Text()
	server := mcp.NewServer(&mcp.Implementation{Name: "Fealdhord", Version: "1"}, nil)
	for _, original := range a.registry.tools {
		if !slices.Contains(config.Tools, original.Name) || !slices.Contains(tools, original.Name) || !scopeSupports(scope, original.Name) {
			continue
		}
		tool := a.registry.scopedTool(original, scope)
		server.AddTool(&mcp.Tool{Name: strings.ReplaceAll(tool.Name, ".", "_"), Description: tool.Description + "。返回 next_cursor 时，仅传 result_cursor 继续读取。", InputSchema: resultCursorSchema(tool.schema, "result_cursor")},
			func(ctx context.Context, req *mcp.CallToolRequest) (*mcp.CallToolResult, error) {
				arguments := req.Params.Arguments
				if len(arguments) == 0 {
					arguments = json.RawMessage("{}")
				}
				result, err := a.registry.executePaged(ctx, principal, "", owner, results, tool, arguments)
				reply := &mcp.CallToolResult{}
				if err != nil {
					reply.IsError = true
					result = err.Error()
				}
				reply.Content = []mcp.Content{&mcp.TextContent{Text: result}}
				return reply, nil
			})
		switch tool.Name {
		case "article.get_metadata":
			a.addResourceTemplate(server, tool, "article", principal, owner, results)
		case "feed.get":
			a.addResourceTemplate(server, tool, "feed", principal, owner, results)
		case "category.get":
			a.addResourceTemplate(server, tool, "category", principal, owner, results)
		}
	}
	return server
}

func (a *Platform) cancellableHandler(config serverSettings, host, scheme string) (http.Handler, context.CancelFunc) {
	epoch, stop := context.WithCancel(context.Background())
	handler := a.handler(config, host, scheme)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if epoch.Err() != nil {
			http.Error(w, "Authorization changed", http.StatusForbidden)
			return
		}
		ctx, cancel := context.WithCancel(r.Context())
		unsubscribe := context.AfterFunc(epoch, cancel)
		defer cancel()
		defer unsubscribe()
		handler.ServeHTTP(w, r.WithContext(ctx))
	}), stop
}

func (a *Platform) handler(config serverSettings, host, scheme string) http.Handler {
	servers := make(map[string]*mcp.Server, len(config.Clients)+1)
	results := &agentrun.ResultStore{}
	if config.TokenDigest != "" {
		servers[config.TokenDigest] = a.newMCPServer(config.Config, config.Config.Tools, MCPScope{}, "MCP 默认客户端", results)
	}
	for name, grant := range config.Clients {
		servers[grant.Digest] = a.newMCPServer(config.Config, grant.Tools, grant.Scope, "MCP "+name, results)
	}
	type authKey struct{}
	handler := mcp.NewStreamableHTTPHandler(func(r *http.Request) *mcp.Server {
		server, _ := r.Context().Value(authKey{}).(*mcp.Server)
		return server
	}, &mcp.StreamableHTTPOptions{Stateless: true, JSONResponse: true})
	slots := make(chan struct{}, 8)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Existing keep-alive connections can predate a protocol change.
		if (r.TLS != nil) != config.Config.TLS {
			w.Header().Set("Connection", "close")
			http.Error(w, "Transport changed", http.StatusForbidden)
			return
		}
		if r.URL.Path != "/mcp" {
			http.NotFound(w, r)
			return
		}
		origin := r.Header.Get("Origin")
		peer, err := netip.ParseAddrPort(r.RemoteAddr)
		if err != nil || !allowedPeer(config.Config, peer.Addr().Unmap()) {
			http.Error(w, "Remote access disabled", http.StatusForbidden)
			return
		}
		if r.Host != host || (origin != "" && origin != scheme+"://"+host) {
			http.Error(w, "Invalid host or origin", http.StatusForbidden)
			return
		}
		token, valid := strings.CutPrefix(r.Header.Get("Authorization"), "Bearer ")
		digest := sha256.Sum256([]byte(token))
		var authorized *mcp.Server
		candidate := []byte(hex.EncodeToString(digest[:]))
		for expected, server := range servers {
			if subtle.ConstantTimeCompare(candidate, []byte(expected)) == 1 {
				authorized = server
			}
		}
		if !valid || authorized == nil {
			w.Header().Set("WWW-Authenticate", "Bearer")
			http.Error(w, "Unauthorized", http.StatusUnauthorized)
			return
		}
		select {
		case slots <- struct{}{}:
			defer func() { <-slots }()
		default:
			http.Error(w, "Too many requests", http.StatusTooManyRequests)
			return
		}
		r.Body = http.MaxBytesReader(w, r.Body, 128<<10)
		handler.ServeHTTP(w, r.WithContext(context.WithValue(r.Context(), authKey{}, authorized)))
	})
}

func safeEndpoint(text string) (*url.URL, error) {
	endpoint, err := url.Parse(text)
	if err != nil || endpoint.Hostname() == "" || endpoint.User != nil || endpoint.Fragment != "" ||
		(endpoint.Scheme != "https" && endpoint.Scheme != "http") {
		return nil, errors.New("InvalidEndpoint")
	}
	return endpoint, nil
}

func allowedPeer(config ServerConfig, peer netip.Addr) bool {
	return peer.IsLoopback() || (config.External && (config.TLS || peer.IsPrivate()))
}
