package theme

import (
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"strings"
)

type builtinPalette struct {
	Background              string
	Foreground              string
	Card                    string
	Popover                 string
	Muted                   string
	MutedForeground         string
	Border                  string
	Input                   string
	Accent                  string
	AccentForeground        string
	Primary                 string
	PrimaryForeground       string
	Secondary               string
	SecondaryForeground     string
	UnreadIndicator         string
	Destructive             string
	Ring                    string
	Sidebar                 string
	SidebarForeground       string
	SidebarAccent           string
	SidebarAccentForeground string
	SidebarBorder           string
	SidebarMutedForeground  string
	ReaderBackground        string
	GlassHighlight          string
}

func renderPaletteCSS(selector string, p builtinPalette) string {
	var b strings.Builder
	fmt.Fprintf(&b, "%s {\n", selector)
	fmt.Fprintf(&b, "  --background: %s;\n", p.Background)
	fmt.Fprintf(&b, "  --foreground: %s;\n", p.Foreground)
	fmt.Fprintf(&b, "  --card: %s;\n", p.Card)
	fmt.Fprintf(&b, "  --card-foreground: %s;\n", p.Foreground)
	fmt.Fprintf(&b, "  --popover: %s;\n", p.Popover)
	fmt.Fprintf(&b, "  --popover-foreground: %s;\n", p.Foreground)
	fmt.Fprintf(&b, "  --muted: %s;\n", p.Muted)
	fmt.Fprintf(&b, "  --muted-foreground: %s;\n", p.MutedForeground)
	fmt.Fprintf(&b, "  --border: %s;\n", p.Border)
	fmt.Fprintf(&b, "  --input: %s;\n", p.Input)
	fmt.Fprintf(&b, "  --accent: %s;\n", p.Accent)
	fmt.Fprintf(&b, "  --accent-foreground: %s;\n", p.AccentForeground)
	fmt.Fprintf(&b, "  --primary: %s;\n", p.Primary)
	fmt.Fprintf(&b, "  --primary-foreground: %s;\n", p.PrimaryForeground)
	fmt.Fprintf(&b, "  --secondary: %s;\n", p.Secondary)
	fmt.Fprintf(&b, "  --secondary-foreground: %s;\n", p.SecondaryForeground)
	fmt.Fprintf(&b, "  --unread-indicator: %s;\n", p.UnreadIndicator)
	fmt.Fprintf(&b, "  --destructive: %s;\n", p.Destructive)
	fmt.Fprintf(&b, "  --ring: %s;\n", p.Ring)
	fmt.Fprintf(&b, "  --sidebar: %s;\n", p.Sidebar)
	fmt.Fprintf(&b, "  --sidebar-foreground: %s;\n", p.SidebarForeground)
	fmt.Fprintf(&b, "  --sidebar-accent: %s;\n", p.SidebarAccent)
	fmt.Fprintf(&b, "  --sidebar-accent-foreground: %s;\n", p.SidebarAccentForeground)
	fmt.Fprintf(&b, "  --sidebar-border: %s;\n", p.SidebarBorder)
	fmt.Fprintf(&b, "  --sidebar-muted-foreground: %s;\n", p.SidebarMutedForeground)
	fmt.Fprintf(&b, "  --reader-background: %s;\n", p.ReaderBackground)
	fmt.Fprintf(&b, "  --glass-highlight: %s;\n", p.GlassHighlight)
	b.WriteString("}\n")
	return b.String()
}

type builtinTheme struct {
	Manifest Manifest
	LightCSS string
	DarkCSS  string
	Readme   string
	Revision string
}

func makeBuiltin(m Manifest, light, dark *builtinPalette, readme string) builtinTheme {
	m.Source = "builtin"
	m.Author = "折栈"
	m.Version = "1.0.0"
	m.Modes = []string{"light", "dark"}
	var lightCSS, darkCSS string
	if light != nil {
		lightCSS = renderPaletteCSS(":root", *light)
		m.Preview.Light = PreviewPalette{
			Background: light.Background,
			Sidebar:    light.Sidebar,
			Foreground: light.Foreground,
			Primary:    light.Primary,
		}
	}
	if dark != nil {
		darkCSS = renderPaletteCSS(":root", *dark)
		m.Preview.Dark = PreviewPalette{
			Background: dark.Background,
			Sidebar:    dark.Sidebar,
			Foreground: dark.Foreground,
			Primary:    dark.Primary,
		}
	}
	sum := sha256.Sum256([]byte(m.ID + "\n" + lightCSS + "\n" + darkCSS + "\n" + readme))
	return builtinTheme{
		Manifest: m,
		LightCSS: lightCSS,
		DarkCSS:  darkCSS,
		Readme:   readme,
		Revision: hex.EncodeToString(sum[:6]),
	}
}

var builtinThemes = buildBuiltinThemes()

func buildBuiltinThemes() []builtinTheme {
	defaultLight := builtinPalette{
		Background: "#ffffff", Foreground: "#202020", Card: "#ffffff", Popover: "#f9f9f9",
		Muted: "#f1f1f2", MutedForeground: "#76767b", Border: "#e5e5e7", Input: "#d9d9dd",
		Accent: "#e8e8ea", AccentForeground: "#222222", Primary: "#292929", PrimaryForeground: "#ffffff",
		Secondary: "#e4e4e7", SecondaryForeground: "#222222", UnreadIndicator: "#b77d4d",
		Destructive: "#c43b36", Ring: "#909097", Sidebar: "rgba(237,237,239,.45)",
		SidebarForeground: "#29292c", SidebarAccent: "rgba(0,0,0,.07)", SidebarAccentForeground: "#202020",
		SidebarBorder: "rgba(0,0,0,.045)", SidebarMutedForeground: "#5e5e64",
		ReaderBackground: "#ffffff", GlassHighlight: "#ffffff",
	}
	defaultDark := builtinPalette{
		Background: "#202022", Foreground: "#f1f1f2", Card: "#2a2a2d", Popover: "#303033",
		Muted: "#2c2c30", MutedForeground: "#a4a4ab", Border: "#39393d", Input: "#4b4b52",
		Accent: "#3b3b41", AccentForeground: "#ffffff", Primary: "#ededf0", PrimaryForeground: "#202022",
		Secondary: "#3b3b41", SecondaryForeground: "#ffffff", UnreadIndicator: "#d09a70",
		Destructive: "#ffaaa4", Ring: "#b1b1ba", Sidebar: "rgba(35,35,39,.45)",
		SidebarForeground: "#eeeef2", SidebarAccent: "rgba(255,255,255,.1)", SidebarAccentForeground: "#ffffff",
		SidebarBorder: "rgba(255,255,255,.055)", SidebarMutedForeground: "#b8b8be",
		ReaderBackground: "#242427", GlassHighlight: "#7b7b85",
	}

	paperLight := builtinPalette{
		Background: "#f8f4ec", Foreground: "#2c251e", Card: "#fdfaf4", Popover: "#fbf7ef",
		Muted: "#eee7da", MutedForeground: "#736657", Border: "#e2d8c7", Input: "#d6cab6",
		Accent: "#e7decb", AccentForeground: "#2c251e", Primary: "#8b5a3c", PrimaryForeground: "#fdfaf4",
		Secondary: "#eae1d1", SecondaryForeground: "#2c251e", UnreadIndicator: "#b5693c",
		Destructive: "#b83e35", Ring: "#a47a5d", Sidebar: "#f1eadc",
		SidebarForeground: "#332a22", SidebarAccent: "rgba(92,65,42,.09)", SidebarAccentForeground: "#2c251e",
		SidebarBorder: "rgba(92,65,42,.10)", SidebarMutedForeground: "#6d5f4f",
		ReaderBackground: "#faf6ee", GlassHighlight: "#fffdf8",
	}
	paperDark := builtinPalette{
		Background: "#1d1a17", Foreground: "#e8e0d5", Card: "#25211d", Popover: "#2b2621",
		Muted: "#2a2520", MutedForeground: "#a89d8e", Border: "#3a332b", Input: "#4b4238",
		Accent: "#383028", AccentForeground: "#f2ebe1", Primary: "#d49b72", PrimaryForeground: "#1d1a17",
		Secondary: "#352e27", SecondaryForeground: "#ede5da", UnreadIndicator: "#d99d6c",
		Destructive: "#f08c82", Ring: "#b88a68", Sidebar: "#171411",
		SidebarForeground: "#e4dcd1", SidebarAccent: "rgba(232,224,213,.09)", SidebarAccentForeground: "#f4ede4",
		SidebarBorder: "rgba(232,224,213,.07)", SidebarMutedForeground: "#a49888",
		ReaderBackground: "#201c18", GlassHighlight: "#6b5f52",
	}

	sageLight := builtinPalette{
		Background: "#f2f6f2", Foreground: "#1f2b22", Card: "#f8fbf8", Popover: "#f5f9f5",
		Muted: "#e4ece4", MutedForeground: "#596b5d", Border: "#d4e0d5", Input: "#c2d2c4",
		Accent: "#dce7dd", AccentForeground: "#1f2b22", Primary: "#3c6e4d", PrimaryForeground: "#f8fbf8",
		Secondary: "#e0ebe1", SecondaryForeground: "#1f2b22", UnreadIndicator: "#4b835e",
		Destructive: "#bf433b", Ring: "#669475", Sidebar: "#e8f0e8",
		SidebarForeground: "#243227", SidebarAccent: "rgba(38,74,49,.09)", SidebarAccentForeground: "#1b271e",
		SidebarBorder: "rgba(38,74,49,.09)", SidebarMutedForeground: "#556859",
		ReaderBackground: "#f5f9f5", GlassHighlight: "#fcfffc",
	}
	sageDark := builtinPalette{
		Background: "#19201b", Foreground: "#e3ece4", Card: "#212a24", Popover: "#263029",
		Muted: "#252f28", MutedForeground: "#97ab9b", Border: "#334137", Input: "#425347",
		Accent: "#2f3d33", AccentForeground: "#edf5ee", Primary: "#84ba95", PrimaryForeground: "#151d17",
		Secondary: "#2c382f", SecondaryForeground: "#e7f0e8", UnreadIndicator: "#8bc29c",
		Destructive: "#f09088", Ring: "#70a380", Sidebar: "#141a16",
		SidebarForeground: "#dfeae0", SidebarAccent: "rgba(227,236,228,.09)", SidebarAccentForeground: "#f1f7f2",
		SidebarBorder: "rgba(227,236,228,.07)", SidebarMutedForeground: "#92a796",
		ReaderBackground: "#1c241e", GlassHighlight: "#546b5a",
	}

	nordLight := builtinPalette{
		Background: "#f2f5f9", Foreground: "#242b38", Card: "#f9fbfd", Popover: "#f5f8fc",
		Muted: "#e5ebf3", MutedForeground: "#5c687c", Border: "#d5dfec", Input: "#c3d0e1",
		Accent: "#dde6f0", AccentForeground: "#242b38", Primary: "#46688f", PrimaryForeground: "#f9fbfd",
		Secondary: "#e1e9f2", SecondaryForeground: "#242b38", UnreadIndicator: "#5e81ac",
		Destructive: "#bf4b54", Ring: "#7393b8", Sidebar: "#e8eef6",
		SidebarForeground: "#2a3342", SidebarAccent: "rgba(46,64,87,.09)", SidebarAccentForeground: "#1f2633",
		SidebarBorder: "rgba(46,64,87,.09)", SidebarMutedForeground: "#58657a",
		ReaderBackground: "#f6f9fc", GlassHighlight: "#ffffff",
	}
	nordDark := builtinPalette{
		Background: "#242933", Foreground: "#e5e9f0", Card: "#2c323f", Popover: "#323947",
		Muted: "#2e3440", MutedForeground: "#9aa5b8", Border: "#3d4657", Input: "#4c566a",
		Accent: "#3b4252", AccentForeground: "#eceff4", Primary: "#88c0d0", PrimaryForeground: "#1d222b",
		Secondary: "#373f4e", SecondaryForeground: "#eceff4", UnreadIndicator: "#81a1c1",
		Destructive: "#e68a93", Ring: "#81a1c1", Sidebar: "#1f242d",
		SidebarForeground: "#e2e7ef", SidebarAccent: "rgba(229,233,240,.09)", SidebarAccentForeground: "#f0f4f8",
		SidebarBorder: "rgba(229,233,240,.07)", SidebarMutedForeground: "#96a2b6",
		ReaderBackground: "#272d38", GlassHighlight: "#5e6a80",
	}

	roseLight := builtinPalette{
		Background: "#faf4f1", Foreground: "#3b3248", Card: "#fffaf7", Popover: "#fcf6f3",
		Muted: "#f1e7e3", MutedForeground: "#7a6d85", Border: "#e5d7d1", Input: "#d8c5be",
		Accent: "#ebe0dc", AccentForeground: "#3b3248", Primary: "#9d4e66", PrimaryForeground: "#fffaf7",
		Secondary: "#eee2de", SecondaryForeground: "#3b3248", UnreadIndicator: "#c46c7a",
		Destructive: "#b83f52", Ring: "#b97288", Sidebar: "#f4eae6",
		SidebarForeground: "#423850", SidebarAccent: "rgba(110,68,86,.09)", SidebarAccentForeground: "#352c41",
		SidebarBorder: "rgba(110,68,86,.09)", SidebarMutedForeground: "#756780",
		ReaderBackground: "#fcf7f4", GlassHighlight: "#fffdfb",
	}
	roseDark := builtinPalette{
		Background: "#1d1a26", Foreground: "#ece6f2", Card: "#252131", Popover: "#2b2638",
		Muted: "#292435", MutedForeground: "#a89db8", Border: "#3b344d", Input: "#4c4362",
		Accent: "#352e46", AccentForeground: "#f5f0fa", Primary: "#e5a3b0", PrimaryForeground: "#1d1a26",
		Secondary: "#322c42", SecondaryForeground: "#f0eaf6", UnreadIndicator: "#ebbcba",
		Destructive: "#f08c9d", Ring: "#c98b9c", Sidebar: "#17141f",
		SidebarForeground: "#e6dfee", SidebarAccent: "rgba(236,230,242,.09)", SidebarAccentForeground: "#f6f1fb",
		SidebarBorder: "rgba(236,230,242,.07)", SidebarMutedForeground: "#a296b2",
		ReaderBackground: "#201d2a", GlassHighlight: "#695d82",
	}

	midnightLight := builtinPalette{
		Background: "#f3f5fa", Foreground: "#1f2438", Card: "#fafbfe", Popover: "#f6f8fd",
		Muted: "#e6eaf4", MutedForeground: "#5e657d", Border: "#d6dcec", Input: "#c3cce2",
		Accent: "#dfe4f2", AccentForeground: "#1f2438", Primary: "#3d59a1", PrimaryForeground: "#fafbfe",
		Secondary: "#e2e7f4", SecondaryForeground: "#1f2438", UnreadIndicator: "#5a6fd1",
		Destructive: "#c43f56", Ring: "#6680c4", Sidebar: "#eaeef7",
		SidebarForeground: "#252b42", SidebarAccent: "rgba(45,62,112,.09)", SidebarAccentForeground: "#1a1f32",
		SidebarBorder: "rgba(45,62,112,.09)", SidebarMutedForeground: "#596078",
		ReaderBackground: "#f7f9fd", GlassHighlight: "#ffffff",
	}
	midnightDark := builtinPalette{
		Background: "#1a1b26", Foreground: "#d5ddf5", Card: "#212333", Popover: "#26293b",
		Muted: "#242738", MutedForeground: "#8e96b8", Border: "#333852", Input: "#43496a",
		Accent: "#2f334d", AccentForeground: "#e6ecff", Primary: "#7aa2f7", PrimaryForeground: "#151620",
		Secondary: "#2c3048", SecondaryForeground: "#dce3fa", UnreadIndicator: "#89b4fa",
		Destructive: "#f7768e", Ring: "#7aa2f7", Sidebar: "#151620",
		SidebarForeground: "#cfd7f0", SidebarAccent: "rgba(213,221,245,.09)", SidebarAccentForeground: "#edf1ff",
		SidebarBorder: "rgba(213,221,245,.07)", SidebarMutedForeground: "#8b93b5",
		ReaderBackground: "#1d1f2c", GlassHighlight: "#565f89",
	}

	inkLight := builtinPalette{
		Background: "#ffffff", Foreground: "#111111", Card: "#ffffff", Popover: "#fafafa",
		Muted: "#f2f2f2", MutedForeground: "#5c5c5c", Border: "#dcdcdc", Input: "#c8c8c8",
		Accent: "#ebebeb", AccentForeground: "#111111", Primary: "#111111", PrimaryForeground: "#ffffff",
		Secondary: "#ececec", SecondaryForeground: "#111111", UnreadIndicator: "#222222",
		Destructive: "#b82525", Ring: "#555555", Sidebar: "#f7f7f7",
		SidebarForeground: "#141414", SidebarAccent: "rgba(0,0,0,.07)", SidebarAccentForeground: "#000000",
		SidebarBorder: "rgba(0,0,0,.09)", SidebarMutedForeground: "#555555",
		ReaderBackground: "#ffffff", GlassHighlight: "#ffffff",
	}
	inkDark := builtinPalette{
		Background: "#000000", Foreground: "#f2f2f2", Card: "#0b0b0c", Popover: "#121214",
		Muted: "#141416", MutedForeground: "#9e9ea6", Border: "#26262a", Input: "#38383e",
		Accent: "#1e1e22", AccentForeground: "#ffffff", Primary: "#f5f5f5", PrimaryForeground: "#000000",
		Secondary: "#1c1c20", SecondaryForeground: "#f2f2f2", UnreadIndicator: "#e5e5e5",
		Destructive: "#ff8c87", Ring: "#a0a0a8", Sidebar: "#050506",
		SidebarForeground: "#ededed", SidebarAccent: "rgba(255,255,255,.10)", SidebarAccentForeground: "#ffffff",
		SidebarBorder: "rgba(255,255,255,.09)", SidebarMutedForeground: "#9999a1",
		ReaderBackground: "#050506", GlassHighlight: "#4a4a52",
	}

	amberLight := builtinPalette{
		Background: "#fbf6e8", Foreground: "#302617", Card: "#fffcf2", Popover: "#fdf8ea",
		Muted: "#f1e7ce", MutedForeground: "#786649", Border: "#e4d6b5", Input: "#d6c39c",
		Accent: "#ebe0c3", AccentForeground: "#302617", Primary: "#9c5e18", PrimaryForeground: "#fffcf2",
		Secondary: "#eee3c7", SecondaryForeground: "#302617", UnreadIndicator: "#c27824",
		Destructive: "#ba3e2f", Ring: "#b8823c", Sidebar: "#f4ebd4",
		SidebarForeground: "#382c1b", SidebarAccent: "rgba(120,82,28,.09)", SidebarAccentForeground: "#292013",
		SidebarBorder: "rgba(120,82,28,.10)", SidebarMutedForeground: "#736144",
		ReaderBackground: "#fdf9ee", GlassHighlight: "#fffef8",
	}
	amberDark := builtinPalette{
		Background: "#1f1b15", Foreground: "#efe5d1", Card: "#28221a", Popover: "#2f281f",
		Muted: "#2d261d", MutedForeground: "#b2a082", Border: "#403628", Input: "#534634",
		Accent: "#3b3224", AccentForeground: "#f7efde", Primary: "#e3a84f", PrimaryForeground: "#1c1812",
		Secondary: "#372e21", SecondaryForeground: "#f2e8d4", UnreadIndicator: "#e6ae56",
		Destructive: "#f08a7a", Ring: "#c99442", Sidebar: "#191510",
		SidebarForeground: "#eae0cb", SidebarAccent: "rgba(239,229,209,.09)", SidebarAccentForeground: "#f7efdf",
		SidebarBorder: "rgba(239,229,209,.07)", SidebarMutedForeground: "#aa987a",
		ReaderBackground: "#221d17", GlassHighlight: "#736149",
	}

	celadonLight := builtinPalette{
		Background: "#f0f7f7", Foreground: "#1c2c30", Card: "#f7fcfc", Popover: "#f3fafa",
		Muted: "#e0eeee", MutedForeground: "#546e73", Border: "#cde0e1", Input: "#b8d2d4",
		Accent: "#d7e8e9", AccentForeground: "#1c2c30", Primary: "#2c737a", PrimaryForeground: "#f7fcfc",
		Secondary: "#dcecec", SecondaryForeground: "#1c2c30", UnreadIndicator: "#368a91",
		Destructive: "#bf4348", Ring: "#559aa1", Sidebar: "#e5f1f1",
		SidebarForeground: "#213338", SidebarAccent: "rgba(33,82,88,.09)", SidebarAccentForeground: "#172629",
		SidebarBorder: "rgba(33,82,88,.09)", SidebarMutedForeground: "#506a6f",
		ReaderBackground: "#f4fafa", GlassHighlight: "#fbffff",
	}
	celadonDark := builtinPalette{
		Background: "#162124", Foreground: "#e0eff0", Card: "#1d2b2f", Popover: "#223237",
		Muted: "#203034", MutedForeground: "#92aeb3", Border: "#2f4348", Input: "#3e575e",
		Accent: "#2a3e43", AccentForeground: "#eef7f8", Primary: "#6fc2c7", PrimaryForeground: "#121c1f",
		Secondary: "#273a3f", SecondaryForeground: "#e6f3f4", UnreadIndicator: "#78cbd0",
		Destructive: "#f08d93", Ring: "#5faeb3", Sidebar: "#111a1d",
		SidebarForeground: "#dbecee", SidebarAccent: "rgba(224,239,240,.09)", SidebarAccentForeground: "#eef8f8",
		SidebarBorder: "rgba(224,239,240,.07)", SidebarMutedForeground: "#8da9ae",
		ReaderBackground: "#192528", GlassHighlight: "#4e6d75",
	}

	cinnabarLight := builtinPalette{
		Background: "#faf8f6", Foreground: "#241f1e", Card: "#ffffff", Popover: "#fcfaf8",
		Muted: "#f0ece9", MutedForeground: "#736866", Border: "#e4ddd9", Input: "#d6ccc7",
		Accent: "#ebe4e0", AccentForeground: "#241f1e", Primary: "#9e3630", PrimaryForeground: "#ffffff",
		Secondary: "#ede7e3", SecondaryForeground: "#241f1e", UnreadIndicator: "#b8433c",
		Destructive: "#b52d28", Ring: "#b85c56", Sidebar: "#f3efec",
		SidebarForeground: "#2b2524", SidebarAccent: "rgba(112,48,44,.08)", SidebarAccentForeground: "#201b1a",
		SidebarBorder: "rgba(92,62,58,.09)", SidebarMutedForeground: "#6e6361",
		ReaderBackground: "#fcfaf8", GlassHighlight: "#ffffff",
	}
	cinnabarDark := builtinPalette{
		Background: "#1c1919", Foreground: "#f0eae8", Card: "#252020", Popover: "#2b2525",
		Muted: "#292323", MutedForeground: "#ab9d9b", Border: "#3b3232", Input: "#4d4141",
		Accent: "#362d2d", AccentForeground: "#f7f2f0", Primary: "#e07b72", PrimaryForeground: "#1c1919",
		Secondary: "#332a2a", SecondaryForeground: "#f2ecea", UnreadIndicator: "#e5857c",
		Destructive: "#ff9991", Ring: "#c76c64", Sidebar: "#161313",
		SidebarForeground: "#ebe4e2", SidebarAccent: "rgba(240,234,232,.09)", SidebarAccentForeground: "#f8f3f1",
		SidebarBorder: "rgba(240,234,232,.07)", SidebarMutedForeground: "#a49694",
		ReaderBackground: "#201c1c", GlassHighlight: "#6b5a59",
	}

	return []builtinTheme{
		makeBuiltin(Manifest{
			ID:          DefaultThemeID,
			Name:        "默认",
			Description: "折栈原生极简黑白灰与通透毛玻璃侧栏，清爽克制。",
		}, &defaultLight, &defaultDark, "# 默认\n\n折栈原生外观，浅色明净、深色沉稳，保留各桌面平台的原生半透明侧栏质感。"),
		makeBuiltin(Manifest{
			ID:          "paper",
			Name:        "纸墨",
			Description: "象牙暖米纸张与低蓝光暖炭夜读，适合长时间深度阅读。",
			CodeTheme:   ModePair{Light: "base16/atelier-plateau-light", Dark: "base16/atelier-plateau"},
		}, &paperLight, &paperDark, "# 纸墨\n\n模拟精装书暖米纸面与温润墨色，深色模式降低蓝光刺激，适合连续长文阅读。"),
		makeBuiltin(Manifest{
			ID:          "sage",
			Name:        "青岚",
			Description: "低饱和淡茶灰绿纸面与深林暗苔，温和舒缓视觉疲劳。",
			CodeTheme:   ModePair{Light: "base16/atelier-forest-light", Dark: "base16/atelier-forest"},
		}, &sageLight, &sageDark, "# 青岚\n\n克制的灰绿色阶平衡护眼与高级感，浅色如淡茶清雾，深色如静谧林苔。"),
		makeBuiltin(Manifest{
			ID:          "nord",
			Name:        "霜蓝",
			Description: "雪雾冷灰蓝与极地冰夜配色，理性耐看。",
			CodeTheme:   ModePair{Light: "stackoverflow-light", Dark: "nord"},
		}, &nordLight, &nordDark, "# 霜蓝\n\n汲取北欧低饱和灰蓝色调，清晰克制，适合资讯浏览与技术阅读。"),
		makeBuiltin(Manifest{
			ID:          "rose",
			Name:        "暮霞",
			Description: "低饱和暖粉晨雾与暮色深紫炭灰，柔和富有氛围感。",
			CodeTheme:   ModePair{Light: "rose-pine-dawn", Dark: "rose-pine"},
		}, &roseLight, &roseDark, "# 暮霞\n\n柔和的暖粉与松紫色阶，在保持清晰可读的同时带来温和宁静的阅读氛围。"),
		makeBuiltin(Manifest{
			ID:          "midnight",
			Name:        "星夜",
			Description: "清爽冷靛白底与深邃星夜靛蓝，技术文章与对话体验出众。",
			CodeTheme:   ModePair{Light: "tokyo-night-light", Dark: "tokyo-night-dark"},
		}, &midnightLight, &midnightDark, "# 星夜\n\n以冷靛与深邃夜蓝为主轴，突出层次与代码可读性，适合高频技术阅读与 AI 对话。"),
		makeBuiltin(Manifest{
			ID:          "ink",
			Name:        "玄墨",
			Description: "锐利高对比印刷报刊白与极简 OLED 纯黑。",
			CodeTheme:   ModePair{Light: "grayscale", Dark: "ir-black"},
		}, &inkLight, &inkDark, "# 玄墨\n\n纯粹黑白高对比排版，深色模式采用真纯黑底色，契合 OLED 屏幕与极简主义偏好。"),
		makeBuiltin(Manifest{
			ID:          "amber",
			Name:        "琥珀",
			Description: "温润旧书暖米黄与深烘焙咖啡暖金，复古沉浸。",
			CodeTheme:   ModePair{Light: "base16/atelier-dune-light", Dark: "base16/atelier-dune"},
		}, &amberLight, &amberDark, "# 琥珀\n\n柔和的暖黄与琥珀金褐搭配，营造复古杂志与午后书房的沉浸阅读感。"),
		makeBuiltin(Manifest{
			ID:          "celadon",
			Name:        "霁青",
			Description: "雨过天青淡瓷白与深海青黛，清澈通透。",
			CodeTheme:   ModePair{Light: "base16/atelier-lakeside-light", Dark: "base16/atelier-lakeside"},
		}, &celadonLight, &celadonDark, "# 霁青\n\n取意雨后天青与深海青黛，色感澄净明朗，久看依然清爽。"),
		makeBuiltin(Manifest{
			ID:          "cinnabar",
			Name:        "绛砂",
			Description: "宣纸素白与乌木黑灰，佐以沉稳朱砂印章红点睛。",
			CodeTheme:   ModePair{Light: "base16/atelier-heath-light", Dark: "base16/atelier-heath"},
		}, &cinnabarLight, &cinnabarDark, "# 绛砂\n\n正文保持克制中性灰黑，在选中态与关键操作处点缀古籍朱砂绛红，沉稳有力。"),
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
