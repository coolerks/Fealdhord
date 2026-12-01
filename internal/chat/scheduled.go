package chat

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/coolerks/Fealdhord/internal/agentrun"
	"github.com/coolerks/Fealdhord/internal/database/sqlc"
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
		name := tool.Definition.Name
		if name == "AskUserQuestion" || name == "ConfirmPlan" {
			continue
		}
		filtered = append(filtered, tool)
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

	if err := s.Send(ctx, SendInput{
		ConversationID:          conversationID,
		Text:                    prompt,
		ModelID:                 strings.TrimSpace(req.ModelID),
		ReasoningEffort:         strings.TrimSpace(req.ReasoningEffort),
		ApprovalMode:            agentrun.ApprovalBypass,
		DisableInteractiveTools: true,
	}); err != nil {
		return ScheduledTurnResult{ConversationID: conversationID, Status: "failed"}, err
	}

	s.mu.Lock()
	activeRun := s.active[conversationID]
	var messageID string
	var done <-chan struct{}
	if activeRun != nil {
		messageID = activeRun.id
		done = activeRun.done
	}
	s.mu.Unlock()

	if done != nil {
		select {
		case <-done:
		case <-ctx.Done():
			_ = s.Cancel(context.Background(), conversationID)
			return ScheduledTurnResult{ConversationID: conversationID, MessageID: messageID, Status: "cancelled"}, ctx.Err()
		}
	}

	// 读取已落盘的最终 assistant 回复
	msgs, err := s.store.ChatQueries().ListConversationMessages(ctx, conversationID)
	if err != nil {
		return ScheduledTurnResult{ConversationID: conversationID, MessageID: messageID, Status: "failed"}, modelError("StorageError")
	}
	for i := len(msgs) - 1; i >= 0; i-- {
		m := msgs[i]
		if m.Role != "assistant" {
			continue
		}
		if messageID != "" && m.ID != messageID {
			continue
		}
		return ScheduledTurnResult{
			ConversationID: conversationID,
			MessageID:      m.ID,
			ReplyText:      m.Content,
			Status:         m.Status,
			ErrorCode:      m.ErrorCode,
		}, nil
	}
	return ScheduledTurnResult{ConversationID: conversationID, MessageID: messageID, Status: "complete"}, nil
}
