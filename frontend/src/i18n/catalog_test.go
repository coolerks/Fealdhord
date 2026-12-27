package i18n

import "testing"

func TestMenuCatalog(t *testing.T) {
	for _, locale := range []string{"en", "zh-Hans", "zh-Hant", "ko", "ja", "es", "pt", "de", "fr", "ru"} {
		labels, ok := Catalog(locale)
		if !ok || labels["cmd_quit"] == "" || labels["menu_files"] == "" || labels["menu_file"] == "" {
			t.Errorf("菜单不完整 %s", locale)
		}
	}
	for _, invalid := range []string{"", "../en", "zh", "it", "de.json", "/en"} {
		if _, ok := Catalog(invalid); ok {
			t.Errorf("意外加载 %s", invalid)
		}
	}
}
