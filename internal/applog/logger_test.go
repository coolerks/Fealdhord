package applog

import (
	"context"
	"log/slog"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func TestLoggerWritesJSONLRedactsSecretsAndEmits(t *testing.T) {
	dir := t.TempDir()
	svc := New(dir, 7, nil)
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

	svc := New(dir, 3, nil)
	svc.now = func() time.Time { return fixedNow }
	svc.Configure("", 3)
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

	svc := New(dir1, 7, nil)
	svc.now = func() time.Time { return fixedNow }
	defer svc.Close()

	// 切换到新目录后再写入不同时间点的日志
	svc.Configure(dir2, 7)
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
