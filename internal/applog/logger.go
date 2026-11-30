// Package applog 提供基于 Go 标准库 slog 的后端运行日志落盘、实时推送、按范围查询与导出能力。
package applog

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log/slog"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"sync/atomic"
	"time"
)

const (
	EntryEventName       = "applog:entry"
	DefaultRetentionDays = 7
	MinRetentionDays     = 1
	MaxRetentionDays     = 90

	defaultRingCapacity = 500
	filePrefix          = "fealdhord-"
	fileSuffix          = ".jsonl"
	dateLayout          = "2006-01-02"
)

// Entry 表示单条后端结构化运行日志。
type Entry struct {
	ID        uint64         `json:"id"`
	Time      string         `json:"time"`
	Timestamp int64          `json:"timestamp"`
	Level     string         `json:"level"`
	Message   string         `json:"message"`
	Attrs     map[string]any `json:"attrs,omitempty"`
}

// Service 管理全局后端 slog 日志的落盘、保留清理、内存缓冲与实时事件推送。
type Service struct {
	defaultDir string
	stderr     io.Writer
	now        func() time.Time

	emitMu sync.RWMutex
	emit   func(Entry)

	nextID atomic.Uint64

	mu            sync.Mutex
	customDir     string
	retentionDays int
	currentDate   string
	currentDir    string
	file          *os.File
	ring          []Entry
	closed        bool
}

// New 创建日志服务。defaultDir 为空时仅写内存缓冲与 stderr，不落盘。
func New(defaultDir string, retentionDays int, stderr io.Writer) *Service {
	if stderr == nil {
		stderr = io.Discard
	}
	s := &Service{
		defaultDir:    strings.TrimSpace(defaultDir),
		retentionDays: clampRetentionDays(retentionDays),
		stderr:        stderr,
		now:           time.Now,
		ring:          make([]Entry, 0, defaultRingCapacity),
	}
	if dir := s.activeDirLocked(); dir != "" {
		s.cleanupExpiredLocked(dir, s.retentionDays)
	}
	return s
}

func clampRetentionDays(days int) int {
	if days < MinRetentionDays {
		return DefaultRetentionDays
	}
	if days > MaxRetentionDays {
		return MaxRetentionDays
	}
	return days
}

// SetEmitter 设置实时日志推送回调（通常在 Wails desktop 初始化后注入）。
func (s *Service) SetEmitter(emit func(Entry)) {
	s.emitMu.Lock()
	s.emit = emit
	s.emitMu.Unlock()
}

// DefaultDir 返回默认日志文件夹路径。
func (s *Service) DefaultDir() string {
	return s.defaultDir
}

// ActiveDir 返回当前生效的日志文件夹路径。
func (s *Service) ActiveDir() string {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.activeDirLocked()
}

func (s *Service) activeDirLocked() string {
	if s.customDir != "" {
		return s.customDir
	}
	return s.defaultDir
}

// RetentionDays 返回当前日志保留天数。
func (s *Service) RetentionDays() int {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.retentionDays
}

// Configure 动态更新日志目录和保留天数，并立即清理当前目录下的过期日志。
func (s *Service) Configure(dir string, retentionDays int) {
	cleaned := strings.TrimSpace(dir)
	if cleaned != "" {
		cleaned = filepath.Clean(cleaned)
	}
	days := clampRetentionDays(retentionDays)

	s.mu.Lock()
	dirChanged := cleaned != s.customDir
	s.customDir = cleaned
	s.retentionDays = days
	if dirChanged && s.file != nil {
		_ = s.file.Close()
		s.file = nil
		s.currentDate = ""
		s.currentDir = ""
	}
	activeDir := s.activeDirLocked()
	if activeDir != "" {
		s.cleanupExpiredLocked(activeDir, days)
	}
	s.mu.Unlock()
}

// Close 关闭当前打开的日志文件句柄。
func (s *Service) Close() error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.closed = true
	if s.file != nil {
		err := s.file.Close()
		s.file = nil
		return err
	}
	return nil
}

// Handler 返回可传给 slog.New / slog.SetDefault 的 slog.Handler。
func (s *Service) Handler() slog.Handler {
	return &slogHandler{
		service: s,
		stderr:  slog.NewTextHandler(s.stderr, &slog.HandlerOptions{Level: slog.LevelDebug}),
	}
}

func (s *Service) record(entry Entry) {
	s.mu.Lock()
	if !s.closed {
		if len(s.ring) >= defaultRingCapacity {
			copy(s.ring, s.ring[1:])
			s.ring[len(s.ring)-1] = entry
		} else {
			s.ring = append(s.ring, entry)
		}
		s.writeToDiskLocked(entry)
	}
	s.mu.Unlock()

	s.emitMu.RLock()
	emit := s.emit
	s.emitMu.RUnlock()
	if emit != nil {
		emit(entry)
	}
}

func (s *Service) writeToDiskLocked(entry Entry) {
	dir := s.activeDirLocked()
	if dir == "" {
		return
	}
	date := time.UnixMilli(entry.Timestamp).Local().Format(dateLayout)
	if s.file == nil || s.currentDate != date || s.currentDir != dir {
		if s.file != nil {
			_ = s.file.Close()
			s.file = nil
		}
		if err := os.MkdirAll(dir, 0o755); err != nil {
			return
		}
		path := filepath.Join(dir, logFileName(date))
		f, err := os.OpenFile(path, os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0o644)
		if err != nil {
			return
		}
		s.file = f
		s.currentDate = date
		s.currentDir = dir
		s.cleanupExpiredLocked(dir, s.retentionDays)
	}
	line, err := json.Marshal(entry)
	if err != nil {
		return
	}
	line = append(line, '\n')
	_, _ = s.file.Write(line)
}

func (s *Service) cleanupExpiredLocked(dir string, retentionDays int) {
	entries, err := os.ReadDir(dir)
	if err != nil {
		return
	}
	cutoff := s.oldestAllowedDate(retentionDays)
	for _, item := range entries {
		if item.IsDir() {
			continue
		}
		date, ok := parseLogFileName(item.Name())
		if !ok {
			continue
		}
		if date.Before(cutoff) {
			_ = os.Remove(filepath.Join(dir, item.Name()))
		}
	}
}

func (s *Service) oldestAllowedDate(retentionDays int) time.Time {
	now := s.now().Local()
	today := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, now.Location())
	return today.AddDate(0, 0, -(retentionDays - 1))
}

func logFileName(date string) string {
	return filePrefix + date + fileSuffix
}

func parseLogFileName(name string) (time.Time, bool) {
	if !strings.HasPrefix(name, filePrefix) || !strings.HasSuffix(name, fileSuffix) {
		return time.Time{}, false
	}
	raw := strings.TrimSuffix(strings.TrimPrefix(name, filePrefix), fileSuffix)
	parsed, err := time.ParseInLocation(dateLayout, raw, time.Local)
	if err != nil {
		return time.Time{}, false
	}
	return parsed, true
}

// slogHandler 实现标准库 slog.Handler，支持 WithAttrs / WithGroup 与敏感字段脱敏。
type slogHandler struct {
	service *Service
	stderr  slog.Handler
	attrs   []slog.Attr
	groups  []string
}

func (h *slogHandler) Enabled(_ context.Context, level slog.Level) bool {
	return level >= slog.LevelDebug
}

func (h *slogHandler) Handle(ctx context.Context, r slog.Record) error {
	if h.stderr != nil {
		_ = h.stderr.Handle(ctx, r)
	}
	t := r.Time
	if t.IsZero() {
		t = h.service.now()
	}
	t = t.Local()

	attrs := make(map[string]any)
	prefix := strings.Join(h.groups, ".")
	for _, a := range h.attrs {
		collectAttr(attrs, prefix, a)
	}
	r.Attrs(func(a slog.Attr) bool {
		collectAttr(attrs, prefix, a)
		return true
	})
	if len(attrs) == 0 {
		attrs = nil
	}

	entry := Entry{
		ID:        h.service.nextID.Add(1),
		Time:      t.Format(time.RFC3339Nano),
		Timestamp: t.UnixMilli(),
		Level:     normalizeLevel(r.Level),
		Message:   r.Message,
		Attrs:     attrs,
	}
	h.service.record(entry)
	return nil
}

func (h *slogHandler) WithAttrs(attrs []slog.Attr) slog.Handler {
	next := make([]slog.Attr, len(h.attrs)+len(attrs))
	copy(next, h.attrs)
	copy(next[len(h.attrs):], attrs)
	var stderr slog.Handler
	if h.stderr != nil {
		stderr = h.stderr.WithAttrs(attrs)
	}
	return &slogHandler{
		service: h.service,
		stderr:  stderr,
		attrs:   next,
		groups:  h.groups,
	}
}

func (h *slogHandler) WithGroup(name string) slog.Handler {
	if name == "" {
		return h
	}
	nextGroups := make([]string, len(h.groups)+1)
	copy(nextGroups, h.groups)
	nextGroups[len(h.groups)] = name
	var stderr slog.Handler
	if h.stderr != nil {
		stderr = h.stderr.WithGroup(name)
	}
	return &slogHandler{
		service: h.service,
		stderr:  stderr,
		attrs:   h.attrs,
		groups:  nextGroups,
	}
}

func normalizeLevel(level slog.Level) string {
	switch {
	case level < slog.LevelInfo:
		return "DEBUG"
	case level < slog.LevelWarn:
		return "INFO"
	case level < slog.LevelError:
		return "WARN"
	default:
		return "ERROR"
	}
}

func collectAttr(dst map[string]any, prefix string, attr slog.Attr) {
	attr.Value = attr.Value.Resolve()
	if attr.Equal(slog.Attr{}) {
		return
	}
	key := attr.Key
	if prefix != "" && key != "" {
		key = prefix + "." + key
	} else if prefix != "" {
		key = prefix
	}
	if attr.Value.Kind() == slog.KindGroup {
		for _, child := range attr.Value.Group() {
			collectAttr(dst, key, child)
		}
		return
	}
	if key == "" {
		return
	}
	if isSensitiveKey(key) {
		dst[key] = "[REDACTED]"
		return
	}
	dst[key] = formatAttrValue(attr.Value)
}

func isSensitiveKey(key string) bool {
	lower := strings.ToLower(key)
	for _, word := range []string{"secret", "token", "apikey", "api_key", "password", "authorization", "credential", "private_key"} {
		if strings.Contains(lower, word) {
			return true
		}
	}
	return false
}

func formatAttrValue(v slog.Value) any {
	switch v.Kind() {
	case slog.KindString:
		return v.String()
	case slog.KindInt64:
		return v.Int64()
	case slog.KindUint64:
		return v.Uint64()
	case slog.KindFloat64:
		return v.Float64()
	case slog.KindBool:
		return v.Bool()
	case slog.KindDuration:
		return v.Duration().String()
	case slog.KindTime:
		return v.Time().Local().Format(time.RFC3339)
	default:
		if err, ok := v.Any().(error); ok {
			return err.Error()
		}
		return fmt.Sprint(v.Any())
	}
}
