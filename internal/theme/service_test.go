package theme

import (
	"archive/zip"
	"context"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"testing"
)

func TestBuiltinThemesCompleteAndReadable(t *testing.T) {
	svc := NewService("", Hooks{})
	defer svc.Close()

	list := svc.List()
	if len(list) != 10 {
		t.Fatalf("期望 10 套内置主题，实际 %d", len(list))
	}
	expected := []string{"default", "paper", "sage", "nord", "rose", "midnight", "ink", "amber", "celadon", "cinnabar"}
	for i, id := range expected {
		if list[i].Manifest.ID != id {
			t.Fatalf("第 %d 套主题期望 %s，实际 %s", i, id, list[i].Manifest.ID)
		}
		if !list[i].Builtin || !list[i].HasLight || !list[i].HasDark {
			t.Fatalf("内置主题 %s 缺少浅/深模式", id)
		}
		detail, err := svc.Get(id)
		if err != nil {
			t.Fatalf("读取内置主题 %s 失败: %v", id, err)
		}
		if err := ValidateCSS(detail.LightCSS); err != nil {
			t.Fatalf("内置主题 %s 浅色 CSS 无效: %v", id, err)
		}
		if err := ValidateCSS(detail.DarkCSS); err != nil {
			t.Fatalf("内置主题 %s 深色 CSS 无效: %v", id, err)
		}
		if warnings := CheckContrastWarnings(detail.LightCSS, detail.DarkCSS); len(warnings) > 0 {
			t.Fatalf("内置主题 %s 存在对比度告警: %v", id, warnings)
		}
	}
}

func TestValidateCSSAndURL(t *testing.T) {
	if err := ValidateURL("https://github.com/coolerks/Fealdhord"); err != nil {
		t.Fatalf("合法 https 链接应通过: %v", err)
	}
	if err := ValidateURL("http://example.com/blog"); err != nil {
		t.Fatalf("合法 http 链接应通过: %v", err)
	}
	if err := ValidateURL("javascript:alert(1)"); err == nil {
		t.Fatalf("javascript 协议应被拒绝")
	}

	badCSS := []string{
		`@import url("https://fonts.googleapis.com/css2");`,
		`:root { background: url("https://evil.test/a.png"); }`,
		`:root { background: url("//evil.test/a.png"); }`,
		`:root { background: url("data:image/png;base64,AAAA"); }`,
		`:root { background: url("../secret.png"); }`,
		`:root { background: url("./fonts/bad.exe"); }`,
	}
	for _, css := range badCSS {
		if err := ValidateCSS(css); err == nil {
			t.Fatalf("非法 CSS 应被拒绝: %s", css)
		}
	}

	goodCSS := `@font-face { font-family: "MyFont"; src: url("./fonts/MyFont.woff2") format("woff2"); } :root { --background: #fff; background-image: url("images/bg.png"); }`
	if err := ValidateCSS(goodCSS); err != nil {
		t.Fatalf("合法本地资源 CSS 应通过: %v", err)
	}
	rewritten := RewriteCSSAssetURLs("custom-one", "rev123", goodCSS)
	if !strings.Contains(rewritten, `/themes/custom-one/assets/fonts/MyFont.woff2?v=rev123`) {
		t.Fatalf("字体相对路径未正确重写: %s", rewritten)
	}
	if !strings.Contains(rewritten, `/themes/custom-one/assets/images/bg.png?v=rev123`) {
		t.Fatalf("图片相对路径未正确重写: %s", rewritten)
	}
}

func TestCustomThemeAssetsReadmeFallbackAndTransfer(t *testing.T) {
	dir := t.TempDir()
	var mu sync.Mutex
	activeLight := DefaultThemeID
	activeDark := DefaultThemeID
	activeAppearance := "system"
	var lastChanged ChangedEvent

	svc := NewService(dir, Hooks{
		GetActive: func(context.Context) (string, string, string, error) {
			mu.Lock()
			defer mu.Unlock()
			return activeLight, activeDark, activeAppearance, nil
		},
		SetActive: func(_ context.Context, l, d, a string) error {
			mu.Lock()
			defer mu.Unlock()
			activeLight, activeDark, activeAppearance = l, d, a
			return nil
		},
		OnChanged: func(evt ChangedEvent) {
			mu.Lock()
			defer mu.Unlock()
			lastChanged = evt
		},
	})
	defer svc.Close()

	// 1. 构造含自定义 readme、fonts/ 与 images/ 预览图的主题
	customDir := filepath.Join(dir, "my-forest")
	if err := os.MkdirAll(filepath.Join(customDir, "fonts"), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.MkdirAll(filepath.Join(customDir, "images"), 0o755); err != nil {
		t.Fatal(err)
	}
	manifest := `{
		"id": "my-forest",
		"name": "我的森林",
		"author": "Tester",
		"url": "https://example.com/forest",
		"readme": "INTRO.md",
		"previewImages": { "light": "images/light.png", "dark": "images/dark.png" }
	}`
	_ = os.WriteFile(filepath.Join(customDir, "manifest.json"), []byte(manifest), 0o644)
	_ = os.WriteFile(filepath.Join(customDir, "light.css"), []byte(`@font-face{font-family:F;src:url("./fonts/f.woff2")}:root{--background:#ffffff;--foreground:#111111;--primary:#225533;--primary-foreground:#ffffff;}`), 0o644)
	_ = os.WriteFile(filepath.Join(customDir, "dark.css"), []byte(`:root{--background:#111111;--foreground:#eeeeee;--primary:#88cc99;--primary-foreground:#111111;}`), 0o644)
	_ = os.WriteFile(filepath.Join(customDir, "INTRO.md"), []byte("# 我的森林\n\n![预览](./images/light.png)"), 0o644)
	_ = os.WriteFile(filepath.Join(customDir, "fonts", "f.woff2"), []byte("woff2data"), 0o644)
	_ = os.WriteFile(filepath.Join(customDir, "images", "light.png"), []byte("pnglight"), 0o644)
	_ = os.WriteFile(filepath.Join(customDir, "images", "dark.png"), []byte("pngdark"), 0o644)

	detail, err := svc.Get("my-forest")
	if err != nil {
		t.Fatalf("加载自定义主题失败: %v", err)
	}
	if detail.Summary.Manifest.URL != "https://example.com/forest" {
		t.Fatalf("url 解析错误: %s", detail.Summary.Manifest.URL)
	}
	if !detail.Summary.HasReadme || detail.Summary.ReadmePath != "INTRO.md" || !strings.Contains(detail.ReadmeMarkdown, "我的森林") {
		t.Fatalf("自定义 readme 解析失败")
	}
	if !strings.Contains(detail.Summary.PreviewImageURLs.Light, "/themes/my-forest/assets/images/light.png") ||
		!strings.Contains(detail.Summary.PreviewImageURLs.Dark, "/themes/my-forest/assets/images/dark.png") {
		t.Fatalf("浅/深预览图 URL 解析失败: %+v", detail.Summary.PreviewImageURLs)
	}

	// 2. 验证资产 HTTP 路由与路径穿越防护
	rec := httptest.NewRecorder()
	svc.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/themes/my-forest/assets/fonts/f.woff2", nil))
	if rec.Code != http.StatusOK || rec.Body.String() != "woff2data" || rec.Header().Get("Content-Type") != "font/woff2" {
		t.Fatalf("字体资产服务异常: code=%d ct=%s", rec.Code, rec.Header().Get("Content-Type"))
	}
	recBad := httptest.NewRecorder()
	svc.ServeHTTP(recBad, httptest.NewRequest(http.MethodGet, "/themes/my-forest/assets/../manifest.json", nil))
	if recBad.Code != http.StatusNotFound {
		t.Fatalf("路径穿越应返回 404，实际 %d", recBad.Code)
	}

	// 3. 应用主题并验证导出 -> 导入冲突 -> 另存副本
	if _, err := svc.Apply(context.Background(), "my-forest", "my-forest", "light", false); err != nil {
		t.Fatalf("应用主题失败: %v", err)
	}
	zipOut := filepath.Join(t.TempDir(), "my-forest.zip")
	if err := svc.ExportZip("my-forest", zipOut); err != nil {
		t.Fatalf("导出 ZIP 失败: %v", err)
	}
	conflictRes, err := svc.ImportZip(zipOut, "ask")
	if err != nil || !conflictRes.Conflict || conflictRes.ConflictID != "my-forest" {
		t.Fatalf("期望触发同 ID 冲突提示，实际 err=%v res=%+v", err, conflictRes)
	}
	copyRes, err := svc.ImportZip(zipOut, "copy")
	if err != nil || copyRes.Summary.Manifest.ID != "my-forest-2" {
		t.Fatalf("另存副本失败: err=%v res=%+v", err, copyRes)
	}

	// 4. 验证手动删除激活主题目录后的自动回退自愈
	if err := os.RemoveAll(customDir); err != nil {
		t.Fatal(err)
	}
	fbLight, fbDark := svc.EnsureActiveValid(context.Background(), "watch")
	if !fbLight || !fbDark {
		t.Fatalf("期望双模式触发自动回退，实际 light=%v dark=%v", fbLight, fbDark)
	}
	mu.Lock()
	if activeLight != DefaultThemeID || activeDark != DefaultThemeID || lastChanged.Reason != "fallback" {
		mu.Unlock()
		t.Fatalf("回退结果不符合预期: light=%s dark=%s event=%+v", activeLight, activeDark, lastChanged)
	}
	mu.Unlock()

	// 5. 验证单文件 CSS 导入
	cssFile := filepath.Join(t.TempDir(), "quick.css")
	_ = os.WriteFile(cssFile, []byte(`:root { --background: #101014; --foreground: #f0f0f5; }`), 0o644)
	cssSummary, err := svc.ImportCSS(cssFile, "快捷暗色", "dark", "User", "https://example.org")
	if err != nil {
		t.Fatalf("单文件 CSS 导入失败: %v", err)
	}
	if !cssSummary.HasDark || cssSummary.HasLight || cssSummary.Manifest.URL != "https://example.org" {
		t.Fatalf("单文件 CSS 导入结果异常: %+v", cssSummary)
	}

	// 6. 验证带外链的 ZIP 被拦截
	badZip := filepath.Join(t.TempDir(), "bad.zip")
	zf, _ := os.Create(badZip)
	zw := zip.NewWriter(zf)
	w1, _ := zw.Create("wrap/manifest.json")
	_, _ = w1.Write([]byte(`{"id":"bad-remote","name":"Bad"}`))
	w2, _ := zw.Create("wrap/light.css")
	_, _ = w2.Write([]byte(`@import url("https://cdn.example.com/x.css");`))
	_ = zw.Close()
	_ = zf.Close()
	if _, err := svc.ImportZip(badZip, "overwrite"); err == nil {
		t.Fatalf("含外部 @import 的 ZIP 应被拒绝")
	}
}
