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
	add := func(target *application.Menu, label, id, key string) {
		item := target.Add(label).OnClick(func(*application.Context) { app.Event.Emit(CommandEventName, CommandEvent{ID: id}) })
		if key != "" {
			item.SetAccelerator(key)
		}
	}
	product := menu.AddSubmenu("折栈")
	add(product, "关于折栈", "about", "")
	add(product, "设置…", "settings", "Cmd+,")
	product.AddSeparator()
	product.AddRole(application.ServicesMenu)
	product.AddSeparator()
	product.AddRole(application.Hide).AddRole(application.HideOthers).AddRole(application.UnHide)
	product.AddSeparator()
	product.AddRole(application.Quit)
	file := menu.AddSubmenu("文件")
	add(file, "订阅管理…", "feeds", "Cmd+N")
	add(file, "分类管理…", "categories", "")
	add(file, "刷新订阅", "refresh", "Cmd+R")
	file.AddSeparator()
	add(file, "导入 OPML…", "import-opml", "")
	add(file, "导出 OPML…", "export-opml", "")
	file.AddSeparator()
	file.AddRole(application.CloseWindow)
	edit := menu.AddSubmenu("编辑")
	edit.AddRole(application.Undo).AddRole(application.Redo)
	edit.AddSeparator()
	edit.AddRole(application.Cut).AddRole(application.Copy).AddRole(application.Paste).AddRole(application.SelectAll)
	edit.AddSeparator()
	add(edit, "搜索文章", "search", "Cmd+F")
	view := menu.AddSubmenu("显示")
	add(view, "全部文章", "all", "Cmd+1")
	add(view, "未读文章", "unread", "Cmd+2")
	add(view, "收藏文章", "favorites", "Cmd+3")
	add(view, "精选文章", "featured", "Cmd+4")
	view.AddSeparator()
	add(view, "列表视图", "list", "")
	add(view, "瀑布流视图", "masonry", "")
	add(view, "显示/隐藏侧栏", "sidebar", "Cmd+Shift+L")
	add(view, "显示/隐藏阅读面板", "reader", "")
	add(view, "命令面板…", "palette", "Cmd+K")
	view.AddSeparator()
	add(view, "跟随系统外观", "theme-system", "")
	add(view, "浅色外观", "theme-light", "")
	add(view, "深色外观", "theme-dark", "")
	add(view, "恢复默认主题", "theme-reset", "")
	view.AddSeparator()
	view.AddRole(application.ToggleFullscreen)
	reading := menu.AddSubmenu("文章")
	add(reading, "上一篇", "previous", "")
	add(reading, "下一篇", "next", "")
	reading.AddSeparator()
	add(reading, "切换阅读模式", "reader-mode", "")
	add(reading, "在浏览器打开原文", "open-original", "")
	reading.AddSeparator()
	add(reading, "收藏/取消收藏", "favorite", "")
	add(reading, "切换已读状态", "read", "")
	aiMenu := menu.AddSubmenu("AI")
	add(aiMenu, "打开 AI 助手", "chat", "")
	aiMenu.AddSeparator()
	add(aiMenu, "服务与模型…", "ai", "")
	add(aiMenu, "文章 AI…", "article-ai", "")
	add(aiMenu, "翻译设置…", "translation", "")
	aiMenu.AddSeparator()
	add(aiMenu, "工具权限…", "tool-permissions", "")
	add(aiMenu, "MCP 扩展…", "mcp", "")
	add(aiMenu, "Skills…", "skills", "")
	add(aiMenu, "通知设置…", "notifications", "")
	window := menu.AddSubmenu("窗口")
	window.AddRole(application.Minimise).AddRole(application.Zoom)
	help := menu.AddSubmenu("帮助")
	add(help, "键盘快捷键与帮助", "help", "")
	add(help, "运行日志…", "logs", "")
	add(help, "连接诊断…", "diagnostics", "")
	add(help, "关于折栈", "about", "")
	developerItem := help.Add("开发者工具").SetHidden(!developerMode).OnClick(func(*application.Context) { openDeveloperTools() })
	openUIDevtoolsItem := help.Add("OpenUI 调试器").SetHidden(!developerMode).OnClick(func(*application.Context) {
		app.Event.Emit(CommandEventName, CommandEvent{ID: "openui-devtools"})
	})

	labels := map[application.Role]string{application.Undo: "撤销", application.Redo: "重做", application.Cut: "剪切", application.Copy: "复制", application.Paste: "粘贴", application.SelectAll: "全选", application.Quit: "退出折栈", application.Hide: "隐藏折栈", application.HideOthers: "隐藏其他", application.UnHide: "显示全部", application.ServicesMenu: "服务", application.CloseWindow: "关闭窗口", application.ToggleFullscreen: "切换全屏", application.Minimise: "最小化", application.Zoom: "缩放窗口"}
	for role, label := range labels {
		if item := menu.FindByRole(role); item != nil {
			item.SetLabel(label)
		}
	}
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
