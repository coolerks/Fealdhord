package chat

import (
	"context"
	"os"
	"path/filepath"
	"sync"
	"time"

	"github.com/fsnotify/fsnotify"
)

const WorkspaceChangedEventName = "fealdhord:chat-workspace-changed"

type WorkspaceChangedEvent struct {
	ConversationID string `json:"conversationId"`
	RootIndex      int    `json:"rootIndex"`
	RelPath        string `json:"relPath"`
	Path           string `json:"path,omitempty"`
	Kind           string `json:"kind"` // dir | file
}

type watchedTarget struct {
	conversationID string
	rootIndex      int
	relPath        string
}

type workspaceWatcher struct {
	mu       sync.Mutex
	watcher  *fsnotify.Watcher
	publish  func(WorkspaceChangedEvent)
	byDir    map[string]map[watchedTarget]struct{}
	timers   map[string]*time.Timer
	closed   bool
	degraded bool
}

const watchDebounce = 150 * time.Millisecond

func newWorkspaceWatcher(publish func(WorkspaceChangedEvent)) *workspaceWatcher {
	w := &workspaceWatcher{
		publish: publish,
		byDir:   make(map[string]map[watchedTarget]struct{}),
		timers:  make(map[string]*time.Timer),
	}
	fsw, err := fsnotify.NewWatcher()
	if err != nil {
		w.degraded = true
		return w
	}
	w.watcher = fsw
	go w.loop(fsw)
	return w
}

func (w *workspaceWatcher) setPublisher(publish func(WorkspaceChangedEvent)) {
	w.mu.Lock()
	w.publish = publish
	w.mu.Unlock()
}

func (w *workspaceWatcher) watch(absDir string, target watchedTarget) {
	w.mu.Lock()
	defer w.mu.Unlock()
	if w.closed || w.degraded || w.watcher == nil {
		return
	}
	cleanDir := filepath.Clean(absDir)
	targets := w.byDir[cleanDir]
	if targets == nil {
		if err := w.watcher.Add(cleanDir); err != nil {
			// 句柄耗尽或目录尚不存在时优雅降级，不中断主流程。
			return
		}
		targets = make(map[watchedTarget]struct{})
		w.byDir[cleanDir] = targets
	}
	targets[target] = struct{}{}
}

func (w *workspaceWatcher) unwatch(absDir string, target watchedTarget) {
	w.mu.Lock()
	defer w.mu.Unlock()
	if w.closed || w.watcher == nil {
		return
	}
	cleanDir := filepath.Clean(absDir)
	targets := w.byDir[cleanDir]
	if targets == nil {
		return
	}
	delete(targets, target)
	if len(targets) == 0 {
		delete(w.byDir, cleanDir)
		_ = w.watcher.Remove(cleanDir)
	}
}

func (w *workspaceWatcher) clearConversation(conversationID string) {
	w.mu.Lock()
	defer w.mu.Unlock()
	if w.closed || w.watcher == nil {
		return
	}
	for dir, targets := range w.byDir {
		for target := range targets {
			if target.conversationID == conversationID {
				delete(targets, target)
			}
		}
		if len(targets) == 0 {
			delete(w.byDir, dir)
			_ = w.watcher.Remove(dir)
		}
	}
}

func (w *workspaceWatcher) loop(fsw *fsnotify.Watcher) {
	for {
		select {
		case ev, ok := <-fsw.Events:
			if !ok {
				return
			}
			w.handleEvent(ev)
		case _, ok := <-fsw.Errors:
			if !ok {
				return
			}
		}
	}
}

func (w *workspaceWatcher) handleEvent(ev fsnotify.Event) {
	cleanPath := filepath.Clean(ev.Name)
	dir := filepath.Dir(cleanPath)

	w.mu.Lock()
	if w.closed {
		w.mu.Unlock()
		return
	}
	// 判断事件是落在已监听目录本身还是其直接子项
	var matchedDir string
	if _, ok := w.byDir[cleanPath]; ok {
		matchedDir = cleanPath
	} else if _, ok := w.byDir[dir]; ok {
		matchedDir = dir
	} else {
		w.mu.Unlock()
		return
	}

	isWriteOnly := ev.Op == fsnotify.Write
	key := matchedDir
	kind := "dir"
	if isWriteOnly {
		key = "file:" + cleanPath
		kind = "file"
	}
	if existing, ok := w.timers[key]; ok {
		existing.Reset(watchDebounce)
		w.mu.Unlock()
		return
	}
	w.timers[key] = time.AfterFunc(watchDebounce, func() {
		w.flush(key, matchedDir, cleanPath, kind)
	})
	w.mu.Unlock()
}

func (w *workspaceWatcher) flush(timerKey, matchedDir, eventPath, kind string) {
	w.mu.Lock()
	delete(w.timers, timerKey)
	if w.closed || w.publish == nil {
		w.mu.Unlock()
		return
	}
	targets := make([]watchedTarget, 0, len(w.byDir[matchedDir]))
	for target := range w.byDir[matchedDir] {
		targets = append(targets, target)
	}
	publish := w.publish
	w.mu.Unlock()

	for _, target := range targets {
		publish(WorkspaceChangedEvent{
			ConversationID: target.conversationID,
			RootIndex:      target.rootIndex,
			RelPath:        target.relPath,
			Path:           eventPath,
			Kind:           kind,
		})
	}
}

func (w *workspaceWatcher) close() {
	w.mu.Lock()
	if w.closed {
		w.mu.Unlock()
		return
	}
	w.closed = true
	for _, t := range w.timers {
		t.Stop()
	}
	w.timers = nil
	fsw := w.watcher
	w.watcher = nil
	w.mu.Unlock()
	if fsw != nil {
		_ = fsw.Close()
	}
}

func (s *Service) ensureWatcher() *workspaceWatcher {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.watcher == nil {
		s.watcher = newWorkspaceWatcher(s.publishWorkspaceChange)
	}
	return s.watcher
}

func (s *Service) WatchWorkspaceDir(ctx context.Context, conversationID string, rootIndex int, relPath string) error {
	ws, err := s.resolveConversationWorkspace(ctx, conversationID, false)
	if err != nil {
		return err
	}
	if rootIndex < 0 || rootIndex >= len(ws.roots) {
		return modelError("ValidationError")
	}
	rel, err := cleanRelPath(relPath)
	if err != nil {
		return err
	}
	absDir := ws.roots[rootIndex]
	if rel != "" {
		absDir = filepath.Join(absDir, filepath.FromSlash(rel))
	}
	if info, err := os.Stat(absDir); err != nil || !info.IsDir() {
		return nil
	}
	s.ensureWatcher().watch(absDir, watchedTarget{
		conversationID: conversationID,
		rootIndex:      rootIndex,
		relPath:        rel,
	})
	return nil
}

func (s *Service) UnwatchWorkspaceDir(ctx context.Context, conversationID string, rootIndex int, relPath string) error {
	ws, err := s.resolveConversationWorkspace(ctx, conversationID, false)
	if err != nil {
		return err
	}
	if rootIndex < 0 || rootIndex >= len(ws.roots) {
		return modelError("ValidationError")
	}
	rel, err := cleanRelPath(relPath)
	if err != nil {
		return err
	}
	absDir := ws.roots[rootIndex]
	if rel != "" {
		absDir = filepath.Join(absDir, filepath.FromSlash(rel))
	}
	s.mu.Lock()
	w := s.watcher
	s.mu.Unlock()
	if w != nil {
		w.unwatch(absDir, watchedTarget{
			conversationID: conversationID,
			rootIndex:      rootIndex,
			relPath:        rel,
		})
	}
	return nil
}

func (s *Service) ClearWorkspaceWatches(conversationID string) {
	s.mu.Lock()
	w := s.watcher
	s.mu.Unlock()
	if w != nil {
		w.clearConversation(conversationID)
	}
}
