package ai

import (
	"context"
	"encoding/json"
	"io"
	"net/http"
	"reflect"
	"strings"
	"testing"
)

func TestOutputSchemaWire(t *testing.T) {
	for _, protocol := range []string{"chat", "responses", "messages"} {
		t.Run(protocol, func(t *testing.T) {
			var payload map[string]json.RawMessage
			client := &http.Client{Transport: reasoningTransport(func(r *http.Request) (*http.Response, error) {
				if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
					t.Fatal(err)
				}
				return &http.Response{StatusCode: http.StatusOK, Body: io.NopCloser(strings.NewReader("{}"))}, nil
			})}
			const base = "https://example.test/v1"
			var send func(context.Context, *ModelRequest, bool) (*http.Response, error)
			switch protocol {
			case "chat":
				model, err := NewChatCompletions(base, "", client)
				if err != nil {
					t.Fatal(err)
				}
				send = model.request
			case "responses":
				model, err := NewResponses(base, "", client)
				if err != nil {
					t.Fatal(err)
				}
				send = model.request
			case "messages":
				model, err := NewMessages(base, "", client)
				if err != nil {
					t.Fatal(err)
				}
				send = model.request
			}

			key := map[string]string{"chat": "response_format", "responses": "text", "messages": "output_config"}[protocol]
			schema := json.RawMessage(`{"type":"object","properties":{},"additionalProperties":false}`)
			output := map[string]any{"type": "json_schema", "schema": schema}
			var expected any
			switch protocol {
			case "chat":
				expected = map[string]any{"type": "json_schema", "json_schema": map[string]any{"name": "feature", "strict": true, "schema": schema}}
			case "responses":
				output["name"], output["strict"] = "feature", true
				expected = map[string]any{"format": output}
			case "messages":
				expected = map[string]any{"format": output}
			}
			for _, format := range []*OutputSchema{nil, {Name: "feature", Schema: schema}} {
				payload = nil
				response, err := send(t.Context(), &ModelRequest{
					Model: "example", OutputSchema: format,
					Messages: []Message{{Role: "user", Content: []ContentBlock{{Type: "text", Text: "请评估"}}}},
				}, false)
				if err != nil {
					t.Fatal(err)
				}
				_ = response.Body.Close()
				if format == nil {
					if _, exists := payload[key]; exists {
						t.Fatalf("文本模式发送了结构定义：%s", payload[key])
					}
					continue
				}
				expectedJSON, err := json.Marshal(expected)
				if err != nil {
					t.Fatal(err)
				}
				var actualValue, expectedValue any
				if json.Unmarshal(payload[key], &actualValue) != nil || json.Unmarshal(expectedJSON, &expectedValue) != nil ||
					!reflect.DeepEqual(actualValue, expectedValue) {
					t.Fatalf("结构化格式：%s，预期 %s", payload[key], expectedJSON)
				}
			}
		})
	}
}
