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
	if !ValidThemeID(id) {
		return errors.New("主题 ID 无效。")
	}
	if strings.TrimSpace(destPath) == "" {
		return errors.New("导出路径不能为空。")
	}
	if err := os.MkdirAll(filepath.Dir(destPath), 0o755); err != nil {
		return err
	}
	tmpPath := destPath + ".tmp"
	file, err := os.Create(tmpPath)
	if err != nil {
		return err
	}
	zw := zip.NewWriter(file)

	writeEntry := func(rel string, data []byte) error {
		w, err := zw.Create(rel)
		if err != nil {
			return err
		}
		_, err = w.Write(data)
		return err
	}

	if b, ok := findBuiltin(id); ok {
		manifest := b.Manifest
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
		if b.LightCSS != "" {
			if err := writeEntry("light.css", []byte(b.LightCSS)); err != nil {
				_ = zw.Close()
				_ = file.Close()
				_ = os.Remove(tmpPath)
				return err
			}
		}
		if b.DarkCSS != "" {
			if err := writeEntry("dark.css", []byte(b.DarkCSS)); err != nil {
				_ = zw.Close()
				_ = file.Close()
				_ = os.Remove(tmpPath)
				return err
			}
		}
		if strings.TrimSpace(b.Readme) != "" {
			if err := writeEntry("README.md", []byte(b.Readme)); err != nil {
				_ = zw.Close()
				_ = file.Close()
				_ = os.Remove(tmpPath)
				return err
			}
		}
	} else {
		if s.dir == "" {
			_ = zw.Close()
			_ = file.Close()
			_ = os.Remove(tmpPath)
			return errors.New("主题目录未初始化。")
		}
		themeDir := filepath.Join(s.dir, id)
		if _, err := s.loadCustom(id); err != nil {
			_ = zw.Close()
			_ = file.Close()
			_ = os.Remove(tmpPath)
			return err
		}
		walkErr := filepath.WalkDir(themeDir, func(p string, d fs.DirEntry, err error) error {
			if err != nil || d.IsDir() || d.Type()&os.ModeSymlink != 0 {
				return nil
			}
			rel, err := filepath.Rel(themeDir, p)
			if err != nil {
				return err
			}
			slash := filepath.ToSlash(rel)
			if strings.HasPrefix(path.Base(slash), ".") {
				return nil
			}
			data, err := os.ReadFile(p)
			if err != nil {
				return err
			}
			return writeEntry(slash, data)
		})
		if walkErr != nil {
			_ = zw.Close()
			_ = file.Close()
			_ = os.Remove(tmpPath)
			return walkErr
		}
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

	lightRaw, hasLight := files["light.css"]
	darkRaw, hasDark := files["dark.css"]
	if !hasLight && !hasDark {
		return ImportZipResult{}, errors.New("主题包必须至少包含 light.css 或 dark.css。")
	}
	if hasLight {
		if err := ValidateCSS(strings.TrimPrefix(string(lightRaw), "\uFEFF")); err != nil {
			return ImportZipResult{}, fmt.Errorf("浅色样式校验失败：%w", err)
		}
	}
	if hasDark {
		if err := ValidateCSS(strings.TrimPrefix(string(darkRaw), "\uFEFF")); err != nil {
			return ImportZipResult{}, fmt.Errorf("深色样式校验失败：%w", err)
		}
	}

	targetID := manifest.ID
	existingDir := filepath.Join(s.dir, targetID)
	_, existsErr := os.Lstat(existingDir)
	existsCustom := existsErr == nil
	isBuiltinConflict := IsBuiltin(targetID)

	if isBuiltinConflict || existsCustom {
		switch conflictMode {
		case "overwrite":
			if isBuiltinConflict {
				targetID = s.nextAvailableID(targetID)
			}
		case "copy":
			targetID = s.nextAvailableID(targetID)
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

	manifest.ID = targetID
	if manifest.Source != "ai" {
		manifest.Source = "user"
	}
	manifestOut, err := json.MarshalIndent(manifest, "", "  ")
	if err != nil {
		return ImportZipResult{}, err
	}
	files["manifest.json"] = manifestOut

	tmpDir, err := os.MkdirTemp(s.dir, ".import-*")
	if err != nil {
		return ImportZipResult{}, err
	}
	defer func() { _ = os.RemoveAll(tmpDir) }()

	for rel, data := range files {
		dest := filepath.Join(tmpDir, filepath.FromSlash(rel))
		if err := os.MkdirAll(filepath.Dir(dest), 0o755); err != nil {
			return ImportZipResult{}, err
		}
		if err := os.WriteFile(dest, data, 0o644); err != nil {
			return ImportZipResult{}, err
		}
	}

	finalDir := filepath.Join(s.dir, targetID)
	if err := os.RemoveAll(finalDir); err != nil {
		return ImportZipResult{}, err
	}
	if err := os.Rename(tmpDir, finalDir); err != nil {
		return ImportZipResult{}, err
	}

	detail, err := s.loadCustom(targetID)
	if err != nil {
		_ = os.RemoveAll(finalDir)
		return ImportZipResult{}, err
	}
	slog.Info("已导入 ZIP 主题包", "component", "theme", "theme_id", targetID, "name", detail.Summary.Manifest.Name)
	if s.hooks.OnChanged != nil {
		s.hooks.OnChanged(ChangedEvent{Reason: "import", ThemeID: targetID})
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
	raw, err := readLimitedFile(cssPath, MaxCSSBytes)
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
	id := s.nextAvailableID(slugifyID(name))
	input := SaveInput{
		ID:     id,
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
	res, err := s.Save(input)
	if err != nil {
		return Summary{}, err
	}
	slog.Info("已导入单文件 CSS 主题", "component", "theme", "theme_id", id, "mode", mode)
	return res.Summary, nil
}

func (s *Service) nextAvailableID(base string) string {
	if !ValidThemeID(base) {
		base = "custom-theme"
	}
	candidate := base
	for i := 2; i < 1000; i++ {
		if !IsBuiltin(candidate) {
			if _, err := os.Lstat(filepath.Join(s.dir, candidate)); errors.Is(err, os.ErrNotExist) {
				return candidate
			}
		}
		suffix := fmt.Sprintf("-%d", i)
		trimmed := base
		if len(trimmed)+len(suffix) > 64 {
			trimmed = strings.TrimRight(trimmed[:64-len(suffix)], "-")
		}
		candidate = trimmed + suffix
	}
	return base + "-copy"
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
