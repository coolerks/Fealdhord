package feed

import (
	"context"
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
	add := func(name string, icon *string) database.Subscription {
		id, e := db.AddSubscription(ctx, database.SubscriptionInput{Title: name, URL: "https://site.test/" + name, IconData: icon}, nil, database.FeedCheck{At: 1})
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
	a, b, c := add("unset", nil), add("generic", &blank), add("existing", &builtin)
	w := iconWorker{service: s, store: db}
	auto := func(r database.Subscription) bool {
		ok, _ := w.process(ctx, newIconJob(r, &Document{}), false, map[string]string{})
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
	d := add("fresh", nil)
	f.missing = false
	if !auto(d) || auto(d) || f.iconRequests != 2 {
		t.Fatal("自动更新未去重")
	}
	if err := db.UpdateSubscription(ctx, c.ID, c.Revision, database.SubscriptionInput{URL: c.URL, Title: c.Title, IconData: &blank}); err != nil {
		t.Fatal(err)
	}
	if ok, err := w.process(ctx, newIconJob(c, nil), true, map[string]string{}); ok || err != nil {
		t.Fatal("迟到响应覆盖主动选择", err)
	}
	e := add("custom", &builtin)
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
		needed, e := db.NeedsFeedIcon(ctx, id)
		if p.Running || p.Cancelled != cancel || p.Updated != 0 || err != nil || e != nil || needed != cancel || (!cancel && got.IconData != "icon:star") {
			t.Fatal(p, got.IconData, needed, err, e)
		}
	}
}
