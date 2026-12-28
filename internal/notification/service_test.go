package notification

import (
	"bytes"
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/coolerks/Fealdhord/internal/ai"
	"github.com/coolerks/Fealdhord/internal/database"
	"github.com/coolerks/Fealdhord/internal/database/sqlc"
	"github.com/coolerks/Fealdhord/internal/schedule"
)

type testCredentials map[string]string

func (s testCredentials) Get(ref string) (string, error) { return s[ref], nil }
func (s testCredentials) Set(ref, value string) error    { s[ref] = value; return nil }
func (s testCredentials) Delete(ref string) error        { delete(s, ref); return nil }

type sender func(*http.Request) (*http.Response, error)

func (f sender) RoundTrip(r *http.Request) (*http.Response, error) { return f(r) }

func newTestNotification(t *testing.T) (*Service, *time.Time) {
	t.Helper()
	store, err := database.Open(t.Context(), filepath.Join(t.TempDir(), "db.sqlite"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = store.Close() })
	at := time.Date(2026, 11, 21, 9, 0, 0, 0, time.UTC)
	service := New(store, testCredentials{}, nil)
	service.now = func() time.Time { return at }
	return service, &at
}

func response(code int, body string) *http.Response {
	return &http.Response{StatusCode: code, Body: io.NopCloser(strings.NewReader(body)), Header: make(http.Header)}
}

func setupChannels(t *testing.T, s *Service) []string {
	t.Helper()
	var ids []string
	for _, input := range []ChannelInput{
		{Channel: Channel{Name: "Slack", Platform: "slack", Enabled: true}, Address: "https://hooks.slack.com/services/T/B/secret"},
		{Channel: Channel{Name: "Telegram", Platform: "telegram", Target: "1234", Enabled: true}, Address: "1234:secret"},
	} {
		channel, err := s.SaveChannel(t.Context(), input)
		if err != nil {
			t.Fatal(err)
		}
		if err := s.TestChannel(t.Context(), channel.ID); err != nil {
			t.Fatal(err)
		}
		ids = append(ids, channel.ID)
	}
	return ids
}

func TestNewArticleFanoutPersistsAndDoesNotRepeat(t *testing.T) {
	s, at := newTestNotification(t)
	ctx := t.Context()
	rejectSlack := false
	var payloads []string
	s.transport.client.Transport = sender(func(r *http.Request) (*http.Response, error) {
		data, _ := io.ReadAll(r.Body)
		payloads = append(payloads, string(data))
		if r.URL.Hostname() == "hooks.slack.com" {
			if rejectSlack {
				return response(403, "denied"), nil
			}
			return response(200, "ok"), nil
		}
		return response(200, `{"ok":true}`), nil
	})
	targets := setupChannels(t, s)
	rejectSlack = true
	if _, err := s.SaveRule(ctx, Rule{Name: "逐条", Mode: "instant", Channels: targets, Enabled: true, Body: true}); err != nil {
		t.Fatal(err)
	}
	feed := database.SubscriptionInput{Title: "RSS", URL: "https://example.com/feed"}
	id, err := s.store.AddSubscription(ctx, feed, []database.ArticleInput{{GUID: "old", Title: "初次订阅历史"}}, database.FeedCheck{At: at.UnixMilli()})
	if err != nil {
		t.Fatal(err)
	}
	fresh := database.ArticleInput{GUID: "fresh", Title: "新文章", URL: "https://example.com/fresh", Text: "正文"}
	*at = at.Add(time.Minute)
	if _, err := s.store.CommitFeed(ctx, id, feed.URL, []database.ArticleInput{fresh}, database.FeedCheck{At: at.UnixMilli()}); err != nil {
		t.Fatal(err)
	}
	fresh.Title = "更新标题"
	if _, err := s.store.CommitFeed(ctx, id, feed.URL, []database.ArticleInput{fresh}, database.FeedCheck{At: at.UnixMilli()}); err != nil {
		t.Fatal(err)
	}
	if err := s.processRules(ctx); err != nil {
		t.Fatal(err)
	}
	// 新服务实例只读持久队列。重复扫描不重建已经记录的投递。
	reopened := New(s.store, s.credentials, nil)
	reopened.now, reopened.transport = s.now, s.transport
	if err := reopened.processRules(ctx); err != nil {
		t.Fatal(err)
	}
	for range 2 {
		if delivered, err := reopened.deliver(ctx); !delivered || err != nil {
			t.Fatalf("deliver = %t, %v", delivered, err)
		}
	}
	if delivered, err := reopened.deliver(ctx); delivered || err != nil {
		t.Fatalf("extra delivery = %t, %v", delivered, err)
	}
	rows, err := s.q.ListNotificationDeliveries(ctx)
	if err != nil || len(rows) != 2 {
		t.Fatalf("deliveries: %+v %v", rows, err)
	}
	states := map[string]string{}
	for _, row := range rows {
		states[row.ChannelID] = row.State
	}
	if states[targets[0]] != "failed" || states[targets[1]] != "accepted" {
		t.Fatal(states)
	}
	if len(payloads) != 4 || !strings.Contains(strings.Join(payloads, ""), "正文") || strings.Contains(strings.Join(payloads, ""), "初次订阅历史") {
		t.Fatal(payloads)
	}
}

func TestScheduledRunRecoveryAndDigestBoundaries(t *testing.T) {
	s, at := newTestNotification(t)
	ctx := t.Context()
	var notices []LocalNotice
	s.SetLocalNotice(func(n LocalNotice) { notices = append(notices, n) })
	s.SetChatRunner(func(_ context.Context, req ScheduledChatRequest) (ScheduledChatResult, error) {
		return ScheduledChatResult{Status: "complete", ReplyText: req.Prompt}, nil
	})
	task, err := s.SaveTask(ctx, Task{Name: "提醒", Text: "喝水", NotifyEnabled: true, Enabled: true, Calendar: schedule.Calendar{
		Kind: "once", Timezone: "UTC", OnceAt: at.Add(time.Minute).Format(time.RFC3339),
	}})
	if err != nil {
		t.Fatal(err)
	}
	if err = s.store.ClaimNotificationTask(ctx, sqlc.ClaimScheduledTaskParams{
		ID: task.ID, Revision: task.Revision, NextAt_2: task.NextAt,
	}, "", ""); err != nil {
		t.Fatal(err)
	}
	if err = s.q.RecoverScheduledRuns(ctx); err != nil {
		t.Fatal(err)
	}
	*at = at.Add(4 * time.Hour)
	if err = s.recoverTasks(ctx); err != nil {
		t.Fatal(err)
	}
	if err = s.processTasks(ctx); err != nil {
		t.Fatal(err)
	}
	rows, err := s.q.ListScheduledRuns(ctx, task.ID)
	if err != nil || len(rows) != 1 || rows[0].State != "complete" || len(notices) != 1 {
		t.Fatalf("runs=%+v notices=%+v err=%v", rows, notices, err)
	}
	inboxItems, err := s.ListInbox(ctx, "unread", 20)
	if err != nil || len(inboxItems) != 1 || inboxItems[0].Title != "提醒" || inboxItems[0].Source != "scheduled_task" {
		t.Fatalf("inbox scheduled notice: %+v %v", inboxItems, err)
	}
	if _, err := s.MarkInboxRead(ctx, inboxItems[0].ID); err != nil {
		t.Fatal(err)
	}
	if unread, err := s.ListInbox(ctx, "unread", 20); err != nil || len(unread) != 0 {
		t.Fatalf("inbox notice was not marked read: %+v %v", unread, err)
	}
	rule := Rule{Timezone: "UTC", SendAt: "08:00", WindowStart: "20:00", WindowEnd: "07:00"}
	cal := schedule.Calendar{Timezone: "UTC", Kind: "daily", LocalTime: "08:00"}
	beforeReopen := time.Date(2026, 11, 20, 21, 0, 0, 0, time.UTC)
	if err = s.q.TouchNotificationRuntime(ctx, beforeReopen.UnixMilli()); err != nil {
		t.Fatal(err)
	}
	if err = s.Prepare(context.Background()); err != nil {
		t.Fatal(err)
	}
	published := beforeReopen.Add(time.Hour)
	atWindow := digestOccurrence(rule, cal, sqlc.ListNotificationEventsRow{
		DiscoveredAt: at.UnixMilli(), OfflineSince: beforeReopen.UnixMilli(), ResumedAt: at.UnixMilli(),
		PublishedAt: sql.NullInt64{Int64: published.UnixMilli(), Valid: true},
	}, true)
	if got := atWindow.UTC().Format(time.RFC3339); got != "2026-11-21T08:00:00Z" {
		t.Fatalf("补发窗口=%s", got)
	}
}

func TestScheduledRunExposesFailureCodeInHistoryAndLog(t *testing.T) {
	for _, tc := range []struct {
		name, code string
		result     ScheduledChatResult
		err        error
	}{
		{name: "start", code: "ConfigurationError", err: &ai.ModelError{Code: "ConfigurationError"}},
		{name: "reply", code: "AuthenticationError", result: ScheduledChatResult{Status: "failed", ErrorCode: "AuthenticationError"}},
		{name: "unknown", code: "ExecutionError", err: errors.New("private upstream details")},
	} {
		t.Run(tc.name, func(t *testing.T) {
			s, at := newTestNotification(t)
			ctx := t.Context()
			var logs bytes.Buffer
			previous := slog.Default()
			slog.SetDefault(slog.New(slog.NewJSONHandler(&logs, nil)))
			t.Cleanup(func() { slog.SetDefault(previous) })
			s.SetChatRunner(func(context.Context, ScheduledChatRequest) (ScheduledChatResult, error) {
				return tc.result, tc.err
			})
			task, err := s.SaveTask(ctx, Task{
				Name: "测试任务", Text: "私有任务内容", Enabled: true,
				Calendar: schedule.Calendar{Kind: "once", Timezone: "UTC", OnceAt: at.Add(time.Minute).Format(time.RFC3339)},
			})
			if err != nil {
				t.Fatal(err)
			}
			*at = at.Add(2 * time.Minute)
			if err := s.processTasks(ctx); err != nil {
				t.Fatal(err)
			}
			sessions, err := s.ListTaskSessions(ctx, task.ID)
			if err != nil || len(sessions) != 1 || sessions[0].LatestState != "failed" || sessions[0].Preview != tc.code {
				t.Fatalf("sessions=%+v error=%v", sessions, err)
			}
			log := logs.String()
			if !strings.Contains(log, `"code":"`+tc.code+`"`) || strings.Contains(log, "private upstream details") || strings.Contains(log, task.Text) {
				t.Fatalf("log=%s", log)
			}
		})
	}
}

func TestUnknownSubmissionIsNotRetriedAfterRestart(t *testing.T) {
	s, _ := newTestNotification(t)
	ctx := t.Context()
	s.transport.client.Transport = sender(func(r *http.Request) (*http.Response, error) {
		if r.URL.Hostname() == "hooks.slack.com" {
			return response(200, "ok"), nil
		}
		return response(200, `{"ok":true}`), nil
	})
	targets := setupChannels(t, s)
	if err := s.Send(ctx, targets[:1], Message{Title: "测试"}); err != nil {
		t.Fatal(err)
	}
	pending, err := s.q.NextNotificationDelivery(ctx, s.now().UnixMilli())
	if err != nil {
		t.Fatal(err)
	}
	if _, err = s.q.BeginNotificationDelivery(ctx, pending.ID); err != nil {
		t.Fatal(err)
	}
	if err = s.q.RecoverNotificationDeliveries(ctx); err != nil {
		t.Fatal(err)
	}
	if delivered, err := s.deliver(ctx); delivered || err != nil {
		t.Fatalf("%t %v", delivered, err)
	}
	history, err := s.q.ListNotificationDeliveries(ctx)
	if err != nil || len(history) != 1 || history[0].State != "unknown" {
		t.Fatalf("%+v %v", history, err)
	}
}

func TestLateCategoryMatchDoesNotRepeatDelivery(t *testing.T) {
	s, at := newTestNotification(t)
	ctx := t.Context()
	s.transport.client.Transport = sender(func(r *http.Request) (*http.Response, error) {
		if r.URL.Hostname() == "hooks.slack.com" {
			return response(200, "ok"), nil
		}
		return response(200, `{"ok":true}`), nil
	})
	targets := setupChannels(t, s)
	parent, err := s.store.CreateCategory(ctx, "科技", "")
	if err != nil {
		t.Fatal(err)
	}
	child, err := s.store.CreateCategory(ctx, "开发", parent)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := s.SaveRule(ctx, Rule{Name: "科技", Mode: "instant", Categories: []string{parent, child}, Channels: targets[:1], Enabled: true}); err != nil {
		t.Fatal(err)
	}
	feed := database.SubscriptionInput{Title: "RSS", URL: "https://example.com/feed"}
	id, err := s.store.AddSubscription(ctx, feed, nil, database.FeedCheck{At: at.UnixMilli()})
	if err != nil {
		t.Fatal(err)
	}
	*at = at.Add(time.Minute)
	if _, err := s.store.CommitFeed(ctx, id, feed.URL, []database.ArticleInput{{GUID: "new", Title: "新文章"}}, database.FeedCheck{At: at.UnixMilli()}); err != nil {
		t.Fatal(err)
	}
	if err := s.processRules(ctx); err != nil {
		t.Fatal(err)
	}
	if rows, err := s.q.ListNotificationDeliveries(ctx); err != nil || len(rows) != 0 {
		t.Fatalf("unexpected initial deliveries: %+v, %v", rows, err)
	}
	if err := s.store.SetFeedCategories(ctx, id, []string{child}, true); err != nil {
		t.Fatal(err)
	}
	for range 2 {
		if err := s.processRules(ctx); err != nil {
			t.Fatal(err)
		}
	}
	if rows, err := s.q.ListNotificationDeliveries(ctx); err != nil || len(rows) != 1 {
		t.Fatalf("expected one late match: %+v, %v", rows, err)
	}
}

func TestDeliveryLogsDistinguishAcceptanceUnknownAndStateConflict(t *testing.T) {
	s, _ := newTestNotification(t)
	ctx := t.Context()
	fail := false
	recoverWhileSending := false
	s.transport.client.Transport = sender(func(r *http.Request) (*http.Response, error) {
		if recoverWhileSending {
			if err := s.q.RecoverNotificationDeliveries(ctx); err != nil {
				t.Fatal(err)
			}
		}
		if fail {
			return nil, errors.New("fixture-private-transport-error")
		}
		if r.URL.Hostname() == "hooks.slack.com" {
			return response(200, "ok"), nil
		}
		return response(200, `{"ok":true}`), nil
	})
	targets := setupChannels(t, s)
	var logs bytes.Buffer
	previous := slog.Default()
	slog.SetDefault(slog.New(slog.NewJSONHandler(&logs, nil)))
	t.Cleanup(func() { slog.SetDefault(previous) })
	send := func() {
		t.Helper()
		if err := s.Send(ctx, []string{targets[0]}, Message{Title: "fixture-private-notification"}); err != nil {
			t.Fatal(err)
		}
		if ok, err := s.deliver(ctx); !ok || err != nil {
			t.Fatalf("deliver = %t, %v", ok, err)
		}
	}
	send()
	fail = true
	send()
	fail = false
	recoverWhileSending = true
	send()

	if strings.Contains(logs.String(), "fixture-private") {
		t.Fatal("日志暴露了私有消息或传输错误")
	}
	var deliveries []map[string]any
	alerts := 0
	for _, line := range strings.Split(strings.TrimSpace(logs.String()), "\n") {
		var entry map[string]any
		if err := json.Unmarshal([]byte(line), &entry); err != nil {
			t.Fatal(err)
		}
		if entry["component"] == "notification" && entry["source"] == "delivery" && entry["kind"] == "delivery_unknown" {
			if id, _ := entry["inbox_id"].(string); id == "" {
				t.Fatal("未知结果告警缺少收件箱记录 ID")
			}
			alerts++
			continue
		}
		if id, _ := entry["delivery_id"].(string); id != "" {
			deliveries = append(deliveries, entry)
		}
	}
	if len(deliveries) != 3 || alerts != 1 {
		t.Fatalf("应记录三次投递和一次未知结果告警，实际为 %d 和 %d", len(deliveries), alerts)
	}
	for i, want := range []struct{ level, state, code string }{
		{"INFO", "accepted", ""}, {"WARN", "unknown", "response_unknown"}, {"WARN", "accepted", "Conflict"},
	} {
		entry := deliveries[i]
		if entry["level"] != want.level || entry["state"] != want.state || entry["code"] != want.code ||
			entry["component"] != "notification" {
			t.Fatalf("投递日志状态或字段不正确: %v", entry)
		}
	}
	rows, err := s.q.ListNotificationDeliveries(ctx)
	if err != nil || len(rows) != 3 {
		t.Fatalf("持久化结果缺失: %+v %v", rows, err)
	}
	counts := map[string]int{}
	for _, row := range rows {
		counts[row.State]++
	}
	if counts["accepted"] != 1 || counts["unknown"] != 2 {
		t.Fatalf("结果未知记录被覆盖: %+v", counts)
	}
}

func TestRenamePreservesPendingAndQueuedDigest(t *testing.T) {
	s, at := newTestNotification(t)
	ctx := t.Context()
	s.transport.client.Transport = sender(func(r *http.Request) (*http.Response, error) {
		if r.URL.Hostname() == "hooks.slack.com" {
			return response(200, "ok"), nil
		}
		return response(200, `{"ok":true}`), nil
	})
	rule, err := s.SaveRule(ctx, Rule{Name: "before", Mode: "daily", Timezone: "UTC", SendAt: "18:00", WindowStart: "08:00", WindowEnd: "18:00", Channels: setupChannels(t, s), Enabled: true})
	if err != nil {
		t.Fatal(err)
	}
	sub := database.SubscriptionInput{Title: "RSS", URL: "https://example.test/feed"}
	id, err := s.store.AddSubscription(ctx, sub, []database.ArticleInput{{GUID: "old", Title: "old"}}, database.FeedCheck{At: at.UnixMilli()})
	if err != nil {
		t.Fatal(err)
	}
	*at = at.Add(time.Minute)
	if _, err = s.store.CommitFeed(ctx, id, sub.URL, []database.ArticleInput{{GUID: "fresh", Title: "fresh"}}, database.FeedCheck{At: at.UnixMilli()}); err != nil {
		t.Fatal(err)
	}
	if err := s.processRules(ctx); err != nil {
		t.Fatal(err)
	}
	old, err := s.q.GetNotificationRule(ctx, rule.ID)
	if err != nil {
		t.Fatal(err)
	}
	due := at.Add(9 * time.Hour)
	params := sqlc.DueNotificationDigestParams{RuleID: rule.ID, RuleRevision: old.Revision, Occurrence: due.UnixMilli()}
	before, err := s.q.DueNotificationDigest(ctx, params)
	if err != nil || len(before) != 1 {
		t.Fatalf("expected one pending item, got %d, %v", len(before), err)
	}
	rule.Name = "after"
	renamed, err := s.SaveRule(ctx, rule)
	if err != nil {
		t.Fatal(err)
	}
	*at = due
	if err := s.processRules(ctx); err != nil {
		t.Fatal(err)
	}
	current, err := s.q.GetNotificationRule(ctx, rule.ID)
	if err != nil {
		t.Fatal(err)
	}
	rows, err := s.q.ListNotificationDeliveries(ctx)
	if err != nil || len(rows) != len(rule.Channels) || current.EventCursor != old.EventCursor {
		t.Fatalf("renamed digest deliveries=%d, cursor=%d err=%v", len(rows), current.EventCursor, err)
	}
	// A second rename preserves already queued deliveries as well.
	renamed.Name = "latest"
	if _, err := s.SaveRule(ctx, renamed); err != nil {
		t.Fatal(err)
	}
	for range rule.Channels {
		if delivered, err := s.deliver(ctx); !delivered || err != nil {
			t.Fatalf("deliver=%v %v", delivered, err)
		}
	}
	rows, err = s.q.ListNotificationDeliveries(ctx)
	if err != nil || len(rows) != len(rule.Channels) {
		t.Fatalf("deliveries=%d %v", len(rows), err)
	}
	for _, row := range rows {
		if row.State != "accepted" {
			t.Fatalf("delivery cancelled after rename: %+v", row)
		}
	}
}
