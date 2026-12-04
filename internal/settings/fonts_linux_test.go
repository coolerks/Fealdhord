//go:build linux

package settings

import (
	"slices"
	"testing"
)

func TestFontconfigKeepsAllLocalizedFamilyNames(t *testing.T) {
	font := parseFontconfigNames("家族繁體\x1fzh-tw\x1e家族简体\x1fzh-cn\x1eFamily, Display\x1fen\x1e別名\x1fja\x1e")
	fonts := normalizeSystemFonts([]SystemFont{font})
	if len(fonts) != 1 || fonts[0].Family != "Family, Display" || fonts[0].DisplayName != "家族简体" ||
		!slices.Equal(fonts[0].Aliases, []string{"家族繁體", "別名"}) {
		t.Fatalf("Fontconfig 字体家族或别名丢失：%+v", fonts)
	}
}
