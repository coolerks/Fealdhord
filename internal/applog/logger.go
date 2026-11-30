// Package applog 提供基于 Go 标准库 slog 的后端运行日志落盘、实时推送、按范围查询与导出能力。
package applog

import (
	"context"
	"encoding/json"
	"io"
	"log/slog"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
	"sync"
	"time"
)

const (
	EntryEventName       = "applog:entry"
	StorageEventName     = "applog:storage"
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

// StorageStatus 报告本次运行中的持久化状态及已知落盘缺口。
type StorageStatus struct {
	Sequence uint64 `json:"sequence"`
	State    string `json:"state"`
	HasGap   bool   `json:"hasGap"`
}

// Service 管理全局后端 slog 日志的落盘、保留清理、内存缓冲与实时事件推送。
type Service struct {
	defaultDir string
	stderr     slog.Handler
	now        func() time.Time
	level      slog.LevelVar

	emitMu      sync.RWMutex
	emit        func(Entry)
	emitStorage func(StorageStatus)

	mu            sync.Mutex
	nextID        uint64
	configured    bool
	revision      int64
	customDir     string
	retentionDays int
	currentDate   string
	file          *os.File
	ring          []Entry
	storage       StorageStatus
	closed        bool
}

// New 在偏好加载前仅保留内存与 stderr 日志，由 Configure 启用落盘与清理。
func New(defaultDir string, stderr io.Writer) *Service {
	if stderr == nil {
		stderr = io.Discard
	}
	return &Service{
		defaultDir:    strings.TrimSpace(defaultDir),
		retentionDays: DefaultRetentionDays,
		stderr:        slog.NewTextHandler(stderr, &slog.HandlerOptions{Level: slog.LevelDebug}),
		now:           time.Now,
		ring:          make([]Entry, 0, defaultRingCapacity),
		storage:       StorageStatus{State: "pending"},
	}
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

func (s *Service) SetStorageEmitter(emit func(StorageStatus)) {
	s.emitMu.Lock()
	defer s.emitMu.Unlock()
	s.emitStorage = emit
}

func (s *Service) StorageStatus() StorageStatus {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.storage
}

// Configure 只应用最新的已保存配置，首次启用时补写启动缓冲。
func (s *Service) Configure(dir string, retentionDays int, debug bool, revision int64) bool {
	dir = strings.TrimSpace(dir)
	if dir != "" {
		dir = filepath.Clean(dir)
	}
	days := clampRetentionDays(retentionDays)

	s.mu.Lock()
	if s.closed || (s.configured && revision <= s.revision) {
		s.mu.Unlock()
		return false
	}
	before := s.storage
	first := !s.configured
	dirChanged := dir != s.customDir
	settingsChanged := first || dirChanged || days != s.retentionDays
	s.configured, s.revision = true, revision
	s.customDir, s.retentionDays = dir, days
	level := slog.LevelInfo
	if debug {
		level = slog.LevelDebug
	}
	s.level.Set(level)
	if dirChanged {
		s.closeFileLocked()
	}
	if settingsChanged {
		today := s.now().Local().Format(dateLayout)
		alreadyOpen := s.file != nil && s.currentDate == today
		switch {
		case s.activeDirLocked() == "":
			s.setStorageLocked("unavailable", first && len(s.ring) > 0)
		case s.openDateLocked(today) != nil:
			s.setStorageLocked("failed", first && len(s.ring) > 0)
		default:
			// openDateLocked 在首次打开或轮换时清理，保留期改变也要立即生效。
			if alreadyOpen {
				s.cleanupExpiredLocked(s.activeDirLocked(), days)
			}
			if first {
				for _, entry := range s.ring {
					s.persistLocked(entry)
				}
			}
		}
		if s.storage == before {
			s.storage.Sequence++
		}
	}
	after := s.storage
	s.mu.Unlock()
	s.publishStorage(before, after)
	return settingsChanged
}

// Close 关闭当前打开的日志文件句柄。
func (s *Service) Close() error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.closed = true
	return s.closeFileLocked()
}

func (s *Service) closeFileLocked() error {
	if s.file == nil {
		return nil
	}
	err := s.file.Close()
	s.file = nil
	return err
}

// Handler 返回可传给 slog.New / slog.SetDefault 的 slog.Handler。
func (s *Service) Handler() slog.Handler {
	return &slogHandler{service: s}
}

func (s *Service) record(entry Entry) {
	s.mu.Lock()
	if s.closed {
		s.mu.Unlock()
		return
	}
	before := s.storage
	s.nextID++
	entry.ID = s.nextID
	if len(s.ring) >= defaultRingCapacity {
		if !s.configured {
			s.setStorageLocked("pending", true)
		}
		copy(s.ring, s.ring[1:])
		s.ring[len(s.ring)-1] = entry
	} else {
		s.ring = append(s.ring, entry)
	}
	if s.configured {
		s.persistLocked(entry)
	}
	after := s.storage
	s.mu.Unlock()

	s.emitMu.RLock()
	emit := s.emit
	s.emitMu.RUnlock()
	if emit != nil {
		emit(entry)
	}
	s.publishStorage(before, after)
}

func (s *Service) setStorageLocked(state string, gap bool) {
	gap = gap || s.storage.HasGap
	if state != s.storage.State || gap != s.storage.HasGap {
		s.storage = StorageStatus{Sequence: s.storage.Sequence + 1, State: state, HasGap: gap}
	}
}

func (s *Service) publishStorage(before, after StorageStatus) {
	if before == after {
		return
	}
	if after.State == "failed" && before.State != after.State {
		record := slog.NewRecord(s.now(), slog.LevelError, "运行日志落盘失败", 0)
		record.AddAttrs(slog.String("component", "applog"), slog.String("code", "LogStorageError"))
		_ = s.stderr.Handle(context.Background(), record)
	}
	s.emitMu.RLock()
	emit := s.emitStorage
	s.emitMu.RUnlock()
	if emit != nil {
		emit(after)
	}
}

func (s *Service) persistLocked(entry Entry) {
	if s.activeDirLocked() == "" {
		s.setStorageLocked("unavailable", true)
		return
	}
	date := time.UnixMilli(entry.Timestamp).Local().Format(dateLayout)
	if err := s.openDateLocked(date); err != nil {
		s.setStorageLocked("failed", true)
		return
	}
	line, err := json.Marshal(entry)
	if err == nil {
		_, err = s.file.Write(append(line, '\n'))
		if err != nil {
			_ = s.closeFileLocked()
		}
	}
	if err != nil {
		s.setStorageLocked("failed", true)
	} else {
		s.setStorageLocked("ready", false)
	}
}

func (s *Service) openDateLocked(date string) error {
	if s.file != nil && s.currentDate == date {
		return nil
	}
	_ = s.closeFileLocked()
	dir := s.activeDirLocked()
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return err
	}
	f, err := os.OpenFile(filepath.Join(dir, logFileName(date)), os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0o600)
	if err != nil {
		return err
	}
	s.file, s.currentDate = f, date
	s.setStorageLocked("ready", false)
	s.cleanupExpiredLocked(dir, s.retentionDays)
	return nil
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

// slogHandler 在分发之前生成脱敏记录，派生 logger 共用相同的输出规则。
type slogHandler struct {
	service *Service
	attrs   map[string]any
	prefix  string
}

func (h *slogHandler) Enabled(_ context.Context, level slog.Level) bool {
	return level >= h.service.level.Level()
}

func (h *slogHandler) Handle(ctx context.Context, r slog.Record) error {
	t := r.Time
	if t.IsZero() {
		t = h.service.now()
	}
	t = t.Local()

	attrs := h.collect(r.NumAttrs())
	r.Attrs(func(a slog.Attr) bool {
		collectAttr(attrs, h.prefix, a)
		return true
	})
	if len(attrs) == 0 {
		attrs = nil
	}

	message := sanitizeText(r.Message)
	output := slog.NewRecord(t, r.Level, message, r.PC)
	keys := make([]string, 0, len(attrs))
	for key := range attrs {
		keys = append(keys, key)
	}
	slices.Sort(keys)
	for _, key := range keys {
		output.AddAttrs(slog.Any(key, attrs[key]))
	}
	_ = h.service.stderr.Handle(ctx, output)

	h.service.record(Entry{
		Time:      t.Format(time.RFC3339Nano),
		Timestamp: t.UnixMilli(),
		Level:     normalizeLevel(r.Level),
		Message:   message,
		Attrs:     attrs,
	})
	return nil
}

func (h *slogHandler) collect(extra int) map[string]any {
	attrs := make(map[string]any, len(h.attrs)+extra)
	for key, value := range h.attrs {
		attrs[key] = value
	}
	return attrs
}

func (h *slogHandler) WithAttrs(attrs []slog.Attr) slog.Handler {
	next := h.collect(len(attrs))
	for _, attr := range attrs {
		collectAttr(next, h.prefix, attr)
	}
	return &slogHandler{service: h.service, attrs: next, prefix: h.prefix}
}

func (h *slogHandler) WithGroup(name string) slog.Handler {
	if name == "" {
		return h
	}
	return &slogHandler{service: h.service, attrs: h.attrs, prefix: attrKey(h.prefix, name)}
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

const redacted = "[REDACTED]"

// URL 路径也可能包含私有订阅令牌，运行日志不保留原地址。
var logURL = regexp.MustCompile(`(?i)https?://[^\s"<>]+`)
var inlineCredential = regexp.MustCompile(`(?i)\b(?:authorization|cookie|api[_-]?key|password|(?:access[_-]?)?token|secret)["']?\s*[:=]`)

func sanitizeText(text string) string {
	text = logURL.ReplaceAllString(text, redacted)
	if inlineCredential.MatchString(text) {
		return redacted
	}
	return text
}

func attrKey(prefix, key string) string {
	if prefix == "" {
		return key
	}
	if key == "" {
		return prefix
	}
	return prefix + "." + key
}

func collectAttr(dst map[string]any, prefix string, attr slog.Attr) {
	attr.Value = attr.Value.Resolve()
	if attr.Equal(slog.Attr{}) {
		return
	}
	key := attrKey(prefix, attr.Key)
	if isSensitiveKey(key) {
		dst[key] = redacted
		return
	}
	if attr.Value.Kind() == slog.KindGroup {
		for _, child := range attr.Value.Group() {
			collectAttr(dst, key, child)
		}
		return
	}
	if key != "" {
		dst[key] = formatAttrValue(attr.Value)
	}
}

func isSensitiveKey(key string) bool {
	for part := range strings.SplitSeq(strings.ToLower(key), ".") {
		switch part {
		case "url", "endpoint", "headers", "header", "env", "environment", "body", "payload", "prompt", "panic":
			return true
		}
		for _, word := range []string{"secret", "token", "apikey", "api_key", "api-key", "password", "authorization", "credential", "private_key", "cookie"} {
			if strings.Contains(part, word) {
				return true
			}
		}
	}
	return false
}

// 旧 JSONL 中的属性可能来自脱敏覆盖不完整的版本。
func sanitizeSavedEntry(entry Entry) Entry {
	entry.Message = sanitizeText(entry.Message)
	for key, value := range entry.Attrs {
		if isSensitiveKey(key) {
			entry.Attrs[key] = redacted
			continue
		}
		switch value := value.(type) {
		case string:
			entry.Attrs[key] = sanitizeText(value)
		case nil, bool, float64:
		default:
			entry.Attrs[key] = redacted
		}
	}
	return entry
}

func formatAttrValue(v slog.Value) any {
	switch v.Kind() {
	case slog.KindString:
		return sanitizeText(v.String())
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
		switch value := v.Any().(type) {
		case error:
			return sanitizeText(value.Error())
		case []string:
			return sanitizeText(strings.Join(value, ", "))
		default:
			return redacted
		}
	}
}
