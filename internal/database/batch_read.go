package database

import (
	"context"
	"database/sql"
	"errors"
	"strings"
	"time"

	"github.com/coolerks/Fealdhord/internal/database/sqlc"
)

// AutoReadPolicy 描述全局自动已读策略。
type AutoReadPolicy struct {
	Enabled       bool
	Days          int
	Basis         string // "fetched_at" | "sort_at"
	SkipFavorites bool
}

func (s *Store) findUnreadIDsForQuery(ctx context.Context, raw ArticleQuery, beforeMillis *int64, basis string) ([]string, error) {
	query, err := NormalizeArticleQuery(raw)
	if err != nil {
		return nil, err
	}
	basis, err = normalizeAutoReadBasis(basis)
	if err != nil {
		return nil, err
	}
	if query.Read == "read" {
		return []string{}, nil
	}
	parsed, err := parseSearchQuery(query.Search)
	if err != nil {
		return nil, err
	}
	match := parsed.FTSMatch
	if query.Search != "" && match == "" {
		return []string{}, nil
	}

	conditions := []string{"a.archived_at IS NULL", "COALESCE(r.is_read,0)=0"}
	args := []any{}
	if query.Scope.Kind != "favorites" {
		conditions = append(conditions, "f.archived_at IS NULL")
	}
	if query.Scope.Kind == "feed" {
		conditions = append(conditions, "a.feed_id=?")
		args = append(args, query.Scope.ID)
	}
	if query.Scope.Kind == "category" {
		conditions = append(conditions, "EXISTS(SELECT 1 FROM effective_article_categories ec WHERE ec.article_id=a.id AND ec.category_id=?)")
		args = append(args, query.Scope.ID)
	}
	if query.Scope.Kind == "favorites" || (query.Favorite != nil && *query.Favorite) {
		conditions = append(conditions, "fav.article_id IS NOT NULL")
	}
	if query.Favorite != nil && !*query.Favorite {
		conditions = append(conditions, "fav.article_id IS NULL")
	}
	if beforeMillis != nil {
		if basis == "sort_at" {
			conditions = append(conditions, "a.sort_at<?")
		} else {
			conditions = append(conditions, "a.fetched_at<?")
		}
		args = append(args, *beforeMillis)
	}

	join := ""
	extraCols := "'','','','','',''"
	if match != "" {
		join += " JOIN article_fts ON article_fts.rowid=a.rowid "
		conditions = append(conditions, "article_fts MATCH ?")
		args = append(args, match)
		extraCols = "a.title,a.author,a.summary,a.content_text,a.search_translated_text,a.search_feed_title"
	}
	if query.Scope.Kind == "featured" {
		profile, err := loadArticleAISnapshot(ctx, s.queries, "", "featured", false)
		if errors.Is(err, ErrArticleAIDisabled) || errors.Is(err, ErrArticleAIModel) {
			return []string{}, nil
		}
		if err != nil {
			return nil, err
		}
		since := time.Now().Add(-ArticleAIWindow).UnixMilli()
		join += ` JOIN scoring_totals atot ON atot.article_id=a.id JOIN article_ai_results ar ON ar.article_id=a.id AND ar.task='featured' AND ar.content_hash=a.content_hash
 JOIN model_assignments ma ON ma.task_type='featured' AND ma.model_id=ar.model_id
 JOIN ai_models am ON am.id=ma.model_id AND am.enabled=1 AND am.revision=ar.model_revision
 JOIN ai_providers ap ON ap.id=am.provider_id AND ap.enabled=1 AND ap.revision=ar.provider_revision `
		conditions = append(conditions, "a.sort_at>=?", "ar.profile_key=?", featuredAdmission)
		args = append(args, since, profile.ProfileKey, profile.Settings.MinimumImportance, profile.Settings.MinimumRelevance)
	}

	statement := `SELECT a.id, ` + extraCols + `
 FROM articles a
 JOIN feeds f ON f.id=a.feed_id
 LEFT JOIN reading_states r ON r.article_id=a.id
 LEFT JOIN favorites fav ON fav.article_id=a.id ` + join + `
 WHERE ` + strings.Join(conditions, " AND ")

	rows, err := s.db.QueryContext(ctx, statement, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	ids := []string{}
	for rows.Next() {
		var id string
		var doc searchDoc
		if err := rows.Scan(&id, &doc.Title, &doc.Author, &doc.Summary, &doc.Content, &doc.TranslatedText, &doc.FeedTitle); err != nil {
			return nil, err
		}
		if match == "" || matchesParsedSearch(doc, parsed) {
			ids = append(ids, id)
		}
	}
	return ids, rows.Err()
}

// PreviewMarkQueryRead 预估批量标为已读会影响的未读文章数量。
func (s *Store) PreviewMarkQueryRead(ctx context.Context, raw ArticleQuery, beforeMillis *int64, basis string) (int64, error) {
	ids, err := s.findUnreadIDsForQuery(ctx, raw, beforeMillis, basis)
	if err != nil {
		return 0, err
	}
	return int64(len(ids)), nil
}

// MarkQueryRead 按现有查询条件和可选截止时间分批将未读文章标为已读，返回受影响 ID 列表供撤销。
func (s *Store) MarkQueryRead(ctx context.Context, raw ArticleQuery, beforeMillis *int64, basis string) ([]string, error) {
	ids, err := s.findUnreadIDsForQuery(ctx, raw, beforeMillis, basis)
	if err != nil || len(ids) == 0 {
		return ids, err
	}
	return s.BatchSetRead(ctx, ids, true)
}

// BatchSetRead 批量设置文章已读/未读状态（分批提交），仅返回状态实际变更的文章 ID 列表。
func (s *Store) BatchSetRead(ctx context.Context, ids []string, isRead bool) ([]string, error) {
	clean := normalizeIDs(ids)
	if len(clean) == 0 {
		return []string{}, nil
	}
	now := time.Now().UTC().UnixMilli()
	var readVal int64
	var readAt sql.NullInt64
	if isRead {
		readVal = 1
		readAt = sql.NullInt64{Int64: now, Valid: true}
	}
	changed := make([]string, 0, len(clean))
	const batchSize = 200
	for start := 0; start < len(clean); start += batchSize {
		end := min(start+batchSize, len(clean))
		batchChanged := make([]string, 0, end-start)
		err := func() error {
			s.write.Lock()
			defer s.write.Unlock()
			tx, err := s.db.BeginTx(ctx, nil)
			if err != nil {
				return err
			}
			defer tx.Rollback()
			q := s.queries.WithTx(tx)
			for _, id := range clean[start:end] {
				var currentRead int64
				err := tx.QueryRowContext(ctx, `SELECT COALESCE(r.is_read, 0) FROM articles a LEFT JOIN reading_states r ON r.article_id=a.id WHERE a.id=?`, id).Scan(&currentRead)
				if errors.Is(err, sql.ErrNoRows) {
					continue
				}
				if err != nil {
					return err
				}
				if (currentRead != 0) == isRead {
					continue
				}
				if err := q.SetRead(ctx, sqlc.SetReadParams{
					ArticleID: id,
					IsRead:    readVal,
					ReadAt:    readAt,
					UpdatedAt: now,
				}); err != nil {
					return err
				}
				batchChanged = append(batchChanged, id)
			}
			return tx.Commit()
		}()
		if err != nil {
			return changed, err
		}
		changed = append(changed, batchChanged...)
	}
	return changed, nil
}

// BatchSetFavorite 批量收藏或取消收藏文章，返回处理数量。
func (s *Store) BatchSetFavorite(ctx context.Context, ids []string, favorite bool) (int64, error) {
	clean := normalizeIDs(ids)
	if len(clean) == 0 {
		return 0, nil
	}
	now := time.Now().UTC().UnixMilli()
	var affected int64
	const batchSize = 200
	for start := 0; start < len(clean); start += batchSize {
		end := min(start+batchSize, len(clean))
		err := s.transaction(ctx, func(q *sqlc.Queries) error {
			for _, id := range clean[start:end] {
				if _, err := q.GetArticle(ctx, id); errors.Is(err, sql.ErrNoRows) {
					continue
				} else if err != nil {
					return err
				}
				if favorite {
					if err := q.AddFavorite(ctx, sqlc.AddFavoriteParams{ArticleID: id, CreatedAt: now}); err != nil {
						return err
					}
				} else {
					if err := q.RemoveFavorite(ctx, id); err != nil {
						return err
					}
				}
				affected++
			}
			return nil
		})
		if err != nil {
			return affected, err
		}
	}
	return affected, nil
}

// ApplyAutoRead 按全局设置与单订阅覆盖策略自动将过期未读文章标为已读。
func (s *Store) ApplyAutoRead(ctx context.Context, policy AutoReadPolicy) (int64, error) {
	feeds, err := s.queries.ListAllFeeds(ctx)
	if err != nil {
		return 0, err
	}
	globalBasis, err := normalizeAutoReadBasis(policy.Basis)
	if err != nil {
		globalBasis = "fetched_at"
	}
	now := time.Now().UTC()
	var total int64
	for _, feed := range feeds {
		if feed.ArchivedAt.Valid {
			continue
		}
		mode := feed.AutoReadMode
		if mode == "" {
			mode = "global"
		}
		var days int
		var basis string
		var skipFav bool
		switch mode {
		case "off":
			continue
		case "custom":
			if !feed.AutoReadDays.Valid || feed.AutoReadDays.Int64 < 1 {
				continue
			}
			days = int(feed.AutoReadDays.Int64)
			basis, err = normalizeAutoReadBasis(feed.AutoReadBasis)
			if err != nil {
				basis = "fetched_at"
			}
			skipFav = feed.AutoReadSkipFavorites != 0
		default: // "global"
			if !policy.Enabled || policy.Days < 1 {
				continue
			}
			days = policy.Days
			basis = globalBasis
			skipFav = policy.SkipFavorites
		}

		cutoff := now.Add(-time.Duration(days) * 24 * time.Hour).UnixMilli()
		var favFilter *bool
		if skipFav {
			f := false
			favFilter = &f
		}
		changed, err := s.MarkQueryRead(ctx, ArticleQuery{
			Scope:    ArticleScope{Kind: "feed", ID: feed.ID},
			Favorite: favFilter,
		}, &cutoff, basis)
		if err != nil {
			return total, err
		}
		total += int64(len(changed))
	}
	return total, nil
}
