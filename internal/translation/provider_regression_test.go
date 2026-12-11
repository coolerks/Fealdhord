package translation

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"slices"
	"strings"
	"testing"
	"time"
	"unicode/utf8"

	"github.com/coolerks/Fealdhord/internal/ai"
	"github.com/coolerks/Fealdhord/internal/articleai"
	"github.com/coolerks/Fealdhord/internal/database"
	"github.com/coolerks/Fealdhord/internal/database/sqlc"
	"github.com/coolerks/Fealdhord/internal/reader"
)

type testMTEngine struct {
	caps EngineCapabilities
	run  func(context.Context, BatchRequest) (BatchResult, error)
}

func (e testMTEngine) ID() EngineID                             { return EngineBaidu }
func (e testMTEngine) Capabilities() EngineCapabilities         { return e.caps }
func (e testMTEngine) SupportsLanguagePair(string, string) bool { return true }
func (e testMTEngine) TranslateBatch(ctx context.Context, req BatchRequest) (BatchResult, error) {
	return e.run(ctx, req)
}

func selectMTProvider(t *testing.T, store *database.Store, id EngineID) {
	t.Helper()
	ctx := context.Background()
	settingsService := articleai.New(store, nil, nil)
	settings, err := settingsService.Settings(ctx)
	if err != nil {
		t.Fatal(err)
	}
	settings.TranslationEngine = string(id)
	if _, err := settingsService.Save(ctx, settings); err != nil {
		t.Fatal(err)
	}
}

func testMTService(store *database.Store, engine Engine, emit func(ProgressEvent)) *Service {
	s := New(store, nil, reader.NewService(store, nil, nil, nil), emit, nil)
	s.engineFactory = func(context.Context, EngineID) (Engine, error) { return engine, nil }
	return s
}

func TestIncompleteMTSummaryRemainsRetryable(t *testing.T) {
	ctx := context.Background()
	_, store, _ := phase1Article(t, "<p>Filler.</p>")
	selectMTProvider(t, store, EngineBaidu)
	now := time.Now().UnixMilli()
	_, err := store.AddSubscription(ctx, database.SubscriptionInput{
		URL: "https://example.test/review", Title: "Review", AutoTranslateMode: "on",
	}, []database.ArticleInput{{
		GUID: "summary", Title: "An article with a summary", Summary: "This is the summary with the details.",
		HTML: "<p>This is the article body.</p>", FetchedAt: now,
	}}, database.FeedCheck{At: now, Next: now + 60000})
	if err != nil {
		t.Fatal(err)
	}
	id, _, _, err := store.NextArticleForTranslation(ctx, time.Now().Add(-time.Hour))
	if err != nil || id == "" {
		t.Fatalf("candidate %q: %v", id, err)
	}
	article, err := store.GetArticleForTranslation(ctx, id)
	if err != nil {
		t.Fatal(err)
	}
	bodySvc := testMTService(store, testMTEngine{run: func(context.Context, BatchRequest) (BatchResult, error) {
		return BatchResult{Translations: []string{"译文"}}, nil
	}}, nil)
	if _, err := bodySvc.Translate(ctx, TranslateRequest{ArticleID: id, TargetLang: "zh-CN", SourceMode: "feed"}); err != nil {
		t.Fatal(err)
	}
	if cached, err := bodySvc.Get(ctx, id, "zh-CN", "summary"); err != nil || cached.Status != "pending" || cached.TranslatedTitle != "译文" {
		t.Fatalf("title-only cache must remain pending: %+v, %v", cached, err)
	}
	if listed, err := store.ArticleTranslationSummaries(ctx, []string{id}); err != nil || listed[id].Title != "译文" {
		t.Fatalf("pending summary hid the available title: %+v, %v", listed, err)
	}
	svc := New(store, nil, nil, nil, nil)
	rec := Record{ArticleID: id, SourceMode: "summary", TargetLang: "zh-CN", ContentHash: article.ContentHash,
		TranslatedTitle: "标题", Status: "completed", ModelID: "mt:baidu", Blocks: []BlockTranslation{}, UpdatedAt: now}
	if err := svc.saveRecord(ctx, rec, sql.NullInt64{}, sql.NullInt64{}); err != nil {
		t.Fatal(err)
	}
	if got, err := svc.Get(ctx, id, rec.TargetLang, rec.SourceMode); err != nil || got.Status != "partial" {
		t.Fatalf("legacy incomplete summary should be retryable: %+v, %v", got, err)
	}
	if candidate, _, _, err := store.NextArticleForTranslation(ctx, time.Now().Add(-time.Hour)); err != nil || candidate != id {
		t.Fatalf("legacy incomplete summary missing from queue: %q, %v", candidate, err)
	}

	tests := []struct {
		name  string
		reply BatchResult
		want  string
	}{
		{"provider failure", BatchResult{Translations: []string{"标题", ""}, FailedIndices: map[int]error{1: &ai.ModelError{Code: "RateLimitError"}}}, "RateLimitError"},
		{"blank output", BatchResult{Translations: []string{"标题", " "}}, "InvalidModelOutput"},
		{"missing output", BatchResult{Translations: []string{"标题"}}, "InvalidModelOutput"},
		{"complete output", BatchResult{Translations: []string{"标题", "摘要"}}, ""},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			svc := testMTService(store, testMTEngine{run: func(context.Context, BatchRequest) (BatchResult, error) {
				return tc.reply, nil
			}}, nil)
			got, err := svc.Translate(ctx, TranslateRequest{ArticleID: id, TargetLang: rec.TargetLang, SourceMode: "summary"})
			if tc.want != "" {
				if err == nil || modelErrorCode(err) != tc.want {
					t.Fatalf("wanted %s, got %+v, %v", tc.want, got, err)
				}
				if cached, err := svc.Get(ctx, id, rec.TargetLang, rec.SourceMode); err != nil || cached.Status != "partial" {
					t.Fatalf("failure should leave cached title retryable: %+v, %v", cached, err)
				}
			} else if err != nil || got.Status != "completed" || got.TranslatedSummary != "摘要" {
				t.Fatalf("wanted completed summary, got %+v, %v", got, err)
			}
		})
	}
}

func TestInvalidAISummaryTranslationDoesNotCompleteOrPoisonCache(t *testing.T) {
	ctx := t.Context()
	_, store, _ := phase1Article(t, "<p>Fixture.</p>")
	now := time.Now()
	_, err := store.AddSubscription(ctx, database.SubscriptionInput{
		URL: "https://example.test/ai-summary", Title: "Review", AutoTranslateMode: "on",
	}, []database.ArticleInput{{
		GUID: "ai-summary", Title: "An English title", Summary: "An English summary with enough text to be detected as English.",
		FetchedAt: now.UnixMilli(),
	}}, database.FeedCheck{At: now.UnixMilli()})
	if err != nil {
		t.Fatal(err)
	}
	id, _, _, err := store.NextArticleForTranslation(ctx, now.Add(-time.Hour))
	if err != nil || id == "" {
		t.Fatalf("candidate %q: %v", id, err)
	}
	article, err := store.GetArticleForTranslation(ctx, id)
	if err != nil {
		t.Fatal(err)
	}
	const full = `{"detected_lang":"en","already_target":false,"title":"标题","summary":"摘要"}`
	responses := []struct{ finish, text string }{
		{"stop", `{}`},
		{"stop", `{"title":"标题"}`},
		{"length", full},
		{"stop", `{"already_target":true,"detected_lang":"en"}`},
		{"stop", full},
	}
	model := &fakeModel{fn: func(_ context.Context, _ *ai.ModelRequest, call int32) (*ai.ModelResponse, error) {
		reply := responses[call-1]
		return &ai.ModelResponse{FinishReason: reply.finish,
			Message: ai.Message{Content: []ai.ContentBlock{{Type: "text", Text: reply.text}}}}, nil
	}}
	svc := New(store, fakeResolver{model: model}, nil, nil, nil)
	req := TranslateRequest{ArticleID: id, SourceMode: "summary", TargetLang: "zh-CN"}
	if err := svc.saveRecord(ctx, Record{ArticleID: id, SourceMode: "summary", TargetLang: "zh-CN",
		ContentHash: article.ContentHash, TranslatedTitle: "旧译", Status: "completed", ModelID: "tr-model",
		Blocks: []BlockTranslation{}, UpdatedAt: now.UnixMilli()}, sql.NullInt64{}, sql.NullInt64{}); err != nil {
		t.Fatal(err)
	}
	if pendingID, scope, _, err := store.NextArticleForTranslation(ctx, now.Add(-time.Hour)); err != nil || pendingID != id || scope != "summary" {
		t.Fatalf("legacy cache not selected for retry: %q %q %v", pendingID, scope, err)
	}
	for range len(responses) - 1 {
		if _, err := svc.Translate(ctx, req); modelErrorCode(err) != "InvalidModelOutput" {
			t.Fatalf("incomplete translation was accepted: %v", err)
		}
		cached, err := svc.Get(ctx, id, req.TargetLang, req.SourceMode)
		if err != nil || cached.Status != "partial" || cached.TranslatedTitle != "旧译" {
			t.Fatalf("invalid result replaced legacy cache: %+v, %v", cached, err)
		}
	}
	for range 2 {
		got, err := svc.Translate(ctx, req)
		if err != nil || got.Status != "completed" || got.TranslatedTitle != "标题" || got.TranslatedSummary != "摘要" {
			t.Fatalf("wanted completed translation: %+v, %v", got, err)
		}
	}
	if got := model.calls.Load(); got != int32(len(responses)) {
		t.Fatalf("unexpected model call count: %d", got)
	}
}

func TestMTBodyRestartsAtMissingFragmentWithMarkup(t *testing.T) {
	ctx := context.Background()
	original := `<a href="https://example.test/manual"><strong>` +
		strings.Repeat("Read the documentation to configure the application. ", 10) +
		`</strong></a> Run <code>go test ./...</code> before you finish. Tail sentence should initially fail.`
	path, store, id := phase1Article(t, "<p>"+original+"</p>")
	selectMTProvider(t, store, EngineBaidu)
	firstRun := true
	sent := []string{}
	engine := testMTEngine{
		caps: EngineCapabilities{MaxBatchItems: 1, MaxBatchChars: 115, MaxSingleItemChars: 115},
		run: func(_ context.Context, req BatchRequest) (BatchResult, error) {
			text := req.Texts[0]
			sent = append(sent, text)
			if strings.Contains(text, "go test") || strings.Contains(text, "example.test") {
				t.Fatalf("protected inline content sent upstream: %q", text)
			}
			if firstRun && strings.Contains(text, "Tail sentence") {
				return BatchResult{}, &ai.ModelError{Code: "ProviderConnectionError"}
			}
			return BatchResult{Translations: []string{strings.ReplaceAll(text, "documentation", "文档")}}, nil
		},
	}
	req := TranslateRequest{ArticleID: id, TargetLang: "zh-CN", SourceMode: "feed"}
	svc := testMTService(store, engine, nil)
	partial, err := svc.Translate(ctx, req)
	if modelErrorCode(err) != "ProviderConnectionError" || partial.Status != "partial" || partial.TranslatedBlocks != 0 {
		t.Fatalf("expected checkpoint-only partial translation, got %+v, %v (%v)", partial, err, sent)
	}
	firstCalls := slices.Clone(sent)
	if len(firstCalls) < 3 {
		t.Fatalf("long block did not split: %v", firstCalls)
	}
	if err := store.Close(); err != nil {
		t.Fatal(err)
	}
	reopened, err := database.Open(ctx, path)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = reopened.Close() })
	firstRun, sent = false, nil
	svc = testMTService(reopened, engine, nil)
	complete, err := svc.Translate(ctx, req)
	if err != nil || complete.Status != "completed" || len(complete.Blocks) != 1 {
		t.Fatalf("resume failed: %+v, %v (%v)", complete, err, sent)
	}
	if !slices.Equal(sent, firstCalls[len(firstCalls)-1:]) {
		t.Fatalf("resume should send only the unsuccessful fragment, was %v", sent)
	}
	got := complete.Blocks[0].TranslatedHTML
	if strings.Count(got, "<a ") != 1 || !strings.Contains(got, "data-reader-link=") ||
		!strings.Contains(got, "<code>go test ./...</code>") || strings.Count(got, "文档") != 10 {
		t.Fatalf("merged output did not preserve all content and markup: %s", got)
	}
	cached, err := svc.Get(ctx, id, req.TargetLang, req.SourceMode)
	if err != nil || cached.Status != "completed" || len(cached.Blocks) != 1 || cached.Blocks[0].TranslatedHTML != got {
		t.Fatalf("completed cache did not survive validation: %+v, %v", cached, err)
	}
}

func TestMTBodyRejectsDroppedMarkersAndRepairsLegacyCache(t *testing.T) {
	ctx := context.Background()
	_, store, id := phase1Article(t, "<p>Use <code>npm run build</code> to build.</p><p>Another paragraph.</p>")
	selectMTProvider(t, store, EngineBaidu)
	invalid := true
	sent := []string{}
	engine := testMTEngine{run: func(_ context.Context, req BatchRequest) (BatchResult, error) {
		sent = append(sent, req.Texts...)
		result := BatchResult{Translations: make([]string, len(req.Texts))}
		for i, input := range req.Texts {
			if invalid && strings.Contains(input, "to build") {
				// 连无标记补译也缺少有效文字，整段仍应待译。
				if mtPlaceholderPattern.MatchString(input) {
					result.Translations[i] = "译文缺少代码"
				} else {
					result.Translations[i] = ""
				}
			} else {
				result.Translations[i] = "译文 " + input
			}
		}
		return result, nil
	}}
	svc := testMTService(store, engine, nil)
	req := TranslateRequest{ArticleID: id, TargetLang: "zh-CN", SourceMode: "feed"}
	partial, err := svc.Translate(ctx, req)
	if modelErrorCode(err) != "InvalidModelOutput" || partial.Status != "partial" || len(partial.Blocks) != 1 {
		t.Fatalf("unverified code markers should not complete: %+v, %v", partial, err)
	}
	detail := svc.reader.Get(ctx, reader.Request{ArticleID: id, Mode: req.SourceMode})
	sources, err := ExtractBlocks(detail.Data.HTML)
	if err != nil || len(sources) != 2 {
		t.Fatalf("extract: %v, %v", sources, err)
	}
	legacy := partial
	legacy.Blocks = append(legacy.Blocks, BlockTranslation{ID: sources[0].ID, SourceHash: sources[0].SourceHash, TranslatedHTML: "旧译文缺少代码"})
	legacy.Status, legacy.ErrorCode, legacy.TranslatedBlocks = "completed", "", 2
	if err := svc.saveRecord(ctx, legacy, sql.NullInt64{}, sql.NullInt64{}); err != nil {
		t.Fatal(err)
	}
	if cached, err := svc.Get(ctx, id, req.TargetLang, req.SourceMode); err != nil || cached.Status != "partial" || len(cached.Blocks) != 1 {
		t.Fatalf("legacy cache should expose only verified paragraphs: %+v, %v", cached, err)
	}
	invalid, sent = false, nil
	repaired, err := svc.Translate(ctx, req)
	if err != nil || repaired.Status != "completed" || len(repaired.Blocks) != 2 ||
		!strings.Contains(repaired.Blocks[0].TranslatedHTML, "<code>npm run build</code>") || len(sent) != 1 {
		t.Fatalf("failed to repair exactly the affected block: %+v, %v (%v)", repaired, err, sent)
	}
}

func TestMTBodyDoesNotRestoreTranslationAfterClear(t *testing.T) {
	ctx := context.Background()
	_, store, id := phase1Article(t, "<p>This is a sample article.</p>")
	selectMTProvider(t, store, EngineBaidu)
	req := TranslateRequest{ArticleID: id, TargetLang: "ja", SourceMode: "feed"}
	var svc *Service
	events := []ProgressEvent{}
	engine := testMTEngine{run: func(callCtx context.Context, req BatchRequest) (BatchResult, error) {
		if err := svc.Clear(ctx, id, ""); err != nil {
			t.Fatal(err)
		}
		if !errors.Is(callCtx.Err(), context.Canceled) {
			t.Fatal("clearing all languages did not cancel the active Japanese translation")
		}
		return BatchResult{Translations: []string{"遅い応答"}}, nil
	}}
	svc = testMTService(store, engine, func(event ProgressEvent) { events = append(events, event) })
	if _, err := svc.Translate(ctx, req); modelErrorCode(err) != "Cancelled" {
		t.Fatalf("expected cancelled call, got %v", err)
	}
	if _, err := store.GetArticleTranslation(ctx, id, req.TargetLang, req.SourceMode); !errors.Is(err, database.ErrNotFound) {
		t.Fatalf("cleared row was restored: %v", err)
	}
	if len(events) != 1 || events[0].Record.Status != "translating" {
		t.Fatalf("cleared task emitted stale progress: %+v", events)
	}
}

func TestBaiduSingleRetriesShareTheServiceRateLimit(t *testing.T) {
	for _, cancelBeforeRetry := range []bool{false, true} {
		name := "throttles retries"
		if cancelBeforeRetry {
			name = "does not send after cancellation"
		}
		t.Run(name, func(t *testing.T) {
			ctx, cancel := context.WithCancel(context.Background())
			defer cancel()
			var calls []time.Time
			client := mockHTTPClient(func(req *http.Request) (*http.Response, error) {
				calls = append(calls, time.Now())
				if err := req.ParseForm(); err != nil {
					t.Fatal(err)
				}
				src := req.Form.Get("q")
				if len(calls) == 1 {
					src = "only an unmatched source"
					if cancelBeforeRetry {
						cancel()
					}
				}
				return jsonResponse(http.StatusOK, map[string]any{
					"trans_result": []map[string]string{{"src": src, "dst": "译文"}},
				}), nil
			})
			engine, err := newBaiduEngine(resolvedProviderConfig{AppID: "dummy", Secret: "dummy", Edition: "standard"}, client)
			if err != nil {
				t.Fatal(err)
			}
			svc := New(nil, nil, nil, nil, nil)
			res, err := svc.callEngineWithLimit(ctx, engine, BatchRequest{Texts: []string{"First paragraph.", "Second paragraph."}, TargetLang: "zh-CN"}, false)
			if cancelBeforeRetry {
				if modelErrorCode(err) != "Cancelled" || len(calls) != 1 {
					t.Fatalf("cancel sent an additional request: %d calls, %v", len(calls), err)
				}
				return
			}
			if err != nil || len(calls) != 3 || !slices.Equal(res.Translations, []string{"译文", "译文"}) {
				t.Fatalf("unexpected retries: %d calls, %+v, %v", len(calls), res, err)
			}
			for i := 1; i < len(calls); i++ {
				if elapsed := calls[i].Sub(calls[i-1]); elapsed < time.Second {
					t.Fatalf("retry bypassed standard rate limit, gap %v", elapsed)
				}
			}
		})
	}
}

func TestWorkerContinuesAfterUnsupportedArticle(t *testing.T) {
	ctx := context.Background()
	_, store, _ := phase1Article(t, "<p>Filler.</p>")
	selectMTProvider(t, store, EngineBaidu)
	now := time.Now().UTC().UnixMilli()
	older := now - 60_000
	_, err := store.AddSubscription(ctx, database.SubscriptionInput{
		URL: "https://example.test/worker", Title: "Worker", AutoTranslateMode: "on",
	}, []database.ArticleInput{
		{GUID: "older", Title: "Supported article", PublishedAt: &older, FetchedAt: now},
		{GUID: "newer", Title: "Unsupported article", PublishedAt: &now, FetchedAt: now},
	}, database.FeedCheck{At: now, Next: now + 60000})
	if err != nil {
		t.Fatal(err)
	}
	var translated []string
	svc := testMTService(store, testMTEngine{run: func(_ context.Context, req BatchRequest) (BatchResult, error) {
		translated = append(translated, req.Texts...)
		if req.Texts[0] == "Unsupported article" {
			return BatchResult{}, &ai.ModelError{Code: "UnsupportedLanguage"}
		}
		return BatchResult{Translations: []string{"标题"}}, nil
	}}, nil)
	if backoff := svc.translateNext(ctx); backoff != 0 {
		t.Fatalf("unsupported article backed off the whole worker for %v", backoff)
	}
	if backoff := svc.translateNext(ctx); backoff != 0 {
		t.Fatalf("unexpected second backoff %v", backoff)
	}
	if !slices.Equal(translated, []string{"Unsupported article", "Supported article"}) {
		t.Fatalf("worker did not advance to the older article: %v", translated)
	}
}

type cancellingCredentials struct {
	*memoryCreds
	cancel context.CancelFunc
}

func (c cancellingCredentials) Set(ref, value string) error {
	err := c.memoryCreds.Set(ref, value)
	c.cancel()
	return err
}

func TestProviderCredentialsFollowHTTPSOriginAndCommit(t *testing.T) {
	ctx := context.Background()
	_, store, _ := phase1Article(t, "<p>Example.</p>")
	svc := New(store, nil, nil, nil, nil)
	creds := newMemoryCreds()
	svc.credentials = creds
	id := string(EngineGoogleBYOK)
	var requests []string
	svc.httpClient = mockHTTPClient(func(req *http.Request) (*http.Response, error) {
		requests = append(requests, req.URL.Host+"/"+req.Header.Get("X-Goog-Api-Key"))
		return jsonResponse(http.StatusOK, map[string]any{"data": map[string]any{
			"translations": []map[string]string{{"translatedText": "译文"}},
		}}), nil
	})

	if _, err := svc.SaveProviderConfig(ctx, SaveProviderInput{ID: id, Secret: "old-dummy-key"}); err != nil {
		t.Fatal(err)
	}
	old, err := store.GetTranslationProvider(ctx, id)
	if err != nil {
		t.Fatal(err)
	}
	for _, tc := range []struct{ endpoint, code string }{
		{"http://translation.googleapis.com", "InvalidEndpoint"},
		{"https://new.example.test/v2", "CredentialRequired"},
		{"https://translation.googleapis.com:8443/v2", "CredentialRequired"},
	} {
		draft := SaveProviderInput{ID: id, Endpoint: tc.endpoint}
		if _, err := svc.SaveProviderConfig(ctx, draft); modelErrorCode(err) != tc.code {
			t.Fatalf("save %q: got %v, want %s", tc.endpoint, err, tc.code)
		}
		if result := svc.TestProvider(ctx, id, &draft); result.OK || result.ErrorCode != tc.code {
			t.Fatalf("test %q: got %+v, want %s", tc.endpoint, result, tc.code)
		}
	}
	if len(requests) != 0 {
		t.Fatalf("unapproved origin received a request: %v", requests)
	}
	equivalent := SaveProviderInput{ID: id, Endpoint: "https://translation.googleapis.com:443/v2"}
	if result := svc.TestProvider(ctx, id, &equivalent); !result.OK {
		t.Fatalf("equivalent HTTPS origin should reuse credential: %+v", result)
	}
	saveCtx, cancel := context.WithCancel(ctx)
	defer cancel()
	svc.credentials = cancellingCredentials{memoryCreds: creds, cancel: cancel}
	draft := SaveProviderInput{ID: id, Endpoint: "https://new.example.test/v2", Secret: "new-dummy-key"}
	if _, err := svc.SaveProviderConfig(saveCtx, draft); modelErrorCode(err) != "StorageError" {
		t.Fatalf("cancelled save should report storage failure: %v", err)
	}
	svc.credentials = creds
	restored, err := store.GetTranslationProvider(ctx, id)
	if err != nil || restored.CredentialRef != old.CredentialRef || restored.Endpoint != old.Endpoint ||
		creds.data[old.CredentialRef] != "old-dummy-key" || len(creds.data) != 1 {
		t.Fatalf("save failure damaged the old configuration: %+v, %v", restored, err)
	}
	if _, err := svc.SaveProviderConfig(ctx, draft); err != nil {
		t.Fatal(err)
	}
	if result := svc.TestProvider(ctx, id, nil); !result.OK {
		t.Fatalf("new origin with a fresh key should work: %+v", result)
	}
	want := []string{"translation.googleapis.com:443/old-dummy-key", "new.example.test/new-dummy-key"}
	if !slices.Equal(requests, want) || len(creds.data) != 1 || creds.data[old.CredentialRef] != "" {
		t.Fatalf("unexpected credential routing or key rotation: %v", requests)
	}
	// A previous release could persist HTTP. Keep displaying it for repair, but do not send it.
	latest, err := store.GetTranslationProvider(ctx, id)
	if err != nil {
		t.Fatal(err)
	}
	if err := store.SaveTranslationProvider(ctx, sqlc.SaveTranslationProviderParams{
		ID: id, CredentialRef: latest.CredentialRef, Endpoint: "http://new.example.test/v2",
	}); err != nil {
		t.Fatal(err)
	}
	if result := svc.TestProvider(ctx, id, nil); result.OK || result.ErrorCode != "InvalidEndpoint" || len(requests) != 2 {
		t.Fatalf("saved HTTP endpoint should fail without calling the transport: %+v", result)
	}
}

func TestTranslationClientRejectsCredentialRedirects(t *testing.T) {
	for _, location := range []string{"https://other.example.test/translate", "http://translation.googleapis.com/translate"} {
		client := defaultHTTPClient()
		calls := 0
		client.Transport = roundTripFunc(func(req *http.Request) (*http.Response, error) {
			calls++
			resp := jsonResponse(http.StatusTemporaryRedirect, nil)
			resp.Header.Set("Location", location)
			return resp, nil
		})
		engine, err := newGoogleBYOKEngine(resolvedProviderConfig{Secret: "dummy"}, client)
		if err != nil {
			t.Fatal(err)
		}
		_, err = engine.TranslateBatch(context.Background(), BatchRequest{Texts: []string{"Article."}, TargetLang: "zh-CN"})
		if modelErrorCode(err) != "ProviderHTTPError" || calls != 1 {
			t.Fatalf("redirect %q received a follow-up request: %d requests, err=%v", location, calls, err)
		}
	}
}

func TestRemovedSelectedProviderDoesNotSendArticleToDifferentService(t *testing.T) {
	ctx := context.Background()
	_, store, articleID := phase1Article(t, "<p>This is an English article about reliable translation.</p>")
	svc := New(store, nil, reader.NewService(store, nil, nil, nil), nil, nil)
	svc.credentials = newMemoryCreds()
	sends := 0
	svc.httpClient = mockHTTPClient(func(*http.Request) (*http.Response, error) {
		sends++
		return nil, errors.New("unexpected network request")
	})
	if _, err := svc.SaveProviderConfig(ctx, SaveProviderInput{
		ID: string(EngineBaidu), AppID: "20240001", Secret: "fixture-secret",
	}); err != nil {
		t.Fatal(err)
	}
	settingsService := articleai.New(store, nil, nil)
	settings, err := settingsService.Settings(ctx)
	if err != nil {
		t.Fatal(err)
	}
	settings.AutoTranslate = true
	settings.TranslateOnOpen = true
	settings, err = settingsService.Save(ctx, settings)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := settingsService.SetTranslationMethod(ctx, string(EngineBaidu), "", settings.Revision); err != nil {
		t.Fatal(err)
	}
	if err := svc.DeleteProviderConfig(ctx, string(EngineBaidu)); err != nil {
		t.Fatal(err)
	}
	for _, request := range []TranslateRequest{
		{ArticleID: articleID, SourceMode: "summary", TargetLang: "zh-CN", Force: true},
		{ArticleID: articleID, SourceMode: "feed", TargetLang: "zh-CN", Force: true},
		{ArticleID: articleID, SourceMode: "summary", TargetLang: "zh-CN", Background: true},
	} {
		if _, err := svc.Translate(ctx, request); modelErrorCode(err) != "ConfigurationError" {
			t.Fatalf("供应商移除后应在发送前报配置错误: %v", err)
		}
	}
	if sends != 0 {
		t.Fatalf("不可用的翻译方式发送了 %d 次请求", sends)
	}
	current, err := settingsService.Settings(ctx)
	if err != nil || current.TranslationEngine != string(EngineBaidu) || !current.AutoTranslate || !current.TranslateOnOpen {
		t.Fatalf("删除供应商改变了翻译偏好: %+v %v", current, err)
	}
}

func articleForTranslationRegression(t *testing.T, title, summary, html string) (*database.Store, string) {
	t.Helper()
	_, store, _ := phase1Article(t, "<p>other</p>")
	ctx := t.Context()
	input := database.ArticleInput{GUID: "review", Title: title, Summary: summary, HTML: html, Text: "The article body includes multiple languages.", FetchedAt: time.Now().UnixMilli()}
	feedID, err := store.AddSubscription(ctx, database.SubscriptionInput{URL: "https://example.test/review", Title: "review", AutoTranslateMode: "on"}, []database.ArticleInput{input}, database.FeedCheck{At: input.FetchedAt})
	if err != nil {
		t.Fatal(err)
	}
	ids, err := store.ArticleIDsForInputs(ctx, feedID, []database.ArticleInput{input})
	if err != nil || len(ids) != 1 || ids[0] == "" {
		t.Fatalf("article ids=%v err=%v", ids, err)
	}
	return store, ids[0]
}

func TestForceTranslatedBodyResumesWithoutForcingAgain(t *testing.T) {
	store, id := articleForTranslationRegression(t, "Example article", "这是一段中文摘要，正文仍有两段外语。", "<p>The first full paragraph uses English.</p><p>The rest of the article is also in English.</p>")
	letSecondBlockFinish := false
	model := &fakeModel{fn: func(_ context.Context, req *ai.ModelRequest, _ int32) (*ai.ModelResponse, error) {
		payload := readPhase1Payload(t, req)
		ok := payload.Items[:0]
		for _, item := range payload.Items {
			if item.ID == "b0" || letSecondBlockFinish {
				if letSecondBlockFinish && item.ID != "b1" {
					t.Fatalf("resume resubmitted %s", item.ID)
				}
				item.Text = "这是正文的一段译文。"
				ok = append(ok, item)
			}
		}
		payload.Items = ok
		return phase1ModelReply(t, payload, "stop"), nil
	}}
	ctx := t.Context()
	svc := New(store, fakeResolver{model: model}, reader.NewService(store, nil, nil, nil), nil, nil)
	req := TranslateRequest{ArticleID: id, TargetLang: "zh-CN", SourceMode: "feed"}
	before, err := svc.Get(ctx, id, req.TargetLang, req.SourceMode)
	if err != nil || before.Status != "skipped_same_lang" {
		t.Fatalf("before=%+v %v", before, err)
	}
	req.Force = true
	first, err := svc.Translate(ctx, req)
	if modelErrorCode(err) != "InvalidModelOutput" || first.Status != "partial" || first.TranslatedBlocks != 1 {
		t.Fatalf("first=%+v %v", first, err)
	}

	letSecondBlockFinish = true
	req.Force = false
	record, err := svc.Translate(ctx, req)
	if err != nil || record.Status != "completed" || record.TranslatedBlocks != 2 {
		t.Fatalf("resume=%+v err=%v", record, err)
	}
	if record.Blocks[0] != first.Blocks[0] {
		t.Fatal("resume changed the committed block")
	}
}

func TestCaiyunSummarySplitsAndPreservesAllSourceText(t *testing.T) {
	store, id := articleForTranslationRegression(t, "中文文章", strings.Repeat("中文内容", 300), "<p>内容。</p>")
	selectMTProvider(t, store, EngineCaiyun)

	longest, total := 0, 0
	e := &caiyunEngine{endpoint: "https://example.test/translate", token: "fixture"}
	e.client = &http.Client{Transport: roundTripFunc(func(req *http.Request) (*http.Response, error) {
		var payload struct{ Source []string }
		if err := json.NewDecoder(req.Body).Decode(&payload); err != nil {
			t.Fatal(err)
		}
		var results []string
		for _, item := range payload.Source {
			count := utf8.RuneCountInString(item)
			longest = max(longest, count)
			total += count
			results = append(results, "translation")
		}
		data, _ := json.Marshal(map[string]any{"target": results})
		return &http.Response{StatusCode: 200, Header: make(http.Header), Body: io.NopCloser(strings.NewReader(string(data)))}, nil
	})}
	record, err := testMTService(store, e, nil).Translate(t.Context(), TranslateRequest{ArticleID: id, TargetLang: "en", SourceMode: "summary"})
	if err != nil || longest > 1000 || total != 1204 || record.Status != "completed" ||
		record.TranslatedTitle != "translation" || record.TranslatedSummary != "translationtranslation" {
		t.Fatalf("longest=%d total=%d status=%s title=%q summary=%q err=%v", longest, total, record.Status, record.TranslatedTitle, record.TranslatedSummary, err)
	}
}

func TestAISummaryRespectsConfiguredInputAndOutputBudget(t *testing.T) {
	source := strings.TrimSpace(strings.Repeat("A long article summary with enough words to split. ", 25))
	store, id := articleForTranslationRegression(t, "Article title", source, "<p>Body.</p>")
	metadata := ai.Metadata{Context: 1024, InputLimit: 512, OutputLimit: 128}
	budget := ai.ContextBudget(metadata)
	adapter := &fakeModel{fn: func(_ context.Context, req *ai.ModelRequest, _ int32) (*ai.ModelResponse, error) {
		if req.Budget != budget || ai.EstimateRequest(*req) > budget.InputLimit || *req.MaxOutputTokens > budget.OutputReserve {
			t.Fatalf("summary exceeded budget: %+v", req)
		}
		var input struct{ Title, Summary string }
		if err := json.Unmarshal([]byte(req.Messages[0].Content[0].Text), &input); err != nil {
			t.Fatal(err)
		}
		output, _ := json.Marshal(map[string]string{"detected_lang": "en", "title": strings.ToUpper(input.Title), "summary": strings.ToUpper(input.Summary)})
		return &ai.ModelResponse{FinishReason: "stop", Message: ai.Message{Content: []ai.ContentBlock{{Type: "text", Text: string(output)}}}}, nil
	}}
	rec, err := New(store, fakeResolver{model: adapter, metadata: metadata}, nil, nil, nil).Translate(t.Context(), TranslateRequest{ArticleID: id, TargetLang: "zh-CN", SourceMode: "summary"})
	if err != nil || adapter.calls.Load() < 2 || rec.TranslatedSummary != strings.ToUpper(source) || rec.TranslatedTitle != "ARTICLE TITLE" {
		t.Fatalf("summary length=%d calls=%d error=%v", len(rec.TranslatedSummary), adapter.calls.Load(), err)
	}
}

func TestMTBodyStopsAtPerItemRateLimit(t *testing.T) {
	store, id := articleForTranslationRegression(t, "An English title", "", "<p>The first block needs translation.</p><p>The second block needs translation.</p><p>The third block needs translation.</p>")
	selectMTProvider(t, store, EngineBaidu)
	calls := 0
	engine := testMTEngine{caps: EngineCapabilities{MaxBatchItems: 1}, run: func(_ context.Context, req BatchRequest) (BatchResult, error) {
		calls++
		if calls == 3 {
			return BatchResult{Translations: []string{""}, FailedIndices: map[int]error{0: &ai.ModelError{Code: "RateLimitError", RetryAfter: 60 * time.Second}}}, nil
		}
		return BatchResult{Translations: []string{"测试译文。"}}, nil
	}}
	rec, err := testMTService(store, engine, nil).Translate(t.Context(), TranslateRequest{ArticleID: id, TargetLang: "zh-CN", SourceMode: "feed"})

	var limit *ai.ModelError
	if calls != 3 || rec.Status != "partial" || rec.TranslatedBlocks != 1 || !errors.As(err, &limit) ||
		limit.Code != "RateLimitError" || limit.RetryAfter != time.Minute {
		t.Fatalf("requests=%d status=%s blocks=%d error=%v", calls, rec.Status, rec.TranslatedBlocks, err)
	}
}

func TestNonRussianCyrillicRemainsEligibleForRussianTranslation(t *testing.T) {
	const uk = "Це українська стаття, її матеріали розповідають про Київ і життєві події."
	const ru = "Это статья, которая объясняет, что можно сделать для поиска технической документации."
	if language, certain := DetectLocal(uk); MatchesTarget(language, certain, "ru") || bodyMatchesTarget(uk, "ru") {
		t.Fatal("Ukrainian skipped as Russian")
	}
	if language, certain := DetectLocal(ru); !MatchesTarget(language, certain, "ru") {
		t.Fatal("confident Russian no longer detected")
	}
	store, id := articleForTranslationRegression(t, "Новини України", uk, "<p>"+uk+"</p>")
	adapter := &fakeModel{fn: func(_ context.Context, _ *ai.ModelRequest, _ int32) (*ai.ModelResponse, error) {
		const output = `{"detected_lang":"uk","title":"Новости Украины","summary":"Статья рассказывает о Киеве."}`
		return &ai.ModelResponse{FinishReason: "stop", Message: ai.Message{Content: []ai.ContentBlock{{Type: "text", Text: output}}}}, nil
	}}
	rec, err := New(store, fakeResolver{model: adapter}, nil, nil, nil).Translate(t.Context(), TranslateRequest{ArticleID: id, TargetLang: "ru", SourceMode: "summary"})
	if err != nil || rec.Status != "completed" || rec.TranslatedSummary == "" || adapter.calls.Load() != 1 {
		t.Fatalf("result=%+v err=%v", rec, err)
	}
}

func TestMTBodyRetriesOnlyMissingBatchItem(t *testing.T) {
	_, store, id := phase1Article(t, "<p>The first paragraph is complete.</p><p>The second paragraph needs a retry.</p>")
	selectMTProvider(t, store, EngineBaidu)
	var singles []string
	engine := testMTEngine{
		caps: EngineCapabilities{MaxBatchItems: 8},
		run: func(_ context.Context, req BatchRequest) (BatchResult, error) {
			if len(req.Texts) == 2 {
				return BatchResult{Translations: []string{"第一段译文"}}, nil
			}
			text := req.Texts[0]
			singles = append(singles, text)
			if strings.Contains(text, "first paragraph") {
				t.Fatal("已保存的第一段被重复提交")
			}
			return BatchResult{Translations: []string{"单独补齐的译文"}}, nil
		},
	}
	svc := testMTService(store, engine, nil)
	result, err := svc.Translate(t.Context(), TranslateRequest{ArticleID: id, TargetLang: "zh-CN", SourceMode: "feed"})
	if err != nil || result.Status != "completed" || result.TranslatedBlocks != 2 ||
		len(singles) != 2 || !strings.Contains(singles[1], "second paragraph") {
		t.Fatalf("机器翻译漏段未单独补齐：%+v，%v，单段请求 %v", result, err, singles)
	}
	if result.Blocks[0].TranslatedHTML != "第一段译文" || result.Blocks[1].TranslatedHTML != "单独补齐的译文" {
		t.Fatalf("补译覆盖了已有结果：%+v", result.Blocks)
	}
}
