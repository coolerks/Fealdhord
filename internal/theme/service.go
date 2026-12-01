package theme

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"log/slog"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"
	"unicode/utf8"

	"github.com/fsnotify/fsnotify"
)

type Hooks struct {
	GetActive func(ctx context.Context) (lightID, darkID, appearance string, err error)
	SetActive func(ctx context.Context, lightID, darkID, appearance string) error
	OnChanged func(ChangedEvent)
	OnApplied func(AppliedEvent)
}

type Service struct {
	dir   string
	hooks Hooks

	mu      sync.RWMutex
	watcher *fsnotify.Watcher
	stopCh  chan struct{}
	closed  bool
}

func NewService(dir string, hooks Hooks) *Service {
	s := &Service{
		dir:    dir,
		hooks:  hooks,
		stopCh: make(chan struct{}),
	}
	if dir != "" {
		if err := os.MkdirAll(dir, 0o755); err != nil {
			slog.Error("创建主题目录失败", "component", "theme", "dir", dir, "error", err)
		} else {
			s.startWatcher()
		}
	}
	return s
}

func (s *Service) Dir() string {
	return s.dir
}

func (s *Service) Close() {
	s.mu.Lock()
	if s.closed {
		s.mu.Unlock()
		return
	}
	s.closed = true
	close(s.stopCh)
	w := s.watcher
	s.watcher = nil
	s.mu.Unlock()
	if w != nil {
		_ = w.Close()
	}
}

func (s *Service) startWatcher() {
	w, err := fsnotify.NewWatcher()
	if err != nil {
		slog.Error("初始化主题目录监听失败", "component", "theme", "dir", s.dir, "error", err)
		return
	}
	if err := w.Add(s.dir); err != nil {
		slog.Error("监听主题根目录失败", "component", "theme", "dir", s.dir, "error", err)
		_ = w.Close()
		return
	}
	s.watchSubdirs(w)
	s.mu.Lock()
	s.watcher = w
	s.mu.Unlock()
	go s.watchLoop(w)
}

func (s *Service) watchSubdirs(w *fsnotify.Watcher) {
	entries, err := os.ReadDir(s.dir)
	if err != nil {
		return
	}
	for _, entry := range entries {
		if entry.IsDir() && ValidThemeID(entry.Name()) {
			_ = w.Add(filepath.Join(s.dir, entry.Name()))
		}
	}
}

func (s *Service) watchLoop(w *fsnotify.Watcher) {
	var timer *time.Timer
	var timerC <-chan time.Time
	reset := func() {
		if timer == nil {
			timer = time.NewTimer(200 * time.Millisecond)
			timerC = timer.C
		} else {
			if !timer.Stop() {
				select {
				case <-timer.C:
				default:
				}
			}
			timer.Reset(200 * time.Millisecond)
		}
	}
	for {
		select {
		case <-s.stopCh:
			if timer != nil {
				timer.Stop()
			}
			return
		case event, ok := <-w.Events:
			if !ok {
				return
			}
			if event.Op&(fsnotify.Create|fsnotify.Write|fsnotify.Remove|fsnotify.Rename) != 0 {
				if event.Op&fsnotify.Create != 0 {
					if info, err := os.Stat(event.Name); err == nil && info.IsDir() {
						if filepath.Dir(event.Name) == s.dir && ValidThemeID(filepath.Base(event.Name)) {
							_ = w.Add(event.Name)
						}
					}
				}
				reset()
			}
		case err, ok := <-w.Errors:
			if !ok {
				return
			}
			slog.Warn("主题目录监听异常", "component", "theme", "error", err)
		case <-timerC:
			timerC = nil
			timer = nil
			s.watchSubdirs(w)
			slog.Debug("检测到主题目录变更，执行校验与热更新", "component", "theme", "dir", s.dir)
			s.EnsureActiveValid(context.Background(), "watch")
		}
	}
}

// EnsureActiveValid 检查当前激活主题是否有效；若目录被删除或文件缺失则自动回退默认主题。
func (s *Service) EnsureActiveValid(ctx context.Context, reason string) (fallbackLight, fallbackDark bool) {
	if s.hooks.GetActive == nil {
		if s.hooks.OnChanged != nil {
			s.hooks.OnChanged(ChangedEvent{Reason: reason})
		}
		return false, false
	}
	lightID, darkID, appearance, err := s.hooks.GetActive(ctx)
	if err != nil {
		slog.Warn("读取当前激活主题失败", "component", "theme", "error", err)
		return false, false
	}
	nextLight, nextDark := lightID, darkID
	if lightID != "" && lightID != DefaultThemeID && !s.hasValidMode(lightID, "light") {
		nextLight = DefaultThemeID
		fallbackLight = true
	}
	if darkID != "" && darkID != DefaultThemeID && !s.hasValidMode(darkID, "dark") {
		nextDark = DefaultThemeID
		fallbackDark = true
	}
	if fallbackLight || fallbackDark {
		slog.Warn("当前激活主题已缺失或损坏，自动回退默认主题",
			"component", "theme",
			"prev_light", lightID,
			"prev_dark", darkID,
			"fallback_light", fallbackLight,
			"fallback_dark", fallbackDark,
		)
		if s.hooks.SetActive != nil {
			if err := s.hooks.SetActive(ctx, nextLight, nextDark, appearance); err != nil {
				slog.Error("回退默认主题写入偏好失败", "component", "theme", "error", err)
			}
		}
		if s.hooks.OnChanged != nil {
			s.hooks.OnChanged(ChangedEvent{
				Reason:        "fallback",
				FallbackLight: fallbackLight,
				FallbackDark:  fallbackDark,
			})
		}
		return fallbackLight, fallbackDark
	}
	if s.hooks.OnChanged != nil {
		s.hooks.OnChanged(ChangedEvent{Reason: reason})
	}
	return false, false
}

func (s *Service) hasValidMode(id, mode string) bool {
	if id == "" || id == DefaultThemeID {
		return true
	}
	detail, err := s.Get(id)
	if err != nil {
		return false
	}
	if mode == "light" {
		return detail.Summary.HasLight
	}
	return detail.Summary.HasDark
}

func (s *Service) List() []Summary {
	out := make([]Summary, 0, len(builtinThemes)+8)
	for _, b := range builtinThemes {
		out = append(out, builtinSummary(b))
	}
	if s.dir == "" {
		return out
	}
	entries, err := os.ReadDir(s.dir)
	if err != nil {
		return out
	}
	var custom []Summary
	for _, entry := range entries {
		if !entry.IsDir() {
			continue
		}
		id := entry.Name()
		if !ValidThemeID(id) || IsBuiltin(id) {
			continue
		}
		detail, err := s.loadCustom(id)
		if err != nil {
			slog.Warn("跳过无效自定义主题", "component", "theme", "theme_id", id, "error", err)
			continue
		}
		custom = append(custom, detail.Summary)
	}
	sort.Slice(custom, func(i, j int) bool {
		return custom[i].Manifest.Name < custom[j].Manifest.Name
	})
	return append(out, custom...)
}

func builtinSummary(b builtinTheme) Summary {
	return Summary{
		Manifest:   b.Manifest,
		Builtin:    true,
		Source:     "builtin",
		HasLight:   true,
		HasDark:    true,
		HasReadme:  strings.TrimSpace(b.Readme) != "",
		ReadmePath: "README.md",
		Revision:   b.Revision,
	}
}

func (s *Service) Get(id string) (Detail, error) {
	if !ValidThemeID(id) {
		return Detail{}, errors.New("主题 ID 无效。")
	}
	if b, ok := findBuiltin(id); ok {
		return Detail{
			Summary:        builtinSummary(b),
			LightCSS:       b.LightCSS,
			DarkCSS:        b.DarkCSS,
			ReadmeMarkdown: b.Readme,
		}, nil
	}
	return s.loadCustom(id)
}

func (s *Service) ActiveCSS(ctx context.Context) (ActiveCSS, error) {
	lightID, darkID := DefaultThemeID, DefaultThemeID
	if s.hooks.GetActive != nil {
		l, d, _, err := s.hooks.GetActive(ctx)
		if err == nil {
			if l != "" {
				lightID = l
			}
			if d != "" {
				darkID = d
			}
		}
	}
	res := ActiveCSS{LightThemeID: lightID, DarkThemeID: darkID}
	if lightID != DefaultThemeID {
		detail, err := s.Get(lightID)
		if err != nil || !detail.Summary.HasLight {
			s.EnsureActiveValid(ctx, "fallback")
			res.LightThemeID = DefaultThemeID
		} else {
			res.LightCSS = detail.LightCSS
			res.LightCodeTheme = detail.Summary.Manifest.CodeTheme.Light
			res.LightRevision = detail.Summary.Revision
		}
	}
	if darkID != DefaultThemeID {
		detail, err := s.Get(darkID)
		if err != nil || !detail.Summary.HasDark {
			s.EnsureActiveValid(ctx, "fallback")
			res.DarkThemeID = DefaultThemeID
		} else {
			res.DarkCSS = detail.DarkCSS
			res.DarkCodeTheme = detail.Summary.Manifest.CodeTheme.Dark
			res.DarkRevision = detail.Summary.Revision
		}
	}
	return res, nil
}

func (s *Service) loadCustom(id string) (Detail, error) {
	if s.dir == "" {
		return Detail{}, os.ErrNotExist
	}
	themeDir := filepath.Join(s.dir, id)
	info, err := os.Lstat(themeDir)
	if err != nil {
		return Detail{}, err
	}
	if !info.IsDir() || info.Mode()&os.ModeSymlink != 0 {
		return Detail{}, errors.New("主题目录无效。")
	}
	manifestBytes, err := readLimitedFile(filepath.Join(themeDir, "manifest.json"), MaxReadmeBytes)
	if err != nil {
		return Detail{}, fmt.Errorf("无法读取 manifest.json：%w", err)
	}
	var manifest Manifest
	if err := json.Unmarshal(manifestBytes, &manifest); err != nil {
		return Detail{}, fmt.Errorf("manifest.json 格式无效：%w", err)
	}
	if manifest.ID == "" {
		manifest.ID = id
	}
	if manifest.ID != id {
		manifest.ID = id
	}
	if err := ValidateManifest(&manifest); err != nil {
		return Detail{}, err
	}

	lightRaw, hasLight, err := readOptionalCSS(filepath.Join(themeDir, "light.css"))
	if err != nil {
		return Detail{}, fmt.Errorf("浅色样式校验失败：%w", err)
	}
	darkRaw, hasDark, err := readOptionalCSS(filepath.Join(themeDir, "dark.css"))
	if err != nil {
		return Detail{}, fmt.Errorf("深色样式校验失败：%w", err)
	}
	if !hasLight && !hasDark {
		return Detail{}, errors.New("主题必须至少包含 light.css 或 dark.css。")
	}

	modes := make([]string, 0, 2)
	if hasLight {
		modes = append(modes, "light")
	}
	if hasDark {
		modes = append(modes, "dark")
	}
	manifest.Modes = modes

	if manifest.Preview.Light == (PreviewPalette{}) && hasLight {
		manifest.Preview.Light = ExtractPreviewPalette(lightRaw)
	}
	if manifest.Preview.Dark == (PreviewPalette{}) && hasDark {
		manifest.Preview.Dark = ExtractPreviewPalette(darkRaw)
	}

	readmePath, readmeText := loadReadme(themeDir, manifest.Readme)
	fonts, images := listThemeAssets(themeDir)

	hash := sha256.New()
	hash.Write(manifestBytes)
	hash.Write([]byte(lightRaw))
	hash.Write([]byte(darkRaw))
	hash.Write([]byte(readmeText))
	for _, f := range fonts {
		hash.Write([]byte(f))
	}
	for _, img := range images {
		hash.Write([]byte(img))
	}
	revision := hex.EncodeToString(hash.Sum(nil)[:6])

	lightCSS := RewriteCSSAssetURLs(id, revision, lightRaw)
	darkCSS := RewriteCSSAssetURLs(id, revision, darkRaw)

	previewURLs := ModePair{}
	if manifest.PreviewImages.Light != "" {
		if cleaned, err := CleanRelativePath(manifest.PreviewImages.Light); err == nil && IsAllowedImage(cleaned) && fileExistsNoSymlink(themeDir, cleaned) {
			previewURLs.Light = AssetURL(id, cleaned, revision)
		}
	}
	if manifest.PreviewImages.Dark != "" {
		if cleaned, err := CleanRelativePath(manifest.PreviewImages.Dark); err == nil && IsAllowedImage(cleaned) && fileExistsNoSymlink(themeDir, cleaned) {
			previewURLs.Dark = AssetURL(id, cleaned, revision)
		}
	}

	source := manifest.Source
	if source != "ai" && source != "user" {
		source = "user"
	}
	manifest.Source = source

	return Detail{
		Summary: Summary{
			Manifest:         manifest,
			Builtin:          false,
			Source:           source,
			HasLight:         hasLight,
			HasDark:          hasDark,
			HasReadme:        readmeText != "",
			ReadmePath:       readmePath,
			PreviewImageURLs: previewURLs,
			Fonts:            fonts,
			Images:           images,
			Revision:         revision,
		},
		LightCSS:       lightCSS,
		DarkCSS:        darkCSS,
		ReadmeMarkdown: readmeText,
	}, nil
}

func readOptionalCSS(filePath string) (string, bool, error) {
	info, err := os.Lstat(filePath)
	if err != nil {
		if errors.Is(err, os.ErrNotExist) {
			return "", false, nil
		}
		return "", false, err
	}
	if !info.Mode().IsRegular() {
		return "", false, errors.New("样式文件无效。")
	}
	raw, err := readLimitedFile(filePath, MaxCSSBytes)
	if err != nil {
		return "", false, err
	}
	text := strings.TrimPrefix(string(raw), "\uFEFF")
	if err := ValidateCSS(text); err != nil {
		return "", false, err
	}
	return text, true, nil
}

func loadReadme(themeDir, configured string) (string, string) {
	candidates := []string{}
	if strings.TrimSpace(configured) != "" {
		if cleaned, err := CleanRelativePath(configured); err == nil {
			candidates = append(candidates, cleaned)
		}
	} else {
		candidates = append(candidates, "README.md", "readme.md")
	}
	for _, rel := range candidates {
		if !fileExistsNoSymlink(themeDir, rel) {
			continue
		}
		data, err := readLimitedFile(filepath.Join(themeDir, filepath.FromSlash(rel)), MaxReadmeBytes)
		if err != nil || !utf8.Valid(data) {
			continue
		}
		return rel, strings.TrimPrefix(string(data), "\uFEFF")
	}
	return "", ""
}

func listThemeAssets(themeDir string) (fonts []string, images []string) {
	_ = filepath.WalkDir(themeDir, func(p string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() || d.Type()&os.ModeSymlink != 0 {
			return nil
		}
		rel, err := filepath.Rel(themeDir, p)
		if err != nil {
			return nil
		}
		slash := filepath.ToSlash(rel)
		if IsAllowedFont(slash) {
			fonts = append(fonts, slash)
		} else if IsAllowedImage(slash) {
			images = append(images, slash)
		}
		return nil
	})
	sort.Strings(fonts)
	sort.Strings(images)
	return fonts, images
}

func fileExistsNoSymlink(rootDir, relSlash string) bool {
	parts := strings.Split(relSlash, "/")
	cur := rootDir
	for _, part := range parts {
		cur = filepath.Join(cur, part)
		info, err := os.Lstat(cur)
		if err != nil || info.Mode()&os.ModeSymlink != 0 {
			return false
		}
	}
	info, err := os.Lstat(cur)
	return err == nil && info.Mode().IsRegular()
}

func readLimitedFile(filePath string, maxBytes int64) ([]byte, error) {
	info, err := os.Lstat(filePath)
	if err != nil {
		return nil, err
	}
	if !info.Mode().IsRegular() {
		return nil, errors.New("不是常规文件。")
	}
	if info.Size() > maxBytes {
		return nil, fmt.Errorf("文件超出大小限制（最大 %d KiB）。", maxBytes>>10)
	}
	return os.ReadFile(filePath)
}

// Save 创建或更新自定义主题，保留既有 fonts/ 与 images/ 资源目录。
func (s *Service) Save(input SaveInput) (SaveResult, error) {
	if s.dir == "" {
		return SaveResult{}, errors.New("主题目录未初始化。")
	}
	id := strings.TrimSpace(input.ID)
	if !ValidThemeID(id) {
		return SaveResult{}, errors.New("主题 ID 必须由小写字母、数字和短横线组成（1–64 字符）。")
	}
	if IsBuiltin(id) {
		return SaveResult{}, errors.New("内置主题为只读，请使用其他主题 ID。")
	}
	lightCSS := strings.TrimSpace(input.LightCSS)
	darkCSS := strings.TrimSpace(input.DarkCSS)
	if lightCSS == "" && darkCSS == "" {
		return SaveResult{}, errors.New("请至少提供浅色样式（light.css）或深色样式（dark.css）。")
	}
	if lightCSS != "" {
		if err := ValidateCSS(lightCSS); err != nil {
			return SaveResult{}, fmt.Errorf("浅色样式校验失败：%w", err)
		}
	}
	if darkCSS != "" {
		if err := ValidateCSS(darkCSS); err != nil {
			return SaveResult{}, fmt.Errorf("深色样式校验失败：%w", err)
		}
	}

	themeDir := filepath.Join(s.dir, id)
	var existing Manifest
	if raw, err := os.ReadFile(filepath.Join(themeDir, "manifest.json")); err == nil {
		_ = json.Unmarshal(raw, &existing)
	}

	manifest := existing
	manifest.ID = id
	manifest.Name = strings.TrimSpace(input.Name)
	if manifest.Name == "" {
		manifest.Name = existing.Name
	}
	manifest.Description = strings.TrimSpace(input.Description)
	if input.Author != "" {
		manifest.Author = strings.TrimSpace(input.Author)
	} else if manifest.Author == "" {
		if input.Source == "ai" {
			manifest.Author = "AI"
		} else {
			manifest.Author = "自定义"
		}
	}
	manifest.URL = strings.TrimSpace(input.URL)
	if input.Version != "" {
		manifest.Version = strings.TrimSpace(input.Version)
	} else if manifest.Version == "" {
		manifest.Version = "1.0.0"
	}
	if input.Source == "ai" || input.Source == "user" {
		manifest.Source = input.Source
	} else if manifest.Source == "" {
		manifest.Source = "user"
	}
	if input.CodeTheme.Light != "" {
		manifest.CodeTheme.Light = input.CodeTheme.Light
	}
	if input.CodeTheme.Dark != "" {
		manifest.CodeTheme.Dark = input.CodeTheme.Dark
	}
	manifest.Modes = nil
	if lightCSS != "" {
		manifest.Modes = append(manifest.Modes, "light")
		manifest.Preview.Light = ExtractPreviewPalette(lightCSS)
	} else {
		manifest.Preview.Light = PreviewPalette{}
	}
	if darkCSS != "" {
		manifest.Modes = append(manifest.Modes, "dark")
		manifest.Preview.Dark = ExtractPreviewPalette(darkCSS)
	} else {
		manifest.Preview.Dark = PreviewPalette{}
	}
	if strings.TrimSpace(input.Readme) != "" && manifest.Readme == "" {
		manifest.Readme = "README.md"
	}

	if err := ValidateManifest(&manifest); err != nil {
		return SaveResult{}, err
	}

	if err := os.MkdirAll(themeDir, 0o755); err != nil {
		return SaveResult{}, fmt.Errorf("创建主题目录失败：%w", err)
	}
	manifestBytes, err := json.MarshalIndent(manifest, "", "  ")
	if err != nil {
		return SaveResult{}, err
	}
	if err := os.WriteFile(filepath.Join(themeDir, "manifest.json"), manifestBytes, 0o644); err != nil {
		return SaveResult{}, err
	}
	if lightCSS != "" {
		if err := os.WriteFile(filepath.Join(themeDir, "light.css"), []byte(lightCSS+"\n"), 0o644); err != nil {
			return SaveResult{}, err
		}
	} else {
		_ = os.Remove(filepath.Join(themeDir, "light.css"))
	}
	if darkCSS != "" {
		if err := os.WriteFile(filepath.Join(themeDir, "dark.css"), []byte(darkCSS+"\n"), 0o644); err != nil {
			return SaveResult{}, err
		}
	} else {
		_ = os.Remove(filepath.Join(themeDir, "dark.css"))
	}
	if strings.TrimSpace(input.Readme) != "" {
		readmeRel := manifest.Readme
		if readmeRel == "" {
			readmeRel = "README.md"
		}
		if cleaned, err := CleanRelativePath(readmeRel); err == nil {
			target := filepath.Join(themeDir, filepath.FromSlash(cleaned))
			_ = os.MkdirAll(filepath.Dir(target), 0o755)
			_ = os.WriteFile(target, []byte(input.Readme), 0o644)
		}
	}

	detail, err := s.loadCustom(id)
	if err != nil {
		return SaveResult{}, err
	}
	warnings := CheckContrastWarnings(lightCSS, darkCSS)
	slog.Info("已保存自定义主题", "component", "theme", "theme_id", id, "source", manifest.Source, "modes", manifest.Modes)
	if s.hooks.OnChanged != nil {
		s.hooks.OnChanged(ChangedEvent{Reason: "save", ThemeID: id})
	}
	return SaveResult{Summary: detail.Summary, Warnings: warnings}, nil
}

// Delete 删除自定义主题；若该主题正处于激活状态，自动回退至默认主题。
func (s *Service) Delete(ctx context.Context, id string) error {
	if !ValidThemeID(id) {
		return errors.New("主题 ID 无效。")
	}
	if IsBuiltin(id) {
		return errors.New("内置主题不可删除。")
	}
	if s.dir == "" {
		return errors.New("主题目录未初始化。")
	}
	themeDir := filepath.Join(s.dir, id)
	if _, err := os.Lstat(themeDir); err != nil {
		if errors.Is(err, os.ErrNotExist) {
			return errors.New("主题不存在。")
		}
		return err
	}
	if err := os.RemoveAll(themeDir); err != nil {
		slog.Error("删除自定义主题失败", "component", "theme", "theme_id", id, "error", err)
		return err
	}
	slog.Info("已删除自定义主题", "component", "theme", "theme_id", id)
	s.EnsureActiveValid(ctx, "delete")
	return nil
}

// Apply 切换激活主题与可选外观模式（light/dark/system），持久化并推送事件。
func (s *Service) Apply(ctx context.Context, lightThemeID, darkThemeID, appearance string, byAI bool) (AppliedEvent, error) {
	if s.hooks.GetActive == nil || s.hooks.SetActive == nil {
		return AppliedEvent{}, errors.New("主题偏好服务未就绪。")
	}
	prevLight, prevDark, prevAppearance, err := s.hooks.GetActive(ctx)
	if err != nil {
		return AppliedEvent{}, err
	}
	nextLight := prevLight
	nextDark := prevDark
	nextAppearance := prevAppearance

	if lightThemeID != "" {
		if lightThemeID != DefaultThemeID && !s.hasValidMode(lightThemeID, "light") {
			return AppliedEvent{}, fmt.Errorf("主题 %s 不存在或不包含浅色样式（light.css）。", lightThemeID)
		}
		nextLight = lightThemeID
	}
	if darkThemeID != "" {
		if darkThemeID != DefaultThemeID && !s.hasValidMode(darkThemeID, "dark") {
			return AppliedEvent{}, fmt.Errorf("主题 %s 不存在或不包含深色样式（dark.css）。", darkThemeID)
		}
		nextDark = darkThemeID
	}
	if appearance != "" {
		if appearance != "light" && appearance != "dark" && appearance != "system" {
			return AppliedEvent{}, errors.New("外观模式无效，仅支持 light、dark 或 system。")
		}
		nextAppearance = appearance
	}
	if err := s.hooks.SetActive(ctx, nextLight, nextDark, nextAppearance); err != nil {
		return AppliedEvent{}, err
	}

	appliedName := ""
	targetID := lightThemeID
	if targetID == "" {
		targetID = darkThemeID
	}
	if targetID != "" {
		if d, err := s.Get(targetID); err == nil {
			appliedName = d.Summary.Manifest.Name
		}
	}
	evt := AppliedEvent{
		LightThemeID:     nextLight,
		DarkThemeID:      nextDark,
		Appearance:       nextAppearance,
		PrevLightThemeID: prevLight,
		PrevDarkThemeID:  prevDark,
		PrevAppearance:   prevAppearance,
		ByAI:             byAI,
		AppliedThemeName: appliedName,
	}
	slog.Info("已应用主题配置", "component", "theme", "light_theme", nextLight, "dark_theme", nextDark, "appearance", nextAppearance, "by_ai", byAI)
	if s.hooks.OnApplied != nil {
		s.hooks.OnApplied(evt)
	}
	if s.hooks.OnChanged != nil {
		s.hooks.OnChanged(ChangedEvent{Reason: "apply", ThemeID: targetID})
	}
	return evt, nil
}

// ResetToDefault 一键恢复浅色和深色主题为默认主题。
func (s *Service) ResetToDefault(ctx context.Context) error {
	_, err := s.Apply(ctx, DefaultThemeID, DefaultThemeID, "", false)
	return err
}

// ServeHTTP 托管主题包内的离线字体与图片资源：GET /themes/<theme-id>/assets/<relative-path>
func (s *Service) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet && r.Method != http.MethodHead {
		http.Error(w, "Method Not Allowed", http.StatusMethodNotAllowed)
		return
	}
	rawPath := strings.TrimPrefix(r.URL.Path, "/themes/")
	rawPath = strings.TrimPrefix(rawPath, "/")
	parts := strings.SplitN(rawPath, "/", 3)
	if len(parts) != 3 || parts[1] != "assets" {
		http.NotFound(w, r)
		return
	}
	themeID, err := url.PathUnescape(parts[0])
	if err != nil || !ValidThemeID(themeID) || IsBuiltin(themeID) {
		http.NotFound(w, r)
		return
	}
	relUnescaped, err := url.PathUnescape(parts[2])
	if err != nil {
		http.NotFound(w, r)
		return
	}
	cleaned, err := CleanRelativePath(relUnescaped)
	if err != nil {
		http.NotFound(w, r)
		return
	}
	contentType, ok := AssetContentType(cleaned)
	if !ok {
		http.NotFound(w, r)
		return
	}
	if s.dir == "" {
		http.NotFound(w, r)
		return
	}
	themeDir := filepath.Join(s.dir, themeID)
	if !fileExistsNoSymlink(themeDir, cleaned) {
		http.NotFound(w, r)
		return
	}
	fullPath := filepath.Join(themeDir, filepath.FromSlash(cleaned))
	maxSize := int64(MaxImageBytes)
	if IsAllowedFont(cleaned) {
		maxSize = MaxFontBytes
	}
	data, err := readLimitedFile(fullPath, maxSize)
	if err != nil {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Content-Type", contentType)
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Cache-Control", "public, max-age=3600")
	if r.Method == http.MethodHead {
		w.WriteHeader(http.StatusOK)
		return
	}
	_, _ = w.Write(data)
}
