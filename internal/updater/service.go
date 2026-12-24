package updater

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"sync"
	"time"
)

type Options struct {
	ConfigDir      string
	CacheDir       string
	CurrentVersion string
	InstallKind    string
	DefaultBaseURL string
	Platform       string
	Arch           string
	HTTPClient     *http.Client
	Emit           func(ProgressEvent)
	QuitFunc       func()
}

type Service struct {
	install        func(context.Context, string, string, func()) (ApplyResult, error)
	mu             sync.Mutex
	configDir      string
	cacheDir       string
	currentVersion string
	installKind    string
	defaultBaseURL string
	platform       string
	arch           string
	client         *http.Client
	emit           func(ProgressEvent)
	quitFunc       func()

	cfg            Config
	lastCheck      *CheckResult
	progress       ProgressEvent
	downloadedPath string
	downloadedVer  string
	cancelDownload context.CancelFunc
	downloading    bool
}

func NewService(opts Options) *Service {
	platform := opts.Platform
	if platform == "" {
		platform = runtime.GOOS
	}
	arch := opts.Arch
	if arch == "" {
		arch = runtime.GOARCH
	}
	client := opts.HTTPClient
	if client == nil {
		client = &http.Client{
			Transport: http.DefaultTransport,
			Timeout:   0, // 下载大文件不设整请求总超时，单次检查用 context 超时控制
		}
	}
	defaultBase := strings.TrimRight(strings.TrimSpace(opts.DefaultBaseURL), "/")
	if defaultBase == "" {
		defaultBase = "https://fealdhord.vercel.app"
	}
	s := &Service{
		install:        applyDownloaded,
		configDir:      opts.ConfigDir,
		cacheDir:       opts.CacheDir,
		currentVersion: strings.TrimSpace(opts.CurrentVersion),
		installKind:    strings.TrimSpace(opts.InstallKind),
		defaultBaseURL: defaultBase,
		platform:       platform,
		arch:           arch,
		client:         client,
		emit:           opts.Emit,
		quitFunc:       opts.QuitFunc,
		progress:       ProgressEvent{Phase: "idle"},
	}
	s.loadConfig()
	return s
}

func (s *Service) defaultConfig() Config {
	return Config{
		Channel:      DefaultChannelForVersion(s.currentVersion),
		AutoCheck:    true,
		AutoDownload: true,
	}
}

func (s *Service) loadConfig() {
	s.mu.Lock()
	defer s.mu.Unlock()

	cfg, err := s.readConfigLocked()
	if err != nil {
		slog.Warn("读取软件更新配置失败，使用默认配置", "component", "updater", "error", err)
		s.cfg = s.defaultConfig()
		return
	}
	if _, err := NormalizeChannel(cfg.Channel); err != nil {
		cfg.Channel = DefaultChannelForVersion(s.currentVersion)
	}
	if normalizedURL, err := NormalizeBaseURL(cfg.CustomBaseURL); err == nil {
		cfg.CustomBaseURL = normalizedURL
	} else {
		cfg.CustomBaseURL = ""
	}
	// 如果已升级到大于等于上次缓存的版本，清理旧缓存文件。
	if cfg.DownloadedVersion != "" && CompareVersions(cfg.DownloadedVersion, s.currentVersion) <= 0 {
		if cfg.DownloadedPath != "" {
			_ = os.Remove(cfg.DownloadedPath)
		}
		cfg.DownloadedVersion = ""
		cfg.DownloadedPath = ""
		cfg.DownloadedSHA256 = ""
		_ = s.writeConfigLocked(cfg)
	} else if cfg.DownloadedVersion != "" && cfg.DownloadedPath != "" {
		if info, statErr := os.Stat(cfg.DownloadedPath); statErr == nil && info.Mode().IsRegular() {
			s.downloadedVer = cfg.DownloadedVersion
			s.downloadedPath = cfg.DownloadedPath
		}
	}
	s.cfg = cfg
	slog.Info("软件更新配置已加载",
		"component", "updater",
		"channel", cfg.Channel,
		"auto_check", cfg.AutoCheck,
		"auto_download", cfg.AutoDownload,
		"has_custom_source", cfg.CustomBaseURL != "",
		"install_kind", s.installKind,
	)
}

func (s *Service) GetConfig(_ context.Context) (Config, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.cfg, nil
}

func (s *Service) SaveConfig(_ context.Context, input UpdateInput) (Config, error) {
	ch, err := NormalizeChannel(input.Channel)
	if err != nil {
		return Config{}, err
	}
	baseURL, err := NormalizeBaseURL(input.CustomBaseURL)
	if err != nil {
		return Config{}, err
	}

	s.mu.Lock()
	defer s.mu.Unlock()

	next := s.cfg
	next.Channel = ch
	next.AutoCheck = input.AutoCheck
	next.AutoDownload = input.AutoDownload
	next.CustomBaseURL = baseURL
	if next.Channel != s.cfg.Channel {
		next.IgnoredVersion = ""
	}
	if err := s.writeConfigLocked(next); err != nil {
		slog.Error("保存软件更新配置失败", "component", "updater", "error", err)
		return Config{}, ErrStorage
	}
	s.cfg = next
	slog.Info("软件更新配置已保存",
		"component", "updater",
		"channel", next.Channel,
		"auto_check", next.AutoCheck,
		"auto_download", next.AutoDownload,
		"has_custom_source", next.CustomBaseURL != "",
	)
	return next, nil
}

func (s *Service) IgnoreVersion(_ context.Context, version string) (Config, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	next := s.cfg
	next.IgnoredVersion = strings.TrimSpace(version)
	if err := s.writeConfigLocked(next); err != nil {
		slog.Error("保存忽略版本失败", "component", "updater", "error", err)
		return Config{}, ErrStorage
	}
	s.cfg = next
	if s.lastCheck != nil && s.lastCheck.LatestVersion == next.IgnoredVersion {
		s.lastCheck.Ignored = true
	}
	slog.Info("已忽略更新版本", "component", "updater", "version", next.IgnoredVersion)
	return next, nil
}

func (s *Service) GetStatus(_ context.Context) StatusSnapshot {
	s.mu.Lock()
	defer s.mu.Unlock()

	var lastCheckCopy *CheckResult
	if s.lastCheck != nil {
		cp := *s.lastCheck
		if s.lastCheck.Asset != nil {
			a := *s.lastCheck.Asset
			cp.Asset = &a
		}
		lastCheckCopy = &cp
	}
	return StatusSnapshot{
		CurrentVersion: s.currentVersion,
		InstallKind:    s.installKind,
		DefaultBaseURL: s.defaultBaseURL,
		Platform:       s.platform,
		Arch:           s.arch,
		CanSelfReplace: CanSelfReplace(s.platform, s.installKind),
		Config:         s.cfg,
		LastCheck:      lastCheckCopy,
		Progress:       s.progress,
	}
}

// Check 从自定义源（如已配置）或默认源拉取当前渠道的更新清单。
func (s *Service) Check(ctx context.Context) (CheckResult, error) {
	start := time.Now()
	s.mu.Lock()
	cfg := s.cfg
	s.mu.Unlock()

	s.setProgress(ProgressEvent{Phase: "checking"})

	sources := make([]struct {
		base     string
		fallback bool
	}, 0, 2)
	if cfg.CustomBaseURL != "" {
		sources = append(sources, struct {
			base     string
			fallback bool
		}{base: cfg.CustomBaseURL, fallback: false})
	}
	if cfg.CustomBaseURL != s.defaultBaseURL {
		sources = append(sources, struct {
			base     string
			fallback bool
		}{base: s.defaultBaseURL, fallback: cfg.CustomBaseURL != ""})
	}

	var manifest Manifest
	var usedURL string
	var fallbackUsed bool
	var lastErr error

	for _, src := range sources {
		targetURL := manifestURL(src.base, cfg.Channel)
		checkCtx, cancel := context.WithTimeout(ctx, 15*time.Second)
		m, err := s.fetchManifest(checkCtx, targetURL)
		cancel()
		if err == nil {
			manifest = m
			usedURL = targetURL
			fallbackUsed = src.fallback
			lastErr = nil
			break
		}
		lastErr = err
		slog.Warn("拉取更新清单失败",
			"component", "updater",
			"channel", cfg.Channel,
			"fallback", src.fallback,
			"error", err,
		)
	}

	if lastErr != nil {
		s.setProgress(ProgressEvent{Phase: "error", Error: lastErr.Error()})
		return CheckResult{}, fmt.Errorf("检查更新失败: %w", lastErr)
	}

	nowStr := time.Now().UTC().Format(time.RFC3339)
	relCh := manifest.ReleaseChannel
	if relCh == "" {
		relCh = DefaultChannelForVersion(manifest.Version)
	}
	hasUpdate := manifest.Version != "" &&
		ChannelAllows(cfg.Channel, relCh) &&
		CompareVersions(manifest.Version, s.currentVersion) > 0

	asset := SelectAsset(manifest.Assets, s.platform, s.arch, s.installKind)
	canReplace := CanSelfReplace(s.platform, s.installKind)
	if asset != nil && !CanSelfReplace(s.platform, asset.InstallKind) {
		canReplace = false
	}

	res := CheckResult{
		HasUpdate:      hasUpdate,
		CurrentVersion: s.currentVersion,
		LatestVersion:  manifest.Version,
		Tag:            manifest.Tag,
		Channel:        cfg.Channel,
		ReleaseChannel: relCh,
		InstallKind:    s.installKind,
		CanSelfReplace: canReplace,
		PublishedAt:    manifest.PublishedAt,
		ReleaseURL:     manifest.ReleaseURL,
		Notes:          manifest.Notes,
		Asset:          asset,
		SourceURL:      usedURL,
		FallbackUsed:   fallbackUsed,
		Ignored:        hasUpdate && cfg.IgnoredVersion != "" && cfg.IgnoredVersion == manifest.Version,
		CheckedAt:      nowStr,
	}

	s.mu.Lock()
	s.cfg.LastCheckedAt = nowStr
	_ = s.writeConfigLocked(s.cfg)
	cp := res
	s.lastCheck = &cp
	cachedReady := false
	cachedPath := ""
	cachedSize := int64(0)
	if res.HasUpdate && res.Asset != nil {
		if p, sz, ok := s.verifyCachedDownloadLocked(res.LatestVersion, res.Asset); ok {
			s.downloadedVer = res.LatestVersion
			s.downloadedPath = p
			cachedReady = true
			cachedPath = p
			cachedSize = sz
		} else {
			s.downloadedPath = ""
			s.downloadedVer = ""
		}
	} else {
		s.downloadedPath = ""
		s.downloadedVer = ""
	}
	s.mu.Unlock()

	if cachedReady {
		s.setProgress(ProgressEvent{
			Phase:           "ready",
			Version:         res.LatestVersion,
			DownloadedBytes: cachedSize,
			TotalBytes:      cachedSize,
			Percent:         100,
			FilePath:        cachedPath,
			CanSelfReplace:  canReplace,
		})
	} else if res.HasUpdate && !res.Ignored {
		s.setProgress(ProgressEvent{Phase: "available", Version: res.LatestVersion, CanSelfReplace: canReplace})
	} else {
		s.setProgress(ProgressEvent{Phase: "idle", Version: res.LatestVersion, CanSelfReplace: canReplace})
	}
	slog.Info("检查更新完成",
		"component", "updater",
		"channel", cfg.Channel,
		"current_version", s.currentVersion,
		"latest_version", res.LatestVersion,
		"has_update", res.HasUpdate,
		"cached_ready", cachedReady,
		"fallback_used", fallbackUsed,
		"duration_ms", time.Since(start).Milliseconds(),
	)
	return res, nil
}

// RunBackgroundCheck 执行一次后台定时检查；若已开启自动下载且存在未忽略的新版本，则自动下载（已缓存且校验一致时直接复用）。
func (s *Service) RunBackgroundCheck(ctx context.Context) {
	cfg, err := s.GetConfig(ctx)
	if err != nil || !cfg.AutoCheck {
		return
	}
	res, err := s.Check(ctx)
	if err != nil {
		slog.Debug("后台自动检查更新未完成", "component", "updater", "error", err)
		return
	}
	if !res.HasUpdate || res.Ignored || res.Asset == nil || !cfg.AutoDownload {
		return
	}
	if _, dlErr := s.Download(ctx); dlErr != nil && !errors.Is(dlErr, ErrBusy) && !errors.Is(dlErr, context.Canceled) {
		slog.Warn("后台自动下载更新失败", "component", "updater", "version", res.LatestVersion, "error", dlErr)
	}
}

// Download 下载最新检查命中的安装包并执行强制 SHA-256 校验。
func (s *Service) Download(ctx context.Context) (DownloadResult, error) {
	s.mu.Lock()
	if s.downloading {
		s.mu.Unlock()
		return DownloadResult{}, ErrBusy
	}
	if s.lastCheck == nil || !s.lastCheck.HasUpdate {
		s.mu.Unlock()
		return DownloadResult{}, ErrNoUpdate
	}
	if s.lastCheck.Asset == nil {
		s.mu.Unlock()
		return DownloadResult{}, ErrNoMatchingAsset
	}
	asset := *s.lastCheck.Asset
	version := s.lastCheck.LatestVersion
	canReplace := s.lastCheck.CanSelfReplace
	if strings.TrimSpace(asset.SHA256) == "" {
		s.mu.Unlock()
		return DownloadResult{}, ErrChecksumMissing
	}
	// 如果该版本安装包已下载且 SHA-256 校验通过，直接复用缓存避免重复下载。
	if cachedPath, cachedSize, ok := s.verifyCachedDownloadLocked(version, &asset); ok {
		s.downloadedPath = cachedPath
		s.downloadedVer = version
		s.mu.Unlock()
		s.setProgress(ProgressEvent{
			Phase:           "ready",
			Version:         version,
			DownloadedBytes: cachedSize,
			TotalBytes:      cachedSize,
			Percent:         100,
			FilePath:        cachedPath,
			CanSelfReplace:  canReplace,
		})
		slog.Info("复用已下载且校验通过的更新包缓存", "component", "updater", "version", version, "size", cachedSize)
		return DownloadResult{
			Version:        version,
			FilePath:       cachedPath,
			SHA256:         strings.ToLower(strings.TrimSpace(asset.SHA256)),
			Size:           cachedSize,
			CanSelfReplace: canReplace,
		}, nil
	}

	dlCtx, cancel := context.WithCancel(ctx)
	s.downloading = true
	s.cancelDownload = cancel
	s.mu.Unlock()

	defer func() {
		cancel()
		s.mu.Lock()
		s.downloading = false
		s.cancelDownload = nil
		s.mu.Unlock()
	}()

	start := time.Now()
	slog.Info("开始下载更新包",
		"component", "updater",
		"version", version,
		"asset", asset.Name,
		"size", asset.Size,
	)

	destDir := s.updateDownloadDir(version)
	if err := os.MkdirAll(destDir, 0o700); err != nil {
		return DownloadResult{}, err
	}
	destPath := filepath.Join(destDir, filepath.Base(asset.Name))
	tmpPath := destPath + ".part"

	req, err := http.NewRequestWithContext(dlCtx, http.MethodGet, asset.URL, nil)
	if err != nil {
		return DownloadResult{}, err
	}
	req.Header.Set("User-Agent", "Fealdhord-Updater/"+s.currentVersion)

	resp, err := s.client.Do(req)
	if err != nil {
		s.setProgress(ProgressEvent{Phase: "error", Version: version, Error: err.Error()})
		return DownloadResult{}, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		err = fmt.Errorf("下载返回状态码 %d", resp.StatusCode)
		s.setProgress(ProgressEvent{Phase: "error", Version: version, Error: err.Error()})
		return DownloadResult{}, err
	}

	total := resp.ContentLength
	if total <= 0 {
		total = asset.Size
	}

	out, err := os.OpenFile(tmpPath, os.O_CREATE|os.O_WRONLY|os.O_TRUNC, 0o600)
	if err != nil {
		return DownloadResult{}, err
	}

	hasher := sha256.New()
	writer := io.MultiWriter(out, hasher)
	buf := make([]byte, 32*1024)
	var downloaded int64
	lastEmit := time.Time{}

	for {
		n, readErr := resp.Body.Read(buf)
		if n > 0 {
			if _, wErr := writer.Write(buf[:n]); wErr != nil {
				_ = out.Close()
				_ = os.Remove(tmpPath)
				s.setProgress(ProgressEvent{Phase: "error", Version: version, Error: wErr.Error()})
				return DownloadResult{}, wErr
			}
			downloaded += int64(n)
			if time.Since(lastEmit) >= 120*time.Millisecond || downloaded == total {
				pct := 0
				if total > 0 {
					pct = int(downloaded * 100 / total)
					if pct > 100 {
						pct = 100
					}
				}
				s.setProgress(ProgressEvent{
					Phase:           "downloading",
					Version:         version,
					DownloadedBytes: downloaded,
					TotalBytes:      total,
					Percent:         pct,
					CanSelfReplace:  canReplace,
				})
				lastEmit = time.Now()
			}
		}
		if readErr == io.EOF {
			break
		}
		if readErr != nil {
			_ = out.Close()
			_ = os.Remove(tmpPath)
			s.setProgress(ProgressEvent{Phase: "error", Version: version, Error: readErr.Error()})
			return DownloadResult{}, readErr
		}
	}

	if err := out.Close(); err != nil {
		_ = os.Remove(tmpPath)
		return DownloadResult{}, err
	}

	s.setProgress(ProgressEvent{
		Phase:           "verifying",
		Version:         version,
		DownloadedBytes: downloaded,
		TotalBytes:      total,
		Percent:         100,
		CanSelfReplace:  canReplace,
	})

	actualSHA := hex.EncodeToString(hasher.Sum(nil))
	if !strings.EqualFold(actualSHA, strings.TrimSpace(asset.SHA256)) {
		_ = os.Remove(tmpPath)
		slog.Error("更新包 SHA-256 校验失败",
			"component", "updater",
			"version", version,
			"asset", asset.Name,
		)
		s.setProgress(ProgressEvent{Phase: "error", Version: version, Error: ErrChecksumMismatch.Error()})
		return DownloadResult{}, ErrChecksumMismatch
	}

	if err := os.Rename(tmpPath, destPath); err != nil {
		_ = os.Remove(tmpPath)
		return DownloadResult{}, err
	}

	s.mu.Lock()
	stalePath := s.cfg.DownloadedPath
	if stalePath != "" && stalePath != destPath {
		_ = os.Remove(stalePath)
	}
	s.downloadedPath = destPath
	s.downloadedVer = version
	s.cfg.DownloadedVersion = version
	s.cfg.DownloadedPath = destPath
	s.cfg.DownloadedSHA256 = actualSHA
	_ = s.writeConfigLocked(s.cfg)
	s.mu.Unlock()

	s.setProgress(ProgressEvent{
		Phase:           "ready",
		Version:         version,
		DownloadedBytes: downloaded,
		TotalBytes:      downloaded,
		Percent:         100,
		FilePath:        destPath,
		CanSelfReplace:  canReplace,
	})

	slog.Info("更新包下载并校验完成",
		"component", "updater",
		"version", version,
		"size", downloaded,
		"duration_ms", time.Since(start).Milliseconds(),
	)

	return DownloadResult{
		Version:        version,
		FilePath:       destPath,
		SHA256:         actualSHA,
		Size:           downloaded,
		CanSelfReplace: canReplace,
	}, nil
}

func (s *Service) CancelDownload(_ context.Context) error {
	s.mu.Lock()
	cancel := s.cancelDownload
	s.mu.Unlock()
	if cancel != nil {
		cancel()
		slog.Info("已取消更新包下载", "component", "updater")
	}
	return nil
}

func (s *Service) Apply(ctx context.Context) (ApplyResult, error) {
	s.mu.Lock()
	filePath := s.downloadedPath
	version := s.downloadedVer
	installKind := s.installKind
	// 重启后尚未检查时，仅使用与该版本和路径绑定的已验证摘要。
	var expected string
	if s.lastCheck != nil && s.lastCheck.LatestVersion == version && s.lastCheck.Asset != nil {
		expected = s.lastCheck.Asset.SHA256
		if installKind == "" {
			installKind = s.lastCheck.Asset.InstallKind
		}
	} else if s.cfg.DownloadedVersion == version && s.cfg.DownloadedPath == filePath {
		expected = s.cfg.DownloadedSHA256
	}
	_, verifyErr := verifyPackage(filePath, expected)
	if verifyErr != nil {
		s.downloadedPath, s.downloadedVer = "", ""
		if s.cfg.DownloadedPath == filePath {
			s.cfg.DownloadedPath, s.cfg.DownloadedVersion, s.cfg.DownloadedSHA256 = "", "", ""
			if err := s.writeConfigLocked(s.cfg); err != nil {
				slog.Error("清除失效更新包记录失败", "component", "updater", "error", err)
			}
		}
		s.mu.Unlock()
		slog.Warn("安装前更新包校验失败", "component", "updater", "version", version, "error", verifyErr)
		err := fmt.Errorf("更新包无法验证，请重新下载：%w", verifyErr)
		s.setProgress(ProgressEvent{Phase: "error", Version: version, Error: err.Error()})
		return ApplyResult{}, err
	}
	s.mu.Unlock()

	s.setProgress(ProgressEvent{
		Phase:          "applying",
		Version:        version,
		FilePath:       filePath,
		Percent:        100,
		CanSelfReplace: CanSelfReplace(s.platform, installKind),
	})

	res, err := s.install(ctx, filePath, installKind, s.quitFunc)
	if err != nil {
		slog.Error("应用软件更新失败", "component", "updater", "version", version, "error", err)
		s.setProgress(ProgressEvent{Phase: "error", Version: version, Error: err.Error()})
		return ApplyResult{}, err
	}

	slog.Info("已触发软件更新安装",
		"component", "updater",
		"version", version,
		"mode", res.Mode,
	)
	return res, nil
}

func (s *Service) fetchManifest(ctx context.Context, targetURL string) (Manifest, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, targetURL, nil)
	if err != nil {
		return Manifest{}, err
	}
	req.Header.Set("Accept", "application/json")
	req.Header.Set("User-Agent", "Fealdhord-Updater/"+s.currentVersion)

	resp, err := s.client.Do(req)
	if err != nil {
		return Manifest{}, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return Manifest{}, fmt.Errorf("更新源返回状态码 %d", resp.StatusCode)
	}
	body, err := io.ReadAll(io.LimitReader(resp.Body, maxManifestBytes))
	if err != nil {
		return Manifest{}, err
	}
	var m Manifest
	if err := json.Unmarshal(body, &m); err != nil {
		return Manifest{}, fmt.Errorf("解析更新清单失败: %w", err)
	}
	return m, nil
}

func (s *Service) updateDownloadDir(version string) string {
	base := s.cacheDir
	if base == "" {
		base = filepath.Join(os.TempDir(), "fealdhord-updates")
	}
	safeVer := strings.Map(func(r rune) rune {
		if (r >= 'a' && r <= 'z') || (r >= 'A' && r <= 'Z') || (r >= '0' && r <= '9') || r == '.' || r == '-' || r == '_' {
			return r
		}
		return '_'
	}, version)
	if safeVer == "" {
		safeVer = "latest"
	}
	return filepath.Join(base, "updates", safeVer)
}

func (s *Service) setProgress(ev ProgressEvent) {
	s.mu.Lock()
	s.progress = ev
	emit := s.emit
	s.mu.Unlock()
	if emit != nil {
		emit(ev)
	}
}

func (s *Service) readConfigLocked() (Config, error) {
	if s.configDir == "" {
		return s.defaultConfig(), nil
	}
	filename := filepath.Join(s.configDir, configFileName)
	info, err := os.Stat(filename)
	if errors.Is(err, os.ErrNotExist) {
		return s.defaultConfig(), nil
	}
	if err != nil || !info.Mode().IsRegular() || info.Size() > maxConfigFileBytes {
		return Config{}, ErrStorage
	}
	data, err := os.ReadFile(filename)
	if err != nil || len(data) > maxConfigFileBytes {
		return Config{}, ErrStorage
	}
	var raw struct {
		Channel           Channel `json:"channel"`
		AutoCheck         *bool   `json:"auto_check"`
		AutoDownload      *bool   `json:"auto_download"`
		CustomBaseURL     string  `json:"custom_base_url"`
		IgnoredVersion    string  `json:"ignored_version"`
		LastCheckedAt     string  `json:"last_checked_at"`
		DownloadedVersion string  `json:"downloaded_version"`
		DownloadedPath    string  `json:"downloaded_path"`
		DownloadedSHA256  string  `json:"downloaded_sha256"`
	}
	if err := json.Unmarshal(data, &raw); err != nil {
		return Config{}, ErrStorage
	}
	def := s.defaultConfig()
	cfg := Config{
		Channel:           raw.Channel,
		AutoCheck:         def.AutoCheck,
		AutoDownload:      def.AutoDownload,
		CustomBaseURL:     raw.CustomBaseURL,
		IgnoredVersion:    raw.IgnoredVersion,
		LastCheckedAt:     raw.LastCheckedAt,
		DownloadedVersion: raw.DownloadedVersion,
		DownloadedPath:    raw.DownloadedPath,
		DownloadedSHA256:  raw.DownloadedSHA256,
	}
	if raw.AutoCheck != nil {
		cfg.AutoCheck = *raw.AutoCheck
	}
	if raw.AutoDownload != nil {
		cfg.AutoDownload = *raw.AutoDownload
	}
	return cfg, nil
}

// verifyCachedDownloadLocked 检查本地是否已缓存指定版本且 SHA-256 校验一致的安装包。
func (s *Service) verifyCachedDownloadLocked(version string, asset *Asset) (string, int64, bool) {
	if asset == nil || version == "" || strings.TrimSpace(asset.SHA256) == "" {
		return "", 0, false
	}
	var candidate string
	if s.cfg.DownloadedVersion == version && s.cfg.DownloadedPath != "" {
		candidate = s.cfg.DownloadedPath
	} else {
		candidate = filepath.Join(s.updateDownloadDir(version), filepath.Base(asset.Name))
	}
	size, err := verifyPackage(candidate, asset.SHA256)
	if errors.Is(err, ErrChecksumMismatch) {
		_ = os.Remove(candidate)
	}
	return candidate, size, err == nil
}

func verifyPackage(path, expected string) (int64, error) {
	if path == "" {
		return 0, ErrNotDownloaded
	}
	if strings.TrimSpace(expected) == "" {
		return 0, ErrChecksumMissing
	}
	info, err := os.Stat(path)
	if err != nil || !info.Mode().IsRegular() {
		return 0, ErrNotDownloaded
	}
	f, err := os.Open(path)
	if err != nil {
		return 0, ErrNotDownloaded
	}
	defer f.Close()
	h := sha256.New()
	n, err := io.Copy(h, f)
	if err != nil {
		return 0, ErrNotDownloaded
	}
	if !strings.EqualFold(hex.EncodeToString(h.Sum(nil)), strings.TrimSpace(expected)) {
		return 0, ErrChecksumMismatch
	}
	return n, nil
}

func (s *Service) writeConfigLocked(cfg Config) error {
	if s.configDir == "" {
		return nil
	}
	if err := os.MkdirAll(s.configDir, 0o700); err != nil {
		return err
	}
	data, err := json.MarshalIndent(cfg, "", "  ")
	if err != nil {
		return err
	}
	filename := filepath.Join(s.configDir, configFileName)
	tmp := filename + ".tmp"
	if err := os.WriteFile(tmp, append(data, '\n'), 0o600); err != nil {
		return err
	}
	return os.Rename(tmp, filename)
}
