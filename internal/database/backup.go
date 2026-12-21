package database

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"github.com/gofrs/flock"
	"log/slog"
	"net/url"
	"os"
	"path/filepath"
	"runtime"
	"strings"
)

func formatSQLiteFileDSN(absPath, rawQuery string) string {
	path := strings.ReplaceAll(filepath.ToSlash(absPath), "\\", "/")
	if !strings.HasPrefix(path, "/") {
		path = "/" + path
	}
	return (&url.URL{Scheme: "file", Path: path, RawQuery: rawQuery}).String()
}

func checkDatabase(ctx context.Context, db *sql.DB) error {
	var status string
	if err := db.QueryRowContext(ctx, "PRAGMA quick_check").Scan(&status); err != nil {
		return err
	}
	if status != "ok" {
		return fmt.Errorf("数据库完整性检查失败: %s", status)
	}
	rows, err := db.QueryContext(ctx, "PRAGMA foreign_key_check")
	if err != nil {
		return err
	}
	defer rows.Close()
	if rows.Next() {
		return errors.New("数据库存在失效外键")
	}
	return rows.Err()
}

// snapshot 只创建新目标。VACUUM INTO 包含已提交 WAL，临时文件通过后才发布。
func snapshot(ctx context.Context, db *sql.DB, destination string) (err error) {
	if _, err := os.Stat(destination); !errors.Is(err, os.ErrNotExist) {
		if err == nil {
			return os.ErrExist
		}
		return err
	}
	temp, err := os.CreateTemp(filepath.Dir(destination), ".fealdhord-snapshot-*")
	if err != nil {
		return err
	}
	path := temp.Name()
	defer func() { _ = os.Remove(path) }()
	if err := temp.Close(); err != nil {
		return err
	}
	if _, err := db.ExecContext(ctx, "VACUUM INTO ?", path); err != nil {
		return err
	}
	copyDB, err := openSnapshot(path)
	if err != nil {
		return err
	}
	checkErr := checkDatabase(ctx, copyDB)
	closeErr := copyDB.Close()
	if err := errors.Join(checkErr, closeErr); err != nil {
		return err
	}
	file, err := os.OpenFile(path, os.O_RDWR, 0o600)
	if err != nil {
		return err
	}
	syncErr := file.Sync()
	closeErr = file.Close()
	if err := errors.Join(syncErr, closeErr); err != nil {
		return err
	}
	// 同一目录硬链接采用 no-replace 语义，避免检查后被并发创建的目标遭覆盖。
	if err := os.Link(path, destination); err != nil {
		return err
	}
	if runtime.GOOS != "windows" {
		directory, err := os.Open(filepath.Dir(destination))
		if err != nil {
			return err
		}
		return errors.Join(directory.Sync(), directory.Close())
	}
	return nil
}

func openSnapshot(filename string) (*sql.DB, error) {
	path, err := filepath.Abs(filename)
	if err != nil {
		return nil, err
	}
	return sql.Open("sqlite", formatSQLiteFileDSN(path, "mode=ro"))
}

func (s *Store) Backup(ctx context.Context, destination string) error {
	s.write.Lock()
	defer s.write.Unlock()
	return snapshot(ctx, s.db, destination)
}

// RestoreSnapshot 恢复到不存在的新路径，绝不替换正在使用的库。
func RestoreSnapshot(ctx context.Context, source, destination string) error {
	if err := os.MkdirAll(filepath.Dir(destination), 0o700); err != nil {
		return err
	}
	lock := flock.New(destination + ".lock")
	locked, err := lock.TryLock()
	if err != nil || !locked {
		_ = lock.Close()
		return errors.Join(ErrDatabaseInUse, err)
	}
	defer lock.Close()
	db, err := openSnapshot(source)
	if err != nil {
		return err
	}
	defer db.Close()
	if err := checkDatabase(ctx, db); err != nil {
		return err
	}
	return snapshot(ctx, db, destination)
}

// CheckSnapshotCompatibility 只读检查备份快照的 SQLite 完整性、外键与 schema 版本兼容性。
// 允许旧版备份升迁至新版应用，拒绝高于当前应用支持版本的备份。
func CheckSnapshotCompatibility(ctx context.Context, source string) (int64, error) {
	db, err := openSnapshot(source)
	if err != nil {
		return 0, fmt.Errorf("打开快照失败: %w", err)
	}
	defer db.Close()
	if err := checkDatabase(ctx, db); err != nil {
		return 0, err
	}
	var current int64
	if err := db.QueryRowContext(ctx, `SELECT COALESCE(MAX(version_id), 0) FROM goose_db_version WHERE is_applied = 1`).Scan(&current); err != nil {
		return 0, fmt.Errorf("读取快照数据库版本失败: %w", err)
	}
	target, err := TargetSchemaVersion(ctx)
	if err != nil {
		return 0, fmt.Errorf("读取应用支持版本失败: %w", err)
	}
	if current > target {
		return current, fmt.Errorf("备份数据库版本 %d 高于当前应用支持的 %d，请先升级折栈后再恢复", current, target)
	}
	return current, nil
}

// HasUserData 判断当前数据库是否存在非空用户数据（用于决定恢复前是否需要留底）。
func (s *Store) HasUserData(ctx context.Context) (bool, error) {
	var count int64
	err := s.db.QueryRowContext(ctx, `
		SELECT
			(SELECT COUNT(*) FROM feeds) +
			(SELECT COUNT(*) FROM categories) +
			(SELECT COUNT(*) FROM articles) +
			(SELECT COUNT(*) FROM conversations) +
			(SELECT COUNT(*) FROM ai_providers) +
            (SELECT COUNT(*) FROM app_settings WHERE key <> 'ui_preferences' OR revision > 0 OR value_json <> '{}')
	`).Scan(&count)
	return count > 0, err
}

// RestoredStateSummary 记录恢复换入后执行的静默保护结果。
type RestoredStateSummary struct {
	ReadOnlyConversations int64 `json:"read_only_conversations"`
	PausedScheduledTasks  int64 `json:"paused_scheduled_tasks"`
}

// MarkRestoredState 将恢复后的历史 AI 会话全部标为只读，并暂停所有已启用的 AI 定时任务。
func (s *Store) MarkRestoredState(ctx context.Context) (RestoredStateSummary, error) {
	s.write.Lock()
	defer s.write.Unlock()
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return RestoredStateSummary{}, err
	}
	defer tx.Rollback()
	var summary RestoredStateSummary
	res, err := tx.ExecContext(ctx, `UPDATE conversations SET restored_read_only = 1 WHERE restored_read_only = 0`)
	if err != nil {
		return RestoredStateSummary{}, fmt.Errorf("标记历史会话只读失败: %w", err)
	}
	summary.ReadOnlyConversations, _ = res.RowsAffected()

	res, err = tx.ExecContext(ctx, `UPDATE scheduled_tasks SET enabled = 0 WHERE enabled = 1`)
	if err != nil {
		return RestoredStateSummary{}, fmt.Errorf("暂停恢复后的定时任务失败: %w", err)
	}
	summary.PausedScheduledTasks, _ = res.RowsAffected()

	// 恢复后的通知中心历史全部标为已读、待处理项标为已失效，并取消源设备尚未发送的外部通知，避免换机后重弹旧提醒或重复外发。
	if _, err := tx.ExecContext(ctx, `UPDATE notification_inbox SET read_at = CAST(strftime('%s', 'now') AS INTEGER) * 1000 WHERE read_at = 0`); err != nil {
		return RestoredStateSummary{}, fmt.Errorf("标记恢复后通知中心已读失败: %w", err)
	}
	if _, err := tx.ExecContext(ctx, `UPDATE notification_inbox SET action_state = 'expired' WHERE action_state = 'pending'`); err != nil {
		return RestoredStateSummary{}, fmt.Errorf("失效恢复后待处理通知失败: %w", err)
	}
	if _, err := tx.ExecContext(ctx, `UPDATE notification_deliveries SET state = 'cancelled', detail = 'backup_restored' WHERE state = 'pending'`); err != nil {
		return RestoredStateSummary{}, fmt.Errorf("取消恢复后待外发通知失败: %w", err)
	}
	if _, err := tx.ExecContext(ctx, `DELETE FROM notification_digest_items WHERE queued = 0`); err != nil {
		return RestoredStateSummary{}, fmt.Errorf("清理恢复后待汇总文章失败: %w", err)
	}
	if _, err := tx.ExecContext(ctx, `DELETE FROM notification_rule_candidates`); err != nil {
		return RestoredStateSummary{}, fmt.Errorf("清理恢复后规则候选失败: %w", err)
	}

	// 恢复时跳过源设备尚未消费的事件。保留事件和已有的更高游标，恢复后新增事件仍可正常投递。
	advanced, err := tx.ExecContext(ctx, `UPDATE notification_rules
		SET event_cursor = (SELECT COALESCE(MAX(seq), 0) FROM notification_article_events)
		WHERE event_cursor < (SELECT COALESCE(MAX(seq), 0) FROM notification_article_events)`)
	if err != nil {
		return RestoredStateSummary{}, fmt.Errorf("推进恢复后的通知规则游标失败: %w", err)
	}

	// 若源备份中不包含 overview_preferences，显式写入空占位记录，防止前端重启时把目标机旧 localStorage 反向合并进新库。
	if _, err := tx.ExecContext(ctx, `
		INSERT INTO app_settings (key, value_json, schema_version, revision, updated_at)
		VALUES ('overview_preferences', '{}', 1, 1, CAST(strftime('%s', 'now') AS INTEGER) * 1000)
		ON CONFLICT(key) DO NOTHING
	`); err != nil {
		return RestoredStateSummary{}, fmt.Errorf("初始化恢复后概览配置标记失败: %w", err)
	}
	if err := tx.Commit(); err != nil {
		return RestoredStateSummary{}, err
	}
	count, _ := advanced.RowsAffected()
	slog.InfoContext(ctx, "已完成恢复后的通知规则游标核对", "component", "notification", "advanced_rules", count)
	return summary, nil
}
