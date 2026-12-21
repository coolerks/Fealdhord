// Package notification manages durable article and task delivery.
package notification

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"slices"
	"strings"
	"sync"
	"time"

	"github.com/coolerks/Fealdhord/internal/database"
	"github.com/coolerks/Fealdhord/internal/database/sqlc"
	"github.com/coolerks/Fealdhord/internal/schedule"
)

type Credentials interface {
	Get(string) (string, error)
	Set(string, string) error
	Delete(string) error
}

type Summarizer func(context.Context, string, []Message) (string, error)

type ScheduledChatRequest struct {
	TaskID           string
	Title            string
	Prompt           string
	ConversationMode string
	GroupID          string
	ModelID          string
	ReasoningEffort  string
}

type ScheduledChatResult struct {
	ConversationID string
	MessageID      string
	ReplyText      string
	Status         string
	ErrorCode      string
}

type ScheduledChatRunner func(context.Context, ScheduledChatRequest) (ScheduledChatResult, error)

type Service struct {
	store         *database.Store
	q             *sqlc.Queries
	credentials   Credentials
	transport     transport
	summarize     Summarizer
	chatRunner    ScheduledChatRunner
	localNotice   func(LocalNotice)
	inboxEmitter  func(InboxEvent)
	now           func() time.Time
	wake          chan struct{}
	configMu      sync.Mutex
	wechat        wechatBinding
	pairing       recipientPairing
	verifications recipientVerifications
}

func New(store *database.Store, credentials Credentials, summarize Summarizer) *Service {
	if store == nil {
		return nil
	}
	return &Service{store: store, q: store.NotificationQueries(), credentials: credentials, summarize: summarize,
		transport: newTransport(), now: time.Now, wake: make(chan struct{}, 1)}
}

func (s *Service) Wake() {
	if s == nil {
		return
	}
	select {
	case s.wake <- struct{}{}:
	default:
	}
}

type LocalNotice struct {
	Title string `json:"title"`
	Body  string `json:"body"`
}

const EventName = "fealdhord:scheduled-notice"

func (s *Service) SetLocalNotice(send func(LocalNotice)) {
	if s != nil {
		s.localNotice = send
	}
}

func (s *Service) Prepare(ctx context.Context) error {
	if s == nil {
		return nil
	}
	now := s.now().UnixMilli()
	if err := s.q.ResumeNotificationRuntime(ctx, sqlc.ResumeNotificationRuntimeParams{ResumedAt: now, LastSeen: now}); err != nil {
		return err
	}
	if err := s.MigrateLegacyLocalNotices(ctx); err != nil {
		slog.WarnContext(ctx, "迁移旧本地通知失败", "component", "notification", "error", err)
	}
	return nil
}

type workerWarning bool

func (warning *workerWarning) report(ctx context.Context, operation string, err error) {
	if err != nil && !*warning && ctx.Err() == nil {
		slog.WarnContext(ctx, operation, "component", "notification", "code", "WorkerError")
	}
	*warning = err != nil
}

func (s *Service) Start(parent context.Context, initialRefresh <-chan struct{}) func() {
	if s == nil {
		return func() {}
	}
	ctx, cancel := context.WithCancel(parent)
	done := make(chan struct{})
	heartbeatDone := make(chan struct{})
	tasksDone := make(chan struct{})
	go func() {
		defer close(heartbeatDone)
		ticker := time.NewTicker(10 * time.Second)
		defer ticker.Stop()
		lastTick := s.now()
		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				now := s.now()
				if now.Sub(lastTick) > 30*time.Second {
					_ = s.Prepare(ctx)
				} else {
					_ = s.q.TouchNotificationRuntime(ctx, now.UnixMilli())
				}
				lastTick = now
			}
		}
	}()
	go func() {
		defer close(tasksDone)
		var startup, recovery, execution workerWarning
		startup.report(ctx, "恢复定时任务失败", s.q.RecoverScheduledRuns(ctx))
		if initialRefresh != nil {
			select {
			case <-ctx.Done():
				return
			case <-initialRefresh:
			}
		}
		ticker := time.NewTicker(10 * time.Second)
		defer ticker.Stop()
		for ctx.Err() == nil {
			recovery.report(ctx, "恢复中断任务失败", s.recoverTasks(ctx))
			execution.report(ctx, "处理定时任务失败", s.processTasks(ctx))
			select {
			case <-ctx.Done():
			case <-ticker.C:
			}
		}
	}()
	go func() {
		defer close(done)
		var startup, rules, delivery workerWarning
		startup.report(ctx, "恢复通知队列失败", s.q.RecoverNotificationDeliveries(ctx))
		ticker := time.NewTicker(10 * time.Second)
		defer ticker.Stop()
		for ctx.Err() == nil {
			rules.report(ctx, "处理文章推送规则失败", s.processRules(ctx))
			for range 30 {
				ok, err := s.deliver(ctx)
				delivery.report(ctx, "处理通知投递失败", err)
				if !ok || err != nil {
					break
				}
			}
			select {
			case <-ctx.Done():
			case <-ticker.C:
			case <-s.wake:
			}
		}
	}()
	return func() {
		s.pairing.stop("")
		cancel()
		<-done
		<-heartbeatDone
		<-tasksDone
	}
}

func (s *Service) deliver(ctx context.Context) (bool, error) {
	row, err := s.q.NextNotificationDelivery(ctx, s.now().UnixMilli())
	if errors.Is(err, sql.ErrNoRows) {
		return false, nil
	}
	if err != nil {
		return false, err
	}
	count, err := s.q.BeginNotificationDelivery(ctx, row.ID)
	if err != nil {
		return false, err
	}
	if count != 1 {
		cancelled, err := s.q.CancelPendingNotificationDelivery(ctx, row.ID)
		if cancelled == 1 && err == nil {
			slog.DebugContext(ctx, "通知投递已取消", "component", "notification", "delivery_id", row.ID,
				"channel_id", row.ChannelID, "state", "cancelled", "code", "configuration_changed")
		}
		return true, err
	}
	startedAt := time.Now()
	channel, err := s.q.GetNotificationChannel(ctx, row.ChannelID)
	if err != nil {
		return false, err
	}
	result := deliveryResult{state: "cancelled", detail: "configuration_changed"}
	if channel.Enabled != 0 && channel.Verified != 0 {
		var message Message
		if err := json.Unmarshal([]byte(row.Payload), &message); err != nil {
			result = deliveryResult{state: "failed", detail: "invalid_payload"}
		} else if recipient, err := s.q.GetNotificationRecipient(ctx, row.RecipientID); err == nil && recipient.Verified != 0 {
			result = s.sendRecipient(ctx, channel, recipient.Target, row.ID, message)
		}
	}
	if result.state == "pending" && row.Attempts >= 4 {
		result.state = "failed"
	}
	writeCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 5*time.Second)
	defer cancel()
	count, err = s.q.FinishNotificationDelivery(writeCtx, sqlc.FinishNotificationDeliveryParams{
		ID: row.ID, State: result.state, Detail: result.detail, DueAt: s.now().Add(result.wait).UnixMilli(),
	})
	if err != nil {
		slog.ErrorContext(ctx, "保存通知投递状态失败", "component", "notification", "delivery_id", row.ID, "channel_id", row.ChannelID,
			"state", result.state, "code", "StorageError")
		return true, err
	}
	if count != 1 {
		slog.WarnContext(ctx, "通知投递状态已变化", "component", "notification", "delivery_id", row.ID, "channel_id", row.ChannelID,
			"state", result.state, "code", "Conflict")
		return true, nil
	}
	level, message := slog.LevelDebug, "通知投递状态已更新"
	switch result.state {
	case "accepted":
		level, message = slog.LevelInfo, "通知平台已接受请求"
	case "failed":
		level, message = slog.LevelWarn, "通知发送失败"
	case "pending":
		level, message = slog.LevelWarn, "通知发送待重试"
	case "unknown":
		level, message = slog.LevelWarn, "通知发送结果未知"
	case "cancelled":
		message = "通知投递已取消"
	}
	slog.Log(ctx, level, message, "component", "notification", "delivery_id", row.ID, "channel_id", row.ChannelID,
		"platform", channel.Platform, "attempt", row.Attempts+1, "state", result.state, "code", result.detail,
		"duration_ms", time.Since(startedAt).Milliseconds())
	if result.state == "failed" || result.state == "unknown" {
		s.emitDeliveryFailureAlert(writeCtx, channel, result.state, result.detail)
	}
	return true, nil
}

func (s *Service) secret(ref string) (connectionSecret, error) {
	var secret connectionSecret
	raw, err := s.credentials.Get(ref)
	if err != nil || json.Unmarshal([]byte(raw), &secret) != nil {
		return secret, errors.New("通知凭据不可用")
	}
	return secret, nil
}

func flag(value bool) int64 {
	if value {
		return 1
	}
	return 0
}

func checkWrite(rows int64, err error) error {
	if err != nil {
		return errors.New("保存通知设置失败")
	}
	if rows != 1 {
		return errors.New("配置已改变，请重新载入后编辑")
	}
	return nil
}

func parts(text string, size int) []string {
	runes := []rune(text)
	if len(runes) == 0 {
		return []string{""}
	}
	var out []string
	for len(runes) > 0 {
		n := min(len(runes), size)
		out = append(out, string(runes[:n]))
		runes = runes[n:]
	}
	return out
}

func deliveriesFor(source, key string, revision int64, targets []string, messages []Message, now time.Time) []sqlc.CreateNotificationDeliveryParams {
	var deliveries []sqlc.CreateNotificationDeliveryParams
	for _, target := range targets {
		for index, message := range messages {
			for part, body := range parts(message.Text, 700) {
				item := message
				item.Text = body
				if part > 0 {
					item.Image = ""
				}
				payload, _ := json.Marshal(item)
				sum := sha256.Sum256([]byte(fmt.Sprintf("%s:%s:%s:%d:%d", source, key, target, index, part)))
				deliveries = append(deliveries, sqlc.CreateNotificationDeliveryParams{
					ID: fmt.Sprintf("%x", sum[:16]), ChannelID: target, SourceID: source, SourceRevision: revision,
					Payload: string(payload), DueAt: now.UnixMilli(), CreatedAt: now.UnixMilli(),
				})
			}
		}
	}
	return deliveries
}

type Recipient struct {
	ID       string `json:"id"`
	Target   string `json:"target"`
	Verified bool   `json:"verified"`
}

type Channel struct {
	ID         string      `json:"id"`
	Name       string      `json:"name"`
	Platform   string      `json:"platform"`
	Target     string      `json:"target"`
	Mode       string      `json:"mode"`
	Recipients []Recipient `json:"recipients"`
	Enabled    bool        `json:"enabled"`
	Verified   bool        `json:"verified"`
	Builtin    bool        `json:"builtin,omitempty"`
	Revision   int64       `json:"revision"`
}

type ChannelInput struct {
	Channel
	Targets     []string `json:"targets"`
	Address     string   `json:"address"`
	Signing     string   `json:"signing"`
	Context     string   `json:"context"`
	MediaAppID  string   `json:"media_app_id"`
	MediaSecret string   `json:"media_secret"`
}

func (s *Service) publicChannel(ctx context.Context, row sqlc.NotificationChannel) (Channel, error) {
	recipients, err := s.q.ListNotificationRecipients(ctx, row.ID)
	result := Channel{ID: row.ID, Name: row.Name, Platform: row.Platform, Target: row.Target, Mode: row.Mode,
		Enabled: row.Enabled != 0, Verified: row.Verified != 0, Revision: row.Revision, Recipients: make([]Recipient, 0, len(recipients))}
	for _, recipient := range recipients {
		result.Recipients = append(result.Recipients, Recipient{ID: recipient.ID, Target: recipient.Target, Verified: recipient.Verified != 0})
	}
	return result, err
}

func (s *Service) ListChannels(ctx context.Context) ([]Channel, error) {
	external, err := s.ListExternalChannels(ctx)
	if err != nil {
		return nil, err
	}
	result := make([]Channel, 0, len(external)+1)
	result = append(result, builtinInboxChannel())
	result = append(result, external...)
	return result, nil
}

func (s *Service) ListExternalChannels(ctx context.Context) ([]Channel, error) {
	rows, err := s.q.ListNotificationChannels(ctx)
	if err != nil {
		return nil, err
	}
	result := make([]Channel, 0, len(rows))
	for _, row := range rows {
		channel, err := s.publicChannel(ctx, row)
		if err != nil {
			return nil, err
		}
		result = append(result, channel)
	}
	return result, nil
}

func (s *Service) SaveChannel(ctx context.Context, input ChannelInput) (Channel, error) {
	if isBuiltinChannel(input.ID) || input.Platform == "inbox" {
		return Channel{}, errors.New("内置通知中心渠道不可修改")
	}
	s.configMu.Lock()
	defer s.configMu.Unlock()
	name := strings.TrimSpace(input.Name)
	if name == "" || len(name) > 200 || len(input.Address) > 2048 || len(input.Signing) > 512 || len(input.Context) > 4096 || len(input.Target) > 300 || len(input.MediaAppID) > 256 || len(input.MediaSecret) > 512 || (input.MediaAppID == "") != (input.MediaSecret == "") {
		return Channel{}, errors.New("通知渠道配置无效")
	}
	channel := input.Channel
	input.Address = strings.TrimSpace(input.Address)
	targets := input.Targets
	old := sqlc.NotificationChannel{}
	secret := connectionSecret{Address: input.Address, Signing: input.Signing, Context: input.Context, MediaAppID: input.MediaAppID, MediaSecret: input.MediaSecret}
	if channel.ID != "" {
		var err error
		old, err = s.q.GetNotificationChannel(ctx, channel.ID)
		if err != nil || old.CredentialRef == "" || old.Revision != channel.Revision {
			return Channel{}, errors.New("渠道配置已变化")
		}
		if old.Platform != channel.Platform || old.Mode != channel.Mode || old.Target != channel.Target {
			return Channel{}, errors.New("更换连接类型请创建新渠道")
		}
		previous, err := s.secret(old.CredentialRef)
		if input.Address == "" {
			if err != nil {
				return Channel{}, err
			}
			secret = previous
			if input.MediaAppID != "" {
				secret.MediaAppID, secret.MediaSecret = input.MediaAppID, input.MediaSecret
			}
		} else if isWebhook(channel.Platform, channel.Mode) && (err != nil || previous.Address != input.Address) {
			return Channel{}, errors.New("更换 Webhook 时请创建新渠道")
		}
		if targets == nil {
			existing, err := s.q.ListNotificationRecipients(ctx, old.ID)
			if err != nil {
				return Channel{}, err
			}
			targets = make([]string, 0, len(existing))
			for _, recipient := range existing {
				targets = append(targets, recipient.Target)
			}
		}
	} else {
		channel.ID = rand.Text()
		if targets == nil {
			targets = []string{input.Target}
		}
	}
	targets, err := s.checkRecipients(ctx, channel, secret, targets)
	if err != nil {
		return Channel{}, err
	}
	ref := old.CredentialRef
	reset := ref == "" || input.Address != "" || input.MediaAppID != ""
	if reset {
		ref = "notification:" + rand.Text()
		data, _ := json.Marshal(secret)
		if err := s.credentials.Set(ref, string(data)); err != nil {
			return Channel{}, errors.New("系统凭据存储不可用")
		}
	}
	err = s.store.SaveNotificationChannel(ctx, sqlc.NotificationChannel{
		ID: channel.ID, Name: name, Platform: channel.Platform, Mode: channel.Mode, Target: channel.Target,
		CredentialRef: ref, Enabled: flag(channel.Enabled), Revision: old.Revision,
	}, targets, reset)
	if err != nil {
		if reset {
			_ = s.credentials.Delete(ref)
		}
		return Channel{}, errors.New("保存通知渠道失败")
	}
	if reset && old.CredentialRef != "" {
		_ = s.credentials.Delete(old.CredentialRef)
	}
	row, err := s.q.GetNotificationChannel(ctx, channel.ID)
	if err != nil {
		return Channel{}, err
	}
	s.Wake()
	return s.publicChannel(ctx, row)
}

func (s *Service) TestChannel(ctx context.Context, id string) error {
	if isBuiltinChannel(id) {
		return errors.New("内置通知中心无需测试连接")
	}
	recipients, err := s.q.ListNotificationRecipients(ctx, id)
	if err != nil || len(recipients) == 0 {
		return errors.New("请先配置收件目标")
	}
	var results []error
	for _, recipient := range recipients {
		if err := s.testRecipient(ctx, id, recipient.ID); err != nil {
			results = append(results, err)
		}
	}
	return errors.Join(results...)
}

func (s *Service) testRecipient(ctx context.Context, channelID, recipientID string) error {
	if isBuiltinChannel(channelID) {
		return errors.New("内置通知中心无需验证收件目标")
	}
	channel, err := s.q.GetNotificationChannel(ctx, channelID)
	if err != nil || channel.CredentialRef == "" {
		return errors.New("找不到通知渠道")
	}
	recipient, err := s.q.GetNotificationRecipient(ctx, recipientID)
	if err != nil || recipient.ChannelID != channelID {
		return errors.New("收件目标不在白名单中")
	}
	result := s.sendRecipient(ctx, channel, recipient.Target, rand.Text(), Message{Title: "折栈通知测试"})
	if result.state != "accepted" {
		return fmt.Errorf("收件目标 %s 未确认接收：%s", recipient.Target, result.detail)
	}
	return s.store.VerifyNotificationRecipient(ctx, channelID, sqlc.VerifyNotificationRecipientParams{ID: recipientID, Revision: channel.Revision})
}

func (s *Service) validTargets(ctx context.Context, ids []string) error {
	if len(ids) == 0 || len(ids) > 20 {
		return errors.New("请选择通知渠道，最多 20 个")
	}
	seen := map[string]bool{}
	for _, id := range ids {
		if seen[id] {
			return errors.New("请选择已启用且完成测试的不同通知渠道")
		}
		if isBuiltinChannel(id) {
			seen[id] = true
			continue
		}
		row, err := s.q.GetNotificationChannel(ctx, id)
		if err != nil || row.Enabled == 0 || row.Verified == 0 {
			return errors.New("请选择已启用且完成测试的不同通知渠道")
		}
		seen[id] = true
	}
	return nil
}

func (s *Service) validExternalTargets(ctx context.Context, ids []string) error {
	if len(ids) == 0 || len(ids) > 20 {
		return errors.New("请选择外部通知渠道，最多 20 个")
	}
	seen := map[string]bool{}
	for _, id := range ids {
		if isBuiltinChannel(id) || seen[id] {
			return errors.New("请选择已启用且完成测试的不同外部通知渠道")
		}
		row, err := s.q.GetNotificationChannel(ctx, id)
		if err != nil || row.Enabled == 0 || row.Verified == 0 {
			return errors.New("请选择已启用且完成测试的不同外部通知渠道")
		}
		seen[id] = true
	}
	return nil
}

type Rule struct {
	ID          string   `json:"id"`
	Name        string   `json:"name"`
	Mode        string   `json:"mode"`
	Categories  []string `json:"categories"`
	Channels    []string `json:"channels"`
	Body        bool     `json:"body"`
	Image       bool     `json:"image"`
	Timezone    string   `json:"timezone"`
	SendAt      string   `json:"send_at"`
	WindowStart string   `json:"window_start"`
	WindowEnd   string   `json:"window_end"`
	Enabled     bool     `json:"enabled"`
	Revision    int64    `json:"revision"`
	NextAt      int64    `json:"next_at"`
}

func ruleView(row sqlc.NotificationRule) (Rule, error) {
	var result Rule
	err := json.Unmarshal([]byte(row.Configuration), &result)
	result.ID, result.Enabled, result.Revision, result.NextAt = row.ID, row.Enabled != 0, row.Revision, row.NextAt
	return result, err
}

func sameRuleBehavior(left, right Rule) bool {
	return left.Enabled == right.Enabled && left.Mode == right.Mode && left.Body == right.Body && left.Image == right.Image &&
		left.Timezone == right.Timezone && left.SendAt == right.SendAt && left.WindowStart == right.WindowStart && left.WindowEnd == right.WindowEnd &&
		slices.Equal(left.Categories, right.Categories) && slices.Equal(left.Channels, right.Channels)
}

func (s *Service) ListRules(ctx context.Context) ([]Rule, error) {
	rows, err := s.q.ListNotificationRules(ctx)
	if err != nil {
		return nil, err
	}
	result := make([]Rule, 0, len(rows))
	for _, row := range rows {
		item, err := ruleView(row)
		if err != nil {
			return nil, err
		}
		result = append(result, item)
	}
	return result, nil
}

func (s *Service) SaveRule(ctx context.Context, rule Rule) (Rule, error) {
	rule.Name = strings.TrimSpace(rule.Name)
	if rule.Name == "" || len(rule.Name) > 200 || len(rule.Categories) > 100 || (rule.Mode != "instant" && rule.Mode != "daily") {
		return Rule{}, errors.New("推送规则配置无效")
	}
	if rule.Enabled {
		if err := s.validTargets(ctx, rule.Channels); err != nil {
			return Rule{}, err
		}
	}
	nextAt := int64(0)
	if rule.Mode == "daily" {
		cal := schedule.Calendar{Kind: "daily", Timezone: rule.Timezone, LocalTime: rule.SendAt}
		if !cal.Valid() {
			return Rule{}, errors.New("请选择有效的发送时间和时区")
		}
		next := cal.Next(s.now())
		_, _, err := ruleWindow(rule, next)
		if err != nil {
			return Rule{}, err
		}
		nextAt = next.UnixMilli()
	}
	cursor, err := s.q.NotificationCursor(ctx)
	if err != nil {
		return Rule{}, err
	}
	if rule.ID == "" {
		rule.ID = rand.Text()
		data, _ := json.Marshal(rule)
		err = s.q.CreateNotificationRule(ctx, sqlc.CreateNotificationRuleParams{
			ID: rule.ID, Configuration: string(data), Enabled: flag(rule.Enabled), EventCursor: cursor, NextAt: nextAt,
		})
	} else {
		previous, err := s.q.GetNotificationRule(ctx, rule.ID)
		if errors.Is(err, sql.ErrNoRows) {
			return Rule{}, errors.New("配置已改变，请重新载入后编辑")
		}
		if err != nil {
			slog.ErrorContext(ctx, "读取待更新的推送规则失败", "component", "notification", "rule_id", rule.ID, "error", err)
			return Rule{}, errors.New("保存通知设置失败")
		}
		oldRule, err := ruleView(previous)
		if err != nil {
			slog.ErrorContext(ctx, "读取推送规则配置失败", "component", "notification", "rule_id", rule.ID, "code", "InvalidStoredConfiguration")
			return Rule{}, errors.New("保存通知设置失败")
		}
		data, _ := json.Marshal(rule)
		if err := s.store.UpdateNotificationRule(ctx, sqlc.UpdateNotificationRuleParams{
			ID: rule.ID, Revision: rule.Revision, Configuration: string(data), Enabled: flag(rule.Enabled), EventCursor: cursor, NextAt: nextAt,
		}, rule.Enabled && sameRuleBehavior(oldRule, rule)); err != nil {
			if errors.Is(err, database.ErrConflict) {
				return Rule{}, errors.New("配置已改变，请重新载入后编辑")
			}
			slog.ErrorContext(ctx, "保存推送规则失败", "component", "notification", "rule_id", rule.ID, "error", err)
			return Rule{}, errors.New("保存通知设置失败")
		}
	}
	if err != nil {
		return Rule{}, err
	}
	s.Wake()
	row, err := s.q.GetNotificationRule(ctx, rule.ID)
	if err != nil {
		return Rule{}, err
	}
	slog.InfoContext(ctx, "已保存文章推送规则", "component", "notification", "rule_id", row.ID, "revision", row.Revision, "enabled", row.Enabled != 0)
	return ruleView(row)
}

func (s *Service) categoryParents(ctx context.Context) (map[string]string, error) {
	rows, err := s.q.ListCategories(ctx)
	result := map[string]string{}
	for _, row := range rows {
		result[row.ID] = row.ParentID.String
	}
	return result, err
}

func matchesCategories(categories, expected []string, parents map[string]string) bool {
	if len(expected) == 0 {
		return true
	}
	for _, category := range categories {
		for depth := 0; category != "" && depth <= len(parents); depth++ {
			if slices.Contains(expected, category) {
				return true
			}
			category = parents[category]
		}
	}
	return false
}

func (s *Service) deleteChannel(ctx context.Context, id string, revision int64) error {
	if isBuiltinChannel(id) {
		return errors.New("内置通知中心渠道不可删除")
	}
	s.configMu.Lock()
	defer s.configMu.Unlock()
	row, err := s.q.GetNotificationChannel(ctx, id)
	if err != nil || row.Revision != revision {
		return errors.New("渠道配置已变化")
	}
	if err := checkWrite(s.q.DeleteNotificationChannel(ctx, sqlc.DeleteNotificationChannelParams{ID: id, Revision: revision})); err != nil {
		return err
	}
	_ = s.credentials.Delete(row.CredentialRef)
	s.Wake()
	return nil
}
