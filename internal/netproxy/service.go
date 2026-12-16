package netproxy

import (
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"os"
	"path/filepath"
	"sync"

	"github.com/zalando/go-keyring"
)

const (
	configFileName     = "network-proxy.json"
	passwordSecretRef  = "network-proxy:password"
	maxConfigFileBytes = 64 << 10
)

// CredentialStore 抽象系统钥匙串读写，便于测试替换。
type CredentialStore interface {
	Get(ref string) (string, error)
	Set(ref, secret string) error
	Delete(ref string) error
}

// Service 负责网络代理配置的持久化、凭据管理，并作为 Wails 绑定服务暴露给前端。
type Service struct {
	mu      sync.Mutex
	dir     string
	creds   CredentialStore
	manager *Manager
}

// NewService 创建网络代理配置服务并自动加载已保存配置到 manager。
func NewService(dir string, creds CredentialStore, manager *Manager) *Service {
	if manager == nil {
		manager = Default()
	}
	s := &Service{
		dir:     dir,
		creds:   creds,
		manager: manager,
	}
	s.Load()
	return s
}

// Load 从磁盘与钥匙串加载配置并同步到运行时 Manager；读取失败时回退为默认配置（遵循系统设置）。
func (s *Service) Load() {
	s.mu.Lock()
	defer s.mu.Unlock()

	cfg, err := s.readConfigLocked()
	if err != nil {
		slog.Warn("读取网络代理配置失败，回退为遵循系统设置", "component", "netproxy", "error", err)
		s.manager.SetConfig(DefaultConfig(), "")
		return
	}

	password := ""
	if cfg.PasswordSet && s.creds != nil {
		secret, credErr := s.creds.Get(passwordSecretRef)
		if credErr != nil {
			if !errors.Is(credErr, keyring.ErrNotFound) {
				slog.Warn("读取网络代理密码失败", "component", "netproxy", "error", credErr)
			}
			cfg.PasswordSet = false
		} else {
			password = secret
		}
	} else {
		cfg.PasswordSet = false
	}

	normalized, normalizedPass, normErr := NormalizeAndValidate(cfg, password)
	if normErr != nil {
		slog.Warn("网络代理配置无效，回退为遵循系统设置", "component", "netproxy", "error", normErr)
		s.manager.SetConfig(DefaultConfig(), "")
		return
	}
	s.manager.SetConfig(normalized, normalizedPass)
	slog.Info("网络代理配置已加载", "component", "netproxy", "mode", normalized.Mode, "scheme", normalized.Scheme, "has_auth", normalized.Username != "")
}

// Get 返回当前网络代理配置（不含明文密码）。
func (s *Service) Get(_ context.Context) (Config, error) {
	return s.manager.Config(), nil
}

// Save 校验并保存网络代理配置，立即更新运行时生效策略。
func (s *Service) Save(_ context.Context, input UpdateInput) (Config, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	prev := s.manager.Config()
	password := input.Password
	if input.ClearPassword {
		password = ""
	} else if password == "" && prev.PasswordSet {
		// 未重新输入密码且未清除时，如果仍保留用户名则复用已保存密码。
		if input.Username != "" && s.creds != nil {
			if saved, err := s.creds.Get(passwordSecretRef); err == nil {
				password = saved
			} else if !errors.Is(err, keyring.ErrNotFound) {
				slog.Error("读取已保存网络代理密码失败", "component", "netproxy", "error", err)
				return Config{}, ErrCredential
			}
		}
	}

	candidate := Config{
		Mode:     input.Mode,
		Scheme:   input.Scheme,
		Host:     input.Host,
		Port:     input.Port,
		Username: input.Username,
	}
	normalized, normalizedPass, err := NormalizeAndValidate(candidate, password)
	if err != nil {
		return Config{}, err
	}

	if s.creds != nil {
		if normalizedPass != "" {
			if err := s.creds.Set(passwordSecretRef, normalizedPass); err != nil {
				slog.Error("保存网络代理密码失败", "component", "netproxy", "error", err)
				return Config{}, ErrCredential
			}
		} else if prev.PasswordSet || input.ClearPassword {
			if err := s.creds.Delete(passwordSecretRef); err != nil && !errors.Is(err, keyring.ErrNotFound) {
				slog.Warn("清理网络代理密码失败", "component", "netproxy", "error", err)
			}
		}
	} else if normalizedPass != "" {
		normalized.PasswordSet = false
		normalizedPass = ""
	}

	if err := s.writeConfigLocked(normalized); err != nil {
		slog.Error("保存网络代理配置失败", "component", "netproxy", "error", err)
		return Config{}, ErrStorage
	}

	s.manager.SetConfig(normalized, normalizedPass)
	slog.Info("网络代理配置已更新", "component", "netproxy", "mode", normalized.Mode, "scheme", normalized.Scheme, "has_auth", normalized.Username != "")
	return normalized, nil
}

func (s *Service) readConfigLocked() (Config, error) {
	if s.dir == "" {
		return DefaultConfig(), nil
	}
	filename := filepath.Join(s.dir, configFileName)
	info, err := os.Stat(filename)
	if errors.Is(err, os.ErrNotExist) {
		return DefaultConfig(), nil
	}
	if err != nil || !info.Mode().IsRegular() || info.Size() > maxConfigFileBytes {
		return Config{}, ErrStorage
	}
	data, err := os.ReadFile(filename)
	if err != nil || len(data) > maxConfigFileBytes {
		return Config{}, ErrStorage
	}
	var cfg Config
	if err := json.Unmarshal(data, &cfg); err != nil {
		return Config{}, ErrStorage
	}
	return cfg, nil
}

func (s *Service) writeConfigLocked(cfg Config) error {
	if s.dir == "" {
		return nil
	}
	if err := os.MkdirAll(s.dir, 0o700); err != nil {
		return err
	}
	data, err := json.MarshalIndent(cfg, "", "  ")
	if err != nil {
		return err
	}
	tmp, err := os.CreateTemp(s.dir, "network-proxy-*.json")
	if err != nil {
		return err
	}
	tmpPath := tmp.Name()
	if _, err := tmp.Write(data); err != nil {
		_ = tmp.Close()
		_ = os.Remove(tmpPath)
		return err
	}
	if err := tmp.Chmod(0o600); err != nil {
		_ = tmp.Close()
		_ = os.Remove(tmpPath)
		return err
	}
	if err := tmp.Close(); err != nil {
		_ = os.Remove(tmpPath)
		return err
	}
	target := filepath.Join(s.dir, configFileName)
	if err := os.Rename(tmpPath, target); err != nil {
		_ = os.Remove(tmpPath)
		return err
	}
	return nil
}
