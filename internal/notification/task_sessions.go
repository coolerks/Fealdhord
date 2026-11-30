package notification

import (
	"context"
	"encoding/json"
	"fmt"
	"slices"
	"strings"
	"time"

	"github.com/coolerks/Fealdhord/internal/database/sqlc"
)

const (
	ConversationModeSame = "same"
	ConversationModeNew  = "new"
)

type RunCategoryRef struct {
	ID   string `json:"id"`
	Name string `json:"name"`
}

type RunInputSnapshot struct {
	TaskName         string           `json:"task_name"`
	Action           string           `json:"action"`
	ConversationMode string           `json:"conversation_mode"`
	Text             string           `json:"text,omitempty"`
	LookbackDays     int              `json:"lookback_days,omitempty"`
	Timezone         string           `json:"timezone,omitempty"`
	Categories       []RunCategoryRef `json:"categories,omitempty"`
}

type RunOutputItem struct {
	Title string `json:"title"`
	URL   string `json:"url,omitempty"`
	Text  string `json:"text,omitempty"`
}

type RunOutputSnapshot struct {
	Title    string          `json:"title,omitempty"`
	Markdown string          `json:"markdown,omitempty"`
	Items    []RunOutputItem `json:"items,omitempty"`
	Empty    bool            `json:"empty,omitempty"`
	Error    string          `json:"error,omitempty"`
}

type TaskSessionSummary struct {
	SessionID        string `json:"session_id"`
	TaskID           string `json:"task_id"`
	Title            string `json:"title"`
	Mode             string `json:"mode"` // same | new
	LatestOccurrence int64  `json:"latest_occurrence"`
	RunCount         int    `json:"run_count"`
	LatestState      string `json:"latest_state"`
	Preview          string `json:"preview"`
}

type TaskSessionsPage struct {
	Sessions   []TaskSessionSummary `json:"sessions"`
	HasMore    bool                 `json:"has_more"`
	NextBefore int64                `json:"next_before,omitempty"`
}

type TaskSessionTurn struct {
	TaskID         string             `json:"task_id"`
	SessionID      string             `json:"session_id"`
	Occurrence     int64              `json:"occurrence"`
	State          string             `json:"state"`
	Input          *RunInputSnapshot  `json:"input,omitempty"`
	Output         *RunOutputSnapshot `json:"output,omitempty"`
	FallbackResult string             `json:"fallback_result,omitempty"`
}

type TaskSessionPage struct {
	SessionID  string            `json:"session_id"`
	TaskID     string            `json:"task_id"`
	Turns      []TaskSessionTurn `json:"turns"`
	HasMore    bool              `json:"has_more"`
	NextBefore int64             `json:"next_before,omitempty"`
}

func normalizeConversationMode(mode string) string {
	if mode == ConversationModeNew {
		return ConversationModeNew
	}
	return ConversationModeSame
}

func defaultTaskSessionID(taskID string) string {
	return "task:" + taskID
}

func buildRunSessionID(task Task, occurrence time.Time) string {
	if normalizeConversationMode(task.ConversationMode) == ConversationModeNew {
		return fmt.Sprintf("run:%s:%d", task.ID, occurrence.UnixMilli())
	}
	return defaultTaskSessionID(task.ID)
}

func (s *Service) buildRunInputSnapshot(ctx context.Context, task Task) string {
	snap := RunInputSnapshot{
		TaskName:         task.Name,
		Action:           task.Action,
		ConversationMode: normalizeConversationMode(task.ConversationMode),
		Text:             task.Text,
		LookbackDays:     task.LookbackDays,
		Timezone:         task.Calendar.Timezone,
	}
	if len(task.Categories) > 0 {
		nameByID := make(map[string]string)
		if rows, err := s.q.ListCategories(ctx); err == nil {
			for _, cat := range rows {
				nameByID[cat.ID] = cat.Name
			}
		}
		for _, id := range task.Categories {
			name := nameByID[id]
			if name == "" {
				name = id
			}
			snap.Categories = append(snap.Categories, RunCategoryRef{ID: id, Name: name})
		}
	}
	raw, _ := json.Marshal(snap)
	return string(raw)
}

func buildRunOutputSnapshot(task Task, messages []Message, runErr error) string {
	if runErr != nil {
		raw, _ := json.Marshal(RunOutputSnapshot{Title: task.Name, Error: runErr.Error()})
		return string(raw)
	}
	if len(messages) == 0 {
		raw, _ := json.Marshal(RunOutputSnapshot{Title: task.Name, Empty: true})
		return string(raw)
	}
	snap := RunOutputSnapshot{Title: task.Name}
	switch task.Action {
	case "reminder":
		snap.Markdown = messages[0].Text
	case "summary":
		snap.Markdown = messages[0].Text
	case "articles":
		var lines []string
		for i, m := range messages {
			snap.Items = append(snap.Items, RunOutputItem{Title: m.Title, URL: m.URL, Text: m.Text})
			title := strings.TrimSpace(m.Title)
			if title == "" {
				title = m.URL
			}
			var line string
			if m.URL != "" {
				line = fmt.Sprintf("%d. [%s](%s)", i+1, escapeMarkdownLabel(title), m.URL)
			} else {
				line = fmt.Sprintf("%d. %s", i+1, title)
			}
			if summary := strings.TrimSpace(m.Text); summary != "" {
				line += "\n   " + strings.ReplaceAll(summary, "\n", " ")
			}
			lines = append(lines, line)
		}
		snap.Markdown = strings.Join(lines, "\n\n")
	default:
		var parts []string
		for _, m := range messages {
			parts = append(parts, plainMessage(m))
		}
		snap.Markdown = strings.Join(parts, "\n\n")
	}
	raw, _ := json.Marshal(snap)
	return string(raw)
}

func escapeMarkdownLabel(label string) string {
	replacer := strings.NewReplacer("[", "\\[", "]", "\\]")
	return replacer.Replace(label)
}

func parseInputSnapshot(raw string) *RunInputSnapshot {
	if strings.TrimSpace(raw) == "" {
		return nil
	}
	var snap RunInputSnapshot
	if json.Unmarshal([]byte(raw), &snap) != nil {
		return nil
	}
	return &snap
}

func parseOutputSnapshot(raw string) *RunOutputSnapshot {
	if strings.TrimSpace(raw) == "" {
		return nil
	}
	var snap RunOutputSnapshot
	if json.Unmarshal([]byte(raw), &snap) != nil {
		return nil
	}
	return &snap
}

func previewLine(row sqlc.ListScheduledTaskSessionsPageRow) string {
	if out := parseOutputSnapshot(row.OutputSnapshot); out != nil {
		if out.Error != "" {
			return out.Error
		}
		if out.Empty {
			return "暂无符合条件的新文章"
		}
		if text := strings.TrimSpace(out.Markdown); text != "" {
			first, _, _ := strings.Cut(text, "\n")
			return clip(strings.TrimSpace(first), 140)
		}
	}
	if text := strings.TrimSpace(row.Result); text != "" {
		first, _, _ := strings.Cut(text, "\n")
		return clip(strings.TrimSpace(first), 140)
	}
	return ""
}

func (s *Service) ListTaskSessions(ctx context.Context, taskID string) ([]TaskSessionSummary, error) {
	page, err := s.listTaskSessionsPage(ctx, taskID, 0, 500)
	return page.Sessions, err
}

func (s *Service) ListTaskSessionsPage(ctx context.Context, taskID string, beforeOccurrence int64, limit int) (TaskSessionsPage, error) {
	if limit <= 0 || limit > 100 {
		limit = 30
	}
	return s.listTaskSessionsPage(ctx, taskID, beforeOccurrence, limit)
}

func (s *Service) listTaskSessionsPage(ctx context.Context, taskID string, beforeOccurrence int64, limit int) (TaskSessionsPage, error) {
	task, err := s.GetTask(ctx, taskID)
	if err != nil {
		return TaskSessionsPage{}, err
	}
	sharedID := defaultTaskSessionID(task.ID)
	rows, err := s.q.ListScheduledTaskSessionsPage(ctx, sqlc.ListScheduledTaskSessionsPageParams{
		TaskID: task.ID, BeforeOccurrence: beforeOccurrence, PageLimit: int64(limit + 1),
	})
	if err != nil {
		return TaskSessionsPage{}, err
	}
	page := TaskSessionsPage{HasMore: len(rows) > limit}
	if page.HasMore {
		rows = rows[:limit]
		page.NextBefore = rows[len(rows)-1].LatestOccurrence
	}
	page.Sessions = make([]TaskSessionSummary, 0, len(rows))
	for _, row := range rows {
		mode := ConversationModeNew
		if row.SessionID == sharedID {
			mode = ConversationModeSame
		}
		title := task.Name
		if in := parseInputSnapshot(row.InputSnapshot); in != nil && in.TaskName != "" {
			title = in.TaskName
		}
		page.Sessions = append(page.Sessions, TaskSessionSummary{
			SessionID:        row.SessionID,
			TaskID:           task.ID,
			Title:            title,
			Mode:             mode,
			LatestOccurrence: row.LatestOccurrence,
			RunCount:         int(row.RunCount),
			LatestState:      row.State,
			Preview:          previewLine(row),
		})
	}
	return page, nil
}

func (s *Service) ListTaskSessionTurns(ctx context.Context, taskID, sessionID string, beforeOccurrence int64, limit int) (TaskSessionPage, error) {
	if _, err := s.GetTask(ctx, taskID); err != nil {
		return TaskSessionPage{}, err
	}
	if limit <= 0 || limit > 50 {
		limit = 20
	}
	sharedID := defaultTaskSessionID(taskID)
	if strings.TrimSpace(sessionID) == "" {
		sessionID = sharedID
	}
	includeLegacy := int64(0)
	if sessionID == sharedID {
		includeLegacy = 1
	}
	rows, err := s.q.ListScheduledSessionRunsPage(ctx, sqlc.ListScheduledSessionRunsPageParams{
		TaskID:           taskID,
		SessionID:        sessionID,
		IncludeLegacy:    includeLegacy,
		BeforeOccurrence: beforeOccurrence,
		PageLimit:        int64(limit + 1),
	})
	if err != nil {
		return TaskSessionPage{}, err
	}
	hasMore := len(rows) > limit
	if hasMore {
		rows = rows[:limit]
	}
	var nextBefore int64
	if hasMore && len(rows) > 0 {
		nextBefore = rows[len(rows)-1].Occurrence
	}
	// 数据库按 occurrence DESC 读取最新页，返回时反转为时间正序便于聊天时间线展示。
	slices.Reverse(rows)
	turns := make([]TaskSessionTurn, 0, len(rows))
	for _, row := range rows {
		sid := row.SessionID
		if sid == "" {
			sid = sharedID
		}
		turns = append(turns, TaskSessionTurn{
			TaskID:         row.TaskID,
			SessionID:      sid,
			Occurrence:     row.Occurrence,
			State:          row.State,
			Input:          parseInputSnapshot(row.InputSnapshot),
			Output:         parseOutputSnapshot(row.OutputSnapshot),
			FallbackResult: row.Result,
		})
	}
	return TaskSessionPage{
		SessionID:  sessionID,
		TaskID:     taskID,
		Turns:      turns,
		HasMore:    hasMore,
		NextBefore: nextBefore,
	}, nil
}
