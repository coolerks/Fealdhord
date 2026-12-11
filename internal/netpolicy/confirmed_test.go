package netpolicy

import (
	"bufio"
	"context"
	"errors"
	"fmt"
	"net"
	"net/http"
	"net/netip"
	"strings"
	"sync/atomic"
	"testing"
)

func TestRestrictedFeedRequiresConfirmationBeforeDial(t *testing.T) {
	var dials atomic.Int32
	resolver := fixedResolver{[]netip.Addr{netip.MustParseAddr("192.168.4.7")}}
	client := newClient(resolver, func(_ context.Context, _, address string) (net.Conn, error) {
		dials.Add(1)
		if address != "192.168.4.7:80" {
			t.Errorf("连接地址 = %s", address)
		}
		return pipeResponse("200 OK", "", "feed"), nil
	})
	url := "http://nas.internal/feed?token=private"
	options := Request{RestrictedTargets: []string{}}
	_, err := client.Fetch(t.Context(), url, options)
	var confirmation *ConfirmationRequired
	if !errors.As(err, &confirmation) || confirmation.Target != "http://nas.internal:80 → 192.168.4.7:80" || dials.Load() != 0 {
		t.Fatalf("未在拨号前得到脱敏确认：%v, %+v, 拨号次数 %d", err, confirmation, dials.Load())
	}
	options.RestrictedTargets = []string{"http://nas.internal:80 → 192.168.4.8:80"}
	if _, err := client.Fetch(t.Context(), url, options); !errors.As(err, &confirmation) || dials.Load() != 0 {
		t.Fatalf("旧 DNS 授权不应放行新地址：%v, 拨号次数 %d", err, dials.Load())
	}
	options.RestrictedTargets = []string{confirmation.Target}
	got, err := client.Fetch(t.Context(), url, options)
	if err != nil || string(got.Body) != "feed" || dials.Load() != 1 {
		t.Fatalf("确认后抓取失败：%v, %s, 拨号次数 %d", err, got.Body, dials.Load())
	}
	if _, err := client.Fetch(t.Context(), url, Request{}); !errors.Is(err, ErrBlocked) || dials.Load() != 1 {
		t.Fatalf("默认请求不应继承授权：%v, 拨号次数 %d", err, dials.Load())
	}
}

func TestRestrictedRedirectConfirmsEachNewTarget(t *testing.T) {
	var first, second atomic.Int32
	client := newClient(fixedResolver{[]netip.Addr{netip.MustParseAddr("8.8.8.8")}}, func(_ context.Context, _, address string) (net.Conn, error) {
		switch address {
		case "8.8.8.8:80":
			return pipeResponse("302 Found", "Location: http://127.0.0.1:8080/rss\r\n", ""), nil
		case "127.0.0.1:8080":
			first.Add(1)
			return pipeResponse("302 Found", "Location: http://127.0.0.1:9090/rss\r\n", ""), nil
		case "127.0.0.1:9090":
			second.Add(1)
			return pipeResponse("200 OK", "", "feed"), nil
		default:
			return nil, fmt.Errorf("意外连接地址 %s", address)
		}
	})
	options := Request{RestrictedTargets: []string{}}
	var confirmation *ConfirmationRequired
	const publicURL = "http://feed.example/rss"
	if _, err := client.Fetch(t.Context(), publicURL, options); !errors.As(err, &confirmation) || !strings.Contains(confirmation.Target, ":8080") || first.Load() != 0 {
		t.Fatalf("第一次受限跳转未停下：%v，拨号 %d 次", err, first.Load())
	}
	options.RestrictedTargets = append(options.RestrictedTargets, confirmation.Target)
	if _, err := client.Fetch(t.Context(), publicURL, options); !errors.As(err, &confirmation) || !strings.Contains(confirmation.Target, ":9090") || first.Load() != 1 || second.Load() != 0 {
		t.Fatalf("第二次受限跳转未停下：%v，拨号 %d、%d 次", err, first.Load(), second.Load())
	}
	options.RestrictedTargets = append(options.RestrictedTargets, confirmation.Target)
	if response, err := client.Fetch(t.Context(), publicURL, options); err != nil || string(response.Body) != "feed" || second.Load() != 1 {
		t.Fatalf("逐跳确认后抓取失败：%v，拨号 %d 次", err, second.Load())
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
