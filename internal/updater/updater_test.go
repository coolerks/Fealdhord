package updater

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

type roundTripFunc func(*http.Request) (*http.Response, error)

func (f roundTripFunc) RoundTrip(r *http.Request) (*http.Response, error) {
	return f(r)
}

func TestCompareVersions(t *testing.T) {
	cases := []struct {
		a, b string
		want int
	}{
		{"0.1.0-alpha.54", "0.1.0-alpha.53", 1},
		{"0.1.0-alpha.54", "0.1.0-alpha.54", 0},
		{"0.1.0-beta.1", "0.1.0-alpha.99", 1},
		{"0.1.0", "0.1.0-beta.5", 1},
		{"0.2.0-alpha.1", "0.1.9", 1},
		{"v1.0.0", "1.0.0", 0},
		{"0.1.0-alpha.10", "0.1.0-alpha.2", 1},
	}
	for _, tc := range cases {
		if got := CompareVersions(tc.a, tc.b); got != tc.want {
			t.Errorf("CompareVersions(%q, %q) = %d, want %d", tc.a, tc.b, got, tc.want)
		}
	}
}

func TestChannelRulesAndBaseURL(t *testing.T) {
	if DefaultChannelForVersion("0.1.0-alpha.54") != ChannelAlpha {
		t.Fatal("alpha 版本应默认 alpha 渠道")
	}
	if DefaultChannelForVersion("1.0.0-beta.1") != ChannelBeta {
		t.Fatal("beta 版本应默认 beta 渠道")
	}
	if DefaultChannelForVersion("1.0.0") != ChannelStable {
		t.Fatal("正式版本应默认 stable 渠道")
	}

	if !ChannelAllows(ChannelAlpha, ChannelStable) || !ChannelAllows(ChannelBeta, ChannelStable) {
		t.Fatal("测试/预览渠道应向上兼容正式版")
	}
	if ChannelAllows(ChannelStable, ChannelBeta) || ChannelAllows(ChannelStable, ChannelAlpha) {
		t.Fatal("正式渠道不应接收预发布版本")
	}

	got, err := NormalizeBaseURL("https://dl.example.com/")
	if err != nil || got != "https://dl.example.com" {
		t.Fatalf("NormalizeBaseURL 失败: got=%q err=%v", got, err)
	}
	if _, err := NormalizeBaseURL("http://example.com"); err == nil {
		t.Fatal("公网 HTTP 更新源应被拒绝")
	}
	if got, err := NormalizeBaseURL("http://127.0.0.1:3000/"); err != nil || got != "http://127.0.0.1:3000" {
		t.Fatalf("本机调试源应被放行: got=%q err=%v", got, err)
	}
}

func TestSelectAsset(t *testing.T) {
	assets := []Asset{
		{Name: "mac-universal.zip", Platform: "darwin", Arch: "universal", InstallKind: "app_bundle"},
		{Name: "mac-arm64.dmg", Platform: "darwin", Arch: "arm64", InstallKind: "dmg"},
		{Name: "win-portable.zip", Platform: "windows", Arch: "amd64", InstallKind: "portable"},
		{Name: "win-setup.exe", Platform: "windows", Arch: "amd64", InstallKind: "installer"},
		{Name: "linux-deb.deb", Platform: "linux", Arch: "amd64", InstallKind: "deb"},
		{Name: "linux-appimage.AppImage", Platform: "linux", Arch: "amd64", InstallKind: "appimage"},
	}

	a := SelectAsset(assets, "windows", "amd64", "portable")
	if a == nil || a.Name != "win-portable.zip" {
		t.Fatalf("Windows portable 匹配错误: %+v", a)
	}
	a = SelectAsset(assets, "windows", "amd64", "installer")
	if a == nil || a.Name != "win-setup.exe" {
		t.Fatalf("Windows installer 匹配错误: %+v", a)
	}
	a = SelectAsset(assets, "darwin", "amd64", "app_bundle")
	if a == nil || a.Name != "mac-universal.zip" {
		t.Fatalf("macOS amd64 应回退到 universal app_bundle: %+v", a)
	}
	a = SelectAsset(assets, "linux", "amd64", "appimage")
	if a == nil || a.Name != "linux-appimage.AppImage" {
		t.Fatalf("Linux appimage 匹配错误: %+v", a)
	}
}

func TestCheckFallbackDownloadAndChecksum(t *testing.T) {
	tmpDir := t.TempDir()
	payload := []byte("fealdhord-mock-binary-payload-v0.2.0")
	sum := sha256.Sum256(payload)
	validSHA := hex.EncodeToString(sum[:])

	manifest := Manifest{
		SchemaVersion:  1,
		Channel:        ChannelAlpha,
		Version:        "0.2.0-alpha.1",
		Tag:            "v0.2.0-alpha.1",
		ReleaseChannel: ChannelAlpha,
		ReleaseURL:     "https://github.com/coolerks/Fealdhord/releases/tag/v0.2.0-alpha.1",
		Notes:          "新增软件更新",
		Assets: []Asset{
			{
				Name:        "Fealdhord-v0.2.0-alpha.1-windows-amd64-portable.zip",
				Platform:    "windows",
				Arch:        "amd64",
				Format:      "portable_zip",
				InstallKind: "portable",
				URL:         "https://downloads.example.test/pkg.zip",
				Size:        int64(len(payload)),
				SHA256:      validSHA,
			},
		},
	}
	manifestBytes, _ := json.Marshal(manifest)

	tampered := false
	client := &http.Client{
		Transport: roundTripFunc(func(req *http.Request) (*http.Response, error) {
			switch req.URL.String() {
			case "https://custom.example.test/updates/alpha.json":
				return &http.Response{
					StatusCode: http.StatusBadGateway,
					Body:       io.NopCloser(strings.NewReader("bad gateway")),
					Header:     make(http.Header),
				}, nil
			case "https://default.example.test/updates/alpha.json":
				return &http.Response{
					StatusCode: http.StatusOK,
					Body:       io.NopCloser(bytes.NewReader(manifestBytes)),
					Header:     make(http.Header),
				}, nil
			case "https://downloads.example.test/pkg.zip":
				body := payload
				if tampered {
					body = []byte("corrupted-bytes")
				}
				return &http.Response{
					StatusCode:    http.StatusOK,
					ContentLength: int64(len(body)),
					Body:          io.NopCloser(bytes.NewReader(body)),
					Header:        make(http.Header),
				}, nil
			default:
				return &http.Response{
					StatusCode: http.StatusNotFound,
					Body:       io.NopCloser(strings.NewReader("not found")),
					Header:     make(http.Header),
				}, nil
			}
		}),
	}

	svc := NewService(Options{
		ConfigDir:      filepath.Join(tmpDir, "cfg"),
		CacheDir:       filepath.Join(tmpDir, "cache"),
		CurrentVersion: "0.1.0-alpha.54",
		InstallKind:    "portable",
		DefaultBaseURL: "https://default.example.test",
		Platform:       "windows",
		Arch:           "amd64",
		HTTPClient:     client,
	})

	if _, err := svc.SaveConfig(context.Background(), UpdateInput{
		Channel:       ChannelAlpha,
		AutoCheck:     true,
		CustomBaseURL: "https://custom.example.test",
	}); err != nil {
		t.Fatalf("SaveConfig 失败: %v", err)
	}

	res, err := svc.Check(context.Background())
	if err != nil {
		t.Fatalf("Check 失败: %v", err)
	}
	if !res.HasUpdate || !res.FallbackUsed || res.LatestVersion != "0.2.0-alpha.1" || !res.CanSelfReplace {
		t.Fatalf("Check 结果异常: %+v", res)
	}

	// 验证篡改拦截
	tampered = true
	if _, err := svc.Download(context.Background()); err != ErrChecksumMismatch {
		t.Fatalf("篡改文件应返回 ErrChecksumMismatch，实际: %v", err)
	}

	// 验证正常下载与校验
	tampered = false
	dl, err := svc.Download(context.Background())
	if err != nil {
		t.Fatalf("Download 失败: %v", err)
	}
	if dl.SHA256 != validSHA || dl.Size != int64(len(payload)) {
		t.Fatalf("Download 结果异常: %+v", dl)
	}
	if _, err := os.Stat(dl.FilePath); err != nil {
		t.Fatalf("下载文件未落盘: %v", err)
	}

	// 验证忽略版本持久化
	cfg, err := svc.IgnoreVersion(context.Background(), "0.2.0-alpha.1")
	if err != nil || cfg.IgnoredVersion != "0.2.0-alpha.1" {
		t.Fatalf("IgnoreVersion 失败: %+v, %v", cfg, err)
	}
}
