package feed

import (
	"context"
	"log/slog"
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

type iconLookupCache struct {
	icons map[string]string
	pages map[string][]string
}

func newIconLookupCache() *iconLookupCache {
	return &iconLookupCache{
		icons: map[string]string{},
		pages: map[string][]string{},
	}
}

func (c *iconLookupCache) clear() {
	clear(c.icons)
	clear(c.pages)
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
	for w.ctx.Err() == nil {
		select {
		case <-w.ctx.Done():
			return
		case <-ticker.C:
			flush()
			if (len(cache.icons) > 0 || len(cache.pages) > 0) && time.Since(lastJob) > time.Minute {
				cache.clear()
			}
		case b := <-w.manual:
			w.processBatch(b)
			cache.clear()
		case j := <-w.auto:
			updated, _ := w.process(w.ctx, j, false, cache)
			lastJob = time.Now()
			dirty = dirty || updated
		}
	}
}

func (w *iconWorker) processBatch(b iconBatch) {
	start := time.Now()
	cache := newIconLookupCache()
	lastNotify := time.Time{}
	dirty := false
	for _, j := range b.jobs {
		w.mu.Lock()
		w.progress.CurrentTitle = j.title
		w.mu.Unlock()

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
			dirty = true
		} else {
			w.progress.Kept++
		}
		w.mu.Unlock()

		if dirty && w.changed != nil && w.ctx.Err() == nil && time.Since(lastNotify) >= time.Second {
			w.changed()
			lastNotify = time.Now()
			dirty = false
		}
	}
	w.mu.Lock()
	w.progress.CurrentTitle = ""
	w.progress.Cancelled = b.ctx.Err() != nil
	w.progress.Running = false
	p := w.progress
	w.cancel()
	w.cancel = nil
	w.mu.Unlock()
	slog.Info("批量刷新订阅图标结束", "component", "feed", "run_id", p.RunID, "mode", b.mode, "updated", p.Updated, "kept", p.Kept, "cancelled", p.Cancelled, "duration_ms", time.Since(start).Milliseconds())
	if (dirty || p.Updated > 0) && w.changed != nil && w.ctx.Err() == nil {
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
	updated, err := w.store.CompleteFeedIcon(ctx, j.id, j.revision, data, manual, nowMs)
	if err != nil && ctx.Err() == nil {
		slog.Error("保存订阅图标失败", "component", "feed", "feed_id", j.id, "error", err)
	}
	return updated, err
}

func (s *Service) findIcon(ctx context.Context, j iconJob, cache *iconLookupCache) string {
	if cache == nil {
		cache = newIconLookupCache()
	}
	tryURLs := func(urls []string) string {
		for _, u := range urls {
			if u == "" {
				continue
			}
			data, found := cache.icons[u]
			if !found {
				if ctx.Err() != nil || !s.iconsAllowed(ctx) {
					return ""
				}
				data = s.fetchIcon(ctx, u)
				if len(cache.icons) >= 1024 {
					clear(cache.icons)
				}
				if ctx.Err() == nil {
					cache.icons[u] = data
				}
			}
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
	htmlIcons, cached := cache.pages[pageURL]
	if !cached {
		htmlIcons = s.discoverHTMLIcons(ctx, pageURL)
		if len(cache.pages) >= 512 {
			clear(cache.pages)
		}
		if ctx.Err() == nil {
			cache.pages[pageURL] = htmlIcons
		}
	}
	return tryURLs(htmlIcons)
}
