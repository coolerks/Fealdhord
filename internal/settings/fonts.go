package settings

import (
	"context"
	"log/slog"
	"sort"
	"strings"
	"time"
	"unicode"
	"unicode/utf8"
)

// SystemFont 表示操作系统中已安装的一个字体家族。
type SystemFont struct {
	Family      string `json:"family"`
	DisplayName string `json:"displayName,omitempty"`
}

// ListSystemFonts 返回当前操作系统已安装的字体家族列表（已过滤私有/竖排字体并去重排序）。
func (s *Service) ListSystemFonts(ctx context.Context) []SystemFont {
	start := time.Now()
	fonts, err := enumerateSystemFonts(ctx)
	if err != nil {
		slog.WarnContext(ctx, "枚举系统字体失败", "component", "settings", "duration_ms", time.Since(start).Milliseconds(), "error", err)
		return []SystemFont{}
	}
	cleaned := normalizeSystemFonts(fonts)
	slog.DebugContext(ctx, "已枚举系统字体", "component", "settings", "count", len(cleaned), "duration_ms", time.Since(start).Milliseconds())
	return cleaned
}

func normalizeSystemFonts(raw []SystemFont) []SystemFont {
	if len(raw) == 0 {
		return []SystemFont{}
	}
	seen := make(map[string]int, len(raw))
	out := make([]SystemFont, 0, len(raw))
	for _, f := range raw {
		family := strings.TrimSpace(f.Family)
		if !validSystemFontName(family) {
			continue
		}
		display := strings.TrimSpace(f.DisplayName)
		if display == "" || strings.EqualFold(display, family) || !validSystemFontName(display) {
			display = ""
		}
		key := strings.ToLower(family)
		if idx, exists := seen[key]; exists {
			if out[idx].DisplayName == "" && display != "" {
				out[idx].DisplayName = display
			}
			continue
		}
		seen[key] = len(out)
		out = append(out, SystemFont{
			Family:      family,
			DisplayName: display,
		})
	}
	sort.Slice(out, func(i, j int) bool {
		li := out[i].DisplayName
		if li == "" {
			li = out[i].Family
		}
		lj := out[j].DisplayName
		if lj == "" {
			lj = out[j].Family
		}
		ci := strings.ToLower(li)
		cj := strings.ToLower(lj)
		if ci != cj {
			return ci < cj
		}
		return strings.ToLower(out[i].Family) < strings.ToLower(out[j].Family)
	})
	return out
}

func validSystemFontName(name string) bool {
	if name == "" {
		return false
	}
	if strings.HasPrefix(name, ".") || strings.HasPrefix(name, "@") {
		return false
	}
	return validReaderFontFamily(name)
}

func validReaderFontFamily(name string) bool {
	name = strings.TrimSpace(name)
	if name == "" {
		return false
	}
	if oneOf(name, "default", "sans", "serif", "monospace") {
		return true
	}
	if !utf8.ValidString(name) || utf8.RuneCountInString(name) > 128 {
		return false
	}
	for _, r := range name {
		if unicode.IsControl(r) {
			return false
		}
		switch r {
		case ';', '{', '}', '<', '>', '\\', '"', '\'':
			return false
		}
	}
	return true
}
