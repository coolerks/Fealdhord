package feed

import (
	"context"
	"log/slog"
	"sync"
	"time"

	"github.com/coolerks/Fealdhord/internal/database"
	"github.com/coolerks/Fealdhord/internal/netpolicy"
)

type iconStore interface {
	IconTargets(context.Context) ([]database.Subscription, error)
	NeedsFeedIcon(context.Context, string) (bool, error)
	CompleteFeedIcon(context.Context, string, int64, string, bool) (bool, error)
}
type IconProgress struct {
	Running   bool `json:"running"`
	Cancelled bool `json:"cancelled"`
	Failed    bool `json:"failed"`
	Total     int  `json:"total"`
	Updated   int  `json:"updated"`
	Kept      int  `json:"kept"`
}
type iconJob struct {
	id, site, url string
	revision      int64
	candidates    []string
	metadata      bool
}

func newIconJob(row database.Subscription, d *Document) iconJob {
	j := iconJob{id: row.ID, site: row.SiteURL, url: row.URL, revision: row.Revision}
	if d != nil {
		j.metadata = true
		j.candidates = d.IconURLs[:len(d.IconURLs):len(d.IconURLs)]
		if d.SiteURL != "" {
			j.site = d.SiteURL
		}
	}
	return j
}

type iconBatch struct {
	ctx  context.Context
	jobs []iconJob
}
type iconWorker struct {
	ctx      context.Context
	store    iconStore
	service  *Service
	auto     chan iconJob
	manual   chan iconBatch
	changed  func()
	mu       sync.Mutex
	progress IconProgress
	cancel   context.CancelFunc
}

// StartIconWorker 使用单独的串行队列，不占用刷新并发额度或保留文章正文。
func StartIconWorker(s *Service, changed func()) (func(database.Subscription, *Document), func()) {
	store, ok := s.repository.(iconStore)
	if !ok {
		return nil, func() {}
	}
	ctx, cancel := context.WithCancel(context.Background())
	w := &iconWorker{ctx: ctx, store: store, service: s, auto: make(chan iconJob, 10000), manual: make(chan iconBatch, 1), changed: changed}
	s.icons = w
	done := make(chan struct{})
	go func() { defer close(done); w.run() }()
	return func(r database.Subscription, d *Document) {
		if r.Archived || r.SystemKind != "" || r.IconData != "" || r.CustomIconURL != "" {
			return
		}
		select {
		case w.auto <- newIconJob(r, d):
		default:
			slog.Warn("图标队列已满，留待下次刷新", "component", "feed", "feed_id", r.ID)
		}
	}, func() { cancel(); <-done }
}

func (s *Service) RefreshIcons(ctx context.Context, action string) IconProgress {
	w := s.icons
	if w == nil {
		return IconProgress{Failed: true}
	}
	w.mu.Lock()
	defer w.mu.Unlock()
	switch action {
	case "status":
	case "cancel":
		if w.cancel != nil {
			w.cancel()
		}
	case "start":
		if w.progress.Running {
			return w.progress
		}
		if !s.iconsAllowed(ctx) || w.ctx.Err() != nil {
			return IconProgress{Failed: true}
		}
		rows, err := w.store.IconTargets(ctx)
		if err != nil {
			return IconProgress{Failed: true}
		}
		var jobs []iconJob
		for _, r := range rows {
			jobs = append(jobs, newIconJob(r, nil))
		}
		batch, cancel := context.WithCancel(w.ctx)
		w.cancel = cancel
		w.progress = IconProgress{Running: true, Total: len(jobs)}
		w.manual <- iconBatch{batch, jobs}
	default:
		return IconProgress{Failed: true}
	}
	return w.progress
}

func (w *iconWorker) run() {
	cache := map[string]string{}
	ticker := time.NewTicker(time.Second)
	defer ticker.Stop()
	var lastJob time.Time
	dirty := false
	flush := func() {
		if dirty && w.changed != nil {
			w.changed()
		}
		dirty = false
	}
	for w.ctx.Err() == nil {
		select {
		case <-w.ctx.Done():
			return
		case <-ticker.C:
			flush()
			if len(cache) > 0 && time.Since(lastJob) > time.Minute {
				clear(cache)
			}
		case b := <-w.manual:
			w.processBatch(b)
			clear(cache)
		case j := <-w.auto:
			updated, _ := w.process(w.ctx, j, false, cache)
			lastJob = time.Now()
			dirty = dirty || updated
		}
	}
}
func (w *iconWorker) processBatch(b iconBatch) {
	start := time.Now()
	cache := map[string]string{}
	for _, j := range b.jobs {
		updated, err := w.process(b.ctx, j, true, cache)
		if b.ctx.Err() != nil && !updated {
			break
		}
		w.mu.Lock()
		if err != nil {
			w.progress.Failed = true
			w.mu.Unlock()
			break
		}
		if updated {
			w.progress.Updated++
		} else {
			w.progress.Kept++
		}
		w.mu.Unlock()
	}
	w.mu.Lock()
	w.progress.Cancelled = b.ctx.Err() != nil
	w.progress.Running = false
	p := w.progress
	w.cancel()
	w.cancel = nil
	w.mu.Unlock()
	slog.Info("批量刷新订阅图标结束", "component", "feed", "updated", p.Updated, "kept", p.Kept, "cancelled", p.Cancelled, "duration_ms", time.Since(start).Milliseconds())
	if p.Updated > 0 && w.changed != nil && w.ctx.Err() == nil {
		w.changed()
	}
}
func (w *iconWorker) process(ctx context.Context, j iconJob, manual bool, cache map[string]string) (bool, error) {
	if !manual {
		needed, err := w.store.NeedsFeedIcon(ctx, j.id)
		if err != nil || !needed {
			return false, err
		}
	}
	s := w.service
	if ctx.Err() != nil || !s.iconsAllowed(ctx) {
		return false, context.Canceled
	}
	// 304 和手动批次没有正文，先利用已知主页，必要时才重新读取源元数据。
	var data string
	if j.metadata || j.site != "" {
		data = s.findIcon(ctx, j, cache)
	}
	if data == "" && !j.metadata && ctx.Err() == nil && s.iconsAllowed(ctx) {
		if d, _, err := FetchDocument(ctx, s.fetcher, j.url, netpolicy.Request{Subscription: true, Timeout: 5 * time.Second}); err == nil {
			j.candidates = d.IconURLs[:len(d.IconURLs):len(d.IconURLs)]
			if d.SiteURL != "" {
				j.site = d.SiteURL
			}
		}
		data = s.findIcon(ctx, j, cache)
	}
	if ctx.Err() != nil || !s.iconsAllowed(ctx) {
		return false, context.Canceled
	}
	updated, err := w.store.CompleteFeedIcon(ctx, j.id, j.revision, data, manual)
	if err != nil && ctx.Err() == nil {
		slog.Error("保存订阅图标失败", "component", "feed", "feed_id", j.id, "error", err)
	}
	return updated, err
}

func (s *Service) findIcon(ctx context.Context, j iconJob, cache map[string]string) string {
	root := ResolveURL("/favicon.ico", j.site)
	if root == "" {
		root = ResolveURL("/favicon.ico", j.url)
	}
	for _, u := range append(j.candidates, root) {
		if u == "" {
			continue
		}
		data, found := cache[u]
		if !found {
			if ctx.Err() != nil || !s.iconsAllowed(ctx) {
				return ""
			}
			data = s.fetchIcon(ctx, u)
			if len(cache) >= 1024 {
				clear(cache)
			}
			if ctx.Err() == nil {
				cache[u] = data
			}
		}
		if data != "" {
			return data
		}
	}
	return ""
}
