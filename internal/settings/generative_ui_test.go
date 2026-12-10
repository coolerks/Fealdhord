package settings

import (
	"context"
	"encoding/json"
	"testing"

	"github.com/coolerks/Fealdhord/internal/database"
)

type memoryPrefRepo struct {
	rec database.PreferenceRecord
}

func (m *memoryPrefRepo) LoadPreferences(context.Context) (database.PreferenceRecord, error) {
	return m.rec, nil
}

func (m *memoryPrefRepo) SavePreferences(_ context.Context, raw string, expectedRev, _ int64) (bool, error) {
	if expectedRev != m.rec.Revision {
		return false, nil
	}
	m.rec.JSON = raw
	m.rec.Revision++
	return true, nil
}

func TestChatGenerativeUIEnabledDefaultsAndPersists(t *testing.T) {
	ctx := context.Background()

	// 1. 新安装默认开启
	if !Defaults().ChatGenerativeUIEnabled {
		t.Fatalf("expected ChatGenerativeUIEnabled default to be true")
	}

	// 2. 老版本 JSON 缺少该字段时默认开启
	repo := &memoryPrefRepo{rec: database.PreferenceRecord{SchemaVersion: 1, JSON: `{"theme":"system"}`, Revision: 1}}
	svc := NewService(repo)
	got := svc.Get(ctx)
	if !got.OK || got.Data == nil {
		t.Fatalf("Get failed: %+v", got)
	}
	if !got.Data.Preferences.ChatGenerativeUIEnabled {
		t.Fatalf("expected missing chat_generative_ui_enabled to default true")
	}

	// 3. 关闭后持久化且重读保持关闭
	prefs := got.Data.Preferences
	prefs.ChatGenerativeUIEnabled = false
	updated := svc.Update(ctx, UpdateRequest{Preferences: prefs, Revision: got.Data.Revision})
	if !updated.OK || updated.Data == nil {
		t.Fatalf("Update failed: %+v", updated)
	}
	if updated.Data.Preferences.ChatGenerativeUIEnabled {
		t.Fatalf("expected updated preference to be false")
	}

	var stored map[string]any
	if err := json.Unmarshal([]byte(repo.rec.JSON), &stored); err != nil {
		t.Fatalf("unmarshal stored JSON: %v", err)
	}
	if v, ok := stored["chat_generative_ui_enabled"].(bool); !ok || v {
		t.Fatalf("expected stored chat_generative_ui_enabled=false, got %#v", stored["chat_generative_ui_enabled"])
	}

	reloaded := svc.Get(ctx)
	if !reloaded.OK || reloaded.Data == nil || reloaded.Data.Preferences.ChatGenerativeUIEnabled {
		t.Fatalf("expected reloaded preference to stay false, got %+v", reloaded)
	}
}
