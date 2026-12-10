package chat

import (
	"context"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/coolerks/Fealdhord/internal/database"
)

func TestOpenUISystemPromptIncludesCatalogAndReadonlyGuard(t *testing.T) {
	normal := openUISystemPrompt(false)
	for _, want := range []string{"```openui", "BarChart", "RadarChart", "ArticleCard", "WorkspaceFileCard", "Form", "@OpenArticle"} {
		if !strings.Contains(normal, want) {
			t.Fatalf("expected openUISystemPrompt(false) to contain %q", want)
		}
	}
	if strings.Contains(normal, "无人值守定时任务") {
		t.Fatalf("expected interactive prompt not to contain scheduled readonly guard")
	}

	readonly := openUISystemPrompt(true)
	if !strings.Contains(readonly, "无人值守定时任务") {
		t.Fatalf("expected readonly prompt to contain scheduled readonly guard")
	}
}

func TestServiceGenerativeUIEnabledRespectsPreference(t *testing.T) {
	ctx := context.Background()
	db, err := database.Open(ctx, filepath.Join(t.TempDir(), "chat-openui.db"))
	if err != nil {
		t.Fatalf("open db: %v", err)
	}
	t.Cleanup(func() { _ = db.Close() })

	svc := &Service{store: db}
	if !svc.generativeUIEnabled(ctx) {
		t.Fatalf("expected generativeUIEnabled to default true")
	}

	rec, err := db.LoadPreferences(ctx)
	if err != nil {
		t.Fatalf("load preferences: %v", err)
	}
	ok, err := db.SavePreferences(ctx, `{"chat_generative_ui_enabled":false}`, rec.Revision, time.Now().UnixMilli())
	if err != nil || !ok {
		t.Fatalf("save preferences: ok=%v err=%v", ok, err)
	}
	if svc.generativeUIEnabled(ctx) {
		t.Fatalf("expected generativeUIEnabled to be false after disabling")
	}
}
