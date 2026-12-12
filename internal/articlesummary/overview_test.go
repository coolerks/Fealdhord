package articlesummary

import (
	"context"
	"strings"
	"testing"

	"github.com/coolerks/Fealdhord/internal/ai"
	"github.com/coolerks/Fealdhord/internal/database"
)

func overviewOutput(value string) *ai.ModelResponse {
	return &ai.ModelResponse{FinishReason: "stop", Message: ai.Message{Content: []ai.ContentBlock{{Type: "text", Text: value}}}}
}

func TestOverviewRequiresEvidence(t *testing.T) {
	for _, raw := range []string{
		`{"summary":{"text":"错引","refs":[2]}}`,
		`{"summary":{"text":"概览","refs":[1]},"events":[{"text":"动态","refs":[0]}]}`,
		`{"summary":{"text":"概览","refs":[1]},"progress":[{"text":"进展","refs":[]}]}`,
		`{"summary":{"text":"概览","refs":[1]},"picks":[{"text":"阅读","refs":[1,1]}]}`,
	} {
		goals := 0
		if strings.Contains(raw, "progress") {
			goals = 1
		}
		if _, err := decodeOverview(overviewOutput(raw), 1, goals); err == nil {
			t.Fatalf("accepted %s", raw)
		}
	}
}

func TestOverviewUsesEffectiveMembersAndSkipsUnchanged(t *testing.T) {
	_, store, _, source := summaryFixture(t, "不可发送的完整正文", true)
	ctx := t.Context()
	id, err := store.SaveCategory(ctx, database.CategoryInput{Name: "技术", Icon: "folder"})
	if err != nil {
		t.Fatal(err)
	}
	if err = store.SetMembership(ctx, source.ArticleID, id, "manual", "included", nil); err != nil {
		t.Fatal(err)
	}
	calls := 0
	service := New(store, testResolver{testModel(func(_ context.Context, r *ai.ModelRequest) (*ai.ModelResponse, error) {
		calls++
		input := r.Messages[0].Content[0].Text
		if !strings.Contains(input, "测试摘录") || strings.Contains(input, "不可发送") {
			t.Fatal("输入范围不正确")
		}
		return overviewOutput(`{"summary":{"text":"概览","refs":[1]},"progress":[{"text":"","refs":[]}]}`), nil
	})}, nil)
	req := OverviewRequest{Category: id, Since: "2000-01-01", Until: "2099-01-01", Goals: []string{"开发"}}
	data, err := service.Overview(ctx, req)
	if err != nil || len(data.Sources) != 1 || calls != 0 {
		t.Fatal(data, err)
	}
	req.Generate = true
	data, err = service.Overview(ctx, req)
	if err != nil || data.Report == nil || calls != 1 {
		t.Fatal(data, err)
	}
	req.Previous = data.Fingerprint
	if _, err = service.Overview(ctx, req); err != nil || calls != 1 {
		t.Fatal(err, calls)
	}
	if err = store.SetMembership(ctx, source.ArticleID, id, "manual", "excluded", nil); err != nil {
		t.Fatal(err)
	}
	data, err = service.Overview(ctx, req)
	if err != nil || len(data.Sources) != 0 || calls != 1 {
		t.Fatal(data, err)
	}
}
