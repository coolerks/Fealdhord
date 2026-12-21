package database

import (
	"context"
	"path/filepath"
	"testing"
	"time"
)

func TestBackupRestoredStateAndAppSettings(t *testing.T) {
	ctx := context.Background()
	dir := t.TempDir()
	dbPath := filepath.Join(dir, "fealdhord.db")
	store, err := Open(ctx, dbPath)
	if err != nil {
		t.Fatalf("Open: %v", err)
	}
	defer store.Close()

	hasData, err := store.HasUserData(ctx)
	if err != nil || hasData {
		t.Fatalf("empty db HasUserData = (%v, %v), want (false, nil)", hasData, err)
	}

	now := time.Now().UTC().UnixMilli()
	if err := store.SaveAppSetting(ctx, "overview_preferences", `{"more_mode":"cards"}`, now); err != nil {
		t.Fatalf("SaveAppSetting: %v", err)
	}
	raw, err := store.LoadAppSetting(ctx, "overview_preferences")
	if err != nil || raw != `{"more_mode":"cards"}` {
		t.Fatalf("LoadAppSetting = (%q, %v)", raw, err)
	}

	// 插入一条会话与一条已启用的定时任务，验证恢复静默保护。
	_, err = store.db.ExecContext(ctx, `
		INSERT INTO conversations(id, title, scope_type, scope_id, created_at, updated_at)
		VALUES ('conv-1', '历史会话', 'global', '', ?, ?)
	`, now, now)
	if err != nil {
		t.Fatalf("insert conversation: %v", err)
	}
	_, err = store.db.ExecContext(ctx, `
		INSERT INTO scheduled_tasks(id, configuration, enabled, next_at)
		VALUES ('task-1', '{}', 1, ?)
	`, now)
	if err != nil {
		t.Fatalf("insert scheduled_task: %v", err)
	}

	hasData, err = store.HasUserData(ctx)
	if err != nil || !hasData {
		t.Fatalf("populated db HasUserData = (%v, %v), want (true, nil)", hasData, err)
	}

	summary, err := store.MarkRestoredState(ctx)
	if err != nil {
		t.Fatalf("MarkRestoredState: %v", err)
	}
	if summary.ReadOnlyConversations != 1 || summary.PausedScheduledTasks != 1 {
		t.Fatalf("summary = %+v, want {1, 1}", summary)
	}

	reason, err := store.ArticleConversationReadOnly(ctx, "conv-1")
	if err != nil || reason != "backup_restored" {
		t.Fatalf("ArticleConversationReadOnly = (%q, %v), want backup_restored", reason, err)
	}
	reasons, err := store.ArticleConversationsReadOnlyMap(ctx, []string{"conv-1"})
	if err != nil || reasons["conv-1"] != "backup_restored" {
		t.Fatalf("ArticleConversationsReadOnlyMap = (%v, %v)", reasons, err)
	}

	// 新建会话应可正常读写。
	_, err = store.db.ExecContext(ctx, `
		INSERT INTO conversations(id, title, scope_type, scope_id, created_at, updated_at)
		VALUES ('conv-new', '新会话', 'global', '', ?, ?)
	`, now, now)
	if err != nil {
		t.Fatalf("insert new conversation: %v", err)
	}
	if r, err := store.ArticleConversationReadOnly(ctx, "conv-new"); err != nil || r != "" {
		t.Fatalf("new conversation readOnly = (%q, %v), want empty", r, err)
	}

	// 导出快照并校验版本兼容。
	snapPath := filepath.Join(dir, "snap.db")
	if err := store.Backup(ctx, snapPath); err != nil {
		t.Fatalf("Backup: %v", err)
	}
	ver, err := CheckSnapshotCompatibility(ctx, snapPath)
	if err != nil || ver < 54 {
		t.Fatalf("CheckSnapshotCompatibility = (%d, %v), want >=54", ver, err)
	}
}
