// Package netpolicy 是 Feed、网页发现与媒体的唯一受控 HTTP 出口。
package netpolicy

import (
	"bytes"
	"compress/gzip"
	"context"
	"errors"
	"io"
	"net"
	"net/http"
	"net/netip"
	"net/url"
	"strconv"
	"strings"
	"time"

	"github.com/coolerks/Fealdhord/internal/netproxy"
	"golang.org/x/net/idna"
)

const FeedLimit int64 = 10 << 20
const ImageLimit int64 = 8 << 20

var (
	ErrBlocked    = errors.New("网络目标不被允许")
	ErrInvalidURL = errors.New("网址无效")
	ErrTooLarge   = errors.New("响应超过大小限制")
	ErrEncoding   = errors.New("响应压缩格式不支持")
)

type Request struct {
	HTMLHeadOnly               bool // 图标发现只消费有限的 HTML 前缀，其他请求仍严格校验全长。
	Subscription               bool // RSS 查找与同步使用系统可访问的 HTTP(S) 地址。
	MaxBytes                   int64
	Timeout                    time.Duration
	ETag, LastModified, Accept string
}
type Response struct {
	URL    string
	Status int
	Header http.Header
	Body   []byte
}
type Fetcher interface {
	Fetch(context.Context, string, Request) (Response, error)
}
type Client struct {
	client       *http.Client
	subscription *http.Client
	slots        chan struct{}
}
type resolver interface {
	LookupNetIP(context.Context, string, string) ([]netip.Addr, error)
}
type dialFunc func(context.Context, string, string) (net.Conn, error)

type proxyFunc func(*http.Request) (*url.URL, error)

type proxyAwareTransport struct {
	direct  *http.Transport
	proxied *http.Transport
	proxy   proxyFunc
}

func (t *proxyAwareTransport) RoundTrip(req *http.Request) (*http.Response, error) {
	if t.proxy != nil {
		proxyURL, err := t.proxy(req)
		if err != nil {
			return nil, err
		}
		if proxyURL != nil {
			return t.proxied.RoundTrip(req)
		}
	}
	return t.direct.RoundTrip(req)
}

func (t *proxyAwareTransport) CloseIdleConnections() {
	t.direct.CloseIdleConnections()
	t.proxied.CloseIdleConnections()
}

func New() *Client {
	return newClientWithProxy(
		net.DefaultResolver,
		(&net.Dialer{Timeout: 10 * time.Second, KeepAlive: 30 * time.Second}).DialContext,
		netproxy.ProxyFunc,
	)
}
func newClient(lookup resolver, dial dialFunc) *Client {
	return newClientWithProxy(lookup, dial, nil)
}
func newClientWithProxy(lookup resolver, dial dialFunc, proxy proxyFunc) *Client {
	newHTTPClient := func(subscription bool) *http.Client {
		direct := &http.Transport{
			Proxy: nil, DisableCompression: true, ForceAttemptHTTP2: false,
			MaxIdleConns: 8, MaxIdleConnsPerHost: 2, MaxConnsPerHost: 2, IdleConnTimeout: time.Minute,
			TLSHandshakeTimeout: 10 * time.Second, ResponseHeaderTimeout: 15 * time.Second, MaxResponseHeaderBytes: 64 << 10,
			DialContext: func(ctx context.Context, network, address string) (net.Conn, error) {
				host, port, err := net.SplitHostPort(address)
				if err != nil {
					return nil, ErrInvalidURL
				}
				ips, err := resolve(ctx, lookup, host, subscription)
				if err != nil {
					return nil, err
				}
				var last error
				for _, ip := range ips {
					conn, err := dial(ctx, network, net.JoinHostPort(ip.String(), port))
					if err == nil {
						return conn, nil
					}
					last = err
				}
				return nil, last
			},
		}
		proxied := &http.Transport{
			Proxy: proxy, DisableCompression: true, ForceAttemptHTTP2: false,
			MaxIdleConns: 8, MaxIdleConnsPerHost: 2, MaxConnsPerHost: 2, IdleConnTimeout: time.Minute,
			TLSHandshakeTimeout: 10 * time.Second, ResponseHeaderTimeout: 15 * time.Second, MaxResponseHeaderBytes: 64 << 10,
			DialContext: dial,
		}
		rt := &proxyAwareTransport{direct: direct, proxied: proxied, proxy: proxy}
		return &http.Client{Transport: rt, CheckRedirect: func(req *http.Request, via []*http.Request) error {
			if len(via) > 5 {
				return ErrBlocked
			}
			if _, err := normalizeURL(req.URL.String(), subscription); err != nil {
				return err
			}
			useProxy := false
			if proxy != nil {
				if p, err := proxy(req); err == nil && p != nil {
					useProxy = true
				}
			}
			if !subscription && !useProxy {
				if _, err := resolve(req.Context(), lookup, req.URL.Hostname(), false); err != nil {
					return err
				}
			}
			// 不允许跨站继承任何调用者的条件请求或敏感 Header。
			if len(via) > 0 && via[0].URL.Host != req.URL.Host {
				for _, key := range []string{"Authorization", "Cookie", "Proxy-Authorization", "If-None-Match", "If-Modified-Since", "Referer"} {
					req.Header.Del(key)
				}
			}
			return nil
		}}
	}
	return &Client{slots: make(chan struct{}, 4), client: newHTTPClient(false), subscription: newHTTPClient(true)}
}

func (c *Client) CloseIdleConnections() {
	c.client.CloseIdleConnections()
	c.subscription.CloseIdleConnections()
}

func NormalizeURL(raw string) (string, error) {
	return normalizeURL(raw, false)
}

// NormalizeURLSyntax checks the URL format. Network access still requires a policy check.
func NormalizeURLSyntax(raw string) (string, error) {
	return normalizeURL(raw, true)
}

func normalizeURL(raw string, allowRestrictedSyntax bool) (string, error) {
	if len(raw) > 8192 {
		return "", ErrInvalidURL
	}
	u, err := url.Parse(strings.TrimSpace(raw))
	if err != nil || u == nil || u.User != nil || u.Hostname() == "" || u.Opaque != "" {
		return "", ErrInvalidURL
	}
	u.Scheme = strings.ToLower(u.Scheme)
	if u.Scheme != "http" && u.Scheme != "https" {
		return "", ErrInvalidURL
	}
	host := strings.TrimSuffix(strings.ToLower(u.Hostname()), ".")
	if strings.Contains(host, "%") || host == "" {
		return "", ErrInvalidURL
	}
	if ip, err := netip.ParseAddr(host); err == nil {
		if !allowRestrictedSyntax && !publicIP(ip) {
			return "", ErrBlocked
		}
		host = ip.Unmap().String()
	} else {
		host, err = idna.Lookup.ToASCII(host)
		if err != nil || host == "" {
			return "", ErrInvalidURL
		}
		if !allowRestrictedSyntax && (host == "localhost" || strings.HasSuffix(host, ".localhost") || strings.HasSuffix(host, ".local") || strings.HasSuffix(host, ".internal")) {
			return "", ErrBlocked
		}
	}
	port := u.Port()
	if port != "" {
		n, err := strconv.Atoi(port)
		if err != nil || n < 1 || n > 65535 {
			return "", ErrInvalidURL
		}
	}
	if u.Scheme == "http" && port == "80" || u.Scheme == "https" && port == "443" {
		port = ""
	}
	if port != "" {
		u.Host = net.JoinHostPort(host, port)
	} else if strings.Contains(host, ":") {
		u.Host = "[" + host + "]"
	} else {
		u.Host = host
	}
	if u.Path == "" {
		u.Path = "/"
	}
	u.Fragment = ""
	return u.String(), nil
}

var fakeIPRange = netip.MustParsePrefix("198.18.0.0/15")

var reserved = []netip.Prefix{
	netip.MustParsePrefix("0.0.0.0/8"), netip.MustParsePrefix("100.64.0.0/10"), netip.MustParsePrefix("192.0.0.0/24"),
	netip.MustParsePrefix("192.0.2.0/24"), netip.MustParsePrefix("192.88.99.0/24"), fakeIPRange,
	netip.MustParsePrefix("198.51.100.0/24"), netip.MustParsePrefix("203.0.113.0/24"), netip.MustParsePrefix("240.0.0.0/4"),
	netip.MustParsePrefix("::/96"), netip.MustParsePrefix("64:ff9b::/96"), netip.MustParsePrefix("64:ff9b:1::/48"),
	netip.MustParsePrefix("100::/64"), netip.MustParsePrefix("2001::/23"), netip.MustParsePrefix("2001:db8::/32"), netip.MustParsePrefix("2002::/16"),
}

func publicIP(ip netip.Addr) bool {
	ip = ip.Unmap()
	if !ip.IsValid() || !ip.IsGlobalUnicast() || ip.IsPrivate() || ip.IsLoopback() || ip.IsLinkLocalUnicast() {
		return false
	}
	if ip.Is6() && !netip.MustParsePrefix("2000::/3").Contains(ip) {
		return false
	}
	for _, prefix := range reserved {
		if prefix.Contains(ip) {
			return false
		}
	}
	return true
}
func resolve(ctx context.Context, lookup resolver, host string, subscription bool) ([]netip.Addr, error) {
	if ip, err := netip.ParseAddr(host); err == nil {
		if !subscription && !publicIP(ip) {
			return nil, ErrBlocked
		}
		return []netip.Addr{ip.Unmap()}, nil
	}
	ips, err := lookup.LookupNetIP(ctx, "ip", host)
	if err != nil {
		return nil, err
	}
	// 系统 DNS 可以同时返回可用的公网地址和私有地址。
	// 域名解析得到的 Fake-IP 交给本机代理处理。拨号使用筛出的固定 IP。
	allowed := make([]netip.Addr, 0, len(ips))
	for _, ip := range ips {
		if ip.IsValid() && (subscription || publicIP(ip) || fakeIPRange.Contains(ip.Unmap())) {
			allowed = append(allowed, ip.Unmap())
		}
	}
	if len(allowed) == 0 {
		return nil, ErrBlocked
	}
	return allowed, nil
}
func (c *Client) Fetch(ctx context.Context, raw string, options Request) (Response, error) {
	client := c.client
	if options.Subscription {
		client = c.subscription
	}
	target, err := normalizeURL(raw, options.Subscription)
	if err != nil {
		return Response{}, err
	}
	limit := options.MaxBytes
	if limit <= 0 || limit > FeedLimit {
		limit = FeedLimit
	}
	timeout := options.Timeout
	if timeout <= 0 || timeout > 20*time.Second {
		timeout = 20 * time.Second
	}
	ctx, cancel := context.WithTimeout(ctx, timeout)
	defer cancel()
	select {
	case c.slots <- struct{}{}:
		defer func() { <-c.slots }()
	case <-ctx.Done():
		return Response{}, ctx.Err()
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, target, nil)
	if err != nil {
		return Response{}, ErrInvalidURL
	}
	req.Header.Set("User-Agent", "Fealdhord/0.1 RSS Reader")
	req.Header.Set("Accept-Encoding", "gzip")
	if options.Accept != "" {
		req.Header.Set("Accept", options.Accept)
	}
	if options.ETag != "" {
		req.Header.Set("If-None-Match", options.ETag)
	}
	if options.LastModified != "" {
		req.Header.Set("If-Modified-Since", options.LastModified)
	}
	response, err := client.Do(req)
	if err != nil {
		return Response{}, err
	}
	defer response.Body.Close()
	result := Response{URL: response.Request.URL.String(), Status: response.StatusCode, Header: response.Header.Clone()}
	if response.StatusCode == http.StatusNotModified {
		return result, nil
	}
	if !options.HTMLHeadOnly && response.ContentLength > limit {
		return Response{}, ErrTooLarge
	}
	compressed := &budgetReader{reader: response.Body, remaining: limit}
	var body io.Reader = compressed
	switch strings.ToLower(strings.TrimSpace(response.Header.Get("Content-Encoding"))) {
	case "", "identity":
	case "gzip":
		reader, err := gzip.NewReader(compressed)
		if err != nil {
			return Response{}, err
		}
		defer reader.Close()
		body = reader
	default:
		return Response{}, ErrEncoding
	}
	if options.HTMLHeadOnly {
		result.Body, err = readHTMLHead(body, limit)
		return result, err
	}
	result.Body, err = io.ReadAll(io.LimitReader(body, limit+1))
	if err != nil {
		return Response{}, err
	}
	if int64(len(result.Body)) > limit {
		return Response{}, ErrTooLarge
	}
	return result, nil
}

type budgetReader struct {
	reader    io.Reader
	remaining int64
}

func (r *budgetReader) Read(p []byte) (int, error) {
	if int64(len(p)) > r.remaining+1 {
		p = p[:r.remaining+1]
	}
	n, err := r.reader.Read(p)
	r.remaining -= int64(n)
	if r.remaining < 0 {
		return n, ErrTooLarge
	}
	return n, err
}

func readHTMLHead(body io.Reader, limit int64) ([]byte, error) {
	r := io.LimitReader(body, limit)
	buf := make([]byte, 4096)
	var data []byte
	for {
		n, err := r.Read(buf)
		start := max(0, len(data)-7)
		data = append(data, buf[:n]...)
		if bytes.Contains(bytes.ToLower(data[start:]), []byte("</head>")) || err == io.EOF || err == ErrTooLarge {
			return data, nil
		}
		if err != nil {
			return nil, err
		}
	}
}
