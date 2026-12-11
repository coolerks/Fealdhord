package netpolicy

import (
	"context"
	"net"
	"net/http"
	"net/netip"
	"net/url"
	"slices"
	"strings"
)

const MaxRestrictedTargets = 12

// ConfirmationRequired carries only the origin and connection address.
type ConfirmationRequired struct {
	Target string
}

func (e *ConfirmationRequired) Error() string { return "需要确认受限订阅地址" }
func (e *ConfirmationRequired) Unwrap() error { return ErrBlocked }

type restrictedTargetsKey struct{}
type pinnedRouteKey struct{}
type pinnedRoute struct {
	addresses []string
	pending   string
}

type confirmedTransport struct {
	transport *http.Transport
	lookup    resolver
}

func newConfirmedTransport(base *http.Transport, lookup resolver, dial dialFunc) *confirmedTransport {
	transport := base.Clone()
	// 每跳使用该请求刚校验的地址，避免复用先前建立的连接。
	transport.DisableKeepAlives = true
	transport.DialContext = func(ctx context.Context, network, address string) (net.Conn, error) {
		route, ok := ctx.Value(pinnedRouteKey{}).(pinnedRoute)
		if !ok {
			return nil, ErrBlocked
		}
		var last error
		for _, address := range route.addresses {
			conn, err := dial(ctx, network, address)
			if err == nil {
				return conn, nil
			}
			last = err
		}
		if route.pending != "" && ctx.Err() == nil {
			return nil, &ConfirmationRequired{Target: route.pending}
		}
		return nil, last
	}
	return &confirmedTransport{transport: transport, lookup: lookup}
}

func restrictedHost(host string) bool {
	return host == "localhost" || strings.HasSuffix(host, ".localhost") ||
		strings.HasSuffix(host, ".local") || strings.HasSuffix(host, ".internal")
}

func (t *confirmedTransport) RoundTrip(req *http.Request) (*http.Response, error) {
	target, err := NormalizeURLSyntax(req.URL.String())
	if err != nil {
		return nil, err
	}
	u, err := url.Parse(target)
	if err != nil {
		return nil, ErrInvalidURL
	}
	host, port := u.Hostname(), u.Port()
	if port == "" {
		port = "80"
		if u.Scheme == "https" {
			port = "443"
		}
	}
	ip, literalErr := netip.ParseAddr(host)
	ips := []netip.Addr{ip}
	if literalErr != nil {
		ips, err = t.lookup.LookupNetIP(req.Context(), "ip", host)
		if err != nil {
			return nil, err
		}
	}
	var public, confirmed []string
	var pending string
	approved, _ := req.Context().Value(restrictedTargetsKey{}).([]string)
	for _, ip := range ips {
		ip = ip.Unmap()
		if !ip.IsValid() {
			continue
		}
		address := net.JoinHostPort(ip.String(), port)
		if !restrictedHost(host) && (publicIP(ip) || (literalErr != nil && fakeIPRange.Contains(ip))) {
			public = append(public, address)
			continue
		}
		key := u.Scheme + "://" + net.JoinHostPort(host, port) + " → " + address
		if slices.Contains(approved, key) {
			confirmed = append(confirmed, address)
		} else if pending == "" {
			pending = key
		}
	}
	pinned := append(public, confirmed...)
	if len(pinned) == 0 {
		if pending != "" {
			return nil, &ConfirmationRequired{Target: pending}
		}
		return nil, ErrBlocked
	}
	checked := req.Clone(context.WithValue(req.Context(), pinnedRouteKey{}, pinnedRoute{addresses: pinned, pending: pending}))
	checked.URL = u
	return t.transport.RoundTrip(checked)
}
