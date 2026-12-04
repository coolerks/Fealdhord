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
	expected := make([]string, 0, len(builtinThemeOrder)+1)
	expected = append(expected, DefaultThemeID)
	for _, slug := range builtinThemeOrder {
		expected = append(expected, builtinIDPrefix+slug)
	}
	if len(list) != len(expected) {
		t.Fatalf("期望 %d 套内置主题，实际 %d", len(expected), len(list))
	}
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
		editable, err := svc.GetEditable(id)
		if err != nil {
			t.Fatalf("读取内置主题源码 %s 失败: %v", id, err)
		}
		if err := ValidateCSS(editable.LightCSS); err != nil {
			t.Fatalf("内置主题 %s 浅色 CSS 无效: %v", id, err)
		}
		if err := ValidateCSS(editable.DarkCSS); err != nil {
			t.Fatalf("内置主题 %s 深色 CSS 无效: %v", id, err)
		}
		if id != DefaultThemeID {
			if !strings.Contains(detail.LightCSS, "--titlebar-bg") || !strings.Contains(detail.DarkCSS, "--titlebar-bg") {
				t.Fatalf("内置主题 %s 缺少跨平台顶栏样式变量 --titlebar-bg", id)
			}
			if !strings.Contains(detail.LightCSS, ".article-card") || !strings.Contains(detail.DarkCSS, ".article-card") {
				t.Fatalf("内置主题 %s 缺少组件级样式定制", id)
			}
		}
		if warnings := CheckContrastWarnings(detail.LightCSS, detail.DarkCSS); len(warnings) > 0 {
			t.Fatalf("内置主题 %s 存在对比度告警: %v", id, warnings)
		}
	}
}

func TestBuiltinTextureURLsServeTheCorrectAssets(t *testing.T) {
	dir := t.TempDir()
	const textureName = "xuan-leaves-light.svg"
	customTexture := filepath.Join(dir, "sujian", "images", textureName)
	if err := os.MkdirAll(filepath.Dir(customTexture), 0o755); err != nil {
		t.Fatal(err)
	}
	const customSVG = `<svg xmlns="http://www.w3.org/2000/svg"><title>自定义纹理</title></svg>`
	if err := os.WriteFile(customTexture, []byte(customSVG), 0o600); err != nil {
		t.Fatal(err)
	}
	svc := NewService(dir, Hooks{})
	defer svc.Close()
	api := NewAPI(svc, DesktopCallbacks{})

	for _, preset := range []struct {
		id, light, dark string
	}{
		{"builtin:sujian", "images/" + textureName, "images/xuan-leaves-dark.svg"},
		{"builtin:paper-craft", "images/cotton-paper.svg", "images/cotton-paper.svg"},
	} {
		t.Run(preset.id, func(t *testing.T) {
			detail, err := svc.Get(preset.id)
			if err != nil {
				t.Fatal(err)
			}
			for _, mode := range []struct{ css, rel string }{{detail.LightCSS, preset.light}, {detail.DarkCSS, preset.dark}} {
				url := AssetURL(preset.id, mode.rel, detail.Summary.Revision)
				if !strings.Contains(mode.css, `url("`+url+`")`) {
					t.Fatalf("主题样式未引用离线纹理 %s", url)
				}
				for _, method := range []string{http.MethodGet, http.MethodHead} {
					response := httptest.NewRecorder()
					api.ServeHTTP(response, httptest.NewRequest(method, url, nil))
					if response.Code != http.StatusOK || response.Header().Get("Content-Type") != "image/svg+xml" ||
						!strings.Contains(response.Header().Get("Content-Security-Policy"), "sandbox") {
						t.Fatalf("%s %s 未返回受限的 SVG 响应：%d，%v", method, url, response.Code, response.Header())
					}
					body := response.Body.String()
					if method == http.MethodGet && (!strings.Contains(body, "<svg") || body == customSVG) ||
						method == http.MethodHead && body != "" {
						t.Fatalf("%s %s 返回了错误的资源内容", method, url)
					}
				}
			}
		})
	}

	response := httptest.NewRecorder()
	api.ServeHTTP(response, httptest.NewRequest(http.MethodGet, AssetURL("sujian", "images/"+textureName, ""), nil))
	if response.Code != http.StatusOK || response.Body.String() != customSVG {
		t.Fatalf("同名自定义目录未返回自己的纹理：%d", response.Code)
	}
	for _, id := range []string{"builtin:missing", "paper-craft"} {
		response := httptest.NewRecorder()
		api.ServeHTTP(response, httptest.NewRequest(http.MethodGet, AssetURL(id, "images/cotton-paper.svg", ""), nil))
		if response.Code != http.StatusNotFound {
			t.Fatalf("未注册的资源路径未返回 404：%s，%d", id, response.Code)
		}
	}
}

func TestThemePreviewPaletteExposesOnlyResourceFreePaint(t *testing.T) {
	dir := t.TempDir()
	themeDir := filepath.Join(dir, "palette")
	if err := os.Mkdir(themeDir, 0o755); err != nil {
		t.Fatal(err)
	}
	manifest := `{"id":"palette","name":"色板","preview":{"light":{"titlebar":"url(images/banner.png)","foreground":"var(--foreground)","radius":"8px"},"dark":{"titlebar":"linear-gradient(90deg, #222, rgb(50 60 70 / 80%))","foreground":"#f8f9fa"}}}`
	for name, content := range map[string]string{
		"manifest.json": manifest,
		"light.css":     ":root { --background: #fff; }",
		"dark.css":      ":root { --background: #222; }",
	} {
		if err := os.WriteFile(filepath.Join(themeDir, name), []byte(content), 0o600); err != nil {
			t.Fatal(err)
		}
	}
	svc := NewService(dir, Hooks{})
	defer svc.Close()
	themes := svc.List()
	palette := themes[len(themes)-1].Manifest.Preview
	if palette.Light.Titlebar != "" || palette.Light.Foreground != "" || palette.Light.Radius != "8px" {
		t.Fatalf("浅色色板未正确过滤: %+v", palette.Light)
	}
	if palette.Dark.Titlebar != "linear-gradient(90deg, #222, rgb(50 60 70 / 80%))" || palette.Dark.Foreground != "#f8f9fa" {
		t.Fatalf("深色色板丢失有效样式: %+v", palette.Dark)
	}
}

func TestFallbackUsesLatestActiveThemeIDs(t *testing.T) {
	for _, currentLight := range []string{"missing-theme", "builtin:editorial"} {
		t.Run(currentLight, func(t *testing.T) {
			light, dark := currentLight, "builtin:terminal"
			svc := &Service{dir: t.TempDir(), hooks: Hooks{
				GetActive: func(context.Context) (string, string, string, error) {
					return "missing-theme", "builtin:brutalist", "system", nil
				},
				UpdateThemes: func(_ context.Context, update UpdateActiveThemes) error {
					newLight, newDark := update(light, dark)
					if newLight != "" {
						light = newLight
					}
					if newDark != "" {
						dark = newDark
					}
					return nil
				},
			}}
			lightReset, darkReset := svc.EnsureActiveValid(t.Context(), "test")
			wantReset := currentLight == "missing-theme"
			wantLight := currentLight
			if wantReset {
				wantLight = DefaultThemeID
			}
			if lightReset != wantReset || darkReset || light != wantLight || dark != "builtin:terminal" {
				t.Fatalf("themes [%q %q], resets [%t %t]", light, dark, lightReset, darkReset)
			}
		})
	}
}

func TestBuiltinUpgradeKeepsCustomIDsAndMigratesPresetBindings(t *testing.T) {
	light, dark := "editorial", "terminal"
	svc := NewService("", Hooks{
		GetActive: func(context.Context) (string, string, string, error) { return light, dark, "system", nil },
		UpdateThemes: func(_ context.Context, update UpdateActiveThemes) error {
			nextLight, nextDark := update(light, dark)
			if nextLight != "" {
				light = nextLight
			}
			if nextDark != "" {
				dark = nextDark
			}
			return nil
		},
	})
	defer svc.Close()
	svc.dir = t.TempDir()
	if _, err := svc.Save(SaveInput{ID: light, Name: "自定义刊物", LightCSS: ":root { --background: #fff; }"}); err != nil {
		t.Fatal(err)
	}
	svc.UpgradeBuiltinBindings(t.Context())
	svc.UpgradeBuiltinBindings(t.Context())
	active, err := svc.ActiveCSS(t.Context())
	if err != nil || active.LightThemeID != "editorial" || active.DarkThemeID != "builtin:terminal" || active.DarkCSS == "" {
		t.Fatalf("主题升级结果不正确: %+v, %v", active, err)
	}
	custom, err := svc.Get(active.LightThemeID)
	if err != nil || custom.Summary.Builtin || custom.Summary.Manifest.Name != "自定义刊物" {
		t.Fatalf("自定义主题未保留: %+v, %v", custom.Summary, err)
	}
	archive := filepath.Join(t.TempDir(), "editorial.zip")
	if err := svc.ExportZip("builtin:editorial", archive); err != nil {
		t.Fatal(err)
	}
	result, err := svc.ImportZip(archive, "copy")
	if err != nil || result.Summary.Manifest.ID != "editorial-2" || result.Summary.Builtin {
		t.Fatalf("内置主题导出后未能另存为自定义主题: %+v, %v", result, err)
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
	parsed, err := parseThemeCSS(goodCSS)
	if err != nil {
		t.Fatal(err)
	}
	rewritten := parsed.render("custom-one", "rev123")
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
		UpdateThemes: func(_ context.Context, update UpdateActiveThemes) error {
			mu.Lock()
			defer mu.Unlock()
			light, dark := update(activeLight, activeDark)
			if light != "" {
				activeLight = light
			}
			if dark != "" {
				activeDark = dark
			}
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
	if err := os.WriteFile(filepath.Join(customDir, "images", "100%cover.png"), []byte("png percent"), 0o644); err != nil {
		t.Fatal(err)
	}
	route := httptest.NewRequest(http.MethodGet, "/my-forest/assets/images/100%25cover.png", nil)
	route.URL.Path = strings.TrimPrefix(route.URL.Path, "/")
	recRoute := httptest.NewRecorder()
	NewAPI(svc, DesktopCallbacks{}).ServeHTTP(recRoute, route)
	if recRoute.Code != http.StatusOK || recRoute.Body.String() != "png percent" {
		t.Fatalf("Wails 去除路由前缀后的图片读取失败: %d %s", recRoute.Code, recRoute.Body)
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

func TestThemeCSSRewritesLocalResourcesAndPreservesText(t *testing.T) {
	const input = `@layer theme {
		:root { --illustration: image-set("images/first%20image.png" 1x, url(images/second.png) 2x); }
		.demo { content: "url(images/example.png)"; filter: url("#outline"); }
	}
	@font-face { font-family: "Local"; src: url("fonts/Local\20 Regular.woff2") format("woff2"); }`
	css, err := parseThemeCSS(input)
	if err != nil {
		t.Fatal(err)
	}
	output := css.render("example", "rev")
	for _, want := range []string{
		`url("/themes/example/assets/images/first%20image.png?v=rev")`,
		`url("/themes/example/assets/images/second.png?v=rev")`,
		`url("/themes/example/assets/fonts/Local%20Regular.woff2?v=rev")`,
		`content: "url(images/example.png)"`,
		`filter: url("#outline")`,
	} {
		if !strings.Contains(output, want) {
			t.Errorf("缺少 %q，实际样式为 %s", want, output)
		}
	}
	if err := ValidateCSS(`.demo { background-image: image-set(var(--illustration) 1x); }`); err == nil {
		t.Fatal("图片地址须在校验时能够确定")
	}
}

func TestOverwriteThemeValidatesPackageBeforeReplacing(t *testing.T) {
	svc := NewService(t.TempDir(), Hooks{})
	t.Cleanup(svc.Close)
	id := "test-paper"
	const oldCSS = `:root { --background: #fff; }`
	if _, err := svc.Save(SaveInput{ID: id, Name: "原主题", LightCSS: oldCSS}); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(svc.Dir(), id, "cover.png"), []byte("original asset"), 0o644); err != nil {
		t.Fatal(err)
	}
	archive := func(files map[string]string) string {
		t.Helper()
		filename := filepath.Join(t.TempDir(), "theme.zip")
		file, err := os.Create(filename)
		if err != nil {
			t.Fatal(err)
		}
		writer := zip.NewWriter(file)
		for name, contents := range files {
			entry, err := writer.Create(name)
			if err != nil {
				t.Fatal(err)
			}
			if _, err := entry.Write([]byte(contents)); err != nil {
				t.Fatal(err)
			}
		}
		if err := writer.Close(); err != nil {
			t.Fatal(err)
		}
		if err := file.Close(); err != nil {
			t.Fatal(err)
		}
		return filename
	}

	const manifest = `{"id":"test-paper","name":"新主题"}`
	if _, err := svc.ImportZip(archive(map[string]string{"manifest.json": manifest}), "overwrite"); err == nil {
		t.Fatal("缺少样式的主题不应发布")
	}
	original, err := svc.Get(id)
	if err != nil || original.LightCSS != oldCSS || original.Summary.Manifest.Name != "原主题" {
		t.Fatalf("覆盖失败后原主题不可用: %+v, %v", original, err)
	}
	if got, err := os.ReadFile(filepath.Join(svc.Dir(), id, "cover.png")); err != nil || string(got) != "original asset" {
		t.Fatalf("覆盖失败后原资源不可用: %q, %v", got, err)
	}
	const newCSS = `:root { --background: #f5f2ec; }`
	result, err := svc.ImportZip(archive(map[string]string{"manifest.json": manifest, "light.css": newCSS, "cover.png": "new asset"}), "overwrite")
	if err != nil || result.Summary.Manifest.ID != id || result.Summary.Manifest.Name != "新主题" {
		t.Fatalf("覆盖结果错误: %+v, %v", result, err)
	}
	detail, err := svc.Get(id)
	if err != nil || detail.LightCSS != newCSS {
		t.Fatalf("未读取到新版样式: %+v, %v", detail, err)
	}
}

func TestPublishThemeDirectoryRestoresOriginalOnRenameFailure(t *testing.T) {
	dir := t.TempDir()
	root, err := os.OpenRoot(dir)
	if err != nil {
		t.Fatal(err)
	}
	defer root.Close()
	if err := root.Mkdir("paper-local", 0o755); err != nil {
		t.Fatal(err)
	}
	if err := root.WriteFile("paper-local/manifest.json", []byte("original"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := publishThemeDir(root, ".missing-stage", "paper-local", true); err == nil {
		t.Fatal("缺失暂存目录的替换应失败")
	}
	data, err := root.ReadFile("paper-local/manifest.json")
	if err != nil || string(data) != "original" {
		t.Fatalf("替换失败后未恢复原目录: %q, %v", data, err)
	}
}

func TestThemeStorageRejectsLinkedRootsAndResources(t *testing.T) {
	base := t.TempDir()
	other := t.TempDir()
	target := filepath.Join(other, "sample.png")
	if err := os.WriteFile(target, []byte("test fixture"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.Symlink(other, filepath.Join(base, "linked-theme")); err != nil {
		t.Skipf("无法创建测试符号链接: %v", err)
	}
	svc := NewService(base, Hooks{})
	t.Cleanup(svc.Close)
	if _, err := svc.readAsset("linked-theme", "sample.png"); err == nil {
		t.Fatal("链接目录不能成为主题根")
	}
	input := SaveInput{ID: "local-theme", Name: "本地主题", LightCSS: `:root { --background: #fff; }`}
	if _, err := svc.Save(input); err != nil {
		t.Fatal(err)
	}
	if err := os.Symlink(target, filepath.Join(base, input.ID, "sample.png")); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.readAsset(input.ID, "sample.png"); err == nil {
		t.Fatal("链接文件不能成为主题资源")
	}
	if _, err := svc.Save(input); err == nil {
		t.Fatal("保存不应复制链接文件")
	}
	if _, err := svc.Get(input.ID); err != nil {
		t.Fatalf("保存失败后原主题不可用: %v", err)
	}
	got, err := os.ReadFile(target)
	if err != nil || string(got) != "test fixture" {
		t.Fatalf("主题目录外测试文件被修改: %q, %v", got, err)
	}
}
