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
	cssVarDeclPattern = regexp.MustCompile(`(--[a-zA-Z0-9_-]+)\s*:\s*([^;{}]+);`)
	previewValueChars = regexp.MustCompile(`^[#a-zA-Z0-9.,%+()/ \t\r\n-]+$`)
	previewFunction   = regexp.MustCompile(`([a-zA-Z-][a-zA-Z0-9-]*)\(`)
	previewLength     = regexp.MustCompile(`^(0|[0-9]+(\.[0-9]+)?(px|rem|em|%))$`)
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
	if raw == "" || strings.ContainsFunc(raw, func(r rune) bool { return r < 0x20 || r == 0x7f }) || !utf8.ValidString(raw) {
		return "", errors.New("无效的相对路径。")
	}
	normalized := strings.ReplaceAll(strings.TrimSpace(raw), "\\", "/")
	if strings.HasPrefix(normalized, "/") || strings.Contains(normalized, ":") {
		return "", errors.New("不支持绝对路径。")
	}
	for part := range strings.SplitSeq(normalized, "/") {
		if part == ".." {
			return "", errors.New("路径超出主题目录范围。")
		}
	}
	cleaned := path.Clean(normalized)
	if cleaned == "." {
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

// Preview values go into the settings document, so only literal paint values
// and known resource-free functions may reach the swatch.
func sanitizePreviewPalette(palette PreviewPalette) PreviewPalette {
	for _, color := range []*string{
		&palette.Background, &palette.Sidebar, &palette.Foreground, &palette.Primary, &palette.Card, &palette.Border,
	} {
		*color = safePreviewPaint(*color, false)
	}
	palette.Titlebar = safePreviewPaint(palette.Titlebar, true)
	palette.Shadow = safePreviewPaint(palette.Shadow, false)
	for _, length := range []*string{&palette.Radius, &palette.BorderWidth} {
		*length = strings.TrimSpace(*length)
		if !previewLength.MatchString(*length) {
			*length = ""
		}
	}
	return palette
}

func safePreviewPaint(value string, allowGradient bool) string {
	value = strings.TrimSpace(value)
	if len(value) > 512 || !previewValueChars.MatchString(value) {
		return ""
	}
	for _, match := range previewFunction.FindAllStringSubmatch(value, -1) {
		switch strings.ToLower(match[1]) {
		case "rgb", "rgba", "hsl", "hsla", "hwb", "lab", "lch", "oklab", "oklch", "color", "color-mix":
		case "linear-gradient", "radial-gradient", "conic-gradient", "repeating-linear-gradient", "repeating-radial-gradient", "repeating-conic-gradient":
			if !allowGradient {
				return ""
			}
		default:
			return ""
		}
	}
	parsed, err := parseThemeCSS(value)
	if err != nil || len(parsed.resources) != 0 {
		return ""
	}
	return value
}

func extractCSSVars(css string) map[string]string {
	stripped := cssCommentPattern.ReplaceAllString(css, "")
	out := make(map[string]string)
	for _, match := range cssVarDeclPattern.FindAllStringSubmatch(stripped, -1) {
		out[strings.TrimSpace(match[1])] = strings.TrimSpace(match[2])
	}
	return out
}

// CheckContrastWarnings 检查核心不透明十六进制配色，仅返回提示性警告（不阻塞保存）。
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
			{"--titlebar-bg", "--titlebar-foreground", "标题栏底色与文字"},
			{"--sidebar", "--sidebar-foreground", "侧栏底色与文字"},
			{"--sidebar", "--sidebar-muted-foreground", "侧栏底色与次要文字"},
			{"--sidebar-accent", "--sidebar-accent-foreground", "侧栏选中底色与文字"},
			{"--card", "--card-foreground", "卡片底色与文字"},
			{"--card", "--muted-foreground", "卡片底色与次要文字"},
			{"--background", "--muted-foreground", "主背景与次要文字"},
			{"--reader-background", "--muted-foreground", "阅读区底色与次要文字"},
			{"--popover", "--popover-foreground", "浮层底色与文字"},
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
	s, ok := strings.CutPrefix(strings.TrimSpace(raw), "#")
	if !ok {
		return rgb{}, false
	}
	if len(s) == 4 || len(s) == 8 {
		rgbEnd := len(s) * 3 / 4
		if !strings.EqualFold(s[rgbEnd:], strings.Repeat("f", len(s)-rgbEnd)) {
			return rgb{}, false
		}
		s = s[:rgbEnd]
	}
	if len(s) == 3 {
		s = string([]byte{s[0], s[0], s[1], s[1], s[2], s[2]})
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
