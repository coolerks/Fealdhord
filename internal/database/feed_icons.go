package database

import (
	"context"
	"database/sql"

	"github.com/coolerks/Fealdhord/internal/database/sqlc"
)

// NeedsFeedIcon 判断订阅是否需要自动补齐图标：无图标且未尝试，或上次自动尝试失败已过冷却期。
// 用户主动选择的默认空图标（pinned=1）、内置图标、自定义图标与已有网站图标均会被跳过。
func (s *Store) NeedsFeedIcon(ctx context.Context, id string, retryBeforeMs int64) (bool, error) {
	var needed bool
	err := s.db.QueryRowContext(ctx, `SELECT EXISTS(
		SELECT 1 FROM feeds
		WHERE id=? AND archived_at IS NULL AND system_kind='' AND icon_url='' AND custom_icon_url=''
		AND (
			NOT EXISTS(SELECT 1 FROM feed_icon_attempts WHERE feed_id=feeds.id)
			OR EXISTS(SELECT 1 FROM feed_icon_attempts WHERE feed_id=feeds.id AND pinned=0 AND attempted_at<=?)
		)
	)`, id, retryBeforeMs).Scan(&needed)
	return needed, err
}

// CompleteFeedIcon 仅提交仍属于本次快照的结果。未找到图标时不改原值，但记录尝试时间用于冷却重试。
func (s *Store) CompleteFeedIcon(ctx context.Context, id string, revision int64, data string, manual bool, attemptedAtMs int64) (bool, error) {
	updated := false
	err := s.withWriteTx(ctx, func(_ *sqlc.Queries, tx *sql.Tx) error {
		result, err := tx.ExecContext(ctx, `INSERT INTO feed_icon_attempts(feed_id, attempted_at, pinned)
			SELECT id, ?, 0 FROM feeds
			WHERE id=? AND revision=? AND archived_at IS NULL AND system_kind='' AND (? OR (icon_url='' AND custom_icon_url=''))
			ON CONFLICT(feed_id) DO UPDATE SET
				attempted_at = excluded.attempted_at,
				pinned = CASE WHEN ? THEN 0 ELSE feed_icon_attempts.pinned END`,
			attemptedAtMs, id, revision, manual, manual && data != "")
		if err != nil {
			return err
		}
		n, err := result.RowsAffected()
		if err != nil || data == "" || (!manual && n == 0) {
			return err
		}
		result, err = tx.ExecContext(ctx, `UPDATE feeds SET icon_url=?,custom_icon_url='',revision=revision+1 WHERE id=? AND revision=? AND archived_at IS NULL AND system_kind=''`, data, id, revision)
		if err != nil {
			return err
		}
		n, err = result.RowsAffected()
		updated = n == 1
		return err
	})
	return updated && err == nil, err
}

// IconTargets 只读批量查找所需的快照，按模式过滤，不加载图片正文及分类关联。
// mode: "missing" 仅缺失图标；"all_keep_custom" 全部但保留自定义网址与内置图标；其余为全部未归档普通订阅。
func (s *Store) IconTargets(ctx context.Context, mode string) ([]Subscription, error) {
	query := `SELECT id,title,normalized_url,site_url,revision FROM feeds WHERE archived_at IS NULL AND system_kind=''`
	switch mode {
	case "missing":
		query += ` AND icon_url='' AND custom_icon_url=''`
	case "all_keep_custom":
		query += ` AND custom_icon_url='' AND icon_url NOT LIKE 'icon:%'`
	}
	if mode == "missing" || mode == "all_keep_custom" {
		query += ` AND NOT EXISTS(SELECT 1 FROM feed_icon_attempts WHERE feed_id=feeds.id AND pinned=1)`
	}
	query += ` ORDER BY sort_position,id`
	rows, err := s.db.QueryContext(ctx, query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []Subscription
	for rows.Next() {
		var r Subscription
		if err := rows.Scan(&r.ID, &r.Title, &r.URL, &r.SiteURL, &r.Revision); err != nil {
			return nil, err
		}
		out = append(out, r)
	}
	return out, rows.Err()
}

func (s *Store) pinnedIcons(ctx context.Context) (map[string]bool, error) {
	rows, err := s.db.QueryContext(ctx, "SELECT feed_id FROM feed_icon_attempts WHERE pinned=1")
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	pins := map[string]bool{}
	for rows.Next() {
		var id string
		if err := rows.Scan(&id); err != nil {
			return nil, err
		}
		pins[id] = true
	}
	return pins, rows.Err()
}
