package netproxy

import (
	"net"
	"net/url"
	"strings"
)

// parseScutilProxy 解析 macOS `scutil --proxy` 的标准输出。
func parseScutilProxy(output string) systemProxySnapshot {
	var snap systemProxySnapshot
	var (
		httpEnable, httpsEnable, socksEnable bool
		httpHost, httpPort                   string
		httpsHost, httpsPort                 string
		socksHost, socksPort                 string
		inExceptions                         bool
	)
	for _, rawLine := range strings.Split(output, "\n") {
		line := strings.TrimSpace(rawLine)
		if line == "" {
			continue
		}
		if inExceptions {
			if line == "}" {
				inExceptions = false
				continue
			}
			if idx := strings.Index(line, ":"); idx >= 0 {
				item := strings.TrimSpace(line[idx+1:])
				if item != "" {
					snap.bypass = append(snap.bypass, item)
				}
			}
			continue
		}
		if strings.HasPrefix(line, "ExceptionsList") && strings.Contains(line, "{") {
			inExceptions = true
			continue
		}
		idx := strings.Index(line, ":")
		if idx < 0 {
			continue
		}
		key := strings.TrimSpace(line[:idx])
		val := strings.TrimSpace(line[idx+1:])
		switch key {
		case "HTTPEnable":
			httpEnable = val == "1"
		case "HTTPProxy":
			httpHost = val
		case "HTTPPort":
			httpPort = val
		case "HTTPSEnable":
			httpsEnable = val == "1"
		case "HTTPSProxy":
			httpsHost = val
		case "HTTPSPort":
			httpsPort = val
		case "SOCKSEnable":
			socksEnable = val == "1"
		case "SOCKSProxy":
			socksHost = val
		case "SOCKSPort":
			socksPort = val
		}
	}
	if httpEnable && validProxyHost(httpHost) && validProxyPort(httpPort) {
		snap.httpProxy = &url.URL{Scheme: SchemeHTTP, Host: net.JoinHostPort(httpHost, httpPort)}
	}
	if httpsEnable && validProxyHost(httpsHost) && validProxyPort(httpsPort) {
		snap.httpsProxy = &url.URL{Scheme: SchemeHTTP, Host: net.JoinHostPort(httpsHost, httpsPort)}
	}
	if socksEnable && validProxyHost(socksHost) && validProxyPort(socksPort) {
		snap.socksProxy = &url.URL{Scheme: SchemeSOCKS5, Host: net.JoinHostPort(socksHost, socksPort)}
	}
	return snap
}

// parseWindowsProxy 解析 Windows Internet Settings 中的 ProxyServer 与 ProxyOverride。
func parseWindowsProxy(server, override string) systemProxySnapshot {
	var snap systemProxySnapshot
	server = strings.TrimSpace(server)
	if server != "" {
		if !strings.Contains(server, "=") {
			if u := parseSystemEndpoint(server, SchemeHTTP); u != nil {
				if u.Scheme == SchemeSOCKS5 {
					snap.socksProxy = u
				} else {
					snap.httpProxy = u
					snap.httpsProxy = u
				}
			}
		} else {
			for _, part := range strings.Split(server, ";") {
				part = strings.TrimSpace(part)
				if part == "" {
					continue
				}
				kv := strings.SplitN(part, "=", 2)
				if len(kv) != 2 {
					continue
				}
				key := strings.ToLower(strings.TrimSpace(kv[0]))
				val := strings.TrimSpace(kv[1])
				switch key {
				case "http":
					snap.httpProxy = parseSystemEndpoint(val, SchemeHTTP)
				case "https":
					snap.httpsProxy = parseSystemEndpoint(val, SchemeHTTP)
				case "socks", "socks5":
					snap.socksProxy = parseSystemEndpoint(val, SchemeSOCKS5)
				}
			}
		}
	}
	for _, entry := range strings.Split(override, ";") {
		entry = strings.TrimSpace(entry)
		if entry != "" {
			snap.bypass = append(snap.bypass, entry)
		}
	}
	return snap
}

func parseSystemEndpoint(raw, defaultScheme string) *url.URL {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return nil
	}
	candidate := raw
	if !strings.Contains(candidate, "://") {
		candidate = defaultScheme + "://" + candidate
	}
	u, err := url.Parse(candidate)
	if err != nil || u.Hostname() == "" {
		return nil
	}
	scheme := normalizeScheme(u.Scheme)
	if scheme != SchemeHTTP && scheme != SchemeSOCKS5 {
		scheme = defaultScheme
	}
	port := u.Port()
	if port == "" {
		return nil
	}
	if !validProxyHost(u.Hostname()) || !validProxyPort(port) {
		return nil
	}
	return &url.URL{
		Scheme: scheme,
		Host:   net.JoinHostPort(u.Hostname(), port),
		User:   u.User,
	}
}
