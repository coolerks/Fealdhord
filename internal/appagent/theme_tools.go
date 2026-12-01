package appagent

import (
	"context"
	"strings"

	"github.com/coolerks/Fealdhord/internal/theme"
)

type themeSaveToolInput struct {
	ID             string `json:"id" jsonschema:"required,description=主题唯一标识（小写字母、数字和短横线，如 warm-tea）"`
	Name           string `json:"name" jsonschema:"required,description=主题显示名称（如 暖茶）"`
	Description    string `json:"description,omitempty" jsonschema:"description=主题简短说明"`
	Author         string `json:"author,omitempty" jsonschema:"description=作者名，默认 AI"`
	URL            string `json:"url,omitempty" jsonschema:"description=可选主页或参考链接（http/https）"`
	LightCSS       string `json:"light_css,omitempty" jsonschema:"description=浅色模式 CSS（light.css 内容），与 dark_css 至少提供其一"`
	DarkCSS        string `json:"dark_css,omitempty" jsonschema:"description=深色模式 CSS（dark.css 内容），与 light_css 至少提供其一"`
	Readme         string `json:"readme,omitempty" jsonschema:"description=可选主题介绍 Markdown（README.md）"`
	LightCodeTheme string `json:"light_code_theme,omitempty" jsonschema:"description=可选浅色推荐代码高亮主题 ID"`
	DarkCodeTheme  string `json:"dark_code_theme,omitempty" jsonschema:"description=可选深色推荐代码高亮主题 ID"`
}

type themeApplyToolInput struct {
	LightThemeID string `json:"light_theme_id,omitempty" jsonschema:"description=应用到浅色模式的主题 ID（留空保持不变）"`
	DarkThemeID  string `json:"dark_theme_id,omitempty" jsonschema:"description=应用到深色模式的主题 ID（留空保持不变）"`
	Appearance   string `json:"appearance,omitempty" jsonschema:"description=可选同时切换外观模式：light / dark / system"`
}

func registerThemeTools(r *Registry, svc *theme.Service) {
	Register(r, "theme.list", "列出折栈全部内置与自定义主题，以及当前浅色和深色模式激活的主题 ID", false, func(ctx context.Context, _ empty) any {
		active, _ := svc.ActiveCSS(ctx)
		return map[string]any{
			"themes":         svc.List(),
			"light_theme_id": active.LightThemeID,
			"dark_theme_id":  active.DarkThemeID,
		}
	})

	Register(r, "theme.get", "读取指定主题的完整清单、浅色与深色 CSS 及说明文档", false, func(_ context.Context, input id) any {
		detail, err := svc.Get(strings.TrimSpace(input.ID))
		if err != nil {
			return map[string]string{"error": err.Error()}
		}
		return detail
	})

	Register(r, "theme.save", "创建或更新自定义主题（写入 light.css 与 dark.css），禁止外链资源并返回对比度提醒", false, func(_ context.Context, input themeSaveToolInput) any {
		author := strings.TrimSpace(input.Author)
		if author == "" {
			author = "AI"
		}
		res, err := svc.Save(theme.SaveInput{
			ID:          strings.TrimSpace(input.ID),
			Name:        strings.TrimSpace(input.Name),
			Description: strings.TrimSpace(input.Description),
			Author:      author,
			URL:         strings.TrimSpace(input.URL),
			Source:      "ai",
			LightCSS:    input.LightCSS,
			DarkCSS:     input.DarkCSS,
			Readme:      input.Readme,
			CodeTheme: theme.ModePair{
				Light: strings.TrimSpace(input.LightCodeTheme),
				Dark:  strings.TrimSpace(input.DarkCodeTheme),
			},
		})
		if err != nil {
			return map[string]string{"error": err.Error()}
		}
		return res
	})

	Register(r, "theme.apply", "实时切换折栈的浅色主题、深色主题或外观模式（light/dark/system），立即生效且用户可一键撤销", false, func(ctx context.Context, input themeApplyToolInput) any {
		evt, err := svc.Apply(ctx, strings.TrimSpace(input.LightThemeID), strings.TrimSpace(input.DarkThemeID), strings.TrimSpace(input.Appearance), true)
		if err != nil {
			return map[string]string{"error": err.Error()}
		}
		return evt
	})

	Register(r, "theme.delete", "删除指定的自定义主题（不可删除内置主题），需用户确认", true, func(ctx context.Context, input id) any {
		if err := svc.Delete(ctx, strings.TrimSpace(input.ID)); err != nil {
			return map[string]string{"error": err.Error()}
		}
		return map[string]any{"deleted": true, "id": strings.TrimSpace(input.ID)}
	})
}
