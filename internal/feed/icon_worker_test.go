package feed

import (
	"bytes"
	"context"
	"fmt"
	"image"
	"image/color"
	"image/png"
	"net/http"
	"net/url"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/coolerks/Fealdhord/internal/database"
	"github.com/coolerks/Fealdhord/internal/netpolicy"
)

func TestIconAttemptLifecycle(t *testing.T) {
	ctx := t.Context()
	path := t.TempDir() + "/icons.db"
	db, err := database.Open(ctx, path)
	if err != nil {
		t.Fatal(err)
	}
	allowed := false
	f := &faviconFetcher{missing: true}
	s := NewService(db, f, nil, nil, func(context.Context) bool { return allowed })
	add := func(name string, icon *string, pinEmpty bool) database.Subscription {
		id, e := db.AddSubscription(ctx, database.SubscriptionInput{Title: name, URL: "https://site.test/" + name, IconData: icon, PinEmptyIcon: pinEmpty}, nil, database.FeedCheck{At: 1})
		if e != nil {
			t.Fatal(e)
		}
		r, e := db.GetSubscription(ctx, id)
		if e != nil {
			t.Fatal(e)
		}
		return r
	}
	blank, builtin := "", "icon:star"
	a, b, c := add("unset", nil, false), add("generic", &blank, true), add("existing", &builtin, false)
	w := iconWorker{service: s, store: db}
	auto := func(r database.Subscription) bool {
		ok, _ := w.process(ctx, newIconJob(r, &Document{}), false, newIconLookupCache())
		return ok
	}
	if auto(a) || f.iconRequests != 0 {
		t.Fatal("关闭远程图片时发起请求")
	}
	allowed = true
	if auto(a) || auto(a) || auto(b) || auto(c) || f.iconRequests != 1 {
		t.Fatal("重复自动查找或覆盖用户选择", f.iconRequests)
	}
	db.Close()
	db, err = database.Open(ctx, path)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	s.repository = db
	w.store = db
	if auto(a) || f.iconRequests != 1 {
		t.Fatal("重启后重试")
	}
	d := add("fresh", nil, false)
	f.missing = false
	if !auto(d) || auto(d) || f.iconRequests != 2 {
		t.Fatal("自动更新未去重")
	}
	if err := db.UpdateSubscription(ctx, c.ID, c.Revision, database.SubscriptionInput{URL: c.URL, Title: c.Title, IconData: &blank, PinEmptyIcon: true}); err != nil {
		t.Fatal(err)
	}
	if ok, err := w.process(ctx, newIconJob(c, nil), true, newIconLookupCache()); ok || err != nil {
		t.Fatal("迟到响应覆盖主动选择", err)
	}
	e := add("custom", &builtin, false)
	_, stop := StartIconWorker(s, nil)
	defer stop()
	run := func() IconProgress {
		p := s.RefreshIcons(ctx, "start")
		for deadline := time.Now().Add(3 * time.Second); p.Running && time.Now().Before(deadline); {
			time.Sleep(time.Millisecond)
			p = s.RefreshIcons(ctx, "status")
		}
		if p.Running || p.Failed {
			t.Fatal(p)
		}
		return p
	}
	f.missing = true
	if p := run(); p.Kept != 5 {
		t.Fatal(p)
	}
	if row, _ := db.GetSubscription(ctx, e.ID); row.IconData != builtin {
		t.Fatal("查找失败丢失图标")
	}
	f.missing = false
	if p := run(); p.Updated != 5 {
		t.Fatal(p)
	}
	if row, _ := db.GetSubscription(ctx, e.ID); row.IconData == builtin || row.IconData == "" {
		t.Fatal("未替换图标")
	}
}

func TestDocumentIconCandidates(t *testing.T) {
	for _, raw := range []string{
		`<rss version="2.0"><channel><title>X</title><image><url>/icon.png</url></image></channel></rss>`,
		`<feed xmlns="http://www.w3.org/2005/Atom"><title>X</title><icon>/icon.png</icon><logo>/logo.png</logo></feed>`,
		`{"version":"https://jsonfeed.org/version/1","title":"X","icon":"/icon.png","items":[]}`,
	} {
		d, err := Parse(t.Context(), []byte(raw), "https://site.test/rss")
		if err != nil || len(d.IconURLs) == 0 || d.IconURLs[0] != "https://site.test/icon.png" {
			t.Fatalf("%v %+v", err, d)
		}
	}
}

type blockingIconFetcher struct {
	started chan struct{}
	release chan struct{}
}

func (f blockingIconFetcher) Fetch(ctx context.Context, u string, r netpolicy.Request) (netpolicy.Response, error) {
	if r.Accept != "image/*" {
		return new(faviconFetcher).Fetch(ctx, u, r)
	}
	close(f.started)
	select {
	case <-ctx.Done():
		return netpolicy.Response{}, ctx.Err()
	case <-f.release:
		return new(faviconFetcher).Fetch(ctx, u, r)
	}
}

func TestCancelAndConcurrentIconEdit(t *testing.T) {
	for _, cancel := range []bool{true, false} {
		ctx := t.Context()
		db, err := database.Open(ctx, t.TempDir()+"/cancel.db")
		if err != nil {
			t.Fatal(err)
		}
		defer db.Close()
		input := database.SubscriptionInput{Title: "site", URL: "https://site.test/rss", SiteURL: "https://site.test"}
		id, err := db.AddSubscription(ctx, input, nil, database.FeedCheck{At: 1})
		if err != nil {
			t.Fatal(err)
		}
		row, _ := db.GetSubscription(ctx, id)
		f := blockingIconFetcher{make(chan struct{}), make(chan struct{})}
		s := NewService(db, f, nil, nil, func(context.Context) bool { return true })
		_, stop := StartIconWorker(s, nil)
		defer stop()
		s.RefreshIcons(ctx, "start")
		select {
		case <-f.started:
		case <-time.After(time.Second):
			t.Fatal("未发起图标请求")
		}
		if cancel {
			s.RefreshIcons(ctx, "cancel")
		} else {
			choice := "icon:star"
			input.IconData = &choice
			if err := db.UpdateSubscription(ctx, id, row.Revision, input); err != nil {
				t.Fatal(err)
			}
			close(f.release)
		}
		p := s.RefreshIcons(ctx, "status")
		for until := time.Now().Add(time.Second); p.Running && time.Now().Before(until); {
			time.Sleep(time.Millisecond)
			p = s.RefreshIcons(ctx, "status")
		}
		got, err := db.GetSubscription(ctx, id)
		needed, e := db.NeedsFeedIcon(ctx, id, time.Now().Add(-iconRetryCooldown).UnixMilli())
		if p.Running || p.Cancelled != cancel || p.Updated != 0 || err != nil || e != nil || needed != cancel || (!cancel && got.IconData != "icon:star") {
			t.Fatal(p, got.IconData, needed, err, e)
		}
	}
}

func TestIconCooldownRetryAndModes(t *testing.T) {
	ctx := t.Context()
	db, err := database.Open(ctx, t.TempDir()+"/modes.db")
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	now := time.Date(2026, 12, 1, 0, 0, 0, 0, time.UTC)
	f := &faviconFetcher{missing: true}
	s := NewService(db, f, nil, nil, func(context.Context) bool { return true })
	s.now = func() time.Time { return now }
	w := iconWorker{service: s, store: db}

	blank, builtin, siteIcon := "", "icon:star", "data:image/png;base64,old"
	missingID, _ := db.AddSubscription(ctx, database.SubscriptionInput{Title: "Missing", URL: "https://site.test/m"}, nil, database.FeedCheck{At: 1})
	pinnedID, _ := db.AddSubscription(ctx, database.SubscriptionInput{Title: "Pinned", URL: "https://site.test/p", IconData: &blank, PinEmptyIcon: true}, nil, database.FeedCheck{At: 1})
	builtinID, _ := db.AddSubscription(ctx, database.SubscriptionInput{Title: "Builtin", URL: "https://site.test/b", IconData: &builtin}, nil, database.FeedCheck{At: 1})
	customID, _ := db.AddSubscription(ctx, database.SubscriptionInput{Title: "Custom", URL: "https://site.test/c", IconData: &siteIcon, CustomIconURL: "https://cdn.test/brand.ico"}, nil, database.FeedCheck{At: 1})
	siteID, _ := db.AddSubscription(ctx, database.SubscriptionInput{Title: "Site", URL: "https://site.test/s", IconData: &siteIcon}, nil, database.FeedCheck{At: 1})

	missingRow, _ := db.GetSubscription(ctx, missingID)
	pinnedRow, _ := db.GetSubscription(ctx, pinnedID)

	// 首次自动尝试失败后，冷却期内不重试；7 天后自动重试成功，而 pinned 默认空图标始终跳过。
	if ok, _ := w.process(ctx, newIconJob(missingRow, &Document{}), false, newIconLookupCache()); ok {
		t.Fatal("缺失应失败")
	}
	f.missing = false
	now = now.Add(6 * 24 * time.Hour)
	if ok, _ := w.process(ctx, newIconJob(missingRow, &Document{}), false, newIconLookupCache()); ok {
		t.Fatal("冷却期内不应重试")
	}
	now = now.Add(2 * 24 * time.Hour)
	if ok, _ := w.process(ctx, newIconJob(pinnedRow, &Document{}), false, newIconLookupCache()); ok {
		t.Fatal("用户主动选择的默认空图标不应自动补齐")
	}
	if ok, _ := w.process(ctx, newIconJob(missingRow, &Document{}), false, newIconLookupCache()); !ok {
		t.Fatal("冷却期后应自动补齐缺失图标")
	}

	// 验证手动批量模式：start:missing 仅处理空图标，start:all_keep_custom 保留内置与自定义图标。
	_, stop := StartIconWorker(s, nil)
	defer stop()
	runMode := func(action string) IconProgress {
		p := s.RefreshIcons(ctx, action)
		for until := time.Now().Add(3 * time.Second); p.Running && time.Now().Before(until); {
			time.Sleep(time.Millisecond)
			p = s.RefreshIcons(ctx, "status")
		}
		if p.Running || p.Failed {
			t.Fatalf("mode=%s progress=%+v", action, p)
		}
		return p
	}
	if p := runMode("start:missing"); p.Total != 0 || p.Updated != 0 {
		t.Fatalf("仅补全缺失应跳过主动设置的默认图标, got %+v", p)
	}
	if p := runMode("start:all_keep_custom"); p.Total != 2 || p.Updated != 2 {
		t.Fatalf("保留自定义与内置应更新 2 项, got %+v", p)
	}
	if row, _ := db.GetSubscription(ctx, builtinID); row.IconData != builtin {
		t.Fatalf("内置图标被误覆盖: %s", row.IconData)
	}
	if row, _ := db.GetSubscription(ctx, customID); row.CustomIconURL != "https://cdn.test/brand.ico" {
		t.Fatalf("自定义图标被误覆盖: %s", row.CustomIconURL)
	}
	if row, _ := db.GetSubscription(ctx, siteID); row.IconData == siteIcon || row.IconData == "" {
		t.Fatalf("普通网站图标应已刷新: %s", row.IconData)
	}
}

type htmlAndMediaFetcher struct {
	pages map[string]string
	files map[string][]byte
}

func (f htmlAndMediaFetcher) Fetch(_ context.Context, u string, _ netpolicy.Request) (netpolicy.Response, error) {
	if htmlBody, ok := f.pages[u]; ok {
		return netpolicy.Response{URL: u, Status: http.StatusOK, Body: []byte(htmlBody)}, nil
	}
	if data, ok := f.files[u]; ok {
		return netpolicy.Response{URL: u, Status: http.StatusOK, Body: data}, nil
	}
	return netpolicy.Response{URL: u, Status: http.StatusNotFound}, nil
}

func TestIconDiscoveryHTMLResizeAndSVG(t *testing.T) {
	// 生成 128x128 PNG 验证自动缩放到 64x64。
	img := image.NewRGBA(image.Rect(0, 0, 128, 128))
	for y := 0; y < 128; y++ {
		for x := 0; x < 128; x++ {
			img.Set(x, y, color.RGBA{R: 30, G: 120, B: 220, A: 255})
		}
	}
	var pngBuf bytes.Buffer
	if err := png.Encode(&pngBuf, img); err != nil {
		t.Fatal(err)
	}
	safeSVG := []byte(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6"/></svg>`)
	badSVG := []byte(`<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>`)

	if isSafeSVG(badSVG) || !isSafeSVG(safeSVG) {
		t.Fatal("SVG 安全校验异常")
	}
	kind, out := normalizeFavicon(pngBuf.Bytes())
	if kind != "image/png" || len(out) == 0 {
		t.Fatalf("大图缩放失败: kind=%s len=%d", kind, len(out))
	}
	cfg, _, err := image.DecodeConfig(bytes.NewReader(out))
	if err != nil || cfg.Width != faviconTargetPx || cfg.Height != faviconTargetPx {
		t.Fatalf("缩放尺寸应为 64x64, got %dx%d err=%v", cfg.Width, cfg.Height, err)
	}

	fetcher := htmlAndMediaFetcher{
		pages: map[string]string{
			"https://blog.test": `<html><head><link rel="apple-touch-icon" href="/apple.png"><link rel="icon" href="/assets/logo.svg"></head><body></body></html>`,
		},
		files: map[string][]byte{
			"https://blog.test/assets/logo.svg": safeSVG,
		},
	}
	svc := NewService(nil, fetcher, nil, nil, func(context.Context) bool { return true })
	got := svc.findIcon(t.Context(), iconJob{site: "https://blog.test", url: "https://blog.test/rss.xml"}, newIconLookupCache())
	if !strings.HasPrefix(got, "data:image/svg+xml;base64,") {
		t.Fatalf("应通过 HTML <link rel=\"icon\"> 命中安全 SVG, got=%q", got)
	}
}

func TestRejectedIconKeepsUserChoice(t *testing.T) {
	ctx := t.Context()
	db, err := database.Open(ctx, t.TempDir()+"/protect.db")
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	f := &faviconFetcher{}
	s := NewService(db, f, nil, nil, func(context.Context) bool { return true })
	a := s.Add(ctx, AddRequest{URL: "https://feeds.test/rss", CustomIconURL: "https://cdn.test/brand.ico"})
	if !a.OK || s.PreviewIcon(ctx, URLRequest{URL: a.Data.URL}) == "" {
		t.Fatal("预览失败")
	}
	f.missing = true
	b := s.Update(ctx, UpdateRequest{ID: a.Data.ID, Revision: a.Data.Revision, Title: "Test", RefreshSiteIcon: true})
	row, err := db.GetSubscription(ctx, a.Data.ID)
	if b.OK || err != nil || row.CustomIconURL != a.Data.CustomIconURL || row.IconData != a.Data.IconData {
		t.Fatal("重新获取失败后丢失原图标", err)
	}
	x := s.Add(ctx, AddRequest{URL: "https://feeds.test/other", UseDefaultIcon: true})
	if !x.OK {
		t.Fatal(x.Error)
	}
	if !x.Data.IconPinned {
		t.Fatal("未返回默认图标保护状态")
	}
	_, err = db.CompleteFeedIcon(ctx, x.Data.ID, x.Data.Revision, "", true, time.Now().UnixMilli())
	if err != nil {
		t.Fatal(err)
	}
	needed, err := db.NeedsFeedIcon(ctx, x.Data.ID, time.Now().Add(8*24*time.Hour).UnixMilli())
	if err != nil || needed {
		t.Fatal("失败后解除保护", err)
	}
}

func TestMalformedIconsAndCandidateLimit(t *testing.T) {
	var buf bytes.Buffer
	if err := png.Encode(&buf, image.NewRGBA(image.Rect(0, 0, 16, 16))); err != nil {
		t.Fatal(err)
	}
	for _, b := range [][]byte{buf.Bytes()[:33], []byte("<html><body><svg></svg></body></html>"), []byte(`<svg xmlns="http://www.w3.org/2000/svg"><g></svg>`)} {
		if kind, _ := normalizeFavicon(b); kind != "" {
			t.Fatal(kind)
		}
	}
	raw := ""
	for _, v := range []string{"a", "b", "c", "d", "e", "f"} {
		raw += "<link rel='icon' href='/" + v + "'>"
	}
	if n := len(extractHTMLIconURLs([]byte(raw), "https://site.test")); n != 4 {
		t.Fatal(n)
	}
}

type parallelIconFetcher struct {
	mu                   sync.Mutex
	peak, active, images int
	hosts                map[string]bool
	overlap              bool
}

func (f *parallelIconFetcher) Fetch(ctx context.Context, u string, r netpolicy.Request) (netpolicy.Response, error) {
	parsed, _ := url.Parse(u)
	host := parsed.Hostname()
	f.mu.Lock()
	if f.hosts[host] {
		f.overlap = true
	}
	f.hosts[host] = true
	f.active++
	f.peak = max(f.active, f.peak)
	if r.Accept == "image/*" {
		f.images++
	}
	f.mu.Unlock()
	defer func() { f.mu.Lock(); f.active--; delete(f.hosts, host); f.mu.Unlock() }()
	select {
	case <-time.After(5 * time.Millisecond):
	case <-ctx.Done():
		return netpolicy.Response{}, ctx.Err()
	}
	data := `<rss version="2.0"><channel><title>Test</title><link>https://site.test</link><image><url>https://cdn.test/show.svg</url></image></channel></rss>`
	if r.Accept == "image/*" {
		data = `<svg xmlns="http://www.w3.org/2000/svg"><circle r="4"/></svg>`
		if u != "https://cdn.test/show.svg" {
			return new(faviconFetcher).Fetch(ctx, u, r)
		}
	}
	return netpolicy.Response{URL: u, Status: 200, Body: []byte(data)}, nil
}

func TestParallelIconsPreferDeclaredImage(t *testing.T) {
	ctx := t.Context()
	db, err := database.Open(ctx, t.TempDir()+"/parallel.db")
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	f := &parallelIconFetcher{hosts: map[string]bool{}}
	s := NewService(db, f, nil, nil, func(context.Context) bool { return true })
	for i := range 16 {
		_, err := db.AddSubscription(ctx, database.SubscriptionInput{URL: fmt.Sprintf("https://h%d.test/%d", i%4, i), SiteURL: "https://site.test", Title: fmt.Sprint(i)}, nil, database.FeedCheck{At: 1})
		if err != nil {
			t.Fatal(err)
		}
	}
	_, stop := StartIconWorker(s, nil)
	defer stop()
	p := s.RefreshIcons(ctx, "start:missing")
	for until := time.Now().Add(5 * time.Second); p.Running && time.Now().Before(until); {
		time.Sleep(time.Millisecond)
		p = s.RefreshIcons(ctx, "status")
	}
	f.mu.Lock()
	defer f.mu.Unlock()
	t.Log("最大并发", f.peak, "图片请求", f.images, "同主机重叠", f.overlap)
	if p.Updated != 16 || f.peak < 2 || f.peak > 4 || f.images != 1 || f.overlap {
		t.Fatal(p)
	}
	rows, err := db.Subscriptions(ctx, false)
	if err != nil {
		t.Fatal(err)
	}
	for _, r := range rows {
		if !strings.HasPrefix(r.IconData, "data:image/svg+xml;") {
			t.Fatal("未优先采用声明图标")
		}
	}
}
