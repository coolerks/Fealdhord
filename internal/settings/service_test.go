package settings

import (
	"context"
	"database/sql"
	"encoding/json"
	"path/filepath"
	"slices"
	"strings"
	"sync"
	"testing"

	"github.com/coolerks/Fealdhord/internal/database"
)

func openTestStore(t *testing.T, filename string) *database.Store {
	t.Helper()
	store, err := database.Open(context.Background(), filename)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		if err := store.Close(); err != nil {
			t.Error(err)
		}
	})
	return store
}

func TestPreferencesPersistAndReopen(t *testing.T) {
	ctx := context.Background()
	filename := filepath.Join(t.TempDir(), "偏好目录", "settings.db")
	store, err := database.Open(ctx, filename)
	if err != nil {
		t.Fatal(err)
	}
	service := NewService(store)
	got := service.Get(ctx)
	if !got.OK || got.Data.Revision != 0 || got.Data.Preferences.Theme != "system" || got.Data.Preferences.RefreshToastAutoDismiss || got.Data.Preferences.ChatModelID != "" {
		t.Fatalf("初始偏好错误：%+v", got)
	}
	prefs := got.Data.Preferences
	if prefs.ChatApprovalMode != "ask" || prefs.ChatApprovalPresentation != "composer" {
		t.Fatalf("初始审批偏好错误：%+v", prefs)
	}
	prefs.Theme = "dark"
	prefs.LightThemeID, prefs.DarkThemeID = "editorial", "builtin:editorial"
	prefs.RefreshToastAutoDismiss = true
	prefs.ArticleShareCount = 18
	prefs.ArticleShareSummaryLimit = 75
	prefs.ArticleViewMode = "masonry"
	prefs.SidebarWidth = 340
	prefs.ListWidth = 760
	prefs.ChatModelID = "SAVEDMODELID"
	prefs.ChatApprovalMode, prefs.ChatApprovalPresentation = "custom", "dialog"
	prefs.ScrollAnchors["all:masonry"] = ScrollAnchor{ArticleID: "article-7", Offset: 18}
	saved := service.Update(ctx, UpdateRequest{Preferences: prefs, Revision: 0})
	if !saved.OK || saved.Data.Revision != 1 {
		t.Fatalf("保存失败：%+v", saved)
	}
	prefs.ChatModelID = strings.Repeat("X", maxChatModelID+1)
	if invalid := service.Update(ctx, UpdateRequest{Preferences: prefs, Revision: 1}); invalid.OK || invalid.Error.Code != "ValidationError" {
		t.Fatalf("超长聊天模型标识未拒绝：%+v", invalid)
	}
	if err := store.Close(); err != nil {
		t.Fatal(err)
	}
	reopened := openTestStore(t, filename)
	snapshot := NewService(reopened).Get(ctx)
	if !snapshot.OK || snapshot.Data.Preferences.Theme != "dark" || !snapshot.Data.Preferences.RefreshToastAutoDismiss || snapshot.Data.Preferences.SidebarWidth != 340 || snapshot.Data.Preferences.ListWidth != 760 || snapshot.Data.Preferences.ScrollAnchors["all:masonry"].ArticleID != "article-7" {
		t.Fatalf("重开丢失设置：%+v", snapshot)
	}
	if snapshot.Data.Preferences.ChatModelID != "SAVEDMODELID" {
		t.Fatalf("重开丢失聊天模型：%+v", snapshot.Data.Preferences)
	}
	if snapshot.Data.Preferences.LightThemeID != "editorial" || snapshot.Data.Preferences.DarkThemeID != "builtin:editorial" {
		t.Fatalf("重开丢失区分来源的主题绑定：%+v", snapshot.Data.Preferences)
	}
	if snapshot.Data.Preferences.ChatApprovalMode != "custom" || snapshot.Data.Preferences.ChatApprovalPresentation != "dialog" {
		t.Fatalf("重开丢失审批偏好：%+v", snapshot.Data.Preferences)
	}
	if snapshot.Data.Preferences.ArticleShareCount != 18 || snapshot.Data.Preferences.ArticleShareSummaryLimit != 75 {
		t.Fatalf("重开丢失文章发送偏好：%+v", snapshot.Data.Preferences)
	}
}

func TestConcurrentUpdatesDoNotOverwrite(t *testing.T) {
	ctx := context.Background()
	s := NewService(openTestStore(t, filepath.Join(t.TempDir(), "prefs.db")))
	var wg sync.WaitGroup
	results := make(chan Result, 8)
	for range 8 {
		wg.Go(func() { results <- s.Update(ctx, UpdateRequest{Preferences: Defaults(), Revision: 0}) })
	}
	wg.Wait()
	close(results)
	success := 0
	for result := range results {
		if result.OK {
			success++
		} else if result.Error.Code != "Conflict" {
			t.Fatalf("非预期错误：%+v", result)
		}
	}
	if success != 1 {
		t.Fatalf("同 revision 应只成功一次：%d", success)
	}
}

func TestInvalidInputsAndUnavailableStoreDoNotWrite(t *testing.T) {
	ctx := context.Background()
	store := openTestStore(t, filepath.Join(t.TempDir(), "prefs.db"))
	s := NewService(store)
	prefs := Defaults()
	prefs.Theme = "unknown"
	if got := s.Update(ctx, UpdateRequest{Preferences: prefs}); got.OK || got.Error.Code != "ValidationError" {
		t.Fatal("非法选项未拒绝")
	}
	prefs = Defaults()
	prefs.SidebarWidth = 1000
	if got := s.Update(ctx, UpdateRequest{Preferences: prefs}); got.OK {
		t.Fatal("超宽布局未拒绝")
	}
	prefs = Defaults()
	prefs.ListWidth = 761
	if got := s.Update(ctx, UpdateRequest{Preferences: prefs}); got.OK || got.Error.Code != "ValidationError" {
		t.Fatal("超出列表宽度上限的设置未拒绝")
	}
	prefs = Defaults()
	prefs.ScrollAnchors["all:list"] = ScrollAnchor{Offset: 1e12}
	if got := s.Update(ctx, UpdateRequest{Preferences: prefs}); got.OK {
		t.Fatal("异常锚点未拒绝")
	}
	if got := s.Get(ctx); got.Data.Revision != 0 {
		t.Fatal("非法更新产生写入")
	}
	if got := NewService(nil, Hooks{StartupCode: "StartupBackup"}).Get(ctx); got.OK || got.Error == nil || got.Error.Code != "StartupBackup" || got.Error.Retryable {
		t.Fatal("启动错误应保留失败阶段，重复读取设置无法恢复")
	}
	if got := NewService(nil).Get(ctx); got.OK || got.Data != nil || got.Error.Code != "DatabaseError" {
		t.Fatal("仓储失败应返回安全错误")
	}
}

func TestLegacyValuesNormalizeIndividually(t *testing.T) {
	ctx := context.Background()
	store := openTestStore(t, filepath.Join(t.TempDir(), "prefs.db"))
	raw := `{"theme":"dark","article_view_mode":"old-grid","sidebar_width":9999,"reader_font_size":19,"reader_full_mode":"web","reader_pinned":true}`
	if ok, err := store.SavePreferences(ctx, raw, 0, 0); err != nil || !ok {
		t.Fatal(err)
	}
	got := NewService(store).Get(ctx)
	if !got.OK || got.Data.Preferences.Theme != "dark" || got.Data.Preferences.ArticleViewMode != "masonry" || got.Data.Preferences.SidebarWidth != 248 || got.Data.Preferences.ReaderFontSize != 19 {
		t.Fatalf("旧值恢复错误：%+v", got)
	}
	if got.Data.Preferences.ReaderOpenMode != "full" {
		t.Fatal("旧偏好缺省时应默认打开阅读模式")
	}
	if got.Data.Preferences.RefreshNotificationsEnabled {
		t.Fatal("旧设置的订阅更新通知应默认关闭")
	}
	if got.Data.Preferences.RefreshToastAutoDismiss {
		t.Fatal("旧设置的订阅刷新通知默认保留")
	}

	prefs := got.Data.Preferences
	if prefs.ReaderLayout != "split" {
		t.Fatal("旧版并排偏好应保留")
	}
	prefs.ReaderLayout = "drawer"
	prefs.ReaderOpenMode = "full"
	service := NewService(store)
	saved := service.Update(ctx, UpdateRequest{Preferences: prefs, Revision: got.Data.Revision})
	if !saved.OK {
		t.Fatalf("保存阅读方式失败：%+v", saved.Error)
	}
	loaded := service.Get(ctx)
	if !loaded.OK || loaded.Data.Preferences.ReaderOpenMode != "full" || loaded.Data.Preferences.ReaderLayout != "drawer" || loaded.Data.Preferences.ReaderPinned {
		t.Fatal("阅读方式没有持久化")
	}
	b, err := json.Marshal(got)
	if err != nil {
		t.Fatal(err)
	}
	var envelope map[string]any
	if err := json.Unmarshal(b, &envelope); err != nil {
		t.Fatal(err)
	}
	if _, exists := envelope["error"]; exists {
		t.Fatal("成功结果不应带 error")
	}
}

func TestReaderToolbarPreferences(t *testing.T) {
	ctx := context.Background()
	store := openTestStore(t, filepath.Join(t.TempDir(), "prefs.db"))
	if ok, err := store.SavePreferences(ctx, `{"theme":"dark"}`, 0, 0); err != nil || !ok {
		t.Fatalf("写入旧设置失败：%t %v", ok, err)
	}
	service := NewService(store)
	got := service.Get(ctx)
	if !got.OK || !slices.Equal(got.Data.Preferences.ReaderToolbarPinned, []string{"refresh", "favorite", "translate", "summary", "ai"}) {
		t.Fatalf("旧设置未使用默认常驻操作：%+v", got)
	}
	prefs := got.Data.Preferences
	for _, invalid := range [][]string{{"unknown"}, {"favorite", "favorite"}} {
		prefs.ReaderToolbarPinned = invalid
		if result := service.Update(ctx, UpdateRequest{Preferences: prefs, Revision: got.Data.Revision}); result.OK || result.Error.Code != "ValidationError" {
			t.Fatalf("无效操作未拒绝：%+v", result)
		}
	}
	prefs.ReaderToolbarPinned = []string{}
	saved := service.Update(ctx, UpdateRequest{Preferences: prefs, Revision: got.Data.Revision})
	if !saved.OK {
		t.Fatalf("允许将全部操作移入更多：%+v", saved.Error)
	}
	loaded := service.Get(ctx)
	if !loaded.OK || loaded.Data.Preferences.ReaderToolbarPinned == nil || len(loaded.Data.Preferences.ReaderToolbarPinned) != 0 {
		t.Fatalf("读取时未保留空数组：%+v", loaded)
	}
}

func TestReaderImageAndOutlinePreferences(t *testing.T) {
	ctx := context.Background()
	store := openTestStore(t, filepath.Join(t.TempDir(), "prefs.db"))
	if ok, err := store.SavePreferences(ctx, `{"theme":"dark"}`, 0, 0); err != nil || !ok {
		t.Fatalf("写入旧设置失败：%t %v", ok, err)
	}
	service := NewService(store)
	got := service.Get(ctx)
	if !got.OK || got.Data.Preferences.ReaderImageWheel != "zoom" || !got.Data.Preferences.ReaderImageBackdropClose ||
		got.Data.Preferences.ReaderOutline != "ticks" || got.Data.Preferences.ReaderCodeTheme != "app" || got.Data.Preferences.ChatCodeTheme != "app" {
		t.Fatalf("旧设置缺少预期默认值：%+v", got)
	}
	prefs := got.Data.Preferences
	prefs.ReaderImageWheel = "navigate"
	prefs.ReaderImageBackdropClose = false
	prefs.ReaderOutline = "fixed"
	prefs.ReaderCodeTheme = "base16/monokai"
	prefs.ChatCodeTheme = "github-dark"
	if result := service.Update(ctx, UpdateRequest{Preferences: prefs, Revision: got.Data.Revision}); !result.OK {
		t.Fatalf("保存阅读偏好失败：%+v", result)
	}
	loaded := service.Get(ctx)
	if !loaded.OK || loaded.Data.Preferences.ReaderImageWheel != "navigate" || loaded.Data.Preferences.ReaderImageBackdropClose ||
		loaded.Data.Preferences.ReaderOutline != "fixed" || loaded.Data.Preferences.ReaderCodeTheme != "base16/monokai" ||
		loaded.Data.Preferences.ChatCodeTheme != "github-dark" {
		t.Fatalf("读取时未保留阅读偏好：%+v", loaded)
	}
	prefs.ReaderOutline = "invalid"
	if result := service.Update(ctx, UpdateRequest{Preferences: prefs, Revision: loaded.Data.Revision}); result.OK || result.Error.Code != "ValidationError" {
		t.Fatalf("非法目录偏好未拒绝：%+v", result)
	}
	prefs.ReaderOutline = "fixed"
	prefs.ReaderCodeTheme = "../monokai"
	if result := service.Update(ctx, UpdateRequest{Preferences: prefs, Revision: loaded.Data.Revision}); result.OK || result.Error.Code != "ValidationError" {
		t.Fatalf("非法代码主题标识未拒绝：%+v", result)
	}
	prefs.ReaderCodeTheme = "base16/monokai"
	prefs.ChatCodeTheme = "../github-dark"
	if result := service.Update(ctx, UpdateRequest{Preferences: prefs, Revision: loaded.Data.Revision}); result.OK || result.Error.Code != "ValidationError" {
		t.Fatalf("非法聊天代码主题标识未拒绝：%+v", result)
	}
}

func TestDeveloperModeUpdatesMenuOnlyAfterCommit(t *testing.T) {
	ctx := context.Background()
	store := openTestStore(t, filepath.Join(t.TempDir(), "prefs.db"))
	type change struct {
		enabled  bool
		revision int64
	}
	var changes []change
	service := NewService(store, Hooks{DeveloperModeChanged: func(enabled bool, revision int64) {
		changes = append(changes, change{enabled, revision})
	}})
	initial := service.Get(ctx)
	if !initial.OK || initial.Data.Preferences.DeveloperMode {
		t.Fatal("开发者模式默认关闭")
	}
	prefs := initial.Data.Preferences
	prefs.DeveloperMode = true
	saved := service.Update(ctx, UpdateRequest{Preferences: prefs, Revision: initial.Data.Revision})
	if !saved.OK || !service.Get(ctx).Data.Preferences.DeveloperMode {
		t.Fatalf("开发者模式未保存：%+v", saved)
	}
	prefs.DeveloperMode = false
	conflict := service.Update(ctx, UpdateRequest{Preferences: prefs, Revision: initial.Data.Revision})
	if conflict.OK {
		t.Fatal("旧版本不应覆盖设置")
	}
	disabled := service.Update(ctx, UpdateRequest{Preferences: prefs, Revision: saved.Data.Revision})
	if !disabled.OK || !slices.Equal(changes, []change{{true, saved.Data.Revision}, {false, disabled.Data.Revision}}) {
		t.Fatalf("菜单应跟随实际保存的状态：%+v", changes)
	}
}

func TestWindowClosePreferenceDefaultsAndPersists(t *testing.T) {
	ctx := context.Background()
	store := openTestStore(t, filepath.Join(t.TempDir(), "prefs.db"))
	// 旧版本的 JSON 没有关闭偏好。
	ok, err := store.SavePreferences(ctx, `{"theme":"dark"}`, 0, 0)
	if err != nil || !ok {
		t.Fatalf("写入旧设置失败：%v", err)
	}
	var changes []bool
	service := NewService(store, Hooks{WindowCloseSaved: func(quit bool, _ int64) {
		changes = append(changes, quit)
	}})
	initial := service.Get(ctx)
	if !initial.OK || initial.Data.Preferences.QuitOnWindowClose {
		t.Fatalf("旧设置应默认在后台运行：%+v", initial)
	}
	prefs := initial.Data.Preferences
	prefs.QuitOnWindowClose = true
	saved := service.Update(ctx, UpdateRequest{Preferences: prefs, Revision: initial.Data.Revision})
	reloaded := NewService(store).Get(ctx)
	if !saved.OK || !reloaded.OK || !reloaded.Data.Preferences.QuitOnWindowClose {
		t.Fatalf("退出偏好未保存：%+v", reloaded)
	}
	prefs.QuitOnWindowClose = false
	if service.Update(ctx, UpdateRequest{Preferences: prefs, Revision: initial.Data.Revision}).OK {
		t.Fatal("过期 revision 不能覆盖关闭偏好")
	}
	disabled := service.Update(ctx, UpdateRequest{Preferences: prefs, Revision: saved.Data.Revision})
	if !disabled.OK || !slices.Equal(changes, []bool{true, false}) {
		t.Fatalf("关闭行为应跟随实际保存的状态：%v", changes)
	}
}

func TestFutureSchemaCannotBeReadOrOverwritten(t *testing.T) {
	ctx := context.Background()
	filename := filepath.Join(t.TempDir(), "future.db")
	store := openTestStore(t, filename)
	db, err := sql.Open("sqlite", filename)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	if _, err := db.ExecContext(ctx, "UPDATE app_settings SET schema_version=2 WHERE key='ui_preferences'"); err != nil {
		t.Fatal(err)
	}
	s := NewService(store)
	for _, got := range []Result{s.Get(ctx), s.Update(ctx, UpdateRequest{Preferences: Defaults()})} {
		if got.OK || got.Error.Code != "ConfigurationError" {
			t.Fatalf("未来版本未保护：%+v", got)
		}
	}
	record, err := store.LoadPreferences(ctx)
	if err != nil || record.Revision != 0 || record.SchemaVersion != 2 {
		t.Fatalf("未来版本被改写：%+v %v", record, err)
	}
}

func TestLegacyMediaDefaultsAndScopedNotification(t *testing.T) {
	ctx := context.Background()
	store := openTestStore(t, filepath.Join(t.TempDir(), "prefs.db"))
	if _, err := store.SavePreferences(ctx, `{"theme":"system"}`, 0, 100); err != nil {
		t.Fatal(err)
	}
	calls := 0
	service := NewService(store, Hooks{MediaChanged: func(context.Context, Preferences) { calls++ }})
	got := service.Get(ctx)
	if !got.OK || got.Data.Preferences.RemoteImages != "subscriptions" || !got.Data.Preferences.MediaCacheEnabled || got.Data.Preferences.WebImageFallback {
		t.Fatal("旧设置媒体默认值错误")
	}
	prefs := got.Data.Preferences
	prefs.Theme = "dark"
	saved := service.Update(ctx, UpdateRequest{Preferences: prefs, Revision: got.Data.Revision})
	if !saved.OK || calls != 0 {
		t.Fatal("界面偏好触发了全媒体重置")
	}
	prefs.RemoteImages = "never"
	saved = service.Update(ctx, UpdateRequest{Preferences: prefs, Revision: saved.Data.Revision})
	if !saved.OK || calls != 1 {
		t.Fatal("媒体策略未通知")
	}
}

func TestSettingsOpenModeDefaultsAndPersists(t *testing.T) {
	ctx := context.Background()
	store := openTestStore(t, filepath.Join(t.TempDir(), "settings-mode.db"))
	service := NewService(store)
	initial := service.Get(ctx)
	if !initial.OK || initial.Data.Preferences.SettingsOpenMode != "full" {
		t.Fatalf("新设置应默认全屏：%+v", initial)
	}
	if ok, err := store.SavePreferences(ctx, `{"theme":"dark"}`, initial.Data.Revision, 0); err != nil || !ok {
		t.Fatalf("写入旧设置失败：%v", err)
	}
	legacy := service.Get(ctx)
	if !legacy.OK || legacy.Data.Preferences.SettingsOpenMode != "full" || legacy.Data.Preferences.Theme != "dark" {
		t.Fatalf("旧设置应新增全屏默认值并保留已有偏好：%+v", legacy)
	}
	prefs := legacy.Data.Preferences
	prefs.SettingsOpenMode = "dialog"
	saved := service.Update(ctx, UpdateRequest{Preferences: prefs, Revision: legacy.Data.Revision})
	reloaded := NewService(store).Get(ctx)
	if !saved.OK || !reloaded.OK || reloaded.Data.Preferences.SettingsOpenMode != "dialog" {
		t.Fatalf("对话框偏好未持久化：%+v", reloaded)
	}
	prefs.SettingsOpenMode = "invalid"
	if rejected := service.Update(ctx, UpdateRequest{Preferences: prefs, Revision: reloaded.Data.Revision}); rejected.OK || rejected.Error.Code != "ValidationError" {
		t.Fatalf("非法打开方式未被拒绝：%+v", rejected)
	}
}

func TestChatBusySendModeDefaultsAndPersists(t *testing.T) {
	ctx := context.Background()
	store := openTestStore(t, filepath.Join(t.TempDir(), "chat-busy-mode.db"))
	service := NewService(store)
	initial := service.Get(ctx)
	if !initial.OK || initial.Data.Preferences.ChatBusySendMode != "queue" {
		t.Fatalf("默认应为排队模式：%+v", initial)
	}
	prefs := initial.Data.Preferences
	prefs.ChatBusySendMode = "steer"
	saved := service.Update(ctx, UpdateRequest{Preferences: prefs, Revision: initial.Data.Revision})
	reloaded := NewService(store).Get(ctx)
	if !saved.OK || !reloaded.OK || reloaded.Data.Preferences.ChatBusySendMode != "steer" {
		t.Fatalf("引导模式未持久化：%+v", reloaded)
	}
	prefs.ChatBusySendMode = "invalid"
	if rejected := service.Update(ctx, UpdateRequest{Preferences: prefs, Revision: reloaded.Data.Revision}); rejected.OK || rejected.Error.Code != "ValidationError" {
		t.Fatalf("非法执行中发送模式未被拒绝：%+v", rejected)
	}
}

func TestChatRuntimeLimitsDefaultAndPersistIndependently(t *testing.T) {
	ctx := t.Context()
	store := openTestStore(t, filepath.Join(t.TempDir(), "chat-limits.db"))
	service := NewService(store)
	initial := service.Get(ctx)
	prefs := initial.Data.Preferences
	if !initial.OK || prefs.ChatMaxModelRounds != 200 || prefs.ChatMaxToolCalls != 300 {
		t.Fatalf("默认限额：%+v", initial)
	}
	prefs.ChatMaxModelRounds, prefs.ChatMaxToolCalls = 25, 420
	saved := service.Update(ctx, UpdateRequest{Preferences: prefs, Revision: initial.Data.Revision})
	reloaded := NewService(store).Get(ctx)
	if !saved.OK || !reloaded.OK || reloaded.Data.Preferences.ChatMaxModelRounds != 25 || reloaded.Data.Preferences.ChatMaxToolCalls != 420 {
		t.Fatalf("保存限额失败：%+v", reloaded)
	}
	prefs.ChatMaxToolCalls = -1
	if result := service.Update(ctx, UpdateRequest{Preferences: prefs, Revision: reloaded.Data.Revision}); result.OK || result.Error.Code != "ValidationError" {
		t.Fatalf("无效限额应被拒绝：%+v", result)
	}
}

func TestOnboardingCompletedDefaultsAndLegacyUpgrade(t *testing.T) {
	ctx := t.Context()
	store := openTestStore(t, filepath.Join(t.TempDir(), "onboarding.db"))
	service := NewService(store)

	// 1. 全新安装：revision=0 且 onboarding_completed 默认 false
	initial := service.Get(ctx)
	if !initial.OK || initial.Data.Revision != 0 || initial.Data.Preferences.OnboardingCompleted {
		t.Fatalf("全新安装应默认未完成新手引导：%+v", initial)
	}

	// 2. 引导中途修改其他偏好但仍未完成引导，重读仍保持 false
	prefs := initial.Data.Preferences
	prefs.Theme = "dark"
	mid := service.Update(ctx, UpdateRequest{Preferences: prefs, Revision: initial.Data.Revision})
	if !mid.OK {
		t.Fatalf("中途保存偏好失败：%+v", mid)
	}
	midReloaded := NewService(store).Get(ctx)
	if !midReloaded.OK || midReloaded.Data.Preferences.OnboardingCompleted {
		t.Fatalf("未完成引导时保存其他偏好不应误标为已完成：%+v", midReloaded)
	}

	// 3. 显式标记完成引导后持久化为 true
	prefs = midReloaded.Data.Preferences
	prefs.OnboardingCompleted = true
	done := service.Update(ctx, UpdateRequest{Preferences: prefs, Revision: midReloaded.Data.Revision})
	if !done.OK {
		t.Fatalf("标记完成引导失败：%+v", done)
	}
	doneReloaded := NewService(store).Get(ctx)
	if !doneReloaded.OK || !doneReloaded.Data.Preferences.OnboardingCompleted {
		t.Fatalf("引导完成状态未持久化：%+v", doneReloaded)
	}

	// 4. 老用户升级：revision > 0 但旧 JSON 不含 onboarding_completed 字段，读取应默认视作已完成
	legacyStore := openTestStore(t, filepath.Join(t.TempDir(), "legacy-onboarding.db"))
	legacyJSON, err := json.Marshal(map[string]any{"theme": "light"})
	if err != nil {
		t.Fatal(err)
	}
	if ok, err := legacyStore.SavePreferences(ctx, string(legacyJSON), 0, 1); err != nil || !ok {
		t.Fatalf("写入旧版偏好失败：ok=%v err=%v", ok, err)
	}
	legacy := NewService(legacyStore).Get(ctx)
	if !legacy.OK || legacy.Data.Revision != 1 || !legacy.Data.Preferences.OnboardingCompleted {
		t.Fatalf("老用户升级缺少 onboarding_completed 字段时应默认视作已完成：%+v", legacy)
	}
}
