package articleai

import (
	"context"
	"encoding/json"
	"io"
	"net/http"
	"path/filepath"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/coolerks/Fealdhord/internal/ai"
	"github.com/coolerks/Fealdhord/internal/aiconfig"
	"github.com/coolerks/Fealdhord/internal/assessment"
	"github.com/coolerks/Fealdhord/internal/database"
	"github.com/coolerks/Fealdhord/internal/database/sqlc"
)

type mockResolver struct{ model ai.Model }

func (m mockResolver) ResolveArticleModel(_ context.Context, _ string, id string, revision, _ int64) (aiconfig.Model, ai.Model, error) {
	return aiconfig.Model{ID: id, Name: "mock", Revision: revision}, m.model, nil
}

type mockModel func(context.Context, *ai.ModelRequest) (*ai.ModelResponse, error)

func (m mockModel) Generate(ctx context.Context, request *ai.ModelRequest) (*ai.ModelResponse, error) {
	return m(ctx, request)
}

func (m mockModel) Stream(context.Context, *ai.ModelRequest) (<-chan ai.ModelEvent, error) {
	panic("article evaluation must use one non-streaming request")
}

func textResponse(text string) *ai.ModelResponse {
	return &ai.ModelResponse{FinishReason: "stop", Message: ai.Message{Content: []ai.ContentBlock{{Type: "text", Text: text}}}}
}

func TestEvaluationRequestsFitModelBudgetWithoutDroppingCategories(t *testing.T) {
	body := strings.Repeat("本地文章包含需要评估的内容。", 120)
	snapshot := database.ArticleAISnapshot{
		Task:    "classification",
		Article: sqlc.ArticleAIInputRow{Title: "本地文章", Summary: "摘要", Body: body},
		Categories: []sqlc.ArticleAICategoriesRow{
			{ID: "a", Name: "甲", Description: strings.Repeat("分类规则", 16)},
			{ID: "b", Name: "乙"}, {ID: "c", Name: "丙"}, {ID: "d", Name: "丁"},
		},
	}
	model := aiconfig.Model{Name: "small", Metadata: ai.Metadata{Context: 1024, InputLimit: 700, OutputLimit: 256}}
	groups, err := planEvaluationRequests(snapshot, model)
	if err != nil || len(groups) < 2 {
		t.Fatalf("expected fitted category groups: %d, %v", len(groups), err)
	}
	var ids []string
	var preview string
	for _, group := range groups {
		request := group.request
		if got := ai.EstimateRequest(request); got > 700 || *request.MaxOutputTokens != 256 {
			t.Fatalf("request outside model budget: input=%d output=%d", got, *request.MaxOutputTokens)
		}
		var payload evaluationPayload
		if err := json.Unmarshal([]byte(request.Messages[0].Content[0].Text), &payload); err != nil {
			t.Fatal(err)
		}
		if preview == "" {
			preview = payload.Body
		}
		if payload.Title != snapshot.Article.Title || preview == "" || preview == body || payload.Body != preview {
			t.Fatal("category groups must receive the same bounded article preview")
		}
		for _, category := range payload.Categories {
			ids = append(ids, category.ID)
		}
	}
	if !slices.Equal(ids, []string{"a", "b", "c", "d"}) {
		t.Fatalf("missing or reordered categories: %v", ids)
	}
	snapshot.Task, snapshot.Categories = "featured", nil
	groups, err = planEvaluationRequests(snapshot, model)
	if err != nil || len(groups) != 1 || ai.EstimateRequest(groups[0].request) > 700 || *groups[0].request.MaxOutputTokens != 256 {
		t.Fatalf("featured request did not fit the model: %d, %v", len(groups), err)
	}
	model.Metadata.InputLimit = 32
	if _, err := planEvaluationRequests(snapshot, model); err == nil || err.Error() != "ContextWindowExceeded" {
		t.Fatalf("expected input that cannot fit to fail, got %v", err)
	}
}

func TestArticleAIWorkflow(t *testing.T) {
	ctx := context.Background()
	store, err := database.Open(ctx, filepath.Join(t.TempDir(), "local.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer store.Close()
	config := aiconfig.New(store.AIProviderQueries(), nil)
	provider, err := config.SaveProvider(ctx, aiconfig.ProviderInput{Provider: aiconfig.Provider{Name: "local", Protocol: "responses", BaseURL: "https://example.test", Enabled: true}})
	if err != nil {
		t.Fatal(err)
	}
	model, err := config.SaveModel(ctx, aiconfig.Model{ProviderID: provider.ID, Name: "mock", Enabled: true})
	if err != nil {
		t.Fatal(err)
	}
	for _, task := range []string{"classification", "featured"} {
		if err := config.Assign(ctx, task, model.ID); err != nil {
			t.Fatal(err)
		}
	}
	feed, err := store.EnsureFeed(ctx, "https://example.test/feed", "source")
	if err != nil {
		t.Fatal(err)
	}
	now := time.Now()
	first := database.ArticleInput{FeedID: feed, GUID: "a", Title: "First", Summary: "summary", Text: "local article", FetchedAt: now.UnixMilli()}
	id, err := store.UpsertArticle(ctx, first)
	if err != nil {
		t.Fatal(err)
	}
	second, err := store.UpsertArticle(ctx, database.ArticleInput{FeedID: feed, GUID: "b", Title: "Second", FetchedAt: now.Add(time.Minute).UnixMilli()})
	if err != nil {
		t.Fatal(err)
	}
	category, err := store.SaveCategory(ctx, database.CategoryInput{Name: "Reading"})
	if err != nil {
		t.Fatal(err)
	}
	calls := 0
	mutate, invalid := false, false
	service := New(store, mockResolver{model: mockModel(func(ctx context.Context, request *ai.ModelRequest) (*ai.ModelResponse, error) {
		calls++
		if mutate {
			mutate = false
			first.Text = "changed during request"
			if _, err := store.UpsertArticle(ctx, first); err != nil {
				t.Fatal(err)
			}
		}
		if invalid {
			return textResponse(`{"categories":[{"id":"foreign","confidence":0.9}]}`), nil
		}
		var payload struct {
			Title      string
			Categories []any
		}
		if err := json.Unmarshal([]byte(request.Messages[0].Content[0].Text), &payload); err != nil {
			t.Fatal(err)
		}
		if payload.Categories == nil {
			if payload.Title == "First" {
				return textResponse(`{"quality":0.9,"utility":0.8,"kind":"实践","sufficiency":"充分","flag":"无","gain":0.9,"importance":0.9,"relevance":0.9,"reason":"high"}`), nil
			}
			return textResponse(`{"quality":0.9,"utility":0.8,"kind":"实践","sufficiency":"充分","flag":"无","gain":0.9,"importance":0.7,"relevance":0.6,"reason":"threshold"}`), nil
		}
		return textResponse(`{"categories":[{"id":"` + category + `","confidence":0.9,"reason":"match"}]}`), nil
	})}, nil)
	input := Request{ArticleID: id, Task: "classification"}
	if _, err := service.Evaluate(ctx, input); err == nil || err.Error() != "Disabled" || calls != 0 {
		t.Fatalf("disabled: %v, %d", err, calls)
	}
	input.Preview = true
	result, err := service.Evaluate(ctx, input)
	if err != nil || len(result.Matches) != 1 {
		t.Fatalf("preview: %+v %v", result, err)
	}
	if rows, err := store.ArticleMemberships(ctx, id); err != nil || len(rows) != 1 || rows[0].Effective {
		t.Fatalf("preview wrote membership: %+v %v", rows, err)
	}
	settings, err := service.Settings(ctx)
	if err != nil {
		t.Fatal(err)
	}
	settings.Classification, settings.Featured = true, true
	if _, err := service.Save(ctx, settings); err != nil {
		t.Fatal(err)
	}
	input.Preview = false
	if err := store.SetMembership(ctx, id, category, "manual", "excluded", nil); err != nil {
		t.Fatal(err)
	}
	if _, err := service.Evaluate(ctx, input); err != nil {
		t.Fatal(err)
	}
	if rows, err := store.ArticleMemberships(ctx, id); err != nil || len(rows) != 1 || rows[0].Effective {
		t.Fatalf("AI overrode manual exclusion: %+v %v", rows, err)
	}
	if result, err := service.Evaluate(ctx, input); err != nil || !result.Cached || calls != 2 {
		t.Fatalf("cache: %+v %v calls=%d", result, err, calls)
	}
	first.Text = "invalidates cache"
	if _, err := store.UpsertArticle(ctx, first); err != nil {
		t.Fatal(err)
	}
	mutate = true
	if _, err := service.Evaluate(ctx, input); err == nil || err.Error() != "Conflict" {
		t.Fatalf("stale: %v", err)
	}
	invalid = true
	if _, err := service.Evaluate(ctx, input); err == nil || err.Error() != "InvalidModelOutput" || calls != 5 {
		t.Fatalf("invalid: %v calls=%d", err, calls)
	}
	invalid = false
	for _, article := range []string{id, second} {
		if _, err := service.Evaluate(ctx, Request{ArticleID: article, Task: "featured"}); err != nil {
			t.Fatal(err)
		}
	}
	query := database.ArticleQuery{Scope: database.ArticleScope{Kind: "featured"}, Limit: 1}
	page, err := store.QueryArticles(ctx, query)
	if err != nil || len(page.Items) != 1 || page.Items[0].ID != id || page.NextCursor == "" {
		t.Fatalf("ranked page: %+v %v", page, err)
	}
	query.Cursor = page.NextCursor
	page, err = store.QueryArticles(ctx, query)
	if err != nil || len(page.Items) != 1 || page.Items[0].ID != second {
		t.Fatalf("next ranked page: %+v %v", page, err)
	}
	if candidate, err := store.NextArticleAI(ctx, "featured", now.Add(-time.Hour), now); err != nil || candidate.ArticleID != "" {
		t.Fatalf("completed candidate: %+v %v", candidate, err)
	}
	settings, err = service.Settings(ctx)
	if err != nil {
		t.Fatal(err)
	}
	if err = store.SavePolicy(ctx, assessment.Policy{Weights: []int{15, 30, 20, 10, 25}, MinimumScore: 87, MinimumQuality: 60}); err != nil {
		t.Fatal(err)
	}
	settings.MinimumImportance = 0.8
	settings.TokensPerHour = 100000
	if _, err := service.Save(ctx, settings); err != nil {
		t.Fatal(err)
	}
	if _, err := store.QueryArticles(ctx, query); err != database.ErrCursorExpired {
		t.Fatalf("stale threshold cursor: %v", err)
	}
	query.Cursor = ""
	page, err = store.QueryArticles(ctx, query)
	if err != nil || len(page.Items) != 1 || page.Items[0].ID != id || page.NextCursor != "" {
		t.Fatalf("threshold: %+v %v", page, err)
	}
	before := calls
	if result, err := service.Evaluate(ctx, Request{ArticleID: second, Task: "featured"}); err != nil || !result.Cached || calls != before {
		t.Fatalf("threshold invalidated cache: %+v %v", result, err)
	}

	snapshot, err := store.ArticleAISnapshot(ctx, id, "featured", false)
	if err != nil {
		t.Fatal(err)
	}
	later := now.Add(2 * time.Hour)
	if _, err := store.StartArticleAIRequest(ctx, snapshot, false, 100000, later); err != nil {
		t.Fatal(err)
	}
	if _, err := store.StartArticleAIRequest(ctx, snapshot, false, 1, later); err != database.ErrArticleAIBudget {
		t.Fatalf("over budget: %v", err)
	}
	if _, err := store.StartArticleAIRequest(ctx, snapshot, false, 1, later.Add(time.Hour)); err != nil {
		t.Fatalf("expired budget: %v", err)
	}

}

func TestTranslationMethodCommitsAssignmentAndEngineTogether(t *testing.T) {
	ctx := context.Background()
	store, err := database.Open(ctx, filepath.Join(t.TempDir(), "local.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer store.Close()
	config := aiconfig.New(store.AIProviderQueries(), nil)
	provider, err := config.SaveProvider(ctx, aiconfig.ProviderInput{Provider: aiconfig.Provider{
		Name: "local", Protocol: "responses", BaseURL: "https://example.test", Enabled: true,
	}})
	if err != nil {
		t.Fatal(err)
	}
	model, err := config.SaveModel(ctx, aiconfig.Model{ProviderID: provider.ID, Name: "mock", Enabled: true})
	if err != nil {
		t.Fatal(err)
	}
	service := New(store, nil, nil)
	settings, err := service.Settings(ctx)
	if err != nil {
		t.Fatal(err)
	}
	free, err := service.SetTranslationMethod(ctx, "microsoft_edge", "", settings.Revision)
	if err != nil {
		t.Fatal(err)
	}
	if _, err = service.SetTranslationMethod(ctx, "ai", model.ID, settings.Revision); err == nil || err.Error() != "Conflict" {
		t.Fatalf("旧版本更新应回滚: %v", err)
	}
	if _, err = service.SetTranslationMethod(ctx, "ai", "missing", free.Revision); err == nil || err.Error() != "ConfigurationError" {
		t.Fatalf("缺失模型应拒绝切换: %v", err)
	}
	if _, err = config.AssignedModel(ctx, "translation"); err == nil {
		t.Fatal("失败更新留下了模型分配")
	}
	if current, err := service.Settings(ctx); err != nil || current.TranslationEngine != "microsoft_edge" || current.Revision != free.Revision {
		t.Fatalf("失败更新改变了引擎: %+v %v", current, err)
	}
	saved, err := service.SetTranslationMethod(ctx, "ai", model.ID, free.Revision)
	if err != nil || saved.TranslationEngine != "ai" || saved.Revision != free.Revision+1 {
		t.Fatalf("有效模型未能切换: %+v %v", saved, err)
	}
	if assigned, err := config.AssignedModel(ctx, "translation"); err != nil || assigned.ID != model.ID {
		t.Fatalf("有效模型未能分配: %+v %v", assigned, err)
	}
}

type modelsByTask map[string]ai.Model

func (m modelsByTask) ResolveArticleModel(_ context.Context, task, id string, revision, _ int64) (aiconfig.Model, ai.Model, error) {
	return aiconfig.Model{ID: id, Name: "mock", Revision: revision}, m[task], nil
}

func setupArticleAIReview(t *testing.T, models modelsByTask, articleText string) (*database.Store, *Service, string) {
	t.Helper()
	ctx := t.Context()
	store, err := database.Open(ctx, filepath.Join(t.TempDir(), "article-ai.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = store.Close() })
	config := aiconfig.New(store.AIProviderQueries(), nil)
	for _, task := range []string{"classification", "featured"} {
		provider, err := config.SaveProvider(ctx, aiconfig.ProviderInput{Provider: aiconfig.Provider{
			Name: task, Protocol: "responses", BaseURL: "https://" + task + ".example.test", Enabled: true,
		}})
		if err != nil {
			t.Fatal(err)
		}
		model, err := config.SaveModel(ctx, aiconfig.Model{ProviderID: provider.ID, Name: task, Enabled: true})
		if err != nil {
			t.Fatal(err)
		}
		if err := config.Assign(ctx, task, model.ID); err != nil {
			t.Fatal(err)
		}
	}
	feed, err := store.EnsureFeed(ctx, "https://example.test/articles", "测试订阅")
	if err != nil {
		t.Fatal(err)
	}
	article, err := store.UpsertArticle(ctx, database.ArticleInput{FeedID: feed, GUID: "article", Title: "测试文章", Text: articleText})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := store.SaveCategory(ctx, database.CategoryInput{Name: "开发"}); err != nil {
		t.Fatal(err)
	}
	service := New(store, models, nil)
	settings, err := service.Settings(ctx)
	if err != nil {
		t.Fatal(err)
	}
	settings.Classification, settings.Featured = true, true
	if _, err := service.Save(ctx, settings); err != nil {
		t.Fatal(err)
	}
	return store, service, article
}

func TestArticleAIRejectsArchivedInputsBeforeAndAfterModel(t *testing.T) {
	for _, archiveDuringRequest := range []bool{false, true} {
		t.Run(map[bool]string{false: "已归档", true: "评估中归档"}[archiveDuringRequest], func(t *testing.T) {
			ctx := t.Context()
			var store *database.Store
			var article string
			calls := 0
			model := mockModel(func(ctx context.Context, _ *ai.ModelRequest) (*ai.ModelResponse, error) {
				calls++
				if archiveDuringRequest {
					if _, err := store.ArchiveArticles(ctx, []string{article}); err != nil {
						return nil, err
					}
				}
				return textResponse(`{"quality":0.9,"utility":0.8,"kind":"实践","sufficiency":"充分","flag":"无","gain":0.9,"importance":0.9,"relevance":0.9,"reason":"解释"}`), nil
			})
			store, service, id := setupArticleAIReview(t, modelsByTask{"featured": model}, "测试正文")
			article = id
			if !archiveDuringRequest {
				if _, err := store.ArchiveArticles(ctx, []string{id}); err != nil {
					t.Fatal(err)
				}
			}
			if _, err := service.Evaluate(ctx, Request{Task: "featured", ArticleID: id}); err == nil || err.Error() != "NotFound" {
				t.Fatalf("已归档评估返回 %v", err)
			}
			if (calls > 0) != archiveDuringRequest {
				t.Fatalf("模型调用次数 %d", calls)
			}
			now := time.Now()
			work, err := store.NextArticleAI(ctx, "featured", now.Add(-database.ArticleAIWindow), now)
			if err != nil || work.ArticleID != "" {
				t.Fatalf("已归档文章仍是候选：%+v %v", work, err)
			}
			if _, err := store.RestoreArticles(ctx, []string{id}); err != nil {
				t.Fatal(err)
			}
			work, err = store.NextArticleAI(ctx, "featured", now.Add(-database.ArticleAIWindow), now)
			if err != nil || work.ArticleID != id {
				t.Fatalf("恢复后未发现待评文章或归档时写入缓存：%+v %v", work, err)
			}
		})
	}
}

func TestArticleAIBudgetUsageAndFeatureProfile(t *testing.T) {
	ctx := t.Context()
	calls := 0
	model := mockModel(func(context.Context, *ai.ModelRequest) (*ai.ModelResponse, error) {
		calls++
		response := textResponse(`{"quality":0.9,"utility":0.8,"kind":"实践","sufficiency":"充分","flag":"无","gain":0.9,"importance":0.9,"relevance":0.9,"reason":"解释"}`)
		if calls == 1 {
			response = textResponse(`{}`)
		}
		tokens := 20
		response.Usage = &ai.Usage{InputTokens: &tokens, OutputTokens: &tokens}
		return response, nil
	})
	store, service, article := setupArticleAIReview(t, modelsByTask{"featured": model}, strings.Repeat("article ", 150))
	settings, err := service.Settings(ctx)
	if err != nil {
		t.Fatal(err)
	}
	settings.TokensPerHour = 1000
	settings, err = service.Save(ctx, settings)
	if err != nil {
		t.Fatal(err)
	}
	request := Request{Task: "featured", ArticleID: article, Preview: true}
	if _, err := service.Evaluate(ctx, request); err == nil || err.Error() != "BudgetExceeded" || calls != 1 {
		t.Fatalf("预算应允许首次请求且阻止超额重试：%d %v", calls, err)
	}
	settings.TokensPerHour = 5000
	settings, err = service.Save(ctx, settings)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := service.Evaluate(ctx, request); err != nil {
		t.Fatal(err)
	}
	request.Preview = false
	if _, err := service.Evaluate(ctx, request); err != nil {
		t.Fatal(err)
	}
	settings.Prompt = "只选直接相关的分类"
	if _, err := service.Save(ctx, settings); err != nil {
		t.Fatal(err)
	}
	page, err := store.QueryArticles(ctx, database.ArticleQuery{Scope: database.ArticleScope{Kind: "featured"}, Limit: 2})
	if err != nil || len(page.Items) != 1 || page.Items[0].ID != article {
		t.Fatalf("分类提示变更导致精选结果丢失：%+v %v", page, err)
	}
	assessment, err := NewAPI(service).FeaturedAssessment(ctx, article)
	if err != nil || assessment.Reason != "解释" || assessment != page.Featured[article] || calls != 3 {
		t.Fatalf("复用列表的已有评分和理由：%+v，模型调用 %d 次，%v", assessment, calls, err)
	}
	if result, err := service.Evaluate(ctx, request); err != nil || !result.Cached || calls != 3 {
		t.Fatalf("精选缓存没有复用：%+v %d %v", result, calls, err)
	}
	stats, err := store.GetReadingStats(ctx, database.ReadingStatsFilter{Now: time.Now()})
	if err != nil || stats.AI.EvaluationCount != 3 || stats.AI.InputTokens != 60 || stats.AI.OutputTokens != 60 {
		t.Fatalf("统计应包含无效输出、试跑和正式评估：%+v %v", stats.AI, err)
	}
}

type evalTransport func(*http.Request) (*http.Response, error)

func (transport evalTransport) RoundTrip(request *http.Request) (*http.Response, error) {
	return transport(request)
}

type structuredResolver struct{ Resolver }

func (r structuredResolver) ResolveArticleModel(ctx context.Context, task, id string, modelRevision, providerRevision int64) (aiconfig.Model, ai.Model, error) {
	model, adapter, err := r.Resolver.ResolveArticleModel(ctx, task, id, modelRevision, providerRevision)
	model.Metadata.StructuredOutput = true
	return model, adapter, err
}

func TestArticleAIFallsBackWhenGatewayRejectsOutputSchema(t *testing.T) {
	calls := 0
	client := &http.Client{Transport: evalTransport(func(r *http.Request) (*http.Response, error) {
		calls++
		var request map[string]json.RawMessage
		if err := json.NewDecoder(r.Body).Decode(&request); err != nil {
			t.Fatal(err)
		}
		_, structured := request["text"]
		if calls == 1 {
			if !structured {
				t.Fatal("首个请求应使用结构化输出")
			}
			return &http.Response{StatusCode: http.StatusBadRequest, Body: io.NopCloser(strings.NewReader(`{"error":{"message":"not supported by gateway"}}`))}, nil
		}
		if structured {
			t.Fatal("重试应改用文本 JSON")
		}
		return &http.Response{StatusCode: http.StatusOK, Body: io.NopCloser(strings.NewReader(
			`{"status":"completed","output":[{"type":"message","role":"assistant","content":[{"type":"output_text","text":"{\"quality\":0.9,\"utility\":0.8,\"kind\":\"实践\",\"sufficiency\":\"充分\",\"flag\":\"无\",\"gain\":0.9,\"importance\":0.9,\"relevance\":0.9,\"reason\":\"测试评分\"}"}]}]}`))}, nil
	})}
	adapter, err := ai.NewResponses("https://example.test/v1", "", client)
	if err != nil {
		t.Fatal(err)
	}
	store, service, article := setupArticleAIReview(t, modelsByTask{"featured": adapter}, "测试正文")
	service.resolver = structuredResolver{service.resolver}
	result, err := service.Evaluate(t.Context(), Request{Task: "featured", ArticleID: article})
	if err != nil || result.Scores.Reason != "测试评分" || calls != 2 {
		t.Fatalf("文本回退结果：%+v，调用 %d 次，%v", result, calls, err)
	}
	stats, err := store.GetReadingStats(t.Context(), database.ReadingStatsFilter{})
	if err != nil || stats.AI.EvaluationCount != 2 {
		t.Fatalf("回退请求应分别计入用量：%+v %v", stats.AI, err)
	}
}

func TestArticleAIRetriesTransientModelErrorsOnce(t *testing.T) {
	calls := 0
	adapter := mockModel(func(context.Context, *ai.ModelRequest) (*ai.ModelResponse, error) {
		calls++
		if calls == 1 {
			return nil, &ai.ModelError{Code: "ProviderConnectionError"}
		}
		return textResponse(`{"quality":0.9,"utility":0.8,"kind":"实践","sufficiency":"充分","flag":"无","gain":0.9,"importance":0.9,"relevance":0.9,"reason":"重试成功"}`), nil
	})
	_, service, article := setupArticleAIReview(t, modelsByTask{"featured": adapter}, "测试正文")
	result, err := service.Evaluate(t.Context(), Request{Task: "featured", ArticleID: article})
	if err != nil || result.Scores.Reason != "重试成功" || calls != 2 {
		t.Fatalf("瞬时错误回归：%+v，调用 %d 次，%v", result, calls, err)
	}
}

func TestArticleAIProviderBackoffDoesNotBlockFeatured(t *testing.T) {
	classificationCalls, featuredCalls := 0, 0
	models := modelsByTask{
		"classification": mockModel(func(context.Context, *ai.ModelRequest) (*ai.ModelResponse, error) {
			classificationCalls++
			return nil, &ai.ModelError{Code: "RateLimitError", RetryAfter: 5 * time.Minute}
		}),
		"featured": mockModel(func(context.Context, *ai.ModelRequest) (*ai.ModelResponse, error) {
			featuredCalls++
			return textResponse(`{"quality":0.9,"utility":0.8,"kind":"实践","sufficiency":"充分","flag":"无","gain":0.9,"importance":0.9,"relevance":0.9,"reason":"独立供应商"}`), nil
		}),
	}
	_, service, _ := setupArticleAIReview(t, models, "测试正文")
	ctx := t.Context()
	if status, err := service.FeaturedStatus(ctx); err != nil || status.State != "pending" {
		t.Fatalf("初始精选状态：%+v %v", status, err)
	}
	service.runBackground(ctx, time.Now())
	service.runBackground(ctx, time.Now())
	if classificationCalls != 1 || featuredCalls != 1 {
		t.Fatalf("限流分类 %d 次，独立精选 %d 次", classificationCalls, featuredCalls)
	}
	if status, err := service.FeaturedStatus(ctx); err != nil || status.State != "ready" {
		t.Fatalf("完成后的精选状态：%+v %v", status, err)
	}
}
