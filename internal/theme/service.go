package theme

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"log/slog"
	"net/http"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"
	"unicode/utf8"

	"github.com/fsnotify/fsnotify"
)

// UpdateActiveThemes receives the current theme IDs on every settings write attempt.
// An empty result leaves that mode's preference unchanged.
type UpdateActiveThemes func(lightID, darkID string) (nextLightID, nextDarkID string)

type Hooks struct {
	GetActive    func(ctx context.Context) (lightID, darkID, appearance string, err error)
	SetActive    func(ctx context.Context, lightID, darkID, appearance string) error
	UpdateThemes func(ctx context.Context, update UpdateActiveThemes) error
	OnChanged    func(ChangedEvent)
	OnApplied    func(AppliedEvent)
}

type Service struct {
	dir   string
	hooks Hooks

	files   sync.RWMutex
	mu      sync.Mutex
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
			s.recoverThemeBackups()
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
	lightID, darkID, _, err := s.hooks.GetActive(ctx)
	if err != nil {
		slog.Warn("读取当前激活主题失败", "component", "theme", "error", err)
		return false, false
	}
	var missingLight, missingDark string
	if !s.hasValidMode(lightID, "light") {
		missingLight = lightID
	}
	if !s.hasValidMode(darkID, "dark") {
		missingDark = darkID
	}
	if (missingLight != "" || missingDark != "") && s.hooks.UpdateThemes != nil {
		err = s.hooks.UpdateThemes(ctx, func(currentLight, currentDark string) (nextLight, nextDark string) {
			fallbackLight = missingLight != "" && currentLight == missingLight
			fallbackDark = missingDark != "" && currentDark == missingDark
			if fallbackLight {
				nextLight = DefaultThemeID
			}
			if fallbackDark {
				nextDark = DefaultThemeID
			}
			return nextLight, nextDark
		})
		if err != nil {
			fallbackLight, fallbackDark = false, false
			slog.ErrorContext(ctx, "回退默认主题写入偏好失败", "component", "theme", "error", err)
		}
	}
	if fallbackLight || fallbackDark {
		slog.WarnContext(ctx, "当前激活主题已缺失或损坏，自动回退默认主题",
			"component", "theme",
			"prev_light", lightID,
			"prev_dark", darkID,
			"fallback_light", fallbackLight,
			"fallback_dark", fallbackDark,
		)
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

// UpgradeBuiltinBindings rewrites selections saved with unqualified preset IDs.
// An existing custom directory always owns its unqualified ID.
func (s *Service) UpgradeBuiltinBindings(ctx context.Context) {
	if s.hooks.UpdateThemes == nil {
		return
	}
	s.files.RLock()
	defer s.files.RUnlock()
	root, err := s.openBase()
	if err != nil {
		return
	}
	defer root.Close()
	upgrade := func(id string) string {
		qualifiedID := builtinIDPrefix + id
		if !IsBuiltin(qualifiedID) {
			return ""
		}
		if _, err := root.Lstat(id); !errors.Is(err, fs.ErrNotExist) {
			return ""
		}
		return qualifiedID
	}
	var light, dark string
	if err := s.hooks.UpdateThemes(ctx, func(currentLight, currentDark string) (string, string) {
		light, dark = upgrade(currentLight), upgrade(currentDark)
		return light, dark
	}); err != nil {
		slog.ErrorContext(ctx, "迁移内置主题绑定失败", "component", "theme", "error", err)
	} else if light != "" || dark != "" {
		slog.InfoContext(ctx, "已迁移内置主题绑定", "component", "theme", "light_theme", light, "dark_theme", dark)
	}
}

func (s *Service) List() []Summary {
	out := make([]Summary, 0, len(builtinThemes)+8)
	for _, b := range builtinThemes {
		out = append(out, builtinSummary(b))
	}
	s.files.RLock()
	defer s.files.RUnlock()
	root, err := s.openBase()
	if err != nil {
		return out
	}
	defer root.Close()
	entries, err := fs.ReadDir(root.FS(), ".")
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
		detail, err := loadCustom(root, id)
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
	if b, ok := findBuiltin(id); ok {
		return Detail{
			Summary:        builtinSummary(b),
			LightCSS:       b.LightCSS,
			DarkCSS:        b.DarkCSS,
			ReadmeMarkdown: b.Readme,
			sourceCSS:      ModePair{Light: b.SourceLightCSS, Dark: b.SourceDarkCSS},
		}, nil
	}
	if !ValidThemeID(id) {
		return Detail{}, errors.New("主题 ID 无效。")
	}
	s.files.RLock()
	defer s.files.RUnlock()
	root, err := s.openBase()
	if err != nil {
		return Detail{}, err
	}
	defer root.Close()
	return loadCustom(root, id)
}

// GetEditable returns the source that can be passed back to Save.
func (s *Service) GetEditable(id string) (Detail, error) {
	detail, err := s.Get(id)
	detail.LightCSS = detail.sourceCSS.Light
	detail.DarkCSS = detail.sourceCSS.Dark
	return detail, err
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
			res.DarkThemeID = DefaultThemeID
		} else {
			res.DarkCSS = detail.DarkCSS
			res.DarkCodeTheme = detail.Summary.Manifest.CodeTheme.Dark
			res.DarkRevision = detail.Summary.Revision
		}
	}
	if res.LightThemeID != lightID || res.DarkThemeID != darkID {
		s.EnsureActiveValid(ctx, "check")
	}
	return res, nil
}

func loadCustom(root *os.Root, id string) (Detail, error) {
	dir, err := openChildDirectory(root, id, false)
	if err != nil {
		return Detail{}, err
	}
	defer dir.Close()
	return loadThemeDirectory(dir, id)
}

func loadThemeDirectory(dir *os.Root, id string) (Detail, error) {
	manifestBytes, err := readThemeFile(dir, "manifest.json", MaxReadmeBytes)
	if err != nil {
		return Detail{}, fmt.Errorf("无法读取 manifest.json：%w", err)
	}
	var manifest Manifest
	if err := json.Unmarshal(manifestBytes, &manifest); err != nil {
		return Detail{}, fmt.Errorf("manifest.json 格式无效：%w", err)
	}
	manifest.ID = id
	if err := ValidateManifest(&manifest); err != nil {
		return Detail{}, err
	}

	lightRaw, light, hasLight, err := readOptionalCSS(dir, "light.css")
	if err != nil {
		return Detail{}, fmt.Errorf("浅色样式校验失败：%w", err)
	}
	darkRaw, dark, hasDark, err := readOptionalCSS(dir, "dark.css")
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
	manifest.Preview.Light = sanitizePreviewPalette(manifest.Preview.Light)
	manifest.Preview.Dark = sanitizePreviewPalette(manifest.Preview.Dark)

	readmePath, readmeText := loadReadme(dir, manifest.Readme)

	hash := sha256.New()
	hash.Write(manifestBytes)
	hash.Write([]byte(lightRaw))
	hash.Write([]byte(darkRaw))
	hash.Write([]byte(readmeText))
	fonts, images := listThemeAssets(dir, hash)
	revision := hex.EncodeToString(hash.Sum(nil)[:6])

	lightCSS := light.render(id, revision)
	darkCSS := dark.render(id, revision)

	previewURLs := ModePair{}
	if manifest.PreviewImages.Light != "" {
		if cleaned, err := CleanRelativePath(manifest.PreviewImages.Light); err == nil && IsAllowedImage(cleaned) && themeFileExists(dir, cleaned) {
			previewURLs.Light = AssetURL(id, cleaned, revision)
		}
	}
	if manifest.PreviewImages.Dark != "" {
		if cleaned, err := CleanRelativePath(manifest.PreviewImages.Dark); err == nil && IsAllowedImage(cleaned) && themeFileExists(dir, cleaned) {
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
		sourceCSS:      ModePair{Light: lightRaw, Dark: darkRaw},
	}, nil
}

func readOptionalCSS(dir *os.Root, name string) (string, themeCSS, bool, error) {
	raw, err := readThemeFile(dir, name, MaxCSSBytes)
	if errors.Is(err, os.ErrNotExist) {
		return "", themeCSS{}, false, nil
	}
	if err != nil {
		return "", themeCSS{}, false, err
	}
	text := strings.TrimPrefix(string(raw), "\uFEFF")
	parsed, err := parseThemeCSS(text)
	return text, parsed, err == nil, err
}

func loadReadme(dir *os.Root, configured string) (string, string) {
	candidates := []string{}
	if strings.TrimSpace(configured) != "" {
		if cleaned, err := CleanRelativePath(configured); err == nil {
			candidates = append(candidates, cleaned)
		}
	} else {
		candidates = append(candidates, "README.md", "readme.md")
	}
	for _, rel := range candidates {
		data, err := readThemeFile(dir, rel, MaxReadmeBytes)
		if err != nil || !utf8.Valid(data) {
			continue
		}
		return rel, strings.TrimPrefix(string(data), "\uFEFF")
	}
	return "", ""
}

func listThemeAssets(dir *os.Root, revision io.Writer) (fonts []string, images []string) {
	_ = fs.WalkDir(dir.FS(), ".", func(rel string, entry fs.DirEntry, err error) error {
		if err != nil || !entry.Type().IsRegular() {
			return nil
		}
		if IsAllowedFont(rel) {
			fonts = append(fonts, rel)
		} else if IsAllowedImage(rel) {
			images = append(images, rel)
		} else {
			return nil
		}
		if info, err := entry.Info(); err == nil {
			fmt.Fprintf(revision, "%s\x00%d\x00%d\x00", rel, info.Size(), info.ModTime().UnixNano())
		}
		return nil
	})
	return fonts, images
}

func themeFileExists(dir *os.Root, rel string) bool {
	file, err := openThemeFile(dir, rel)
	if err != nil {
		return false
	}
	file.Close()
	return true
}

// Save 创建或更新自定义主题，保留既有 fonts/ 与 images/ 资源目录。
func (s *Service) Save(input SaveInput) (SaveResult, error) {
	id := strings.TrimSpace(input.ID)
	s.files.Lock()
	result, err := s.save(input, id)
	s.files.Unlock()
	if err != nil {
		slog.Warn("保存主题失败", "component", "theme", "theme_id", id, "error", err)
		return SaveResult{}, err
	}
	manifest := result.Summary.Manifest
	slog.Info("已保存自定义主题", "component", "theme", "theme_id", id, "source", manifest.Source, "modes", manifest.Modes)
	if s.hooks.OnChanged != nil {
		s.hooks.OnChanged(ChangedEvent{Reason: "save", ThemeID: id})
	}
	return result, nil
}

func (s *Service) save(input SaveInput, id string) (SaveResult, error) {
	if s.dir == "" {
		return SaveResult{}, errors.New("主题目录未初始化。")
	}
	if IsBuiltin(id) {
		return SaveResult{}, errors.New("内置主题为只读，请使用其他主题 ID。")
	}
	if !ValidThemeID(id) {
		return SaveResult{}, errors.New("主题 ID 必须由小写字母、数字和短横线组成（1–64 字符）。")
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

	if len(input.Readme) > MaxReadmeBytes || !utf8.ValidString(input.Readme) {
		return SaveResult{}, errors.New("主题说明必须是有效的 UTF-8 文本，且不超过 512 KiB。")
	}
	root, err := s.openBase()
	if err != nil {
		return SaveResult{}, err
	}
	defer root.Close()
	staged, err := temporaryThemeDir(root, ".stage-")
	if err != nil {
		return SaveResult{}, err
	}
	defer root.RemoveAll(staged)
	dir, err := openChildDirectory(root, staged, false)
	if err != nil {
		return SaveResult{}, err
	}
	defer dir.Close()

	var existing Manifest
	prior, err := openChildDirectory(root, id, false)
	overwrite := err == nil
	if overwrite {
		defer prior.Close()
		if err := copyThemeFiles(prior, dir); err != nil {
			return SaveResult{}, err
		}
		raw, err := readThemeFile(dir, "manifest.json", MaxReadmeBytes)
		if err == nil {
			_ = json.Unmarshal(raw, &existing)
		} else if !errors.Is(err, os.ErrNotExist) {
			return SaveResult{}, err
		}
		if err := prior.Close(); err != nil {
			return SaveResult{}, err
		}
	} else if !errors.Is(err, os.ErrNotExist) {
		return SaveResult{}, err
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

	manifestBytes, err := json.MarshalIndent(manifest, "", "  ")
	if err != nil {
		return SaveResult{}, err
	}
	if err := writeThemeFile(dir, "manifest.json", manifestBytes); err != nil {
		return SaveResult{}, err
	}
	for _, mode := range []struct{ file, css string }{{"light.css", lightCSS}, {"dark.css", darkCSS}} {
		if mode.css != "" {
			if err := writeThemeFile(dir, mode.file, []byte(mode.css)); err != nil {
				return SaveResult{}, err
			}
		} else if err := dir.Remove(mode.file); err != nil && !errors.Is(err, os.ErrNotExist) {
			return SaveResult{}, err
		}
	}
	if strings.TrimSpace(input.Readme) != "" {
		rel, err := CleanRelativePath(manifest.Readme)
		if err != nil {
			return SaveResult{}, err
		}
		if err := writeThemeFile(dir, rel, []byte(input.Readme)); err != nil {
			return SaveResult{}, err
		}
	}

	detail, err := loadThemeDirectory(dir, id)
	if closeErr := dir.Close(); err == nil {
		err = closeErr
	}
	if err != nil {
		return SaveResult{}, err
	}
	if err := publishThemeDir(root, staged, id, overwrite); err != nil {
		return SaveResult{}, err
	}
	return SaveResult{Summary: detail.Summary, Warnings: CheckContrastWarnings(lightCSS, darkCSS)}, nil
}

// Delete 删除自定义主题；若该主题正处于激活状态，自动回退至默认主题。
func (s *Service) Delete(ctx context.Context, id string) error {
	if IsBuiltin(id) {
		return errors.New("内置主题不可删除。")
	}
	if !ValidThemeID(id) {
		return errors.New("主题 ID 无效。")
	}
	if s.dir == "" {
		return errors.New("主题目录未初始化。")
	}
	s.files.Lock()
	err := s.delete(id)
	s.files.Unlock()
	if err != nil {
		slog.Warn("删除自定义主题失败", "component", "theme", "theme_id", id, "error", err)
		return err
	}
	slog.Info("已删除自定义主题", "component", "theme", "theme_id", id)
	s.EnsureActiveValid(ctx, "delete")
	return nil
}

func (s *Service) delete(id string) error {
	root, err := s.openBase()
	if err != nil {
		return err
	}
	defer root.Close()
	if _, err := root.Lstat(id); err != nil {
		if errors.Is(err, os.ErrNotExist) {
			return errors.New("主题不存在。")
		}
		return err
	}
	return root.RemoveAll(id)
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
	rawPath, ok := strings.CutPrefix(r.URL.Path, "/themes/")
	if !ok {
		http.NotFound(w, r)
		return
	}
	parts := strings.SplitN(rawPath, "/", 3)
	if len(parts) != 3 || parts[1] != "assets" {
		http.NotFound(w, r)
		return
	}
	id := parts[0]
	builtin, isBuiltin := findBuiltin(id)
	if !isBuiltin && !ValidThemeID(id) {
		http.NotFound(w, r)
		return
	}
	cleaned, err := CleanRelativePath(parts[2])
	if err != nil {
		http.NotFound(w, r)
		return
	}
	contentType, ok := AssetContentType(cleaned)
	if !ok {
		http.NotFound(w, r)
		return
	}
	var data []byte
	if isBuiltin {
		var exists bool
		data, exists = builtin.Assets[cleaned]
		if !exists {
			http.NotFound(w, r)
			return
		}
	} else {
		data, err = s.readAsset(id, cleaned)
		if err != nil {
			http.NotFound(w, r)
			return
		}
	}
	if contentType == "image/svg+xml" {
		w.Header().Set("Content-Security-Policy", "sandbox; default-src 'none'; style-src 'unsafe-inline'")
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

func (s *Service) readAsset(id, rel string) ([]byte, error) {
	s.files.RLock()
	defer s.files.RUnlock()
	root, err := s.openBase()
	if err != nil {
		return nil, err
	}
	defer root.Close()
	theme, err := openChildDirectory(root, id, false)
	if err != nil {
		return nil, err
	}
	defer theme.Close()
	maxSize := int64(MaxImageBytes)
	if IsAllowedFont(rel) {
		maxSize = MaxFontBytes
	}
	return readThemeFile(theme, rel, maxSize)
}
