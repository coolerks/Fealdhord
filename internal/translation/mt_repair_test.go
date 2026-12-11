package translation

import (
	"encoding/json"
	"io"
	"net/http"
	"slices"
	"strings"
	"testing"
)

func TestMachineTranslationResumesWhenProviderDropsInlineMarkers(t *testing.T) {
	for _, provider := range []EngineID{EngineMicrosoftEdge, EngineGoogleFree} {
		t.Run(string(provider), func(t *testing.T) {
			const firstText = "Previously translated paragraph."
			const html = `<p>` + firstText + `</p><p>Read <a href="https://example.test/guide">the guide</a>, press <kbd>F5</kbd>, and read <em>the notes</em>. The command is <code>cargo test</code>.</p>`
			_, store, id := phase1Article(t, html)
			selectMTProvider(t, store, provider)
			resuming := false
			wholeRequests, plainRequests := 0, 0
			client := mockHTTPClient(func(req *http.Request) (*http.Response, error) {
				texts, encode := decodeRepairFixtureRequest(t, req)
				results := make([]string, len(texts))
				marked := false
				for i, input := range texts {
					if strings.Contains(input, "example.test") || strings.Contains(input, "cargo test") || strings.Contains(input, "F5") {
						t.Fatalf("翻译请求泄露受保护的链接或代码：%q", input)
					}
					switch {
					case strings.Contains(input, "⟦") || strings.Contains(input, "<"):
						marked = true
						results[i] = "服务返回译文但丢了标记"
					case input == firstText:
						if resuming {
							t.Fatal("续译重新发送了已保存的段落")
						}
						results[i] = "上一轮保存的译文。"
					case !resuming:
						// 首轮的纯文字补译仍未返回有效内容，模拟已有部分缓存的文章。
						if len(texts) == 1 && !strings.Contains(input, "the guide") {
							results[i] = "译文标题"
						}
					default:
						results[i] = "补译内容"
					}
				}
				if resuming {
					if marked {
						wholeRequests++
					} else {
						plainRequests++
					}
				}
				body, err := json.Marshal(encode(results))
				if err != nil {
					t.Fatal(err)
				}
				return &http.Response{StatusCode: http.StatusOK, Body: io.NopCloser(strings.NewReader(string(body)))}, nil
			})

			var engine Engine
			switch provider {
			case EngineMicrosoftEdge:
				engine = newMicrosoftEdgeEngine(client)
			case EngineGoogleFree:
				engine = newGoogleFreeEngine(client)
			}
			svc := testMTService(store, engine, nil)
			req := TranslateRequest{ArticleID: id, SourceMode: "feed", TargetLang: "zh-CN"}
			before, err := svc.Translate(t.Context(), req)
			if modelErrorCode(err) != "InvalidModelOutput" || before.Status != "partial" || len(before.Blocks) != 1 {
				t.Fatalf("未能建立缺段缓存：%+v，%v", before, err)
			}
			resuming = true
			result, err := svc.Translate(t.Context(), req)
			if err != nil || result.Status != "completed" || result.TranslatedBlocks != 2 || plainRequests != 1 {
				t.Fatalf("续译未补齐：%+v，%v，纯文字请求 %d", result, err, plainRequests)
			}
			wantWhole := 1
			if provider == EngineGoogleFree {
				wantWhole = 2 // 原生 HTML 失败后，文字占位符也失败。
			}
			if wholeRequests != wantWhole {
				t.Fatalf("整段重试次数：%d，预期 %d", wholeRequests, wantWhole)
			}
			if result.Blocks[0] != before.Blocks[0] {
				t.Fatal("已保存译文被覆盖")
			}
			translated := result.Blocks[1].TranslatedHTML
			for _, want := range []string{`href="#reader-link"`, `data-reader-link="`, "<kbd>F5</kbd>", "<code>cargo test</code>", "<em>补译内容</em>"} {
				if !strings.Contains(translated, want) {
					t.Fatalf("译文缺少 %q：%s", want, translated)
				}
			}
			cached, err := svc.Get(t.Context(), id, req.TargetLang, req.SourceMode)
			if err != nil || cached.Status != "completed" || !slices.Equal(cached.Blocks, result.Blocks) {
				t.Fatalf("完整译文未持久化：%+v，%v", cached, err)
			}
		})
	}
}

func decodeRepairFixtureRequest(t *testing.T, req *http.Request) ([]string, func([]string) any) {
	t.Helper()
	switch req.URL.Path {
	case "/translate/translatetext":
		var texts []string
		if err := json.NewDecoder(req.Body).Decode(&texts); err != nil {
			t.Fatal(err)
		}
		return texts, func(results []string) any {
			items := make([]map[string]any, 0, len(results))
			for _, result := range results {
				items = append(items, map[string]any{"translations": []map[string]string{{"text": result}}})
			}
			return items
		}
	case "/v1/translateHtml":
		var payload []json.RawMessage
		var args []json.RawMessage
		var texts []string
		if json.NewDecoder(req.Body).Decode(&payload) != nil || len(payload) == 0 ||
			json.Unmarshal(payload[0], &args) != nil || len(args) == 0 || json.Unmarshal(args[0], &texts) != nil {
			t.Fatal("Google HTML 请求格式错误")
		}
		return texts, func(results []string) any { return []any{results, []string{"en"}} }
	case "/translate_a/single":
		return []string{req.URL.Query().Get("q")}, func(results []string) any { return []any{[][]string{{results[0]}}, nil, "en"} }
	default:
		t.Fatalf("未知翻译请求：%s", req.URL.Path)
		return nil, nil
	}
}
