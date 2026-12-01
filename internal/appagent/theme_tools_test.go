package appagent

import (
	"context"
	"encoding/json"
	"testing"

	"github.com/coolerks/Fealdhord/internal/theme"
)

func TestBuiltinThemeDesignerSkillReadOnlyAndToggle(t *testing.T) {
	dir := t.TempDir()
	platform := NewPlatform(NewRegistry(), dir)
	defer platform.Shutdown()

	skills := platform.Skills()
	var found *Skill
	for i := range skills {
		if skills[i].Name == builtinThemeDesignerName {
			found = &skills[i]
			break
		}
	}
	if found == nil || !found.Builtin || !found.Enabled {
		t.Fatalf("应默认包含启用的内置只读 theme-designer Skill: %+v", found)
	}

	details, err := platform.skillDetails(builtinThemeDesignerName)
	if err != nil || !details.Builtin || len(details.Resources) < 2 {
		t.Fatalf("读取内置 Skill 详情失败: err=%v details=%+v", err, details)
	}

	// 不可覆盖或删除内置 Skill
	if _, err := platform.saveSkill(themeDesignerSkillMD, true); err == nil {
		t.Fatalf("内置 Skill 应禁止覆盖保存")
	}
	if err := platform.removeSkill(builtinThemeDesignerName); err == nil {
		t.Fatalf("内置 Skill 应禁止删除")
	}

	// 支持启停并持久化状态
	disabled, err := platform.setSkillEnabled(builtinThemeDesignerName, false)
	if err != nil || disabled.Enabled {
		t.Fatalf("禁用内置 Skill 失败: err=%v skill=%+v", err, disabled)
	}
	if _, err := platform.SkillReferences([]string{builtinThemeDesignerName}); err == nil {
		t.Fatalf("禁用后不应允许作为对话 Skill 引用")
	}
	enabled, err := platform.setSkillEnabled(builtinThemeDesignerName, true)
	if err != nil || !enabled.Enabled {
		t.Fatalf("重新启用内置 Skill 失败: err=%v", err)
	}
	refs, err := platform.SkillReferences([]string{builtinThemeDesignerName})
	if err != nil || len(refs) != 1 || refs[0].Name != builtinThemeDesignerName {
		t.Fatalf("启用后应可作为对话 Skill 引用: err=%v refs=%+v", err, refs)
	}
}

func TestThemeToolsSaveAndApply(t *testing.T) {
	activeLight, activeDark, appearance := theme.DefaultThemeID, theme.DefaultThemeID, "system"
	svc := theme.NewService(t.TempDir(), theme.Hooks{
		GetActive: func(context.Context) (string, string, string, error) {
			return activeLight, activeDark, appearance, nil
		},
		SetActive: func(_ context.Context, l, d, a string) error {
			activeLight, activeDark, appearance = l, d, a
			return nil
		},
	})
	defer svc.Close()

	reg := Builtins(Services{Themes: svc})
	findTool := func(name string) Tool {
		for _, tool := range reg.Tools() {
			if tool.Name == name {
				return tool
			}
		}
		t.Fatalf("未注册工具 %s", name)
		return Tool{}
	}
	saveArgs, _ := json.Marshal(map[string]any{
		"id":        "tea-mist",
		"name":      "茶雾",
		"light_css": ":root { --background: #f5f5f0; --foreground: #22221e; --primary: #4a6b53; --primary-foreground: #ffffff; }",
		"dark_css":  ":root { --background: #1b1d1a; --foreground: #e6eae3; --primary: #8ab896; --primary-foreground: #141713; }",
	})
	if _, err := reg.execute(context.Background(), "test", findTool("theme.save"), saveArgs); err != nil {
		t.Fatalf("theme.save 失败: %v", err)
	}
	applyArgs, _ := json.Marshal(map[string]any{
		"light_theme_id": "tea-mist",
		"dark_theme_id":  "tea-mist",
		"appearance":     "dark",
	})
	if _, err := reg.execute(context.Background(), "test", findTool("theme.apply"), applyArgs); err != nil {
		t.Fatalf("theme.apply 失败: %v", err)
	}
	if activeLight != "tea-mist" || activeDark != "tea-mist" || appearance != "dark" {
		t.Fatalf("theme.apply 未正确生效: light=%s dark=%s appearance=%s", activeLight, activeDark, appearance)
	}
}
