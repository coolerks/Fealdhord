package chat

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"sync/atomic"
	"testing"
	"time"

	"github.com/coolerks/Fealdhord/internal/agentrun"
	"github.com/coolerks/Fealdhord/internal/ai"
	"github.com/coolerks/Fealdhord/internal/aiconfig"
	"github.com/coolerks/Fealdhord/internal/appagent"
	"github.com/coolerks/Fealdhord/internal/database"
	"github.com/coolerks/Fealdhord/internal/notification"
	"github.com/coolerks/Fealdhord/internal/theme"
)

type toolTurnRequest struct {
	Tools    []struct{ Function struct{ Name string } }
	Messages []struct{ Role, Content string }
}

func (r toolTurnRequest) expectTools(t *testing.T, present bool, names ...string) {
	t.Helper()
	offered := make([]string, 0, len(r.Tools))
	for _, tool := range r.Tools {
		offered = append(offered, tool.Function.Name)
	}
	for _, name := range names {
		if got := slices.Contains(offered, name); got != present {
			t.Errorf("tool %s present = %v, want %v", name, got, present)
		}
	}
}

func (r toolTurnRequest) lastToolResult() string {
	for _, message := range slices.Backward(r.Messages) {
		if message.Role == "tool" {
			return message.Content
		}
	}
	return ""
}

func newToolTurnChat(t *testing.T, window int, handler func(http.ResponseWriter, toolTurnRequest)) (*Service, *appagent.Platform, string) {
	t.Helper()
	ctx := t.Context()
	gateway := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var request toolTurnRequest
		if err := json.NewDecoder(r.Body).Decode(&request); err != nil {
			t.Error(err)
			w.WriteHeader(http.StatusBadRequest)
			return
		}
		w.Header().Set("Content-Type", "text/event-stream")
		handler(w, request)
	}))
	t.Cleanup(gateway.Close)
	dbPath := filepath.Join(t.TempDir(), "chat.db")
	store, err := database.Open(ctx, dbPath)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = store.Close() })
	config := aiconfig.New(store.AIProviderQueries(), nil)
	provider, err := config.SaveProvider(ctx, aiconfig.ProviderInput{Provider: aiconfig.Provider{
		Name: "Local model fixture", Protocol: "chat_completions", BaseURL: gateway.URL, Enabled: true,
	}})
	if err != nil {
		t.Fatal(err)
	}
	model, err := config.SaveModel(ctx, aiconfig.Model{
		ProviderID: provider.ID, Name: "test-chat", Enabled: true, Metadata: ai.Metadata{Context: window},
	})
	if err != nil {
		t.Fatal(err)
	}
	if err := config.Assign(ctx, "chat", model.ID); err != nil {
		t.Fatal(err)
	}
	themes := theme.NewService(t.TempDir(), theme.Hooks{})
	t.Cleanup(themes.Close)
	registry := appagent.Builtins(appagent.Services{Store: store, Themes: themes, Notifications: notification.New(store, nil, nil)})
	platform := appagent.NewPlatform(registry, t.TempDir())
	t.Cleanup(platform.Shutdown)
	service, err := New(ctx, store, config, nil)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(service.Close)
	service.SetToolSessionSource(platform.RunToolSession)
	return service, platform, dbPath
}

func sendFixtureToolCall(w http.ResponseWriter, id, name, arguments string) {
	fmt.Fprintf(w, "data: {\"choices\":[{\"index\":0,\"delta\":{\"tool_calls\":[{\"index\":0,\"id\":%q,\"type\":\"function\",\"function\":{\"name\":%q,\"arguments\":%q}}]}}]}\n\n", id, name, arguments)
	fmt.Fprint(w, "data: {\"choices\":[{\"index\":0,\"finish_reason\":\"tool_calls\"}]}\n\ndata: [DONE]\n\n")
}

func sendFixtureReply(w http.ResponseWriter, reply string) {
	fmt.Fprintf(w, "data: {\"choices\":[{\"index\":0,\"delta\":{\"content\":%q},\"finish_reason\":\"stop\"}]}\n\ndata: [DONE]\n\n", reply)
}

func TestScheduledChatFiltersInteractionsOnInitialAndRefreshedRequests(t *testing.T) {
	var calls atomic.Int32
	const refreshedName = "refreshed_tool"
	service, platform, _ := newToolTurnChat(t, 262144, func(w http.ResponseWriter, request toolTurnRequest) {
		request.expectTools(t, false, "AskUserQuestion", "ConfirmPlan", "opml_preview_import", "opml_export")
		request.expectTools(t, true, "app_get_version")
		if calls.Add(1) == 1 {
			request.expectTools(t, false, refreshedName)
			sendFixtureToolCall(w, "version", "app_get_version", `{}`)
			return
		}
		request.expectTools(t, true, refreshedName)
		if !strings.Contains(request.lastToolResult(), `"version"`) {
			t.Error("scheduled turn did not receive its tool result")
		}
		sendFixtureReply(w, "定时任务已完成")
	})
	service.SetToolSessionSource(func(id string, skills []string, disabled bool) (agentrun.ToolSession, error) {
		session, err := platform.RunToolSession(id, skills, disabled)
		initialTools := session.Tools
		session.Refresh = func() ([]agentrun.ReadTool, bool) {
			return append(slices.Clone(initialTools), agentrun.ReadTool{
				Definition: ai.ToolDefinition{Name: refreshedName, InputSchema: json.RawMessage(`{"type":"object"}`)},
				Read:       func(context.Context, ai.ToolCall) (string, error) { return `{}`, nil },
			}), true
		}
		return session, err
	})

	ctx, cancel := context.WithTimeout(t.Context(), 5*time.Second)
	defer cancel()
	result, err := service.RunScheduledTurn(ctx, ScheduledTurnRequest{TaskID: "test-schedule", Prompt: "查看版本"})
	if err != nil || result.Status != "complete" || result.ReplyText != "定时任务已完成" || result.MessageID == "" || calls.Load() != 2 {
		t.Fatalf("scheduled result=%+v, calls=%d, error=%v", result, calls.Load(), err)
	}
}

func TestPlanModeGatesSideEffectsUntilApproved(t *testing.T) {
	for _, tc := range []struct {
		name, decision string
		window         int
	}{
		{name: "直接工具获批", decision: "approve", window: 262144},
		{name: "直接工具被拒", decision: "reject", window: 262144},
		{name: "压缩目录获批", decision: "approve", window: 10000},
	} {
		t.Run(tc.name, func(t *testing.T) {
			const plan = `{"title":"主题计划","steps":["保存主题"]}`
			sideEffects := []string{"theme_save", "theme_apply", "notification_send", "article_extract", "shell"}
			compacted := tc.window == 10000
			var calls atomic.Int32
			service, platform, _ := newToolTurnChat(t, tc.window, func(w http.ResponseWriter, request toolTurnRequest) {
				round := calls.Add(1)
				if compacted && round == 1 {
					request.expectTools(t, true, "find_app_tools", "run_app_tool", "read")
					request.expectTools(t, false, sideEffects...)
					sendFixtureToolCall(w, "check", "run_app_tool", `{"name":"theme_save","arguments":{}}`)
					return
				}
				if compacted && round == 2 {
					if !strings.Contains(request.lastToolResult(), `"ToolNotAllowed"`) {
						t.Error("planning dispatcher did not reject the execution-only tool")
					}
					sendFixtureToolCall(w, "confirm", "run_app_tool", `{"name":"ConfirmPlan","arguments":`+plan+`}`)
					return
				}
				if round == 1 {
					request.expectTools(t, true, "AskUserQuestion", "ConfirmPlan", "theme_get", "read")
					request.expectTools(t, false, sideEffects...)
					sendFixtureToolCall(w, "confirm", "ConfirmPlan", plan)
					return
				}
				if compacted && round == 4 {
					if !strings.Contains(request.lastToolResult(), `"name":"theme_save"`) {
						t.Error("approved plan did not expose the theme tool through discovery")
					}
					sendFixtureReply(w, "已处理计划决定")
					return
				}
				approved := tc.decision == "approve"
				if !strings.Contains(request.lastToolResult(), fmt.Sprintf(`"approved":%t`, approved)) {
					t.Error("model did not receive the user's plan decision")
				}
				if compacted {
					request.expectTools(t, true, "find_app_tools", "run_app_tool", "shell")
					sendFixtureToolCall(w, "discover", "find_app_tools", `{"name":"theme_save"}`)
					return
				}
				request.expectTools(t, approved, sideEffects...)
				sendFixtureReply(w, "已处理计划决定")
			})
			conversation, err := service.Create(t.Context(), Scope{Kind: "global"}, "测试计划")
			if err != nil {
				t.Fatal(err)
			}
			if err := service.Send(t.Context(), SendInput{ConversationID: conversation.ID, Text: "规划主题",
				PlanMode: true, ApprovalMode: agentrun.ApprovalBypass}); err != nil {
				t.Fatal(err)
			}
			deadline := time.Now().Add(3 * time.Second)
			pending := platform.PendingPlans()
			for len(pending) == 0 && time.Now().Before(deadline) {
				time.Sleep(10 * time.Millisecond)
				pending = platform.PendingPlans()
			}
			if len(pending) != 1 || pending[0].ConversationID != conversation.ID ||
				!platform.ResolvePlan(pending[0].ID, tc.decision, "") {
				t.Fatalf("expected one pending plan for this conversation, got %v", pending)
			}
			reply := waitMessage(t, service, conversation.ID, 2, "complete")
			if reply.Text != "已处理计划决定" {
				t.Fatalf("unexpected plan reply: %+v", reply)
			}
		})
	}
}

func TestSteerDeliversAttachmentOrReturnsUnsent(t *testing.T) {
	for _, availableRounds := range []int{1, 3} {
		t.Run(fmt.Sprintf("%d rounds", availableRounds), func(t *testing.T) {
			firstRequest := make(chan struct{})
			release := make(chan struct{}, 1)
			defer func() {
				select {
				case release <- struct{}{}:
				default:
				}
			}()
			const fileContents = "fixture attached after this chat started"
			file := filepath.Join(t.TempDir(), "notes.txt")
			if err := os.WriteFile(file, []byte(fileContents), 0600); err != nil {
				t.Fatal(err)
			}
			file, err := filepath.EvalSymlinks(file)
			if err != nil {
				t.Fatal(err)
			}
			arguments, err := json.Marshal(map[string]string{"path": file})
			if err != nil {
				t.Fatal(err)
			}
			var requests atomic.Int32
			service, _, _ := newToolTurnChat(t, 262144, func(w http.ResponseWriter, request toolTurnRequest) {
				switch requests.Add(1) {
				case 1:
					close(firstRequest)
					<-release
					sendFixtureReply(w, "首轮回复")
				case 2:
					if !slices.ContainsFunc(request.Messages, func(m struct{ Role, Content string }) bool {
						return m.Role == "user" && strings.Contains(m.Content, file)
					}) {
						t.Error("steer attachment is absent from next model request")
					}
					sendFixtureToolCall(w, "read-late-file", "read", string(arguments))
				case 3:
					if !strings.Contains(request.lastToolResult(), fileContents) {
						t.Errorf("read tool did not receive the attachment grant: %s", request.lastToolResult())
					}
					sendFixtureReply(w, "已读附件")
				default:
					t.Error("unexpected model request")
					sendFixtureReply(w, "额外回复")
				}
			})
			ctx, cancel := context.WithTimeout(t.Context(), 5*time.Second)
			defer cancel()
			if ok, err := service.store.SavePreferences(ctx, fmt.Sprintf(`{"chat_max_model_rounds":%d}`, availableRounds), 0, time.Now().UnixMilli()); err != nil || !ok {
				t.Fatalf("save round limit: %v, %v", ok, err)
			}
			conversation, err := service.Create(ctx, Scope{Kind: "global"}, "引导")
			if err != nil {
				t.Fatal(err)
			}
			if err := service.Send(ctx, SendInput{ConversationID: conversation.ID, Text: "开始"}); err != nil {
				t.Fatal(err)
			}
			select {
			case <-firstRequest:
			case <-ctx.Done():
				t.Fatal(ctx.Err())
			}
			steered := make(chan error, 1)
			go func() {
				steered <- service.Steer(ctx, SteerInput{ConversationID: conversation.ID,
					Attachments: []SendAttachment{{Kind: "file", Path: file}}})
			}()
			for {
				service.mu.Lock()
				queued := len(service.active[conversation.ID].pendingSteers) > 0
				service.mu.Unlock()
				if queued {
					break
				}
				select {
				case err := <-steered:
					t.Fatalf("steer completed while the current model response was still running: %v", err)
				case <-ctx.Done():
					t.Fatal(ctx.Err())
				case <-time.After(5 * time.Millisecond):
				}
			}
			release <- struct{}{}
			if err := <-steered; availableRounds == 1 {
				if errorCode(err) != "NoActiveRun" || requests.Load() != 1 {
					t.Fatalf("final round should return the steer unsent: %v", err)
				}
			} else {
				if err != nil {
					t.Fatal(err)
				}
				reply := waitMessage(t, service, conversation.ID, 2, "complete")
				if reply.Details == nil || reply.Details.Work == nil || len(reply.Details.Work.Steers) != 1 ||
					!strings.Contains(reply.Details.Work.Steers[0].Text, file) {
					t.Fatalf("reply did not retain the attachment path: %+v", reply)
				}
			}
		})
	}
}

func TestChatCanContinueAfterSavingTerminalStateFails(t *testing.T) {
	service, _, dbPath := newToolTurnChat(t, 262144, func(w http.ResponseWriter, _ toolTurnRequest) {
		sendFixtureReply(w, "回复已完成")
	})
	ctx := t.Context()
	raw, err := sql.Open("sqlite", dbPath)
	if err != nil {
		t.Fatal(err)
	}
	defer raw.Close()
	if _, err := raw.ExecContext(ctx, `CREATE TRIGGER fixture_fail_finish BEFORE UPDATE OF status ON messages
		WHEN NEW.status = 'complete' BEGIN SELECT RAISE(ABORT, 'fixture write failure'); END`); err != nil {
		t.Fatal(err)
	}
	conversation, err := service.Create(ctx, Scope{Kind: "global"}, "终态恢复")
	if err != nil {
		t.Fatal(err)
	}
	first := SendInput{ConversationID: conversation.ID, Text: "开始"}
	if err := service.Send(ctx, first); err != nil {
		t.Fatal(err)
	}
	failed := waitMessage(t, service, conversation.ID, 2, "failed")
	if failed.ErrorCode != "StorageError" || len(service.ActiveConversationIDs()) != 0 {
		t.Fatalf("failed terminal write left the conversation running: %+v", failed)
	}
	if err := service.SetArchived(ctx, conversation.ID, true); err != nil {
		t.Fatal(err)
	}
	if err := service.SetArchived(ctx, conversation.ID, false); err != nil {
		t.Fatal(err)
	}
	if _, err := raw.ExecContext(ctx, "DROP TRIGGER fixture_fail_finish"); err != nil {
		t.Fatal(err)
	}
	if err := service.Send(ctx, SendInput{ConversationID: conversation.ID, Text: "重试"}); err != nil {
		t.Fatal(err)
	}
	waitMessage(t, service, conversation.ID, 4, "complete")
	var status, code string
	if err := raw.QueryRowContext(ctx, "SELECT status, error_code FROM messages WHERE id = ?", failed.ID).Scan(&status, &code); err != nil ||
		status != "failed" || code != "StorageError" {
		t.Fatalf("previous terminal state was not repaired: %q %q %v", status, code, err)
	}
}

func TestScheduledChatKeepsItsReplyWhenTheSessionContinues(t *testing.T) {
	var calls atomic.Int32
	service, _, _ := newToolTurnChat(t, 262144, func(w http.ResponseWriter, _ toolTurnRequest) {
		if calls.Add(1) == 1 {
			sendFixtureReply(w, "本次定时报告")
		} else {
			sendFixtureReply(w, "人工追问回复")
		}
	})
	var startedFollowUp atomic.Bool
	followUpDone := make(chan string, 1)
	service.publish = func(event UpdateEvent) {
		if !event.Done {
			return
		}
		if startedFollowUp.CompareAndSwap(false, true) {
			if err := service.Send(t.Context(), SendInput{ConversationID: event.ConversationID, Text: "人工追问"}); err != nil {
				t.Error(err)
			}
			select {
			case id := <-followUpDone:
				followUpDone <- id
			case <-time.After(3 * time.Second):
				t.Error("follow-up did not finish")
			}
			return
		}
		followUpDone <- event.MessageID
	}
	ctx, cancel := context.WithTimeout(t.Context(), 5*time.Second)
	defer cancel()
	result, err := service.RunScheduledTurn(ctx, ScheduledTurnRequest{TaskID: "same-session", Prompt: "生成报告"})
	if err != nil || result.Status != "complete" || result.ReplyText != "本次定时报告" || result.MessageID == "" {
		t.Fatalf("scheduled result: %+v %v", result, err)
	}
	if len(followUpDone) != 1 || <-followUpDone == result.MessageID {
		t.Fatal("scheduled turn was attributed to the latest assistant message")
	}
}
