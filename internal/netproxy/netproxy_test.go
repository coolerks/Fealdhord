package netproxy

import (
	"context"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"sync/atomic"
	"testing"

	"github.com/zalando/go-keyring"
)

type memoryCreds struct {
	items map[string]string
}

func (m *memoryCreds) Get(ref string) (string, error) {
	v, ok := m.items[ref]
	if !ok {
		return "", keyring.ErrNotFound
	}
	return v, nil
}

func (m *memoryCreds) Set(ref, secret string) error {
	if m.items == nil {
		m.items = map[string]string{}
	}
	m.items[ref] = secret
	return nil
}

func (m *memoryCreds) Delete(ref string) error {
	if _, ok := m.items[ref]; !ok {
		return keyring.ErrNotFound
	}
	delete(m.items, ref)
	return nil
}

func TestNormalizeAndValidate(t *testing.T) {
	t.Run("custom http and pasted socks5h url", func(t *testing.T) {
		cfg, pass, err := NormalizeAndValidate(Config{
			Mode:     ModeCustom,
			Scheme:   "socks5h",
			Host:     "socks5h://127.0.0.1:7891",
			Username: "alice",
		}, "secret")
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		if cfg.Scheme != SchemeSOCKS5 || cfg.Host != "127.0.0.1" || cfg.Port != "7891" || !cfg.PasswordSet || pass != "secret" {
			t.Fatalf("unexpected normalized config: %+v pass=%q", cfg, pass)
		}
	})

	t.Run("rejects https scheme", func(t *testing.T) {
		_, _, err := NormalizeAndValidate(Config{
			Mode:   ModeCustom,
			Scheme: "https",
			Host:   "127.0.0.1",
			Port:   "7890",
		}, "")
		if err != ErrInvalidScheme {
			t.Fatalf("expected ErrInvalidScheme, got %v", err)
		}
	})

	t.Run("rejects password without username", func(t *testing.T) {
		_, _, err := NormalizeAndValidate(Config{
			Mode: ModeCustom,
			Host: "127.0.0.1",
			Port: "7890",
		}, "secret")
		if err != ErrInvalidAuth {
			t.Fatalf("expected ErrInvalidAuth, got %v", err)
		}
	})

	t.Run("rejects invalid port", func(t *testing.T) {
		_, _, err := NormalizeAndValidate(Config{
			Mode: ModeCustom,
			Host: "127.0.0.1",
			Port: "70000",
		}, "")
		if err != ErrInvalidPort {
			t.Fatalf("expected ErrInvalidPort, got %v", err)
		}
	})

	t.Run("accepts bracketed ipv6", func(t *testing.T) {
		cfg, _, err := NormalizeAndValidate(Config{
			Mode: ModeCustom,
			Host: "[::1]",
			Port: "7890",
		}, "")
		if err != nil || cfg.Host != "::1" {
			t.Fatalf("expected ::1, got cfg=%+v err=%v", cfg, err)
		}
	})

	t.Run("non-custom mode allows empty host and port", func(t *testing.T) {
		cfg, _, err := NormalizeAndValidate(Config{Mode: ModeOff}, "")
		if err != nil || cfg.Mode != ModeOff {
			t.Fatalf("unexpected result: cfg=%+v err=%v", cfg, err)
		}
	})
}

func TestParseScutilProxyAndBypass(t *testing.T) {
	sample := `
<dictionary> {
  ExceptionsList : <array> {
    0 : *.local
    1 : 169.254/16
    2 : localhost
    3 : 127.0.0.1
  }
  HTTPEnable : 1
  HTTPPort : 7890
  HTTPProxy : 127.0.0.1
  HTTPSEnable : 1
  HTTPSPort : 7890
  HTTPSProxy : 127.0.0.1
  SOCKSEnable : 1
  SOCKSPort : 7891
  SOCKSProxy : 127.0.0.1
}
`
	snap := parseScutilProxy(sample)
	u1, _ := url.Parse("https://example.com/feed.xml")
	if got := snap.resolveForURL(u1); got == nil || got.String() != "http://127.0.0.1:7890" {
		t.Fatalf("expected http://127.0.0.1:7890, got %v", got)
	}
	for _, bypassed := range []string{"http://localhost:8080/a", "http://foo.local/b", "http://169.254.1.2/c", "http://127.0.0.1:3000/d"} {
		u, _ := url.Parse(bypassed)
		if got := snap.resolveForURL(u); got != nil {
			t.Fatalf("expected bypass for %s, got %v", bypassed, got)
		}
	}
}

func TestParseWindowsProxyAndBypass(t *testing.T) {
	snap := parseWindowsProxy("http=127.0.0.1:7890;https=127.0.0.1:7890;socks=127.0.0.1:7891", "localhost;*.corp.internal;<local>")
	uHTTPS, _ := url.Parse("https://api.openai.com/v1/models")
	if got := snap.resolveForURL(uHTTPS); got == nil || got.String() != "http://127.0.0.1:7890" {
		t.Fatalf("expected http://127.0.0.1:7890, got %v", got)
	}
	uLocal, _ := url.Parse("http://intranet/rss")
	if got := snap.resolveForURL(uLocal); got != nil {
		t.Fatalf("expected <local> bypass for intranet, got %v", got)
	}
	uCorp, _ := url.Parse("https://git.corp.internal/feed")
	if got := snap.resolveForURL(uCorp); got != nil {
		t.Fatalf("expected wildcard bypass for corp.internal, got %v", got)
	}

	single := parseWindowsProxy("127.0.0.1:10809", "")
	if got := single.resolveForURL(uHTTPS); got == nil || got.String() != "http://127.0.0.1:10809" {
		t.Fatalf("expected single endpoint proxy, got %v", got)
	}
}

func TestManagerModesAndProcessEnv(t *testing.T) {
	mgr := NewManager()
	mgr.detect = func() systemProxySnapshot {
		return parseScutilProxy("HTTPEnable : 1\nHTTPProxy : 127.0.0.1\nHTTPPort : 7890\nExceptionsList : <array> {\n0 : localhost\n}\n")
	}
	var changed atomic.Int32
	mgr.OnChange(func() { changed.Add(1) })

	req, _ := http.NewRequest(http.MethodGet, "https://example.com", nil)

	// 默认 system 模式
	got, err := mgr.ProxyFunc(req)
	if err != nil || got == nil || got.String() != "http://127.0.0.1:7890" {
		t.Fatalf("system mode expected http://127.0.0.1:7890, got %v err=%v", got, err)
	}

	// 切换 custom 模式
	mgr.SetConfig(Config{Mode: ModeCustom, Scheme: SchemeSOCKS5, Host: "127.0.0.1", Port: "7891", Username: "u", PasswordSet: true}, "p")
	if changed.Load() != 1 {
		t.Fatalf("expected onChange callback once, got %d", changed.Load())
	}
	got, err = mgr.ProxyFunc(req)
	if err != nil || got == nil || got.String() != "socks5://u:p@127.0.0.1:7891" {
		t.Fatalf("custom mode expected socks5://u:p@127.0.0.1:7891, got %v err=%v", got, err)
	}
	env := mgr.ProcessEnv([]string{"PATH=/usr/bin", "HTTP_PROXY=http://old:1"})
	if !slices.Contains(env, "HTTP_PROXY=socks5://u:p@127.0.0.1:7891") || !slices.Contains(env, "ALL_PROXY=socks5://u:p@127.0.0.1:7891") {
		t.Fatalf("expected injected custom proxy env, got %v", env)
	}
	for _, e := range env {
		if strings.Contains(e, "old:1") {
			t.Fatalf("old proxy env should be stripped: %v", env)
		}
	}

	// 切换 off 模式
	mgr.SetConfig(Config{Mode: ModeOff}, "")
	got, err = mgr.ProxyFunc(req)
	if err != nil || got != nil {
		t.Fatalf("off mode expected nil proxy, got %v err=%v", got, err)
	}
	offEnv := mgr.ProcessEnv([]string{"PATH=/usr/bin", "HTTPS_PROXY=http://old:1"})
	if slices.Contains(offEnv, "HTTPS_PROXY=http://old:1") || !slices.Contains(offEnv, "PATH=/usr/bin") {
		t.Fatalf("off mode should strip proxy env and keep PATH, got %v", offEnv)
	}
}

func TestServicePersistenceAndCredentials(t *testing.T) {
	dir := t.TempDir()
	creds := &memoryCreds{}
	mgr := NewManager()
	svc := NewService(dir, creds, mgr)

	ctx := context.Background()
	cfg, err := svc.Get(ctx)
	if err != nil || cfg.Mode != ModeSystem {
		t.Fatalf("expected default system mode, got %+v err=%v", cfg, err)
	}

	saved, err := svc.Save(ctx, UpdateInput{
		Mode:     ModeCustom,
		Scheme:   SchemeHTTP,
		Host:     "127.0.0.1",
		Port:     "7890",
		Username: "bob",
		Password: "secret-password",
	})
	if err != nil || !saved.PasswordSet {
		t.Fatalf("save failed: %+v err=%v", saved, err)
	}

	// 确认磁盘文件中不包含明文密码
	rawFile, err := os.ReadFile(filepath.Join(dir, configFileName))
	if err != nil {
		t.Fatalf("read config file failed: %v", err)
	}
	if strings.Contains(string(rawFile), "secret-password") {
		t.Fatalf("config file must not contain plaintext password")
	}

	// 未传新密码时保留已保存密码
	updated, err := svc.Save(ctx, UpdateInput{
		Mode:     ModeCustom,
		Scheme:   SchemeSOCKS5,
		Host:     "127.0.0.1",
		Port:     "7891",
		Username: "bob",
	})
	if err != nil || !updated.PasswordSet {
		t.Fatalf("expected preserved password, got %+v err=%v", updated, err)
	}

	// 重新加载服务后仍可恢复密码
	mgr2 := NewManager()
	svc2 := NewService(dir, creds, mgr2)
	reloaded, err := svc2.Get(ctx)
	if err != nil || reloaded.Mode != ModeCustom || reloaded.Scheme != SchemeSOCKS5 || !reloaded.PasswordSet {
		t.Fatalf("unexpected reloaded config: %+v err=%v", reloaded, err)
	}
	req, _ := http.NewRequest(http.MethodGet, "https://example.com", nil)
	p, _ := mgr2.ProxyFunc(req)
	if p == nil || p.String() != "socks5://bob:secret-password@127.0.0.1:7891" {
		t.Fatalf("expected restored proxy url with password, got %v", p)
	}

	// 清除密码
	cleared, err := svc2.Save(ctx, UpdateInput{
		Mode:          ModeCustom,
		Scheme:        SchemeSOCKS5,
		Host:          "127.0.0.1",
		Port:          "7891",
		Username:      "bob",
		ClearPassword: true,
	})
	if err != nil || cleared.PasswordSet {
		t.Fatalf("expected password cleared, got %+v err=%v", cleared, err)
	}
}
