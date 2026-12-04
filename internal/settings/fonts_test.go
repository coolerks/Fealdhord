package settings

import (
	"context"
	"runtime"
	"strings"
	"testing"
)

func TestListSystemFonts(t *testing.T) {
	svc := NewService(nil)
	fonts := svc.ListSystemFonts(context.Background())
	if runtime.GOOS == "darwin" && len(fonts) == 0 {
		t.Fatalf("macOS 上应能枚举到系统已安装字体")
	}
	seen := make(map[string]struct{}, len(fonts))
	for _, f := range fonts {
		if f.Family == "" {
			t.Fatalf("字体家族名不能为空: %+v", f)
		}
		if strings.HasPrefix(f.Family, ".") || strings.HasPrefix(f.Family, "@") {
			t.Fatalf("不应包含私有或竖排字体: %+v", f)
		}
		key := strings.ToLower(f.Family)
		if _, dup := seen[key]; dup {
			t.Fatalf("存在重复字体家族: %q", f.Family)
		}
		seen[key] = struct{}{}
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
