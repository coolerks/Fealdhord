//go:build linux && cgo

package settings

import (
	"os"
	"path/filepath"
	"slices"
	"testing"

	"golang.org/x/image/font/gofont/goregular"
)

func TestLinuxNativeFontconfigUsesConfiguredDirectories(t *testing.T) {
	root := t.TempDir()
	fontDir := filepath.Join(root, "custom-fonts")
	if err := os.Mkdir(fontDir, 0o700); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(fontDir, "Go-Regular.ttf"), goregular.TTF, 0o600); err != nil {
		t.Fatal(err)
	}
	config := filepath.Join(root, "fonts.conf")
	if err := os.WriteFile(config, []byte(`<fontconfig><dir prefix="xdg">custom-fonts</dir><cachedir prefix="xdg">fontconfig-cache</cachedir></fontconfig>`), 0o600); err != nil {
		t.Fatal(err)
	}
	t.Setenv("FONTCONFIG_FILE", config)
	t.Setenv("XDG_DATA_HOME", root)
	t.Setenv("XDG_CACHE_HOME", root)
	t.Setenv("PATH", "")
	fonts, err := NewService(nil).ListSystemFonts(t.Context())
	if err != nil || !slices.ContainsFunc(fonts, func(font SystemFont) bool { return font.Family == "Go" }) {
		t.Fatalf("原生 Fontconfig 未能从自定义目录读取字体：%+v，%v", fonts, err)
	}
}
