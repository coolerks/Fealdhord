package netproxy

import (
	"net"
	"net/netip"
	"net/url"
	"strings"
)

// systemProxySnapshot 描述某一时刻探测到的静态系统代理配置。
type systemProxySnapshot struct {
	httpProxy  *url.URL
	httpsProxy *url.URL
	socksProxy *url.URL
	bypass     []string
	fromEnv    bool // Linux 等平台回退到环境变量
}

// resolveForURL 根据目标 URL 选出对应的静态系统代理，若命中绕过规则则返回 nil。
func (s systemProxySnapshot) resolveForURL(target *url.URL) *url.URL {
	if target == nil {
		return nil
	}
	if matchesBypass(target.Hostname(), target.Port(), s.bypass) {
		return nil
	}
	switch strings.ToLower(target.Scheme) {
	case "https", "wss":
		if s.httpsProxy != nil {
			return s.httpsProxy
		}
		if s.socksProxy != nil {
			return s.socksProxy
		}
		return s.httpProxy
	case "http", "ws":
		if s.httpProxy != nil {
			return s.httpProxy
		}
		return s.socksProxy
	default:
		if s.socksProxy != nil {
			return s.socksProxy
		}
		if s.httpsProxy != nil {
			return s.httpsProxy
		}
		return s.httpProxy
	}
}

// matchesBypass 判断目标主机和端口是否命中系统代理绕过规则列表。
// 兼容 macOS ExceptionsList 与 Windows ProxyOverride 常见写法：
// <local>、localhost、*.example.com、.example.com、127.0.0.1、192.168.0.0/16、169.254/16、host:port、通配符 *。
func matchesBypass(host, port string, rules []string) bool {
	host = strings.ToLower(strings.TrimSuffix(strings.TrimSpace(host), "."))
	if host == "" {
		return false
	}
	ip, isIP := parseHostIP(host)
	for _, raw := range rules {
		rule := strings.ToLower(strings.TrimSpace(raw))
		if rule == "" {
			continue
		}
		if rule == "<local>" {
			if isLocalTarget(host, ip, isIP) {
				return true
			}
			continue
		}
		// 去除可选 scheme 前缀（如 http://localhost）
		if idx := strings.Index(rule, "://"); idx >= 0 {
			rule = rule[idx+3:]
		}
		if idx := strings.IndexByte(rule, '/'); idx >= 0 {
			// 先尝试 CIDR 匹配（如 169.254/16 或 10.0.0.0/8）
			if isIP && matchesCIDR(ip, rule) {
				return true
			}
			continue
		}
		ruleHost, rulePort := splitRuleHostPort(rule)
		if rulePort != "" && port != "" && rulePort != port {
			continue
		}
		if rulePort != "" && port == "" {
			continue
		}
		if matchesHostPattern(host, ruleHost) {
			return true
		}
	}
	return false
}

func parseHostIP(host string) (netip.Addr, bool) {
	trimmed := strings.TrimPrefix(strings.TrimSuffix(host, "]"), "[")
	if addr, err := netip.ParseAddr(trimmed); err == nil {
		return addr.Unmap(), true
	}
	return netip.Addr{}, false
}

func isLocalTarget(host string, ip netip.Addr, isIP bool) bool {
	if isIP {
		return ip.IsLoopback()
	}
	// 无点号的短主机名（如 localhost、intranet）属于 <local>
	return !strings.Contains(host, ".")
}

func splitRuleHostPort(rule string) (string, string) {
	if strings.HasPrefix(rule, "[") {
		if h, p, err := net.SplitHostPort(rule); err == nil {
			return strings.TrimPrefix(strings.TrimSuffix(h, "]"), "["), p
		}
		return strings.TrimPrefix(strings.TrimSuffix(rule, "]"), "["), ""
	}
	if strings.Count(rule, ":") == 1 {
		if h, p, err := net.SplitHostPort(rule); err == nil {
			return h, p
		}
	}
	return rule, ""
}

func matchesCIDR(ip netip.Addr, raw string) bool {
	if prefix, err := netip.ParsePrefix(raw); err == nil {
		return prefix.Contains(ip)
	}
	// 兼容 macOS 缩写网段，如 169.254/16 或 10/8
	parts := strings.SplitN(raw, "/", 2)
	if len(parts) != 2 {
		return false
	}
	octets := strings.Split(parts[0], ".")
	if len(octets) >= 1 && len(octets) < 4 {
		for len(octets) < 4 {
			octets = append(octets, "0")
		}
		expanded := strings.Join(octets, ".") + "/" + parts[1]
		if prefix, err := netip.ParsePrefix(expanded); err == nil {
			return prefix.Contains(ip)
		}
	}
	return false
}

func matchesHostPattern(host, pattern string) bool {
	pattern = strings.TrimSuffix(pattern, ".")
	if pattern == "" {
		return false
	}
	if pattern == "*" {
		return true
	}
	if strings.HasPrefix(pattern, "*.") {
		suffix := pattern[1:] // ".example.com"
		return strings.HasSuffix(host, suffix) || host == pattern[2:]
	}
	if strings.HasPrefix(pattern, ".") {
		return strings.HasSuffix(host, pattern) || host == pattern[1:]
	}
	if strings.Contains(pattern, "*") {
		return wildcardMatch(pattern, host)
	}
	return host == pattern
}

// wildcardMatch 支持通配符 '*' 的简单线性匹配。
func wildcardMatch(pattern, s string) bool {
	pi, si := 0, 0
	starIdx, matchIdx := -1, 0
	for si < len(s) {
		if pi < len(pattern) && pattern[pi] == s[si] {
			pi++
			si++
		} else if pi < len(pattern) && pattern[pi] == '*' {
			starIdx = pi
			matchIdx = si
			pi++
		} else if starIdx != -1 {
			pi = starIdx + 1
			matchIdx++
			si = matchIdx
		} else {
			return false
		}
	}
	for pi < len(pattern) && pattern[pi] == '*' {
		pi++
	}
	return pi == len(pattern)
}
