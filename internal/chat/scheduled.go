package chat

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"strings"
	"time"

	"github.com/coolerks/Fealdhord/internal/agentrun"
	"github.com/coolerks/Fealdhord/internal/database/sqlc"
	"github.com/coolerks/Fealdhord/internal/settings"
)

type ScheduledTurnRequest struct {
	TaskID           string
	Title            string
	Prompt           string
	ConversationMode string // "same" | "new"
	GroupID          string
	ModelID          string
	ReasoningEffort  string
}

type ScheduledTurnResult struct {
	ConversationID string
	MessageID      string
	ReplyText      string
	Status         string
	ErrorCode      string
}

func filterNonInteractiveTools(tools []agentrun.ReadTool) []agentrun.ReadTool {
	filtered := make([]agentrun.ReadTool, 0, len(tools))
	for _, tool := range tools {
		if !tool.RequiresInteraction {
			filtered = append(filtered, tool)
		}
	}
	return filtered
}

func (s *Service) ListScheduledConversations(ctx context.Context, taskID string) ([]Conversation, error) {
	if strings.TrimSpace(taskID) == "" {
		return nil, modelError("ValidationError")
	}
	rows, err := s.store.ChatQueries().ListScheduledTaskConversations(ctx, taskID)
	if err != nil {
		return nil, modelError("StorageError")
	}
	items := make([]Conversation, 0, len(rows))
	for _, row := range rows {
		items = append(items, conversationDTO(row))
	}
	return items, nil
}

// RunScheduledTurn 以「绕过审批」模式在真实的定时任务会话中执行一轮完整 AI 对话并等待完成。
func (s *Service) RunScheduledTurn(ctx context.Context, req ScheduledTurnRequest) (ScheduledTurnResult, error) {
	taskID := strings.TrimSpace(req.TaskID)
	prompt := strings.TrimSpace(req.Prompt)
	title := strings.TrimSpace(req.Title)
	if taskID == "" || prompt == "" {
		return ScheduledTurnResult{}, modelError("ValidationError")
	}
	if title == "" {
		title = "定时任务"
	}
	modelID := strings.TrimSpace(req.ModelID)
	if modelID == "" {
		var err error
		modelID, err = s.scheduledChatModel(ctx)
		if err != nil {
			return ScheduledTurnResult{}, err
		}
		slog.DebugContext(ctx, "定时任务已选择聊天模型", "component", "chat", "task_id", taskID, "model_id", modelID)
	}

	var group sql.NullString
	if gid := strings.TrimSpace(req.GroupID); gid != "" {
		// 若配置的分组已被删除/归档，降级为无分组使用默认会话目录，避免定时任务永久失败。
		if err := s.requireActiveGroup(ctx, gid); err == nil {
			group = sql.NullString{String: gid, Valid: true}
		}
	}

	var conversationID string
	if req.ConversationMode != "new" {
		existing, err := s.store.ChatQueries().LatestScheduledTaskConversation(ctx, taskID)
		if err == nil {
			conversationID = existing.ID
			if existing.GroupID != group {
				_ = s.store.ChatQueries().UpdateConversationGroup(ctx, sqlc.UpdateConversationGroupParams{
					GroupID: group,
					ID:      existing.ID,
				})
			}
		} else if !errors.Is(err, sql.ErrNoRows) {
			return ScheduledTurnResult{}, modelError("StorageError")
		}
	}

	if conversationID == "" {
		convTitle := title
		if req.ConversationMode == "new" {
			convTitle = fmt.Sprintf("%s · %s", title, time.Now().Format("01-02 15:04"))
		}
		created, err := s.createConversationWithTask(ctx, Scope{Kind: "global"}, convTitle, group, taskID)
		if err != nil {
			return ScheduledTurnResult{}, err
		}
		conversationID = created.ID
	}

	current, err := s.startTurn(ctx, SendInput{
		ConversationID:          conversationID,
		Text:                    prompt,
		ModelID:                 modelID,
		ReasoningEffort:         strings.TrimSpace(req.ReasoningEffort),
		ApprovalMode:            agentrun.ApprovalBypass,
		DisableInteractiveTools: true,
		Scheduled:               true,
	})
	if err != nil {
		return ScheduledTurnResult{ConversationID: conversationID, Status: "failed"}, err
	}

	select {
	case <-current.done:
		return ScheduledTurnResult{
			ConversationID: conversationID,
			MessageID:      current.id,
			ReplyText:      current.text.String(),
			Status:         current.terminalStatus,
			ErrorCode:      current.terminalCode,
		}, nil
	case <-ctx.Done():
		current.cancel()
		return ScheduledTurnResult{ConversationID: conversationID, MessageID: current.id, Status: "cancelled"}, ctx.Err()
	}
}

func (s *Service) scheduledChatModel(ctx context.Context) (string, error) {
	record, err := s.store.LoadPreferences(ctx)
	if err != nil {
		return "", modelError("StorageError")
	}
	var preferences settings.Preferences
	if err := json.Unmarshal([]byte(record.JSON), &preferences); err != nil {
		return "", modelError("StorageError")
	}
	config, err := s.config.List(ctx)
	if err != nil {
		return "", err
	}
	providers := make(map[string]bool, len(config.Providers))
	for _, provider := range config.Providers {
		providers[provider.ID] = provider.Enabled
	}
	var assigned, fallback string
	for _, assignment := range config.Assignments {
		if assignment.Task == "chat" {
			assigned = assignment.ModelID
			break
		}
	}
	// Match the main chat selector, including installations without a chat assignment.
	for _, model := range config.Models {
		if !model.Enabled || !providers[model.ProviderID] {
			continue
		}
		if model.ID == preferences.ChatModelID {
			return model.ID, nil
		}
		if fallback == "" || model.ID == assigned {
			fallback = model.ID
		}
	}
	if fallback != "" {
		return fallback, nil
	}
	return "", modelError("ConfigurationError")
}
