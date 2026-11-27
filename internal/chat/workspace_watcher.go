package chat

import (
	"context"
	"errors"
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
	displayDir     string
}

type workspaceWatcher struct {
	mu       sync.Mutex
	watcher  *fsnotify.Watcher
	publish  func(WorkspaceChangedEvent)
	byDir    map[string]map[watchedTarget]struct{}
	timers   map[string]*workspaceDebounce
	closed   bool
	degraded bool
}

type workspaceDebounce struct{ timer *time.Timer }

const watchDebounce = 150 * time.Millisecond

func newWorkspaceWatcher(publish func(WorkspaceChangedEvent)) *workspaceWatcher {
	w := &workspaceWatcher{
		publish: publish,
		byDir:   make(map[string]map[watchedTarget]struct{}),
		timers:  make(map[string]*workspaceDebounce),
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
	// Add is idempotent and restores a watch after the directory was recreated.
	if err := w.watcher.Add(cleanDir); err != nil {
		return
	}
	targets := w.byDir[cleanDir]
	if targets == nil {
		targets = make(map[watchedTarget]struct{})
		w.byDir[cleanDir] = targets
	}
	targets[target] = struct{}{}
}

func (w *workspaceWatcher) removeTargets(match func(watchedTarget) bool) {
	w.mu.Lock()
	defer w.mu.Unlock()
	if w.closed || w.watcher == nil {
		return
	}
	for dir, targets := range w.byDir {
		for target := range targets {
			if match(target) {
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
	defer w.mu.Unlock()
	if ev.Op != fsnotify.Write {
		if _, ok := w.byDir[dir]; ok {
			w.schedule(dir, dir, dir, "dir")
		}
		if _, ok := w.byDir[cleanPath]; ok && cleanPath != dir {
			w.schedule(cleanPath, cleanPath, cleanPath, "dir")
		}
		return
	}
	if _, ok := w.byDir[dir]; ok {
		w.schedule("file:"+cleanPath, dir, cleanPath, "file")
	}
}

// schedule is called with w.mu held.
func (w *workspaceWatcher) schedule(key, matchedDir, eventPath, kind string) {
	if previous := w.timers[key]; previous != nil {
		previous.timer.Stop()
	}
	pending := &workspaceDebounce{}
	pending.timer = time.AfterFunc(watchDebounce, func() {
		w.flush(key, pending, matchedDir, eventPath, kind)
	})
	w.timers[key] = pending
}

func (w *workspaceWatcher) flush(timerKey string, pending *workspaceDebounce, matchedDir, eventPath, kind string) {
	w.mu.Lock()
	if w.closed || w.timers[timerKey] != pending {
		w.mu.Unlock()
		return
	}
	delete(w.timers, timerKey)
	if w.publish == nil {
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
		path := target.displayDir
		if kind == "file" {
			path = filepath.Join(path, filepath.Base(eventPath))
		}
		publish(WorkspaceChangedEvent{
			ConversationID: target.conversationID,
			RootIndex:      target.rootIndex,
			RelPath:        target.relPath,
			Path:           path,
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
		t.timer.Stop()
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
	target := ws.atRoot(rootIndex, filepath.Clean(filepath.FromSlash(rel)))
	absDir, info, err := target.nativePath()
	if errors.Is(err, os.ErrNotExist) {
		return nil
	}
	if err != nil || !info.IsDir() {
		return modelError("DirectoryUnavailable")
	}
	s.ensureWatcher().watch(absDir, watchedTarget{
		conversationID: conversationID,
		rootIndex:      rootIndex,
		relPath:        rel,
		displayDir:     target.absolute(),
	})
	return nil
}

func (s *Service) UnwatchWorkspaceDir(_ context.Context, conversationID string, rootIndex int, relPath string) error {
	rel, err := cleanRelPath(relPath)
	if err != nil {
		return err
	}
	s.mu.Lock()
	w := s.watcher
	s.mu.Unlock()
	if w != nil {
		w.removeTargets(func(target watchedTarget) bool {
			return target.conversationID == conversationID && target.rootIndex == rootIndex && target.relPath == rel
		})
	}
	return nil
}

func (s *Service) ClearWorkspaceWatches(conversationID string) {
	s.mu.Lock()
	w := s.watcher
	s.mu.Unlock()
	if w != nil {
		w.removeTargets(func(target watchedTarget) bool {
			return target.conversationID == conversationID
		})
	}
}
