package database

import (
	"context"
	"database/sql"
	"fmt"
	"log/slog"
	"time"
)

// 计数与触发器都属于当前 SQLite 连接。重连后自动重建，不进入备份或持久化 Schema。
// 结构变化只撤销有效标记，同一批次的变更在下次读取时合并校准。
func prepareNavigationCounts(ctx context.Context, tx *sql.Tx) error {
	var version int64
	if err := tx.QueryRowContext(ctx, "PRAGMA main.data_version").Scan(&version); err != nil {
		return err
	}
	var installed bool
	if err := tx.QueryRowContext(ctx, "SELECT EXISTS(SELECT 1 FROM sqlite_temp_master WHERE type='table' AND name='nav_ready')").Scan(&installed); err != nil {
		return err
	}
	if !installed {
		if err := installNavigationCounts(ctx, tx); err != nil {
			return err
		}
	}
	var valid bool
	if err := tx.QueryRowContext(ctx, "SELECT EXISTS(SELECT 1 FROM nav_ready WHERE version=?)", version).Scan(&valid); err != nil {
		return err
	}
	if valid {
		return nil
	}
	// 从覆盖索引读取文章标识和订阅，避免为每篇文章读取含正文的大行。
	// rowid 非空，排除归档记录后只保留本次统计所需的已读标记。
	started := time.Now()
	if _, err := tx.ExecContext(ctx, `
 DELETE FROM nav_ready;
 DELETE FROM nav_feeds;
 DELETE FROM nav_categories;
 CREATE TEMP TABLE nav_active(id TEXT PRIMARY KEY,feed_id TEXT,unread INTEGER) WITHOUT ROWID;
 INSERT INTO nav_active
 SELECT a.id,a.feed_id,1-coalesce(r.is_read,0)
 FROM articles a INDEXED BY articles_feed_sort
 JOIN feeds f ON f.id=a.feed_id
 LEFT JOIN reading_states r ON r.article_id=a.id
 WHERE f.archived_at IS NULL AND a.rowid NOT IN
 (SELECT rowid FROM articles INDEXED BY idx_articles_archived_at WHERE archived_at IS NOT NULL);
 INSERT INTO nav_feeds
 SELECT feed_id,count(*),sum(unread) FROM nav_active GROUP BY feed_id;
 INSERT INTO nav_categories
 SELECT ec.category_id,count(*),sum(n.unread)
 FROM effective_article_categories ec JOIN nav_active n ON n.id=ec.article_id
 GROUP BY ec.category_id;
 DROP TABLE nav_active;
 INSERT INTO nav_ready SELECT ?,count(*) FROM favorites fav CROSS JOIN articles a ON a.id=fav.article_id WHERE a.archived_at IS NULL;`, version); err != nil {
		return err
	}
	slog.DebugContext(ctx, "导航计数校准完成", "component", "database", "duration_ms", time.Since(started).Milliseconds())
	return nil
}

func installNavigationCounts(ctx context.Context, tx *sql.Tx) error {
	if _, err := tx.ExecContext(ctx, `
 CREATE TEMP TABLE nav_ready(version INTEGER, favorites INTEGER);
 CREATE TEMP TABLE nav_feeds(id TEXT PRIMARY KEY,total INTEGER,unread INTEGER);
 CREATE TEMP TABLE nav_categories(id TEXT PRIMARY KEY,total INTEGER,unread INTEGER);`); err != nil {
		return err
	}
	// 仅订阅归档和文章归属等变更影响计数。标题、图标等始终从主表读取。
	for table, columns := range map[string]string{
		"articles": "feed_id,archived_at", "feeds": "archived_at",
		"categories": "ai_threshold", "article_categories": "article_id,category_id,source,state,confidence",
	} {
		for i, event := range []string{"INSERT", "DELETE", "UPDATE OF " + columns} {
			stmt := fmt.Sprintf("CREATE TEMP TRIGGER nav_%s_%d AFTER %s ON main.%s BEGIN DELETE FROM nav_ready; END", table, i, event, table)
			if _, err := tx.ExecContext(ctx, stmt); err != nil {
				return err
			}
		}
	}
	// 只引用固定 SQL 片段。以数据库中实际发生的状态转移为准，重复操作及事务回滚不会造成漂移。
	for i, change := range []struct{ event, id, delta string }{
		{"INSERT", "NEW.article_id", "-NEW.is_read"},
		{"UPDATE OF is_read", "NEW.article_id", "OLD.is_read-NEW.is_read"},
		{"DELETE", "OLD.article_id", "OLD.is_read"},
	} {
		stmt := fmt.Sprintf(`CREATE TEMP TRIGGER nav_read_%d AFTER %s ON main.reading_states
 WHEN (%s)<>0 AND EXISTS(SELECT 1 FROM nav_ready)
 AND EXISTS(SELECT 1 FROM articles a JOIN feeds f ON f.id=a.feed_id
 WHERE a.id=%s AND a.archived_at IS NULL AND f.archived_at IS NULL)
 BEGIN
 UPDATE nav_feeds SET unread=unread+(%s) WHERE id=(SELECT feed_id FROM articles WHERE id=%s);
 UPDATE nav_categories SET unread=unread+(%s) WHERE id IN
 (SELECT category_id FROM effective_article_categories WHERE article_id=%s);
 END`, i, change.event, change.delta, change.id, change.delta, change.id, change.delta, change.id)
		if _, err := tx.ExecContext(ctx, stmt); err != nil {
			return err
		}
	}
	_, err := tx.ExecContext(ctx, `
 CREATE TEMP TRIGGER nav_favorite_insert AFTER INSERT ON main.favorites
 WHEN EXISTS(SELECT 1 FROM articles WHERE id=NEW.article_id AND archived_at IS NULL)
 BEGIN UPDATE nav_ready SET favorites=favorites+1; END;
 CREATE TEMP TRIGGER nav_favorite_delete AFTER DELETE ON main.favorites
 WHEN EXISTS(SELECT 1 FROM articles WHERE id=OLD.article_id AND archived_at IS NULL)
 BEGIN UPDATE nav_ready SET favorites=favorites-1; END;`)
	return err
}
