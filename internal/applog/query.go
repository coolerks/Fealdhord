package applog

import (
	"bufio"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"time"
)

const (
	defaultQueryLimit = 1000
	maxQueryLimit     = 5000
)

// DateOption 描述保留天数范围内可选的一个日志日期。
type DateOption struct {
	Date   string `json:"date"`
	HasLog bool   `json:"hasLog"`
	Size   int64  `json:"size"`
}

// RangeQuery 表示按某天及时间范围查询或导出日志的筛选条件。
type RangeQuery struct {
	Date      string `json:"date"`      // YYYY-MM-DD（本地日期）
	StartTime string `json:"startTime"` // HH:MM，留空表示 00:00
	EndTime   string `json:"endTime"`   // HH:MM，留空表示 23:59
	Level     string `json:"level"`     // "all" | "DEBUG" | "INFO" | "WARN" | "ERROR"
	Limit     int    `json:"limit"`
}

// RangeResult 表示历史范围日志的查询结果。
type RangeResult struct {
	Entries   []Entry `json:"entries"`
	Total     int     `json:"total"`
	Truncated bool    `json:"truncated"`
}

// ExportResult 表示日志导出结果。
type ExportResult struct {
	Path      string `json:"path"`
	Count     int    `json:"count"`
	Cancelled bool   `json:"cancelled"`
}

// Recent 返回内存环形缓冲中最近的运行日志（按时间升序）。
func (s *Service) Recent(level string) []Entry {
	filter := normalizeLevelFilter(level)
	s.mu.Lock()
	defer s.mu.Unlock()
	out := make([]Entry, 0, len(s.ring))
	for _, item := range s.ring {
		if matchesLevel(item.Level, filter) {
			out = append(out, item)
		}
	}
	return out
}

// AvailableDates 返回保留天数范围内所有可选日期（从今天倒序排列）。
func (s *Service) AvailableDates(_ context.Context) ([]DateOption, error) {
	s.mu.Lock()
	dir := s.activeDirLocked()
	days := s.retentionDays
	s.mu.Unlock()

	now := s.now().Local()
	today := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, now.Location())
	out := make([]DateOption, 0, days)
	for offset := 0; offset < days; offset++ {
		day := today.AddDate(0, 0, -offset)
		date := day.Format(dateLayout)
		opt := DateOption{Date: date}
		if dir != "" {
			if info, err := os.Stat(filepath.Join(dir, logFileName(date))); err == nil && !info.IsDir() {
				opt.HasLog = info.Size() > 0
				opt.Size = info.Size()
			}
		}
		out = append(out, opt)
	}
	return out, nil
}

// QueryRange 按某天 + 时间范围 + 级别查询历史日志。
func (s *Service) QueryRange(_ context.Context, query RangeQuery) (RangeResult, error) {
	dir, day, startMinute, endMinute, levelFilter, err := s.validateRangeQuery(query)
	if err != nil {
		return RangeResult{}, err
	}
	limit := query.Limit
	if limit <= 0 {
		limit = defaultQueryLimit
	}
	if limit > maxQueryLimit {
		limit = maxQueryLimit
	}
	if dir == "" {
		return RangeResult{Entries: []Entry{}}, nil
	}
	entries, total, truncated, err := readFilteredEntries(filepath.Join(dir, logFileName(day.Format(dateLayout))), day, startMinute, endMinute, levelFilter, limit)
	if err != nil {
		return RangeResult{}, err
	}
	return RangeResult{Entries: entries, Total: total, Truncated: truncated}, nil
}

// WriteExportFile 将符合范围条件的全部日志写入指定路径（供 ExportRange 和单元测试复用）。
func (s *Service) WriteExportFile(path string, query RangeQuery) (int, error) {
	dir, day, startMinute, endMinute, levelFilter, err := s.validateRangeQuery(query)
	if err != nil {
		return 0, err
	}
	var entries []Entry
	if dir != "" {
		entries, _, _, err = readFilteredEntries(filepath.Join(dir, logFileName(day.Format(dateLayout))), day, startMinute, endMinute, levelFilter, 0)
		if err != nil {
			return 0, err
		}
	}
	var b strings.Builder
	for _, entry := range entries {
		b.WriteString(formatEntryLine(entry))
		b.WriteByte('\n')
	}
	if err := os.WriteFile(path, []byte(b.String()), 0o600); err != nil {
		return 0, err
	}
	return len(entries), nil
}

func (s *Service) validateRangeQuery(query RangeQuery) (dir string, day time.Time, startMinute, endMinute int, levelFilter string, err error) {
	s.mu.Lock()
	dir = s.activeDirLocked()
	days := s.retentionDays
	s.mu.Unlock()

	dateStr := strings.TrimSpace(query.Date)
	if dateStr == "" {
		dateStr = s.now().Local().Format(dateLayout)
	}
	day, err = time.ParseInLocation(dateLayout, dateStr, time.Local)
	if err != nil {
		return "", time.Time{}, 0, 0, "", errors.New("日期格式无效，应为 YYYY-MM-DD")
	}
	now := s.now().Local()
	today := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, now.Location())
	oldest := today.AddDate(0, 0, -(days - 1))
	if day.Before(oldest) || day.After(today) {
		return "", time.Time{}, 0, 0, "", fmt.Errorf("日期超出保留天数范围（最多可查最近 %d 天）", days)
	}

	startHour, startMin, err := parseClock(query.StartTime, 0, 0)
	if err != nil {
		return "", time.Time{}, 0, 0, "", errors.New("开始时间格式无效，应为 HH:MM")
	}
	endHour, endMin, err := parseClock(query.EndTime, 23, 59)
	if err != nil {
		return "", time.Time{}, 0, 0, "", errors.New("结束时间格式无效，应为 HH:MM")
	}

	startMinute, endMinute = startHour*60+startMin, endHour*60+endMin
	if endMinute < startMinute {
		return "", time.Time{}, 0, 0, "", errors.New("结束时间不能早于开始时间")
	}
	return dir, day, startMinute, endMinute, normalizeLevelFilter(query.Level), nil
}

func parseClock(raw string, defaultHour, defaultMin int) (int, int, error) {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return defaultHour, defaultMin, nil
	}
	parsed, err := time.Parse("15:04", trimmed)
	if err != nil {
		return 0, 0, err
	}
	return parsed.Hour(), parsed.Minute(), nil
}

func normalizeLevelFilter(level string) string {
	switch strings.ToUpper(strings.TrimSpace(level)) {
	case "", "ALL":
		return "all"
	case "DEBUG", "INFO", "WARN", "ERROR":
		return strings.ToUpper(strings.TrimSpace(level))
	default:
		return "all"
	}
}

func matchesLevel(entryLevel, filter string) bool {
	if filter == "" || filter == "all" {
		return true
	}
	return strings.EqualFold(entryLevel, filter)
}

func readFilteredEntries(path string, day time.Time, startMinute, endMinute int, levelFilter string, limit int) ([]Entry, int, bool, error) {
	f, err := os.Open(path)
	if err != nil {
		if errors.Is(err, os.ErrNotExist) {
			return []Entry{}, 0, false, nil
		}
		return nil, 0, false, err
	}
	defer f.Close()

	year, month, date := day.Date()
	entries := make([]Entry, 0, 64)
	total := 0
	truncated := false

	scanner := bufio.NewScanner(f)
	scanner.Buffer(make([]byte, 0, 64*1024), 4*1024*1024)
	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		if line == "" {
			continue
		}
		var entry Entry
		if err := json.Unmarshal([]byte(line), &entry); err != nil {
			continue
		}
		at := time.UnixMilli(entry.Timestamp).In(day.Location())
		entryYear, entryMonth, entryDate := at.Date()
		minute := at.Hour()*60 + at.Minute()
		if entryYear != year || entryMonth != month || entryDate != date || minute < startMinute || minute > endMinute {
			continue
		}
		if !matchesLevel(entry.Level, levelFilter) {
			continue
		}
		total++
		if limit > 0 && len(entries) >= limit {
			truncated = true
			continue
		}
		entries = append(entries, sanitizeSavedEntry(entry))
	}
	if err := scanner.Err(); err != nil {
		return nil, 0, false, err
	}
	return entries, total, truncated, nil
}

func formatEntryLine(entry Entry) string {
	ts := time.UnixMilli(entry.Timestamp).Local().Format("2006-01-02 15:04:05.000")
	var b strings.Builder
	fmt.Fprintf(&b, "[%s] [%s] %s", ts, entry.Level, entry.Message)
	if len(entry.Attrs) > 0 {
		keys := make([]string, 0, len(entry.Attrs))
		for k := range entry.Attrs {
			keys = append(keys, k)
		}
		sort.Strings(keys)
		for _, k := range keys {
			fmt.Fprintf(&b, " %s=%v", k, entry.Attrs[k])
		}
	}
	return b.String()
}

func defaultExportFilename(query RangeQuery, now time.Time) string {
	date := strings.TrimSpace(query.Date)
	if date == "" {
		date = now.Local().Format(dateLayout)
	}
	start := strings.ReplaceAll(strings.TrimSpace(query.StartTime), ":", "")
	if start == "" {
		start = "0000"
	}
	end := strings.ReplaceAll(strings.TrimSpace(query.EndTime), ":", "")
	if end == "" {
		end = "2359"
	}
	return fmt.Sprintf("fealdhord-%s_%s-%s.log", date, start, end)
}
