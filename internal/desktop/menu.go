// Package desktop 装配原生窗口与菜单，业务命令统一交给前端执行器。
package desktop

import (
	"runtime"
	"sync"

	"github.com/wailsapp/wails/v3/pkg/application"
	"github.com/wailsapp/wails/v3/pkg/events"
)

const CommandEventName = "fealdhord:command"

const (
	defaultWidth  = 1000
	defaultHeight = 640
	macWidth      = 1240
	macHeight     = 800
	minWidth      = 640
	minHeight     = 400
)

type CommandEvent struct {
	ID string `json:"id"`
}

func WindowOptions() application.WebviewWindowOptions {
	width, height := initialWindowSize()
	options := application.WebviewWindowOptions{
		Title: "折栈", Width: width, Height: height, MinWidth: minWidth, MinHeight: minHeight, URL: "/",
		Hidden: true, DevToolsEnabled: true, InitialPosition: application.WindowCentered,
		Frameless:        runtime.GOOS == "windows" || (runtime.GOOS == "linux" && !usesGTKWindowFrame),
		BackgroundType:   application.BackgroundTypeTransparent,
		BackgroundColour: application.NewRGBA(0, 0, 0, 0), DefaultContextMenuDisabled: true,
		Mac: application.MacWindow{Backdrop: application.MacBackdropTransparent, TitleBar: application.MacTitleBarHiddenInset, InvisibleTitleBarHeight: 52},
		// 由宿主窗口先处理边缘缩放，再把客户区鼠标事件交给 WebView2。
		Windows: application.WindowsWindow{WebView2CompositionHosting: true},
	}
	if runtime.GOOS != "darwin" {
		options.BackgroundType = application.BackgroundTypeSolid
		options.BackgroundColour = application.NewRGB(245, 245, 247)
	}
	configureWindowsBackdrop(&options)
	return options
}

func initialWindowSize() (int, int) {
	if runtime.GOOS == "darwin" {
		return macWidth, macHeight
	}
	return defaultWidth, defaultHeight
}

// ShowMainWindow fits the window to the active display before its first paint.
func ShowMainWindow(app *application.App, window *application.WebviewWindow) {
	prepareGTKWindowFrame(window)
	var once sync.Once
	window.OnWindowEvent(events.Common.WindowRuntimeReady, func(*application.WindowEvent) {
		once.Do(func() {
			screen, _ := window.GetScreen()
			if screen == nil || screen.WorkArea.Width <= 0 || screen.WorkArea.Height <= 0 {
				screen = app.Screen.GetPrimary()
			}
			if screen != nil {
				area := screen.WorkArea
				if area.Width > 0 && area.Height > 0 {
					targetWidth, targetHeight := initialWindowSize()
					width := min(targetWidth, area.Width*9/10)
					height := min(targetHeight, area.Height*9/10)
					window.SetMinSize(min(minWidth, width), min(minHeight, height))
					window.SetSize(width, height)
					if runtime.GOOS == "darwin" {
						// AppKit centers in the selected screen's visible frame in points.
						window.SetScreen(screen)
					} else {
						window.SetPosition(area.X+(area.Width-width)/2, area.Y+(area.Height-height)/2)
					}
				}
			}
			installWindowSidebarMaterial(window)
			installReaderTrackpadMonitor(app, window)
			window.Show()
		})
	})
}

func InstallMenu(app *application.App, developerMode bool, openDeveloperTools func()) func(bool, int64) {
	if runtime.GOOS != "darwin" {
		return nil
	} // Windows/Linux 的菜单由前端 Menubar 实现。
	menu := application.NewMenu()
	items := make(map[*application.MenuItem]string)
	add := func(target *application.Menu, id, key string) {
		item := target.Add(MenuText("cmd_" + id)).OnClick(func(*application.Context) { app.Event.Emit(CommandEventName, CommandEvent{ID: id}) })
		items[item] = "cmd_" + id
		if key != "" {
			item.SetAccelerator(key)
		}
	}
	submenu := func(key string) *application.Menu {
		label := MenuText(key)
		sub := menu.AddSubmenu(label)
		items[menu.FindByLabel(label)] = key
		return sub
	}
	product := submenu("menu_product")
	add(product, "about", "")
	add(product, "settings", "Cmd+,")
	product.AddSeparator()
	product.AddRole(application.ServicesMenu)
	product.AddSeparator()
	product.AddRole(application.Hide).AddRole(application.HideOthers).AddRole(application.UnHide)
	product.AddSeparator()
	product.AddRole(application.Quit)
	file := submenu("menu_file")
	add(file, "feeds", "Cmd+N")
	add(file, "categories", "")
	add(file, "refresh", "Cmd+R")
	file.AddSeparator()
	add(file, "import-opml", "")
	add(file, "export-opml", "")
	file.AddSeparator()
	file.AddRole(application.CloseWindow)
	edit := submenu("menu_edit")
	edit.AddRole(application.Undo).AddRole(application.Redo)
	edit.AddSeparator()
	edit.AddRole(application.Cut).AddRole(application.Copy).AddRole(application.Paste).AddRole(application.SelectAll)
	edit.AddSeparator()
	add(edit, "search", "Cmd+F")
	view := submenu("menu_view")
	add(view, "all", "Cmd+1")
	add(view, "unread", "Cmd+2")
	add(view, "favorites", "Cmd+3")
	add(view, "featured", "Cmd+4")
	view.AddSeparator()
	add(view, "list", "")
	add(view, "masonry", "")
	add(view, "sidebar", "Cmd+Shift+L")
	add(view, "reader", "")
	add(view, "palette", "Cmd+K")
	view.AddSeparator()
	add(view, "theme-system", "")
	add(view, "theme-light", "")
	add(view, "theme-dark", "")
	add(view, "theme-reset", "")
	view.AddSeparator()
	view.AddRole(application.ToggleFullscreen)
	reading := submenu("menu_article")
	add(reading, "previous", "")
	add(reading, "next", "")
	reading.AddSeparator()
	add(reading, "reader-mode", "")
	add(reading, "open-original", "")
	reading.AddSeparator()
	add(reading, "favorite", "")
	add(reading, "read", "")
	aiMenu := menu.AddSubmenu("AI")
	add(aiMenu, "chat", "")
	aiMenu.AddSeparator()
	add(aiMenu, "ai", "")
	add(aiMenu, "article-ai", "")
	add(aiMenu, "translation", "")
	aiMenu.AddSeparator()
	add(aiMenu, "tool-permissions", "")
	add(aiMenu, "mcp", "")
	add(aiMenu, "skills", "")
	add(aiMenu, "notifications", "")
	window := submenu("menu_window")
	window.AddRole(application.Minimise).AddRole(application.Zoom)
	help := submenu("menu_help")
	add(help, "help", "")
	add(help, "logs", "")
	add(help, "diagnostics", "")
	add(help, "about", "")
	developerItem := help.Add(MenuText("cmd_devtools")).SetHidden(!developerMode).OnClick(func(*application.Context) { openDeveloperTools() })
	openUIDevtoolsItem := help.Add(MenuText("cmd_openui-devtools")).SetHidden(!developerMode).OnClick(func(*application.Context) {
		app.Event.Emit(CommandEventName, CommandEvent{ID: "openui-devtools"})
	})

	items[developerItem] = "cmd_devtools"
	items[openUIDevtoolsItem] = "cmd_openui-devtools"
	roles := map[application.Role]string{
		application.Undo:             "menu_undo",
		application.Redo:             "menu_redo",
		application.Cut:              "menu_cut",
		application.Copy:             "menu_copy",
		application.Paste:            "menu_paste",
		application.SelectAll:        "menu_selectAll",
		application.Quit:             "cmd_quit",
		application.Hide:             "menu_hide",
		application.HideOthers:       "menu_hideOthers",
		application.UnHide:           "menu_showAll",
		application.ServicesMenu:     "menu_services",
		application.CloseWindow:      "cmd_close",
		application.ToggleFullscreen: "cmd_fullscreen",
		application.Minimise:         "cmd_minimize",
		application.Zoom:             "cmd_maximize",
	}
	for role, key := range roles {
		if item := menu.FindByRole(role); item != nil {
			items[item] = key
		}
	}
	updateMenuLanguage = func() {
		for item, key := range items {
			label := MenuText(key)
			item.SetLabel(label)
			if sub := item.GetSubmenu(); sub != nil {
				sub.SetLabel(label)
			}
		}
	}
	updateMenuLanguage()
	app.Menu.SetApplicationMenu(menu)
	var latestRevision int64
	return func(enabled bool, revision int64) {
		application.InvokeSync(func() {
			if revision > latestRevision {
				latestRevision = revision
				developerItem.SetHidden(!enabled)
				openUIDevtoolsItem.SetHidden(!enabled)
			}
		})
	}
}
