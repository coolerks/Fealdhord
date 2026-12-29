package translation

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"log/slog"
	"strings"
	"sync"
	"time"
	"unicode/utf8"

	"github.com/coolerks/Fealdhord/internal/ai"
	"github.com/coolerks/Fealdhord/internal/aiconfig"
)

const (
	maxShortTextsBatch = 40
	maxShortTextRunes  = 2000
	maxShortTextCache  = 1024
)

// TextsRequest 表示批量短文本翻译请求（用于市场描述、审计摘要等非文章场景）。
type TextsRequest struct {
	Texts      []string `json:"texts"`
	TargetLang string   `json:"targetLang,omitempty"`
}

// TextsResult 表示批量短文本翻译结果，Translations 与输入顺序一一对应。
type TextsResult struct {
	Translations []string `json:"translations"`
	TargetLang   string   `json:"targetLang"`
	Engine       string   `json:"engine"`
}

type shortTextCache struct {
	mu    sync.RWMutex
	items map[string]string
	order []string
}

var globalShortTextCache = &shortTextCache{
	items: make(map[string]string),
}

func (c *shortTextCache) get(key string) (string, bool) {
	c.mu.RLock()
	val, ok := c.items[key]
	c.mu.RUnlock()
	return val, ok
}

func (c *shortTextCache) set(key, value string) {
	c.mu.Lock()
	defer c.mu.Unlock()
	if _, exists := c.items[key]; !exists {
		if len(c.order) >= maxShortTextCache {
			evict := c.order[0]
			c.order = c.order[1:]
			delete(c.items, evict)
		}
		c.order = append(c.order, key)
	}
	c.items[key] = value
}

func shortTextCacheKey(engineID EngineID, targetLang, text string) string {
	sum := sha256.Sum256([]byte(text))
	return string(engineID) + "|" + targetLang + "|" + hex.EncodeToString(sum[:12])
}

// TranslateTexts 复用用户配置的翻译引擎批量翻译短文本，带同语种跳过与内存缓存。
func (s *Service) TranslateTexts(ctx context.Context, req TextsRequest) (TextsResult, error) {
	if len(req.Texts) == 0 {
		return TextsResult{Translations: []string{}}, nil
	}
	if len(req.Texts) > maxShortTextsBatch {
		return TextsResult{}, &ai.ModelError{Code: "ValidationError"}
	}

	targetLang := strings.TrimSpace(req.TargetLang)
	if targetLang == "" {
		targetLang = s.defaultTargetLang(ctx)
	} else {
		targetLang = NormalizeTargetLang(targetLang)
	}

	var engineID EngineID = EngineAI
	if s.store != nil {
		if settings, err := s.store.ArticleAISettings(ctx); err == nil {
			engineID = NormalizeEngineID(settings.TranslationEngine)
		}
	}

	results := make([]string, len(req.Texts))
	var pendingIndices []int
	var pendingTexts []string
	var pendingKeys []string

	for i, raw := range req.Texts {
		trimmed := strings.TrimSpace(raw)
		if trimmed == "" {
			results[i] = ""
			continue
		}
		if utf8.RuneCountInString(trimmed) > maxShortTextRunes {
			runes := []rune(trimmed)
			trimmed = string(runes[:maxShortTextRunes])
		}
		// 已是目标语言直接跳过，节省额度与延迟
		if detected, confident := DetectLocal(trimmed); MatchesTarget(detected, confident, targetLang) {
			results[i] = trimmed
			continue
		}
		key := shortTextCacheKey(engineID, targetLang, trimmed)
		if cached, ok := globalShortTextCache.get(key); ok {
			results[i] = cached
			continue
		}
		pendingIndices = append(pendingIndices, i)
		pendingTexts = append(pendingTexts, trimmed)
		pendingKeys = append(pendingKeys, key)
	}

	if len(pendingTexts) == 0 {
		return TextsResult{Translations: results, TargetLang: targetLang, Engine: string(engineID)}, nil
	}

	started := time.Now()
	var translated []string
	var err error
	if engineID != EngineAI {
		translated, err = s.translateTextsWithMT(ctx, engineID, pendingTexts, targetLang)
	} else {
		translated, err = s.translateTextsWithAI(ctx, pendingTexts, targetLang)
	}
	if err != nil {
		slog.WarnContext(ctx, "短文本批量翻译失败",
			"component", "translation", "engine", string(engineID), "target_lang", targetLang,
			"count", len(pendingTexts), "duration_ms", time.Since(started).Milliseconds(), "code", modelErrorCode(err))
		return TextsResult{}, err
	}

	for i, idx := range pendingIndices {
		val := strings.TrimSpace(translated[i])
		if val == "" {
			val = pendingTexts[i]
		}
		results[idx] = val
		globalShortTextCache.set(pendingKeys[i], val)
	}

	slog.InfoContext(ctx, "短文本批量翻译完成",
		"component", "translation", "engine", string(engineID), "target_lang", targetLang,
		"count", len(pendingTexts), "duration_ms", time.Since(started).Milliseconds())
	return TextsResult{Translations: results, TargetLang: targetLang, Engine: string(engineID)}, nil
}

func (s *Service) translateTextsWithMT(ctx context.Context, engineID EngineID, texts []string, targetLang string) ([]string, error) {
	engine, err := s.resolveEngine(ctx, engineID, nil)
	if err != nil {
		return nil, err
	}
	caps := engine.Capabilities()
	maxItems := caps.MaxBatchItems
	if maxItems <= 0 {
		maxItems = 10
	}
	maxChars := caps.MaxBatchChars
	if maxChars <= 0 {
		maxChars = 4000
	}

	out := make([]string, len(texts))
	start := 0
	for start < len(texts) {
		end := start
		chars := 0
		for end < len(texts) && end-start < maxItems {
			n := utf8.RuneCountInString(texts[end])
			if end > start && chars+n > maxChars {
				break
			}
			chars += n
			end++
		}
		res, err := engine.TranslateBatch(ctx, BatchRequest{
			Texts:      texts[start:end],
			TargetLang: targetLang,
			IsHTML:     false,
		})
		if err != nil {
			return nil, err
		}
		if len(res.Translations) != end-start {
			return nil, &ai.ModelError{Code: "InvalidResponse"}
		}
		copy(out[start:end], res.Translations)
		start = end
	}
	return out, nil
}

func (s *Service) translateTextsWithAI(ctx context.Context, texts []string, targetLang string) ([]string, error) {
	modelCfg, adapter, err := s.resolveModel(ctx)
	if err != nil {
		return nil, err
	}
	const aiBatchSize = 8
	out := make([]string, len(texts))
	for start := 0; start < len(texts); start += aiBatchSize {
		end := min(start+aiBatchSize, len(texts))
		part, err := s.translateTextsChunkWithAI(ctx, modelCfg, adapter, texts[start:end], targetLang)
		if err != nil {
			return nil, err
		}
		copy(out[start:end], part)
	}
	return out, nil
}

func (s *Service) translateTextsChunkWithAI(
	ctx context.Context,
	modelCfg aiconfig.Model,
	adapter ai.Model,
	texts []string,
	targetLang string,
) ([]string, error) {
	payload, err := json.Marshal(texts)
	if err != nil {
		return nil, &ai.ModelError{Code: "ValidationError"}
	}
	systemPrompt := fmt.Sprintf(
		"You are a precise technical translator. Translate each string in the input JSON array into %s. "+
			"Keep brand names, repository names, CLI commands, and code identifiers intact. "+
			`Return ONLY a JSON object {"translations": [...]} with the exact same length and order as the input, without markdown fences.`,
		LanguagePromptName(targetLang),
	)
	budget := ai.ContextBudget(modelCfg.Metadata)
	limit := min(4096, budget.OutputReserve)
	aiReq := &ai.ModelRequest{
		Model:           modelCfg.Name,
		System:          systemPrompt,
		Budget:          budget,
		MaxOutputTokens: &limit,
		ReasoningEffort: translationReasoningEffort(modelCfg.ReasoningLevels),
		Messages: []ai.Message{
			{Role: "user", Content: []ai.ContentBlock{{Type: "text", Text: string(payload)}}},
		},
	}
	callCtx, cancel := context.WithTimeout(ctx, 45*time.Second)
	defer cancel()
	resp, err := adapter.Generate(callCtx, aiReq)
	if err != nil {
		return nil, err
	}
	if resp == nil {
		return nil, &ai.ModelError{Code: "InvalidModelOutput"}
	}
	raw := strings.TrimSpace(responseText(resp))
	var wrapped struct {
		Translations []string `json:"translations"`
	}
	if decodeJSONOutput(raw, &wrapped) == nil && len(wrapped.Translations) == len(texts) {
		return wrapped.Translations, nil
	}
	if arr := extractJSONArray(raw); len(arr) == len(texts) {
		return arr, nil
	}
	return nil, &ai.ModelError{Code: "InvalidModelOutput"}
}

func extractJSONArray(raw string) []string {
	text := strings.TrimSpace(raw)
	if strings.HasPrefix(text, "```") {
		if idx := strings.Index(text, "\n"); idx >= 0 {
			text = text[idx+1:]
		}
		text = strings.TrimSuffix(strings.TrimSpace(text), "```")
		text = strings.TrimSpace(text)
	}
	start := strings.IndexByte(text, '[')
	end := strings.LastIndexByte(text, ']')
	if start >= 0 && end > start {
		text = text[start : end+1]
	}
	var out []string
	if json.Unmarshal([]byte(text), &out) != nil {
		return nil
	}
	return out
}
