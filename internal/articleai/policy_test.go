package articleai

import (
	"context"
	"slices"
	"strings"
	"testing"

	"github.com/coolerks/Fealdhord/internal/ai"
	"github.com/coolerks/Fealdhord/internal/assessment"
	"github.com/coolerks/Fealdhord/internal/database"
)

func TestPolicyDraftRequiresApply(t *testing.T) {
	ctx := t.Context()
	calls := 0
	model := mockModel(func(_ context.Context, r *ai.ModelRequest) (*ai.ModelResponse, error) {
		calls++
		body := r.Messages[0].Content[0].Text
		if strings.Contains(body, "私密正文") || !strings.Contains(body, "深度阅读") {
			t.Fatal("草案输入异常")
		}
		if calls == 2 && !strings.Contains(body, "关注实测") {
			t.Fatal("修订缺少草案")
		}
		return textResponse(`{"weights":[10,35,20,5,30],"minimumScore":78,"minimumQuality":65,"preference":"关注实测","reason":"提高原创证据的权重"}`), nil
	})
	_, s, _ := setupArticleAIReview(t, modelsByTask{"featured": model}, "私密正文")
	a := NewAPI(s)
	p := assessment.Policy{Weights: []int{15, 30, 20, 10, 25}, MinimumScore: 75, MinimumQuality: 60}
	draft, err := a.DraftPolicy(ctx, "深度阅读", p)
	if err != nil {
		t.Fatal(err)
	}
	if _, err = a.DraftPolicy(ctx, "深度阅读，增加实测", draft.Policy); err != nil {
		t.Fatal(err)
	}
	before, err := a.AssessmentRules(ctx)
	if err != nil || before.Preference != "" || !slices.Equal(before.Weights, p.Weights) {
		t.Fatal(before, err)
	}
	if err = a.ApplyPolicy(ctx, draft.Policy); err != nil {
		t.Fatal(err)
	}
	after, err := a.AssessmentRules(ctx)
	if err != nil || after.Preference != "关注实测" || after.MinimumQuality != 65 || after.MinimumScore != 78 || !slices.Equal(after.Weights, draft.Policy.Weights) {
		t.Fatal(after, err)
	}
	for _, v := range []string{`{}`, `{"weights":[100,0,0,0,0],"minimumScore":80,"minimumQuality":65,"preference":"","reason":"无"}`, `{"weights":[10,35,20,5,30],"minimumScore":-1,"minimumQuality":65,"preference":"","reason":"无"}`} {
		if _, err := parseProposal(textResponse(v)); err == nil {
			t.Fatal("无效草案未拒绝")
		}
	}
}

func TestScoringWithoutPreferenceAndQualityGate(t *testing.T) {
	ctx := t.Context()
	flag := "无"
	model := mockModel(func(context.Context, *ai.ModelRequest) (*ai.ModelResponse, error) {
		return textResponse(`{"kind":"人文","sufficiency":"充分","flag":"` + flag + `","gain":1,"relevance":0,"quality":1,"importance":0.1,"utility":1,"reason":"原创"}`), nil
	})
	store, s, id := setupArticleAIReview(t, modelsByTask{"featured": model}, "正文")
	for _, test := range []struct {
		flag         string
		score, count int
	}{{"无", 89, 1}, {"标题党", 45, 0}, {"广告", 0, 0}} {
		flag = test.flag
		if _, err := s.Evaluate(ctx, Request{Task: "featured", ArticleID: id, force: true}); err != nil {
			t.Fatal(err)
		}
		overview, _, err := store.AssessmentOverview(ctx, assessment.Filter{Task: "featured"})
		if err != nil || overview.Items[0].Score != test.score || overview.Items[0].Evidence.Flag != flag {
			t.Fatal(overview, err)
		}
		page, err := store.QueryArticles(ctx, database.ArticleQuery{Scope: database.ArticleScope{Kind: "featured"}, Limit: 10})
		if err != nil || len(page.Items) != test.count {
			t.Fatal(page, err)
		}
	}
}
