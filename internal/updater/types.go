package updater

import "errors"

const (
	EventName          = "fealdhord:updater"
	configFileName     = "updater.json"
	maxConfigFileBytes = 32 << 10
	maxManifestBytes   = 2 << 20
)

type Channel string

const (
	ChannelStable Channel = "stable"
	ChannelBeta   Channel = "beta"
	ChannelAlpha  Channel = "alpha"
)

var (
	ErrInvalidChannel = errors.New("不支持的更新渠道")
	ErrInvalidBaseURL = errors.New("更新源地址仅支持 HTTPS（本地调试允许 http://localhost 或 http://127.0.0.1）")
	ErrStorage        = errors.New("读写更新配置失败")
	ErrNoUpdate       = errors.New("当前没有可下载的更新版本")
	ErrNoMatchingAsset = errors.New("当前版本未提供适用于本系统架构的安装包")
	ErrChecksumMissing = errors.New("更新清单缺少 SHA-256 校验和，已拒绝自动下载")
	ErrChecksumMismatch = errors.New("安装包 SHA-256 校验失败，文件可能已损坏或被篡改")
	ErrBusy           = errors.New("更新任务正在进行中")
	ErrNotDownloaded  = errors.New("请先完成更新包下载与校验")
)

type Config struct {
	Channel           Channel `json:"channel"`
	AutoCheck         bool    `json:"auto_check"`
	AutoDownload      bool    `json:"auto_download"`
	CustomBaseURL     string  `json:"custom_base_url"`
	IgnoredVersion    string  `json:"ignored_version"`
	LastCheckedAt     string  `json:"last_checked_at"`
	DownloadedVersion string  `json:"downloaded_version,omitempty"`
	DownloadedPath    string  `json:"downloaded_path,omitempty"`
	DownloadedSHA256  string  `json:"downloaded_sha256,omitempty"`
}

type UpdateInput struct {
	Channel       Channel `json:"channel"`
	AutoCheck     bool    `json:"auto_check"`
	AutoDownload  bool    `json:"auto_download"`
	CustomBaseURL string  `json:"custom_base_url"`
}

type Asset struct {
	Name        string `json:"name"`
	Platform    string `json:"platform"`
	Arch        string `json:"arch"`
	Format      string `json:"format"`
	InstallKind string `json:"install_kind"`
	URL         string `json:"url"`
	Size        int64  `json:"size"`
	SHA256      string `json:"sha256"`
}

type Manifest struct {
	SchemaVersion  int     `json:"schema_version"`
	Channel        Channel `json:"channel"`
	Version        string  `json:"version"`
	Tag            string  `json:"tag"`
	ReleaseChannel Channel `json:"release_channel"`
	PublishedAt    string  `json:"published_at"`
	ReleaseURL     string  `json:"release_url"`
	Notes          string  `json:"notes"`
	Assets         []Asset `json:"assets"`
	GeneratedAt    string  `json:"generated_at"`
}

type CheckResult struct {
	HasUpdate      bool    `json:"has_update"`
	CurrentVersion string  `json:"current_version"`
	LatestVersion  string  `json:"latest_version"`
	Tag            string  `json:"tag"`
	Channel        Channel `json:"channel"`
	ReleaseChannel Channel `json:"release_channel"`
	InstallKind    string  `json:"install_kind"`
	CanSelfReplace bool    `json:"can_self_replace"`
	PublishedAt    string  `json:"published_at"`
	ReleaseURL     string  `json:"release_url"`
	Notes          string  `json:"notes"`
	Asset          *Asset  `json:"asset,omitempty"`
	SourceURL      string  `json:"source_url"`
	FallbackUsed   bool    `json:"fallback_used"`
	Ignored        bool    `json:"ignored"`
	CheckedAt      string  `json:"checked_at"`
}

type ProgressEvent struct {
	Phase           string `json:"phase"`
	Version         string `json:"version,omitempty"`
	DownloadedBytes int64  `json:"downloaded_bytes"`
	TotalBytes      int64  `json:"total_bytes"`
	Percent         int    `json:"percent"`
	FilePath        string `json:"file_path,omitempty"`
	CanSelfReplace  bool   `json:"can_self_replace"`
	Error           string `json:"error,omitempty"`
}

type DownloadResult struct {
	Version        string `json:"version"`
	FilePath       string `json:"file_path"`
	SHA256         string `json:"sha256"`
	Size           int64  `json:"size"`
	CanSelfReplace bool   `json:"can_self_replace"`
}

type ApplyResult struct {
	Mode     string `json:"mode"`
	Message  string `json:"message"`
	FilePath string `json:"file_path,omitempty"`
	Command  string `json:"command,omitempty"`
}

type StatusSnapshot struct {
	CurrentVersion string         `json:"current_version"`
	InstallKind    string         `json:"install_kind"`
	DefaultBaseURL string         `json:"default_base_url"`
	Platform       string         `json:"platform"`
	Arch           string         `json:"arch"`
	CanSelfReplace bool           `json:"can_self_replace"`
	Config         Config         `json:"config"`
	LastCheck      *CheckResult   `json:"last_check,omitempty"`
	Progress       ProgressEvent  `json:"progress"`
}
