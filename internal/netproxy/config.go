// Package netproxy 提供应用级统一网络代理配置、系统代理探测与动态代理路由。
package netproxy

import (
	"errors"
	"net"
	"net/netip"
	"net/url"
	"strconv"
	"strings"
)

const (
	ModeSystem = "system"
	ModeCustom = "custom"
	ModeOff    = "off"

	SchemeHTTP   = "http"
	SchemeSOCKS5 = "socks5"

	maxFieldLength = 4096
)

var (
	ErrInvalidMode   = errors.New("InvalidProxyMode")
	ErrInvalidScheme = errors.New("InvalidProxyScheme")
	ErrInvalidHost   = errors.New("InvalidProxyHost")
	ErrInvalidPort   = errors.New("InvalidProxyPort")
	ErrInvalidAuth   = errors.New("InvalidProxyAuth")
	ErrStorage       = errors.New("ProxyStorageError")
	ErrCredential    = errors.New("ProxyCredentialError")
)

// Config 描述持久化与返回给前端的网络代理配置（不含明文密码）。
type Config struct {
	Mode        string `json:"mode"`
	Scheme      string `json:"scheme,omitempty"`
	Host        string `json:"host,omitempty"`
	Port        string `json:"port,omitempty"`
	Username    string `json:"username,omitempty"`
	PasswordSet bool   `json:"passwordSet,omitempty"`
}

// UpdateInput 描述前端提交的网络代理更新请求。
type UpdateInput struct {
	Mode          string `json:"mode"`
	Scheme        string `json:"scheme,omitempty"`
	Host          string `json:"host,omitempty"`
	Port          string `json:"port,omitempty"`
	Username      string `json:"username,omitempty"`
	Password      string `json:"password,omitempty"`
	ClearPassword bool   `json:"clearPassword,omitempty"`
}

// DefaultConfig 返回默认配置（遵循系统设置）。
func DefaultConfig() Config {
	return Config{
		Mode:   ModeSystem,
		Scheme: SchemeHTTP,
	}
}

// NormalizeAndValidate 规范化并校验代理配置及密码。
// 当 Mode 为 custom 时，要求 Host 和 Port 必填且合法；
// 当 Mode 为 system 或 off 时，保留已填写字段但跳过 Host/Port 必填校验。
func NormalizeAndValidate(cfg Config, password string) (Config, string, error) {
	mode := strings.ToLower(strings.TrimSpace(cfg.Mode))
	if mode == "" {
		mode = ModeSystem
	}
	switch mode {
	case ModeSystem, ModeCustom, ModeOff:
	default:
		return Config{}, "", ErrInvalidMode
	}

	scheme := normalizeScheme(cfg.Scheme)
	host := strings.TrimSpace(cfg.Host)
	port := strings.TrimSpace(cfg.Port)
	username := strings.TrimSpace(cfg.Username)

	// 兼容用户直接粘贴带 scheme 或 port 的地址（如 socks5h://127.0.0.1:7890）。
	if strings.Contains(host, "://") {
		if parsed, err := url.Parse(host); err == nil && parsed.Hostname() != "" {
			if s := normalizeScheme(parsed.Scheme); s != "" {
				scheme = s
			}
			host = parsed.Hostname()
			if port == "" && parsed.Port() != "" {
				port = parsed.Port()
			}
		}
	}

	if scheme == "" {
		scheme = SchemeHTTP
	}
	if scheme != SchemeHTTP && scheme != SchemeSOCKS5 {
		return Config{}, "", ErrInvalidScheme
	}

	if len(host) > 255 || len(port) > 16 || len(username) > maxFieldLength || len(password) > maxFieldLength {
		return Config{}, "", ErrInvalidHost
	}
	if containsControl(host) || containsControl(port) || containsControl(username) || containsControl(password) {
		return Config{}, "", ErrInvalidAuth
	}

	// 去除 IPv6 地址外层方括号，统一由 net.JoinHostPort 格式化。
	if strings.HasPrefix(host, "[") && strings.HasSuffix(host, "]") {
		inner := host[1 : len(host)-1]
		if _, err := netip.ParseAddr(inner); err == nil {
			host = inner
		}
	}

	if mode == ModeCustom {
		if !validProxyHost(host) {
			return Config{}, "", ErrInvalidHost
		}
		if !validProxyPort(port) {
			return Config{}, "", ErrInvalidPort
		}
		if password != "" && username == "" {
			return Config{}, "", ErrInvalidAuth
		}
	} else {
		// 非 custom 模式下如果有填写但非法，不阻断切回 system/off，但校验密码与用户名配对。
		if host != "" && !validProxyHost(host) {
			host = ""
		}
		if port != "" && !validProxyPort(port) {
			port = ""
		}
		if password != "" && username == "" {
			password = ""
		}
	}

	out := Config{
		Mode:        mode,
		Scheme:      scheme,
		Host:        host,
		Port:        port,
		Username:    username,
		PasswordSet: password != "",
	}
	return out, password, nil
}

func normalizeScheme(raw string) string {
	switch strings.ToLower(strings.TrimSpace(raw)) {
	case "", SchemeHTTP:
		return SchemeHTTP
	case SchemeSOCKS5, "socks5h":
		return SchemeSOCKS5
	default:
		return strings.ToLower(strings.TrimSpace(raw))
	}
}

func validProxyHost(host string) bool {
	if host == "" || len(host) > 255 {
		return false
	}
	if strings.ContainsAny(host, " \t\r\n/?#@\\") {
		return false
	}
	if _, err := netip.ParseAddr(host); err == nil {
		return true
	}
	if strings.Contains(host, ":") {
		return false
	}
	return true
}

func validProxyPort(port string) bool {
	if port == "" {
		return false
	}
	n, err := strconv.Atoi(port)
	return err == nil && n >= 1 && n <= 65535
}

func containsControl(s string) bool {
	return strings.ContainsAny(s, "\r\n\x00")
}

// buildProxyURL 将已校验的自定义配置构造为 *url.URL。
func buildProxyURL(cfg Config, password string) *url.URL {
	if cfg.Mode != ModeCustom || cfg.Host == "" || cfg.Port == "" {
		return nil
	}
	scheme := cfg.Scheme
	if scheme == "" {
		scheme = SchemeHTTP
	}
	u := &url.URL{
		Scheme: scheme,
		Host:   net.JoinHostPort(cfg.Host, cfg.Port),
	}
	if cfg.Username != "" {
		u.User = url.UserPassword(cfg.Username, password)
	}
	return u
}
