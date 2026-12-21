package backup

import (
	"context"
	"errors"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"testing"
	"time"
)

func TestPartialDirectoryRemoval(t *testing.T) {
	dir := t.TempDir()
	old, slot := filepath.Join(dir, "old"), filepath.Join(dir, "slot")
	if err := os.Mkdir(old, 0700); err != nil {
		t.Fatal(err)
	}
	path := filepath.Join(old, "theme.css")
	if err := os.WriteFile(path, []byte("original"), 0600); err != nil {
		t.Fatal(err)
	}
	var undo func() error
	err := copyThenRemoveDirectory(old, slot, func() { undo = func() error { return restoreFromRollbackSlot(old, slot) } }, func(string) error {
		if undo == nil {
			t.Fatal("删除前未登记回滚")
		}
		if err := os.Remove(path); err != nil {
			t.Fatal(err)
		}
		return os.ErrPermission
	})
	if !errors.Is(err, os.ErrPermission) {
		t.Fatal(err)
	}
	if err := undo(); err != nil {
		t.Fatal(err)
	}
	if got, err := os.ReadFile(path); err != nil || string(got) != "original" {
		t.Fatal("未恢复原文件", err)
	}
}

func TestRestoreFailureBoundaries(t *testing.T) {
	for _, step := range []string{"file:fealdhord.db-wal", "file:fealdhord.db-shm", "file:fealdhord.db", "dir:themes"} {
		t.Run(step, func(t *testing.T) {
			ctx := context.Background()
			svc, store, _, root := newTestEnv(t)
			pkg := filepath.Join(root, "empty.fhbak")
			if _, err := svc.ExportLocal(ctx, LocalExportRequest{DestinationPath: pkg}); err != nil {
				t.Fatal(err)
			}
			if ok, err := store.SavePreferences(ctx, "{}", 0, 1); err != nil || !ok {
				t.Fatal("保存偏好", err)
			}
			svc.swapFailHook = func(key string) error {
				if key != step {
					return nil
				}
				if key == "dir:themes" {
					// 模拟回退时主库位置被非空目录占用。
					if err := os.Remove(svc.dbPath); err != nil {
						t.Fatal(err)
					}
					if err := os.MkdirAll(filepath.Join(svc.dbPath, "occupied"), 0700); err != nil {
						t.Fatal(err)
					}
				}
				return os.ErrPermission
			}
			res, err := svc.RestoreLocalBackup(ctx, RestoreRequest{FilePath: pkg})
			if err != nil || res.Success || res.PreRestoreBackupPath == "" {
				t.Fatal(res, err)
			}
			if step == "dir:themes" {
				slots, _ := filepath.Glob(filepath.Join(svc.dataDir, ".restore-rollback-*", "fealdhord.db"))
				if res.RolledBack || res.RequiresRestart || len(slots) != 1 || !strings.Contains(res.Message, filepath.Dir(slots[0])) {
					t.Fatal(res, slots)
				}
				if _, err := svc.ExportLocal(ctx, LocalExportRequest{DestinationPath: pkg}); err == nil {
					t.Fatal("未阻止后续覆盖")
				}
				return
			}
			defer svc.store.Close()
			pref, err := svc.store.LoadPreferences(ctx)
			if !res.RolledBack || !res.RequiresRestart || err != nil || pref.Revision != 1 {
				t.Fatal(res, pref, err)
			}
		})
	}
}

func testSchedule(t *testing.T) (*Service, *mockS3, SaveConfigRequest) {
	t.Helper()
	svc, _, _, _ := newTestEnv(t)
	m := newMockS3()
	svc.s3Factory = func(S3Config, string) (s3Backend, error) { return m, nil }
	req := SaveConfigRequest{S3: S3Config{Enabled: true, Bucket: "test", AccessKey: "key", Prefix: "daily", ScheduleTime: "03:00"}, S3Secret: "test", BackupPassword: "test-pwd"}
	if _, err := svc.SaveConfig(context.Background(), req); err != nil {
		t.Fatal(err)
	}
	return svc, m, req
}

func TestScheduleGenerationBackoffAndNewSnapshot(t *testing.T) {
	svc, m, _ := testSchedule(t)
	ctx := context.Background()
	now := time.Date(2026, 12, 21, 10, 0, 0, 0, time.Local)
	svc.nowFunc = func() time.Time { return now }
	if err := os.MkdirAll(svc.cacheDir, 0700); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(svc.stagingDir(), nil, 0600); err != nil {
		t.Fatal(err)
	}
	svc.checkScheduledAndRetry(ctx)
	st := svc.GetConfig(ctx).Status
	if st.NextRetryAt == "" || st.PendingFile != "" {
		t.Fatal(st)
	}
	if err := os.Remove(svc.stagingDir()); err != nil {
		t.Fatal(err)
	}
	now = now.Add(time.Minute)
	svc.checkScheduledAndRetry(ctx)
	if m.putCount != 0 {
		t.Fatal("未退避")
	}
	m.failPut = true
	now = now.Add(15 * time.Minute)
	svc.checkScheduledAndRetry(ctx)
	old := svc.GetConfig(ctx).Status
	if old.PendingFile == "" {
		t.Fatal(old)
	}
	now = now.Add(24 * time.Hour)
	svc.checkScheduledAndRetry(ctx)
	next := svc.GetConfig(ctx).Status
	if next.RetryCount != 1 || next.PendingObject == old.PendingObject || next.PendingFile == "" {
		t.Fatal(next)
	}
	m.failPut = false
	now = now.Add(16 * time.Minute)
	svc.checkScheduledAndRetry(ctx)
	if _, ok := m.objects[next.PendingObject]; !ok {
		t.Fatal("未重用当天新包")
	}
}

type waitingS3 struct {
	*mockS3
	entered, release chan struct{}
}

func (w waitingS3) PutFile(context.Context, string, string, map[string]string) error {
	close(w.entered)
	<-w.release
	return os.ErrDeadlineExceeded
}

func TestSaveDuringUpload(t *testing.T) {
	svc, m, req := testSchedule(t)
	w := waitingS3{m, make(chan struct{}), make(chan struct{})}
	svc.s3Factory = func(S3Config, string) (s3Backend, error) { return w, nil }
	ctx := context.Background()
	done := make(chan error, 1)
	go func() { _, err := svc.RunS3BackupNow(ctx); done <- err }()
	select {
	case <-w.entered:
	case err := <-done:
		t.Fatal(err)
	case <-time.After(10 * time.Second):
		t.Fatal("未进入模拟上传")
	}
	req.S3.Prefix = "new"
	req.BackupPassword = "changed"
	saved := make(chan error, 1)
	go func() { _, err := svc.SaveConfig(ctx, req); saved <- err }()
	select {
	case err := <-saved:
		close(w.release)
		t.Fatal("上传中配置提前落盘", err)
	case <-time.After(30 * time.Millisecond):
	}
	close(w.release)
	if err := <-done; err == nil {
		t.Fatal("应返回模拟上传错误")
	}
	if err := <-saved; err != nil {
		t.Fatal(err)
	}
	disk, err := loadConfigFile(svc.dataDir)
	if err != nil || disk.S3.Prefix != "new" || disk.Status.PendingFile != "" || disk.Status.NextRetryAt != "" || disk.Status != svc.GetConfig(ctx).Status {
		t.Fatal("旧任务覆盖配置或状态", err)
	}
}

type failingCreds struct {
	*memoryCreds
	failUndo bool
}

func (c failingCreds) Set(k, v string) error {
	if k == s3PasswordRef || c.failUndo && v == "old" {
		return os.ErrPermission
	}
	return c.memoryCreds.Set(k, v)
}

func TestCredentialCompensation(t *testing.T) {
	svc, _, mem, _ := newTestEnv(t)
	for _, fail := range []bool{false, true} {
		if err := mem.Set(s3SecretRef, "old"); err != nil {
			t.Fatal(err)
		}
		svc.creds = failingCreds{mem, fail}
		_, err := svc.SaveConfig(context.Background(), SaveConfigRequest{S3Secret: "new", BackupPassword: "test", S3: S3Config{ScheduleTime: "03:00"}})
		got, _ := mem.Get(s3SecretRef)
		if err == nil || strings.Contains(err.Error(), "凭据回退失败") != fail || (!fail && got != "old") {
			t.Fatal("未正确补偿或报告", err)
		}
	}
}

func TestRestartScheduling(t *testing.T) {
	svc, _, _, root := newTestEnv(t)
	quit := false
	svc.restartFunc = func() error {
		return scheduleRelaunch(exec.Command(filepath.Join(root, "missing")), func() { quit = true })
	}
	if err := svc.RestartApp(); err == nil || quit {
		t.Fatal("安排失败应保留应用并报错")
	}
	if runtime.GOOS == "windows" {
		return
	}
	cmd := relaunchCommand("linux", "/usr/bin/true", os.Getpid())
	ctx, cancel := context.WithTimeout(context.Background(), 200*time.Millisecond)
	defer cancel()
	wait := exec.CommandContext(ctx, cmd.Path, cmd.Args[1:]...)
	if err := wait.Run(); err == nil || ctx.Err() == nil {
		t.Fatal("旧进程存活时不应启动", err)
	}
}

func TestConfigWriteFailureRestoresBothSecrets(t *testing.T) {
	svc, _, mem, root := newTestEnv(t)
	for _, key := range []string{s3SecretRef, s3PasswordRef} {
		if err := mem.Set(key, "before"); err != nil {
			t.Fatal(err)
		}
	}
	svc.dataDir = filepath.Join(root, "not-a-directory")
	if err := os.WriteFile(svc.dataDir, nil, 0600); err != nil {
		t.Fatal(err)
	}
	_, err := svc.SaveConfig(context.Background(), SaveConfigRequest{S3Secret: "after", BackupPassword: "after", S3: S3Config{ScheduleTime: "03:00"}})
	if err == nil || !strings.Contains(err.Error(), "保存备份配置失败") {
		t.Fatal(err)
	}
	for _, key := range []string{s3SecretRef, s3PasswordRef} {
		if v, err := mem.Get(key); err != nil || v != "before" {
			t.Fatal("落盘失败后未恢复凭据")
		}
	}
}

func TestRestoreScanErrorStopsBeforeShutdown(t *testing.T) {
	svc, _, _, root := newTestEnv(t)
	ctx := context.Background()
	pkg := filepath.Join(root, "empty.fhbak")
	if _, err := svc.ExportLocal(ctx, LocalExportRequest{DestinationPath: pkg}); err != nil {
		t.Fatal(err)
	}
	svc.themesDir = filepath.Join(pkg, "themes")
	svc.beforeSwap = func() { t.Fatal("无法扫描时不应停写") }
	if _, err := svc.RestoreLocalBackup(ctx, RestoreRequest{FilePath: pkg}); err == nil {
		t.Fatal("目录检查错误未中止恢复")
	}
}
