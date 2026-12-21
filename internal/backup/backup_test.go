package backup

import (
	"archive/zip"
	"bytes"
	"context"
	"errors"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/coolerks/Fealdhord/internal/database"
	"github.com/zalando/go-keyring"
)

type memoryCreds struct {
	mu      sync.Mutex
	values  map[string]string
	failAll bool
}

func newMemoryCreds() *memoryCreds {
	return &memoryCreds{values: map[string]string{}}
}

func (m *memoryCreds) Get(ref string) (string, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	if m.failAll {
		return "", errors.New("keyring unavailable")
	}
	v, ok := m.values[ref]
	if !ok {
		return "", keyring.ErrNotFound
	}
	return v, nil
}

func (m *memoryCreds) Set(ref, secret string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if m.failAll {
		return errors.New("keyring unavailable")
	}
	m.values[ref] = secret
	return nil
}

func (m *memoryCreds) Delete(ref string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if m.failAll {
		return errors.New("keyring unavailable")
	}
	delete(m.values, ref)
	return nil
}

type mockS3Object struct {
	data     []byte
	metadata map[string]string
	modTime  time.Time
}

type mockS3 struct {
	mu          sync.Mutex
	objects     map[string]mockS3Object
	failPut     bool
	failDelete  bool
	putCount    int
	deleteCalls []string
}

func newMockS3() *mockS3 {
	return &mockS3{objects: map[string]mockS3Object{}}
}

func (m *mockS3) PutFile(_ context.Context, key, filePath string, metadata map[string]string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.putCount++
	if m.failPut {
		return errors.New("network timeout")
	}
	raw, err := os.ReadFile(filePath)
	if err != nil {
		return err
	}
	cpMeta := map[string]string{}
	for k, v := range metadata {
		cpMeta[k] = v
	}
	m.objects[key] = mockS3Object{data: raw, metadata: cpMeta, modTime: time.Now().UTC()}
	return nil
}

func (m *mockS3) PutSmall(_ context.Context, key string, body []byte) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if m.failPut {
		return errors.New("access denied")
	}
	m.objects[key] = mockS3Object{data: append([]byte(nil), body...), modTime: time.Now().UTC()}
	return nil
}

func (m *mockS3) GetFile(_ context.Context, key, dstPath string) error {
	m.mu.Lock()
	obj, ok := m.objects[key]
	m.mu.Unlock()
	if !ok {
		return errors.New("no such key")
	}
	return os.WriteFile(dstPath, obj.data, 0o600)
}

func (m *mockS3) List(_ context.Context, prefix string) ([]s3ListedObject, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	var out []s3ListedObject
	for k, obj := range m.objects {
		if strings.HasPrefix(k, prefix) {
			out = append(out, s3ListedObject{Key: k, Size: int64(len(obj.data)), LastModified: obj.modTime})
		}
	}
	return out, nil
}

func (m *mockS3) HeadMetadata(_ context.Context, key string) (map[string]string, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	obj, ok := m.objects[key]
	if !ok {
		return nil, errors.New("not found")
	}
	return obj.metadata, nil
}

func (m *mockS3) Delete(_ context.Context, key string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.deleteCalls = append(m.deleteCalls, key)
	if m.failDelete {
		return errors.New("AccessDenied: DeleteObject")
	}
	delete(m.objects, key)
	return nil
}

func newTestEnv(t *testing.T) (*Service, *database.Store, *memoryCreds, string) {
	t.Helper()
	ctx := context.Background()
	root := t.TempDir()
	dataDir := filepath.Join(root, "data")
	cacheDir := filepath.Join(root, "cache")
	dbPath := filepath.Join(dataDir, "fealdhord.db")
	themesDir := filepath.Join(dataDir, "themes")
	aiDir := filepath.Join(dataDir, "ai-platform")
	mediaDir := filepath.Join(cacheDir, "media")

	store, err := database.Open(ctx, dbPath)
	if err != nil {
		t.Fatalf("database.Open: %v", err)
	}
	t.Cleanup(func() { _ = store.Close() })

	creds := newMemoryCreds()
	svc := NewService(Options{
		DataDir:       dataDir,
		CacheDir:      cacheDir,
		DBPath:        dbPath,
		ThemesDir:     themesDir,
		AIPlatformDir: aiDir,
		MediaCacheDir: mediaDir,
		AppVersion:    "0.1.0-test",
		Store:         store,
		Credentials:   creds,
	})
	return svc, store, creds, root
}

func TestEncryptDecryptRoundTripAndErrors(t *testing.T) {
	dir := t.TempDir()
	src := filepath.Join(dir, "plain.bin")
	enc := filepath.Join(dir, "enc.fhbak")
	dec := filepath.Join(dir, "dec.bin")

	// 恰好超过 2 个分块以测试多块与末块校验
	payload := bytes.Repeat([]byte("fealdhord-backup-test-data-0123456789\n"), 4000)
	if err := os.WriteFile(src, payload, 0o600); err != nil {
		t.Fatal(err)
	}
	if err := EncryptFile(src, enc, "super-secret-pass"); err != nil {
		t.Fatalf("EncryptFile: %v", err)
	}
	isEnc, err := IsEncryptedFile(enc)
	if err != nil || !isEnc {
		t.Fatalf("IsEncryptedFile = (%v, %v), want (true, nil)", isEnc, err)
	}
	if err := DecryptFile(enc, dec, "wrong-password"); !errors.Is(err, ErrWrongPassword) {
		t.Fatalf("wrong password err = %v, want ErrWrongPassword", err)
	}
	if err := DecryptFile(enc, dec, "super-secret-pass"); err != nil {
		t.Fatalf("DecryptFile: %v", err)
	}
	got, err := os.ReadFile(dec)
	if err != nil || !bytes.Equal(got, payload) {
		t.Fatalf("decrypted content mismatch")
	}

	// 篡改密文末尾应被拒绝
	raw, _ := os.ReadFile(enc)
	raw[len(raw)-1] ^= 0xff
	corrupt := filepath.Join(dir, "corrupt.fhbak")
	_ = os.WriteFile(corrupt, raw, 0o600)
	if err := DecryptFile(corrupt, dec, "super-secret-pass"); err == nil {
		t.Fatalf("expected error on tampered ciphertext")
	}
}

func TestLocalExportRestoreRollbackAndSanitization(t *testing.T) {
	ctx := context.Background()
	svc, store, _, root := newTestEnv(t)

	// 准备库内数据（含概览配置、会话、定时任务）与库外文件（含带 secretRef 的 mcp-clients.json）
	now := time.Now().UTC().UnixMilli()
	if err := store.SaveAppSetting(ctx, "overview_preferences", `{"more_mode":"cards"}`, now); err != nil {
		t.Fatal(err)
	}
	// 准备库外文件（主题、Skill、带 secretRef 的 mcp-clients.json、媒体缓存）
	if err := os.MkdirAll(filepath.Join(svc.themesDir, "my-theme", "images"), 0o700); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(svc.themesDir, "my-theme", "light.css"), []byte("body{color:red}"), 0o600); err != nil {
		t.Fatal(err)
	}
	if err := os.MkdirAll(filepath.Join(svc.aiPlatformDir, "skills"), 0o700); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(svc.aiPlatformDir, "skills", "custom.json"), []byte(`{"name":"custom"}`), 0o600); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(svc.aiPlatformDir, "mcp-clients.json"), []byte(`[{"id":"m1","secretRef":"mcp-client-config:m1:abc","bearer":"TOP_SECRET_TOKEN"}]`), 0o600); err != nil {
		t.Fatal(err)
	}
	if err := os.MkdirAll(svc.mediaCacheDir, 0o700); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(svc.mediaCacheDir, "cover1.png"), []byte("pngdata"), 0o600); err != nil {
		t.Fatal(err)
	}

	// 1. 导出明文包，检查脱敏（绝不含密钥）
	plainOut := filepath.Join(root, "plain.fhbak")
	exp, err := svc.ExportLocal(ctx, LocalExportRequest{
		DestinationPath: plainOut,
		Encrypt:         false,
		IncludeMedia:    true,
	})
	if err != nil {
		t.Fatalf("ExportLocal plain: %v", err)
	}
	if exp.Encrypted || !exp.Manifest.Includes.MediaCache {
		t.Fatalf("unexpected export meta: %+v", exp)
	}
	// 验证明文包中的 mcp-clients.json 已剥离 secretRef 与 bearer
	zr, err := zip.OpenReader(plainOut)
	if err != nil {
		t.Fatal(err)
	}
	for _, f := range zr.File {
		if f.Name == "configs/mcp-clients.json" {
			rc, _ := f.Open()
			var buf bytes.Buffer
			_, _ = buf.ReadFrom(rc)
			_ = rc.Close()
			if strings.Contains(buf.String(), "TOP_SECRET_TOKEN") || strings.Contains(buf.String(), "secretRef") {
				t.Fatalf("plain backup leaked secret: %s", buf.String())
			}
		}
	}
	_ = zr.Close()

	// 2. 导出加密包，验证预览需要密码，输对密码后可预览
	encOut := filepath.Join(root, "enc.fhbak")
	if _, err := svc.ExportLocal(ctx, LocalExportRequest{
		DestinationPath: encOut,
		Encrypt:         true,
		Password:        "backup-pwd-123",
		IncludeMedia:    true,
	}); err != nil {
		t.Fatalf("ExportLocal enc: %v", err)
	}
	prevNoPwd, err := svc.PreviewLocalBackup(ctx, encOut, "")
	if err != nil || !prevNoPwd.Encrypted || !prevNoPwd.NeedsPassword || prevNoPwd.Manifest != nil {
		t.Fatalf("PreviewLocalBackup without password = %+v, err=%v", prevNoPwd, err)
	}
	prevOK, err := svc.PreviewLocalBackup(ctx, encOut, "backup-pwd-123")
	if err != nil || prevOK.NeedsPassword || prevOK.Manifest == nil {
		t.Fatalf("PreviewLocalBackup with password = %+v, err=%v", prevOK, err)
	}

	// 3. 在目标端修改本地数据后，模拟换入校验失败，验证完整回退并返回 RolledBack + RequiresRestart
	if err := os.WriteFile(filepath.Join(svc.themesDir, "my-theme", "light.css"), []byte("body{color:blue}"), 0o600); err != nil {
		t.Fatal(err)
	}
	svc.verifyHook = func() error { return errors.New("simulated post-swap open error") }
	rbRes, err := svc.RestoreLocalBackup(ctx, RestoreRequest{FilePath: encOut, Password: "backup-pwd-123"})
	if err != nil || rbRes.Success || !rbRes.RolledBack || !rbRes.RequiresRestart {
		t.Fatalf("expected rolled back result from verifyHook, got res=%+v err=%v", rbRes, err)
	}
	cssAfterRollback, _ := os.ReadFile(filepath.Join(svc.themesDir, "my-theme", "light.css"))
	if string(cssAfterRollback) != "body{color:blue}" {
		t.Fatalf("theme was not rolled back: got %q", string(cssAfterRollback))
	}

	// 3b. 模拟替换中间阶段失败（旧主题已移入回滚槽、新主题尚未写入时失败），验证旧主题和主库均完好无损
	svc.verifyHook = nil
	svc.swapFailHook = func(step string) error {
		if step == "dir:themes" {
			return errors.New("simulated disk full during themes swap")
		}
		return nil
	}
	midRes, err := svc.RestoreLocalBackup(ctx, RestoreRequest{FilePath: encOut, Password: "backup-pwd-123"})
	if err != nil || midRes.Success || !midRes.RolledBack || !midRes.RequiresRestart {
		t.Fatalf("expected clean rollback on mid-swap failure, got res=%+v err=%v", midRes, err)
	}
	cssAfterMidRollback, _ := os.ReadFile(filepath.Join(svc.themesDir, "my-theme", "light.css"))
	if string(cssAfterMidRollback) != "body{color:blue}" {
		t.Fatalf("theme lost after mid-swap failure: got %q", string(cssAfterMidRollback))
	}
	svc.swapFailHook = nil

	// 4. 移除失败钩子，正常恢复应成功并覆盖主题、保留本机 device_id
	svc.verifyHook = nil
	origDeviceID := svc.GetConfig(ctx).DeviceID
	res, err := svc.RestoreLocalBackup(ctx, RestoreRequest{FilePath: encOut, Password: "backup-pwd-123"})
	if err != nil || !res.Success || !res.RequiresRestart {
		t.Fatalf("RestoreLocalBackup = %+v, err=%v", res, err)
	}
	cssAfterRestore, _ := os.ReadFile(filepath.Join(svc.themesDir, "my-theme", "light.css"))
	if string(cssAfterRestore) != "body{color:red}" {
		t.Fatalf("theme not restored: got %q", string(cssAfterRestore))
	}
	if svc.GetConfig(ctx).DeviceID != origDeviceID {
		t.Fatalf("device_id changed across restore")
	}
}

func TestS3EnforcementRetryPruneAndPermissionSeparation(t *testing.T) {
	ctx := context.Background()
	svc, _, creds, _ := newTestEnv(t)
	mock := newMockS3()
	svc.s3Factory = func(cfg S3Config, secret string) (s3Backend, error) { return mock, nil }

	// 1. 未设备份密码禁止开启 S3
	_, err := svc.SaveConfig(ctx, SaveConfigRequest{
		S3: S3Config{
			Enabled:      true,
			Bucket:       "my-bucket",
			AccessKey:    "AKIA",
			ScheduleTime: "03:00",
			KeepCount:    7,
		},
		S3Secret: "secret-key",
	})
	if err == nil {
		t.Fatalf("expected error when enabling S3 without backup password")
	}

	// 2. 系统钥匙串不可用时拒绝开启
	creds.failAll = true
	_, err = svc.SaveConfig(ctx, SaveConfigRequest{
		S3: S3Config{
			Enabled:      true,
			Bucket:       "my-bucket",
			AccessKey:    "AKIA",
			ScheduleTime: "03:00",
			KeepCount:    7,
		},
		S3Secret:       "secret-key",
		BackupPassword: "pwd",
	})
	if err == nil {
		t.Fatalf("expected error when keyring unavailable")
	}
	creds.failAll = false

	// 3. 完整配置并开启 S3
	view, err := svc.SaveConfig(ctx, SaveConfigRequest{
		DeviceName: "Mac-Test",
		S3: S3Config{
			Enabled:      true,
			Bucket:       "my-bucket",
			Prefix:       "backups",
			Region:       "auto",
			AccessKey:    "AKIA",
			ScheduleTime: "03:00",
			KeepCount:    7,
		},
		S3Secret:       "secret-key",
		BackupPassword: "my-backup-password",
	})
	if err != nil || !view.S3.Enabled || !view.HasBackupPassword || !view.HasS3Secret {
		t.Fatalf("SaveConfig = %+v, err=%v", view, err)
	}

	// 放入另一台设备的备份文件 + 当前设备目录下的用户手动文件，确保清理时绝不触碰
	otherKey := buildRemoteObjectKey("backups", "other-device-uuid", "windows", "amd64", time.Now().Add(-48*time.Hour))
	mock.objects[otherKey] = mockS3Object{data: []byte("other"), modTime: time.Now()}
	manualKey := deviceObjectPrefix("backups", view.DeviceID) + "manual-keep.fhbak"
	mock.objects[manualKey] = mockS3Object{data: []byte("manual"), modTime: time.Now().Add(-72 * time.Hour)}
	unownedKey := deviceObjectPrefix("backups", view.DeviceID) + "20200101T000000Z_darwin_arm64.fhbak"
	mock.objects[unownedKey] = mockS3Object{data: []byte("unowned"), metadata: map[string]string{}, modTime: time.Now().Add(-96 * time.Hour)}

	// 4. 模拟上传失败：留住临时包且不删旧件；重试复用同一临时包
	mock.failPut = true
	stFail, err := svc.RunS3BackupNow(ctx)
	if err == nil || stFail.UploadStatus != "failed" || stFail.PendingFile == "" || stFail.CleanupStatus != "skipped" {
		t.Fatalf("failed upload status = %+v, err=%v", stFail, err)
	}
	pendingPath := stFail.PendingFile
	if _, statErr := os.Stat(pendingPath); statErr != nil {
		t.Fatalf("pending staging file should be preserved: %v", statErr)
	}

	// 修复网络后重试，应复用同一临时包并清理暂存文件
	mock.failPut = false
	stOK, err := svc.RunS3BackupNow(ctx)
	if err != nil || stOK.UploadStatus != "succeeded" || stOK.PendingFile != "" {
		t.Fatalf("retry upload status = %+v, err=%v", stOK, err)
	}
	if _, statErr := os.Stat(pendingPath); !errors.Is(statErr, os.ErrNotExist) {
		t.Fatalf("pending file should be removed after successful upload")
	}

	// 5. 连续上传至第 8 份（keepCount=7），确认第 8 份上传成功才清理本设备最旧 1 份，且不碰其他设备
	baseTime := time.Date(2026, 12, 1, 3, 0, 0, 0, time.UTC)
	for i := 1; i <= 7; i++ {
		ts := baseTime.Add(time.Duration(i) * 24 * time.Hour)
		svc.nowFunc = func() time.Time { return ts }
		if _, err := svc.RunS3BackupNow(ctx); err != nil {
			t.Fatalf("upload #%d: %v", i, err)
		}
	}
	// 当前设备自动托管备份应恰好保留 7 份，且 other-device、manual-keep 与无归属元数据文件均完好保留
	devItems, _ := mock.List(ctx, deviceObjectPrefix("backups", view.DeviceID))
	if len(devItems) != 9 { // 7 份托管 + 1 份 manual-keep + 1 份 unowned
		t.Fatalf("device backup count = %d, want 9 (7 managed + 2 unmanaged)", len(devItems))
	}
	if _, exists := mock.objects[otherKey]; !exists {
		t.Fatalf("other device backup was unexpectedly deleted")
	}
	if _, exists := mock.objects[manualKey]; !exists {
		t.Fatalf("user manual .fhbak file was unexpectedly deleted")
	}
	if _, exists := mock.objects[unownedKey]; !exists {
		t.Fatalf("unowned .fhbak without device metadata was unexpectedly deleted")
	}

	// 6. 无删除权限时：第 9 份上传成功，但清理失败，状态应分离展示
	mock.failDelete = true
	svc.nowFunc = func() time.Time { return baseTime.Add(10 * 24 * time.Hour) }
	stNoDel, err := svc.RunS3BackupNow(ctx)
	if err != nil {
		t.Fatalf("upload should succeed even when delete fails: %v", err)
	}
	if stNoDel.UploadStatus != "succeeded" || stNoDel.CleanupStatus != "failed" {
		t.Fatalf("expected separated status (succeeded/failed), got %+v", stNoDel)
	}

	// 7. 跨多天错过计划点只补跑一次的判定
	now := time.Date(2026, 12, 21, 10, 0, 0, 0, time.Local)
	fiveDaysAgo := now.AddDate(0, 0, -5).UTC().Format(time.RFC3339)
	if !shouldTriggerScheduledBackup("03:00", fiveDaysAgo, now) {
		t.Fatalf("expected catch-up trigger after missing 5 days")
	}
	justNow := now.UTC().Format(time.RFC3339)
	if shouldTriggerScheduledBackup("03:00", justNow, now) {
		t.Fatalf("should not trigger again on same day after catch-up")
	}
}

func TestS3RetryExhaustionPendingInvalidationAndKeyringAtomicity(t *testing.T) {
	ctx := context.Background()
	svc, _, creds, _ := newTestEnv(t)
	mock := newMockS3()
	svc.s3Factory = func(cfg S3Config, secret string) (s3Backend, error) { return mock, nil }

	_, err := svc.SaveConfig(ctx, SaveConfigRequest{
		DeviceName: "Mac-Retry",
		S3: S3Config{
			Enabled:      true,
			Bucket:       "bucket-a",
			Prefix:       "p1",
			Region:       "auto",
			AccessKey:    "AKIA",
			ScheduleTime: "03:00",
			KeepCount:    7,
		},
		S3Secret:       "secret-a",
		BackupPassword: "pwd-a",
	})
	if err != nil {
		t.Fatalf("SaveConfig: %v", err)
	}

	// 1. 模拟保存失败（开启 S3 但漏填 Bucket），确认不会提前污染钥匙串里的密码
	_, err = svc.SaveConfig(ctx, SaveConfigRequest{
		S3: S3Config{
			Enabled:      true,
			Bucket:       "",
			AccessKey:    "AKIA",
			ScheduleTime: "03:00",
			KeepCount:    7,
		},
		BackupPassword: "pwd-should-not-persist",
	})
	if err == nil {
		t.Fatalf("expected validation error for empty bucket")
	}
	if gotPwd, _ := creds.Get(s3PasswordRef); gotPwd != "pwd-a" {
		t.Fatalf("keyring password polluted on failed save: got %q, want pwd-a", gotPwd)
	}

	// 2. 模拟连续上传失败耗尽自动重试（首跑 + 2 次退避 = 3 次），确认同周期内调度器不再每分钟重跑
	slotDay := time.Date(2026, 12, 21, 10, 0, 0, 0, time.Local)
	svc.nowFunc = func() time.Time { return slotDay }
	mock.failPut = true
	for i := 0; i < 3; i++ {
		if _, err := svc.RunS3BackupNow(ctx); err == nil {
			t.Fatalf("expected failure #%d", i)
		}
	}
	putsBefore := mock.putCount
	svc.checkScheduledAndRetry(ctx)
	if mock.putCount != putsBefore {
		t.Fatalf("scheduler kept retrying after exhaustion: putCount %d -> %d", putsBefore, mock.putCount)
	}

	// 3. 修改密码与前缀后，旧待重试临时包应被作废并删除
	pendingBefore := svc.GetConfig(ctx).Status.PendingFile
	if pendingBefore == "" {
		t.Fatalf("expected pending file before config change")
	}
	_, err = svc.SaveConfig(ctx, SaveConfigRequest{
		S3: S3Config{
			Enabled:      true,
			Bucket:       "bucket-a",
			Prefix:       "p2",
			Region:       "auto",
			AccessKey:    "AKIA",
			ScheduleTime: "03:00",
			KeepCount:    7,
		},
		BackupPassword: "pwd-b",
	})
	if err != nil {
		t.Fatalf("SaveConfig change password: %v", err)
	}
	if svc.GetConfig(ctx).Status.PendingFile != "" {
		t.Fatalf("pending file should be cleared after password/prefix change")
	}
	if _, statErr := os.Stat(pendingBefore); !errors.Is(statErr, os.ErrNotExist) {
		t.Fatalf("stale pending file should be deleted on disk")
	}
}

func TestPreRestoreBackupTriggeredWhenOnlyThemesExist(t *testing.T) {
	ctx := context.Background()
	svc, _, _, root := newTestEnv(t)

	// 先导出一个空库备份包
	pkg := filepath.Join(root, "empty.fhbak")
	if _, err := svc.ExportLocal(ctx, LocalExportRequest{DestinationPath: pkg, Encrypt: false}); err != nil {
		t.Fatalf("ExportLocal: %v", err)
	}
	// 数据库仍为空，但用户新建了一个自定义主题
	if err := os.MkdirAll(filepath.Join(svc.themesDir, "solo-theme"), 0o700); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(svc.themesDir, "solo-theme", "light.css"), []byte("body{}"), 0o600); err != nil {
		t.Fatal(err)
	}
	res, err := svc.RestoreLocalBackup(ctx, RestoreRequest{FilePath: pkg})
	if err != nil || !res.Success {
		t.Fatalf("RestoreLocalBackup = %+v, err=%v", res, err)
	}
	if res.PreRestoreBackupPath == "" {
		t.Fatalf("expected pre-restore backup when custom themes exist even with empty DB")
	}
}
