package database

import (
	"context"
	"database/sql"
	"errors"
	"strings"
	"time"

	"github.com/coolerks/Fealdhord/internal/database/sqlc"
)

// ArchivedArticleRow 表示设置页「已归档文章」列表项。
type ArchivedArticleRow struct {
	ID         string
	FeedID     string
	FeedTitle  string
	Title      string
	URL        string
	Summary    string
	SortAt     int64
	ArchivedAt int64
}

// ArchiveArticles 批量归档文章，返回实际变更数量。
func (s *Store) ArchiveArticles(ctx context.Context, ids []string) (int64, error) {
	clean := normalizeIDs(ids)
	if len(clean) == 0 {
		return 0, nil
	}
	var total int64
	now := time.Now().UTC().UnixMilli()
	const batchSize = 200
	for start := 0; start < len(clean); start += batchSize {
		end := min(start+batchSize, len(clean))
		err := s.transaction(ctx, func(q *sqlc.Queries) error {
			for _, id := range clean[start:end] {
				n, err := q.ArchiveArticle(ctx, sqlc.ArchiveArticleParams{
					ArchivedAt: sql.NullInt64{Int64: now, Valid: true},
					ID:         id,
				})
				if err != nil {
					return err
				}
				total += n
			}
			return nil
		})
		if err != nil {
			return total, err
		}
	}
	return total, nil
}

// RestoreArticles 批量恢复已归档文章，返回实际变更数量。
func (s *Store) RestoreArticles(ctx context.Context, ids []string) (int64, error) {
	clean := normalizeIDs(ids)
	if len(clean) == 0 {
		return 0, nil
	}
	var total int64
	const batchSize = 200
	for start := 0; start < len(clean); start += batchSize {
		end := min(start+batchSize, len(clean))
		err := s.transaction(ctx, func(q *sqlc.Queries) error {
			for _, id := range clean[start:end] {
				n, err := q.RestoreArticle(ctx, id)
				if err != nil {
					return err
				}
				total += n
			}
			return nil
		})
		if err != nil {
			return total, err
		}
	}
	return total, nil
}

// DeleteArticlesPermanently 批量永久删除文章并写入防复活墓碑表。
func (s *Store) DeleteArticlesPermanently(ctx context.Context, ids []string) (int64, error) {
	clean := normalizeIDs(ids)
	if len(clean) == 0 {
		return 0, nil
	}
	var total int64
	now := time.Now().UTC().UnixMilli()
	const batchSize = 200
	for start := 0; start < len(clean); start += batchSize {
		end := min(start+batchSize, len(clean))
		var batchCount int64
		err := s.transaction(ctx, func(q *sqlc.Queries) error {
			var err error
			batchCount, err = deleteArticles(ctx, q, clean[start:end], now)
			return err
		})
		if err != nil {
			return total, err
		}
		total += batchCount
	}
	return total, nil
}

func deleteArticles(ctx context.Context, q *sqlc.Queries, ids []string, deletedAt int64) (int64, error) {
	var total int64
	for _, id := range ids {
		if err := q.CopyIdentitiesToTombstone(ctx, sqlc.CopyIdentitiesToTombstoneParams{
			DeletedAt: deletedAt,
			ArticleID: id,
		}); err != nil {
			return 0, err
		}
		count, err := q.DeleteArticle(ctx, id)
		if err != nil {
			return 0, err
		}
		total += count
	}
	return total, nil
}

// ListArchivedArticles 分页列出已归档文章（按归档时间倒序）。
func (s *Store) ListArchivedArticles(ctx context.Context, search string, limit, offset int) ([]ArchivedArticleRow, int64, error) {
	if limit <= 0 {
		limit = 50
	}
	if limit > 200 {
		limit = 200
	}
	if offset < 0 {
		offset = 0
	}
	search = strings.TrimSpace(search)
	conditions := []string{"a.archived_at IS NOT NULL"}
	args := []any{}
	if search != "" {
		like := "%" + search + "%"
		conditions = append(conditions, "(a.title LIKE ? OR a.summary LIKE ? OR f.title LIKE ?)")
		args = append(args, like, like, like)
	}
	where := strings.Join(conditions, " AND ")

	var total int64
	if err := s.db.QueryRowContext(ctx, `SELECT COUNT(*) FROM articles a JOIN feeds f ON f.id=a.feed_id WHERE `+where, args...).Scan(&total); err != nil {
		return nil, 0, err
	}

	queryArgs := append(append([]any{}, args...), limit, offset)
	rows, err := s.db.QueryContext(ctx, `
		SELECT a.id, a.feed_id, f.title, a.title, a.url, substr(a.summary, 1, 300), a.sort_at, a.archived_at
		FROM articles a
		JOIN feeds f ON f.id = a.feed_id
		WHERE `+where+`
		ORDER BY a.archived_at DESC, a.id DESC
		LIMIT ? OFFSET ?
	`, queryArgs...)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	items := []ArchivedArticleRow{}
	for rows.Next() {
		var row ArchivedArticleRow
		if err := rows.Scan(&row.ID, &row.FeedID, &row.FeedTitle, &row.Title, &row.URL, &row.Summary, &row.SortAt, &row.ArchivedAt); err != nil {
			return nil, 0, err
		}
		items = append(items, row)
	}
	return items, total, rows.Err()
}

// ArticleConversationReadOnly 判断会话是否因备份恢复、关联文章已归档或已删除而只读。
// 返回值为空字符串表示可正常交互；"backup_restored" 表示来自历史备份；"article_archived" 表示文章已归档；"article_deleted" 表示文章已删除。
func (s *Store) ArticleConversationReadOnly(ctx context.Context, conversationID string) (string, error) {
	if strings.TrimSpace(conversationID) == "" {
		return "", nil
	}
	var restored int
	err := s.db.QueryRowContext(ctx, `SELECT restored_read_only FROM conversations WHERE id = ?`, conversationID).Scan(&restored)
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		return "", err
	}
	if restored == 1 {
		return "backup_restored", nil
	}
	rows, err := s.db.QueryContext(ctx, `
		SELECT l.context_id, a.id, a.archived_at
		FROM conversation_context_links l
		LEFT JOIN articles a ON a.id = l.context_id
		WHERE l.conversation_id = ? AND l.context_type = 'article'
	`, conversationID)
	if err != nil {
		return "", err
	}
	defer rows.Close()

	reason := ""
	for rows.Next() {
		var contextID string
		var articleID sql.NullString
		var archivedAt sql.NullInt64
		if err := rows.Scan(&contextID, &articleID, &archivedAt); err != nil {
			return "", err
		}
		if !articleID.Valid {
			return "article_deleted", nil
		}
		if archivedAt.Valid {
			reason = "article_archived"
		}
	}
	return reason, rows.Err()
}

// ArticleConversationsReadOnlyMap 批量查询一组会话的只读原因（备份恢复优先于文章状态）。
func (s *Store) ArticleConversationsReadOnlyMap(ctx context.Context, conversationIDs []string) (map[string]string, error) {
	out := map[string]string{}
	clean := normalizeIDs(conversationIDs)
	if len(clean) == 0 {
		return out, nil
	}
	placeholders := strings.Repeat("?,", len(clean))
	placeholders = placeholders[:len(placeholders)-1]
	args := make([]any, len(clean))
	for i, id := range clean {
		args[i] = id
	}
	restoredRows, err := s.db.QueryContext(ctx, `
		SELECT id FROM conversations WHERE restored_read_only = 1 AND id IN (`+placeholders+`)
	`, args...)
	if err != nil {
		return nil, err
	}
	for restoredRows.Next() {
		var convID string
		if err := restoredRows.Scan(&convID); err != nil {
			_ = restoredRows.Close()
			return nil, err
		}
		out[convID] = "backup_restored"
	}
	if err := restoredRows.Close(); err != nil {
		return nil, err
	}
	if err := restoredRows.Err(); err != nil {
		return nil, err
	}
	rows, err := s.db.QueryContext(ctx, `
		SELECT l.conversation_id, a.id, a.archived_at
		FROM conversation_context_links l
		LEFT JOIN articles a ON a.id = l.context_id
		WHERE l.context_type = 'article' AND l.conversation_id IN (`+placeholders+`)
	`, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	for rows.Next() {
		var convID string
		var articleID sql.NullString
		var archivedAt sql.NullInt64
		if err := rows.Scan(&convID, &articleID, &archivedAt); err != nil {
			return nil, err
		}
		if out[convID] == "backup_restored" {
			continue
		}
		if !articleID.Valid {
			out[convID] = "article_deleted"
		} else if archivedAt.Valid && out[convID] != "article_deleted" {
			out[convID] = "article_archived"
		}
	}
	return out, rows.Err()
}

func normalizeIDs(ids []string) []string {
	seen := make(map[string]struct{}, len(ids))
	out := make([]string, 0, len(ids))
	for _, raw := range ids {
		id := strings.TrimSpace(raw)
		if id == "" || len(id) > 256 {
			continue
		}
		if _, ok := seen[id]; ok {
			continue
		}
		seen[id] = struct{}{}
		out = append(out, id)
	}
	return out
}
