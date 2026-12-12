package articleai

import (
	"context"
	"strings"
	"testing"
	"time"

	"github.com/coolerks/Fealdhord/internal/ai"
	"github.com/coolerks/Fealdhord/internal/assessment"
)

func TestAssessmentManagement(t *testing.T) {
	ctx := t.Context()
	calls := 0
	models := modelsByTask{
		"classification": mockModel(func(context.Context, *ai.ModelRequest) (*ai.ModelResponse, error) {
			return textResponse(`{"categories":[]}`), nil
		}),
		"featured": mockModel(func(_ context.Context, req *ai.ModelRequest) (*ai.ModelResponse, error) {
			calls++
			if !strings.Contains(req.System, "关注 Go") {
				t.Fatal(req.System)
			}
			return textResponse(`{"importance":0.9,"relevance":0.8,"reason":"技术实践"}`), nil
		}),
	}
	store, s, article := setupArticleAIReview(t, models, "正文")
	api := NewAPI(s)
	if err := api.SaveAssessmentRule(ctx, assessment.Rule{Inclusion: "关注 Go"}); err != nil {
		t.Fatal(err)
	}
	f := assessment.Filter{Task: "featured", State: "missing", Reading: "unread", Search: "测试"}
	check := func(state string) assessment.Overview {
		t.Helper()
		f.State = state
		o, _, e := store.AssessmentOverview(ctx, f)
		if e != nil || o.Counts[state] != 1 || len(o.Items) != 1 {
			t.Fatalf("状态 %s: %+v %v", state, o, e)
		}
		return o
	}
	f.IDs = []string{"not-selected"}
	if _, err := api.QueueAssessment(ctx, f, 1); err == nil {
		t.Fatal("选择范围外的文章不应入队")
	}
	f.IDs = []string{article}
	check("missing")
	if _, err := api.QueueAssessment(ctx, f, 2); err == nil {
		t.Fatal("预估变化应回滚")
	}
	id, err := api.QueueAssessment(ctx, f, 1)
	if err != nil {
		t.Fatal(err)
	}
	check("queued")
	if err = api.ControlAssessment(ctx, id, "pause"); err != nil {
		t.Fatal(err)
	}
	check("paused")
	s.runBackground(ctx, time.Now())
	if calls != 0 {
		t.Fatal("暂停后自动队列绕过了限制")
	}
	if err = api.ControlAssessment(ctx, id, "resume"); err != nil {
		t.Fatal(err)
	}
	s.runBackground(ctx, time.Now())
	if o := check("done"); o.Items[0].Score != 86 || o.Batches[0].Done != 1 {
		t.Fatal(o)
	}
	f.State = ""
	if _, err = api.QueueAssessment(ctx, f, 1); err != nil {
		t.Fatal(err)
	}
	s.runBackground(ctx, time.Now())
	if calls != 2 {
		t.Fatalf("重评命中缓存 %d", calls)
	}
	if err = api.SaveAssessmentRule(ctx, assessment.Rule{Inclusion: "关注 Rust"}); err != nil {
		t.Fatal(err)
	}
	check("stale")
	s.runBackground(ctx, time.Now())
	if calls != 2 {
		t.Fatal("修改偏好不应自动重评旧文章")
	}
	f.Task = "classification"
	check("done")
	rules, err := api.AssessmentRules(ctx)
	if err != nil {
		t.Fatal(err)
	}
	r := rules.Categories[0]
	r.Threshold = .9
	if err = api.SaveAssessmentRule(ctx, r); err != nil {
		t.Fatal(err)
	}
	check("done")
	r.Exclusion = "融资"
	if err = api.SaveAssessmentRule(ctx, r); err != nil {
		t.Fatal(err)
	}
	check("stale")
	snap, err := store.ArticleAISnapshot(ctx, "", "classification", true)
	if err != nil || !strings.Contains(snap.Categories[0].Description, "融资") {
		t.Fatal(snap, err)
	}
}
