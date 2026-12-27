package desktop

import (
	"log/slog"
	"sync/atomic"

	"github.com/coolerks/Fealdhord/frontend/src/i18n"
	"github.com/wailsapp/wails/v3/pkg/application"
)

type menuCatalog map[string]string

var currentMenu atomic.Pointer[menuCatalog]
var defaultMenu, _ = i18n.Catalog("zh-Hans")

func MenuText(key string) string {
	if labels := currentMenu.Load(); labels != nil && (*labels)[key] != "" {
		return (*labels)[key]
	}
	return defaultMenu[key]
}

// InstallLanguage 在主线程更新现有菜单项，保留快捷键、权限及事件处理器。
func InstallLanguage(app *application.App, updateTray func()) {
	app.Event.On("fealdhord:ui-language", func(event *application.CustomEvent) {
		locale, ok := event.Data.(string)
		if !ok {
			return
		}
		data, ok := i18n.Catalog(locale)
		if !ok {
			slog.Warn("忽略未知界面语言", "component", "desktop", "code", "unsupported_locale")
			return
		}
		labels := menuCatalog(data)
		application.InvokeSync(func() {
			currentMenu.Store(&labels)
			updateTray()
			if updateMenuLanguage != nil {
				updateMenuLanguage()
			}
			slog.Debug("桌面菜单语言已更新", "component", "desktop", "locale", locale)
		})
	})
}

var updateMenuLanguage func()
