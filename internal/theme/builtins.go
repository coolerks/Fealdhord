package theme

import (
	"crypto/sha256"
	"embed"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io/fs"
	"path"
	"strings"
)

//go:embed builtins/*
var builtinFS embed.FS

const builtinIDPrefix = "builtin:"

var builtinThemeOrder = []string{
	"sujian",
	"editorial",
	"magazine",
	"porcelain",
	"paper-craft",
	"fresh-breeze",
	"atelier-luxe",
	"tactile",
	"bauhaus",
	"monolith",
	"brutalist",
	"retro-os",
	"terminal",
	"aurora-glass",
	"atelier",
	"stealth-office",
	"stealth-dingtalk",
	"stealth-wecom",
	"stealth-feishu",
	"stealth-vscode",
	"stealth-idea",
}

type builtinTheme struct {
	Manifest       Manifest
	LightCSS       string
	DarkCSS        string
	SourceLightCSS string
	SourceDarkCSS  string
	Readme         string
	Assets         map[string][]byte
	Revision       string
}

var builtinThemes = loadBuiltinThemes()

func loadBuiltinThemes() []builtinTheme {
	themes := make([]builtinTheme, 0, len(builtinThemeOrder)+1)
	themes = append(themes, makeDefaultBuiltin())
	for _, id := range builtinThemeOrder {
		themes = append(themes, mustLoadEmbeddedBuiltin(id))
	}
	return themes
}

func makeDefaultBuiltin() builtinTheme {
	m := Manifest{
		ID:          DefaultThemeID,
		Name:        "默认",
		Description: "折栈原生极简界面与三端系统材质，克制通透。",
		Author:      "折栈",
		Version:     "2.0.0",
		Source:      "builtin",
		Modes:       []string{"light", "dark"},
		Preview: PreviewPalettes{
			Light: PreviewPalette{
				Background:  "#ffffff",
				Sidebar:     "#ededef",
				Foreground:  "#202020",
				Primary:     "#292929",
				Titlebar:    "#f5f5f7",
				Card:        "#ffffff",
				Border:      "#e5e5e7",
				Radius:      "8px",
				BorderWidth: "1px",
				Style:       "default",
			},
			Dark: PreviewPalette{
				Background:  "#202022",
				Sidebar:     "#232327",
				Foreground:  "#f1f1f2",
				Primary:     "#ededf0",
				Titlebar:    "#232327",
				Card:        "#2a2a2d",
				Border:      "#39393d",
				Radius:      "8px",
				BorderWidth: "1px",
				Style:       "default",
			},
		},
	}
	readme := "# 默认主题\n\n折栈原生界面风格，保留 macOS 毛玻璃、Windows 亚克力与 Linux 原生实色窗口材质，中性柔和、耐看克制。"
	sum := sha256.Sum256([]byte(m.ID + "\n" + m.Version + "\n" + readme))
	return builtinTheme{
		Manifest: m,
		Readme:   readme,
		Revision: hex.EncodeToString(sum[:6]),
	}
}

func mustLoadEmbeddedBuiltin(id string) builtinTheme {
	dir := path.Join("builtins", id)
	manifestRaw, err := fs.ReadFile(builtinFS, path.Join(dir, "manifest.json"))
	if err != nil {
		panic(fmt.Sprintf("theme: missing builtin manifest for %q: %v", id, err))
	}
	var m Manifest
	if err := json.Unmarshal(manifestRaw, &m); err != nil {
		panic(fmt.Sprintf("theme: invalid builtin manifest for %q: %v", id, err))
	}
	if m.ID != id {
		panic(fmt.Sprintf("theme: builtin manifest id %q != directory %q", m.ID, id))
	}
	m.ID = builtinIDPrefix + id
	m.Source = "builtin"
	m.Preview.Light = sanitizePreviewPalette(m.Preview.Light)
	m.Preview.Dark = sanitizePreviewPalette(m.Preview.Dark)
	if m.Author == "" {
		m.Author = "折栈"
	}
	if m.Version == "" {
		m.Version = "2.0.0"
	}
	if len(m.Modes) == 0 {
		m.Modes = []string{"light", "dark"}
	}

	if m.Category == "" {
		if strings.HasPrefix(id, "stealth-") {
			m.Category = "stealth"
		} else {
			m.Category = "style"
		}
	}

	lightRaw, err := fs.ReadFile(builtinFS, path.Join(dir, "light.css"))
	if err != nil {
		panic(fmt.Sprintf("theme: missing builtin light.css for %q: %v", id, err))
	}
	darkRaw, err := fs.ReadFile(builtinFS, path.Join(dir, "dark.css"))
	if err != nil {
		panic(fmt.Sprintf("theme: missing builtin dark.css for %q: %v", id, err))
	}
	readmeRaw, _ := fs.ReadFile(builtinFS, path.Join(dir, "README.md"))

	sourceLight := strings.TrimSpace(string(lightRaw))
	sourceDark := strings.TrimSpace(string(darkRaw))
	readme := strings.TrimSpace(string(readmeRaw))

	parsedLight, err := parseThemeCSS(sourceLight)
	if err != nil {
		panic(fmt.Sprintf("theme: invalid builtin light.css for %q: %v", id, err))
	}
	parsedDark, err := parseThemeCSS(sourceDark)
	if err != nil {
		panic(fmt.Sprintf("theme: invalid builtin dark.css for %q: %v", id, err))
	}

	assets := make(map[string][]byte)
	h := sha256.New()
	_, _ = h.Write([]byte(m.ID + "\n" + string(manifestRaw) + "\n" + sourceLight + "\n" + sourceDark + "\n" + readme))
	for _, sub := range []string{"images", "fonts"} {
		subDir := path.Join(dir, sub)
		entries, err := fs.ReadDir(builtinFS, subDir)
		if err != nil {
			continue
		}
		for _, entry := range entries {
			if entry.IsDir() {
				continue
			}
			rel := path.Join(sub, entry.Name())
			data, err := fs.ReadFile(builtinFS, path.Join(dir, rel))
			if err != nil {
				panic(fmt.Sprintf("theme: failed reading builtin asset %q/%q: %v", id, rel, err))
			}
			assets[rel] = data
			_, _ = h.Write([]byte("\n" + rel + "\n"))
			_, _ = h.Write(data)
		}
	}
	revision := hex.EncodeToString(h.Sum(nil)[:6])

	lightCSS := parsedLight.render(m.ID, revision)
	darkCSS := parsedDark.render(m.ID, revision)

	return builtinTheme{
		Manifest:       m,
		LightCSS:       lightCSS,
		DarkCSS:        darkCSS,
		SourceLightCSS: sourceLight,
		SourceDarkCSS:  sourceDark,
		Readme:         readme,
		Assets:         assets,
		Revision:       revision,
	}
}

func findBuiltin(id string) (builtinTheme, bool) {
	for _, b := range builtinThemes {
		if b.Manifest.ID == id {
			return b, true
		}
	}
	return builtinTheme{}, false
}

func IsBuiltin(id string) bool {
	_, ok := findBuiltin(id)
	return ok
}
