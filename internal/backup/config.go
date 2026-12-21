package backup

import (
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/zalando/go-keyring"
)

const (
	configFileName     = "backup-config.json"
	s3SecretRef        = "backup:s3:secret_key"
	s3PasswordRef      = "backup:s3:password"
	defaultKeepCount   = 7
	defaultRestoreKeep = 3
	defaultSchedule    = "03:00"
)

// CredentialStore 抽象系统钥匙串读写（复用 aiconfig.SystemCredentials）。
type CredentialStore interface {
	Get(ref string) (string, error)
	Set(ref, secret string) error
	Delete(ref string) error
}

type S3Config struct {
	Enabled         bool   `json:"enabled"`
	Endpoint        string `json:"endpoint"`
	Bucket          string `json:"bucket"`
	Prefix          string `json:"prefix"`
	Region          string `json:"region"`
	AccessKey       string `json:"access_key"`
	PathStyle       bool   `json:"path_style"`
	ScheduleTime    string `json:"schedule_time"` // HH:MM，本地时间
	KeepCount       int    `json:"keep_count"`
	IncludeMedia    bool   `json:"include_media"`
	NotifyOnFailure bool   `json:"notify_on_failure"`
}

type BackupStatus struct {
	LastAttemptAt      string `json:"last_attempt_at,omitempty"`
	LastSuccessAt      string `json:"last_success_at,omitempty"`
	UploadStatus       string `json:"upload_status,omitempty"` // "", "running", "succeeded", "failed"
	UploadMessage      string `json:"upload_message,omitempty"`
	CleanupStatus      string `json:"cleanup_status,omitempty"` // "", "succeeded", "failed", "skipped"
	CleanupMessage     string `json:"cleanup_message,omitempty"`
	PendingFile        string `json:"pending_file,omitempty"`
	PendingObject      string `json:"pending_object,omitempty"`
	PendingDevice      string `json:"pending_device,omitempty"`
	PendingMetaJSON    string `json:"pending_meta_json,omitempty"`
	RetryCount         int    `json:"retry_count,omitempty"`
	NextRetryAt        string `json:"next_retry_at,omitempty"`
	RetryExhaustedSlot string `json:"retry_exhausted_slot,omitempty"`
}

type StoredConfig struct {
	LastSnapshotAt        string       `json:"last_snapshot_at,omitempty"` // 最近成功上传的快照时间，独立于上传完成时间
	DeviceID              string       `json:"device_id"`
	DeviceName            string       `json:"device_name"`
	LocalRestoreKeepCount int          `json:"local_restore_keep_count"`
	S3                    S3Config     `json:"s3"`
	Status                BackupStatus `json:"status"`
}

func defaultDeviceName() string {
	host, err := os.Hostname()
	if err != nil || strings.TrimSpace(host) == "" {
		return "我的设备"
	}
	return strings.TrimSpace(host)
}

func normalizeConfig(cfg *StoredConfig) bool {
	changed := false
	if strings.TrimSpace(cfg.DeviceID) == "" {
		cfg.DeviceID = uuid.NewString()
		changed = true
	}
	if strings.TrimSpace(cfg.DeviceName) == "" {
		cfg.DeviceName = defaultDeviceName()
		changed = true
	}
	if cfg.LocalRestoreKeepCount <= 0 {
		cfg.LocalRestoreKeepCount = defaultRestoreKeep
		changed = true
	}
	if cfg.S3.KeepCount <= 0 {
		cfg.S3.KeepCount = defaultKeepCount
		changed = true
	}
	if !isValidScheduleTime(cfg.S3.ScheduleTime) {
		cfg.S3.ScheduleTime = defaultSchedule
		changed = true
	}
	return changed
}

func isValidScheduleTime(v string) bool {
	if len(v) != 5 || v[2] != ':' {
		return false
	}
	_, err := time.Parse("15:04", v)
	return err == nil
}

func loadConfigFile(dir string) (StoredConfig, error) {
	path := filepath.Join(dir, configFileName)
	var cfg StoredConfig
	raw, err := os.ReadFile(path)
	if err != nil && !errors.Is(err, os.ErrNotExist) {
		return cfg, err
	}
	if len(raw) > 0 {
		if err := json.Unmarshal(raw, &cfg); err != nil {
			return StoredConfig{}, err
		}
	}
	if normalizeConfig(&cfg) && dir != "" {
		_ = saveConfigFile(dir, cfg)
	}
	return cfg, nil
}

func saveConfigFile(dir string, cfg StoredConfig) error {
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return err
	}
	data, err := json.MarshalIndent(cfg, "", "  ")
	if err != nil {
		return err
	}
	tmp, err := os.CreateTemp(dir, ".backup-config-*.json")
	if err != nil {
		return err
	}
	tmpPath := tmp.Name()
	defer func() { _ = os.Remove(tmpPath) }()
	if _, err := tmp.Write(data); err != nil {
		_ = tmp.Close()
		return err
	}
	if err := tmp.Sync(); err != nil {
		_ = tmp.Close()
		return err
	}
	if err := tmp.Close(); err != nil {
		return err
	}
	if err := os.Chmod(tmpPath, 0o600); err != nil {
		return err
	}
	return os.Rename(tmpPath, filepath.Join(dir, configFileName))
}

func getOptionalSecret(creds CredentialStore, ref string) (string, bool, error) {
	if creds == nil {
		return "", false, errors.New("系统密码库不可用")
	}
	val, err := creds.Get(ref)
	if errors.Is(err, keyring.ErrNotFound) {
		return "", false, nil
	}
	if err != nil {
		return "", false, err
	}
	return val, val != "", nil
}
