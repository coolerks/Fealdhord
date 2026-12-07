package ai

import (
	"context"
	"crypto/rand"
	"encoding/json"
	"errors"
	"io"
	"mime"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"

	anthropic "github.com/anthropics/anthropic-sdk-go"
	anthropicoption "github.com/anthropics/anthropic-sdk-go/option"
	openai "github.com/openai/openai-go/v3"
	openaioption "github.com/openai/openai-go/v3/option"
	"github.com/openai/openai-go/v3/packages/ssestream"
)

const (
	maxResponseBytes = 8 << 20
	modelTimeout     = 2 * time.Minute
	modelStreamLimit = 15 * time.Minute
)

type ChatCompletions struct{ *modelClient }

type modelClient struct {
	endpoint string
	host     string
	apiKey   string
	client   http.Client
}

var _ Model = (*ChatCompletions)(nil)

// NewChatCompletions accepts the configured API base, including any version prefix.
func NewChatCompletions(baseURL, apiKey string, client *http.Client) (*ChatCompletions, error) {
	transport, err := newModelClient(baseURL, apiKey, "chat/completions", client)
	if err != nil {
		return nil, err
	}
	return &ChatCompletions{transport}, nil
}

func newModelClient(baseURL, apiKey, path string, client *http.Client) (*modelClient, error) {
	base, err := url.Parse(baseURL)
	if err != nil || base.Hostname() == "" || (base.Scheme != "http" && base.Scheme != "https") ||
		base.User != nil || base.Fragment != "" || strings.ContainsAny(apiKey, "\r\n") {
		return nil, &ModelError{Code: "ValidationError"}
	}
	if client == nil {
		client = http.DefaultClient
	}
	return &modelClient{
		endpoint: base.JoinPath(path).String(),
		host:     strings.ToLower(base.Hostname()),
		apiKey:   apiKey,
		client: http.Client{
			Transport: client.Transport,
			Timeout:   modelTimeout,
			CheckRedirect: func(*http.Request, []*http.Request) error {
				return http.ErrUseLastResponse
			},
		},
	}, nil
}

type chatMessage struct {
	Role             string          `json:"role"`
	Content          string          `json:"content"`
	Parts            []ContentBlock  `json:"-"`
	Refusal          string          `json:"refusal,omitempty"`
	ToolCalls        []chatToolCall  `json:"tool_calls,omitempty"`
	ToolCallID       string          `json:"tool_call_id,omitempty"`
	ReasoningContent *string         `json:"reasoning_content,omitempty"`
	ReasoningText    json.RawMessage `json:"reasoning,omitempty"`
}

func (m chatMessage) MarshalJSON() ([]byte, error) {
	if len(m.Parts) == 0 {
		type plain chatMessage
		return json.Marshal(plain(m))
	}
	parts := make([]map[string]any, 0, len(m.Parts))
	for _, block := range m.Parts {
		switch block.Type {
		case "text":
			if block.Text != "" {
				parts = append(parts, map[string]any{"type": "text", "text": block.Text})
			}
		case "image":
			parts = append(parts, map[string]any{
				"type":      "image_url",
				"image_url": map[string]string{"url": "data:" + block.MIMEType + ";base64," + block.Data},
			})
		}
	}
	payload := map[string]any{"role": m.Role, "content": parts}
	if m.Refusal != "" {
		payload["refusal"] = m.Refusal
	}
	if len(m.ToolCalls) > 0 {
		payload["tool_calls"] = m.ToolCalls
	}
	if m.ToolCallID != "" {
		payload["tool_call_id"] = m.ToolCallID
	}
	if m.ReasoningContent != nil {
		payload["reasoning_content"] = m.ReasoningContent
	}
	return json.Marshal(payload)
}

type chatRequest struct {
	Model           string               `json:"model"`
	ReasoningEffort string               `json:"reasoning_effort,omitempty"`
	Reasoning       map[string]string    `json:"reasoning,omitempty"`
	Thinking        map[string]string    `json:"thinking,omitempty"`
	Messages        []chatMessage        `json:"messages"`
	Temperature     *float64             `json:"temperature,omitempty"`
	TopP            *float64             `json:"top_p,omitempty"`
	MaxOutputTokens *int                 `json:"max_completion_tokens,omitempty"`
	Stop            []string             `json:"stop,omitempty"`
	Stream          bool                 `json:"stream,omitempty"`
	Tools           []chatToolDefinition `json:"tools,omitempty"`
	ToolChoice      any                  `json:"tool_choice,omitempty"`
	StreamOptions   map[string]bool      `json:"stream_options,omitempty"`
	ResponseFormat  map[string]any       `json:"response_format,omitempty"`
}

type chatResponse struct {
	Error   json.RawMessage `json:"error"`
	Choices []struct {
		Index        int         `json:"index"`
		Message      chatMessage `json:"message"`
		Delta        chatMessage `json:"delta"`
		FinishReason string      `json:"finish_reason"`
	} `json:"choices"`
	Usage *struct {
		InputTokens    *int `json:"prompt_tokens"`
		OutputTokens   *int `json:"completion_tokens"`
		TotalTokens    *int `json:"total_tokens"`
		CacheHitTokens *int `json:"prompt_cache_hit_tokens"`
		PromptDetails  struct {
			CachedTokens *int `json:"cached_tokens"`
		} `json:"prompt_tokens_details"`
	} `json:"usage"`
}

func (r chatResponse) usage() *Usage {
	if r.Usage == nil {
		return nil
	}
	cached := r.Usage.PromptDetails.CachedTokens
	if cached == nil {
		cached = r.Usage.CacheHitTokens
	}
	return &Usage{InputTokens: r.Usage.InputTokens, CachedInputTokens: cached, OutputTokens: r.Usage.OutputTokens, TotalTokens: r.Usage.TotalTokens}
}

func (c *ChatCompletions) request(ctx context.Context, req *ModelRequest, stream bool) (*http.Response, error) {
	if req == nil || strings.TrimSpace(req.Model) == "" || len(req.Messages) == 0 {
		return nil, &ModelError{Code: "ValidationError"}
	}
	payload := chatRequest{
		Model: req.Model, Temperature: req.Temperature, TopP: req.TopP,
		MaxOutputTokens: req.MaxOutputTokens, Stop: req.Stop, Stream: stream,
	}
	if schema := req.OutputSchema; schema != nil {
		payload.ResponseFormat = map[string]any{
			"type": "json_schema", "json_schema": map[string]any{"name": schema.Name, "schema": schema.Schema, "strict": true},
		}
	}
	deepSeek := len(req.Tools) > 0 && SupportsDeepSeekThinkingTools(c, req.Model)
	if deepSeek {
		kind := "enabled"
		if req.ReasoningEffort == "none" {
			kind = "disabled"
		} else {
			payload.ReasoningEffort = req.ReasoningEffort
		}
		payload.Thinking = map[string]string{"type": kind}
	} else if req.ReasoningEffort != "" {
		if c.host == "openrouter.ai" {
			payload.Reasoning = map[string]string{"effort": req.ReasoningEffort}
		} else {
			payload.ReasoningEffort = req.ReasoningEffort
		}
	}
	if stream {
		payload.StreamOptions = map[string]bool{"include_usage": true}
	}
	if err := encodeChatHistory(&payload, req); err != nil {
		return nil, err
	}
	if deepSeek && req.ReasoningEffort != "none" {
		payload.Messages = deepSeekHistory(payload.Messages)
	}
	return c.post(ctx, payload, false, stream)
}

// The raw SDK entry points preserve compatibility gateway fields and strict stream terminators.
func (c *modelClient) post(ctx context.Context, payload any, messagesProtocol, stream bool) (*http.Response, error) {
	client := c.client
	accept := "application/json"
	if stream {
		client.Timeout = 0
		accept = "text/event-stream"
	}
	doer := boundedModelHTTP{&client}
	endpoint, err := url.Parse(c.endpoint)
	if err != nil {
		return nil, modelIOError(err, "ValidationError")
	}
	base := endpoint.Scheme + "://" + endpoint.Host + "/"
	path := strings.TrimPrefix(endpoint.EscapedPath(), "/")
	var response *http.Response
	if messagesProtocol {
		sdk := anthropic.Client{Options: []anthropicoption.RequestOption{
			anthropicoption.WithBaseURL(base), anthropicoption.WithHTTPClient(doer), anthropicoption.WithMaxRetries(0),
			anthropicoption.WithHeader("Accept", accept), anthropicoption.WithHeader("anthropic-version", "2023-06-01"),
			anthropicoption.WithAPIKey(c.apiKey),
		}}
		err = sdk.Post(ctx, path, payload, &response)
	} else {
		sdk := openai.Client{Options: []openaioption.RequestOption{
			openaioption.WithBaseURL(base), openaioption.WithHTTPClient(doer), openaioption.WithMaxRetries(0),
			openaioption.WithHeader("Accept", accept), openaioption.WithAPIKey(c.apiKey),
		}}
		err = sdk.Post(ctx, path, payload, &response)
	}
	if response != nil && (response.StatusCode < 200 || response.StatusCode >= 300) {
		response.Body.Close()
		return nil, chatStatusError(response)
	}
	if err != nil {
		return nil, modelIOError(err, "ProviderConnectionError")
	}
	return response, nil
}

type boundedModelHTTP struct{ client *http.Client }

func (transport boundedModelHTTP) Do(request *http.Request) (*http.Response, error) {
	response, err := transport.client.Do(request)
	if err == nil && response.StatusCode >= 400 {
		response.Body = limitedModelBody{Reader: io.LimitReader(response.Body, 64<<10), Closer: response.Body}
	}
	return response, err
}

type limitedModelBody struct {
	io.Reader
	io.Closer
}

func (c *modelClient) do(request *http.Request, anthropic, stream bool) (*http.Response, error) {
	if anthropic {
		request.Header.Set("anthropic-version", "2023-06-01")
		request.Header.Set("x-api-key", c.apiKey)
	} else if c.apiKey != "" {
		request.Header.Set("Authorization", "Bearer "+c.apiKey)
	}
	client := c.client
	if stream {
		// Streaming time limits are managed by modelStream, including while opening the connection.
		client.Timeout = 0
	}
	response, err := client.Do(request)
	if err != nil {
		return nil, modelIOError(err, "ProviderConnectionError")
	}
	return response, nil
}

func chatStatusError(response *http.Response) error {
	switch response.StatusCode {
	case http.StatusUnauthorized, http.StatusForbidden:
		return &ModelError{Code: "AuthenticationError", httpStatus: response.StatusCode}
	case http.StatusTooManyRequests:
		value := response.Header.Get("Retry-After")
		var delay time.Duration
		if seconds, err := strconv.ParseUint(value, 10, 31); err == nil {
			delay = time.Duration(seconds) * time.Second
		} else if when, err := http.ParseTime(value); err == nil {
			delay = max(0, time.Until(when))
		}
		return &ModelError{Code: "RateLimitError", RetryAfter: delay}
	default:
		return &ModelError{Code: "ProviderHTTPError", httpStatus: response.StatusCode}
	}
}

func modelIOError(err error, fallback string) error {
	switch {
	case errors.Is(err, context.Canceled):
		return &ModelError{Code: "Cancelled"}
	case errors.Is(err, context.DeadlineExceeded):
		return &ModelError{Code: "Timeout"}
	default:
		return &ModelError{Code: fallback}
	}
}

func protocolError() error { return &ModelError{Code: "ProviderProtocolError"} }

func (c *ChatCompletions) Generate(ctx context.Context, req *ModelRequest) (*ModelResponse, error) {
	response, err := c.request(ctx, req, false)
	if err != nil {
		return nil, err
	}
	defer response.Body.Close()

	body, err := io.ReadAll(io.LimitReader(response.Body, maxResponseBytes+1))
	if err != nil {
		return nil, modelIOError(err, "ProviderProtocolError")
	}
	var result chatResponse
	if len(body) > maxResponseBytes || json.Unmarshal(body, &result) != nil ||
		hasChatError(result) || len(result.Choices) != 1 {
		return nil, protocolError()
	}
	choice := result.Choices[0]
	if choice.Index != 0 || choice.Message.Role != "assistant" || choice.FinishReason == "" {
		return nil, protocolError()
	}
	calls, err := completeChatCalls(choice.Message.ToolCalls, offeredChatTools(req))
	if err != nil {
		return nil, err
	}
	finish, err := chatFinish(choice.FinishReason, choice.Message.Refusal != "", len(calls))
	if err != nil {
		return nil, err
	}
	return &ModelResponse{
		Message:      Message{Role: "assistant", ToolCalls: calls, Content: []ContentBlock{{Type: "text", Text: choice.Message.Content + choice.Message.Refusal}}},
		FinishReason: finish, Usage: result.usage(),
	}, nil
}

func hasChatError(response chatResponse) bool {
	return len(response.Error) > 0 && string(response.Error) != "null"
}

func chatFinish(reason string, refused bool, calls int) (string, error) {
	if (reason == "tool_calls") != (calls > 0) || (refused && calls > 0) {
		return "", protocolError()
	}
	switch reason {
	case "stop", "length", "content_filter", "tool_calls":
	case "function_call":
		return "", &ModelError{Code: "CapabilityError"}
	default:
		return "", protocolError()
	}
	if refused {
		return "refusal", nil
	}
	return reason, nil
}

func (c *ChatCompletions) Stream(ctx context.Context, req *ModelRequest) (<-chan ModelEvent, error) {
	offered := offeredChatTools(req)
	return modelStream(ctx, func(ctx context.Context) (*http.Response, error) {
		return c.request(ctx, req, true)
	}, func(body io.Reader, send func(ModelEvent) bool) error {
		return readChatStream(body, offered, SupportsDeepSeekThinkingTools(c, req.Model) && len(offered) > 0 && req.ReasoningEffort != "none", send)
	})
}

func modelStream(ctx context.Context, open func(context.Context) (*http.Response, error), read func(io.Reader, func(ModelEvent) bool) error) (<-chan ModelEvent, error) {
	return modelStreamWithIdleTimeout(ctx, open, read, modelTimeout)
}

func modelStreamWithIdleTimeout(ctx context.Context, open func(context.Context) (*http.Response, error), read func(io.Reader, func(ModelEvent) bool) error, idleTimeout time.Duration) (<-chan ModelEvent, error) {
	deadline, release := context.WithTimeout(ctx, modelStreamLimit)
	streamContext, cancel := context.WithCancelCause(deadline)
	idle := time.AfterFunc(idleTimeout, func() { cancel(context.DeadlineExceeded) })
	stop := func() {
		idle.Stop()
		cancel(nil)
		release()
	}
	response, err := open(streamContext)
	if err != nil {
		if cause := context.Cause(streamContext); cause != nil {
			err = modelIOError(cause, "ProviderConnectionError")
		}
		stop()
		return nil, err
	}
	mediaType, _, _ := mime.ParseMediaType(response.Header.Get("Content-Type"))
	if mediaType != "text/event-stream" {
		stop()
		response.Body.Close()
		return nil, protocolError()
	}

	events := make(chan ModelEvent, 1)
	go func() {
		defer close(events)
		defer stop()
		defer response.Body.Close()
		id := rand.Text()
		var sequence uint64
		send := func(ctx context.Context, event ModelEvent) bool {
			sequence++
			event.Sequence, event.MessageID = sequence, id
			// An available slot also lets a reader observe cancellation after the HTTP body stops.
			select {
			case events <- event:
				return true
			default:
			}
			select {
			case events <- event:
				return true
			case <-ctx.Done():
				return false
			}
		}
		idle.Reset(idleTimeout)
		body := streamReader{Reader: response.Body, timer: idle, timeout: idleTimeout}
		if err := read(body, func(event ModelEvent) bool { return send(streamContext, event) }); err != nil {
			if cause := context.Cause(streamContext); cause != nil {
				err = modelIOError(cause, "ProviderProtocolError")
			}
			send(ctx, ModelEvent{Type: "error", Error: err})
		}
	}()
	return events, nil
}

type streamReader struct {
	io.Reader
	timer   *time.Timer
	timeout time.Duration
}

func (r streamReader) Read(p []byte) (int, error) {
	n, err := r.Reader.Read(p)
	if n > 0 {
		r.timer.Reset(r.timeout)
	}
	return n, err
}

func readChatStream(body io.Reader, offered map[string]bool, preserveReasoning bool, send func(ModelEvent) bool) error {
	var finish string
	var refused bool
	var reasoning strings.Builder
	var hasReasoning bool
	calls := make(map[int]*pendingChatCall)
	if !send(ModelEvent{Type: "message_start"}) {
		return context.Canceled
	}

	return readModelSSE(body, func(payload string) (bool, error) {
		if payload == "[DONE]" {
			if finish == "" {
				return false, protocolError()
			}
			reason, err := chatFinish(finish, refused, len(calls))
			if err != nil {
				return false, err
			}
			var continuation *string
			// Routed DeepSeek can complete a tool turn without exposing reasoning.
			// Preserve exactly what was supplied while leaving an absent field absent.
			if hasReasoning && len(calls) > 0 {
				text := reasoning.String()
				continuation = &text
			}
			// Validate the whole batch before emitting any completed call.
			completed := make([]chatToolCall, len(calls))
			for index, call := range calls {
				if index >= len(completed) {
					return false, protocolError()
				}
				completed[index] = call.wire
				completed[index].Function.Arguments = call.arguments.String()
			}
			normalized, err := completeChatCalls(completed, offered)
			if err != nil {
				return false, err
			}
			for _, call := range normalized {
				if !send(ModelEvent{Type: "tool_call_end", CallID: call.ID, ToolName: call.Name, ToolCall: &call}) {
					return false, context.Canceled
				}
			}
			send(ModelEvent{Type: "message_end", FinishReason: reason, ReasoningContent: continuation})
			return true, nil
		}
		var chunk chatResponse
		if json.Unmarshal([]byte(payload), &chunk) != nil || hasChatError(chunk) || len(chunk.Choices) > 1 {
			return false, protocolError()
		}
		if len(chunk.Choices) == 1 {
			choice := chunk.Choices[0]
			if choice.Index != 0 {
				return false, protocolError()
			}
			if finish != "" {
				// OpenRouter repeats the finish reason in its final usage frame.
				// Accept accounting only; content and tool calls must already be complete.
				usage := chunk.usage()
				if usage == nil || choice.FinishReason != finish || choice.Delta.Content != "" ||
					choice.Delta.Refusal != "" || choice.Delta.ReasoningContent != nil || len(choice.Delta.ToolCalls) != 0 {
					return false, protocolError()
				}
				if !send(ModelEvent{Type: "usage", Usage: usage}) {
					return false, context.Canceled
				}
				return false, nil
			}
			refused = refused || choice.Delta.Refusal != ""
			var thinking string
			if choice.Delta.ReasoningContent != nil && *choice.Delta.ReasoningContent != "" {
				thinking = *choice.Delta.ReasoningContent
			} else if len(choice.Delta.ReasoningText) > 0 {
				_ = json.Unmarshal(choice.Delta.ReasoningText, &thinking)
			}
			if thinking != "" && !send(ModelEvent{Type: "reasoning_text_delta", Text: thinking}) {
				return false, context.Canceled
			}
			if preserveReasoning && choice.Delta.ReasoningContent != nil {
				hasReasoning = true
				reasoning.WriteString(*choice.Delta.ReasoningContent)
			}
			if delta := choice.Delta.Content + choice.Delta.Refusal; delta != "" && !send(ModelEvent{Type: "text_delta", Text: delta}) {
				return false, context.Canceled
			}
			for _, delta := range choice.Delta.ToolCalls {
				if err := appendChatToolDelta(calls, delta, offered, send); err != nil {
					return false, err
				}
			}
			finish = choice.FinishReason
		}
		if usage := chunk.usage(); usage != nil && !send(ModelEvent{Type: "usage", Usage: usage}) {
			return false, context.Canceled
		}
		return false, nil
	})
}

func readModelSSE(body io.Reader, handle func(string) (bool, error)) error {
	decoder := ssestream.NewDecoder(&http.Response{Body: io.NopCloser(io.LimitReader(body, maxResponseBytes))})
	for decoder.Next() {
		data := decoder.Event().Data
		if len(data) > 256<<10 {
			return protocolError()
		}
		if len(data) == 0 {
			continue
		}
		done, err := handle(strings.TrimSuffix(string(data), "\n"))
		if done || err != nil {
			return err
		}
	}
	return modelIOError(decoder.Err(), "ProviderProtocolError")
}
