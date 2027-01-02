package settings

import (
	"context"
	"crypto/rand"
	"encoding/json"
	"log/slog"
	"time"

	"github.com/coolerks/Fealdhord/internal/app"
	"github.com/coolerks/Fealdhord/internal/database"
)

type Repository interface {
	LoadPreferences(context.Context) (database.PreferenceRecord, error)
	SavePreferences(context.Context, string, int64, int64) (bool, error)
}

type Snapshot struct {
	Preferences Preferences `json:"preferences"`
	Revision    int64       `json:"revision"`
}

type UpdateRequest struct {
	Preferences Preferences `json:"preferences"`
	Revision    int64       `json:"revision"`
}

type Result struct {
	OK        bool          `json:"ok"`
	Data      *Snapshot     `json:"data,omitempty"`
	Error     *app.AppError `json:"error,omitempty"`
	RequestID string        `json:"request_id"`
}

// Service 是设置的唯一绑定入口；所有写入由 revision 原子检查保护。
type Service struct {
	repository Repository
	hooks      Hooks
}

type Hooks struct {
	StartupCode          string
	MediaChanged         func(context.Context, Preferences)
	DeveloperModeChanged func(enabled bool, revision int64)
	WindowCloseSaved     func(quit bool, revision int64)
	LogPreferencesSaved  func(Preferences, int64)
	AutoReadChanged      func()
}

func NewService(repository Repository, hooks ...Hooks) *Service {
	s := &Service{repository: repository}
	if len(hooks) > 0 {
		s.hooks = hooks[0]
	}
	return s
}

func failure(code, message string, retryable bool) Result {
	return Result{RequestID: rand.Text(), Error: &app.AppError{Code: code, Message: message, Retryable: retryable}}
}

func (s *Service) Get(ctx context.Context) Result {
	if s.repository == nil {
		if s.hooks.StartupCode != "" {
			return failure(s.hooks.StartupCode, "数据库初始化失败，请重新启动。", false)
		}
		return failure("DatabaseError", "本地设置暂时无法读取，请检查数据目录权限后重新启动。", true)
	}
	record, err := s.repository.LoadPreferences(ctx)
	if err != nil {
		return failure("DatabaseError", "无法读取本地设置，请重试。", true)
	}
	if record.SchemaVersion != 1 {
		return failure("ConfigurationError", "设置来自较新的应用版本，请更新应用。", false)
	}
	prefs := Defaults()
	prefs.ReaderLayout = ""                         // 区分旧偏好缺字段与明确选择铺满。
	prefs.SystemNotificationMode = ""               // 区分旧偏好缺字段与新安装默认值。
	prefs.OnboardingCompleted = record.Revision > 0 // 旧版已保存过偏好的用户升级后默认视作已完成引导，避免打扰。
	if err := json.Unmarshal([]byte(record.JSON), &prefs); err != nil {
		return failure("ConfigurationError", "本地设置格式损坏，请恢复备份。", false)
	}
	if prefs.SystemNotificationMode == "" {
		if record.Revision == 0 {
			prefs.SystemNotificationMode = Defaults().SystemNotificationMode
		} else if prefs.NotificationMode == "native" {
			prefs.SystemNotificationMode = "background"
		} else {
			prefs.SystemNotificationMode = "off"
		}
	}
	prefs.normalize()
	return Result{OK: true, Data: &Snapshot{Preferences: prefs, Revision: record.Revision}, RequestID: rand.Text()}
}

func (s *Service) Update(ctx context.Context, req UpdateRequest) Result {
	if req.Revision < 0 {
		return failure("ValidationError", "设置版本无效。", false)
	}
	if req.Preferences.SettingsOpenMode == "" {
		req.Preferences.SettingsOpenMode = Defaults().SettingsOpenMode
	}
	if req.Preferences.SettingsSidebarWidth == 0 {
		req.Preferences.SettingsSidebarWidth = Defaults().SettingsSidebarWidth
	}
	if req.Preferences.ReaderTranslationDisplay == "" {
		req.Preferences.ReaderTranslationDisplay = Defaults().ReaderTranslationDisplay
	}
	if req.Preferences.ChatFilePreviewCodeTheme == "" {
		req.Preferences.ChatFilePreviewCodeTheme = Defaults().ChatFilePreviewCodeTheme
	}
	if req.Preferences.ChatFilesPanelWidth == 0 {
		req.Preferences.ChatFilesPanelWidth = Defaults().ChatFilesPanelWidth
	}
	if req.Preferences.ChatToolbarPinned == nil {
		req.Preferences.ChatToolbarPinned = Defaults().ChatToolbarPinned
	}
	if req.Preferences.LogRetentionDays == 0 {
		req.Preferences.LogRetentionDays = Defaults().LogRetentionDays
	}
	if req.Preferences.LightThemeID == "" {
		req.Preferences.LightThemeID = Defaults().LightThemeID
	}
	if req.Preferences.DarkThemeID == "" {
		req.Preferences.DarkThemeID = Defaults().DarkThemeID
	}
	if req.Preferences.InlineChatMode == "" {
		req.Preferences.InlineChatMode = Defaults().InlineChatMode
	}
	if req.Preferences.InlineChatFloatingWidth == 0 {
		req.Preferences.InlineChatFloatingWidth = Defaults().InlineChatFloatingWidth
	}
	if req.Preferences.InlineChatFloatingHeight == 0 {
		req.Preferences.InlineChatFloatingHeight = Defaults().InlineChatFloatingHeight
	}
	if req.Preferences.InlineChatDockedWidth == 0 {
		req.Preferences.InlineChatDockedWidth = Defaults().InlineChatDockedWidth
	}
	if req.Preferences.AutoReadDays == 0 {
		req.Preferences.AutoReadDays = Defaults().AutoReadDays
	}
	if req.Preferences.AutoReadBasis == "" {
		req.Preferences.AutoReadBasis = Defaults().AutoReadBasis
	}
	if req.Preferences.ArticleCopyFormat == "" {
		req.Preferences.ArticleCopyFormat = Defaults().ArticleCopyFormat
	}
	if req.Preferences.ChatCopyFormat == "" {
		req.Preferences.ChatCopyFormat = Defaults().ChatCopyFormat
	}
	if req.Preferences.SystemNotificationMode == "" {
		req.Preferences.SystemNotificationMode = Defaults().SystemNotificationMode
	}
	if req.Preferences.BellBadgeMode == "" {
		req.Preferences.BellBadgeMode = Defaults().BellBadgeMode
	}
	if err := req.Preferences.Validate(); err != nil {
		return failure("ValidationError", err.Error(), false)
	}
	if s.repository == nil {
		return failure("DatabaseError", "本地设置暂时无法保存，请重新启动。", true)
	}
	if req.Preferences.ReaderToolbarPinned == nil {
		req.Preferences.ReaderToolbarPinned = Defaults().ReaderToolbarPinned
	}
	req.Preferences.ReaderPinned = req.Preferences.ReaderLayout == "split"
	encoded, err := json.Marshal(req.Preferences)
	if err != nil || len(encoded) > 65536 {
		return failure("ValidationError", "设置内容超出允许范围。", false)
	}
	// 防止旧应用覆盖未来 schema；CAS 保证检查后的并发更新不会丢失。
	record, err := s.repository.LoadPreferences(ctx)
	if err != nil {
		return failure("DatabaseError", "无法读取本地设置，请重试。", true)
	}
	if record.SchemaVersion != 1 {
		return failure("ConfigurationError", "设置来自较新的应用版本，请更新应用。", false)
	}
	if record.Revision != req.Revision {
		return failure("Conflict", "设置已在其他窗口更新，请重新载入。", true)
	}
	ok, err := s.repository.SavePreferences(ctx, string(encoded), req.Revision, time.Now().UTC().UnixMilli())
	if err != nil {
		slog.ErrorContext(ctx, "保存本地偏好设置失败", "component", "settings", "error", err)
		return failure("DatabaseError", "设置保存失败，请重试。", true)
	}
	if !ok {
		slog.WarnContext(ctx, "保存本地偏好设置发生版本冲突", "component", "settings", "revision", req.Revision)
		return failure("Conflict", "设置已在其他窗口更新，请重新载入。", true)
	}
	if s.hooks.WindowCloseSaved != nil {
		s.hooks.WindowCloseSaved(req.Preferences.QuitOnWindowClose, req.Revision+1)
	}
	if s.hooks.LogPreferencesSaved != nil {
		s.hooks.LogPreferencesSaved(req.Preferences, req.Revision+1)
	}
	previous := Defaults()
	previous.OnboardingCompleted = record.Revision > 0
	decodeErr := json.Unmarshal([]byte(record.JSON), &previous)
	if decodeErr == nil && !previous.OnboardingCompleted && req.Preferences.OnboardingCompleted {
		slog.InfoContext(ctx, "新手引导已完成", "component", "settings", "revision", req.Revision+1)
	}
	if s.hooks.MediaChanged != nil || s.hooks.DeveloperModeChanged != nil || s.hooks.AutoReadChanged != nil {
		if s.hooks.MediaChanged != nil && (decodeErr != nil || previous.RemoteImages != req.Preferences.RemoteImages || previous.MediaCacheEnabled != req.Preferences.MediaCacheEnabled || previous.WebImageFallback != req.Preferences.WebImageFallback) {
			s.hooks.MediaChanged(ctx, req.Preferences)
		}
		if s.hooks.DeveloperModeChanged != nil && (decodeErr != nil || previous.DeveloperMode != req.Preferences.DeveloperMode) {
			s.hooks.DeveloperModeChanged(req.Preferences.DeveloperMode, req.Revision+1)
		}
		if s.hooks.AutoReadChanged != nil && (decodeErr != nil || previous.AutoReadPolicy() != req.Preferences.AutoReadPolicy()) {
			s.hooks.AutoReadChanged()
		}
	}

	return Result{OK: true, Data: &Snapshot{Preferences: req.Preferences, Revision: req.Revision + 1}, RequestID: rand.Text()}
}

func (p Preferences) AutoReadPolicy() database.AutoReadPolicy {
	return database.AutoReadPolicy{
		Enabled: p.AutoReadEnabled, Days: p.AutoReadDays,
		Basis: p.AutoReadBasis, SkipFavorites: p.AutoReadSkipFavorites,
	}
}
