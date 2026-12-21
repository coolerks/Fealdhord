package backup

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"sync"
	"time"

	"github.com/coolerks/Fealdhord/internal/database"
	"github.com/zalando/go-keyring"
)

var retryBackoffs = []time.Duration{15 * time.Minute, 60 * time.Minute}

type Options struct {
	DataDir       string
	CacheDir      string
	DBPath        string
	ThemesDir     string
	AIPlatformDir string
	MediaCacheDir string
	AppVersion    string
	Store         *database.Store
	Credentials   CredentialStore
	BeforeSwap    func()
	RestartFunc   func() error
	NotifyFailure func(title, body string)
	PickSaveFile  func(ctx context.Context, defaultFilename string) (string, error)
	PickOpenFile  func(ctx context.Context) (string, error)
}

// ConfigView 是向前端暴露的安全配置视图（绝不回传 S3 Secret 与备份密码明文）。
type ConfigView struct {
	DeviceID              string       `json:"device_id"`
	DeviceName            string       `json:"device_name"`
	LocalRestoreKeepCount int          `json:"local_restore_keep_count"`
	S3                    S3Config     `json:"s3"`
	HasS3Secret           bool         `json:"has_s3_secret"`
	HasBackupPassword     bool         `json:"has_backup_password"`
	KeyringAvailable      bool         `json:"keyring_available"`
	Status                BackupStatus `json:"status"`
}

type SaveConfigRequest struct {
	DeviceName            string   `json:"device_name"`
	LocalRestoreKeepCount int      `json:"local_restore_keep_count"`
	S3                    S3Config `json:"s3"`
	S3Secret              string   `json:"s3_secret"`       // 留空表示不修改已存密钥
	ClearS3Secret         bool     `json:"clear_s3_secret"` // 显式清除
	BackupPassword        string   `json:"backup_password"` // 留空表示不修改已存密码
	ClearBackupPassword   bool     `json:"clear_backup_password"`
}

type LocalExportRequest struct {
	DestinationPath string `json:"destination_path"`
	Encrypt         bool   `json:"encrypt"`
	Password        string `json:"password"`
	IncludeMedia    bool   `json:"include_media"`
}

type ExportResult struct {
	FilePath  string   `json:"file_path"`
	Encrypted bool     `json:"encrypted"`
	SizeBytes int64    `json:"size_bytes"`
	Manifest  Manifest `json:"manifest"`
}

type PreviewResult struct {
	FilePath          string    `json:"file_path"`
	Encrypted         bool      `json:"encrypted"`
	NeedsPassword     bool      `json:"needs_password"`
	Manifest          *Manifest `json:"manifest,omitempty"`
	DBSchemaVersion   int64     `json:"db_schema_version,omitempty"`
	CurrentDBEmpty    bool      `json:"current_db_empty"`
	CompatibilityNote string    `json:"compatibility_note,omitempty"`
}

type RestoreRequest struct {
	FilePath string `json:"file_path"`
	Password string `json:"password"`
}

type RemoteRestoreRequest struct {
	Key      string `json:"key"`
	Password string `json:"password"`
}

type RestoreResult struct {
	Success               bool   `json:"success"`
	RolledBack            bool   `json:"rolled_back,omitempty"`
	PreRestoreBackupPath  string `json:"pre_restore_backup_path,omitempty"`
	ReadOnlyConversations int64  `json:"read_only_conversations"`
	PausedScheduledTasks  int64  `json:"paused_scheduled_tasks"`
	RequiresRestart       bool   `json:"requires_restart"`
	Message               string `json:"message"`
}

type Service struct {
	mu             sync.Mutex
	restoreBlocked bool       // 回退未完成，禁止继续覆盖或备份不完整的数据
	opMu           sync.Mutex // 串行化导出、上传、恢复操作
	dataDir        string
	cacheDir       string
	dbPath         string
	themesDir      string
	aiPlatformDir  string
	mediaCacheDir  string
	appVersion     string
	store          *database.Store
	creds          CredentialStore
	beforeSwap     func()
	restartFunc    func() error
	notifyFailure  func(title, body string)
	pickSaveFile   func(ctx context.Context, defaultFilename string) (string, error)
	pickOpenFile   func(ctx context.Context) (string, error)
	s3Factory      func(cfg S3Config, secret string) (s3Backend, error)
	nowFunc        func() time.Time
	verifyHook     func() error            // 仅用于单测模拟换入后失败
	swapFailHook   func(step string) error // 仅用于单测模拟替换中间失败

	cfg     StoredConfig
	stopCh  chan struct{}
	stopped sync.Once
}

func NewService(opts Options) *Service {
	cfg, err := loadConfigFile(opts.DataDir)
	if err != nil {
		slog.Warn("读取备份配置失败，将使用默认配置", "component", "backup", "error", err)
		normalizeConfig(&cfg)
	}
	return &Service{
		dataDir:       opts.DataDir,
		cacheDir:      opts.CacheDir,
		dbPath:        opts.DBPath,
		themesDir:     opts.ThemesDir,
		aiPlatformDir: opts.AIPlatformDir,
		mediaCacheDir: opts.MediaCacheDir,
		appVersion:    opts.AppVersion,
		store:         opts.Store,
		creds:         opts.Credentials,
		beforeSwap:    opts.BeforeSwap,
		restartFunc:   opts.RestartFunc,
		notifyFailure: opts.NotifyFailure,
		pickSaveFile:  opts.PickSaveFile,
		pickOpenFile:  opts.PickOpenFile,
		s3Factory:     newAWSS3Backend,
		nowFunc:       time.Now,
		cfg:           cfg,
		stopCh:        make(chan struct{}),
	}
}

func (s *Service) now() time.Time {
	if s.nowFunc != nil {
		return s.nowFunc()
	}
	return time.Now()
}

func (s *Service) stagingDir() string {
	base := s.cacheDir
	if base == "" {
		base = s.dataDir
	}
	return filepath.Join(base, "backup-staging")
}

// StartScheduler 启动每日定时 S3 备份与启动补跑检查。
func (s *Service) StartScheduler(ctx context.Context) {
	go func() {
		// 启动后延迟 30 秒检查是否错过计划备份点，避免阻塞应用冷启动
		select {
		case <-time.After(30 * time.Second):
			s.checkScheduledAndRetry(ctx)
		case <-s.stopCh:
			return
		case <-ctx.Done():
			return
		}
		ticker := time.NewTicker(1 * time.Minute)
		defer ticker.Stop()
		for {
			select {
			case <-ticker.C:
				s.checkScheduledAndRetry(ctx)
			case <-s.stopCh:
				return
			case <-ctx.Done():
				return
			}
		}
	}()
}

func (s *Service) Close() {
	s.stopped.Do(func() {
		close(s.stopCh)
	})
}

func (s *Service) checkScheduledAndRetry(ctx context.Context) {
	s.opMu.Lock()
	defer s.opMu.Unlock()
	s.mu.Lock()
	cfg := s.cfg
	s.mu.Unlock()
	if !cfg.S3.Enabled {
		return
	}
	now := s.now()
	slot, ok := latestScheduleSlot(cfg.S3.ScheduleTime, now)
	if !ok || s.restoreBlocked {
		return
	}
	st := cfg.Status
	lastSnapshot := cfg.LastSnapshotAt
	if lastSnapshot == "" {
		lastSnapshot = st.LastSuccessAt
	} // 兼容旧配置
	if st.RetryExhaustedSlot == slot.UTC().Format(time.RFC3339) {
		return
	}
	lastAttempt, _ := time.Parse(time.RFC3339, st.LastAttemptAt)
	if st.NextRetryAt != "" && !lastAttempt.Before(slot) {
		next, err := time.Parse(time.RFC3339, st.NextRetryAt)
		if err == nil && now.Before(next) {
			return
		}
	} else if !shouldTriggerScheduledBackup(cfg.S3.ScheduleTime, lastSnapshot, now) && st.PendingFile == "" && st.NextRetryAt == "" {
		return
	}
	if _, err := s.runS3BackupLocked(ctx); err != nil {
		slog.WarnContext(ctx, "定时备份或重试失败", "component", "backup", "error", err)
	}
}

func latestScheduleSlot(scheduleTime string, now time.Time) (time.Time, bool) {
	parsed, err := time.Parse("15:04", scheduleTime)
	if err != nil {
		return time.Time{}, false
	}
	localNow := now.Local()
	todaySlot := time.Date(localNow.Year(), localNow.Month(), localNow.Day(), parsed.Hour(), parsed.Minute(), 0, 0, localNow.Location())
	if localNow.Before(todaySlot) {
		return todaySlot.AddDate(0, 0, -1), true
	}
	return todaySlot, true
}

func shouldTriggerScheduledBackup(scheduleTime, lastSuccessRFC3339 string, now time.Time) bool {
	parsed, err := time.Parse("15:04", scheduleTime)
	if err != nil {
		return false
	}
	localNow := now.Local()
	todaySlot := time.Date(localNow.Year(), localNow.Month(), localNow.Day(), parsed.Hour(), parsed.Minute(), 0, 0, localNow.Location())
	// 确定最近一个已经到达的计划点（今天已过点则为今天，否则为昨天）
	latestSlot := todaySlot
	if localNow.Before(todaySlot) {
		latestSlot = todaySlot.AddDate(0, 0, -1)
	}
	if strings.TrimSpace(lastSuccessRFC3339) == "" {
		// 从未成功备份过，且当前已经过了今天的计划点（或刚开启等待下个计划点后补跑）
		return !localNow.Before(todaySlot)
	}
	lastSuccess, err := time.Parse(time.RFC3339, lastSuccessRFC3339)
	if err != nil {
		return true
	}
	return lastSuccess.Before(latestSlot)
}

func (s *Service) GetConfig(ctx context.Context) ConfigView {
	s.mu.Lock()
	cfg := s.cfg
	s.mu.Unlock()

	_, hasSecret, secretErr := getOptionalSecret(s.creds, s3SecretRef)
	_, hasPwd, pwdErr := getOptionalSecret(s.creds, s3PasswordRef)
	keyringOK := secretErr == nil && pwdErr == nil

	return ConfigView{
		DeviceID:              cfg.DeviceID,
		DeviceName:            cfg.DeviceName,
		LocalRestoreKeepCount: cfg.LocalRestoreKeepCount,
		S3:                    cfg.S3,
		HasS3Secret:           hasSecret,
		HasBackupPassword:     hasPwd,
		KeyringAvailable:      keyringOK,
		Status:                cfg.Status,
	}
}

func (s *Service) SaveConfig(ctx context.Context, req SaveConfigRequest) (ConfigView, error) {
	s.opMu.Lock()
	defer s.opMu.Unlock()
	s.mu.Lock()
	defer s.mu.Unlock()

	next := s.cfg
	if strings.TrimSpace(req.DeviceName) != "" {
		next.DeviceName = strings.TrimSpace(req.DeviceName)
	}
	if req.LocalRestoreKeepCount > 0 {
		next.LocalRestoreKeepCount = req.LocalRestoreKeepCount
	}
	req.S3.Endpoint = strings.TrimSpace(req.S3.Endpoint)
	req.S3.Bucket = strings.TrimSpace(req.S3.Bucket)
	req.S3.Prefix = strings.TrimSpace(req.S3.Prefix)
	req.S3.Region = strings.TrimSpace(req.S3.Region)
	req.S3.AccessKey = strings.TrimSpace(req.S3.AccessKey)
	if req.S3.KeepCount <= 0 {
		req.S3.KeepCount = defaultKeepCount
	}
	if !isValidScheduleTime(req.S3.ScheduleTime) {
		return ConfigView{}, errors.New("计划备份时间格式无效，请使用 HH:MM（例如 03:00）")
	}
	if err := validateS3Endpoint(req.S3.Endpoint); err != nil {
		return ConfigView{}, err
	}

	// 1. 先完成所有只读校验与启用前置条件检查，确认无误后再写入系统钥匙串，避免失败时污染凭据。
	prevSecret, prevHasSecret, secretErr := getOptionalSecret(s.creds, s3SecretRef)
	prevPwd, prevHasPwd, pwdErr := getOptionalSecret(s.creds, s3PasswordRef)
	keyringAvailable := secretErr == nil && pwdErr == nil

	if (req.S3Secret != "" || req.ClearS3Secret || req.BackupPassword != "" || req.ClearBackupPassword) && !keyringAvailable {
		return ConfigView{}, errors.New("当前系统密码库不可用，无法安全更新凭据")
	}

	nextHasSecret := prevHasSecret
	if req.ClearS3Secret {
		nextHasSecret = false
	} else if req.S3Secret != "" {
		nextHasSecret = true
	}
	nextHasPwd := prevHasPwd
	if req.ClearBackupPassword {
		nextHasPwd = false
	} else if req.BackupPassword != "" {
		nextHasPwd = true
	}

	if req.S3.Enabled {
		if !keyringAvailable {
			return ConfigView{}, errors.New("当前系统密码库不可用，不能启用定时 S3 备份")
		}
		if !nextHasPwd {
			return ConfigView{}, errors.New("开启定时 S3 备份前必须设置备份密码")
		}
		if req.S3.Bucket == "" || req.S3.AccessKey == "" || !nextHasSecret {
			return ConfigView{}, errors.New("开启定时 S3 备份前请先完整填写存储桶、Access Key 和 Secret")
		}
	}

	// 2. 执行钥匙串写入/删除，并记录补偿回滚动作
	var credRollbacks []func() error
	rollbackCreds := func(cause error) error {
		failed := false
		for i := len(credRollbacks) - 1; i >= 0; i-- {
			if err := credRollbacks[i](); err != nil {
				failed = true
			}
		}
		if failed {
			slog.ErrorContext(ctx, "备份凭据回退失败，请重新确认凭据", "component", "backup")
			return fmt.Errorf("%w；凭据回退失败，请重新核对并保存 S3 密钥和备份密码", cause)
		}
		return cause
	}
	if req.ClearS3Secret {
		if err := s.creds.Delete(s3SecretRef); err != nil && !errors.Is(err, keyring.ErrNotFound) {
			return ConfigView{}, fmt.Errorf("清除 S3 密钥失败: %w", err)
		}
		if prevHasSecret {
			credRollbacks = append(credRollbacks, func() error { return s.creds.Set(s3SecretRef, prevSecret) })
		}
	} else if req.S3Secret != "" {
		if err := s.creds.Set(s3SecretRef, req.S3Secret); err != nil {
			return ConfigView{}, fmt.Errorf("保存 S3 密钥至系统密码库失败: %w", err)
		}
		if prevHasSecret {
			credRollbacks = append(credRollbacks, func() error { return s.creds.Set(s3SecretRef, prevSecret) })
		} else {
			credRollbacks = append(credRollbacks, func() error { return s.creds.Delete(s3SecretRef) })
		}
	}
	if req.ClearBackupPassword {
		if err := s.creds.Delete(s3PasswordRef); err != nil && !errors.Is(err, keyring.ErrNotFound) {
			return ConfigView{}, rollbackCreds(fmt.Errorf("清除备份密码失败: %w", err))
		}
		if prevHasPwd {
			credRollbacks = append(credRollbacks, func() error { return s.creds.Set(s3PasswordRef, prevPwd) })
		}
	} else if req.BackupPassword != "" {
		if err := s.creds.Set(s3PasswordRef, req.BackupPassword); err != nil {
			return ConfigView{}, rollbackCreds(fmt.Errorf("保存备份密码至系统密码库失败: %w", err))
		}
		if prevHasPwd {
			credRollbacks = append(credRollbacks, func() error { return s.creds.Set(s3PasswordRef, prevPwd) })
		} else {
			credRollbacks = append(credRollbacks, func() error { return s.creds.Delete(s3PasswordRef) })
		}
	}

	// 3. 若目的地、密码或备份范围发生变更，作废旧待重试包，防止以旧密码/旧前缀误上传
	invalidatesPending := req.BackupPassword != "" || req.ClearBackupPassword ||
		next.S3.Endpoint != req.S3.Endpoint || next.S3.AccessKey != req.S3.AccessKey || next.S3.PathStyle != req.S3.PathStyle ||
		next.S3.Bucket != req.S3.Bucket ||
		next.S3.Prefix != req.S3.Prefix ||
		next.S3.Region != req.S3.Region ||
		next.S3.IncludeMedia != req.S3.IncludeMedia
	var stalePendingFile string
	if invalidatesPending {
		stalePendingFile = next.Status.PendingFile
		next.Status.PendingFile = ""
		next.Status.PendingObject = ""
		next.Status.PendingDevice = ""
		next.Status.PendingMetaJSON = ""
		next.Status.RetryCount = 0
		next.Status.NextRetryAt = ""
		next.Status.RetryExhaustedSlot = ""
	}

	next.S3 = req.S3
	if err := saveConfigFile(s.dataDir, next); err != nil {
		return ConfigView{}, rollbackCreds(fmt.Errorf("保存备份配置失败: %w", err))
	}
	if stalePendingFile != "" {
		_ = os.Remove(stalePendingFile)
	}
	s.cfg = next
	slog.InfoContext(ctx, "已更新备份与恢复配置", "component", "backup", "s3_enabled", next.S3.Enabled, "keep_count", next.S3.KeepCount)

	return ConfigView{
		DeviceID:              next.DeviceID,
		DeviceName:            next.DeviceName,
		LocalRestoreKeepCount: next.LocalRestoreKeepCount,
		S3:                    next.S3,
		HasS3Secret:           nextHasSecret,
		HasBackupPassword:     nextHasPwd,
		KeyringAvailable:      keyringAvailable,
		Status:                next.Status,
	}, nil
}

// ExportLocal 导出完整备份包至用户指定的本地路径（默认加密，可显式关闭加密）。
func (s *Service) ExportLocal(ctx context.Context, req LocalExportRequest) (ExportResult, error) {
	s.opMu.Lock()
	defer s.opMu.Unlock()
	if s.restoreBlocked {
		return ExportResult{}, errors.New("恢复异常，请核对数据后手动重启")
	}

	start := time.Now()
	if s.store == nil {
		return ExportResult{}, errors.New("数据库未就绪，无法导出备份")
	}
	dest := strings.TrimSpace(req.DestinationPath)
	if dest == "" {
		return ExportResult{}, errors.New("请选择导出文件路径")
	}
	if req.Encrypt && req.Password == "" {
		return ExportResult{}, errors.New("已启用加密导出，请设置备份密码")
	}

	s.mu.Lock()
	deviceID, deviceName := s.cfg.DeviceID, s.cfg.DeviceName
	s.mu.Unlock()

	manifest, err := s.generateArchiveFile(ctx, dest, req.Encrypt, req.Password, req.IncludeMedia, deviceID, deviceName)
	if err != nil {
		slog.ErrorContext(ctx, "本地导出备份失败", "component", "backup", "error", err)
		return ExportResult{}, err
	}
	info, err := os.Stat(dest)
	if err != nil {
		return ExportResult{}, err
	}
	slog.InfoContext(ctx, "本地导出备份完成",
		"component", "backup",
		"encrypted", req.Encrypt,
		"include_media", req.IncludeMedia,
		"size_bytes", info.Size(),
		"duration_ms", time.Since(start).Milliseconds(),
	)
	return ExportResult{
		FilePath:  dest,
		Encrypted: req.Encrypt,
		SizeBytes: info.Size(),
		Manifest:  manifest,
	}, nil
}

// generateArchiveFile 先在临时目录生成 SQLite 一致性快照与 ZIP 包，校验完整性后再按需加密并原子发布至 dstPath。
func (s *Service) generateArchiveFile(ctx context.Context, dstPath string, encrypt bool, password string, includeMedia bool, deviceID, deviceName string) (Manifest, error) {
	workDir, err := os.MkdirTemp("", "fealdhord-backup-build-*")
	if err != nil {
		return Manifest{}, err
	}
	defer func() { _ = os.RemoveAll(workDir) }()

	snapDB := filepath.Join(workDir, "fealdhord.db")
	if err := s.store.Backup(ctx, snapDB); err != nil {
		return Manifest{}, fmt.Errorf("生成数据库一致性快照失败: %w", err)
	}
	schemaVer, err := s.store.CurrentSchemaVersion(ctx)
	if err != nil {
		return Manifest{}, fmt.Errorf("读取数据库版本失败: %w", err)
	}

	plainZip := filepath.Join(workDir, "plain.fhbak")
	manifest, err := BuildPlainArchive(ctx, plainZip, PackageInputs{
		SnapshotDBPath:  snapDB,
		DBSchemaVersion: schemaVer,
		AppVersion:      s.appVersion,
		DeviceID:        deviceID,
		DeviceName:      deviceName,
		ThemesDir:       s.themesDir,
		AIPlatformDir:   s.aiPlatformDir,
		MediaCacheDir:   s.mediaCacheDir,
		IncludeMedia:    includeMedia,
	})
	if err != nil {
		return Manifest{}, err
	}

	// 生成后立刻做一次解压校验，确保输出包完好可用
	verifyDir := filepath.Join(workDir, "verify")
	if _, err := VerifyAndExtractPlainArchive(ctx, plainZip, verifyDir); err != nil {
		return Manifest{}, fmt.Errorf("备份包自校验失败: %w", err)
	}

	if err := os.MkdirAll(filepath.Dir(dstPath), 0o700); err != nil {
		return Manifest{}, err
	}
	finalTemp := filepath.Join(filepath.Dir(dstPath), fmt.Sprintf(".fealdhord-export-%d.tmp", time.Now().UnixNano()))
	defer func() { _ = os.Remove(finalTemp) }()

	if encrypt {
		if err := EncryptFile(plainZip, finalTemp, password); err != nil {
			return Manifest{}, fmt.Errorf("加密备份包失败: %w", err)
		}
	} else {
		if err := copyFile(plainZip, finalTemp); err != nil {
			return Manifest{}, fmt.Errorf("写入备份包失败: %w", err)
		}
	}
	if err := os.Rename(finalTemp, dstPath); err != nil {
		if copyErr := copyFile(finalTemp, dstPath); copyErr != nil {
			return Manifest{}, fmt.Errorf("发布备份文件失败: %w", err)
		}
	}
	return manifest, nil
}

// PreviewLocalBackup 检查本地备份文件是否加密；若未加密或已提供正确密码，返回完整校验后的元数据预览。
func (s *Service) PreviewLocalBackup(ctx context.Context, filePath, password string) (PreviewResult, error) {
	s.opMu.Lock()
	defer s.opMu.Unlock()
	if s.restoreBlocked {
		return PreviewResult{}, errors.New("恢复异常，请核对数据后手动重启")
	}
	enc, err := IsEncryptedFile(filePath)
	if err != nil {
		return PreviewResult{}, fmt.Errorf("无法读取备份文件: %w", err)
	}
	hasData, err := s.hasExistingDataToBackup(ctx)
	if err != nil {
		return PreviewResult{}, err
	}
	if enc && password == "" {
		return PreviewResult{
			FilePath:       filePath,
			Encrypted:      true,
			NeedsPassword:  true,
			CurrentDBEmpty: !hasData,
		}, nil
	}

	workDir, err := os.MkdirTemp("", "fealdhord-preview-*")
	if err != nil {
		return PreviewResult{}, err
	}
	defer func() { _ = os.RemoveAll(workDir) }()

	plainPath := filePath
	if enc {
		plainPath = filepath.Join(workDir, "decrypted.zip")
		if err := DecryptFile(filePath, plainPath, password); err != nil {
			return PreviewResult{}, err
		}
	}
	extractDir := filepath.Join(workDir, "extracted")
	manifest, err := VerifyAndExtractPlainArchive(ctx, plainPath, extractDir)
	if err != nil {
		return PreviewResult{}, err
	}
	schemaVer, err := database.CheckSnapshotCompatibility(ctx, filepath.Join(extractDir, filepath.FromSlash(DBEntryName)))
	if err != nil {
		return PreviewResult{}, err
	}
	return PreviewResult{
		FilePath:        filePath,
		Encrypted:       enc,
		NeedsPassword:   false,
		Manifest:        &manifest,
		DBSchemaVersion: schemaVer,
		CurrentDBEmpty:  !hasData,
	}, nil
}

// RestoreLocalBackup 校验、留底并执行本地备份整库替换恢复；校验失败或换入失败均不破坏现有库。
func (s *Service) RestoreLocalBackup(ctx context.Context, req RestoreRequest) (RestoreResult, error) {
	s.opMu.Lock()
	defer s.opMu.Unlock()
	if s.restoreBlocked {
		return RestoreResult{}, errors.New("恢复异常，请核对数据后手动重启")
	}

	start := time.Now()
	enc, err := IsEncryptedFile(req.FilePath)
	if err != nil {
		return RestoreResult{}, fmt.Errorf("无法读取备份文件: %w", err)
	}
	if enc && req.Password == "" {
		return RestoreResult{}, ErrWrongPassword
	}

	workDir, err := os.MkdirTemp("", "fealdhord-restore-*")
	if err != nil {
		return RestoreResult{}, err
	}
	defer func() { _ = os.RemoveAll(workDir) }()

	plainPath := req.FilePath
	if enc {
		plainPath = filepath.Join(workDir, "decrypted.zip")
		if err := DecryptFile(req.FilePath, plainPath, req.Password); err != nil {
			return RestoreResult{}, err
		}
	}
	extractDir := filepath.Join(workDir, "extracted")
	manifest, err := VerifyAndExtractPlainArchive(ctx, plainPath, extractDir)
	if err != nil {
		return RestoreResult{}, err
	}
	if _, err := database.CheckSnapshotCompatibility(ctx, filepath.Join(extractDir, filepath.FromSlash(DBEntryName))); err != nil {
		return RestoreResult{}, err
	}

	// 若当前设备存在任何数据库记录或自定义主题/Skill/配置，先留底；留底失败立刻停止
	var preBackupPath string
	hasExisting, err := s.hasExistingDataToBackup(ctx)
	if err != nil {
		return RestoreResult{}, fmt.Errorf("检查当前数据状态失败: %w", err)
	}
	if hasExisting {
		preBackupPath, err = s.createPreRestoreBackup(ctx, manifest.Includes.MediaCache)
		if err != nil {
			slog.ErrorContext(ctx, "恢复前留底失败，已中止恢复", "component", "backup", "error", err)
			return RestoreResult{}, fmt.Errorf("恢复前留底失败，未改动现有数据: %w", err)
		}
	}

	outcome, err := s.applyExtractedBackup(ctx, extractDir, manifest)
	if err != nil {
		slog.ErrorContext(ctx, "执行恢复替换失败", "component", "backup", "rolled_back", outcome.rolledBackCleanly, "error", err)
		if outcome.rolledBackCleanly {
			return RestoreResult{
				Success:              false,
				RolledBack:           true,
				PreRestoreBackupPath: preBackupPath,
				RequiresRestart:      outcome.servicesStopped,
				Message:              fmt.Sprintf("恢复失败（%v），已完整还原原有数据；请重启折栈以恢复全部服务。", err),
			}, nil
		}
		if outcome.servicesStopped {
			s.restoreBlocked = true
			msg := fmt.Sprintf("恢复已中止，服务已停止，未确认完整回退。请停止使用并核对数据后手动重启。%v", err)
			if outcome.rollbackDirKept != "" {
				msg += " 回滚目录：" + outcome.rollbackDirKept
			}
			if preBackupPath != "" {
				msg += " 恢复前留底：" + preBackupPath
			}
			return RestoreResult{Message: msg, PreRestoreBackupPath: preBackupPath}, nil
		}
		if preBackupPath != "" {
			return RestoreResult{}, fmt.Errorf("%w（恢复前完整留底位于：%s）", err, preBackupPath)
		}
		return RestoreResult{}, err
	}
	summary := outcome.summary

	// 按配置保留最近 N 份留底
	s.mu.Lock()
	keep := s.cfg.LocalRestoreKeepCount
	s.mu.Unlock()
	s.pruneRestoreBackups(keep)

	slog.InfoContext(ctx, "备份恢复完成",
		"component", "backup",
		"source_device", manifest.DeviceName,
		"source_os", manifest.OS,
		"read_only_conversations", summary.ReadOnlyConversations,
		"paused_scheduled_tasks", summary.PausedScheduledTasks,
		"duration_ms", time.Since(start).Milliseconds(),
	)

	return RestoreResult{
		Success:               true,
		PreRestoreBackupPath:  preBackupPath,
		ReadOnlyConversations: summary.ReadOnlyConversations,
		PausedScheduledTasks:  summary.PausedScheduledTasks,
		RequiresRestart:       true,
		Message:               "恢复完成，即将重启折栈以重新加载全部数据。",
	}, nil
}

// PickExportPath 弹出系统保存对话框选择本地备份包保存路径。
func (s *Service) PickExportPath(ctx context.Context) (string, error) {
	if s.pickSaveFile == nil {
		return "", errors.New("当前环境不支持文件保存对话框")
	}
	defaultName := fmt.Sprintf("fealdhord-backup-%s.fhbak", s.now().Format("20060102-1504"))
	return s.pickSaveFile(ctx, defaultName)
}

// PickRestorePath 弹出系统打开对话框选择本地 .fhbak 备份包。
func (s *Service) PickRestorePath(ctx context.Context) (string, error) {
	if s.pickOpenFile == nil {
		return "", errors.New("当前环境不支持文件选择对话框")
	}
	return s.pickOpenFile(ctx)
}

// RestartApp 供前端在恢复确认完成后触发应用重启。
func (s *Service) RestartApp() error {
	if s.restartFunc == nil {
		return errors.New("无法安排重启，请手动重启折栈")
	}
	return s.restartFunc()
}

func (s *Service) TestS3Connection(ctx context.Context, req SaveConfigRequest) (S3TestResult, error) {
	secret := req.S3Secret
	if secret == "" {
		saved, ok, err := getOptionalSecret(s.creds, s3SecretRef)
		if err != nil {
			return S3TestResult{}, fmt.Errorf("读取系统密码库失败: %w", err)
		}
		if !ok {
			return S3TestResult{}, errors.New("请先填写 S3 Secret")
		}
		secret = saved
	}
	backend, err := s.s3Factory(req.S3, secret)
	if err != nil {
		return S3TestResult{}, err
	}
	s.mu.Lock()
	devID := s.cfg.DeviceID
	s.mu.Unlock()

	probeKey := fmt.Sprintf("%s.connection-test-%d", deviceObjectPrefix(req.S3.Prefix, devID), time.Now().UnixNano())
	if err := backend.PutSmall(ctx, probeKey, []byte("fealdhord-s3-probe")); err != nil {
		return S3TestResult{
			Connected: false,
			CanWrite:  false,
			CanDelete: false,
			Message:   fmt.Sprintf("连接或写入测试失败：%v", err),
		}, nil
	}
	if _, err := backend.List(ctx, deviceObjectPrefix(req.S3.Prefix, devID)); err != nil {
		return S3TestResult{
			Connected: true,
			CanWrite:  true,
			CanDelete: false,
			Message:   fmt.Sprintf("写入成功，但列举对象失败：%v", err),
		}, nil
	}
	if err := backend.Delete(ctx, probeKey); err != nil {
		return S3TestResult{
			Connected:      true,
			CanWrite:       true,
			CanDelete:      false,
			Message:        "连接与上传测试成功",
			CleanupWarning: fmt.Sprintf("检测到无删除权限（%v）：可以正常上传新备份，但无法自动清理超额旧备份。", err),
		}, nil
	}
	return S3TestResult{
		Connected: true,
		CanWrite:  true,
		CanDelete: true,
		Message:   "连接正常，上传、读取与旧备份清理权限均已就绪。",
	}, nil
}

// RunS3BackupNow 立即执行一次 S3 加密备份（若存在上次失败留存的临时包则直接复用重试）。
func (s *Service) RunS3BackupNow(ctx context.Context) (BackupStatus, error) {
	s.opMu.Lock()
	defer s.opMu.Unlock()

	return s.runS3BackupLocked(ctx)
}

func (s *Service) runS3BackupLocked(ctx context.Context) (BackupStatus, error) {
	if s.restoreBlocked {
		return BackupStatus{}, errors.New("恢复异常，请核对数据后手动重启")
	}
	start := time.Now()
	s.mu.Lock()
	cfg := s.cfg
	s.mu.Unlock()

	now := s.now().UTC()
	status := cfg.Status
	slot, _ := latestScheduleSlot(cfg.S3.ScheduleTime, now)
	lastAttempt, _ := time.Parse(time.RFC3339, status.LastAttemptAt)
	if lastAttempt.Before(slot) {
		status.RetryCount = 0
		status.NextRetryAt = ""
		status.RetryExhaustedSlot = ""
	}
	status.LastAttemptAt = now.Format(time.RFC3339)
	status.UploadStatus = "running"
	status.UploadMessage = "正在准备加密备份包…"
	if err := s.saveStatus(status, ""); err != nil {
		return s.recordUploadFailure(ctx, status, "", "", nil, err)
	}
	fail := func(err error) (BackupStatus, error) { return s.recordUploadFailure(ctx, status, "", "", nil, err) }
	if s.store == nil {
		return fail(errors.New("数据库未就绪"))
	}
	secret, hasSecret, secretErr := getOptionalSecret(s.creds, s3SecretRef)
	password, hasPwd, pwdErr := getOptionalSecret(s.creds, s3PasswordRef)
	if secretErr != nil || pwdErr != nil {
		return fail(errors.New("系统密码库不可用，拒绝执行 S3 备份"))
	}
	if !hasPwd {
		return fail(errors.New("未设置备份密码，无法执行 S3 加密备份"))
	}
	if !hasSecret || cfg.S3.Bucket == "" || cfg.S3.AccessKey == "" {
		return fail(errors.New("S3 配置不完整，请先填写存储桶与凭据"))
	}
	backend, err := s.s3Factory(cfg.S3, secret)
	if err != nil {
		return fail(err)
	}

	// 复用待重试临时包，或新生成一份本地加密包
	pendingFile := status.PendingFile
	objectKey := status.PendingObject
	meta := map[string]string{}
	if pendingFile != "" {
		_, _, createdAt, _ := parseRemoteKeyMeta(rootObjectPrefix(cfg.S3.Prefix), objectKey)
		snapshotTime, parseErr := time.Parse(time.RFC3339, createdAt)
		// 跨周期必须生成新快照，成功生成前保留旧包。
		if _, statErr := os.Stat(pendingFile); statErr != nil || parseErr != nil || snapshotTime.Before(slot) {
			pendingFile = ""
		} else if status.PendingMetaJSON != "" {
			_ = json.Unmarshal([]byte(status.PendingMetaJSON), &meta)
		}
	}
	if pendingFile == "" {
		if err := os.MkdirAll(s.stagingDir(), 0o700); err != nil {
			return s.recordUploadFailure(ctx, status, "", "", nil, fmt.Errorf("创建临时目录失败: %w", err))
		}
		objectKey = buildRemoteObjectKey(cfg.S3.Prefix, cfg.DeviceID, runtime.GOOS, runtime.GOARCH, now)
		pendingFile = filepath.Join(s.stagingDir(), filepath.Base(objectKey))
		manifest, err := s.generateArchiveFile(ctx, pendingFile, true, password, cfg.S3.IncludeMedia, cfg.DeviceID, cfg.DeviceName)
		if err != nil {
			return s.recordUploadFailure(ctx, status, "", "", nil, err)
		}
		meta = map[string]string{
			metaDeviceID:   cfg.DeviceID,
			metaDeviceName: cfg.DeviceName,
			metaCreatedAt:  manifest.CreatedAt,
			metaOS:         manifest.OS,
			metaAppVersion: manifest.AppVersion,
			metaIncludes:   fmt.Sprintf("media=%t", manifest.Includes.MediaCache),
		}
	}

	if status.PendingFile != "" && status.PendingFile != pendingFile {
		_ = os.Remove(status.PendingFile)
	}
	if err := backend.PutFile(ctx, objectKey, pendingFile, meta); err != nil {
		return s.recordUploadFailure(ctx, status, pendingFile, objectKey, meta, fmt.Errorf("上传至 S3 失败: %w", err))
	}

	// 上传确认成功：立即删除本地暂存包，再独立执行旧备份清理
	_ = os.Remove(pendingFile)
	status.LastSuccessAt = s.now().UTC().Format(time.RFC3339)
	_, _, snapshotAt, _ := parseRemoteKeyMeta(rootObjectPrefix(cfg.S3.Prefix), objectKey)
	status.UploadStatus = "succeeded"
	status.UploadMessage = "新备份已加密并上传至 S3"
	status.PendingFile = ""
	status.PendingObject = ""
	status.PendingDevice = ""
	status.PendingMetaJSON = ""
	status.RetryCount = 0
	status.NextRetryAt = ""
	status.RetryExhaustedSlot = ""

	deleted, cleanupErr := pruneDeviceRemoteBackups(ctx, backend, cfg.S3.Prefix, cfg.DeviceID, cfg.S3.KeepCount)
	if cleanupErr != nil {
		status.CleanupStatus = "failed"
		status.CleanupMessage = fmt.Sprintf("新备份已上传，旧备份未清理：%v", cleanupErr)
		slog.WarnContext(ctx, "S3 备份上传成功，但清理旧备份失败", "component", "backup", "error", cleanupErr)
	} else {
		status.CleanupStatus = "succeeded"
		if deleted > 0 {
			status.CleanupMessage = fmt.Sprintf("已自动清理 %d 份超额旧备份", deleted)
		} else {
			status.CleanupMessage = "当前备份数量未超过保留上限"
		}
	}
	if err := s.saveStatus(status, snapshotAt); err != nil {
		return status, err
	}
	slog.InfoContext(ctx, "S3 加密备份完成",
		"component", "backup",
		"object_key", objectKey,
		"cleanup_status", status.CleanupStatus,
		"deleted_old", deleted,
		"duration_ms", time.Since(start).Milliseconds(),
	)
	return status, nil
}

func (s *Service) recordUploadFailure(ctx context.Context, status BackupStatus, pendingFile, objectKey string, meta map[string]string, err error) (BackupStatus, error) {
	status.UploadStatus = "failed"
	status.UploadMessage = err.Error()
	status.CleanupStatus = "skipped"
	status.CleanupMessage = "上传未成功，未删除任何云端旧备份"
	if pendingFile != "" {
		status.PendingFile = pendingFile
		status.PendingObject = objectKey
		if meta != nil {
			if raw, mErr := json.Marshal(meta); mErr == nil {
				status.PendingMetaJSON = string(raw)
			}
		}
	}
	if status.RetryCount < len(retryBackoffs) {
		delay := retryBackoffs[status.RetryCount]
		status.RetryCount++
		status.NextRetryAt = s.now().UTC().Add(delay).Format(time.RFC3339)
	} else {
		status.NextRetryAt = ""
		s.mu.Lock()
		scheduleTime := s.cfg.S3.ScheduleTime
		shouldNotify := s.cfg.S3.NotifyOnFailure
		s.mu.Unlock()

		attempt, _ := time.Parse(time.RFC3339, status.LastAttemptAt)
		if slot, ok := latestScheduleSlot(scheduleTime, attempt); ok {
			status.RetryExhaustedSlot = slot.UTC().Format(time.RFC3339)
		}
		if shouldNotify && s.notifyFailure != nil {
			s.notifyFailure("折栈 S3 自动备份失败", err.Error())
		}
	}
	if saveErr := s.saveStatus(status, ""); saveErr != nil {
		err = errors.Join(err, saveErr)
	}
	slog.WarnContext(ctx, "S3 备份失败", "component", "backup", "retry_count", status.RetryCount, "error", err)
	return status, err
}

func (s *Service) saveStatus(status BackupStatus, snapshotAt string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	if snapshotAt != "" {
		s.cfg.LastSnapshotAt = snapshotAt
	}
	s.cfg.Status = status
	if s.dataDir != "" {
		if err := saveConfigFile(s.dataDir, s.cfg); err != nil {
			slog.Error("保存备份状态失败", "component", "backup", "error", err)
			return fmt.Errorf("保存备份状态失败: %w", err)
		}
	}
	return nil
}

func (s *Service) ListRemoteBackups(ctx context.Context) ([]RemoteBackupItem, error) {
	s.mu.Lock()
	cfg := s.cfg
	s.mu.Unlock()

	secret, hasSecret, err := getOptionalSecret(s.creds, s3SecretRef)
	if err != nil {
		return nil, fmt.Errorf("读取系统密码库失败: %w", err)
	}
	if !hasSecret || cfg.S3.Bucket == "" || cfg.S3.AccessKey == "" {
		return nil, errors.New("请先完成 S3 连接配置")
	}
	backend, err := s.s3Factory(cfg.S3, secret)
	if err != nil {
		return nil, err
	}
	return listRemoteBackups(ctx, backend, cfg.S3.Prefix, cfg.DeviceID)
}

func (s *Service) downloadRemoteToStaging(ctx context.Context, key string) (string, error) {
	s.mu.Lock()
	cfg := s.cfg
	s.mu.Unlock()

	secret, hasSecret, err := getOptionalSecret(s.creds, s3SecretRef)
	if err != nil || !hasSecret {
		return "", errors.New("S3 密钥不可用，请检查配置")
	}
	backend, err := s.s3Factory(cfg.S3, secret)
	if err != nil {
		return "", err
	}
	if err := os.MkdirAll(s.stagingDir(), 0o700); err != nil {
		return "", err
	}
	tmpPath := filepath.Join(s.stagingDir(), fmt.Sprintf("download-%d.fhbak", time.Now().UnixNano()))
	if err := backend.GetFile(ctx, key, tmpPath); err != nil {
		return "", fmt.Errorf("下载云端备份失败: %w", err)
	}
	return tmpPath, nil
}

// PreviewRemoteBackup 先下载云端对象到本地暂存，再用用户输入的密码解密校验并返回预览。
func (s *Service) PreviewRemoteBackup(ctx context.Context, req RemoteRestoreRequest) (PreviewResult, error) {
	if strings.TrimSpace(req.Key) == "" {
		return PreviewResult{}, errors.New("请选择云端备份")
	}
	localPath, err := s.downloadRemoteToStaging(ctx, req.Key)
	if err != nil {
		return PreviewResult{}, err
	}
	defer func() { _ = os.Remove(localPath) }()
	return s.PreviewLocalBackup(ctx, localPath, req.Password)
}

// RestoreRemoteBackup 下载云端备份到本地暂存，然后走完全相同的本地校验、留底与原子恢复流程。
func (s *Service) RestoreRemoteBackup(ctx context.Context, req RemoteRestoreRequest) (RestoreResult, error) {
	if strings.TrimSpace(req.Key) == "" {
		return RestoreResult{}, errors.New("请选择云端备份")
	}
	localPath, err := s.downloadRemoteToStaging(ctx, req.Key)
	if err != nil {
		return RestoreResult{}, err
	}
	defer func() { _ = os.Remove(localPath) }()
	return s.RestoreLocalBackup(ctx, RestoreRequest{
		FilePath: localPath,
		Password: req.Password,
	})
}

func (s *Service) ListRestoreBackups() []RestoreBackupItem {
	return s.listRestoreBackupsInternal()
}

func (s *Service) DeleteRestoreBackup(id string) error {
	clean := filepath.Base(strings.TrimSpace(id))
	if clean == "" || clean == "." || clean == ".." || strings.Contains(clean, "/") || strings.Contains(clean, "\\") {
		return errors.New("无效的留底标识")
	}
	target := filepath.Join(s.restoreBackupsRoot(), clean)
	if err := os.RemoveAll(target); err != nil {
		return err
	}
	slog.Info("已手动删除恢复前留底", "component", "backup", "id", clean)
	return nil
}

func (s *Service) ClearRestoreBackups() error {
	if err := os.RemoveAll(s.restoreBackupsRoot()); err != nil {
		return err
	}
	slog.Info("已清空全部恢复前留底", "component", "backup")
	return nil
}
