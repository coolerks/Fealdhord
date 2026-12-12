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
	if _, err = store.CreateHighlight(ctx, database.HighlightInput{ArticleID: source.ArticleID, Exact: "本地划线", Note: "私人笔记"}); err != nil {
		t.Fatal(err)
	}
	calls := 0
	service := New(store, testResolver{testModel(func(_ context.Context, r *ai.ModelRequest) (*ai.ModelResponse, error) {
		calls++
		input := r.Messages[0].Content[0].Text
		if !strings.Contains(input, "测试摘录") || strings.Contains(input, "不可发送") || strings.Contains(input, "私人笔记") || strings.Contains(input, "本地划线") {
			t.Fatal("输入范围不正确")
		}
		return overviewOutput(`{"summary":{"text":"概览","refs":[1]},"progress":[{"text":"","refs":[]}]}`), nil
	})}, nil)
	req := OverviewRequest{Category: id, Since: "2000-01-01", Until: "2099-01-01", Goals: []string{"开发"}}
	data, err := service.Overview(ctx, req)
	if err != nil || len(data.Sources) != 1 || calls != 0 {
		t.Fatal(data, err)
	}
	if len(data.Notes) != 1 || data.Notes[0].Note != "私人笔记" || data.Reading[source.ArticleID].Read {
		t.Fatal(data)
	}
	if err = store.SetRead(ctx, source.ArticleID, true); err != nil {
		t.Fatal(err)
	}
	before := data.Fingerprint
	req.Generate = true
	data, err = service.Overview(ctx, req)
	if err != nil || data.Report == nil || calls != 1 || data.Fingerprint != before || !data.Reading[source.ArticleID].Read {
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
	if err != nil || len(data.Sources) != 0 || len(data.Notes) != 0 || calls != 1 {
		t.Fatal(data, err)
	}
}

func TestFeedOverviewRetry(t *testing.T) {
	_, store, input, _ := summaryFixture(t, "body", true)
	for _, success := range []bool{true, false} {
		calls := 0
		service := New(store, testResolver{testModel(func(_ context.Context, r *ai.ModelRequest) (*ai.ModelResponse, error) {
			calls++
			if !success && calls == 1 {
				return nil, failure("InvalidModelOutput")
			}
			if success && calls == 2 {
				return overviewOutput(`{"summary":{"text":"ok","refs":[1]}}`), nil
			}
			return overviewOutput(`{"summary":{"text":"bad","refs":[2]}}`), nil
		})}, nil)
		data, err := service.Overview(t.Context(), OverviewRequest{Category: "feed:" + input.FeedID, Since: "2000-01-01", Until: "2099-01-01", Generate: true})
		if success && (err != nil || calls != 2 || data.Report == nil) || !success && (err == nil || calls != 3 || data.Report != nil) {
			t.Fatal(data, err, calls)
		}
	}
}

func TestOverviewSmartUnreadAndLatestModes(t *testing.T) {
	_, store, input, source := summaryFixture(t, "body", true)
	ctx := t.Context()
	service := New(store, nil, nil)
	scopeID := "feed:" + input.FeedID

	// 空的近期时间窗下，smart 模式自动回退拉取更早的最新文章。
	smart, err := service.Overview(ctx, OverviewRequest{Category: scopeID, Mode: "smart", Since: "2099-01-01", Until: "2099-01-08", Limit: 20})
	if err != nil || len(smart.Sources) != 1 || smart.Sources[0].ID != source.ArticleID {
		t.Fatalf("expected smart fallback to include older article, got %+v err=%v", smart, err)
	}

	// latest 模式不要求 Since/Until。
	latest, err := service.Overview(ctx, OverviewRequest{Category: scopeID, Mode: "latest", Limit: 1})
	if err != nil || len(latest.Sources) != 1 {
		t.Fatalf("expected latest mode to return 1 article, got %+v err=%v", latest, err)
	}

	// unread 模式仅返回未读文章。
	unread, err := service.Overview(ctx, OverviewRequest{Category: scopeID, Mode: "unread"})
	if err != nil || len(unread.Sources) != 1 {
		t.Fatalf("expected unread mode to return 1 unread article, got %+v err=%v", unread, err)
	}
	if err = store.SetRead(ctx, source.ArticleID, true); err != nil {
		t.Fatal(err)
	}
	unreadAfter, err := service.Overview(ctx, OverviewRequest{Category: scopeID, Mode: "unread"})
	if err != nil || len(unreadAfter.Sources) != 0 {
		t.Fatalf("expected unread mode to exclude read article, got %+v err=%v", unreadAfter, err)
	}

	// 非法 mode 应返回校验错误。
	if _, err = service.Overview(ctx, OverviewRequest{Category: scopeID, Mode: "invalid"}); err == nil {
		t.Fatal("expected ValidationError for unknown mode")
	}
}

func TestOverviewOptionalEvidence(t *testing.T) {
	report, err := decodeOverview(overviewOutput(`{"summary":{"text":"有变化","refs":[1]},"topics":[{"text":"主题","refs":[1]},{"text":"主题","refs":[1]},{"text":"越界","refs":[2]}],"questions":[{"text":"问题","refs":[]},{"text":"如何使用？","refs":[1]}]}`), 1, 0)
	if err != nil || len(report.Topics) != 1 || len(report.Questions) != 1 || report.Questions[0].Text != "如何使用？" {
		t.Fatal(report, err)
	}
}
