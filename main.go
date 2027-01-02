package main

import (
	"context"
	"embed"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"path/filepath"
	"runtime"
	"sync/atomic"
	"time"

	"github.com/coolerks/Fealdhord/internal/access"
	"github.com/coolerks/Fealdhord/internal/ai"
	"github.com/coolerks/Fealdhord/internal/aiconfig"
	fealdhord "github.com/coolerks/Fealdhord/internal/app"
	"github.com/coolerks/Fealdhord/internal/appagent"
	"github.com/coolerks/Fealdhord/internal/applog"
	"github.com/coolerks/Fealdhord/internal/articleai"
	"github.com/coolerks/Fealdhord/internal/articlesummary"
	"github.com/coolerks/Fealdhord/internal/backup"
	"github.com/coolerks/Fealdhord/internal/chat"
	"github.com/coolerks/Fealdhord/internal/database"
	desktopintegration "github.com/coolerks/Fealdhord/internal/desktop"
	"github.com/coolerks/Fealdhord/internal/feed"
	"github.com/coolerks/Fealdhord/internal/library"
	"github.com/coolerks/Fealdhord/internal/media"
	"github.com/coolerks/Fealdhord/internal/navigation"
	"github.com/coolerks/Fealdhord/internal/netpolicy"
	"github.com/coolerks/Fealdhord/internal/netproxy"
	"github.com/coolerks/Fealdhord/internal/notification"
	"github.com/coolerks/Fealdhord/internal/reader"
	"github.com/coolerks/Fealdhord/internal/refresh"
	"github.com/coolerks/Fealdhord/internal/settings"
	"github.com/coolerks/Fealdhord/internal/theme"
	"github.com/coolerks/Fealdhord/internal/today"
	"github.com/coolerks/Fealdhord/internal/transfer"
	"github.com/coolerks/Fealdhord/internal/translation"
	"github.com/coolerks/Fealdhord/internal/updater"
	"github.com/wailsapp/wails/v3/pkg/application"
	"github.com/wailsapp/wails/v3/pkg/events"
)

//go:embed all:frontend/dist
var assets embed.FS

type LibraryChanged struct {
	Sequence uint64 `json:"sequence"`
}

func init() {
	application.RegisterEvent[LibraryChanged]("fealdhord:library-changed")
	application.RegisterEvent[refresh.Event](refresh.EventName)
	application.RegisterEvent[fealdhord.OperationEvent](fealdhord.EventName)
	application.RegisterEvent[desktopintegration.CommandEvent](desktopintegration.CommandEventName)
	application.RegisterEvent[chat.UpdateEvent](chat.UpdateEventName)
	application.RegisterEvent[notification.LocalNotice](notification.EventName)
	application.RegisterEvent[notification.InboxEvent](notification.InboxEventName)
	application.RegisterEvent[applog.Entry](applog.EntryEventName)
	application.RegisterEvent[applog.StorageStatus](applog.StorageEventName)
	application.RegisterEvent[updater.ProgressEvent](updater.EventName)
}

func main() {
	var reopenWindow atomic.Pointer[application.WebviewWindow]
	options := application.Options{
		Name: "Fealdhord", Description: "折栈，本地优先的 RSS 阅读器",
		Icon: desktopIcon(),
		Assets: application.AssetOptions{
			Handler: application.AssetFileServerFS(assets), Middleware: desktopintegration.GuardRuntime,
		},
		Windows: application.WindowsOptions{DisableQuitOnLastWindowClosed: true},
		Linux:   application.LinuxOptions{DisableQuitOnLastWindowClosed: true},
		// 全平台单实例保护：重复点击桌面/开始菜单/启动器图标时直接唤起已有窗口，避免多开导致 SQLite 写锁竞争。
		SingleInstance: &application.SingleInstanceOptions{
			UniqueID: "io.fealdhord.desktop",
			OnSecondInstanceLaunch: func(application.SecondInstanceData) {
				if window := reopenWindow.Load(); window != nil {
					desktopintegration.RestoreMainWindow(window)
				}
			},
		},
	}
	if runtime.GOOS == "linux" {
		// GTK 的应用 ID 对应已安装 .desktop 文件去掉扩展名后的名称。
		options.Linux.ApplicationID = "io.fealdhord"
	}
	dataDir, pathErr := prepareStartup(&options)
	if pathErr != nil {
		slog.Error("应用启动失败", "component", "startup", "error", pathErr)
		os.Exit(1)
	}
	if dataDir == "" {
		return
	}
	gate, err := access.New(filepath.Join(dataDir, "config"), webMode)
	if err != nil {
		slog.Error("访问配置加载失败", "component", "access", "error", err)
		os.Exit(1)
	}
	var credentials aiconfig.CredentialStore = aiconfig.SystemCredentials{}
	if webMode {
		credentials, err = gate.Secrets()
		if err != nil {
			slog.Error("凭据存储初始化失败", "component", "access")
			os.Exit(1)
		}
	}
	var files http.Handler
	install := configureAccess(&options, gate, &files)
	desktop := application.New(options)
	install(desktop)
	var mainWindow *application.WebviewWindow
	service, stop := fealdhord.NewBootstrapService(context.Background(), func(event fealdhord.OperationEvent) {
		desktop.Event.Emit(fealdhord.EventName, event)
	})
	var settingsRepository settings.Repository
	var startupCode string
	var libraryRepository library.Repository
	var navigationRepository navigation.Repository
	var readerRepository reader.Repository
	var transferRepository transfer.Repository
	var feedRepository feed.Repository
	var refreshRepository refresh.Repository
	var mediaRepository media.Repository
	var sequence atomic.Uint64
	changed := func() {
		desktop.Event.Emit("fealdhord:library-changed", LibraryChanged{Sequence: sequence.Add(1)})
	}
	var articleAIService *articleai.Service
	var aiConfig *aiconfig.Service
	var chatService *chat.Service
	var toolStore *database.Store

	defaultLogDir := ""
	if pathErr == nil {
		defaultLogDir = filepath.Join(dataDir, "logs")
	}
	logService := applog.New(defaultLogDir, os.Stderr)
	if !webMode {
		logService.SetEmitter(func(entry applog.Entry) {
			desktop.Event.Emit(applog.EntryEventName, entry)
		})
		logService.SetStorageEmitter(func(status applog.StorageStatus) {
			desktop.Event.Emit(applog.StorageEventName, status)
		})
	}
	slog.SetDefault(slog.New(logService.Handler()))
	proxyConfigDir := ""
	if pathErr == nil {
		proxyConfigDir = dataDir
	}
	netproxyService := netproxy.NewService(proxyConfigDir, credentials, netproxy.Default())
	if defaultTransport, ok := http.DefaultTransport.(*http.Transport); ok {
		defaultTransport.Proxy = netproxy.ProxyFunc
		netproxy.Default().OnChange(defaultTransport.CloseIdleConnections)
	}
	if !webMode {
		updater.CleanupStaleBinary()
	}
	updaterCacheDir := ""
	if webMode {
		updaterCacheDir = filepath.Join(dataDir, "cache")
	} else if userCache, cacheErr := os.UserCacheDir(); cacheErr == nil {
		updaterCacheDir = filepath.Join(userCache, "Fealdhord")
	}
	updaterService := updater.NewService(updater.Options{
		ConfigDir:      proxyConfigDir,
		CacheDir:       updaterCacheDir,
		CurrentVersion: fealdhord.Version(),
		InstallKind:    fealdhord.InstallKind(),
		DefaultBaseURL: fealdhord.DefaultUpdateBaseURL(),
		Emit: func(event updater.ProgressEvent) {
			desktop.Event.Emit(updater.EventName, event)
		},
		QuitFunc: desktop.Quit,
	})
	if pathErr == nil {
		started := time.Now()
		store, err := database.OpenStartup(filepath.Join(dataDir, "fealdhord.db"))
		if err != nil {
			startupCode = startupErrorCode(err)
			slog.Error("本地设置初始化失败", "component", "startup", "code", startupCode, "duration_ms", time.Since(started).Milliseconds(), "error", err)
			if webMode {
				os.Exit(1)
			}
			var restarting atomic.Bool
			desktop.Event.On("fealdhord:retry-startup", func(*application.CustomEvent) {
				if !restarting.CompareAndSwap(false, true) {
					return
				}
				if err := backup.RelaunchCurrentApp(desktop.Quit); err != nil {
					restarting.Store(false)
					desktop.Event.Emit("fealdhord:retry-startup-failed")
				}
			})
		} else {
			slog.Info("启动数据库已就绪", "component", "startup", "duration_ms", time.Since(started).Milliseconds())
			toolStore = store
			settingsRepository = store
			libraryRepository = store
			navigationRepository = store
			readerRepository = store
			transferRepository = store
			feedRepository = store
			refreshRepository = store
			mediaRepository = store
			aiConfig = aiconfig.New(store.AIProviderQueries(), credentials)
			catalog := ai.NewCatalogIndex(filepath.Join(dataDir, "model-catalog"))
			aiConfig.SetCatalog(catalog)
			go catalog.Load(context.Background())
			defer func() {
				if err := store.Close(); err != nil {
					slog.Error("关闭设置数据库失败", "error", err)
				}
			}()
			chatService, err = chat.New(context.Background(), store, aiConfig, func(event chat.UpdateEvent) {
				desktop.Event.Emit(chat.UpdateEventName, event)
			})
			if err != nil {
				slog.Error("本地对话初始化失败")
			} else {
				defer chatService.Close()
			}
			articleAIService = articleai.New(store, aiConfig, changed)
		}
	} else {
		slog.Error("无法定位用户数据目录", "error", pathErr)
	}
	notifications := notification.New(toolStore, credentials, notification.ArticleSummarizer(aiConfig))
	var stopNotifications func()
	notifications.SetLocalNotice(func(event notification.LocalNotice) { desktop.Event.Emit(notification.EventName, event) })
	notifications.SetInboxEmitter(func(event notification.InboxEvent) { desktop.Event.Emit(notification.InboxEventName, event) })
	defer func() {
		if stopNotifications != nil {
			stopNotifications()
		}
	}()
	client := netpolicy.New()
	netproxy.Default().OnChange(client.CloseIdleConnections)
	var mediaService *media.Service
	var setDeveloperMenu func(bool, int64)
	var windowClose desktopintegration.WindowClosePreference
	autoReadWake := make(chan struct{}, 1)
	wakeAutoRead := func() {
		select {
		case autoReadWake <- struct{}{}:
		default:
		}
	}
	settingsService := settings.NewService(settingsRepository, settings.Hooks{StartupCode: startupCode, MediaChanged: func(ctx context.Context, prefs settings.Preferences) {
		if mediaService != nil {
			if err := mediaService.PolicyChanged(ctx, media.Policy{RemoteImages: prefs.RemoteImages, CacheEnabled: prefs.MediaCacheEnabled, WebFallback: prefs.WebImageFallback}); err != nil {
				slog.Warn("媒体偏好已保存，但缓存状态更新失败")
			}
		}
		changed()
	}, DeveloperModeChanged: func(enabled bool, revision int64) {
		if setDeveloperMenu != nil {
			setDeveloperMenu(enabled, revision)
		}
	}, WindowCloseSaved: windowClose.Update, AutoReadChanged: wakeAutoRead, LogPreferencesSaved: func(prefs settings.Preferences, revision int64) {
		if webMode {
			prefs.LogDir = ""
		}
		if logService.Configure(prefs.LogDir, prefs.LogRetentionDays, prefs.DeveloperMode, revision) {
			slog.Info("日志配置已更新", "component", "applog", "custom_directory", prefs.LogDir != "", "retention_days", prefs.LogRetentionDays)
		}
	}})
	initialSettings := settingsService.Get(context.Background())
	if initialSettings.OK {
		prefs := initialSettings.Data.Preferences
		if webMode {
			prefs.LogDir = ""
		}
		windowClose.Update(prefs.QuitOnWindowClose, initialSettings.Data.Revision)
		logService.Configure(prefs.LogDir, prefs.LogRetentionDays, prefs.DeveloperMode, initialSettings.Data.Revision)
	} else {
		slog.Warn("日志保留设置未加载", "component", "applog", "code", initialSettings.Error.Code)
	}
	policy := func(ctx context.Context) media.Policy {
		result := settingsService.Get(ctx)
		if !result.OK || result.Data == nil {
			return media.Policy{RemoteImages: "never"}
		}
		prefs := result.Data.Preferences
		return media.Policy{RemoteImages: prefs.RemoteImages, CacheEnabled: prefs.MediaCacheEnabled, WebFallback: prefs.WebImageFallback}
	}
	notifications.SetImageFetcher(client, func(ctx context.Context) bool { return policy(ctx).RemoteImages != "never" })
	cacheDir := ""
	if webMode {
		cacheDir = filepath.Join(dataDir, "media")
	} else if directory, err := os.UserCacheDir(); err == nil {
		cacheDir = filepath.Join(directory, "Fealdhord", "media")
	}
	var mediaErr error
	coverChanged := func(event media.CoverChanged) {
		desktop.Event.Emit(media.CoverEventName, event)
	}
	mediaService, mediaErr = media.New(context.Background(), mediaRepository, client, cacheDir, policy, coverChanged)
	if mediaErr != nil {
		slog.Warn("磁盘媒体缓存不可用，使用有界内存回退")
		mediaService, _ = media.New(context.Background(), mediaRepository, client, "", policy, coverChanged)
	}
	feedService := feed.NewService(feedRepository, client, func() {
		changed()
		wakeAutoRead()
	}, func(ctx context.Context, id string, document *feed.Document) {
		if mediaService != nil {
			mediaService.Ingest(ctx, id, document, nil)
		}
	}, func(ctx context.Context) bool { return policy(ctx).RemoteImages != "never" })
	refreshService := refresh.NewService(context.Background(), refreshRepository, client, func(event refresh.Event) {
		status := event.Payload.Status
		if (status == "completed" || status == "partial" || status == "cancelled") && event.Payload.SuccessCount > 0 {
			wakeAutoRead()
		}
		desktop.Event.Emit(refresh.EventName, event)
	}, nil)
	queueIcon, stopIcons := feed.StartIconWorker(feedService, changed)
	refreshService.SetIconHook(queueIcon)
	refreshService.SetIntervalProvider(func(ctx context.Context) time.Duration {
		result := settingsService.Get(ctx)
		if result.OK && result.Data != nil {
			return time.Duration(result.Data.Preferences.RefreshIntervalMinutes) * time.Minute
		}
		return time.Duration(settings.Defaults().RefreshIntervalMinutes) * time.Minute
	})
	refreshService.SetAfterCommit(func(ctx context.Context, id string, document *feed.Document, ids []string) {
		if mediaService != nil {
			mediaService.Ingest(ctx, id, document, ids)
		}
		notifications.Wake()
	})
	readerService := reader.NewService(readerRepository, client, func(ctx context.Context, article database.ReaderArticle) bool {
		value := policy(ctx)
		return value.RemoteImages == "always" || (value.RemoteImages == "subscriptions" && !article.Archived)
	}, func(target string) error {
		if webMode {
			return fmt.Errorf("请在浏览器打开链接")
		}
		return desktop.Browser.OpenURL(target)
	})
	transferService := transfer.NewService(transferRepository, func(ctx context.Context) (string, error) {
		if mainWindow == nil || ctx.Err() != nil {
			return "", context.Canceled
		}
		return desktop.Dialog.OpenFile().SetTitle(desktopintegration.MenuText("menu_import")).AddFilter(desktopintegration.MenuText("menu_files"), "*.opml;*.xml").AttachToWindow(mainWindow).PromptForSingleSelection()
	}, func(ctx context.Context) (string, error) {
		if mainWindow == nil || ctx.Err() != nil {
			return "", context.Canceled
		}
		return desktop.Dialog.SaveFileWithOptions(&application.SaveFileDialogOptions{Title: desktopintegration.MenuText("menu_export"), Filename: "Fealdhord.opml", Filters: []application.FileFilter{{DisplayName: desktopintegration.MenuText("menu_files"), Pattern: "*.opml;*.xml"}}, Window: mainWindow}).PromptForSingleSelection()
	}, changed, func(ids []string) error {
		result := refreshService.Start(context.Background(), refresh.StartRequest{FeedIDs: ids})
		if !result.OK {
			return fmt.Errorf("刷新队列不可用")
		}
		return nil
	})
	libraryService := library.NewService(libraryRepository, func(ctx context.Context) bool { return policy(ctx).RemoteImages != "never" })
	if mediaService != nil {
		libraryService.SetMediaHooks(mediaService.CacheSize, mediaService.ClearCache)
	}
	libraryService.SetExportHooks(func(ctx context.Context, title, filename, filterName, filterPattern string) (string, error) {
		if mainWindow == nil || ctx.Err() != nil {
			return "", context.Canceled
		}
		opts := &application.SaveFileDialogOptions{Title: title, Filename: filename, Window: mainWindow}
		if filterName != "" && filterPattern != "" {
			opts.Filters = []application.FileFilter{{DisplayName: filterName, Pattern: filterPattern}}
		}
		return desktop.Dialog.SaveFileWithOptions(opts).PromptForSingleSelection()
	}, client)
	navigationService := navigation.NewService(navigationRepository, changed)
	todayService := today.New(toolStore, aiConfig)
	todayService.SetSaveHook(func(ctx context.Context, filename string) (string, error) {
		if mainWindow == nil || ctx.Err() != nil {
			return "", context.Canceled
		}
		return desktop.Dialog.SaveFileWithOptions(&application.SaveFileDialogOptions{
			Title:    desktopintegration.MenuText("today_export"),
			Filename: filename,
			Filters:  []application.FileFilter{{DisplayName: desktopintegration.MenuText("exportUI_markdownFile"), Pattern: "*.md"}},
			Window:   mainWindow,
		}).PromptForSingleSelection()
	})
	transferAPI := transfer.NewAPI(transferService)
	if webMode {
		files = transfer.WebFiles(transferService)
	}
	articleAIAPI := articleai.NewAPI(articleAIService)
	var translationService *translation.Service
	if toolStore != nil && aiConfig != nil {
		translationService = translation.New(toolStore, aiConfig, readerService, func(event translation.ProgressEvent) {
			desktop.Event.Emit(translation.ProgressEventName, event)
		}, changed)
	}
	translationAPI := translation.NewAPI(translationService)
	var platformDirectory string
	var themesDirectory string
	if pathErr == nil {
		platformDirectory = filepath.Join(dataDir, "ai-platform")
		themesDirectory = filepath.Join(dataDir, "themes")
	}
	updateThemePreferences := func(ctx context.Context, apply func(*settings.Preferences) bool) error {
		for attempt := 0; attempt < 3; attempt++ {
			res := settingsService.Get(ctx)
			if !res.OK || res.Data == nil {
				return fmt.Errorf("无法读取本地设置")
			}
			prefs := res.Data.Preferences
			if !apply(&prefs) {
				return nil
			}
			updated := settingsService.Update(ctx, settings.UpdateRequest{Preferences: prefs, Revision: res.Data.Revision})
			if updated.OK {
				return nil
			}
			if updated.Error != nil && updated.Error.Code == "Conflict" {
				continue
			}
			if updated.Error != nil {
				return fmt.Errorf("%s", updated.Error.Message)
			}
			return fmt.Errorf("保存主题设置失败")
		}
		return fmt.Errorf("保存主题设置冲突，请重试")
	}
	themeService := theme.NewService(themesDirectory, theme.Hooks{
		GetActive: func(ctx context.Context) (string, string, string, error) {
			res := settingsService.Get(ctx)
			if !res.OK || res.Data == nil {
				return theme.DefaultThemeID, theme.DefaultThemeID, "system", fmt.Errorf("无法读取本地设置")
			}
			return res.Data.Preferences.LightThemeID, res.Data.Preferences.DarkThemeID, res.Data.Preferences.Theme, nil
		},
		SetActive: func(ctx context.Context, lightID, darkID, appearance string) error {
			return updateThemePreferences(ctx, func(prefs *settings.Preferences) bool {
				if lightID != "" {
					prefs.LightThemeID = lightID
				}
				if darkID != "" {
					prefs.DarkThemeID = darkID
				}
				if appearance != "" {
					prefs.Theme = appearance
				}
				return lightID != "" || darkID != "" || appearance != ""
			})
		},
		UpdateThemes: func(ctx context.Context, update theme.UpdateActiveThemes) error {
			return updateThemePreferences(ctx, func(prefs *settings.Preferences) bool {
				lightID, darkID := update(prefs.LightThemeID, prefs.DarkThemeID)
				if lightID != "" {
					prefs.LightThemeID = lightID
				}
				if darkID != "" {
					prefs.DarkThemeID = darkID
				}
				return lightID != "" || darkID != ""
			})
		},
		OnChanged: func(evt theme.ChangedEvent) {
			desktop.Event.Emit("theme:changed", evt)
		},
		OnApplied: func(evt theme.AppliedEvent) {
			desktop.Event.Emit("theme:applied", evt)
		},
	})
	themeService.UpgradeBuiltinBindings(context.Background())
	themeService.EnsureActiveValid(context.Background(), "startup")
	themeAPI := theme.NewAPI(themeService, theme.DesktopCallbacks{
		PickImportZip: func(ctx context.Context) (string, error) {
			if mainWindow == nil || ctx.Err() != nil {
				return "", context.Canceled
			}
			return desktop.Dialog.OpenFile().SetTitle(desktopintegration.MenuText("theme_zip")).AddFilter(desktopintegration.MenuText("dialog_theme"), "*.zip").AttachToWindow(mainWindow).PromptForSingleSelection()
		},
		PickImportCSS: func(ctx context.Context) (string, error) {
			if mainWindow == nil || ctx.Err() != nil {
				return "", context.Canceled
			}
			return desktop.Dialog.OpenFile().SetTitle(desktopintegration.MenuText("theme_single")).AddFilter(desktopintegration.MenuText("dialog_css"), "*.css").AttachToWindow(mainWindow).PromptForSingleSelection()
		},
		PickExportZip: func(ctx context.Context, defaultFilename string) (string, error) {
			if mainWindow == nil || ctx.Err() != nil {
				return "", context.Canceled
			}
			return desktop.Dialog.SaveFileWithOptions(&application.SaveFileDialogOptions{
				Title:    desktopintegration.MenuText("theme_export"),
				Filename: defaultFilename,
				Filters:  []application.FileFilter{{DisplayName: desktopintegration.MenuText("dialog_theme"), Pattern: "*.zip"}},
				Window:   mainWindow,
			}).PromptForSingleSelection()
		},
		OpenThemesDir:   desktopintegration.OpenPath,
		OpenExternalURL: func(rawURL string) error { return desktop.Browser.OpenURL(rawURL) },
	})
	toolRegistry := appagent.Builtins(appagent.Services{
		Store: toolStore, Library: libraryService, Feed: feedService, Navigation: navigationService, Reader: readerService,
		Refresh: refreshService, Settings: settingsService, ArticleAI: articleAIAPI, Transfer: transferAPI, Notifications: notifications,
		Themes: themeService,
	})
	platform := appagent.NewMarketplacePlatform(toolRegistry, platformDirectory)
	if chatService != nil && !webMode {
		chatService.SetToolSessionSource(platform.RunToolSession)
		chatService.SetSkillReferences(platform.SkillReferences)
		chatService.SetToolPermissions(platform)
		chatService.SetWorkspaceChangePublisher(func(event chat.WorkspaceChangedEvent) {
			desktop.Event.Emit(chat.WorkspaceChangedEventName, event)
		})
		if notifications != nil {
			notifications.SetChatRunner(func(ctx context.Context, req notification.ScheduledChatRequest) (notification.ScheduledChatResult, error) {
				res, err := chatService.RunScheduledTurn(ctx, chat.ScheduledTurnRequest{
					TaskID:           req.TaskID,
					Title:            req.Title,
					Prompt:           req.Prompt,
					ConversationMode: req.ConversationMode,
					GroupID:          req.GroupID,
					ModelID:          req.ModelID,
					ReasoningEffort:  req.ReasoningEffort,
				})
				return notification.ScheduledChatResult{
					ConversationID: res.ConversationID,
					MessageID:      res.MessageID,
					ReplyText:      res.ReplyText,
					Status:         res.Status,
					ErrorCode:      res.ErrorCode,
				}, err
			})
		}
	}
	for _, boundService := range []application.Service{
		application.NewService(appagent.NewAPIWithHooks(platform, appagent.DesktopHooks{
			PickSkill: func(ctx context.Context) (string, error) {
				if mainWindow == nil || ctx.Err() != nil {
					return "", context.Canceled
				}
				return desktop.Dialog.OpenFile().SetTitle(desktopintegration.MenuText("skillUI_import")).AddFilter(desktopintegration.MenuText("dialog_skill"), "*.md;*.zip").AttachToWindow(mainWindow).PromptForSingleSelection()
			},
			OpenPath:   desktopintegration.OpenPath,
			RevealPath: desktopintegration.RevealInFileManager,
		})),
		application.NewService(service), application.NewService(settingsService), application.NewService(notification.NewAPI(notifications, readerService)),
		application.NewService(applog.NewAPI(logService, applog.DesktopHooks{
			PickFolder: func(ctx context.Context, titleKey string) (string, error) {
				if mainWindow == nil || ctx.Err() != nil {
					return "", context.Canceled
				}
				return desktop.Dialog.OpenFile().SetTitle(desktopintegration.MenuText(titleKey)).CanChooseFiles(false).CanChooseDirectories(true).
					AttachToWindow(mainWindow).PromptForSingleSelection()
			},
			SaveFile: func(ctx context.Context, titleKey, filename, filterKey, pattern string) (string, error) {
				if mainWindow == nil || ctx.Err() != nil {
					return "", context.Canceled
				}
				return desktop.Dialog.SaveFileWithOptions(&application.SaveFileDialogOptions{
					Title:    desktopintegration.MenuText(titleKey),
					Filename: filename,
					Filters:  []application.FileFilter{{DisplayName: desktopintegration.MenuText(filterKey), Pattern: pattern}},
					Window:   mainWindow,
				}).PromptForSingleSelection()
			},
			OpenPath: desktopintegration.OpenPath,
		})),
		application.NewService(netproxyService),
		application.NewService(updaterService),
		application.NewService(readerService),
		application.NewService(todayService),
		application.NewService(aiconfig.NewAPI(aiConfig)),
		application.NewService(chat.NewAPIWithHooks(chatService, chat.DesktopHooks{
			PickFiles: func(ctx context.Context) ([]string, error) {
				if mainWindow == nil || ctx.Err() != nil {
					return nil, context.Canceled
				}
				return desktop.Dialog.OpenFile().SetTitle(desktopintegration.MenuText("attach_add")).CanChooseFiles(true).CanChooseDirectories(false).
					AttachToWindow(mainWindow).PromptForMultipleSelection()
			},
			PickFolders: func(ctx context.Context) ([]string, error) {
				if mainWindow == nil || ctx.Err() != nil {
					return nil, context.Canceled
				}
				return desktop.Dialog.OpenFile().SetTitle(desktopintegration.MenuText("group_add")).CanChooseFiles(false).CanChooseDirectories(true).
					AttachToWindow(mainWindow).PromptForMultipleSelection()
			},
			PickSingleFolder: func(ctx context.Context, titleKey string) (string, error) {
				if mainWindow == nil || ctx.Err() != nil {
					return "", context.Canceled
				}
				return desktop.Dialog.OpenFile().SetTitle(desktopintegration.MenuText(titleKey)).CanChooseFiles(false).CanChooseDirectories(true).
					AttachToWindow(mainWindow).PromptForSingleSelection()
			},
			ReadClipboardFiles: func() []string {
				return desktopintegration.ReadClipboardFiles(mainWindow)
			},
			SaveFile: func(ctx context.Context, titleKey, filename, displayName, pattern string) (string, error) {
				if mainWindow == nil || ctx.Err() != nil {
					return "", context.Canceled
				}
				if pattern == "*" {
					displayName = desktopintegration.MenuText("dialog_all")
				}
				return desktop.Dialog.SaveFileWithOptions(&application.SaveFileDialogOptions{
					Title:    desktopintegration.MenuText(titleKey),
					Filename: filename,
					Filters:  []application.FileFilter{{DisplayName: displayName, Pattern: pattern}},
					Window:   mainWindow,
				}).PromptForSingleSelection()
			},
			RevealPath: desktopintegration.RevealInFileManager,
			OpenPath:   desktopintegration.OpenPath,
		})),
		application.NewService(articleAIAPI),
		application.NewService(articlesummary.New(toolStore, aiConfig, readerService)),
		application.NewService(translationAPI),
		application.NewService(transferAPI),
		application.NewService(navigationService),
		application.NewService(libraryService),
		application.NewService(feedService), application.NewService(refresh.NewAPI(refreshService)),
		application.NewServiceWithOptions(media.NewAPI(mediaService, func(png []byte) error {
			return desktopintegration.CopyImageToClipboard(mainWindow, png)
		}), application.ServiceOptions{Route: "/media/"}),
		application.NewServiceWithOptions(themeAPI, application.ServiceOptions{Route: "/themes/"}),
	} {
		if webMode {
			switch boundService.Instance() {
			case transferAPI, articleAIAPI, translationAPI, themeAPI, service, settingsService, readerService, todayService, navigationService, libraryService, feedService:
			default:
				switch boundService.Instance().(type) {
				case *refresh.API, *media.API, *aiconfig.API, *chat.API, *notification.API, *articlesummary.Service:
				default:
					continue
				}
			}
		}
		desktop.RegisterService(boundService)
	}
	stopAutoRead := func() {}
	var backupService *backup.Service
	if !webMode && pathErr == nil {
		backupService = backup.NewService(backup.Options{
			DataDir:       proxyConfigDir,
			CacheDir:      updaterCacheDir,
			DBPath:        filepath.Join(proxyConfigDir, "fealdhord.db"),
			ThemesDir:     themesDirectory,
			AIPlatformDir: platformDirectory,
			MediaCacheDir: cacheDir,
			AppVersion:    fealdhord.Version(),
			Store:         toolStore,
			Credentials:   credentials,
			BeforeSwap: func() {
				themeService.Close()
				platform.Shutdown()
				transferService.Close()
				refreshService.Close()
				stopIcons()
				stopAutoRead()
				stopNotifications()
				if mediaService != nil {
					mediaService.Close()
				}
			},
			RestartFunc: func() error {
				return backup.RelaunchCurrentApp(func() { time.AfterFunc(300*time.Millisecond, desktop.Quit) })
			},
			NotifyFailure: func(title, body string) {
				if notifications != nil {
					_, _ = notifications.EmitInbox(context.Background(), notification.InboxCreateInput{
						Source:      "backup",
						Kind:        "backup_failed",
						Severity:    "error",
						Title:       title,
						Body:        body,
						Sticky:      true,
						DedupeKey:   "backup:scheduled-failure",
						SystemTitle: "自动备份失败",
						SystemBody:  title,
						Target: notification.InboxTarget{
							SettingsSection: "backup-restore",
						},
					})
					return
				}
				desktop.Event.Emit("fealdhord:backup-notice", map[string]string{"title": title, "body": body})
			},
			PickSaveFile: func(ctx context.Context, defaultFilename string) (string, error) {
				if mainWindow == nil || ctx.Err() != nil {
					return "", context.Canceled
				}
				return desktop.Dialog.SaveFileWithOptions(&application.SaveFileDialogOptions{
					Title:    desktopintegration.MenuText("backupUI_export"),
					Filename: defaultFilename,
					Filters:  []application.FileFilter{{DisplayName: desktopintegration.MenuText("dialog_backup"), Pattern: "*.fhbak"}},
					Window:   mainWindow,
				}).PromptForSingleSelection()
			},
			PickOpenFile: func(ctx context.Context) (string, error) {
				if mainWindow == nil || ctx.Err() != nil {
					return "", context.Canceled
				}
				return desktop.Dialog.OpenFile().
					SetTitle(desktopintegration.MenuText("dialog_pickBackup")).
					CanChooseFiles(true).
					CanChooseDirectories(false).
					AddFilter(desktopintegration.MenuText("dialog_backup"), "*.fhbak").
					AttachToWindow(mainWindow).
					PromptForSingleSelection()
			},
		})
		desktop.RegisterService(application.NewService(backupService))
	}
	if toolStore != nil {
		stopAutoRead = library.StartAutoRead(context.Background(), libraryService, autoReadWake, func(ctx context.Context) (database.AutoReadPolicy, bool) {
			result := settingsService.Get(ctx)
			if !result.OK || result.Data == nil {
				return database.AutoReadPolicy{}, false
			}
			return result.Data.Preferences.AutoReadPolicy(), true
		}, changed)
	}
	defer stopAutoRead()
	desktop.OnShutdown(func() {
		reopenWindow.Store(nil)
		if backupService != nil {
			backupService.Close()
		}
		_ = updaterService.CancelDownload(context.Background())
		themeService.Close()
		platform.Shutdown()
		transferService.Close()
		stop()
		refreshService.Close()
		stopIcons()
		stopAutoRead()
		stopNotifications()
		if mediaService != nil {
			mediaService.Close()
		}
		client.CloseIdleConnections()
		_ = logService.Close()
	})
	if err := notifications.Prepare(context.Background()); err != nil {
		slog.Warn("本地通知恢复标记不可用")
	}
	var refreshDelay time.Duration
	if !webMode {
		refreshDelay = 5 * time.Second
	}
	stopNotifications = notifications.Start(context.Background(), refresh.StartSchedulerAfter(refreshService, refreshDelay))
	if articleAIService != nil {
		defer articleAIService.Start(context.Background())()
	}
	if translationService != nil {
		defer translationService.Start(context.Background())()
	}
	if backupService != nil {
		backupService.StartScheduler(context.Background())
	}
	if webMode {
		slog.Info("Web 服务初始化完成", "component", "server")
		if err := desktop.Run(); err != nil {
			slog.Error("Web 服务启动失败", "component", "server", "error", err)
			os.Exit(1)
		}
		return
	}
	mainWindow = desktop.Window.NewWithOptions(desktopintegration.WindowOptions())
	slog.Info("后端服务初始化完成", "component", "app")
	windowClose.Install(desktop, mainWindow)
	if runtime.GOOS == "linux" {
		mainWindow.OnWindowEvent(events.Common.WindowRuntimeReady, func(*application.WindowEvent) {
			reopenWindow.Store(mainWindow)
		})
	}
	developerMode := initialSettings.OK && initialSettings.Data.Preferences.DeveloperMode
	setDeveloperMenu = desktopintegration.InstallMenu(desktop, developerMode, func() {
		result := settingsService.Get(context.Background())
		if result.OK && result.Data.Preferences.DeveloperMode {
			desktopintegration.OpenDeveloperTools(mainWindow)
		}
	})
	desktopintegration.ShowMainWindow(desktop, mainWindow)
	installTray(desktop, mainWindow)
	updaterCtx, cancelUpdater := context.WithCancel(context.Background())
	defer cancelUpdater()
	go func() {
		// 启动 5 秒后检查一次，之后每隔 6 小时自动检查一次更新（若开启自动下载且有更新会自动下载）。
		initial := time.NewTimer(5 * time.Second)
		select {
		case <-updaterCtx.Done():
			initial.Stop()
			return
		case <-initial.C:
			updaterService.RunBackgroundCheck(updaterCtx)
		}
		ticker := time.NewTicker(6 * time.Hour)
		defer ticker.Stop()
		for {
			select {
			case <-updaterCtx.Done():
				return
			case <-ticker.C:
				updaterService.RunBackgroundCheck(updaterCtx)
			}
		}
	}()
	if err := desktop.Run(); err != nil {
		stop()
		slog.Error("桌面应用启动失败", "error", err)
		os.Exit(1)
	}
}

// 启动失败时各服务尚未绑定数据库，需重新启动以重建整个服务集合。
func startupErrorCode(err error) string {
	switch {
	case errors.Is(err, database.ErrDatabaseInUse):
		return "StartupLocked"
	case errors.Is(err, database.ErrNewerSchema):
		return "StartupNewer"
	case errors.Is(err, database.ErrUpgradeBackup):
		return "StartupBackup"
	case errors.Is(err, database.ErrMigration):
		return "StartupMigration"
	case errors.Is(err, database.ErrIntegrity):
		return "StartupIntegrity"
	default:
		return "StartupOpen"
	}
}
