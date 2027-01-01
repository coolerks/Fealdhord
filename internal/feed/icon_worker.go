package feed

import (
	"context"
	"log/slog"
	"net/url"
	"strings"
	"sync"
	"time"

	"github.com/coolerks/Fealdhord/internal/database"
	"github.com/coolerks/Fealdhord/internal/netpolicy"
)

const iconRetryCooldown = 7 * 24 * time.Hour

type iconStore interface {
	IconTargets(context.Context, string) ([]database.Subscription, error)
	NeedsFeedIcon(context.Context, string, int64) (bool, error)
	CompleteFeedIcon(context.Context, string, int64, string, bool, int64) (bool, error)
}

type IconProgress struct {
	RunID        int64  `json:"run_id"`
	Mode         string `json:"mode,omitempty"`
	CurrentTitle string `json:"current_title,omitempty"`
	Running      bool   `json:"running"`
	Cancelled    bool   `json:"cancelled"`
	Failed       bool   `json:"failed"`
	Total        int    `json:"total"`
	Updated      int    `json:"updated"`
	Kept         int    `json:"kept"`
}

type iconJob struct {
	id, title, site, url string
	revision             int64
	candidates           []string
	metadata             bool
}

func newIconJob(row database.Subscription, d *Document) iconJob {
	j := iconJob{id: row.ID, title: row.Title, site: row.SiteURL, url: row.URL, revision: row.Revision}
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
	mode string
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
	runSeq   int64
	progress IconProgress
	cancel   context.CancelFunc
}

const iconParallelism = 4
const iconLookupTimeout = 15 * time.Second

type iconLookupCache struct {
	mu    sync.Mutex
	hosts map[string]chan struct{}
	icons map[string]string
	pages map[string][]string
}

func newIconLookupCache() *iconLookupCache {
	return &iconLookupCache{
		hosts: map[string]chan struct{}{},
		icons: map[string]string{},
		pages: map[string][]string{},
	}
}

func (c *iconLookupCache) clear() {
	clear(c.hosts)
	clear(c.icons)
	clear(c.pages)
}

// 同一主机只发一个在途请求。等待者取得令牌后重新检查缓存。
func (c *iconLookupCache) acquire(ctx context.Context, raw string) (func(), bool) {
	u, err := url.Parse(raw)
	if err != nil {
		return nil, false
	}
	host := strings.ToLower(u.Hostname())
	c.mu.Lock()
	gate := c.hosts[host]
	if gate == nil {
		gate = make(chan struct{}, 1)
		c.hosts[host] = gate
	}
	c.mu.Unlock()
	select {
	case gate <- struct{}{}:
		return func() { <-gate }, true
	case <-ctx.Done():
		return nil, false
	}
}

func lookupCached[T any](ctx context.Context, c *iconLookupCache, items map[string]T, key string, limit int, load func() T) T {
	release, ok := c.acquire(ctx, key)
	if !ok {
		var zero T
		return zero
	}
	defer release()
	c.mu.Lock()
	v, found := items[key]
	c.mu.Unlock()
	if found {
		return v
	}
	v = load()
	if ctx.Err() == nil {
		c.mu.Lock()
		if len(items) >= limit {
			clear(items)
		}
		items[key] = v
		c.mu.Unlock()
	}
	return v
}

// StartIconWorker 使用独立的有限并发队列，不占用刷新并发额度或保留文章正文。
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
		if r.IconPinned || r.Archived || r.SystemKind != "" || r.IconData != "" || r.CustomIconURL != "" {
			return
		}
		select {
		case w.auto <- newIconJob(r, d):
		default:
			slog.Warn("图标队列已满，留待下次刷新", "component", "feed", "feed_id", r.ID)
		}
	}, func() { cancel(); <-done }
}

func parseIconRefreshMode(action string) (string, bool) {
	switch action {
	case "start", "start:all":
		return "all", true
	case "start:missing":
		return "missing", true
	case "start:all_keep_custom":
		return "all_keep_custom", true
	default:
		return "", false
	}
}

func (s *Service) RefreshIcons(ctx context.Context, action string) IconProgress {
	w := s.icons
	if w == nil {
		return IconProgress{Failed: true}
	}
	w.mu.Lock()
	defer w.mu.Unlock()
	if action == "status" {
		return w.progress
	}
	if action == "cancel" {
		if w.cancel != nil {
			w.cancel()
		}
		return w.progress
	}
	mode, ok := parseIconRefreshMode(action)
	if !ok {
		return IconProgress{Failed: true}
	}
	if w.progress.Running {
		return w.progress
	}
	if !s.iconsAllowed(ctx) || w.ctx.Err() != nil {
		return IconProgress{Failed: true}
	}
	rows, err := w.store.IconTargets(ctx, mode)
	if err != nil {
		slog.ErrorContext(ctx, "读取待刷新图标订阅失败", "component", "feed", "mode", mode, "error", err)
		return IconProgress{Failed: true}
	}
	var jobs []iconJob
	for _, r := range rows {
		jobs = append(jobs, newIconJob(r, nil))
	}
	w.runSeq++
	if len(jobs) == 0 {
		w.progress = IconProgress{RunID: w.runSeq, Mode: mode, Running: false, Total: 0}
		return w.progress
	}
	batch, cancel := context.WithCancel(w.ctx)
	w.cancel = cancel
	w.progress = IconProgress{RunID: w.runSeq, Mode: mode, Running: true, Total: len(jobs)}
	w.manual <- iconBatch{ctx: batch, mode: mode, jobs: jobs}
	slog.InfoContext(ctx, "开始批量刷新订阅图标", "component", "feed", "run_id", w.runSeq, "mode", mode, "total", len(jobs))
	return w.progress
}

func (w *iconWorker) run() {
	cache := newIconLookupCache()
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
	type result struct {
		id      string
		updated bool
	}
	done := make(chan result, iconParallelism)
	pending := map[string]bool{}
	finish := func(r result) { delete(pending, r.id); dirty = dirty || r.updated; lastJob = time.Now() }
	drain := func() {
		for len(pending) > 0 {
			finish(<-done)
		}
	}
	defer drain()
	for w.ctx.Err() == nil {
		var input <-chan iconJob
		if len(pending) < iconParallelism {
			input = w.auto
		}
		select {
		case <-w.ctx.Done():
			return
		case <-ticker.C:
			flush()
			if len(pending) == 0 && time.Since(lastJob) > time.Minute {
				cache.clear()
			}
		case b := <-w.manual:
			drain()
			flush()
			w.processBatch(b)
			cache.clear()
		case r := <-done:
			finish(r)
		case j := <-input:
			if pending[j.id] {
				continue
			}
			pending[j.id] = true
			go func() { updated, _ := w.process(w.ctx, j, false, cache); done <- result{j.id, updated} }()
		}
	}
}

func (w *iconWorker) processBatch(b iconBatch) {
	start := time.Now()
	cache := newIconLookupCache()
	lastNotify := time.Time{}
	var workers sync.WaitGroup
	jobs := make(chan iconJob)
	ctx, cancel := context.WithCancel(b.ctx)
	defer cancel()
	for range min(iconParallelism, len(b.jobs)) {
		workers.Add(1)
		go func() {
			defer workers.Done()
			for j := range jobs {
				w.mu.Lock()
				w.progress.CurrentTitle = j.title
				w.mu.Unlock()
				updated, err := w.process(ctx, j, true, cache)
				w.mu.Lock()
				notify := false
				if updated {
					w.progress.Updated++
					if time.Since(lastNotify) >= time.Second {
						lastNotify = time.Now()
						notify = true
					}
				} else if ctx.Err() == nil {
					if err != nil {
						w.progress.Failed = true
						cancel()
					} else {
						w.progress.Kept++
					}
				}
				w.mu.Unlock()
				if notify && w.changed != nil && w.ctx.Err() == nil {
					w.changed()
				}
			}
		}()
	}
dispatch:
	for _, j := range b.jobs {
		select {
		case jobs <- j:
		case <-ctx.Done():
			break dispatch
		}
	}
	close(jobs)
	workers.Wait()
	w.mu.Lock()
	w.progress.CurrentTitle = ""
	w.progress.Cancelled = b.ctx.Err() != nil
	w.progress.Running = false
	p := w.progress
	w.cancel()
	w.cancel = nil
	w.mu.Unlock()
	slog.Info("批量刷新订阅图标结束", "component", "feed", "run_id", p.RunID, "mode", b.mode, "updated", p.Updated, "kept", p.Kept, "cancelled", p.Cancelled, "duration_ms", time.Since(start).Milliseconds())
	if p.Updated > 0 && w.changed != nil && w.ctx.Err() == nil {
		w.changed()
	}
}

func (w *iconWorker) process(ctx context.Context, j iconJob, manual bool, cache *iconLookupCache) (bool, error) {
	now := w.service.now().UTC()
	nowMs := now.UnixMilli()
	if !manual {
		retryBeforeMs := now.Add(-iconRetryCooldown).UnixMilli()
		needed, err := w.store.NeedsFeedIcon(ctx, j.id, retryBeforeMs)
		if err != nil || !needed {
			return false, err
		}
	}
	s := w.service
	if ctx.Err() != nil || !s.iconsAllowed(ctx) {
		return false, context.Canceled
	}
	// 各入口统一先读取源声明，失败才回退到已知主页。
	lookup, stop := context.WithTimeout(ctx, iconLookupTimeout)
	defer stop()
	if !j.metadata {
		if release, ok := cache.acquire(lookup, j.url); ok {
			d, _, err := FetchDocument(lookup, s.fetcher, j.url, netpolicy.Request{Subscription: true, Timeout: 5 * time.Second})
			release()
			if err == nil {
				j.candidates = d.IconURLs
				if d.SiteURL != "" {
					j.site = d.SiteURL
				}
			}
		} else {
			return false, ctx.Err()
		}
	}
	data := s.findIcon(lookup, j, cache)
	if ctx.Err() != nil || !s.iconsAllowed(ctx) {
		return false, context.Canceled
	}
	updated, err := w.store.CompleteFeedIcon(ctx, j.id, j.revision, data, manual, nowMs)
	if err != nil && ctx.Err() == nil {
		slog.Error("保存订阅图标失败", "component", "feed", "feed_id", j.id, "error", err)
	}
	return updated, err
}

func (s *Service) findIcon(ctx context.Context, j iconJob, cache *iconLookupCache) string {
	ctx, cancel := context.WithTimeout(ctx, iconLookupTimeout)
	defer cancel()
	if cache == nil {
		cache = newIconLookupCache()
	}
	tryURLs := func(urls []string) string {
		for _, u := range urls {
			if u == "" {
				continue
			}
			if ctx.Err() != nil || !s.iconsAllowed(ctx) {
				return ""
			}
			data := lookupCached(ctx, cache, cache.icons, u, 1024, func() string { return s.fetchIcon(ctx, u) })
			if data != "" {
				return data
			}
		}
		return ""
	}

	root := ResolveURL("/favicon.ico", j.site)
	if root == "" {
		root = ResolveURL("/favicon.ico", j.url)
	}
	if data := tryURLs(append(append([]string(nil), j.candidates...), root)); data != "" {
		return data
	}

	// 前两步未命中时，回退解析网站首页 HTML 的 <link rel="icon"> / apple-touch-icon。
	if ctx.Err() != nil || !s.iconsAllowed(ctx) {
		return ""
	}
	pageURL := j.site
	if pageURL == "" {
		pageURL = ResolveURL("/", j.url)
	}
	if pageURL == "" {
		return ""
	}
	htmlIcons := lookupCached(ctx, cache, cache.pages, pageURL, 512, func() []string { return s.discoverHTMLIcons(ctx, pageURL) })
	return tryURLs(htmlIcons)
}
