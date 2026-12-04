package theme

import (
	"os"
	"regexp"
	"strings"
	"testing"
)

func TestDefaultThemeAccentContrast(t *testing.T) {
	css, err := os.ReadFile("../../frontend/src/style.css")
	if err != nil {
		t.Fatal(err)
	}
	accentBlocks := regexp.MustCompile(`(?m)^html(\.dark)?[^{\n]*\[data-default-accent="([^"]+)"\]\s*\{([^{}]+)\}`)
	modes := map[string]ModePair{}
	for _, match := range accentBlocks.FindAllStringSubmatch(string(css), -1) {
		accent := modes[match[2]]
		if match[1] == ".dark" {
			accent.Dark = match[3]
		} else {
			accent.Light = match[3]
		}
		modes[match[2]] = accent
	}
	if _, ok := modes["amber"]; !ok {
		t.Fatal("未找到默认主题的琥珀金强调色")
	}
	for name, accent := range modes {
		t.Run(name, func(t *testing.T) {
			for _, code := range []string{accent.Light, accent.Dark} {
				tokens := extractCSSVars(code)
				for _, key := range []string{"--primary", "--primary-foreground"} {
					if _, ok := parseHexColor(tokens[key]); !ok {
						t.Fatalf("强调色 %s 的明暗模式均需定义可检查的 %s", name, key)
					}
				}
			}
			if warnings := CheckContrastWarnings(accent.Light, accent.Dark); len(warnings) > 0 {
				t.Fatalf("强调色存在对比度告警: %v", warnings)
			}
		})
	}
}

func TestContrastWarningsCheckSecondaryTextOnSolidSurfaces(t *testing.T) {
	light := `:root { --sidebar: #fffF; --sidebar-muted-foreground: #888888ff; --card: #0000; --muted-foreground: #000; }`
	dark := `:root { --background: #11111180; --foreground: #111; --popover: #111; --popover-foreground: #333; }`
	warnings := CheckContrastWarnings(light, dark)
	if len(warnings) != 2 || !strings.Contains(warnings[0], "浅色模式的侧栏底色与次要文字") ||
		!strings.Contains(warnings[1], "深色模式的浮层底色与文字") {
		t.Fatalf("期望仅报告不透明底色上的低对比度文字: %v", warnings)
	}
}
