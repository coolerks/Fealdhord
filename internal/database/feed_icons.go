package database

import (
	"context"
	"database/sql"

	"github.com/coolerks/Fealdhord/internal/database/sqlc"
)

func (s *Store) NeedsFeedIcon(ctx context.Context, id string) (bool, error) {
	var needed bool
	err := s.db.QueryRowContext(ctx, `SELECT EXISTS(SELECT 1 FROM feeds WHERE id=? AND archived_at IS NULL AND system_kind='' AND icon_url='' AND custom_icon_url='' AND NOT EXISTS(SELECT 1 FROM feed_icon_attempts WHERE feed_id=feeds.id))`, id).Scan(&needed)
	return needed, err
}

// CompleteFeedIcon 仅提交仍属于本次快照的结果。未找到图标时不改原值。
func (s *Store) CompleteFeedIcon(ctx context.Context, id string, revision int64, data string, manual bool) (bool, error) {
	updated := false
	err := s.withWriteTx(ctx, func(_ *sqlc.Queries, tx *sql.Tx) error {
		result, err := tx.ExecContext(ctx, `INSERT OR IGNORE INTO feed_icon_attempts(feed_id) SELECT id FROM feeds WHERE id=? AND revision=? AND archived_at IS NULL AND system_kind='' AND (? OR (icon_url='' AND custom_icon_url=''))`, id, revision, manual)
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

// IconTargets 只读批量查找所需的快照，不加载图片正文及分类关联。
func (s *Store) IconTargets(ctx context.Context) ([]Subscription, error) {
	rows, err := s.db.QueryContext(ctx, `SELECT id,normalized_url,site_url,revision FROM feeds
 WHERE archived_at IS NULL AND system_kind='' ORDER BY sort_position,id`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []Subscription
	for rows.Next() {
		var r Subscription
		if err := rows.Scan(&r.ID, &r.URL, &r.SiteURL, &r.Revision); err != nil {
			return nil, err
		}
		out = append(out, r)
	}
	return out, rows.Err()
}
