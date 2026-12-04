package theme

import (
	"archive/zip"
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"log/slog"
	"os"
	"path"
	"path/filepath"
	"strings"
	"unicode/utf8"
)

// ExportZip 将内置或自定义主题完整打包为 .zip（含 manifest.json、CSS、README、fonts/、images/）。
func (s *Service) ExportZip(id, destPath string) error {
	builtin, isBuiltin := findBuiltin(id)
	if !isBuiltin && !ValidThemeID(id) {
		return errors.New("主题 ID 无效。")
	}
	if strings.TrimSpace(destPath) == "" {
		return errors.New("导出路径不能为空。")
	}
	if err := os.MkdirAll(filepath.Dir(destPath), 0o755); err != nil {
		return err
	}
	file, err := os.CreateTemp(filepath.Dir(destPath), ".theme-*.zip")
	if err != nil {
		return err
	}
	tmpPath := file.Name()
	zw := zip.NewWriter(file)

	writeEntry := func(rel string, data []byte) error {
		w, err := zw.Create(rel)
		if err != nil {
			return err
		}
		_, err = w.Write(data)
		return err
	}

	if isBuiltin {
		manifest := builtin.Manifest
		manifest.ID = strings.TrimPrefix(manifest.ID, builtinIDPrefix)
		manifest.Source = "user"
		manifestBytes, err := json.MarshalIndent(manifest, "", "  ")
		if err != nil {
			_ = zw.Close()
			_ = file.Close()
			_ = os.Remove(tmpPath)
			return err
		}
		if err := writeEntry("manifest.json", manifestBytes); err != nil {
			_ = zw.Close()
			_ = file.Close()
			_ = os.Remove(tmpPath)
			return err
		}
		lightOut := builtin.SourceLightCSS
		if lightOut == "" {
			lightOut = builtin.LightCSS
		}
		if lightOut != "" {
			if err := writeEntry("light.css", []byte(lightOut)); err != nil {
				_ = zw.Close()
				_ = file.Close()
				_ = os.Remove(tmpPath)
				return err
			}
		}
		darkOut := builtin.SourceDarkCSS
		if darkOut == "" {
			darkOut = builtin.DarkCSS
		}
		if darkOut != "" {
			if err := writeEntry("dark.css", []byte(darkOut)); err != nil {
				_ = zw.Close()
				_ = file.Close()
				_ = os.Remove(tmpPath)
				return err
			}
		}
		if strings.TrimSpace(builtin.Readme) != "" {
			if err := writeEntry("README.md", []byte(builtin.Readme)); err != nil {
				_ = zw.Close()
				_ = file.Close()
				_ = os.Remove(tmpPath)
				return err
			}
		}
		for rel, data := range builtin.Assets {
			if err := writeEntry(rel, data); err != nil {
				_ = zw.Close()
				_ = file.Close()
				_ = os.Remove(tmpPath)
				return err
			}
		}
	} else if err := s.exportCustomTheme(id, writeEntry); err != nil {
		_ = zw.Close()
		_ = file.Close()
		_ = os.Remove(tmpPath)
		return err
	}

	if err := zw.Close(); err != nil {
		_ = file.Close()
		_ = os.Remove(tmpPath)
		return err
	}
	if err := file.Close(); err != nil {
		_ = os.Remove(tmpPath)
		return err
	}
	if err := os.Rename(tmpPath, destPath); err != nil {
		_ = os.Remove(tmpPath)
		return err
	}
	slog.Info("已导出主题包", "component", "theme", "theme_id", id)
	return nil
}

func (s *Service) exportCustomTheme(id string, writeEntry func(string, []byte) error) error {
	s.files.RLock()
	defer s.files.RUnlock()
	root, err := s.openBase()
	if err != nil {
		return err
	}
	defer root.Close()
	dir, err := openChildDirectory(root, id, false)
	if err != nil {
		return err
	}
	defer dir.Close()
	if _, err := loadThemeDirectory(dir, id); err != nil {
		return err
	}
	left := int64(MaxPackageBytes)
	return fs.WalkDir(dir.FS(), ".", func(rel string, entry fs.DirEntry, err error) error {
		if err != nil || !entry.Type().IsRegular() || strings.HasPrefix(path.Base(rel), ".") {
			return err
		}
		data, err := readThemeFile(dir, rel, left)
		if err != nil {
			return err
		}
		left -= int64(len(data))
		return writeEntry(rel, data)
	})
}

// ImportZip 导入 .zip 主题包。conflictMode 支持 "ask" | "overwrite" | "copy"。
func (s *Service) ImportZip(zipPath, conflictMode string) (ImportZipResult, error) {
	if s.dir == "" {
		return ImportZipResult{}, errors.New("主题目录未初始化。")
	}
	info, err := os.Stat(zipPath)
	if err != nil {
		return ImportZipResult{}, err
	}
	if info.Size() > MaxPackageBytes {
		return ImportZipResult{}, fmt.Errorf("主题压缩包大小超出限制（最大 %d MiB）。", MaxPackageBytes>>20)
	}
	zr, err := zip.OpenReader(zipPath)
	if err != nil {
		return ImportZipResult{}, errors.New("无法读取 ZIP 主题包，请检查文件是否完整。")
	}
	defer func() { _ = zr.Close() }()

	if len(zr.File) == 0 || len(zr.File) > MaxPackageFiles {
		return ImportZipResult{}, fmt.Errorf("主题包内文件数量无效（须在 1–%d 之间）。", MaxPackageFiles)
	}

	// 检测是否存在统一顶层包裹目录
	rawFiles := make(map[string]*zip.File)
	topDirs := make(map[string]bool)
	hasRootManifest := false
	for _, f := range zr.File {
		if f.FileInfo().IsDir() {
			continue
		}
		if f.Mode()&os.ModeSymlink != 0 {
			return ImportZipResult{}, errors.New("主题包不允许包含符号链接。")
		}
		normalized := strings.ReplaceAll(strings.TrimSpace(f.Name), "\\", "/")
		normalized = strings.TrimPrefix(normalized, "./")
		if strings.HasPrefix(normalized, "__MACOSX/") || path.Base(normalized) == ".DS_Store" {
			continue
		}
		cleaned, err := CleanRelativePath(normalized)
		if err != nil {
			return ImportZipResult{}, fmt.Errorf("主题包包含非法路径（%s）。", f.Name)
		}
		if strings.Count(cleaned, "/") > MaxPackageDepth {
			return ImportZipResult{}, errors.New("主题包目录层级过深。")
		}
		if cleaned == "manifest.json" {
			hasRootManifest = true
		}
		parts := strings.SplitN(cleaned, "/", 2)
		if len(parts) == 2 {
			topDirs[parts[0]] = true
		}
		if _, exists := rawFiles[cleaned]; exists {
			return ImportZipResult{}, errors.New("主题包包含重复文件路径。")
		}
		rawFiles[cleaned] = f
	}

	stripPrefix := ""
	if !hasRootManifest && len(topDirs) == 1 {
		for dir := range topDirs {
			if _, ok := rawFiles[dir+"/manifest.json"]; ok {
				stripPrefix = dir + "/"
			}
		}
	}

	files := make(map[string][]byte, len(rawFiles))
	var totalBytes int64
	for rel, zf := range rawFiles {
		target := strings.TrimPrefix(rel, stripPrefix)
		if target == "" || target == rel && stripPrefix != "" {
			continue
		}
		cleaned, err := CleanRelativePath(target)
		if err != nil {
			return ImportZipResult{}, fmt.Errorf("主题包文件路径无效（%s）。", target)
		}
		maxFileSize := int64(MaxReadmeBytes)
		switch {
		case cleaned == "manifest.json" || cleaned == "light.css" || cleaned == "dark.css" || strings.HasSuffix(strings.ToLower(cleaned), ".md"):
			maxFileSize = MaxCSSBytes
		case IsAllowedFont(cleaned):
			maxFileSize = MaxFontBytes
		case IsAllowedImage(cleaned):
			maxFileSize = MaxImageBytes
		default:
			return ImportZipResult{}, fmt.Errorf("主题包包含不支持的文件类型：%s", cleaned)
		}
		rc, err := zf.Open()
		if err != nil {
			return ImportZipResult{}, err
		}
		data, readErr := io.ReadAll(io.LimitReader(rc, maxFileSize+1))
		_ = rc.Close()
		if readErr != nil {
			return ImportZipResult{}, readErr
		}
		if int64(len(data)) > maxFileSize {
			return ImportZipResult{}, fmt.Errorf("文件 %s 超出大小限制。", cleaned)
		}
		totalBytes += int64(len(data))
		if totalBytes > MaxPackageBytes {
			return ImportZipResult{}, fmt.Errorf("主题包解包后总大小超过 %d MiB。", MaxPackageBytes>>20)
		}
		files[cleaned] = data
	}

	manifestRaw, ok := files["manifest.json"]
	if !ok {
		return ImportZipResult{}, errors.New("主题包缺少 manifest.json。")
	}
	var manifest Manifest
	if err := json.Unmarshal(bytes.TrimPrefix(manifestRaw, []byte("\xef\xbb\xbf")), &manifest); err != nil {
		return ImportZipResult{}, fmt.Errorf("manifest.json 解析失败：%w", err)
	}
	if manifest.ID == "" {
		manifest.ID = slugifyID(manifest.Name)
	}
	if err := ValidateManifest(&manifest); err != nil {
		return ImportZipResult{}, err
	}

	s.files.Lock()
	result, err := s.importThemeFiles(manifest, files, conflictMode)
	s.files.Unlock()
	if err != nil {
		slog.Warn("导入主题包失败", "component", "theme", "theme_id", manifest.ID, "error", err)
		return ImportZipResult{}, err
	}
	if !result.Conflict {
		slog.Info("已导入 ZIP 主题包", "component", "theme", "theme_id", result.Summary.Manifest.ID)
		if s.hooks.OnChanged != nil {
			s.hooks.OnChanged(ChangedEvent{Reason: "import", ThemeID: result.Summary.Manifest.ID})
		}
	}
	return result, nil
}

func (s *Service) importThemeFiles(manifest Manifest, files map[string][]byte, conflictMode string) (ImportZipResult, error) {
	root, err := s.openBase()
	if err != nil {
		return ImportZipResult{}, err
	}
	defer root.Close()

	targetID := manifest.ID
	_, existsErr := root.Lstat(targetID)
	if existsErr != nil && !errors.Is(existsErr, os.ErrNotExist) {
		return ImportZipResult{}, existsErr
	}
	existsCustom := existsErr == nil
	isBuiltinConflict := IsBuiltin(targetID)

	if isBuiltinConflict || existsCustom {
		switch conflictMode {
		case "overwrite", "copy":
			if conflictMode == "copy" || isBuiltinConflict {
				targetID, err = nextAvailableID(root, targetID)
				if err != nil {
					return ImportZipResult{}, err
				}
			}
		default:
			msg := fmt.Sprintf("已存在标识为 %s 的自定义主题，请选择覆盖更新或另存为新副本。", targetID)
			if isBuiltinConflict {
				msg = fmt.Sprintf("标识 %s 为内置主题保留，请选择另存为新副本。", targetID)
			}
			return ImportZipResult{
				Conflict:   true,
				ConflictID: targetID,
				Message:    msg,
			}, nil
		}
	}

	overwrite := conflictMode == "overwrite" && targetID == manifest.ID && existsCustom && !isBuiltinConflict
	manifest.ID = targetID
	if manifest.Source != "ai" {
		manifest.Source = "user"
	}
	manifestOut, err := json.MarshalIndent(manifest, "", "  ")
	if err != nil {
		return ImportZipResult{}, err
	}
	files["manifest.json"] = manifestOut

	staged, err := temporaryThemeDir(root, ".stage-")
	if err != nil {
		return ImportZipResult{}, err
	}
	defer root.RemoveAll(staged)
	dir, err := openChildDirectory(root, staged, false)
	if err != nil {
		return ImportZipResult{}, err
	}
	defer dir.Close()
	for rel, data := range files {
		if err := writeThemeFile(dir, rel, data); err != nil {
			return ImportZipResult{}, err
		}
	}
	detail, err := loadThemeDirectory(dir, targetID)
	if closeErr := dir.Close(); err == nil {
		err = closeErr
	}
	if err != nil {
		return ImportZipResult{}, err
	}
	if err := publishThemeDir(root, staged, targetID, overwrite); err != nil {
		return ImportZipResult{}, err
	}
	return ImportZipResult{Summary: detail.Summary}, nil
}

// ImportCSS 将单个 .css 文件快速导入为标准自定义主题。
func (s *Service) ImportCSS(cssPath, name, mode, author, rawURL string) (Summary, error) {
	if s.dir == "" {
		return Summary{}, errors.New("主题目录未初始化。")
	}
	if mode != "light" && mode != "dark" {
		return Summary{}, errors.New("导入模式必须为 light 或 dark。")
	}
	file, err := os.Open(cssPath)
	if err != nil {
		return Summary{}, err
	}
	defer file.Close()
	info, err := file.Stat()
	if err != nil {
		return Summary{}, err
	}
	if !info.Mode().IsRegular() {
		return Summary{}, errors.New("CSS 主题必须是普通文件。")
	}
	raw, err := readThemeBytes(file, MaxCSSBytes)
	if err != nil {
		return Summary{}, err
	}
	if !utf8.Valid(raw) {
		return Summary{}, errors.New("CSS 文件编码无效，需为 UTF-8。")
	}
	cssText := strings.TrimPrefix(string(raw), "\uFEFF")
	if err := ValidateCSS(cssText); err != nil {
		return Summary{}, err
	}
	name = strings.TrimSpace(name)
	if name == "" {
		base := strings.TrimSuffix(filepath.Base(cssPath), filepath.Ext(cssPath))
		name = strings.TrimSpace(base)
	}
	if name == "" {
		name = "自定义主题"
	}
	input := SaveInput{
		Name:   name,
		Author: strings.TrimSpace(author),
		URL:    strings.TrimSpace(rawURL),
		Source: "user",
	}
	if mode == "light" {
		input.LightCSS = cssText
	} else {
		input.DarkCSS = cssText
	}
	s.files.Lock()
	res, err := s.importCSS(input)
	s.files.Unlock()
	if err != nil {
		return Summary{}, err
	}
	id := res.Summary.Manifest.ID
	slog.Info("已导入单文件 CSS 主题", "component", "theme", "theme_id", id, "mode", mode)
	if s.hooks.OnChanged != nil {
		s.hooks.OnChanged(ChangedEvent{Reason: "import", ThemeID: id})
	}
	return res.Summary, nil
}

func (s *Service) importCSS(input SaveInput) (SaveResult, error) {
	root, err := s.openBase()
	if err != nil {
		return SaveResult{}, err
	}
	id, err := nextAvailableID(root, slugifyID(input.Name))
	root.Close()
	if err != nil {
		return SaveResult{}, err
	}
	return s.save(input, id)
}

func nextAvailableID(root *os.Root, base string) (string, error) {
	if !ValidThemeID(base) {
		base = "custom-theme"
	}
	candidate := base
	for i := 2; i < 1000; i++ {
		if !IsBuiltin(candidate) {
			if _, err := root.Lstat(candidate); errors.Is(err, os.ErrNotExist) {
				return candidate, nil
			} else if err != nil {
				return "", err
			}
		}
		suffix := fmt.Sprintf("-%d", i)
		trimmed := base
		if len(trimmed)+len(suffix) > 64 {
			trimmed = strings.TrimRight(trimmed[:64-len(suffix)], "-")
		}
		candidate = trimmed + suffix
	}
	return "", errors.New("无法分配可用的主题 ID。")
}

func slugifyID(name string) string {
	lower := strings.ToLower(strings.TrimSpace(name))
	var b strings.Builder
	prevDash := false
	for _, r := range lower {
		switch {
		case (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9'):
			b.WriteRune(r)
			prevDash = false
		case !prevDash && b.Len() > 0:
			b.WriteByte('-')
			prevDash = true
		}
		if b.Len() >= 48 {
			break
		}
	}
	out := strings.Trim(b.String(), "-")
	if !ValidThemeID(out) {
		return "custom-theme"
	}
	return out
}
