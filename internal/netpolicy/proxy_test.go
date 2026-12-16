package netpolicy

import (
	"bufio"
	"context"
	"errors"
	"io"
	"net"
	"net/http"
	"net/netip"
	"net/url"
	"strings"
	"testing"
)

type failingResolver struct{}

func (failingResolver) LookupNetIP(context.Context, string, string) ([]netip.Addr, error) {
	return nil, errors.New("dns should not be called when proxied")
}

func TestFetchThroughProxyAllowsLoopbackProxyAndBlocksPrivateTarget(t *testing.T) {
	var dialedAddr string
	dial := func(_ context.Context, _, address string) (net.Conn, error) {
		dialedAddr = address
		clientConn, serverConn := net.Pipe()
		go func() {
			defer serverConn.Close()
			req, err := http.ReadRequest(bufio.NewReader(serverConn))
			if err != nil {
				return
			}
			body := "proxied:" + req.URL.String()
			resp := &http.Response{
				StatusCode:    http.StatusOK,
				ProtoMajor:    1,
				ProtoMinor:    1,
				Header:        http.Header{"Content-Type": []string{"text/plain"}},
				ContentLength: int64(len(body)),
				Body:          io.NopCloser(strings.NewReader(body)),
			}
			_ = resp.Write(serverConn)
		}()
		return clientConn, nil
	}

	proxyURL, _ := url.Parse("http://127.0.0.1:7890")
	client := newClientWithProxy(failingResolver{}, dial, func(*http.Request) (*url.URL, error) {
		return proxyURL, nil
	})

	// 公网目标经由本地 127.0.0.1 代理访问成功，且不触发本地 DNS 解析。
	resp, err := client.Fetch(context.Background(), "http://example.com/feed.xml", Request{})
	if err != nil {
		t.Fatalf("expected proxied fetch to succeed, got %v", err)
	}
	if dialedAddr != "127.0.0.1:7890" {
		t.Fatalf("expected dial to proxy 127.0.0.1:7890, got %s", dialedAddr)
	}
	if string(resp.Body) != "proxied:http://example.com/feed.xml" {
		t.Fatalf("unexpected response body: %q", string(resp.Body))
	}

	// 非订阅目标仍禁止字面量私网地址（保留 SSRF 防护）。
	if _, err := client.Fetch(context.Background(), "http://127.0.0.1/secret", Request{}); !errors.Is(err, ErrBlocked) {
		t.Fatalf("expected ErrBlocked for private target under proxy, got %v", err)
	}
}
