// Package theme 管理内置与本地自定义主题包、资产托管、目录监听及导入导出。
package theme

import "encoding/json"

const (
	DefaultThemeID = "default"

	MaxCSSBytes     = 512 << 10 // 512 KiB
	MaxReadmeBytes  = 512 << 10 // 512 KiB
	MaxFontBytes    = 10 << 20  // 10 MiB
	MaxImageBytes   = 8 << 20   // 8 MiB
	MaxPackageBytes = 64 << 20  // 64 MiB
	MaxPackageFiles = 256
	MaxPackageDepth = 8
	MaxNameRunes    = 64
	MaxDescRunes    = 240
	MaxAuthorRunes  = 64
	MaxVersionRunes = 32
	MaxURLBytes     = 1024
)

type ModePair struct {
	Light string `json:"light,omitempty"`
	Dark  string `json:"dark,omitempty"`
}

// UnmarshalJSON 兼容单字符串或 { "light": "...", "dark": "..." } 两种写法。
func (m *ModePair) UnmarshalJSON(data []byte) error {
	var single string
	if err := json.Unmarshal(data, &single); err == nil {
		m.Light = single
		m.Dark = single
		return nil
	}
	type alias ModePair
	var pair alias
	if err := json.Unmarshal(data, &pair); err != nil {
		return err
	}
	*m = ModePair(pair)
	return nil
}

type PreviewPalette struct {
	Background  string `json:"background,omitempty"`
	Sidebar     string `json:"sidebar,omitempty"`
	Foreground  string `json:"foreground,omitempty"`
	Primary     string `json:"primary,omitempty"`
	Titlebar    string `json:"titlebar,omitempty"`
	Card        string `json:"card,omitempty"`
	Border      string `json:"border,omitempty"`
	Radius      string `json:"radius,omitempty"`
	BorderWidth string `json:"borderWidth,omitempty"`
	Shadow      string `json:"shadow,omitempty"`
	Style       string `json:"style,omitempty"`
}

type PreviewPalettes struct {
	Light PreviewPalette `json:"light,omitempty"`
	Dark  PreviewPalette `json:"dark,omitempty"`
}

type Manifest struct {
	ID            string          `json:"id"`
	Name          string          `json:"name"`
	Description   string          `json:"description,omitempty"`
	Author        string          `json:"author,omitempty"`
	URL           string          `json:"url,omitempty"`
	Version       string          `json:"version,omitempty"`
	Modes         []string        `json:"modes,omitempty"`
	Source        string          `json:"source,omitempty"`   // "builtin" | "user" | "ai"
	Category      string          `json:"category,omitempty"` // "style" | "stealth"
	Readme        string          `json:"readme,omitempty"`
	Preview       PreviewPalettes `json:"preview,omitempty"`
	PreviewImages ModePair        `json:"previewImages,omitempty"`
	CodeTheme     ModePair        `json:"codeTheme,omitempty"`
}

type Summary struct {
	Manifest         Manifest `json:"manifest"`
	Builtin          bool     `json:"builtin"`
	Source           string   `json:"source"`
	HasLight         bool     `json:"hasLight"`
	HasDark          bool     `json:"hasDark"`
	HasReadme        bool     `json:"hasReadme"`
	ReadmePath       string   `json:"readmePath,omitempty"`
	PreviewImageURLs ModePair `json:"previewImageUrls,omitempty"`
	Fonts            []string `json:"fonts,omitempty"`
	Images           []string `json:"images,omitempty"`
	Revision         string   `json:"revision"`
}

type Detail struct {
	Summary        Summary `json:"summary"`
	LightCSS       string  `json:"lightCss,omitempty"`
	DarkCSS        string  `json:"darkCss,omitempty"`
	ReadmeMarkdown string  `json:"readmeMarkdown,omitempty"`
	sourceCSS      ModePair
}

type SaveInput struct {
	ID          string   `json:"id"`
	Name        string   `json:"name"`
	Description string   `json:"description,omitempty"`
	Author      string   `json:"author,omitempty"`
	URL         string   `json:"url,omitempty"`
	Version     string   `json:"version,omitempty"`
	Source      string   `json:"source,omitempty"`
	LightCSS    string   `json:"lightCss,omitempty"`
	DarkCSS     string   `json:"darkCss,omitempty"`
	Readme      string   `json:"readme,omitempty"`
	CodeTheme   ModePair `json:"codeTheme,omitempty"`
}

type SaveResult struct {
	Summary  Summary  `json:"summary"`
	Warnings []string `json:"warnings,omitempty"`
}

type ImportZipResult struct {
	Summary    Summary `json:"summary"`
	Conflict   bool    `json:"conflict,omitempty"`
	ConflictID string  `json:"conflictId,omitempty"`
	Message    string  `json:"message,omitempty"`
}

type ActiveCSS struct {
	LightThemeID   string `json:"lightThemeId"`
	DarkThemeID    string `json:"darkThemeId"`
	LightCSS       string `json:"lightCss,omitempty"`
	DarkCSS        string `json:"darkCss,omitempty"`
	LightCodeTheme string `json:"lightCodeTheme,omitempty"`
	DarkCodeTheme  string `json:"darkCodeTheme,omitempty"`
	LightRevision  string `json:"lightRevision,omitempty"`
	DarkRevision   string `json:"darkRevision,omitempty"`
}

type ChangedEvent struct {
	Reason        string `json:"reason"` // "watch" | "save" | "delete" | "import" | "fallback" | "apply"
	ThemeID       string `json:"themeId,omitempty"`
	FallbackLight bool   `json:"fallbackLight,omitempty"`
	FallbackDark  bool   `json:"fallbackDark,omitempty"`
}

type AppliedEvent struct {
	LightThemeID     string `json:"lightThemeId"`
	DarkThemeID      string `json:"darkThemeId"`
	Appearance       string `json:"appearance,omitempty"`
	PrevLightThemeID string `json:"prevLightThemeId,omitempty"`
	PrevDarkThemeID  string `json:"prevDarkThemeId,omitempty"`
	PrevAppearance   string `json:"prevAppearance,omitempty"`
	ByAI             bool   `json:"byAi,omitempty"`
	AppliedThemeName string `json:"appliedThemeName,omitempty"`
}
