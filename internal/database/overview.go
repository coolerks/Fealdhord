package database

import (
	"context"
	"encoding/json"
	"errors"
)

// 同一批文章复用精选页的有效模型、评分配置及准入规则，不触发新评估。
type OverviewScore struct {
	Score  int
	Reason string
}

func (s *Store) OverviewScores(ctx context.Context, ids []string) (map[string]OverviewScore, error) {
	if len(ids) == 0 {
		return nil, nil
	}
	profile, err := loadArticleAISnapshot(ctx, s.queries, "", "featured", false)
	if errors.Is(err, ErrArticleAIDisabled) || errors.Is(err, ErrArticleAIModel) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	raw, err := json.Marshal(ids)
	if err != nil {
		return nil, err
	}
	rows, err := s.db.QueryContext(ctx, `SELECT a.id,CAST(round(atot.total*100) AS INTEGER),ar.reason FROM articles a `+featuredJoins+`
 WHERE a.id IN (SELECT value FROM json_each(?)) AND ar.profile_key=? AND `+featuredAdmission, string(raw), profile.ProfileKey, profile.Settings.MinimumImportance, profile.Settings.MinimumRelevance)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	scores := map[string]OverviewScore{}
	for rows.Next() {
		var id string
		var item OverviewScore
		if err := rows.Scan(&id, &item.Score, &item.Reason); err != nil {
			return nil, err
		}
		scores[id] = item
	}
	return scores, rows.Err()
}

func (s *Store) OverviewNotes(ctx context.Context, scope ArticleScope) ([]HighlightRow, error) {
	condition := "a.feed_id=?"
	if scope.Kind == "category" {
		condition = "EXISTS(SELECT 1 FROM effective_article_categories ec WHERE ec.article_id=a.id AND ec.category_id=?)"
	} else if scope.Kind != "feed" {
		return nil, ErrInvalidInput
	}
	return s.queryHighlights(ctx, "WHERE a.archived_at IS NULL AND f.archived_at IS NULL AND "+condition+" ORDER BY h.updated_at DESC,h.id DESC LIMIT 3", scope.ID)
}
