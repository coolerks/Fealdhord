package settings

import (
	"context"
	"errors"
	"log/slog"
	"sort"
	"strings"
	"time"
	"unicode"
	"unicode/utf8"
)

// SystemFont 表示操作系统中已安装的一个字体家族。
type SystemFont struct {
	Family      string   `json:"family"`
	DisplayName string   `json:"displayName,omitempty"`
	Aliases     []string `json:"aliases,omitempty"`
}

// ListSystemFonts 返回当前操作系统已安装的字体家族列表（已过滤私有/竖排字体并去重排序）。
func (s *Service) ListSystemFonts(ctx context.Context) ([]SystemFont, error) {
	if err := ctx.Err(); err != nil {
		return nil, err
	}
	start := time.Now()
	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	fonts, err := enumerateSystemFonts(ctx)
	if err == nil {
		err = ctx.Err()
	}
	if err != nil {
		level := slog.LevelWarn
		if errors.Is(err, context.Canceled) {
			level = slog.LevelDebug
		}
		slog.Log(ctx, level, "枚举系统字体未完成", "component", "settings", "duration_ms", time.Since(start).Milliseconds(), "error", err)
		return nil, err
	}
	cleaned := normalizeSystemFonts(fonts)
	slog.DebugContext(ctx, "已枚举系统字体", "component", "settings", "count", len(cleaned), "duration_ms", time.Since(start).Milliseconds())
	return cleaned, nil
}

type localizedFontName struct {
	name   string
	locale string
}

func systemFontFromNames(names []localizedFontName) SystemFont {
	var font SystemFont
	bestEnglish, bestChinese := 0, 0
	for _, entry := range names {
		name := strings.TrimSpace(entry.name)
		if !validSystemFontName(name) {
			continue
		}
		font.Aliases = append(font.Aliases, name)
		if font.Family == "" {
			font.Family = name
		}
		locale := strings.ToLower(entry.locale)
		english, chinese := 0, 0
		switch {
		case locale == "en-us":
			english = 2
		case locale == "en" || strings.HasPrefix(locale, "en-"):
			english = 1
		case locale == "zh-cn" || locale == "zh-sg" || strings.HasPrefix(locale, "zh-hans"):
			chinese = 2
		case locale == "zh" || strings.HasPrefix(locale, "zh-"):
			chinese = 1
		}
		if english > bestEnglish {
			font.Family, bestEnglish = name, english
		}
		if chinese > bestChinese {
			font.DisplayName, bestChinese = name, chinese
		}
	}
	return font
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
			out[idx].Aliases = append(out[idx].Aliases, f.Aliases...)
			out[idx].Aliases = append(out[idx].Aliases, display)
			continue
		}
		seen[key] = len(out)
		out = append(out, SystemFont{
			Family:      family,
			DisplayName: display,
			Aliases:     append(append([]string(nil), f.Aliases...), display),
		})
	}
	for i := range out {
		font := &out[i]
		names := map[string]struct{}{strings.ToLower(font.Family): {}, strings.ToLower(font.DisplayName): {}}
		aliases := font.Aliases[:0]
		for _, name := range font.Aliases {
			name = strings.TrimSpace(name)
			key := strings.ToLower(name)
			if _, exists := names[key]; !exists && validSystemFontName(name) {
				names[key] = struct{}{}
				aliases = append(aliases, name)
			}
		}
		font.Aliases = aliases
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
