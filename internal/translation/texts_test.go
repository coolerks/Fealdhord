package translation

import (
	"context"
	"encoding/json"
	"sync/atomic"
	"testing"

	"github.com/coolerks/Fealdhord/internal/ai"
	"github.com/coolerks/Fealdhord/internal/aiconfig"
)

type stubTextsModel struct {
	calls atomic.Int32
}

func (m *stubTextsModel) Generate(_ context.Context, req *ai.ModelRequest) (*ai.ModelResponse, error) {
	m.calls.Add(1)
	var inputs []string
	_ = json.Unmarshal([]byte(req.Messages[0].Content[0].Text), &inputs)
	out := make([]string, len(inputs))
	for i, s := range inputs {
		out[i] = "译文:" + s
	}
	encoded, _ := json.Marshal(out)
	return &ai.ModelResponse{
		FinishReason: "stop",
		Message:      ai.Message{Role: "assistant", Content: []ai.ContentBlock{{Type: "text", Text: string(encoded)}}},
	}, nil
}

func (m *stubTextsModel) Stream(_ context.Context, _ *ai.ModelRequest) (<-chan ai.ModelEvent, error) {
	return nil, nil
}

type stubTextsResolver struct {
	model ai.Model
}

func (r stubTextsResolver) Resolve(_ context.Context, _ string) (aiconfig.Model, ai.Model, error) {
	return aiconfig.Model{Name: "test-model"}, r.model, nil
}

func TestTranslateTextsBatchSkipSameLangAndCache(t *testing.T) {
	model := &stubTextsModel{}
	svc := &Service{resolver: stubTextsResolver{model: model}}

	res, err := svc.TranslateTexts(t.Context(), TextsRequest{
		Texts: []string{
			"Up-to-date code documentation for LLMs",
			"这是一段已经是中文的描述文本，不需要翻译",
			"",
		},
		TargetLang: "zh-CN",
	})
	if err != nil {
		t.Fatalf("TranslateTexts failed: %v", err)
	}
	if len(res.Translations) != 3 {
		t.Fatalf("expected 3 translations, got %d", len(res.Translations))
	}
	if res.Translations[0] != "译文:Up-to-date code documentation for LLMs" {
		t.Fatalf("unexpected translation 0: %q", res.Translations[0])
	}
	if res.Translations[1] != "这是一段已经是中文的描述文本，不需要翻译" {
		t.Fatalf("expected same-lang text skipped, got %q", res.Translations[1])
	}
	if res.Translations[2] != "" {
		t.Fatalf("expected empty string preserved, got %q", res.Translations[2])
	}
	if model.calls.Load() != 1 {
		t.Fatalf("expected 1 model call, got %d", model.calls.Load())
	}

	// 二次相同请求应全部命中内存缓存，不再调用模型
	res2, err := svc.TranslateTexts(t.Context(), TextsRequest{
		Texts:      []string{"Up-to-date code documentation for LLMs"},
		TargetLang: "zh-CN",
	})
	if err != nil || len(res2.Translations) != 1 || res2.Translations[0] != res.Translations[0] {
		t.Fatalf("cached translation mismatch: %+v err=%v", res2, err)
	}
	if model.calls.Load() != 1 {
		t.Fatalf("expected cache hit with still 1 model call, got %d", model.calls.Load())
	}
}
