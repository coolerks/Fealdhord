package netproxy

import (
	"net/http"
	"net/url"
	"strings"
	"sync"
	"time"
)

const systemProxyCacheTTL = 5 * time.Second

// Manager 管理运行时网络代理状态，为所有 HTTP/WebSocket 客户端提供统一的动态 ProxyFunc。
type Manager struct {
	mu          sync.RWMutex
	config      Config
	password    string
	customURL   *url.URL
	onChange    []func()
	detect      func() systemProxySnapshot
	now         func() time.Time
	cachedAt    time.Time
	cachedSnap  systemProxySnapshot
	hasCached   bool
}

var defaultManager = NewManager()

// Default 返回应用全局共享的代理管理器。
func Default() *Manager {
	return defaultManager
}

// NewManager 创建一个独立的代理管理器（默认遵循系统设置）。
func NewManager() *Manager {
	return &Manager{
		config: DefaultConfig(),
		detect: detectSystemProxy,
		now:    time.Now,
	}
}

// ProxyFunc 是包级便捷入口，转发到 Default().ProxyFunc。
func ProxyFunc(req *http.Request) (*url.URL, error) {
	return defaultManager.ProxyFunc(req)
}

// ProcessEnv 是包级便捷入口，转发到 Default().ProcessEnv。
func ProcessEnv(base []string) []string {
	return defaultManager.ProcessEnv(base)
}

// OnChange 注册代理配置变更回调（例如关闭空闲连接池）。
func (m *Manager) OnChange(fn func()) {
	if fn == nil {
		return
	}
	m.mu.Lock()
	m.onChange = append(m.onChange, fn)
	m.mu.Unlock()
}

// Config 返回当前生效的配置快照（不含密码）。
func (m *Manager) Config() Config {
	m.mu.RLock()
	defer m.mu.RUnlock()
	return m.config
}

// SetConfig 更新运行时代理配置并通知已注册的连接池清理空闲连接。
func (m *Manager) SetConfig(cfg Config, password string) {
	m.mu.Lock()
	m.config = cfg
	m.password = password
	m.customURL = buildProxyURL(cfg, password)
	m.hasCached = false
	callbacks := append([]func(){}, m.onChange...)
	m.mu.Unlock()

	for _, fn := range callbacks {
		fn()
	}
}

// ProxyFunc 符合 http.Transport.Proxy 与 gorilla/websocket.Dialer.Proxy 签名。
func (m *Manager) ProxyFunc(req *http.Request) (*url.URL, error) {
	if req == nil || req.URL == nil {
		return nil, nil
	}
	m.mu.RLock()
	mode := m.config.Mode
	custom := m.customURL
	m.mu.RUnlock()

	switch mode {
	case ModeOff:
		return nil, nil
	case ModeCustom:
		if custom == nil {
			return nil, nil
		}
		cloned := *custom
		return &cloned, nil
	default:
		snap := m.systemSnapshot()
		if snap.fromEnv {
			return http.ProxyFromEnvironment(req)
		}
		target := snap.resolveForURL(req.URL)
		if target == nil {
			return nil, nil
		}
		cloned := *target
		return &cloned, nil
	}
}

// ProcessEnv 根据当前代理配置生成子进程环境变量（用于可选开启代理注入的 stdio MCP）。
func (m *Manager) ProcessEnv(base []string) []string {
	m.mu.RLock()
	mode := m.config.Mode
	custom := m.customURL
	m.mu.RUnlock()

	if mode == ModeSystem {
		snap := m.systemSnapshot()
		if snap.fromEnv {
			// Linux 等平台遵循当前环境变量，原样保留 base。
			return append([]string(nil), base...)
		}
		out := stripProxyEnv(base)
		if snap.httpProxy != nil {
			out = append(out, "HTTP_PROXY="+snap.httpProxy.String(), "http_proxy="+snap.httpProxy.String())
		}
		if snap.httpsProxy != nil {
			out = append(out, "HTTPS_PROXY="+snap.httpsProxy.String(), "https_proxy="+snap.httpsProxy.String())
		} else if snap.httpProxy != nil {
			out = append(out, "HTTPS_PROXY="+snap.httpProxy.String(), "https_proxy="+snap.httpProxy.String())
		}
		if snap.socksProxy != nil {
			out = append(out, "ALL_PROXY="+snap.socksProxy.String(), "all_proxy="+snap.socksProxy.String())
		}
		if len(snap.bypass) > 0 {
			joined := strings.Join(snap.bypass, ",")
			out = append(out, "NO_PROXY="+joined, "no_proxy="+joined)
		}
		return out
	}

	out := stripProxyEnv(base)
	if mode == ModeOff || custom == nil {
		return out
	}
	proxyStr := custom.String()
	out = append(out,
		"HTTP_PROXY="+proxyStr,
		"http_proxy="+proxyStr,
		"HTTPS_PROXY="+proxyStr,
		"https_proxy="+proxyStr,
		"ALL_PROXY="+proxyStr,
		"all_proxy="+proxyStr,
	)
	return out
}

func stripProxyEnv(env []string) []string {
	out := make([]string, 0, len(env))
	for _, entry := range env {
		key, _, ok := strings.Cut(entry, "=")
		if !ok {
			out = append(out, entry)
			continue
		}
		switch strings.ToUpper(key) {
		case "HTTP_PROXY", "HTTPS_PROXY", "ALL_PROXY", "NO_PROXY":
			continue
		default:
			out = append(out, entry)
		}
	}
	return out
}

func (m *Manager) systemSnapshot() systemProxySnapshot {
	now := m.now()
	m.mu.RLock()
	if m.hasCached && now.Sub(m.cachedAt) < systemProxyCacheTTL {
		snap := m.cachedSnap
		m.mu.RUnlock()
		return snap
	}
	detect := m.detect
	m.mu.RUnlock()

	snap := detect()
	m.mu.Lock()
	m.cachedSnap = snap
	m.cachedAt = now
	m.hasCached = true
	m.mu.Unlock()
	return snap
}
