package chat

import (
	"context"
	"database/sql"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/coolerks/Fealdhord/internal/ai"
	"github.com/coolerks/Fealdhord/internal/database"
)

func TestOpenUISystemPromptIncludesCatalogAndReadonlyGuard(t *testing.T) {
	normal := openUISystemPrompt(false)
	for _, want := range []string{"```openui", "BarChart", "RadarChart", "ArticleCard", "FeedSubscribeCard", "FeedSubscribeList", "WorkspaceFileCard", "Form", "@OpenArticle", "@AddFeed"} {
		if !strings.Contains(normal, want) {
			t.Fatalf("expected openUISystemPrompt(false) to contain %q", want)
		}
	}
	if strings.Contains(normal, "无人值守定时任务") {
		t.Fatalf("expected interactive prompt not to contain scheduled readonly guard")
	}

	readonly := openUISystemPrompt(true)
	if !strings.Contains(normal, "form = Form(") || strings.Contains(readonly, "form = Form(") {
		t.Fatal("交互表单示例应仅用于交互式对话")
	}
	_, signatures, ok := strings.Cut(normal, "## Component Signatures")
	catalog, _, end := strings.Cut(signatures, "## Action")
	if !ok || !end || !strings.Contains(readonly, catalog) || !strings.Contains(readonly, "## Final Verification") {
		t.Fatal("只读提示必须保留完整组件签名和最终校验")
	}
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

func TestOpenUIPromptSelectionPreservesChatBudget(t *testing.T) {
	for _, tc := range []struct {
		label          string
		window, tokens int
		catalog        string
	}{
		{label: "紧张时省略", window: 4096, tokens: 2700},
		{label: "小窗口使用精简目录", window: 8192, tokens: 1100, catalog: "精简"},
		{label: "32k窗口高占用时回退精简目录", window: 32768, tokens: 18000, catalog: "精简"},
		{label: "32k窗口带常规工具预算保留完整目录", window: 32768, tokens: 14000, catalog: "完整"},
		{label: "有余量时保留完整目录", window: 32768, tokens: 3000, catalog: "完整"},
	} {
		t.Run(tc.label, func(t *testing.T) {
			budget := ai.ContextBudget(ai.Metadata{Context: tc.window})
			prompt := selectOpenUIPrompt(budget.InputLimit, tc.tokens, true)
			if tc.catalog == "" {
				if prompt != "" {
					t.Fatal("optional prompt used the context reserved for chat")
				}
				return
			}
			if !strings.Contains(prompt, "无人值守定时任务") || !strings.Contains(prompt, "BarChart") || !strings.Contains(prompt, "ArticleCard") ||
				strings.Contains(prompt, "WorkspaceFileCard") != (tc.catalog == "完整") {
				t.Fatalf("期望%s目录，完整目录估算 %d，当前使用 %d，输入上限 %d", tc.catalog, ai.EstimateTokens(openUISystemPrompt(true)), tc.tokens, budget.InputLimit)
			}
			if tc.tokens+ai.EstimateTokens(prompt) > budget.InputLimit-budget.InputLimit/8 {
				t.Fatal("prompt exceeded the available input budget")
			}
		})
	}
}

func TestOpenUICannotSendOrSteerScheduledConversation(t *testing.T) {
	ctx := t.Context()
	db, err := database.Open(ctx, filepath.Join(t.TempDir(), "scheduled-chat.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	service, err := New(ctx, db, nil, nil)
	if err != nil {
		t.Fatal(err)
	}
	defer service.Close()
	conversation, err := service.createConversationWithTask(ctx, Scope{Kind: "global"}, "定时简报", sql.NullString{}, "task-fixture")
	if err != nil {
		t.Fatal(err)
	}
	if err := service.Send(ctx, SendInput{ConversationID: conversation.ID, Text: "继续", FromOpenUI: true, ApprovalMode: "bypass"}); errorCode(err) != "ChatConversationReadOnly" {
		t.Fatalf("generated send to scheduled conversation: %v", err)
	}
	if err := service.Steer(ctx, SteerInput{ConversationID: conversation.ID, Text: "继续", FromOpenUI: true}); errorCode(err) != "ChatConversationReadOnly" {
		t.Fatalf("generated steer to scheduled conversation: %v", err)
	}
}
