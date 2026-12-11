package netpolicy

import (
	"bufio"
	"context"
	"errors"
	"fmt"
	"net"
	"net/http"
	"net/netip"
	"testing"
)

func TestSubscriptionFollowsLocalDNSAndRedirects(t *testing.T) {
	resolver := fixedResolver{[]netip.Addr{netip.MustParseAddr("192.168.4.7")}}
	client := newClient(resolver, func(_ context.Context, _, address string) (net.Conn, error) {
		switch address {
		case "192.168.4.7:80":
			return pipeResponse("302 Found", "Location: http://127.0.0.1:8080/feed\r\n", ""), nil
		case "127.0.0.1:8080":
			return pipeResponse("200 OK", "", "feed"), nil
		default:
			return nil, fmt.Errorf("意外连接地址 %s", address)
		}
	})
	t.Cleanup(client.CloseIdleConnections)

	for _, raw := range []string{"http://nas.internal/rss", "http://nas.example/rss", "http://127.0.0.1:8080/feed"} {
		got, err := client.Fetch(t.Context(), raw, Request{Subscription: true})
		if err != nil || got.URL != "http://127.0.0.1:8080/feed" || string(got.Body) != "feed" {
			t.Fatalf("订阅 %s 未完成：%+v, %v", raw, got, err)
		}
		if _, err := client.Fetch(t.Context(), raw, Request{}); !errors.Is(err, ErrBlocked) {
			t.Fatalf("默认抓取错误：%v", err)
		}
	}
}

func pipeResponse(status, header, body string) net.Conn {
	client, server := net.Pipe()
	go func() {
		defer server.Close()
		req, err := http.ReadRequest(bufio.NewReader(server))
		if err != nil {
			return
		}
		defer req.Body.Close()
		_, _ = fmt.Fprintf(server, "HTTP/1.1 %s\r\n%sContent-Length: %d\r\n\r\n%s", status, header, len(body), body)
	}()
	return client
}
