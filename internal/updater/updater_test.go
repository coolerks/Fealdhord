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

func TestAutoDownloadCacheReuseAndNewerVersion(t *testing.T) {
	tmpDir := t.TempDir()
	cfgDir := filepath.Join(tmpDir, "cfg")
	cacheDir := filepath.Join(tmpDir, "cache")

	// 模拟旧版配置文件（缺少 auto_download 字段），读取后应默认开启 auto_download
	if err := os.MkdirAll(cfgDir, 0o755); err != nil {
		t.Fatalf("创建配置目录失败: %v", err)
	}
	legacyJSON := `{"channel":"alpha","auto_check":true,"custom_base_url":""}`
	if err := os.WriteFile(filepath.Join(cfgDir, configFileName), []byte(legacyJSON), 0o600); err != nil {
		t.Fatalf("写入旧配置失败: %v", err)
	}

	payloadV1 := []byte("fealdhord-payload-v0.2.0-alpha.1")
	sumV1 := sha256.Sum256(payloadV1)
	shaV1 := hex.EncodeToString(sumV1[:])

	payloadV2 := []byte("fealdhord-payload-v0.2.0-alpha.2-newer")
	sumV2 := sha256.Sum256(payloadV2)
	shaV2 := hex.EncodeToString(sumV2[:])

	currentManifest := Manifest{
		SchemaVersion:  1,
		Channel:        ChannelAlpha,
		Version:        "0.2.0-alpha.1",
		Tag:            "v0.2.0-alpha.1",
		ReleaseChannel: ChannelAlpha,
		ReleaseURL:     "https://github.com/coolerks/Fealdhord/releases/tag/v0.2.0-alpha.1",
		Notes:          "版本 1",
		Assets: []Asset{
			{
				Name:        "Fealdhord-v0.2.0-alpha.1-windows-amd64-portable.zip",
				Platform:    "windows",
				Arch:        "amd64",
				Format:      "portable_zip",
				InstallKind: "portable",
				URL:         "https://downloads.example.test/v1.zip",
				Size:        int64(len(payloadV1)),
				SHA256:      shaV1,
			},
		},
	}

	downloadHits := 0
	client := &http.Client{
		Transport: roundTripFunc(func(req *http.Request) (*http.Response, error) {
			switch req.URL.String() {
			case "https://default.example.test/updates/alpha.json":
				raw, _ := json.Marshal(currentManifest)
				return &http.Response{
					StatusCode: http.StatusOK,
					Body:       io.NopCloser(bytes.NewReader(raw)),
					Header:     make(http.Header),
				}, nil
			case "https://downloads.example.test/v1.zip":
				downloadHits++
				return &http.Response{
					StatusCode:    http.StatusOK,
					ContentLength: int64(len(payloadV1)),
					Body:          io.NopCloser(bytes.NewReader(payloadV1)),
					Header:        make(http.Header),
				}, nil
			case "https://downloads.example.test/v2.zip":
				downloadHits++
				return &http.Response{
					StatusCode:    http.StatusOK,
					ContentLength: int64(len(payloadV2)),
					Body:          io.NopCloser(bytes.NewReader(payloadV2)),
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

	newSvc := func(curVer string) *Service {
		return NewService(Options{
			ConfigDir:      cfgDir,
			CacheDir:       cacheDir,
			CurrentVersion: curVer,
			InstallKind:    "portable",
			DefaultBaseURL: "https://default.example.test",
			Platform:       "windows",
			Arch:           "amd64",
			HTTPClient:     client,
		})
	}

	// 1. 首次启动：旧配置默认开启自动下载，应下载 v1 一次
	svc1 := newSvc("0.1.0-alpha.60")
	cfg1, err := svc1.GetConfig(context.Background())
	if err != nil || !cfg1.AutoDownload {
		t.Fatalf("旧配置缺少 auto_download 字段时应默认开启: cfg=%+v err=%v", cfg1, err)
	}
	svc1.RunBackgroundCheck(context.Background())
	if downloadHits != 1 {
		t.Fatalf("首次后台检查应下载 1 次，实际: %d", downloadHits)
	}
	st1 := svc1.GetStatus(context.Background())
	if st1.Progress.Phase != "ready" || st1.Progress.Version != "0.2.0-alpha.1" {
		t.Fatalf("首次下载后应处于 ready，实际: %+v", st1.Progress)
	}
	cachedV1Path := st1.Config.DownloadedPath
	if cachedV1Path == "" {
		t.Fatal("应持久化 DownloadedPath")
	}

	// 2. 模拟用户点“暂不更新”并重启软件：同版本直接复用缓存，不再重复下载
	svc2 := newSvc("0.1.0-alpha.60")
	svc2.RunBackgroundCheck(context.Background())
	if downloadHits != 1 {
		t.Fatalf("重启后同版本应复用已校验缓存，不应重复下载，实际下载次数: %d", downloadHits)
	}
	st2 := svc2.GetStatus(context.Background())
	if st2.Progress.Phase != "ready" || st2.Progress.Version != "0.2.0-alpha.1" {
		t.Fatalf("复用缓存后应保持 ready，实际: %+v", st2.Progress)
	}

	// 3. 远端发布更新的 v2：应重新下载 v2 并清理旧的 v1 缓存
	currentManifest.Version = "0.2.0-alpha.2"
	currentManifest.Tag = "v0.2.0-alpha.2"
	currentManifest.Assets[0].Name = "Fealdhord-v0.2.0-alpha.2-windows-amd64-portable.zip"
	currentManifest.Assets[0].URL = "https://downloads.example.test/v2.zip"
	currentManifest.Assets[0].Size = int64(len(payloadV2))
	currentManifest.Assets[0].SHA256 = shaV2

	svc2.RunBackgroundCheck(context.Background())
	if downloadHits != 2 {
		t.Fatalf("发现比缓存更新的版本时应重新下载，实际下载次数: %d", downloadHits)
	}
	st2New := svc2.GetStatus(context.Background())
	if st2New.Config.DownloadedVersion != "0.2.0-alpha.2" || st2New.Progress.Phase != "ready" {
		t.Fatalf("应更新为 v2 缓存并就绪，实际: %+v / %+v", st2New.Config, st2New.Progress)
	}
	if _, err := os.Stat(cachedV1Path); !os.IsNotExist(err) {
		t.Fatalf("旧版本缓存文件应被清理，但仍存在: %s", cachedV1Path)
	}
	cachedV2Path := st2New.Config.DownloadedPath

	// 4. 用户升级到 v2 后重启：过期缓存自动清理
	svc3 := newSvc("0.2.0-alpha.2")
	cfg3, err := svc3.GetConfig(context.Background())
	if err != nil {
		t.Fatalf("GetConfig 失败: %v", err)
	}
	if cfg3.DownloadedVersion != "" {
		t.Fatalf("升级后应清空已下载缓存记录，实际: %q", cfg3.DownloadedVersion)
	}
	if _, err := os.Stat(cachedV2Path); !os.IsNotExist(err) {
		t.Fatalf("升级后旧缓存文件应被清理: %s", cachedV2Path)
	}
}

func TestAutoDownloadDisabledOnlyNotifies(t *testing.T) {
	tmpDir := t.TempDir()
	payload := []byte("fealdhord-payload-v0.3.0")
	sum := sha256.Sum256(payload)

	manifest := Manifest{
		SchemaVersion:  1,
		Channel:        ChannelAlpha,
		Version:        "0.3.0-alpha.1",
		Tag:            "v0.3.0-alpha.1",
		ReleaseChannel: ChannelAlpha,
		Assets: []Asset{
			{
				Name:        "Fealdhord-v0.3.0-alpha.1-windows-amd64-portable.zip",
				Platform:    "windows",
				Arch:        "amd64",
				Format:      "portable_zip",
				InstallKind: "portable",
				URL:         "https://downloads.example.test/v3.zip",
				Size:        int64(len(payload)),
				SHA256:      hex.EncodeToString(sum[:]),
			},
		},
	}
	manifestBytes, _ := json.Marshal(manifest)

	downloadHits := 0
	client := &http.Client{
		Transport: roundTripFunc(func(req *http.Request) (*http.Response, error) {
			if req.URL.String() == "https://default.example.test/updates/alpha.json" {
				return &http.Response{
					StatusCode: http.StatusOK,
					Body:       io.NopCloser(bytes.NewReader(manifestBytes)),
					Header:     make(http.Header),
				}, nil
			}
			downloadHits++
			return &http.Response{
				StatusCode: http.StatusOK,
				Body:       io.NopCloser(bytes.NewReader(payload)),
				Header:     make(http.Header),
			}, nil
		}),
	}

	svc := NewService(Options{
		ConfigDir:      filepath.Join(tmpDir, "cfg"),
		CacheDir:       filepath.Join(tmpDir, "cache"),
		CurrentVersion: "0.1.0-alpha.60",
		InstallKind:    "portable",
		DefaultBaseURL: "https://default.example.test",
		Platform:       "windows",
		Arch:           "amd64",
		HTTPClient:     client,
	})

	if _, err := svc.SaveConfig(context.Background(), UpdateInput{
		Channel:      ChannelAlpha,
		AutoCheck:    true,
		AutoDownload: false,
	}); err != nil {
		t.Fatalf("SaveConfig 失败: %v", err)
	}

	svc.RunBackgroundCheck(context.Background())
	if downloadHits != 0 {
		t.Fatalf("关闭自动下载时不应触发下载，实际: %d", downloadHits)
	}
	st := svc.GetStatus(context.Background())
	if st.Progress.Phase != "available" {
		t.Fatalf("关闭自动下载发现新版本后应处于 available，实际: %+v", st.Progress)
	}
}

func TestApplyRechecksDownloadedPackage(t *testing.T) {
	ctx := context.Background()
	payload := []byte("valid")
	sum := sha256.Sum256(payload)
	expected := hex.EncodeToString(sum[:])
	for _, tc := range []struct {
		name, content string
		valid         bool
	}{
		{"完好", "valid", true}, {"同长度损坏", "wrong", false}, {"缺失", "", false}, {"不可读的目录", "", false},
	} {
		t.Run(tc.name, func(t *testing.T) {
			dir := t.TempDir()
			svc := NewService(Options{ConfigDir: dir, CacheDir: dir, CurrentVersion: "1.0.0", HTTPClient: &http.Client{Transport: roundTripFunc(func(*http.Request) (*http.Response, error) {
				return &http.Response{StatusCode: 200, Body: io.NopCloser(bytes.NewReader(payload)), ContentLength: int64(len(payload))}, nil
			})}})
			svc.lastCheck = &CheckResult{HasUpdate: true, LatestVersion: "2.0.0", Asset: &Asset{Name: "update.zip", URL: "https://example.org/update.zip", SHA256: expected, Size: int64(len(payload))}}
			calls := 0
			svc.install = func(context.Context, string, string, func()) (ApplyResult, error) { calls++; return ApplyResult{}, nil }
			dl, err := svc.Download(ctx)
			if err != nil {
				t.Fatal(err)
			}
			if !tc.valid {
				if err := os.Remove(dl.FilePath); err != nil {
					t.Fatal(err)
				}
				if tc.content != "" {
					err = os.WriteFile(dl.FilePath, []byte(tc.content), 0600)
				} else if tc.name == "不可读的目录" {
					err = os.Mkdir(dl.FilePath, 0700)
				}
				if err != nil {
					t.Fatal(err)
				}
			}
			_, err = svc.Apply(ctx)
			if tc.valid {
				if err != nil || calls != 1 {
					t.Fatalf("有效包安装次数 %d，错误 %v", calls, err)
				}
				return
			}
			st := svc.GetStatus(ctx)
			if err == nil || !strings.Contains(err.Error(), "重新下载") || calls != 0 || st.Progress.Phase != "error" || st.Config.DownloadedPath != "" || svc.downloadedPath != "" {
				t.Fatalf("失效包未正确拦截: %v, calls=%d, %+v", err, calls, st)
			}
		})
	}
}
