package notification

import (
	"context"
	"crypto/rand"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"strings"
	"time"

	"github.com/coolerks/Fealdhord/internal/ai"
	"github.com/coolerks/Fealdhord/internal/database/sqlc"
	"github.com/coolerks/Fealdhord/internal/schedule"
)

type Task struct {
	ID               string            `json:"id"`
	Name             string            `json:"name"`
	Action           string            `json:"action"`
	ConversationMode string            `json:"conversation_mode,omitempty"`
	GroupID          string            `json:"group_id,omitempty"`
	ModelID          string            `json:"model_id,omitempty"`
	ReasoningEffort  string            `json:"reasoning_effort,omitempty"`
	NotifyEnabled    bool              `json:"notify_enabled"`
	LookbackDays     int               `json:"lookback_days"`
	Text             string            `json:"text"`
	Calendar         schedule.Calendar `json:"calendar"`
	Categories       []string          `json:"categories"`
	Channels         []string          `json:"channels"`
	Enabled          bool              `json:"enabled"`
	Revision         int64             `json:"revision"`
	NextAt           int64             `json:"next_at"`
}

func (s *Service) SetChatRunner(runner ScheduledChatRunner) {
	s.chatRunner = runner
}

func taskView(row sqlc.ScheduledTask) (Task, error) {
	var task Task
	err := json.Unmarshal([]byte(row.Configuration), &task)
	task.ID, task.Revision, task.Enabled, task.NextAt = row.ID, row.Revision, row.Enabled != 0, row.NextAt
	task.ConversationMode = normalizeConversationMode(task.ConversationMode)
	if task.Action == "" {
		task.Action = "ai"
	}
	if !task.NotifyEnabled && len(task.Channels) > 0 {
		task.NotifyEnabled = true
	}
	return task, err
}

func (s *Service) ListTasks(ctx context.Context) ([]Task, error) {
	rows, err := s.q.ListScheduledTasks(ctx)
	if err != nil {
		return nil, err
	}
	result := make([]Task, 0, len(rows))
	for _, row := range rows {
		task, err := taskView(row)
		if err != nil {
			return nil, err
		}
		result = append(result, task)
	}
	return result, nil
}

func (s *Service) GetTask(ctx context.Context, id string) (Task, error) {
	row, err := s.q.GetScheduledTask(ctx, id)
	if err != nil {
		return Task{}, errors.New("找不到定时任务")
	}
	return taskView(row)
}

func (s *Service) SaveTask(ctx context.Context, task Task) (Task, error) {
	task.Name = strings.TrimSpace(task.Name)
	task.Text = strings.TrimSpace(task.Text)
	if task.Name == "" || len(task.Name) > 200 || len(task.Text) > 4000 || len(task.Categories) > 100 || task.LookbackDays < 0 || task.LookbackDays > 30 || !task.Calendar.Valid() {
		return Task{}, errors.New("任务名称、时间或内容无效")
	}
	if task.Text == "" {
		return Task{}, errors.New("请填写任务指令内容")
	}
	task.Action = "ai"
	if task.ConversationMode != "" && task.ConversationMode != ConversationModeSame && task.ConversationMode != ConversationModeNew {
		return Task{}, errors.New("不支持该会话方式")
	}
	task.ConversationMode = normalizeConversationMode(task.ConversationMode)
	task.GroupID = strings.TrimSpace(task.GroupID)
	task.ModelID = strings.TrimSpace(task.ModelID)
	task.ReasoningEffort = strings.TrimSpace(task.ReasoningEffort)
	if !task.NotifyEnabled {
		task.Channels = nil
	}
	if task.Enabled && task.NotifyEnabled && len(task.Channels) > 0 {
		if err := s.validTargets(ctx, task.Channels); err != nil {
			return Task{}, err
		}
	}
	task.NextAt = schedule.Millis(task.Calendar.Next(s.now()))
	if task.Enabled && task.NextAt == 0 {
		return Task{}, errors.New("请选择未来的执行时间")
	}
	if task.ID == "" {
		task.ID = rand.Text()
		data, _ := json.Marshal(task)
		if err := s.q.CreateScheduledTask(ctx, sqlc.CreateScheduledTaskParams{
			ID: task.ID, Configuration: string(data), Enabled: flag(task.Enabled), NextAt: task.NextAt,
		}); err != nil {
			return Task{}, err
		}
	} else {
		data, _ := json.Marshal(task)
		if err := checkWrite(s.q.UpdateScheduledTask(ctx, sqlc.UpdateScheduledTaskParams{
			ID: task.ID, Revision: task.Revision, Configuration: string(data), Enabled: flag(task.Enabled), NextAt: task.NextAt,
		})); err != nil {
			return Task{}, err
		}
	}
	s.Wake()
	return s.GetTask(ctx, task.ID)
}

func (s *Service) SetTaskEnabled(ctx context.Context, id string, revision int64, enabled bool) (Task, error) {
	task, err := s.GetTask(ctx, id)
	if err != nil {
		return Task{}, err
	}
	if task.Revision != revision {
		return Task{}, errors.New("定时任务已变更")
	}
	task.Enabled = enabled
	return s.SaveTask(ctx, task)
}

func (s *Service) DeleteTask(ctx context.Context, id string, revision int64) error {
	return checkWrite(s.q.DeleteScheduledTask(ctx, sqlc.DeleteScheduledTaskParams{ID: id, Revision: revision}))
}

func (s *Service) processTasks(ctx context.Context) error {
	rows, err := s.q.ListScheduledTasks(ctx)
	if err != nil {
		return err
	}
	for _, row := range rows {
		now := s.now()
		if row.Enabled == 0 || row.NextAt <= 0 || row.NextAt > now.UnixMilli() {
			continue
		}
		task, err := taskView(row)
		if err != nil {
			return err
		}
		occurrence := time.UnixMilli(row.NextAt)
		next := schedule.Millis(task.Calendar.Next(now))
		sessionID := buildRunSessionID(task, occurrence)
		inputSnapshot := s.buildRunInputSnapshot(ctx, task)
		if err := s.store.ClaimNotificationTask(ctx, sqlc.ClaimScheduledTaskParams{
			ID: task.ID, Revision: task.Revision, NextAt_2: row.NextAt, NextAt: next,
		}, sessionID, inputSnapshot); err != nil {
			return err
		}
		slog.InfoContext(ctx, "已领取定时任务", "component", "notification", "task_id", task.ID, "occurrence", row.NextAt, "action", task.Action)
		if err := s.runTask(ctx, task, occurrence, now); err != nil {
			return err
		}
	}
	return nil
}

func (s *Service) recoverTasks(ctx context.Context) error {
	rows, err := s.q.ListUnfinishedScheduledRuns(ctx)
	if err != nil {
		return err
	}
	for _, row := range rows {
		if row.State != "interrupted" {
			continue
		}
		count, err := s.q.ResumeScheduledRun(ctx, sqlc.ResumeScheduledRunParams{TaskID: row.TaskID, Occurrence: row.Occurrence})
		if err != nil {
			return err
		}
		if count != 1 {
			continue
		}
		task, err := s.GetTask(ctx, row.TaskID)
		if err != nil || !task.Enabled || task.Revision != row.TaskRevision {
			count, err := s.q.FinishScheduledRun(ctx, sqlc.FinishScheduledRunParams{
				TaskID: row.TaskID, Occurrence: row.Occurrence, State: "cancelled",
			})
			if err != nil {
				return err
			}
			if count == 1 {
				slog.InfoContext(ctx, "已取消失效的定时任务执行", "component", "notification", "task_id", row.TaskID, "occurrence", row.Occurrence, "code", "TaskChanged")
			}
			continue
		}
		slog.InfoContext(ctx, "已恢复中断的定时任务", "component", "notification", "task_id", row.TaskID, "occurrence", row.Occurrence)
		if err := s.runTask(ctx, task, time.UnixMilli(row.Occurrence), s.now()); err != nil {
			return err
		}
	}
	return nil
}

func (s *Service) runTask(ctx context.Context, task Task, occurrence, now time.Time) error {
	startedAt := time.Now()
	var messages []Message
	var runErr error
	var conversationID string
	if s.chatRunner != nil {
		res, err := s.chatRunner(ctx, ScheduledChatRequest{
			TaskID:           task.ID,
			Title:            task.Name,
			Prompt:           task.Text,
			ConversationMode: normalizeConversationMode(task.ConversationMode),
			GroupID:          task.GroupID,
			ModelID:          task.ModelID,
			ReasoningEffort:  task.ReasoningEffort,
		})
		conversationID = res.ConversationID
		if ctx.Err() != nil {
			slog.DebugContext(ctx, "定时任务执行已停止，等待恢复", "component", "notification", "task_id", task.ID, "occurrence", occurrence.UnixMilli())
			return ctx.Err()
		}
		if err != nil {
			code := "ExecutionError"
			if failure, ok := errors.AsType[*ai.ModelError](err); ok && failure.Code != "" {
				code = failure.Code
			}
			runErr = &taskRunFailure{code: code, message: code}
		} else if res.Status == "failed" || res.Status == "cancelled" || res.Status == "interrupted" {
			code := res.ErrorCode
			if code == "" {
				code = "ExecutionError"
			}
			runErr = &taskRunFailure{code: code, message: code}
		} else if strings.TrimSpace(res.ReplyText) != "" {
			messages = []Message{{Title: task.Name, Text: res.ReplyText}}
		}
	} else {
		messages, runErr = s.taskMessages(ctx, task, occurrence, now)
		if ctx.Err() != nil {
			slog.DebugContext(ctx, "定时任务执行已停止，等待恢复", "component", "notification", "task_id", task.ID, "occurrence", occurrence.UnixMilli())
			return ctx.Err()
		}
	}
	state, result := "complete", ""
	var deliveries []sqlc.CreateNotificationDeliveryParams
	shouldNotify := task.NotifyEnabled || len(task.Channels) > 0
	hasInbox, externalChannels := splitInboxChannels(task.Channels)
	if shouldNotify && len(task.Channels) == 0 {
		hasInbox = true
	}
	switch {
	case runErr != nil:
		state, result = "failed", runErr.Error()
	case len(messages) != 0:
		var output []string
		for _, message := range messages {
			output = append(output, plainMessage(message))
		}
		result = strings.Join(output, "\n\n")
		if shouldNotify && len(externalChannels) > 0 {
			deliveries = deliveriesFor("task:"+task.ID, fmt.Sprint(occurrence.UnixMilli()), task.Revision, externalChannels, messages, now)
		}
	}
	outputSnapshot := buildRunOutputSnapshot(task, messages, runErr)
	err := s.store.CompleteNotificationTask(ctx, sqlc.FinishScheduledRunParams{
		TaskID: task.ID, Occurrence: occurrence.UnixMilli(), State: state, Result: result, LocalPending: 0, OutputSnapshot: outputSnapshot,
	}, deliveries)
	if err != nil {
		slog.ErrorContext(ctx, "保存定时任务终态失败", "component", "notification", "task_id", task.ID, "occurrence", occurrence.UnixMilli(), "state", state, "code", "StorageError")
		return err
	}
	if runErr != nil {
		code := "ExecutionError"
		level := slog.LevelWarn
		if failure, ok := errors.AsType[*taskRunFailure](runErr); ok {
			code = failure.code
			if code == "ArticleReadError" || code == "CategoryReadError" || code == "StorageError" {
				level = slog.LevelError
			}
		}
		slog.Log(ctx, level, "定时任务执行失败", "component", "notification", "task_id", task.ID, "occurrence", occurrence.UnixMilli(),
			"action", task.Action, "code", code, "duration_ms", time.Since(startedAt).Milliseconds())
		_, _ = s.EmitInbox(ctx, InboxCreateInput{
			Source:      "scheduled_task",
			Kind:        "task_failed",
			Severity:    "error",
			Title:       fmt.Sprintf("定时任务「%s」执行失败", task.Name),
			Body:        clip(result, 500),
			Sticky:      true,
			DedupeKey:   fmt.Sprintf("task-run:%s:%d", task.ID, occurrence.UnixMilli()),
			SystemTitle: "定时任务执行失败",
			SystemBody:  task.Name,
			Target: InboxTarget{
				TaskID:         task.ID,
				Occurrence:     occurrence.UnixMilli(),
				ConversationID: conversationID,
			},
		})
	} else {
		slog.InfoContext(ctx, "定时任务执行完成", "component", "notification", "task_id", task.ID, "occurrence", occurrence.UnixMilli(),
			"action", task.Action, "messages", len(messages), "duration_ms", time.Since(startedAt).Milliseconds())
		if shouldNotify && hasInbox && result != "" {
			_, _ = s.EmitInbox(ctx, InboxCreateInput{
				Source:      "scheduled_task",
				Kind:        "task_done",
				Severity:    "info",
				Title:       task.Name,
				Body:        clip(result, 500),
				DedupeKey:   fmt.Sprintf("task-run:%s:%d", task.ID, occurrence.UnixMilli()),
				SystemTitle: "定时任务已完成",
				SystemBody:  task.Name,
				Target: InboxTarget{
					TaskID:         task.ID,
					Occurrence:     occurrence.UnixMilli(),
					ConversationID: conversationID,
				},
			})
			if s.localNotice != nil {
				s.localNotice(LocalNotice{Title: task.Name, Body: clip(result, 500)})
			}
		}
	}
	if len(deliveries) != 0 {
		s.Wake()
	}
	return nil
}

type taskRunFailure struct {
	code, message string
}

func (f *taskRunFailure) Error() string { return f.message }

func (s *Service) taskMessages(ctx context.Context, task Task, occurrence, now time.Time) ([]Message, error) {
	if task.Action == "reminder" {
		return []Message{{Title: task.Name, Text: task.Text}}, nil
	}
	loc, _ := time.LoadLocation(task.Calendar.Timezone)
	since := occurrence.In(loc).AddDate(0, 0, -max(task.LookbackDays, 1))
	rows, err := s.q.ListTaskArticles(ctx, sqlc.ListTaskArticlesParams{Since: since.UnixMilli(), Until: now.UnixMilli()})
	if err != nil {
		return nil, &taskRunFailure{code: "ArticleReadError", message: "读取文章失败"}
	}
	parents, err := s.categoryParents(ctx)
	if err != nil {
		return nil, &taskRunFailure{code: "CategoryReadError", message: "读取分类失败"}
	}
	memberships := make(map[string][]string)
	if len(task.Categories) != 0 {
		ids := make([]string, 0, len(rows))
		for _, row := range rows {
			ids = append(ids, row.ID)
		}
		if err := s.loadRuleMemberships(ctx, ids, memberships); err != nil {
			return nil, &taskRunFailure{code: "CategoryReadError", message: "读取文章分类失败"}
		}
	}
	messages := make([]Message, 0, len(rows))
	for _, row := range rows {
		if matchesCategories(memberships[row.ID], task.Categories, parents) {
			messages = append(messages, Message{Title: row.Title, URL: row.Url, Text: row.Summary})
		}
	}
	if task.Action == "articles" || len(messages) == 0 {
		return messages, nil
	}
	if s.summarize == nil {
		return nil, &taskRunFailure{code: "ConfigurationError", message: "没有可用的摘要模型"}
	}
	text, err := s.summarize(ctx, task.Text, messages)
	if err != nil {
		return nil, &taskRunFailure{code: "SummaryError", message: "生成文章摘要失败"}
	}
	return []Message{{Title: task.Name, Text: text}}, nil
}

func (s *Service) Send(ctx context.Context, channelIDs []string, message Message) error {
	if strings.TrimSpace(message.Title) == "" || len(message.Title) > 800 || len(message.Text) > 12000 {
		return errors.New("通知内容无效")
	}
	if err := s.validExternalTargets(ctx, channelIDs); err != nil {
		return err
	}
	// AI can name saved targets and provide text, but cannot cause an image fetch.
	message.Image = ""
	message.Links = nil
	if err := s.store.EnqueueNotification(ctx, deliveriesFor("manual", rand.Text(), 0, channelIDs, []Message{message}, s.now())); err != nil {
		return err
	}
	s.Wake()
	return nil
}
