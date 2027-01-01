package transfer

import (
	"bytes"
	"context"
	"fmt"
	"image"
	"image/png"
	"os"
	"sync/atomic"
	"testing"
	"time"

	"github.com/coolerks/Fealdhord/internal/database"
	"github.com/coolerks/Fealdhord/internal/feed"
	"github.com/coolerks/Fealdhord/internal/netpolicy"
	"github.com/coolerks/Fealdhord/internal/refresh"
)

type sharedIconSite struct{ icons atomic.Int32 }

func (f *sharedIconSite) Fetch(_ context.Context, u string, r netpolicy.Request) (netpolicy.Response, error) {
	x := netpolicy.Response{URL: u, Status: 200}
	if r.Accept == "image/*" {
		f.icons.Add(1)
		if u != "https://site.example.com/favicon.ico" {
			x.Status = 404
			return x, nil
		}
		var buf bytes.Buffer
		if err := png.Encode(&buf, image.NewRGBA(image.Rect(0, 0, 16, 16))); err != nil {
			return x, err
		}
		x.Body = buf.Bytes()
	} else {
		x.Body = []byte(`<rss version="2.0"><channel><title>News</title><link>https://site.example.com</link><item><title>item</title><link>` + u + `/article</link></item></channel></rss>`)
	}
	return x, nil
}

func TestOPMLIconRefresh719(t *testing.T) {
	c := t.Context()
	dir := t.TempDir()
	db, e := database.Open(c, dir+"/test.db")
	if e != nil {
		t.Fatal(e)
	}
	defer db.Close()
	f := new(sharedIconSite)
	fs := feed.NewService(db, f, nil, nil, func(context.Context) bool { return true })
	queue, stop := feed.StartIconWorker(fs, nil)
	defer stop()
	rs := refresh.NewService(c, db, f, nil, nil)
	defer rs.Close()
	rs.SetIconHook(queue)
	raw := "<opml version=\"2.0\"><body>"
	for i := 0; i < 719; i++ {
		raw += fmt.Sprintf(`<outline text="s%d" xmlUrl="https://s%d.example.com/rss"/>`, i, i)
	}
	file := dir + "/in.opml"
	if err := os.WriteFile(file, []byte(raw+"</body></opml>"), 0600); err != nil {
		t.Fatal(err)
	}
	var op string
	start := func(ids []string) error {
		due, err := db.DueSubscriptions(c, time.Now().UnixMilli(), 1800000)
		if err != nil || len(due) != 500 || len(ids) != 719 {
			return fmt.Errorf("due=%d ids=%d err=%v", len(due), len(ids), err)
		}
		r := rs.Start(c, refresh.StartRequest{FeedIDs: ids})
		if !r.OK {
			return fmt.Errorf("%v", r.Error)
		}
		op = r.Data.OperationID
		return nil
	}
	svc := NewService(db, func(context.Context) (string, error) { return file, nil }, nil, nil, start)
	defer svc.Close()
	api := NewAPI(svc)
	p := previewFixture(t, api)
	r := api.ImportOPML(c, ImportRequest{PreviewID: p.Data.ID, Selected: selected(p), Refresh: true})
	if !r.OK || op == "" {
		t.Fatal(r.Error)
	}
	deadline := time.Now().Add(40 * time.Second)
	for time.Now().Before(deadline) {
		v := rs.Get(c, refresh.OperationRequest{OperationID: op}).Data
		if v.Status != "running" {
			nav, err := db.Navigation(c)
			if err != nil {
				t.Fatal(err)
			}
			n := 0
			for _, row := range nav.Feeds {
				if row.IconData != "" {
					n++
				}
			}
			if n == 719 {
				t.Log("图标", n, "图片请求", f.icons.Load())
				if f.icons.Load() != 1 || v.SuccessCount != 719 {
					t.Fatal(v.SuccessCount, f.icons.Load())
				}
				return
			}
		}
		time.Sleep(50 * time.Millisecond)
	}
	t.Fatal("未完成图标同步", f.icons.Load())
}

func TestDueSubscriptionsContinueAfterFirst500(t *testing.T) {
	ctx := t.Context()
	db, err := database.Open(ctx, t.TempDir()+"/due.db")
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	var rows []database.ImportOutline
	var keys []string
	for i := range 719 {
		key := fmt.Sprint(i)
		rows = append(rows, database.ImportOutline{Kind: "feed", Title: key, Key: key, URL: "https://site.example.com/" + key})
		keys = append(keys, key)
	}
	plan, err := db.PlanOPML(ctx, rows)
	if err != nil {
		t.Fatal(err)
	}
	if _, err = db.ImportOPML(ctx, plan, keys, false); err != nil {
		t.Fatal(err)
	}
	at := time.Now().UnixMilli()
	for _, want := range []int{500, 219, 0} {
		due, err := db.DueSubscriptions(ctx, at, 1800000)
		if err != nil || len(due) != want {
			t.Fatal(len(due), want, err)
		}
		for _, r := range due {
			if _, err = db.CommitFeed(ctx, r.ID, r.URL, nil, database.FeedCheck{At: at, Next: at + 1800000}); err != nil {
				t.Fatal(err)
			}
		}
		at += 60000
	}
}

type cachedFeedSite struct {
	sharedIconSite
	conditional atomic.Int32
}

func (f *cachedFeedSite) Fetch(ctx context.Context, u string, r netpolicy.Request) (netpolicy.Response, error) {
	if r.ETag == "cached" {
		f.conditional.Add(1)
		return netpolicy.Response{URL: u, Status: 304}, nil
	}
	return f.sharedIconSite.Fetch(ctx, u, r)
}

func TestExistingEmptyFeedGetsIconOn304(t *testing.T) {
	ctx := t.Context()
	db, err := database.Open(ctx, t.TempDir()+"/cached.db")
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	id, err := db.AddSubscription(ctx, database.SubscriptionInput{Title: "cached", URL: "https://feeds.example.com/rss"}, nil, database.FeedCheck{At: 1, ETag: "cached"})
	if err != nil {
		t.Fatal(err)
	}
	f := new(cachedFeedSite)
	fs := feed.NewService(db, f, nil, nil, func(context.Context) bool { return true })
	queue, stop := feed.StartIconWorker(fs, nil)
	defer stop()
	rs := refresh.NewService(ctx, db, f, nil, nil)
	defer rs.Close()
	rs.SetIconHook(queue)
	r := rs.Start(ctx, refresh.StartRequest{FeedIDs: []string{id}})
	if !r.OK {
		t.Fatal(r.Error)
	}
	for deadline := time.Now().Add(3 * time.Second); time.Now().Before(deadline); {
		row, err := db.GetSubscription(ctx, id)
		if err != nil {
			t.Fatal(err)
		}
		if row.IconData != "" && f.conditional.Load() == 1 && f.icons.Load() == 1 {
			return
		}
		time.Sleep(10 * time.Millisecond)
	}
	t.Fatal("304 未从源元数据找回主页图标", f.conditional.Load(), f.icons.Load())
}
