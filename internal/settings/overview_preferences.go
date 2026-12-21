package settings

import (
	"context"
	"crypto/rand"
	"encoding/json"
	"log/slog"
	"time"

	"github.com/coolerks/Fealdhord/internal/app"
)

const overviewPreferencesKey = "overview_preferences"

// OverviewSettingsRepository 提供 app_settings 通用键值读写（由 *database.Store 实现）。
type OverviewSettingsRepository interface {
	LoadAppSetting(ctx context.Context, key string) (string, error)
	SaveAppSetting(ctx context.Context, key, valueJSON string, updatedAt int64) error
}

// OverviewPreferences 持久化原 WebView localStorage 中的 4 类概览用户配置，
// 确保后台定时 S3 备份与跨平台恢复能够完整保留用户追踪设置。
type OverviewPreferences struct {
	HasRecord     bool              `json:"has_record,omitempty"`
	Tracking      json.RawMessage   `json:"tracking,omitempty"`
	MoreMode      string            `json:"more_mode,omitempty"`
	AutoTranslate *bool             `json:"auto_translate,omitempty"`
	Ranges        map[string]string `json:"ranges,omitempty"`
}

type OverviewPreferencesResult struct {
	OK        bool                 `json:"ok"`
	Data      *OverviewPreferences `json:"data,omitempty"`
	Error     *app.AppError        `json:"error,omitempty"`
	RequestID string               `json:"request_id"`
}

func (s *Service) GetOverviewPreferences(ctx context.Context) OverviewPreferencesResult {
	repo, ok := s.repository.(OverviewSettingsRepository)
	if !ok || repo == nil {
		return OverviewPreferencesResult{
			OK:        true,
			Data:      &OverviewPreferences{},
			RequestID: rand.Text(),
		}
	}
	raw, err := repo.LoadAppSetting(ctx, overviewPreferencesKey)
	if err != nil {
		slog.WarnContext(ctx, "读取概览配置失败", "component", "settings", "error", err)
		return OverviewPreferencesResult{
			RequestID: rand.Text(),
			Error:     &app.AppError{Code: "DatabaseError", Message: "无法读取概览配置。", Retryable: true},
		}
	}
	if raw == "" {
		return OverviewPreferencesResult{OK: true, Data: &OverviewPreferences{}, RequestID: rand.Text()}
	}
	var prefs OverviewPreferences
	if err := json.Unmarshal([]byte(raw), &prefs); err != nil {
		slog.WarnContext(ctx, "解析概览配置失败", "component", "settings", "error", err)
		return OverviewPreferencesResult{OK: true, Data: &OverviewPreferences{HasRecord: true}, RequestID: rand.Text()}
	}
	prefs.HasRecord = true
	return OverviewPreferencesResult{OK: true, Data: &prefs, RequestID: rand.Text()}
}

func (s *Service) SaveOverviewPreferences(ctx context.Context, prefs OverviewPreferences) OverviewPreferencesResult {
	repo, ok := s.repository.(OverviewSettingsRepository)
	if !ok || repo == nil {
		return OverviewPreferencesResult{
			RequestID: rand.Text(),
			Error:     &app.AppError{Code: "DatabaseError", Message: "本地数据库未就绪，无法保存概览配置。", Retryable: true},
		}
	}
	encoded, err := json.Marshal(prefs)
	if err != nil {
		return OverviewPreferencesResult{
			RequestID: rand.Text(),
			Error:     &app.AppError{Code: "ValidationError", Message: "概览配置格式无效。", Retryable: false},
		}
	}
	if err := repo.SaveAppSetting(ctx, overviewPreferencesKey, string(encoded), time.Now().UTC().UnixMilli()); err != nil {
		slog.ErrorContext(ctx, "保存概览配置失败", "component", "settings", "error", err)
		return OverviewPreferencesResult{
			RequestID: rand.Text(),
			Error:     &app.AppError{Code: "DatabaseError", Message: "保存概览配置失败，请重试。", Retryable: true},
		}
	}
	return OverviewPreferencesResult{OK: true, Data: &prefs, RequestID: rand.Text()}
}
