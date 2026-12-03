package database

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/coolerks/Fealdhord/internal/database/sqlc"
)

type StorageTimeBucket struct {
	Key   string `json:"key"`
	Label string `json:"label"`
	Count int64  `json:"count"`
	Bytes int64  `json:"bytes"`
}

type StorageStats struct {
	DatabaseBytes         int64               `json:"database_bytes"`
	FTSBytes              int64               `json:"fts_bytes"`
	ReaderCacheBytes      int64               `json:"reader_cache_bytes"`
	ReaderCacheCount      int64               `json:"reader_cache_count"`
	TranslationCacheBytes int64               `json:"translation_cache_bytes"`
	TranslationCacheCount int64               `json:"translation_cache_count"`
	SummaryCacheBytes     int64               `json:"summary_cache_bytes"`
	SummaryCacheCount     int64               `json:"summary_cache_count"`
	ArticleCount          int64               `json:"article_count"`
	ArchivedArticleCount  int64               `json:"archived_article_count"`
	TimeBuckets           []StorageTimeBucket `json:"time_buckets"`
}

type CleanCacheOptions struct {
	ReaderCache      bool
	TranslationCache bool
	SummaryCache     bool
}

type ArticleCleanupFilter struct {
	OlderThanDays         int
	Keyword               string
	ProtectUnread         bool
	ProtectChatReferenced bool
}

type ArticleCleanupPreview struct {
	Count         int64    `json:"count"`
	EstimatedSize int64    `json:"estimated_bytes"`
	SampleTitles  []string `json:"sample_titles"`
	PreviewToken  string   `json:"preview_token"`
}

func fileSizeIfExists(path string) int64 {
	if path == "" {
		return 0
	}
	info, err := os.Stat(path)
	if err != nil {
		return 0
	}
	return info.Size()
}

func (s *Store) dbFileBytes() int64 {
	return fileSizeIfExists(s.path) + fileSizeIfExists(s.path+"-wal") + fileSizeIfExists(s.path+"-shm")
}

// ScanStorage 扫描数据库分项占用与文章按时间分布统计。
func (s *Store) ScanStorage(ctx context.Context) (StorageStats, error) {
	stats := StorageStats{
		DatabaseBytes: s.dbFileBytes(),
		TimeBuckets:   []StorageTimeBucket{},
	}

	_ = s.db.QueryRowContext(ctx, `SELECT COUNT(*), COALESCE(SUM(length(sanitized_html)+length(content_text)), 0) FROM reader_contents`).Scan(&stats.ReaderCacheCount, &stats.ReaderCacheBytes)
	_ = s.db.QueryRowContext(ctx, `SELECT COUNT(*), COALESCE(SUM(length(blocks_json)+length(title_text)+length(summary_text)), 0) FROM article_translations`).Scan(&stats.TranslationCacheCount, &stats.TranslationCacheBytes)
	_ = s.db.QueryRowContext(ctx, `SELECT COUNT(*), COALESCE(SUM(length(summary_text)), 0) FROM article_summaries`).Scan(&stats.SummaryCacheCount, &stats.SummaryCacheBytes)
	_ = s.db.QueryRowContext(ctx, `SELECT COALESCE(SUM(length(cjk_terms)+length(title)+length(summary)+length(content_text)), 0) FROM articles`).Scan(&stats.FTSBytes)
	_ = s.db.QueryRowContext(ctx, `SELECT COUNT(CASE WHEN archived_at IS NULL THEN 1 END), COUNT(CASE WHEN archived_at IS NOT NULL THEN 1 END) FROM articles`).Scan(&stats.ArticleCount, &stats.ArchivedArticleCount)

	now := time.Now().UTC()
	d7 := now.Add(-7 * 24 * time.Hour).UnixMilli()
	d30 := now.Add(-30 * 24 * time.Hour).UnixMilli()
	d90 := now.Add(-90 * 24 * time.Hour).UnixMilli()
	d365 := now.Add(-365 * 24 * time.Hour).UnixMilli()

	bucketSpecs := []struct {
		key, label string
		where      string
		args       []any
	}{
		{"7d", "7 天内", "sort_at >= ?", []any{d7}},
		{"30d", "7–30 天", "sort_at < ? AND sort_at >= ?", []any{d7, d30}},
		{"90d", "30–90 天", "sort_at < ? AND sort_at >= ?", []any{d30, d90}},
		{"365d", "90 天–1 年", "sort_at < ? AND sort_at >= ?", []any{d90, d365}},
		{"older", "1 年以上", "sort_at < ?", []any{d365}},
	}
	for _, spec := range bucketSpecs {
		var count, bytes int64
		_ = s.db.QueryRowContext(ctx, `SELECT COUNT(*), COALESCE(SUM(length(content_html)+length(content_text)+length(summary)), 0) FROM articles WHERE `+spec.where, spec.args...).Scan(&count, &bytes)
		stats.TimeBuckets = append(stats.TimeBuckets, StorageTimeBucket{
			Key:   spec.key,
			Label: spec.label,
			Count: count,
			Bytes: bytes,
		})
	}
	return stats, nil
}

// CleanCaches 按用户勾选清理可重建的数据库缓存，不删除文章记录。
func (s *Store) CleanCaches(ctx context.Context, opts CleanCacheOptions) (int64, error) {
	if !opts.ReaderCache && !opts.TranslationCache && !opts.SummaryCache {
		return 0, nil
	}
	s.write.Lock()
	defer s.write.Unlock()

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return 0, err
	}
	defer tx.Rollback()

	var affected int64
	if opts.ReaderCache {
		res, err := tx.ExecContext(ctx, `DELETE FROM reader_contents`)
		if err != nil {
			return 0, err
		}
		if n, _ := res.RowsAffected(); n > 0 {
			affected += n
		}
		_, _ = tx.ExecContext(ctx, `DELETE FROM reader_resources WHERE mode='reader'`)
	}
	if opts.TranslationCache {
		res, err := tx.ExecContext(ctx, `DELETE FROM article_translations`)
		if err != nil {
			return 0, err
		}
		if n, _ := res.RowsAffected(); n > 0 {
			affected += n
		}
	}
	if opts.SummaryCache {
		res, err := tx.ExecContext(ctx, `DELETE FROM article_summaries`)
		if err != nil {
			return 0, err
		}
		if n, _ := res.RowsAffected(); n > 0 {
			affected += n
		}
	}
	if err := tx.Commit(); err != nil {
		return 0, err
	}
	return affected, nil
}

// CompactDatabase 执行 FTS optimize 与 SQLite VACUUM，返回压缩前后文件大小。
func (s *Store) CompactDatabase(ctx context.Context) (beforeBytes, afterBytes int64, err error) {
	s.write.Lock()
	defer s.write.Unlock()

	beforeBytes = s.dbFileBytes()
	if _, err = s.db.ExecContext(ctx, `INSERT INTO article_fts(article_fts) VALUES('optimize')`); err != nil {
		return beforeBytes, beforeBytes, err
	}
	if _, err = s.db.ExecContext(ctx, `VACUUM`); err != nil {
		return beforeBytes, beforeBytes, err
	}
	_, _ = s.db.ExecContext(ctx, `PRAGMA wal_checkpoint(TRUNCATE)`)
	afterBytes = s.dbFileBytes()
	return beforeBytes, afterBytes, nil
}

func buildCleanupCandidates(ctx context.Context, db sqlc.DBTX, filter ArticleCleanupFilter, now time.Time) (ids []string, estBytes int64, samples []string, err error) {
	if filter.OlderThanDays < 0 || filter.OlderThanDays > 36500 {
		return nil, 0, nil, ErrInvalidInput
	}
	// 强制保护：收藏文章、有高亮或批注的文章永不清理
	conditions := []string{
		"NOT EXISTS (SELECT 1 FROM favorites fav WHERE fav.article_id = a.id)",
		"NOT EXISTS (SELECT 1 FROM article_highlights hl WHERE hl.article_id = a.id)",
	}
	args := []any{}

	if filter.ProtectUnread {
		conditions = append(conditions, "COALESCE(r.is_read, 0) = 1")
	}
	if filter.ProtectChatReferenced {
		conditions = append(conditions, "NOT EXISTS (SELECT 1 FROM conversation_context_links l WHERE l.context_type='article' AND l.context_id = a.id)")
	}
	if filter.OlderThanDays > 0 {
		cutoff := now.Add(-time.Duration(filter.OlderThanDays) * 24 * time.Hour).UnixMilli()
		conditions = append(conditions, "a.sort_at < ?")
		args = append(args, cutoff)
	}
	if kw := strings.TrimSpace(filter.Keyword); kw != "" {
		like := "%" + kw + "%"
		conditions = append(conditions, "(a.title LIKE ? OR a.summary LIKE ? OR a.content_text LIKE ?)")
		args = append(args, like, like, like)
	}

	rows, err := db.QueryContext(ctx, `
		SELECT a.id, a.title, (length(a.content_html) + length(a.content_text) + length(a.summary))
		FROM articles a
		LEFT JOIN reading_states r ON r.article_id = a.id
		WHERE `+strings.Join(conditions, " AND ")+`
		ORDER BY a.sort_at ASC, a.id ASC
	`, args...)
	if err != nil {
		return nil, 0, nil, err
	}
	defer rows.Close()

	ids = []string{}
	samples = []string{}
	for rows.Next() {
		var id, title string
		var sz int64
		if err := rows.Scan(&id, &title, &sz); err != nil {
			return nil, 0, nil, err
		}
		ids = append(ids, id)
		estBytes += sz
		if len(samples) < 8 {
			if strings.TrimSpace(title) == "" {
				title = "无标题文章"
			}
			samples = append(samples, title)
		}
	}
	return ids, estBytes, samples, rows.Err()
}

// PreviewArticleCleanup 预览符合条件的待删除文章数量、估算体积与样本标题。
func (s *Store) PreviewArticleCleanup(ctx context.Context, filter ArticleCleanupFilter) (ArticleCleanupPreview, error) {
	ids, est, samples, err := buildCleanupCandidates(ctx, s.db, filter, time.Now())
	if err != nil {
		return ArticleCleanupPreview{}, err
	}
	return ArticleCleanupPreview{
		Count:         int64(len(ids)),
		EstimatedSize: est,
		SampleTitles:  samples,
		PreviewToken:  cleanupPreviewToken(filter, ids),
	}, nil
}

func cleanupPreviewToken(filter ArticleCleanupFilter, ids []string) string {
	hash := sha256.New()
	fmt.Fprintf(hash, "%d %q %t %t\n", filter.OlderThanDays, strings.TrimSpace(filter.Keyword), filter.ProtectUnread, filter.ProtectChatReferenced)
	for _, id := range ids {
		fmt.Fprintf(hash, "%q\n", id)
	}
	return hex.EncodeToString(hash.Sum(nil))
}

// ExecuteArticleCleanup 清理前创建一致数据库快照，再永久删除目标文章并写入防复活墓碑。
func (s *Store) ExecuteArticleCleanup(ctx context.Context, filter ArticleCleanupFilter, previewToken string) (deleted int64, snapshotPath string, err error) {
	if len(previewToken) != sha256.Size*2 {
		return 0, "", ErrInvalidInput
	}
	if _, err := hex.DecodeString(previewToken); err != nil {
		return 0, "", ErrInvalidInput
	}
	s.write.Lock()
	defer s.write.Unlock()

	now := time.Now().UTC()
	ids, _, _, err := buildCleanupCandidates(ctx, s.db, filter, now)
	if err != nil {
		return 0, "", err
	}
	if previewToken != cleanupPreviewToken(filter, ids) {
		return 0, "", ErrConflict
	}
	if len(ids) == 0 {
		return 0, "", nil
	}
	if s.path != "" {
		backupDir := filepath.Join(filepath.Dir(s.path), "backups")
		if mkErr := os.MkdirAll(backupDir, 0o700); mkErr != nil {
			return 0, "", fmt.Errorf("创建快照目录失败: %w", mkErr)
		}
		snapshotPath = filepath.Join(backupDir, fmt.Sprintf("cleanup-before-%s-%s.db", now.Format("20060102-150405"), rand.Text()))
		if snapErr := snapshot(ctx, s.db, snapshotPath); snapErr != nil {
			return 0, "", fmt.Errorf("清理前创建一致快照失败: %w", snapErr)
		}
	}
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return 0, snapshotPath, err
	}
	defer tx.Rollback()
	ids, _, _, err = buildCleanupCandidates(ctx, tx, filter, now)
	if err != nil {
		return 0, snapshotPath, err
	}
	if previewToken != cleanupPreviewToken(filter, ids) {
		return 0, snapshotPath, ErrConflict
	}
	deleted, err = deleteArticles(ctx, s.queries.WithTx(tx), ids, now.UnixMilli())
	if err != nil {
		return 0, snapshotPath, err
	}
	if err := tx.Commit(); err != nil {
		return 0, snapshotPath, err
	}
	return deleted, snapshotPath, nil
}
