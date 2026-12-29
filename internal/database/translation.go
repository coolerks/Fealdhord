package database

import (
	"context"
	"crypto/rand"
	"database/sql"
	"encoding/json"
	"errors"
	"strings"
	"time"

	"github.com/coolerks/Fealdhord/internal/database/sqlc"
)

type ArticleTranslationSummary struct {
	Title   string
	Summary string
}

type TranslationFragments struct {
	Key    string            `json:"key"`
	Pieces map[string]string `json:"pieces"`
}

type TranslationProgressDelta struct {
	Title   string          `json:"title,omitempty"`
	BlockID string          `json:"block_id,omitempty"`
	Block   json.RawMessage `json:"block,omitempty"`
	PlanKey string          `json:"plan_key,omitempty"`
	PieceID string          `json:"piece_id,omitempty"`
	Piece   string          `json:"piece,omitempty"`
}

type ArticleTranslationInput struct {
	ID                string
	FeedID            string
	Title             string
	Summary           string
	ContentHTML       string
	ContentText       string
	URL               string
	ContentHash       string
	FeedURL           string
	AutoTranslateMode string
}

func (s *Store) GetArticleForTranslation(ctx context.Context, id string) (ArticleTranslationInput, error) {
	row, err := s.queries.GetArticleForTranslation(ctx, id)
	if errors.Is(err, sql.ErrNoRows) {
		return ArticleTranslationInput{}, ErrNotFound
	}
	if err != nil {
		return ArticleTranslationInput{}, err
	}
	mode := row.AutoTranslateMode
	if mode == "" {
		mode = "global"
	}
	return ArticleTranslationInput{
		ID:                row.ID,
		FeedID:            row.FeedID,
		Title:             row.Title,
		Summary:           row.Summary,
		ContentHTML:       row.ContentHtml,
		ContentText:       row.ContentText,
		URL:               row.Url,
		ContentHash:       row.ContentHash,
		FeedURL:           row.FeedUrl,
		AutoTranslateMode: mode,
	}, nil
}

func (s *Store) GetArticleTranslation(ctx context.Context, articleID, targetLang, sourceMode string) (sqlc.ArticleTranslation, error) {
	input := sqlc.GetArticleTranslationParams{
		ArticleID:  articleID,
		TargetLang: targetLang,
		SourceMode: sourceMode,
	}
	q := s.queries
	var tx *sql.Tx
	if sourceMode != "summary" {
		var err error
		tx, err = s.db.BeginTx(ctx, &sql.TxOptions{ReadOnly: true})
		if err != nil {
			return sqlc.ArticleTranslation{}, err
		}
		defer tx.Rollback()
		q = q.WithTx(tx)
	}
	row, err := q.GetArticleTranslation(ctx, input)
	if errors.Is(err, sql.ErrNoRows) {
		return sqlc.ArticleTranslation{}, ErrNotFound
	}
	if err == nil && row.Status == "translating" && sourceMode != "summary" {
		deltas, err := q.ListTranslationProgress(ctx, sqlc.ListTranslationProgressParams{
			ArticleID: articleID, TargetLang: targetLang, SourceMode: sourceMode,
		})
		if err != nil {
			return sqlc.ArticleTranslation{}, err
		}
		if len(deltas) != 0 {
			if err := tx.Commit(); err != nil {
				return sqlc.ArticleTranslation{}, err
			}
			return replayTranslationProgress(row, deltas)
		}
	}
	return row, err
}

func replayTranslationProgress(row sqlc.ArticleTranslation, deltas []sqlc.ListTranslationProgressRow) (sqlc.ArticleTranslation, error) {
	blocks := []json.RawMessage{}
	fragments := make(map[string]TranslationFragments)
	if err := json.Unmarshal([]byte(row.BlocksJson), &blocks); err != nil {
		return row, err
	}
	if err := json.Unmarshal([]byte(row.CheckpointJson), &fragments); err != nil {
		return row, err
	}
	if fragments == nil {
		fragments = make(map[string]TranslationFragments)
	}
	for _, entry := range deltas {
		var delta TranslationProgressDelta
		if err := json.Unmarshal([]byte(entry.DeltaJson), &delta); err != nil {
			return row, err
		}
		switch {
		case delta.Title != "":
			row.TranslatedTitle = delta.Title
		case len(delta.Block) != 0:
			blocks = append(blocks, delta.Block)
			delete(fragments, delta.BlockID)
		case delta.PieceID != "":
			checkpoint := fragments[delta.BlockID]
			if checkpoint.Key != delta.PlanKey || checkpoint.Pieces == nil {
				checkpoint = TranslationFragments{Key: delta.PlanKey, Pieces: make(map[string]string)}
			}
			checkpoint.Pieces[delta.PieceID] = delta.Piece
			fragments[delta.BlockID] = checkpoint
		}
		row.UpdatedAt = entry.UpdatedAt
	}
	blockJSON, err := json.Marshal(blocks)
	if err != nil {
		return row, err
	}
	fragmentJSON, err := json.Marshal(fragments)
	if err != nil {
		return row, err
	}
	row.BlocksJson, row.CheckpointJson, row.TranslatedBlocks = string(blockJSON), string(fragmentJSON), int64(len(blocks))
	return row, nil
}

func (s *Store) AppendTranslationProgress(ctx context.Context, input sqlc.AppendTranslationProgressParams) error {
	rows, err := s.queries.AppendTranslationProgress(ctx, input)
	if err == nil && rows != 1 {
		return ErrConflict
	}
	return err
}

func (s *Store) SaveArticleTranslation(ctx context.Context, params sqlc.SaveArticleTranslationParams) error {
	return s.withWriteTx(ctx, func(q *sqlc.Queries, tx *sql.Tx) error {
		return saveIndexedTranslation(ctx, q, tx, params)
	})
}
func saveIndexedTranslation(ctx context.Context, q *sqlc.Queries, tx *sql.Tx, params sqlc.SaveArticleTranslationParams) error {
	if err := q.SaveArticleTranslation(ctx, params); err != nil {
		return err
	}
	if params.SourceMode == "summary" {
		return syncArticleSearchExtraTx(ctx, tx, params.ArticleID)
	}
	return nil
}

func (s *Store) CurrentTranslationSource(ctx context.Context, articleID string) (sqlc.GetCurrentTranslationSourceRow, error) {
	return s.queries.GetCurrentTranslationSource(ctx, articleID)
}

func (s *Store) TranslationBodyText(ctx context.Context, articleID, mode, version string) (string, error) {
	return s.queries.GetTranslationBodyText(ctx, sqlc.GetTranslationBodyTextParams{
		ArticleID: articleID, SourceMode: mode, SourceVersion: version,
	})
}

// SaveCurrentArticleTranslation prevents an in-flight result from replacing a newer source.
func (s *Store) SaveCurrentArticleTranslation(ctx context.Context, params sqlc.SaveArticleTranslationParams) error {
	return s.saveCurrentArticleTranslation(ctx, params, false)
}

// SaveArticleTitleTranslation caches a body title without overwriting a summary.
func (s *Store) SaveArticleTitleTranslation(ctx context.Context, params sqlc.SaveArticleTranslationParams) error {
	return s.saveCurrentArticleTranslation(ctx, params, true)
}

func (s *Store) saveCurrentArticleTranslation(ctx context.Context, params sqlc.SaveArticleTranslationParams, onlyIfMissing bool) error {
	return s.withWriteTx(ctx, func(q *sqlc.Queries, tx *sql.Tx) error {
		source, err := q.GetCurrentTranslationSource(ctx, params.ArticleID)
		if errors.Is(err, sql.ErrNoRows) {
			return ErrConflict
		}
		if err != nil {
			return err
		}
		if source.ContentHash != params.ContentHash ||
			(params.SourceMode == "reader" && (params.SourceVersion == "" || source.ReaderSourceVersion != params.SourceVersion)) {
			return ErrConflict
		}
		if onlyIfMissing {
			_, err := q.GetArticleTranslation(ctx, sqlc.GetArticleTranslationParams{
				ArticleID: params.ArticleID, TargetLang: params.TargetLang, SourceMode: params.SourceMode,
			})
			if err == nil {
				return ErrConflict
			}
			if !errors.Is(err, sql.ErrNoRows) {
				return err
			}
		}
		if err := saveIndexedTranslation(ctx, q, tx, params); err != nil || params.SourceMode == "summary" {
			return err
		}
		return q.ClearTranslationProgress(ctx, sqlc.ClearTranslationProgressParams{
			ArticleID: params.ArticleID, TargetLang: params.TargetLang, SourceMode: params.SourceMode,
		})
	})
}

func (s *Store) DeleteArticleTranslations(ctx context.Context, articleID, targetLang string) error {
	return s.withWriteTx(ctx, func(q *sqlc.Queries, tx *sql.Tx) error {
		var err error
		if targetLang == "" {
			err = q.DeleteAllArticleTranslations(ctx, articleID)
		} else {
			err = q.DeleteArticleTranslations(ctx, sqlc.DeleteArticleTranslationsParams{
				ArticleID:  articleID,
				TargetLang: targetLang,
			})
		}
		if err != nil {
			return err
		}
		return syncArticleSearchExtraTx(ctx, tx, articleID)
	})
}

// NextArticleForTranslation 返回最近窗口内需要后台自动翻译的一篇文章 ID。
// 遵循单源覆盖：off 永不自动翻译，on 强制自动翻译，global 跟随全局 auto_translate 开关。
func (s *Store) NextArticleForTranslation(ctx context.Context, since time.Time) (articleID string, scope string, targetLang string, err error) {
	settings, err := s.queries.GetArticleAISettings(ctx)
	if err != nil {
		return "", "", "", err
	}
	targetLang = strings.TrimSpace(settings.TranslationTargetLang)
	if targetLang == "" {
		targetLang = "zh-CN"
	}
	scope = settings.AutoTranslateScope
	if scope != "full" {
		scope = "summary"
	}
	nowMs := time.Now().UTC().UnixMilli()
	sinceMs := since.UTC().UnixMilli()
	// Match strings.TrimSpace, including non-ASCII whitespace in existing feed data.
	const space = "char(9,10,11,12,13,32,133,160,5760,8192,8193,8194,8195,8196,8197,8198,8199,8200,8201,8202,8232,8233,8239,8287,12288)"
	const missingSummaryTranslation = `((trim(a.title, ` + space + ` )<>'' AND trim(t.translated_title, ` + space + ` )='')
 OR (trim(a.summary, ` + space + ` )<>'' AND trim(t.translated_summary, ` + space + ` )=''))`

	// 先处理 summary 阶段（所有需自动翻译的文章都先翻标题与摘要）。
	querySummary := `SELECT a.id FROM articles a
JOIN feeds f ON f.id=a.feed_id
LEFT JOIN article_translations t ON t.article_id=a.id AND t.target_lang=? AND t.source_mode='summary' AND t.content_hash=a.content_hash
LEFT JOIN article_ai_deferrals d ON d.article_id=a.id AND d.task='translation' AND d.until_at>?
WHERE f.archived_at IS NULL
 AND a.sort_at>=?
 AND (f.auto_translate_mode='on' OR (f.auto_translate_mode='global' AND ?=1))
 AND d.article_id IS NULL
 AND (t.article_id IS NULL OR t.status IN ('pending','partial','failed')
      OR (t.status='completed' AND ` + missingSummaryTranslation + `))
ORDER BY a.sort_at DESC, a.id DESC LIMIT 1`
	err = s.db.QueryRowContext(ctx, querySummary, targetLang, nowMs, sinceMs, settings.AutoTranslate).Scan(&articleID)
	if err == nil && articleID != "" {
		return articleID, "summary", targetLang, nil
	}
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		return "", "", "", err
	}

	// 有摘要且已判断为目标语言时，后台无需再提取并翻译正文。
	if scope != "full" {
		return "", "", targetLang, nil
	}
	queryFull := `SELECT a.id FROM articles a
JOIN feeds f ON f.id=a.feed_id
JOIN article_translations t ON t.article_id=a.id AND t.target_lang=? AND t.source_mode='summary' AND t.content_hash=a.content_hash
 AND ((t.status='completed' AND NOT ` + missingSummaryTranslation + `)
      OR (t.status='skipped_same_lang' AND trim(a.summary, ` + space + ` )=''))
LEFT JOIN reader_contents r ON r.article_id=a.id AND r.content_hash=a.content_hash AND r.source_version<>''
LEFT JOIN article_translations tf ON tf.article_id=a.id AND tf.target_lang=? AND tf.source_mode='reader' AND tf.content_hash=a.content_hash AND tf.source_version=r.source_version
 AND (tf.status='skipped_same_lang' OR (tf.status='completed' AND tf.translated_blocks=tf.total_blocks))
LEFT JOIN article_ai_deferrals d ON d.article_id=a.id AND d.task='translation_full' AND d.until_at>?
WHERE f.archived_at IS NULL
 AND a.sort_at>=?
 AND (f.auto_translate_mode='on' OR (f.auto_translate_mode='global' AND ?=1))
 AND d.article_id IS NULL
 AND tf.article_id IS NULL
ORDER BY a.sort_at DESC, a.id DESC LIMIT 1`
	err = s.db.QueryRowContext(ctx, queryFull, targetLang, targetLang, nowMs, sinceMs, settings.AutoTranslate).Scan(&articleID)
	if errors.Is(err, sql.ErrNoRows) {
		return "", "", targetLang, nil
	}
	if err != nil {
		return "", "", "", err
	}
	return articleID, "full", targetLang, nil
}

// ArticleTranslationSummaries 批量读取指定文章的标题与摘要译文，也可显示待翻摘要的已有标题。
func (s *Store) ArticleTranslationSummaries(ctx context.Context, articleIDs []string) (map[string]ArticleTranslationSummary, error) {
	if len(articleIDs) == 0 {
		return nil, nil
	}
	settings, err := s.queries.GetArticleAISettings(ctx)
	if err != nil {
		return nil, err
	}
	targetLang := strings.TrimSpace(settings.TranslationTargetLang)
	if targetLang == "" {
		targetLang = "zh-CN"
	}
	placeholders := make([]string, len(articleIDs))
	args := make([]any, 0, len(articleIDs)+1)
	args = append(args, targetLang)
	for i, id := range articleIDs {
		placeholders[i] = "?"
		args = append(args, id)
	}
	query := `SELECT t.article_id, t.translated_title, t.translated_summary
FROM article_translations t
JOIN articles a ON a.id=t.article_id AND a.content_hash=t.content_hash
WHERE t.target_lang=? AND t.source_mode='summary'
 AND (t.status='completed' OR (t.status='pending' AND t.translated_title<>''))
 AND t.article_id IN (` + strings.Join(placeholders, ",") + `)`
	rows, err := s.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make(map[string]ArticleTranslationSummary, len(articleIDs))
	for rows.Next() {
		var id, title, summary string
		if err := rows.Scan(&id, &title, &summary); err != nil {
			return nil, err
		}
		if title != "" || summary != "" {
			out[id] = ArticleTranslationSummary{Title: title, Summary: summary}
		}
	}
	return out, rows.Err()
}

// ReserveTranslationAttempt 复用文章 AI 滚动小时预算，防止后台自动翻译失控消耗。
func (s *Store) ReserveTranslationAttempt(ctx context.Context, estimate int64, now time.Time) error {
	if estimate < 1 {
		estimate = 1
	}
	return s.transaction(ctx, func(q *sqlc.Queries) error {
		if err := q.PruneArticleAIAttempts(ctx, now.Add(-time.Hour).UTC().UnixMilli()); err != nil {
			return err
		}
		rows, err := q.ReserveArticleAIAttempt(ctx, sqlc.ReserveArticleAIAttemptParams{
			ID:        randomID(),
			StartedAt: now.UTC().UnixMilli(),
			Estimate:  estimate,
		})
		if err != nil {
			return err
		}
		if rows != 1 {
			return ErrArticleAIBudget
		}
		return nil
	})
}

func randomID() string {
	return "tr-" + rand.Text()
}

func (s *Store) GetTranslationProvider(ctx context.Context, id string) (sqlc.TranslationProvider, error) {
	row, err := s.queries.GetTranslationProvider(ctx, id)
	if errors.Is(err, sql.ErrNoRows) {
		return sqlc.TranslationProvider{}, ErrNotFound
	}
	return row, err
}

func (s *Store) ListTranslationProviders(ctx context.Context) ([]sqlc.TranslationProvider, error) {
	return s.queries.ListTranslationProviders(ctx)
}

func (s *Store) SaveTranslationProvider(ctx context.Context, params sqlc.SaveTranslationProviderParams) error {
	return s.queries.SaveTranslationProvider(ctx, params)
}

func (s *Store) DeleteTranslationProvider(ctx context.Context, id string) error {
	return s.queries.DeleteTranslationProvider(ctx, id)
}
