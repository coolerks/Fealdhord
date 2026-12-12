package articleai

import (
	"context"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/coolerks/Fealdhord/internal/ai"
	"github.com/coolerks/Fealdhord/internal/assessment"
	"github.com/coolerks/Fealdhord/internal/database"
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
			return textResponse(`{"quality":0.9,"utility":0.8,"kind":"实践","sufficiency":"充分","flag":"无","gain":0.9,"importance":0.9,"relevance":0.8,"reason":"技术实践"}`), nil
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
	if o := check("done"); o.Items[0].Score != 87 || o.Batches[0].Done != 1 {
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

func TestJointAssessmentAndLocalWeights(t *testing.T) {
	ctx := t.Context()
	var target string
	var sawExample bool
	models := modelsByTask{
		"classification": mockModel(func(_ context.Context, r *ai.ModelRequest) (*ai.ModelResponse, error) {
			if !strings.Contains(r.Messages[0].Content[0].Text, target) || strings.Contains(r.Messages[0].Content[0].Text, "其他主题") {
				t.Fatal("请求超出目标分类")
			}
			return textResponse(`{"categories":[]}`), nil
		}),
		"featured": mockModel(func(_ context.Context, r *ai.ModelRequest) (*ai.ModelResponse, error) {
			sawExample = strings.Contains(r.Messages[0].Content[0].Text, "examples")
			return textResponse(`{"quality":0.6,"utility":0.5,"kind":"实践","sufficiency":"充分","flag":"无","gain":0.9,"relevance":0.95,"importance":0.8,"reason":"技术"}`), nil
		}),
	}
	store, s, id := setupArticleAIReview(t, models, "原文")
	api := NewAPI(s)
	rules, err := api.AssessmentRules(ctx)
	if err != nil {
		t.Fatal(err)
	}
	target = rules.Categories[0].ID
	other, err := store.SaveCategory(ctx, database.CategoryInput{Name: "其他主题"})
	if err != nil {
		t.Fatal(err)
	}
	confidence := .99
	for _, c := range []string{target, other} {
		if err = store.SetMembership(ctx, id, c, "ai", "included", &confidence); err != nil {
			t.Fatal(err)
		}
	}
	plans := []assessment.Plan{{Filter: assessment.Filter{Task: "featured", State: "missing"}, Expected: 1}, {Filter: assessment.Filter{Task: "classification", Target: target, State: "missing"}, Expected: 2}}
	if _, err = api.QueueAssessments(ctx, plans); err == nil {
		t.Fatal("联合请求未回滚")
	}
	plans[1].Expected = 1
	if _, err = api.QueueAssessments(ctx, plans); err != nil {
		t.Fatal(err)
	}
	s.runBackground(ctx, time.Now())
	for _, c := range []string{target, other} {
		members, e := store.EffectiveMembers(ctx, c)
		if e != nil || slices.Contains(members, id) != (c == other) {
			t.Fatalf("局部分类覆盖错误 %s %v %v", c, members, e)
		}
	}
	for _, task := range []string{"featured", "classification"} {
		f := assessment.Filter{Task: task}
		if task == "classification" {
			f.Target = target
		}
		o, e := api.AssessmentOverview(ctx, f)
		if e != nil || o.Counts["done"] != 1 {
			t.Fatal(o, e)
		}
	}
	if err = api.SaveWeights(ctx, []int{100, 1, 0, 0, 0}); err == nil {
		t.Fatal("拒绝错误总权重")
	}
	if err = api.SaveWeights(ctx, []int{0, 100, 0, 0, 0}); err != nil {
		t.Fatal(err)
	}
	if err = api.SaveFeedback(ctx, id, "", 1); err != nil {
		t.Fatal(err)
	}
	o, err := api.AssessmentOverview(ctx, assessment.Filter{Task: "featured"})
	if err != nil || o.Counts["done"] != 1 || o.Items[0].Score != 60 || len(o.Items[0].Dimensions) != 5 || o.Items[0].Feedback != 1 {
		t.Fatal(o, err)
	}
	if _, err = api.TrialAssessment(ctx, id, "featured", ""); err != nil || !sawExample {
		t.Fatal("反馈试跑", err)
	}
	if err = api.SaveFeedback(ctx, id, "", 0); err != nil {
		t.Fatal(err)
	}
	if _, err = api.TrialAssessment(ctx, id, "featured", ""); err != nil || sawExample {
		t.Fatal("撤回反馈", err)
	}
}

func TestOverviewScoresAreScoped(t *testing.T) {
	ctx := t.Context()
	store, s, id := setupArticleAIReview(t, modelsByTask{"classification": mockModel(func(_ context.Context, _ *ai.ModelRequest) (*ai.ModelResponse, error) {
		return textResponse(`{"categories":[]}`), nil
	}), "featured": mockModel(func(_ context.Context, _ *ai.ModelRequest) (*ai.ModelResponse, error) {
		return textResponse(`{"quality":0.99,"utility":0.99,"kind":"实践","sufficiency":"充分","flag":"无","gain":0.99,"relevance":0.99,"importance":0.99,"reason":"专题推荐"}`), nil
	})}, "原文")
	api := NewAPI(s)
	if _, err := api.QueueAssessments(ctx, []assessment.Plan{{Filter: assessment.Filter{Task: "featured", State: "missing"}, Expected: 1}}); err != nil {
		t.Fatal(err)
	}
	s.runBackground(ctx, time.Now())
	if scores, err := store.OverviewScores(ctx, []string{id}); err != nil || scores[id].Score != 99 || scores[id].Reason != "专题推荐" {
		t.Fatal(scores, err)
	}
	if scores, err := store.OverviewScores(ctx, []string{"unrelated"}); err != nil || len(scores) != 0 {
		t.Fatal(scores, err)
	}
}
