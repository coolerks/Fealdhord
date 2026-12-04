//go:build linux

package settings

import (
	"bytes"
	"context"
	"io/fs"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"time"
	"unicode"

	"golang.org/x/image/font/sfnt"
)

func enumerateSystemFonts(ctx context.Context) ([]SystemFont, error) {
	if fonts, ok := enumerateViaFcList(ctx); ok && len(fonts) > 0 {
		return fonts, nil
	}
	return enumerateViaFontDirs(), nil
}

func enumerateViaFcList(ctx context.Context) ([]SystemFont, bool) {
	if _, err := exec.LookPath("fc-list"); err != nil {
		return nil, false
	}
	tctx, cancel := context.WithTimeout(ctx, 3*time.Second)
	defer cancel()
	out, err := exec.CommandContext(tctx, "fc-list", ":", "family").Output()
	if err != nil {
		return nil, false
	}
	var fonts []SystemFont
	for _, rawLine := range bytes.Split(out, []byte("\n")) {
		line := strings.TrimSpace(string(rawLine))
		if line == "" {
			continue
		}
		parts := strings.Split(line, ",")
		var asciiName, localizedName string
		for _, p := range parts {
			p = strings.TrimSpace(p)
			if p == "" {
				continue
			}
			if isASCII(p) {
				if asciiName == "" {
					asciiName = p
				}
			} else if localizedName == "" {
				localizedName = p
			}
		}
		family := asciiName
		if family == "" {
			family = localizedName
		}
		if family == "" {
			continue
		}
		fonts = append(fonts, SystemFont{
			Family:      family,
			DisplayName: localizedName,
		})
	}
	return fonts, true
}

func isASCII(s string) bool {
	for _, r := range s {
		if r > unicode.MaxASCII {
			return false
		}
	}
	return true
}

func enumerateViaFontDirs() []SystemFont {
	home, _ := os.UserHomeDir()
	dirs := []string{
		"/usr/share/fonts",
		"/usr/local/share/fonts",
	}
	if home != "" {
		dirs = append(dirs,
			filepath.Join(home, ".local", "share", "fonts"),
			filepath.Join(home, ".fonts"),
		)
	}
	var fonts []SystemFont
	for _, root := range dirs {
		_ = filepath.WalkDir(root, func(p string, d fs.DirEntry, err error) error {
			if err != nil || d.IsDir() {
				return nil
			}
			ext := strings.ToLower(filepath.Ext(p))
			switch ext {
			case ".ttf", ".otf":
				data, err := os.ReadFile(p)
				if err != nil {
					return nil
				}
				f, err := sfnt.Parse(data)
				if err != nil {
					return nil
				}
				var buf sfnt.Buffer
				if name, err := f.Name(&buf, sfnt.NameIDFamily); err == nil && name != "" {
					fonts = append(fonts, SystemFont{Family: name})
				}
			case ".ttc", ".otc":
				data, err := os.ReadFile(p)
				if err != nil {
					return nil
				}
				col, err := sfnt.ParseCollection(data)
				if err != nil {
					return nil
				}
				var buf sfnt.Buffer
				for i := 0; i < col.NumFonts(); i++ {
					if f, err := col.Font(i); err == nil {
						if name, err := f.Name(&buf, sfnt.NameIDFamily); err == nil && name != "" {
							fonts = append(fonts, SystemFont{Family: name})
						}
					}
				}
			}
			return nil
		})
	}
	return fonts
}
