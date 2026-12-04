package settings

import (
	"context"
	"errors"
	"slices"
	"strings"
	"testing"
)

func TestListSystemFontsCancelled(t *testing.T) {
	ctx, cancel := context.WithCancel(t.Context())
	cancel()
	fonts, err := NewService(nil).ListSystemFonts(ctx)
	if fonts != nil || !errors.Is(err, context.Canceled) {
		t.Fatalf("取消应返回错误而非空目录：%+v，%v", fonts, err)
	}
}

func TestSystemFontPreservesLocalizedAliases(t *testing.T) {
	local := systemFontFromNames([]localizedFontName{
		{name: "家族繁體", locale: "zh-TW"}, {name: "Family", locale: "en-US"},
		{name: "家族简体", locale: "zh-CN"}, {name: "日本語ファミリー", locale: "ja-JP"},
	})
	fonts := normalizeSystemFonts([]SystemFont{local, {Family: "family", Aliases: []string{"family", "Autre famille"}}})
	if len(fonts) != 1 || fonts[0].Family != "Family" || fonts[0].DisplayName != "家族简体" ||
		!slices.Equal(fonts[0].Aliases, []string{"家族繁體", "日本語ファミリー", "Autre famille"}) {
		t.Fatalf("规范名、展示名与搜索别名有误：%+v", fonts)
	}
}

func TestNormalizeSystemFonts(t *testing.T) {
	got := normalizeSystemFonts([]SystemFont{
		{Family: ".SF NS"},
		{Family: "@Microsoft YaHei"},
		{Family: "PingFang SC", DisplayName: "苹方-简"},
		{Family: "pingfang sc"},
		{Family: "Bad;Font"},
		{Family: "Georgia", DisplayName: "Georgia"},
	})
	if len(got) != 2 {
		t.Fatalf("期望 2 个合法去重字体，实际 %d: %+v", len(got), got)
	}
	if got[0].Family != "Georgia" || got[0].DisplayName != "" {
		t.Fatalf("Georgia 展示名应去重为空: %+v", got[0])
	}
	if got[1].Family != "PingFang SC" || got[1].DisplayName != "苹方-简" {
		t.Fatalf("PingFang SC 应保留中文展示名: %+v", got[1])
	}
}

func TestReaderFontFamilyValidation(t *testing.T) {
	valid := []string{"default", "sans", "serif", "monospace", "PingFang SC", "LXGW WenKai", "微软雅黑", "JetBrains Mono"}
	for _, name := range valid {
		p := Defaults()
		p.ReaderFontFamily = name
		if err := p.Validate(); err != nil {
			t.Fatalf("期望字体 %q 合法，却报错: %v", name, err)
		}
	}

	invalid := []string{"", "   ", "Arial; color:red", "Font{a}", "Bad\"Quote", "Bad'Quote", "Line\nBreak", strings.Repeat("a", 129)}
	for _, name := range invalid {
		p := Defaults()
		p.ReaderFontFamily = name
		if err := p.Validate(); err == nil {
			t.Fatalf("期望非法字体 %q 被拒绝", name)
		}
		p.normalize()
		if p.ReaderFontFamily != Defaults().ReaderFontFamily {
			t.Fatalf("非法字体 %q normalize 后应回退默认，实际 %q", name, p.ReaderFontFamily)
		}
	}
}
