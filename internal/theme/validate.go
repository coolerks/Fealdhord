package theme

import (
	"errors"
	"fmt"
	"math"
	"net/url"
	"path"
	"regexp"
	"strconv"
	"strings"
	"unicode/utf8"
)

var (
	themeIDPattern    = regexp.MustCompile(`^[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?$`)
	codeThemePattern  = regexp.MustCompile(`^(base16/)?[a-z0-9][a-z0-9-]{0,70}$`)
	cssCommentPattern = regexp.MustCompile(`(?s)/\*.*?\*/`)
	cssImportPattern  = regexp.MustCompile(`(?i)@import\b`)
	cssURLPattern     = regexp.MustCompile(`(?i)url\(\s*['"]?([^'")]+?)['"]?\s*\)`)
	cssVarDeclPattern = regexp.MustCompile(`(--[a-zA-Z0-9_-]+)\s*:\s*([^;{}]+);`)
)

var allowedFontExts = map[string]string{
	".woff2": "font/woff2",
	".woff":  "font/woff",
	".ttf":   "font/ttf",
	".otf":   "font/otf",
}

var allowedImageExts = map[string]string{
	".png":  "image/png",
	".jpg":  "image/jpeg",
	".jpeg": "image/jpeg",
	".webp": "image/webp",
	".gif":  "image/gif",
	".svg":  "image/svg+xml",
}

func ValidThemeID(id string) bool {
	return themeIDPattern.MatchString(id)
}

func ValidateURL(raw string) error {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return nil
	}
	if len(raw) > MaxURLBytes {
		return errors.New("主题链接长度超出限制。")
	}
	parsed, err := url.Parse(raw)
	if err != nil || parsed == nil {
		return errors.New("主题链接格式无效。")
	}
	scheme := strings.ToLower(parsed.Scheme)
	if (scheme != "http" && scheme != "https") || strings.TrimSpace(parsed.Host) == "" {
		return errors.New("主题链接仅支持正常的 http:// 或 https:// 网址。")
	}
	return nil
}

func ValidateManifest(m *Manifest) error {
	if !ValidThemeID(m.ID) {
		return errors.New("主题 ID 必须由小写字母、数字和短横线组成（1–64 字符）。")
	}
	m.Name = strings.TrimSpace(m.Name)
	if m.Name == "" || utf8.RuneCountInString(m.Name) > MaxNameRunes {
		return errors.New("主题名称不能为空且不能超过 64 个字符。")
	}
	if utf8.RuneCountInString(m.Description) > MaxDescRunes {
		return errors.New("主题简介不能超过 240 个字符。")
	}
	if utf8.RuneCountInString(m.Author) > MaxAuthorRunes {
		return errors.New("作者名称不能超过 64 个字符。")
	}
	if utf8.RuneCountInString(m.Version) > MaxVersionRunes {
		return errors.New("版本号不能超过 32 个字符。")
	}
	m.URL = strings.TrimSpace(m.URL)
	if err := ValidateURL(m.URL); err != nil {
		return err
	}
	if m.Readme != "" {
		if _, err := CleanRelativePath(m.Readme); err != nil {
			return errors.New("主题说明文件路径无效。")
		}
	}
	if m.PreviewImages.Light != "" {
		if _, err := CleanRelativePath(m.PreviewImages.Light); err != nil {
			return errors.New("浅色预览图路径无效。")
		}
	}
	if m.PreviewImages.Dark != "" {
		if _, err := CleanRelativePath(m.PreviewImages.Dark); err != nil {
			return errors.New("深色预览图路径无效。")
		}
	}
	if m.CodeTheme.Light != "" && !codeThemePattern.MatchString(m.CodeTheme.Light) {
		m.CodeTheme.Light = ""
	}
	if m.CodeTheme.Dark != "" && !codeThemePattern.MatchString(m.CodeTheme.Dark) {
		m.CodeTheme.Dark = ""
	}
	return nil
}

// CleanRelativePath 规范化主题包内相对路径，禁止路径穿越、绝对路径与空字节。
func CleanRelativePath(raw string) (string, error) {
	if raw == "" || strings.ContainsRune(raw, 0) || !utf8.ValidString(raw) {
		return "", errors.New("无效的相对路径。")
	}
	normalized := strings.ReplaceAll(strings.TrimSpace(raw), "\\", "/")
	if strings.HasPrefix(normalized, "/") || strings.Contains(normalized, ":") {
		return "", errors.New("不支持绝对路径。")
	}
	cleaned := path.Clean(normalized)
	if cleaned == "." || cleaned == ".." || strings.HasPrefix(cleaned, "../") {
		return "", errors.New("路径超出主题目录范围。")
	}
	return cleaned, nil
}

func AssetContentType(relPath string) (string, bool) {
	ext := strings.ToLower(path.Ext(relPath))
	if ct, ok := allowedFontExts[ext]; ok {
		return ct, true
	}
	if ct, ok := allowedImageExts[ext]; ok {
		return ct, true
	}
	return "", false
}

func IsAllowedFont(relPath string) bool {
	_, ok := allowedFontExts[strings.ToLower(path.Ext(relPath))]
	return ok
}

func IsAllowedImage(relPath string) bool {
	_, ok := allowedImageExts[strings.ToLower(path.Ext(relPath))]
	return ok
}

// ValidateCSS 校验 CSS 体积、编码与外链限制（禁止 @import 与外部 URL）。
func ValidateCSS(css string) error {
	if !utf8.ValidString(css) {
		return errors.New("CSS 文件必须是有效的 UTF-8 文本。")
	}
	if len(css) > MaxCSSBytes {
		return fmt.Errorf("CSS 文件大小超过限制（最大 %d KiB）。", MaxCSSBytes>>10)
	}
	stripped := cssCommentPattern.ReplaceAllString(css, "")
	if cssImportPattern.MatchString(stripped) {
		return errors.New("主题 CSS 不允许使用 @import 加载外部或远程样式。")
	}
	for _, match := range cssURLPattern.FindAllStringSubmatch(stripped, -1) {
		ref := strings.TrimSpace(match[1])
		if ref == "" || strings.HasPrefix(ref, "#") {
			continue
		}
		lower := strings.ToLower(ref)
		if strings.HasPrefix(lower, "http://") || strings.HasPrefix(lower, "https://") || strings.HasPrefix(lower, "//") {
			return errors.New("主题 CSS 不允许加载外部网络资源，请将字体或图片打包至主题包内。")
		}
		if strings.HasPrefix(lower, "data:") {
			return errors.New("主题 CSS 不允许使用 data: 内联资源，请将字体或图片放入主题目录后以相对路径引用。")
		}
		if strings.HasPrefix(lower, "javascript:") || strings.HasPrefix(lower, "file:") {
			return errors.New("主题 CSS 包含不允许的资源协议。")
		}
		// 去掉可能带的 query/hash 再检查相对路径
		baseRef := ref
		if idx := strings.IndexAny(baseRef, "?#"); idx >= 0 {
			baseRef = baseRef[:idx]
		}
		cleaned, err := CleanRelativePath(baseRef)
		if err != nil {
			return fmt.Errorf("主题 CSS 资源路径无效（%s）。", ref)
		}
		if _, ok := AssetContentType(cleaned); !ok {
			return fmt.Errorf("主题 CSS 引用的本地资源类型不受支持（%s），仅支持常见字体与图片格式。", cleaned)
		}
	}
	return nil
}

// RewriteCSSAssetURLs 将主题 CSS 中的本地相对资源路径重写为受控的 /themes/<id>/assets/<path> URL。
func RewriteCSSAssetURLs(themeID, revision, css string) string {
	if css == "" {
		return ""
	}
	return cssURLPattern.ReplaceAllStringFunc(css, func(full string) string {
		m := cssURLPattern.FindStringSubmatch(full)
		if len(m) < 2 {
			return full
		}
		ref := strings.TrimSpace(m[1])
		if ref == "" || strings.HasPrefix(ref, "#") {
			return full
		}
		baseRef := ref
		if idx := strings.IndexAny(baseRef, "?#"); idx >= 0 {
			baseRef = baseRef[:idx]
		}
		cleaned, err := CleanRelativePath(baseRef)
		if err != nil {
			return full
		}
		if _, ok := AssetContentType(cleaned); !ok {
			return full
		}
		return fmt.Sprintf(`url("%s")`, AssetURL(themeID, cleaned, revision))
	})
}

func AssetURL(themeID, relPath, revision string) string {
	parts := strings.Split(relPath, "/")
	for i, p := range parts {
		parts[i] = url.PathEscape(p)
	}
	base := "/themes/" + url.PathEscape(themeID) + "/assets/" + strings.Join(parts, "/")
	if revision != "" {
		return base + "?v=" + url.QueryEscape(revision)
	}
	return base
}

func ExtractPreviewPalette(css string) PreviewPalette {
	vars := extractCSSVars(css)
	return PreviewPalette{
		Background: vars["--background"],
		Sidebar:    vars["--sidebar"],
		Foreground: vars["--foreground"],
		Primary:    vars["--primary"],
	}
}

func extractCSSVars(css string) map[string]string {
	stripped := cssCommentPattern.ReplaceAllString(css, "")
	out := make(map[string]string)
	for _, match := range cssVarDeclPattern.FindAllStringSubmatch(stripped, -1) {
		out[strings.TrimSpace(match[1])] = strings.TrimSpace(match[2])
	}
	return out
}

// CheckContrastWarnings 检查核心背景与前景色对比度，仅返回提示性警告（不阻塞保存）。
func CheckContrastWarnings(lightCSS, darkCSS string) []string {
	var warnings []string
	check := func(modeLabel, css string) {
		if strings.TrimSpace(css) == "" {
			return
		}
		vars := extractCSSVars(css)
		pairs := [][3]string{
			{"--background", "--foreground", "主背景与主文字"},
			{"--primary", "--primary-foreground", "主按钮底色与文字"},
		}
		for _, pair := range pairs {
			c1, ok1 := parseHexColor(vars[pair[0]])
			c2, ok2 := parseHexColor(vars[pair[1]])
			if !ok1 || !ok2 {
				continue
			}
			ratio := contrastRatio(c1, c2)
			if ratio < 4.5 {
				warnings = append(warnings, fmt.Sprintf("%s模式的%s对比度偏低（%.2f:1，建议 ≥ 4.5:1）。", modeLabel, pair[2], ratio))
			}
		}
	}
	check("浅色", lightCSS)
	check("深色", darkCSS)
	return warnings
}

type rgb struct{ r, g, b float64 }

func parseHexColor(raw string) (rgb, bool) {
	s := strings.TrimSpace(strings.TrimPrefix(raw, "#"))
	if len(s) == 3 {
		s = string([]byte{s[0], s[0], s[1], s[1], s[2], s[2]})
	} else if len(s) == 8 {
		s = s[:6]
	}
	if len(s) != 6 {
		return rgb{}, false
	}
	r, err1 := strconv.ParseUint(s[0:2], 16, 8)
	g, err2 := strconv.ParseUint(s[2:4], 16, 8)
	b, err3 := strconv.ParseUint(s[4:6], 16, 8)
	if err1 != nil || err2 != nil || err3 != nil {
		return rgb{}, false
	}
	return rgb{float64(r) / 255, float64(g) / 255, float64(b) / 255}, true
}

func relativeLuminance(c rgb) float64 {
	linear := func(v float64) float64 {
		if v <= 0.03928 {
			return v / 12.92
		}
		return math.Pow((v+0.055)/1.055, 2.4)
	}
	return 0.2126*linear(c.r) + 0.7152*linear(c.g) + 0.0722*linear(c.b)
}

func contrastRatio(a, b rgb) float64 {
	l1 := relativeLuminance(a)
	l2 := relativeLuminance(b)
	if l1 < l2 {
		l1, l2 = l2, l1
	}
	return (l1 + 0.05) / (l2 + 0.05)
}
