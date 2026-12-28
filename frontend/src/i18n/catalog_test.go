package i18n

import "testing"

func TestMenuCatalog(t *testing.T) {
	for _, locale := range []string{"en", "zh-Hans", "zh-Hant", "ko", "ja", "es", "pt", "de", "fr", "ru"} {
		labels, ok := Catalog(locale)
		if !ok {
			t.Fatalf("语言资源缺失 %s", locale)
		}
		for _, key := range []string{
			"cmd_quit", "menu_files", "menu_file", "today_export", "exportUI_markdownFile",
			"theme_zip", "theme_single", "theme_export", "dialog_theme", "dialog_css", "skillUI_import",
			"dialog_skill", "logView_folder", "logView_export", "dialog_log", "attach_add", "group_add",
			"workspaceDir_default", "dialog_mermaid", "files_save", "dialog_all", "backupUI_export",
			"dialog_backup", "dialog_pickBackup",
		} {
			if labels[key] == "" {
				t.Errorf("%s 缺少原生界面资源 %s", locale, key)
			}
		}
	}
	for _, invalid := range []string{"", "../en", "zh", "it", "de.json", "/en"} {
		if _, ok := Catalog(invalid); ok {
			t.Errorf("意外加载 %s", invalid)
		}
	}
}
