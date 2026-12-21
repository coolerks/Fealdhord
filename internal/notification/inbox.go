package notification

import (
	"context"
	"crypto/rand"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"strings"
	"time"

	"github.com/coolerks/Fealdhord/internal/database/sqlc"
)

const (
	BuiltinInboxChannelID    = "builtin:inbox"
	InboxEventName           = "fealdhord:inbox-notice"
	inboxRetentionDays       = 30
	inboxMaxItems            = 500
	deliveryAlertMergeWindow = 30 * time.Minute
	maxInboxArticleRefs      = 200
)

type InboxArticleRef struct {
	ID    string `json:"id"`
	Title string `json:"title"`
	URL   string `json:"url,omitempty"`
}

type InboxTarget struct {
	ArticleID       string            `json:"article_id,omitempty"`
	Articles        []InboxArticleRef `json:"articles,omitempty"`
	ConversationID  string            `json:"conversation_id,omitempty"`
	TaskID          string            `json:"task_id,omitempty"`
	Occurrence      int64             `json:"occurrence,omitempty"`
	SettingsSection string            `json:"settings_section,omitempty"`
	ChannelID       string            `json:"channel_id,omitempty"`
	RequestID       string            `json:"request_id,omitempty"`
	RuleID          string            `json:"rule_id,omitempty"`
	Version         string            `json:"version,omitempty"`
}

type InboxItem struct {
	ID              string      `json:"id"`
	Source          string      `json:"source"`
	Kind            string      `json:"kind"`
	Severity        string      `json:"severity"`
	Title           string      `json:"title"`
	Body            string      `json:"body"`
	ReadAt          int64       `json:"read_at"`
	ActionState     string      `json:"action_state"`
	Sticky          bool        `json:"sticky"`
	DedupeKey       string      `json:"dedupe_key,omitempty"`
	OccurrenceCount int64       `json:"occurrence_count"`
	Target          InboxTarget `json:"target"`
	CreatedAt       int64       `json:"created_at"`
	UpdatedAt       int64       `json:"updated_at"`
}

type InboxStats struct {
	UnreadCount  int64 `json:"unread_count"`
	PendingCount int64 `json:"pending_count"`
	TotalCount   int64 `json:"total_count"`
}

type InboxEvent struct {
	Item        InboxItem  `json:"item"`
	Stats       InboxStats `json:"stats"`
	Silent      bool       `json:"silent,omitempty"`
	SystemTitle string     `json:"system_title,omitempty"`
	SystemBody  string     `json:"system_body,omitempty"`
}

type InboxCreateInput struct {
	Source        string      `json:"source"`
	Kind          string      `json:"kind"`
	Severity      string      `json:"severity,omitempty"`
	Title         string      `json:"title"`
	Body          string      `json:"body,omitempty"`
	ActionState   string      `json:"action_state,omitempty"`
	Sticky        bool        `json:"sticky,omitempty"`
	DedupeKey     string      `json:"dedupe_key,omitempty"`
	MergeWindowMs int64       `json:"merge_window_ms,omitempty"`
	ReopenUnread  bool        `json:"reopen_unread,omitempty"`
	Silent        bool        `json:"silent,omitempty"`
	SystemTitle   string      `json:"system_title,omitempty"`
	SystemBody    string      `json:"system_body,omitempty"`
	Target        InboxTarget `json:"target"`
}

func builtinInboxChannel() Channel {
	return Channel{
		ID:         BuiltinInboxChannelID,
		Name:       "应用内通知中心",
		Platform:   "inbox",
		Mode:       "builtin",
		Enabled:    true,
		Verified:   true,
		Builtin:    true,
		Recipients: []Recipient{},
	}
}

func isBuiltinChannel(id string) bool {
	return id == BuiltinInboxChannelID
}

func splitInboxChannels(ids []string) (hasInbox bool, external []string) {
	for _, id := range ids {
		if isBuiltinChannel(id) {
			hasInbox = true
		} else if id != "" {
			external = append(external, id)
		}
	}
	return hasInbox, external
}

func (s *Service) SetInboxEmitter(emit func(InboxEvent)) {
	if s != nil {
		s.inboxEmitter = emit
	}
}

func inboxItemFromRow(row sqlc.NotificationInbox) InboxItem {
	var target InboxTarget
	if row.TargetJson != "" && row.TargetJson != "{}" {
		_ = json.Unmarshal([]byte(row.TargetJson), &target)
	}
	return InboxItem{
		ID:              row.ID,
		Source:          row.Source,
		Kind:            row.Kind,
		Severity:        row.Severity,
		Title:           row.Title,
		Body:            row.Body,
		ReadAt:          row.ReadAt,
		ActionState:     row.ActionState,
		Sticky:          row.Sticky != 0,
		DedupeKey:       row.DedupeKey,
		OccurrenceCount: row.OccurrenceCount,
		Target:          target,
		CreatedAt:       row.CreatedAt,
		UpdatedAt:       row.UpdatedAt,
	}
}

func normalizeSeverity(v string) string {
	switch v {
	case "info", "success", "warning", "error":
		return v
	default:
		return "info"
	}
}

func normalizeActionState(v string) string {
	switch v {
	case "none", "pending", "resolved", "expired":
		return v
	default:
		return "none"
	}
}

func mergeArticleRefs(existing, incoming []InboxArticleRef) []InboxArticleRef {
	if len(existing) == 0 {
		if len(incoming) > maxInboxArticleRefs {
			return incoming[:maxInboxArticleRefs]
		}
		return incoming
	}
	if len(incoming) == 0 {
		return existing
	}
	seen := make(map[string]bool, len(existing)+len(incoming))
	out := make([]InboxArticleRef, 0, min(len(existing)+len(incoming), maxInboxArticleRefs))
	for _, item := range existing {
		if item.ID == "" || seen[item.ID] {
			continue
		}
		seen[item.ID] = true
		out = append(out, item)
		if len(out) >= maxInboxArticleRefs {
			return out
		}
	}
	for _, item := range incoming {
		if item.ID == "" || seen[item.ID] {
			continue
		}
		seen[item.ID] = true
		out = append(out, item)
		if len(out) >= maxInboxArticleRefs {
			return out
		}
	}
	return out
}

func (s *Service) EmitInbox(ctx context.Context, input InboxCreateInput) (InboxItem, error) {
	if s == nil {
		return InboxItem{}, errors.New("本地通知存储不可用")
	}
	input.Source = strings.TrimSpace(input.Source)
	input.Kind = strings.TrimSpace(input.Kind)
	input.Title = strings.TrimSpace(input.Title)
	if input.Source == "" {
		input.Source = "system"
	}
	if input.Kind == "" {
		input.Kind = "general"
	}
	if input.Title == "" {
		return InboxItem{}, errors.New("通知标题不能为空")
	}
	input.Title = clip(input.Title, 300)
	input.Body = clip(strings.TrimSpace(input.Body), 2000)
	severity := normalizeSeverity(input.Severity)
	actionState := normalizeActionState(input.ActionState)
	dedupeKey := strings.TrimSpace(input.DedupeKey)
	now := s.now().UnixMilli()

	var result InboxItem
	merged := false

	if dedupeKey != "" {
		existing, err := s.q.GetNotificationInboxByDedupeKey(ctx, dedupeKey)
		if err == nil {
			withinWindow := input.MergeWindowMs <= 0 || (now-existing.UpdatedAt) <= input.MergeWindowMs
			if withinWindow {
				merged = true
				prev := inboxItemFromRow(existing)
				target := input.Target
				if len(prev.Target.Articles) > 0 || len(target.Articles) > 0 {
					target.Articles = mergeArticleRefs(prev.Target.Articles, target.Articles)
				}
				if target.ArticleID == "" {
					target.ArticleID = prev.Target.ArticleID
				}
				if target.ConversationID == "" {
					target.ConversationID = prev.Target.ConversationID
				}
				if target.TaskID == "" {
					target.TaskID = prev.Target.TaskID
				}
				if target.Occurrence == 0 {
					target.Occurrence = prev.Target.Occurrence
				}
				if target.SettingsSection == "" {
					target.SettingsSection = prev.Target.SettingsSection
				}
				if target.ChannelID == "" {
					target.ChannelID = prev.Target.ChannelID
				}
				if target.RequestID == "" {
					target.RequestID = prev.Target.RequestID
				}
				if target.RuleID == "" {
					target.RuleID = prev.Target.RuleID
				}
				if target.Version == "" {
					target.Version = prev.Target.Version
				}

				count := prev.OccurrenceCount + 1
				title := input.Title
				if len(target.Articles) > 0 && input.Source == "article_rule" {
					count = int64(len(target.Articles))
					if base, _, ok := strings.Cut(input.Title, " · "); ok && count > 1 {
						title = fmt.Sprintf("%s · %d 篇新文章", base, count)
					}
				}
				readAt := prev.ReadAt
				if input.ReopenUnread || actionState == "pending" {
					readAt = 0
				}
				nextAction := actionState
				if prev.ActionState == "pending" && nextAction == "none" {
					nextAction = "pending"
				}
				encodedTarget, _ := json.Marshal(target)
				if err := s.q.UpdateNotificationInboxMerged(ctx, sqlc.UpdateNotificationInboxMergedParams{
					Severity:        severity,
					Title:           title,
					Body:            input.Body,
					ReadAt:          readAt,
					ActionState:     nextAction,
					Sticky:          flag(input.Sticky || prev.Sticky),
					OccurrenceCount: count,
					TargetJson:      string(encodedTarget),
					UpdatedAt:       now,
					ID:              prev.ID,
				}); err != nil {
					slog.ErrorContext(ctx, "更新合并通知失败", "component", "notification", "inbox_id", prev.ID, "dedupe_key", dedupeKey, "error", err)
					return InboxItem{}, err
				}
				row, err := s.q.GetNotificationInboxByID(ctx, prev.ID)
				if err != nil {
					return InboxItem{}, err
				}
				result = inboxItemFromRow(row)
			}
		} else if !errors.Is(err, sql.ErrNoRows) {
			return InboxItem{}, err
		}
	}

	if !merged {
		id := rand.Text()
		count := int64(1)
		if len(input.Target.Articles) > 0 {
			input.Target.Articles = mergeArticleRefs(nil, input.Target.Articles)
			count = int64(len(input.Target.Articles))
		}
		encodedTarget, _ := json.Marshal(input.Target)
		if err := s.q.InsertNotificationInbox(ctx, sqlc.InsertNotificationInboxParams{
			ID:              id,
			Source:          input.Source,
			Kind:            input.Kind,
			Severity:        severity,
			Title:           input.Title,
			Body:            input.Body,
			ReadAt:          0,
			ActionState:     actionState,
			Sticky:          flag(input.Sticky),
			DedupeKey:       dedupeKey,
			OccurrenceCount: count,
			TargetJson:      string(encodedTarget),
			CreatedAt:       now,
			UpdatedAt:       now,
		}); err != nil {
			slog.ErrorContext(ctx, "写入通知中心失败", "component", "notification", "source", input.Source, "kind", input.Kind, "error", err)
			return InboxItem{}, err
		}
		row, err := s.q.GetNotificationInboxByID(ctx, id)
		if err != nil {
			return InboxItem{}, err
		}
		result = inboxItemFromRow(row)
		slog.InfoContext(ctx, "已写入应用内通知中心", "component", "notification", "inbox_id", result.ID,
			"source", result.Source, "kind", result.Kind, "severity", result.Severity, "action_state", result.ActionState)
	}

	s.pruneInbox(ctx, now)
	stats, _ := s.GetInboxStats(ctx)
	if s.inboxEmitter != nil {
		s.inboxEmitter(InboxEvent{
			Item:        result,
			Stats:       stats,
			Silent:      input.Silent,
			SystemTitle: input.SystemTitle,
			SystemBody:  input.SystemBody,
		})
	}
	return result, nil
}

func (s *Service) pruneInbox(ctx context.Context, now int64) {
	cutoff := now - int64(inboxRetentionDays)*24*int64(time.Hour/time.Millisecond)
	if err := s.q.PruneExpiredNotificationInbox(ctx, cutoff); err != nil {
		slog.WarnContext(ctx, "清理过期通知失败", "component", "notification", "error", err)
	}
	stats, err := s.q.CountNotificationInboxStats(ctx)
	if err != nil {
		return
	}
	nonPending := stats.TotalCount - stats.PendingCount
	if nonPending > inboxMaxItems {
		if err := s.q.PruneOverflowNotificationInbox(ctx, nonPending-inboxMaxItems); err != nil {
			slog.WarnContext(ctx, "清理超限通知失败", "component", "notification", "error", err)
		}
	}
}

func (s *Service) ListInbox(ctx context.Context, filter string, limit int) ([]InboxItem, error) {
	switch filter {
	case "", "all":
		filter = "all"
	case "unread", "pending":
	default:
		filter = "all"
	}
	if limit <= 0 || limit > 200 {
		limit = 100
	}
	rows, err := s.q.ListNotificationInbox(ctx, sqlc.ListNotificationInboxParams{
		Filter:    filter,
		PageLimit: int64(limit),
	})
	if err != nil {
		return nil, err
	}
	items := make([]InboxItem, 0, len(rows))
	for _, row := range rows {
		items = append(items, inboxItemFromRow(row))
	}
	return items, nil
}

func (s *Service) GetInboxStats(ctx context.Context) (InboxStats, error) {
	row, err := s.q.CountNotificationInboxStats(ctx)
	if err != nil {
		return InboxStats{}, err
	}
	return InboxStats{
		UnreadCount:  row.UnreadCount,
		PendingCount: row.PendingCount,
		TotalCount:   row.TotalCount,
	}, nil
}

func (s *Service) MarkInboxRead(ctx context.Context, id string) (InboxStats, error) {
	if strings.TrimSpace(id) == "" {
		return s.GetInboxStats(ctx)
	}
	if _, err := s.q.MarkNotificationInboxRead(ctx, sqlc.MarkNotificationInboxReadParams{
		ReadAt: s.now().UnixMilli(),
		ID:     id,
	}); err != nil {
		return InboxStats{}, err
	}
	return s.GetInboxStats(ctx)
}

func (s *Service) MarkAllInboxRead(ctx context.Context) (InboxStats, error) {
	if _, err := s.q.MarkAllNotificationInboxRead(ctx, s.now().UnixMilli()); err != nil {
		return InboxStats{}, err
	}
	return s.GetInboxStats(ctx)
}

func (s *Service) ResolveInboxByID(ctx context.Context, id, state string) (InboxStats, error) {
	if state != "resolved" && state != "expired" {
		state = "resolved"
	}
	now := s.now().UnixMilli()
	if _, err := s.q.ResolveNotificationInboxByID(ctx, sqlc.ResolveNotificationInboxByIDParams{
		ActionState: state,
		ReadAt:      now,
		UpdatedAt:   now,
		ID:          id,
	}); err != nil {
		return InboxStats{}, err
	}
	return s.GetInboxStats(ctx)
}

func (s *Service) ResolveInboxByDedupeKey(ctx context.Context, dedupeKey, state string) (InboxStats, error) {
	if strings.TrimSpace(dedupeKey) == "" {
		return s.GetInboxStats(ctx)
	}
	if state != "resolved" && state != "expired" {
		state = "resolved"
	}
	now := s.now().UnixMilli()
	if _, err := s.q.ResolveNotificationInboxByDedupeKey(ctx, sqlc.ResolveNotificationInboxByDedupeKeyParams{
		ActionState: state,
		ReadAt:      now,
		UpdatedAt:   now,
		DedupeKey:   dedupeKey,
	}); err != nil {
		return InboxStats{}, err
	}
	return s.GetInboxStats(ctx)
}

func (s *Service) DeleteInboxItem(ctx context.Context, id string) (InboxStats, error) {
	if strings.TrimSpace(id) == "" {
		return s.GetInboxStats(ctx)
	}
	if _, err := s.q.DeleteNotificationInboxItem(ctx, id); err != nil {
		return InboxStats{}, err
	}
	return s.GetInboxStats(ctx)
}

func (s *Service) ClearReadInbox(ctx context.Context) (InboxStats, error) {
	if _, err := s.q.ClearReadNotificationInbox(ctx); err != nil {
		return InboxStats{}, err
	}
	return s.GetInboxStats(ctx)
}

// MigrateLegacyLocalNotices 将旧定时任务的未消费 local_pending 及无外部渠道配置幂等迁移至通知中心。
func (s *Service) MigrateLegacyLocalNotices(ctx context.Context) error {
	if s == nil {
		return nil
	}
	// 先迁移未消费的 local_pending，再更新旧任务配置（更新任务会递增 revision，避免 revision 不一致导致漏迁）。
	for {
		pending, err := s.q.ListPendingLocalNotices(ctx)
		if err != nil || len(pending) == 0 {
			if err != nil {
				return err
			}
			break
		}
		for _, item := range pending {
			dedupeKey := fmt.Sprintf("task-local:%s:%d", item.TaskID, item.Occurrence)
			if _, err := s.EmitInbox(ctx, InboxCreateInput{
				Source:      "scheduled_task",
				Kind:        "task_done",
				Severity:    "info",
				Title:       item.Title,
				Body:        clip(item.Body, 500),
				DedupeKey:   dedupeKey,
				Silent:      true,
				SystemTitle: "定时任务已完成",
				SystemBody:  item.Title,
				Target: InboxTarget{
					TaskID:     item.TaskID,
					Occurrence: item.Occurrence,
				},
			}); err != nil {
				return err
			}
			if err := s.q.AcknowledgeLocalNotice(ctx, sqlc.AcknowledgeLocalNoticeParams{
				TaskID:     item.TaskID,
				Occurrence: item.Occurrence,
			}); err != nil {
				return err
			}
		}
		if len(pending) < 30 {
			break
		}
	}
	rows, err := s.q.ListScheduledTasks(ctx)
	if err != nil {
		return err
	}
	for _, row := range rows {
		task, err := taskView(row)
		if err != nil {
			continue
		}
		if task.NotifyEnabled && len(task.Channels) == 0 {
			task.Channels = []string{BuiltinInboxChannelID}
			data, _ := json.Marshal(task)
			if _, err := s.q.UpdateScheduledTask(ctx, sqlc.UpdateScheduledTaskParams{
				ID:            task.ID,
				Revision:      task.Revision,
				Configuration: string(data),
				Enabled:       flag(task.Enabled),
				NextAt:        task.NextAt,
			}); err != nil {
				slog.WarnContext(ctx, "迁移旧定时任务内置通知渠道失败", "component", "notification", "task_id", task.ID, "error", err)
			} else {
				slog.InfoContext(ctx, "已将旧定时任务无渠道配置迁移为内置通知中心", "component", "notification", "task_id", task.ID)
			}
		}
	}
	return nil
}

func (s *Service) emitDeliveryFailureAlert(ctx context.Context, channel sqlc.NotificationChannel, state, detail string) {
	if state != "failed" && state != "unknown" {
		return
	}
	title := fmt.Sprintf("%s 通知发送失败", channel.Name)
	body := "外部通知渠道投递失败，请前往投递历史查看详情。"
	kind := "delivery_failed"
	severity := "error"
	if state == "unknown" {
		title = fmt.Sprintf("%s 通知结果未知", channel.Name)
		body = "外部平台未返回明确结果，请先在投递历史核对是否已送达。"
		kind = "delivery_unknown"
		severity = "warning"
	}
	dedupeKey := fmt.Sprintf("delivery:%s:%s:%s", channel.ID, state, detail)
	_, _ = s.EmitInbox(ctx, InboxCreateInput{
		Source:        "delivery",
		Kind:          kind,
		Severity:      severity,
		Title:         title,
		Body:          body,
		Sticky:        true,
		DedupeKey:     dedupeKey,
		MergeWindowMs: int64(deliveryAlertMergeWindow / time.Millisecond),
		SystemTitle:   "外部通知发送异常",
		SystemBody:    title,
		Target: InboxTarget{
			SettingsSection: "notifications",
			ChannelID:       channel.ID,
		},
	})
}
