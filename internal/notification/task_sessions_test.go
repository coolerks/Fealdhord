package notification

import (
	"context"
	"path/filepath"
	"testing"
	"time"

	"github.com/coolerks/Fealdhord/internal/database"
	"github.com/coolerks/Fealdhord/internal/schedule"
)

func TestScheduledTaskSessionModesAndSnapshots(t *testing.T) {
	ctx := context.Background()
	store, err := database.Open(ctx, filepath.Join(t.TempDir(), "app.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer store.Close()

	now := time.Date(2026, 11, 30, 8, 0, 0, 0, time.UTC)
	svc := New(store, nil, nil)
	svc.now = func() time.Time { return now }

	// 1. 同一会话模式：执行两次后应合并到同一个会话，且保留各次执行快照
	sameTask, err := svc.SaveTask(ctx, Task{
		Name:             "每日提醒",
		Action:           "reminder",
		ConversationMode: ConversationModeSame,
		Text:             "第一次提醒内容",
		Enabled:          true,
		Calendar:         schedule.Calendar{Kind: "daily", Timezone: "UTC", LocalTime: "09:00"},
	})
	if err != nil {
		t.Fatal(err)
	}

	now = time.Date(2026, 11, 30, 9, 5, 0, 0, time.UTC)
	if err := svc.processTasks(ctx); err != nil {
		t.Fatal(err)
	}

	// 修改任务文案后执行第二次
	sameTask, err = svc.GetTask(ctx, sameTask.ID)
	if err != nil {
		t.Fatal(err)
	}
	sameTask.Text = "第二次提醒内容"
	sameTask, err = svc.SaveTask(ctx, sameTask)
	if err != nil {
		t.Fatal(err)
	}

	now = time.Date(2026, 12, 1, 9, 5, 0, 0, time.UTC)
	if err := svc.processTasks(ctx); err != nil {
		t.Fatal(err)
	}

	sessions, err := svc.ListTaskSessions(ctx, sameTask.ID)
	if err != nil {
		t.Fatal(err)
	}
	if len(sessions) != 1 || sessions[0].Mode != ConversationModeSame || sessions[0].RunCount != 2 {
		t.Fatalf("expected 1 shared session with 2 runs, got %+v", sessions)
	}

	page, err := svc.ListTaskSessionTurns(ctx, sameTask.ID, sessions[0].SessionID, 0, 20)
	if err != nil {
		t.Fatal(err)
	}
	if len(page.Turns) != 2 {
		t.Fatalf("expected 2 turns, got %d", len(page.Turns))
	}
	if page.Turns[0].Input == nil || page.Turns[0].Input.Text != "第一次提醒内容" {
		t.Fatalf("expected first turn snapshot preserved, got %+v", page.Turns[0].Input)
	}
	if page.Turns[1].Input == nil || page.Turns[1].Input.Text != "第二次提醒内容" {
		t.Fatalf("expected second turn snapshot preserved, got %+v", page.Turns[1].Input)
	}

	// 2. 每次新建会话模式：执行两次应产生两条独立会话
	newTask, err := svc.SaveTask(ctx, Task{
		Name:             "独立会话提醒",
		Action:           "reminder",
		ConversationMode: ConversationModeNew,
		Text:             "每次新建会话",
		Enabled:          true,
		Calendar:         schedule.Calendar{Kind: "daily", Timezone: "UTC", LocalTime: "10:00"},
	})
	if err != nil {
		t.Fatal(err)
	}
	now = time.Date(2026, 12, 1, 10, 5, 0, 0, time.UTC)
	if err := svc.processTasks(ctx); err != nil {
		t.Fatal(err)
	}
	now = time.Date(2026, 12, 2, 10, 5, 0, 0, time.UTC)
	if err := svc.processTasks(ctx); err != nil {
		t.Fatal(err)
	}

	newSessions, err := svc.ListTaskSessions(ctx, newTask.ID)
	if err != nil {
		t.Fatal(err)
	}
	if len(newSessions) != 2 || newSessions[0].Mode != ConversationModeNew || newSessions[0].RunCount != 1 {
		t.Fatalf("expected 2 separate sessions, got %+v", newSessions)
	}
	singlePage, err := svc.ListTaskSessionTurns(ctx, newTask.ID, newSessions[0].SessionID, 0, 20)
	if err != nil || len(singlePage.Turns) != 1 {
		t.Fatalf("expected 1 turn in single session, got %+v err=%v", singlePage, err)
	}
}
