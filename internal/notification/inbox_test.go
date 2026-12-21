package notification

import (
	"fmt"
	"net/http"
	"testing"
	"time"

	"github.com/coolerks/Fealdhord/internal/database"
	"github.com/coolerks/Fealdhord/internal/database/sqlc"
	"github.com/coolerks/Fealdhord/internal/schedule"
)

func TestBuiltinInboxChannelAndRestrictions(t *testing.T) {
	s, _ := newTestNotification(t)
	ctx := t.Context()

	channels, err := s.ListChannels(ctx)
	if err != nil || len(channels) != 1 || channels[0].ID != BuiltinInboxChannelID || !channels[0].Builtin {
		t.Fatalf("expected builtin inbox channel first, got %+v err=%v", channels, err)
	}
	external, err := s.ListExternalChannels(ctx)
	if err != nil || len(external) != 0 {
		t.Fatalf("expected no external channels, got %+v err=%v", external, err)
	}
	if err := s.deleteChannel(ctx, BuiltinInboxChannelID, 0); err == nil {
		t.Fatal("expected deleting builtin channel to fail")
	}
	if err := s.TestChannel(ctx, BuiltinInboxChannelID); err == nil {
		t.Fatal("expected testing builtin channel to fail")
	}
	if err := s.Send(ctx, []string{BuiltinInboxChannelID}, Message{Title: "hi", Text: "body"}); err == nil {
		t.Fatal("expected manual Send to reject builtin inbox channel")
	}
}

func TestArticleRuleInboxBatchMerging(t *testing.T) {
	s, at := newTestNotification(t)
	ctx := t.Context()

	feed := database.SubscriptionInput{URL: "https://example.test/inbox-batch.xml", Title: "批次测试"}
	feedID, err := s.store.AddSubscription(ctx, feed, []database.ArticleInput{{GUID: "old", Title: "旧文"}}, database.FeedCheck{At: at.UnixMilli()})
	if err != nil {
		t.Fatal(err)
	}
	rule, err := s.SaveRule(ctx, Rule{
		Name:     "科技追踪",
		Mode:     "instant",
		Channels: []string{BuiltinInboxChannelID},
		Enabled:  true,
	})
	if err != nil {
		t.Fatal(err)
	}

	// 同一次刷新批次（105 篇，超过单次 100 条分页）应合并为 1 条通知卡片
	batchA := make([]database.ArticleInput, 0, 105)
	for i := range 105 {
		batchA = append(batchA, database.ArticleInput{
			GUID:  fmt.Sprintf("a-%d", i),
			Title: fmt.Sprintf("批次A文章 %d", i),
			URL:   fmt.Sprintf("https://example.test/a/%d", i),
		})
	}
	if _, err := s.store.CommitFeed(ctx, feedID, feed.URL, batchA, database.FeedCheck{At: at.UnixMilli(), RefreshBatchID: "op-batch-a"}); err != nil {
		t.Fatal(err)
	}
	// 另一刷新批次（2 篇）应形成第 2 条独立卡片
	*at = at.Add(time.Minute)
	batchB := []database.ArticleInput{
		{GUID: "b-1", Title: "批次B文章 1", URL: "https://example.test/b/1"},
		{GUID: "b-2", Title: "批次B文章 2", URL: "https://example.test/b/2"},
	}
	if _, err := s.store.CommitFeed(ctx, feedID, feed.URL, batchB, database.FeedCheck{At: at.UnixMilli(), RefreshBatchID: "op-batch-b"}); err != nil {
		t.Fatal(err)
	}

	if err := s.processRules(ctx); err != nil {
		t.Fatal(err)
	}

	items, err := s.ListInbox(ctx, "all", 20)
	if err != nil {
		t.Fatal(err)
	}
	if len(items) != 2 {
		t.Fatalf("expected 2 inbox cards (1 per refresh batch), got %d: %+v", len(items), items)
	}
	var gotA, gotB *InboxItem
	for i := range items {
		if items[i].Target.RuleID != rule.ID {
			t.Fatalf("unexpected rule_id %q", items[i].Target.RuleID)
		}
		if len(items[i].Target.Articles) == 105 {
			gotA = &items[i]
		} else if len(items[i].Target.Articles) == 2 {
			gotB = &items[i]
		}
	}
	if gotA == nil || gotB == nil {
		t.Fatalf("expected 105-article and 2-article merged items, got %+v", items)
	}
}

func TestInboxPendingAndReadSeparation(t *testing.T) {
	s, _ := newTestNotification(t)
	ctx := t.Context()

	pending, err := s.EmitInbox(ctx, InboxCreateInput{
		Source:      "ai",
		Kind:        "ai_approval",
		Severity:    "warning",
		Title:       "AI 助手等待确认",
		Body:        "有一项工具操作需要你的批准",
		ActionState: "pending",
		Sticky:      true,
		DedupeKey:   "approval:req-1",
	})
	if err != nil {
		t.Fatal(err)
	}
	normal, err := s.EmitInbox(ctx, InboxCreateInput{
		Source:   "ai",
		Kind:     "ai_reply_done",
		Severity: "info",
		Title:    "AI 助手已完成回复",
	})
	if err != nil {
		t.Fatal(err)
	}

	// 全部已读不能清除 pending 状态，也不能被清空已读删掉
	stats, err := s.MarkAllInboxRead(ctx)
	if err != nil || stats.UnreadCount != 0 || stats.PendingCount != 1 {
		t.Fatalf("after mark all read: stats=%+v err=%v", stats, err)
	}
	stats, err = s.ClearReadInbox(ctx)
	if err != nil || stats.TotalCount != 1 || stats.PendingCount != 1 {
		t.Fatalf("after clear read: stats=%+v err=%v", stats, err)
	}
	items, err := s.ListInbox(ctx, "pending", 20)
	if err != nil || len(items) != 1 || items[0].ID != pending.ID || items[0].ID == normal.ID {
		t.Fatalf("pending item should survive clear read: %+v err=%v", items, err)
	}

	// 业务处理完成后自动移出待处理
	stats, err = s.ResolveInboxByDedupeKey(ctx, "approval:req-1", "resolved")
	if err != nil || stats.PendingCount != 0 || stats.UnreadCount != 0 {
		t.Fatalf("after resolve: stats=%+v err=%v", stats, err)
	}
}

func TestExternalDeliveryFailureAlertAndLegacyMigration(t *testing.T) {
	s, at := newTestNotification(t)
	ctx := t.Context()
	s.transport.client = &http.Client{Transport: sender(func(req *http.Request) (*http.Response, error) {
		return response(http.StatusBadRequest, `{"errcode":1}`), nil
	})}

	// 1. 测试旧任务无外部渠道 + local_pending 迁移
	task, err := s.SaveTask(ctx, Task{
		Name:          "旧任务",
		Text:          "汇总",
		NotifyEnabled: true,
		Enabled:       true,
		Calendar:      schedule.Calendar{Kind: "once", Timezone: "UTC", OnceAt: at.Add(time.Hour).Format(time.RFC3339)},
	})
	if err != nil {
		t.Fatal(err)
	}
	if err := s.store.ClaimNotificationTask(ctx, sqlc.ClaimScheduledTaskParams{
		ID: task.ID, Revision: task.Revision, NextAt_2: task.NextAt,
	}, "sess-1", "{}"); err != nil {
		t.Fatal(err)
	}
	if err := s.store.CompleteNotificationTask(ctx, sqlc.FinishScheduledRunParams{
		TaskID: task.ID, Occurrence: task.NextAt, State: "complete", Result: "旧结果", LocalPending: 1,
	}, nil); err != nil {
		t.Fatal(err)
	}
	if err := s.MigrateLegacyLocalNotices(ctx); err != nil {
		t.Fatal(err)
	}
	migratedTask, err := s.GetTask(ctx, task.ID)
	if err != nil || len(migratedTask.Channels) != 1 || migratedTask.Channels[0] != BuiltinInboxChannelID {
		t.Fatalf("expected legacy task mapped to builtin inbox, got %+v err=%v", migratedTask, err)
	}
	if remaining, err := s.q.ListPendingLocalNotices(ctx); err != nil || len(remaining) != 0 {
		t.Fatalf("expected local_pending drained, got %+v err=%v", remaining, err)
	}
	migratedInbox, err := s.ListInbox(ctx, "unread", 20)
	if err != nil || len(migratedInbox) != 1 || migratedInbox[0].Title != "旧任务" || migratedInbox[0].Body != "旧结果" {
		t.Fatalf("expected 1 migrated legacy notice in inbox, got %+v err=%v", migratedInbox, err)
	}

	// 2. 测试外部渠道最终失败自动补一条告警，且连续同错 30 分钟内合并
	s.transport.client = &http.Client{Transport: sender(func(req *http.Request) (*http.Response, error) {
		return response(http.StatusOK, `ok`), nil
	})}
	ch, err := s.SaveChannel(ctx, ChannelInput{
		Channel: Channel{Name: "测试 Slack", Platform: "slack", Enabled: true},
		Address: "https://hooks.slack.com/services/T/B/secret",
	})
	if err != nil {
		t.Fatal(err)
	}
	if err := s.TestChannel(ctx, ch.ID); err != nil {
		t.Fatal(err)
	}
	s.transport.client = &http.Client{Transport: sender(func(req *http.Request) (*http.Response, error) {
		return response(http.StatusBadRequest, `{"errcode":310000}`), nil
	})}
	if err := s.Send(ctx, []string{ch.ID}, Message{Title: "失败消息1", Text: "body"}); err != nil {
		t.Fatal(err)
	}
	if err := s.Send(ctx, []string{ch.ID}, Message{Title: "失败消息2", Text: "body"}); err != nil {
		t.Fatal(err)
	}
	for range 5 {
		ok, err := s.deliver(ctx)
		if err != nil || !ok {
			break
		}
	}
	items, err := s.ListInbox(ctx, "all", 20)
	if err != nil {
		t.Fatal(err)
	}
	var alerts []InboxItem
	for _, it := range items {
		if it.Source == "delivery" {
			alerts = append(alerts, it)
		}
	}
	if len(alerts) != 1 || alerts[0].OccurrenceCount != 2 || !alerts[0].Sticky {
		t.Fatalf("expected 1 merged delivery alert with count=2, got %+v", alerts)
	}

	// 3. 测试备份恢复保护：历史标已读、待处理标失效
	if _, err := s.EmitInbox(ctx, InboxCreateInput{
		Source: "ai", Kind: "ai_approval", Title: "待审批", ActionState: "pending", Sticky: true,
	}); err != nil {
		t.Fatal(err)
	}
	if _, err := s.store.MarkRestoredState(ctx); err != nil {
		t.Fatal(err)
	}
	stats, err := s.GetInboxStats(ctx)
	if err != nil || stats.UnreadCount != 0 || stats.PendingCount != 0 {
		t.Fatalf("expected restored inbox all read and 0 pending, got %+v err=%v", stats, err)
	}
}

func TestRestoreSkipsOldEventsAndDeliversNewArticles(t *testing.T) {
	s, at := newTestNotification(t)
	ctx := t.Context()
	s.transport.client = &http.Client{Transport: sender(func(r *http.Request) (*http.Response, error) {
		if r.URL.Hostname() == "hooks.slack.com" {
			return response(200, "ok"), nil
		}
		return response(200, `{"ok":true}`), nil
	})}
	channel := setupChannels(t, s)[0]
	feed := database.SubscriptionInput{URL: "https://example.test/restore", Title: "恢复测试"}
	id, err := s.store.AddSubscription(ctx, feed, nil, database.FeedCheck{At: at.UnixMilli()})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := s.SaveRule(ctx, Rule{Name: "恢复测试", Mode: "instant", Channels: []string{channel}, Enabled: true}); err != nil {
		t.Fatal(err)
	}
	refresh := func(guid string) {
		t.Helper()
		*at = at.Add(time.Minute)
		if _, err := s.store.CommitFeed(ctx, id, feed.URL, []database.ArticleInput{{GUID: guid, Title: guid, URL: "https://example.test/" + guid}}, database.FeedCheck{At: at.UnixMilli()}); err != nil {
			t.Fatal(err)
		}
	}
	check := func(want int) {
		t.Helper()
		if err := s.processRules(ctx); err != nil {
			t.Fatal(err)
		}
		rows, err := s.q.ListNotificationDeliveries(ctx)
		if err != nil || len(rows) != want {
			t.Fatalf("want %d deliveries, got %d, err=%v", want, len(rows), err)
		}
	}
	refresh("before")
	if _, err := s.store.MarkRestoredState(ctx); err != nil {
		t.Fatal(err)
	}
	check(0)
	refresh("after")
	check(1)
	check(1)
}
