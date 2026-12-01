package applog

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func TestLoggerWritesJSONLRedactsSecretsAndEmits(t *testing.T) {
	dir := t.TempDir()
	svc := New(dir, nil)
	svc.Configure("", 7, true, 1)
	defer svc.Close()

	var emitted []Entry
	svc.SetEmitter(func(e Entry) { emitted = append(emitted, e) })

	logger := slog.New(svc.Handler())
	logger.Debug("调试信息", "step", 1)
	logger.Info("测试连接", "provider", "baidu", "api_key", "super-secret-key", "secretToken", "tok-123")
	logger.Warn("请求重试", "attempt", 2)
	logger.Error("保存失败", "error", os.ErrPermission)

	if len(emitted) != 4 {
		t.Fatalf("expected 4 emitted entries, got %d", len(emitted))
	}
	if emitted[1].Attrs["api_key"] != "[REDACTED]" || emitted[1].Attrs["secretToken"] != "[REDACTED]" {
		t.Fatalf("expected secrets redacted, got %+v", emitted[1].Attrs)
	}
	if emitted[1].Attrs["provider"] != "baidu" {
		t.Fatalf("expected non-secret attr preserved, got %+v", emitted[1].Attrs)
	}

	all := svc.Recent("all")
	if len(all) != 4 {
		t.Fatalf("expected 4 recent entries for all, got %d", len(all))
	}
	warns := svc.Recent("WARN")
	if len(warns) != 1 || warns[0].Level != "WARN" {
		t.Fatalf("expected 1 WARN entry, got %+v", warns)
	}

	today := time.Now().Local().Format(dateLayout)
	res, err := svc.QueryRange(context.Background(), RangeQuery{Date: today, Level: "all"})
	if err != nil || len(res.Entries) != 4 || res.Total != 4 {
		t.Fatalf("unexpected query range result: %+v err=%v", res, err)
	}
}

func TestRetentionCleanupAndDateValidation(t *testing.T) {
	dir := t.TempDir()
	fixedNow := time.Date(2026, 11, 30, 14, 30, 0, 0, time.Local)

	// 预先放置今天、前 2 天、前 5 天（应被 3 天保留策略清理）的日志文件
	for _, date := range []string{"2026-11-30", "2026-11-28", "2026-11-25"} {
		if err := os.WriteFile(filepath.Join(dir, logFileName(date)), []byte(""), 0o644); err != nil {
			t.Fatal(err)
		}
	}

	svc := New(dir, nil)
	svc.now = func() time.Time { return fixedNow }
	svc.Configure("", 3, false, 1)
	defer svc.Close()

	if _, err := os.Stat(filepath.Join(dir, logFileName("2026-11-25"))); !os.IsNotExist(err) {
		t.Fatalf("expected expired log file 2026-11-25 to be removed")
	}
	if _, err := os.Stat(filepath.Join(dir, logFileName("2026-11-28"))); err != nil {
		t.Fatalf("expected 2026-11-28 to be kept: %v", err)
	}

	dates, err := svc.AvailableDates(context.Background())
	if err != nil || len(dates) != 3 {
		t.Fatalf("expected 3 available dates, got %+v err=%v", dates, err)
	}
	if dates[0].Date != "2026-11-30" || dates[2].Date != "2026-11-28" {
		t.Fatalf("unexpected date range: %+v", dates)
	}

	if _, err := svc.QueryRange(context.Background(), RangeQuery{Date: "2026-11-27"}); err == nil {
		t.Fatalf("expected error for date beyond retention days")
	}
}

func TestTimeRangeQueryDirectorySwitchAndExport(t *testing.T) {
	dir1 := t.TempDir()
	dir2 := t.TempDir()
	fixedNow := time.Date(2026, 11, 30, 18, 0, 0, 0, time.Local)

	svc := New(dir1, nil)
	svc.now = func() time.Time { return fixedNow }
	defer svc.Close()

	// 切换到新目录后再写入不同时间点的日志
	svc.Configure(dir2, 7, false, 1)
	t1 := time.Date(2026, 11, 30, 9, 15, 0, 0, time.Local)
	t2 := time.Date(2026, 11, 30, 12, 30, 0, 0, time.Local)
	t3 := time.Date(2026, 11, 30, 16, 45, 0, 0, time.Local)
	svc.record(Entry{ID: 1, Time: t1.Format(time.RFC3339Nano), Timestamp: t1.UnixMilli(), Level: "INFO", Message: "早间任务"})
	svc.record(Entry{ID: 2, Time: t2.Format(time.RFC3339Nano), Timestamp: t2.UnixMilli(), Level: "WARN", Message: "午间告警", Attrs: map[string]any{"code": "Timeout"}})
	svc.record(Entry{ID: 3, Time: t3.Format(time.RFC3339Nano), Timestamp: t3.UnixMilli(), Level: "ERROR", Message: "晚间错误"})

	if _, err := os.Stat(filepath.Join(dir2, logFileName("2026-11-30"))); err != nil {
		t.Fatalf("expected log written to switched dir2: %v", err)
	}

	query := RangeQuery{Date: "2026-11-30", StartTime: "10:00", EndTime: "15:00", Level: "all"}
	res, err := svc.QueryRange(context.Background(), query)
	if err != nil || len(res.Entries) != 1 || res.Entries[0].Message != "午间告警" {
		t.Fatalf("unexpected time range query result: %+v err=%v", res, err)
	}

	exportPath := filepath.Join(t.TempDir(), "exported.log")
	count, err := svc.WriteExportFile(exportPath, query)
	if err != nil || count != 1 {
		t.Fatalf("expected 1 exported entry, got count=%d err=%v", count, err)
	}
	raw, err := os.ReadFile(exportPath)
	if err != nil {
		t.Fatal(err)
	}
	text := string(raw)
	if !strings.Contains(text, "[WARN] 午间告警 code=Timeout") {
		t.Fatalf("unexpected exported text: %q", text)
	}
}

func TestStartupUsesSavedRetentionAndLevel(t *testing.T) {
	dir := t.TempDir()
	now := time.Now()
	retained := filepath.Join(dir, logFileName(now.AddDate(0, 0, -8).Format(dateLayout)))
	expired := filepath.Join(dir, logFileName(now.AddDate(0, 0, -35).Format(dateLayout)))
	for _, path := range []string{retained, expired} {
		if err := os.WriteFile(path, nil, 0o600); err != nil {
			t.Fatal(err)
		}
	}
	svc := New(dir, nil)
	defer svc.Close()
	logger := slog.New(svc.Handler())
	logger.Debug("默认不记录调试")
	logger.Info("等待偏好")
	if _, err := os.Stat(expired); err != nil {
		t.Fatalf("偏好加载前发生了清理: %v", err)
	}

	svc.Configure("", 30, true, 3)
	svc.Configure("", 1, false, 2)
	logger.Debug("开发者模式调试")
	if _, err := os.Stat(retained); err != nil {
		t.Fatalf("保存的保留期内日志应留下: %v", err)
	}
	if _, err := os.Stat(expired); !os.IsNotExist(err) {
		t.Fatalf("过期日志应清理: %v", err)
	}
	result, err := svc.QueryRange(context.Background(), RangeQuery{})
	if err != nil || len(result.Entries) != 2 || result.Entries[0].Message != "等待偏好" || result.Entries[1].Level != "DEBUG" {
		t.Fatalf("启动日志应补写且等级应用最新配置: %+v %v", result, err)
	}
}

func TestAllLogSinksAndLegacyExportRedactCredentials(t *testing.T) {
	const secret = "fixture-sensitive"
	dir := t.TempDir()
	var stderr bytes.Buffer
	svc := New(dir, &stderr)
	defer svc.Close()
	svc.Configure("", 7, false, 1)
	var emitted Entry
	svc.SetEmitter(func(entry Entry) { emitted = entry })
	logger := slog.New(svc.Handler()).With("component", "feed").WithGroup("request")
	logger.Info("抓取失败", "error", errors.New("GET https://example.invalid/"+secret),
		"url", "https://example.invalid/rss?token="+secret, "api_key", secret,
		slog.Group("headers", "name", secret), slog.Any("nested", map[string]string{"Authorization": secret}))
	if emitted.Attrs["component"] != "feed" || emitted.Attrs["request.headers"] != redacted ||
		emitted.Attrs["request.nested"] != redacted || strings.Contains(stderr.String(), secret) {
		t.Fatalf("实时和 stderr 脱敏不一致: %+v %s", emitted.Attrs, stderr.String())
	}
	path := filepath.Join(dir, logFileName(time.Now().Format(dateLayout)))
	raw, err := os.ReadFile(path)
	if err != nil || bytes.Contains(raw, []byte(secret)) {
		t.Fatalf("JSONL 脱敏失败: %v", err)
	}
	legacy := Entry{Timestamp: time.Now().UnixMilli(), Level: "WARN", Message: "旧记录",
		Attrs: map[string]any{"url": "https://example.invalid/" + secret, "error": "Authorization: Bearer " + secret}}
	line, err := json.Marshal(legacy)
	if err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, append(raw, append(line, '\n')...), 0o600); err != nil {
		t.Fatal(err)
	}
	export := filepath.Join(t.TempDir(), "export.log")
	if count, err := svc.WriteExportFile(export, RangeQuery{}); err != nil || count != 2 {
		t.Fatalf("导出失败: %d %v", count, err)
	}
	data, err := os.ReadFile(export)
	if err != nil || bytes.Contains(data, []byte(secret)) || !bytes.Contains(data, []byte("旧记录")) {
		t.Fatalf("历史记录导出脱敏失败: %v", err)
	}
}

func TestStorageFailureRemainsVisibleAfterRecovery(t *testing.T) {
	root := t.TempDir()
	blocked := filepath.Join(root, "blocked")
	if err := os.WriteFile(blocked, nil, 0o600); err != nil {
		t.Fatal(err)
	}
	svc := New(filepath.Join(blocked, "logs"), nil)
	defer svc.Close()
	var events []StorageStatus
	svc.SetStorageEmitter(func(status StorageStatus) { events = append(events, status) })
	svc.Configure("", 7, false, 1)
	logger := slog.New(svc.Handler())
	logger.Info("仍可实时查看")
	if status := svc.StorageStatus(); status.State != "failed" || !status.HasGap || len(svc.Recent("all")) != 1 {
		t.Fatalf("落盘失败未反馈或实时记录缺失: %+v", status)
	}
	svc.Configure(filepath.Join(root, "valid"), 7, false, 2)
	logger.Info("写入恢复")
	status := svc.StorageStatus()
	if status.State != "ready" || !status.HasGap || len(events) != 3 || events[2] != status {
		t.Fatalf("恢复后的缺口状态不正确: %+v %+v", status, events)
	}
}

func TestTimeRangeIncludesBothOccurrencesOfRepeatedHour(t *testing.T) {
	location, err := time.LoadLocation("America/New_York")
	if err != nil {
		t.Fatal(err)
	}
	old := time.Local
	time.Local = location
	t.Cleanup(func() { time.Local = old })
	earlier := time.Date(2026, 11, 1, 5, 30, 0, 0, time.UTC)
	later := earlier.Add(time.Hour)
	svc := New(t.TempDir(), nil)
	defer svc.Close()
	svc.now = func() time.Time { return later }
	svc.Configure("", 7, false, 1)
	svc.record(Entry{ID: 1, Timestamp: earlier.UnixMilli(), Level: "INFO", Message: "first"})
	svc.record(Entry{ID: 2, Timestamp: later.UnixMilli(), Level: "INFO", Message: "second"})
	all, err := svc.QueryRange(t.Context(), RangeQuery{Date: "2026-11-01"})
	if err != nil || all.Total != 2 {
		t.Fatalf("full day entries=%d %v", all.Total, err)
	}
	filter := RangeQuery{Date: "2026-11-01", StartTime: "01:15", EndTime: "01:45"}
	ranged, err := svc.QueryRange(t.Context(), filter)
	if err != nil {
		t.Fatal(err)
	}
	count, err := svc.WriteExportFile(filepath.Join(t.TempDir(), "out.log"), filter)
	if err != nil || ranged.Total != 2 || count != 2 {
		t.Fatalf("filtered=%d, exported=%d, err=%v", ranged.Total, count, err)
	}
}
