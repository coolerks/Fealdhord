package database

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"errors"
	"time"

	"github.com/coolerks/Fealdhord/internal/assessment"
	"github.com/coolerks/Fealdhord/internal/database/sqlc"
)

var (
	ErrArticleAIDisabled      = errors.New("未启用文章 AI")
	ErrArticleAIModel         = errors.New("未配置文章 AI 模型")
	ErrArticleAIBudget        = errors.New("已达到文章 AI 预算")
	ErrArticleAIRequestBudget = errors.New("单次文章 AI 请求超过小时预算")
	ErrArticleAICategories    = errors.New("分类数量超过文章 AI 上限")
)

type ArticleAISnapshot struct {
	Evidence         *assessment.Evidence
	Target           string
	Dimensions       []float64
	Examples         []sqlc.AssessmentExamplesRow
	Preference       string
	Article          sqlc.ArticleAIInputRow
	Settings         sqlc.ArticleAiSetting
	Categories       []sqlc.ArticleAICategoriesRow
	ModelID          string
	ModelRevision    int64
	ProviderID       string
	ProviderRevision int64
	Task             string
	Key              string
	ProfileKey       string
}

type ArticleAIScores struct {
	Importance float64 `json:"importance"`
	Relevance  float64 `json:"relevance"`
	Reason     string  `json:"reason"`
}

type FeaturedAssessment struct {
	ArticleAIScores
	EvaluatedAt int64 `json:"evaluated_at"`
}

type ArticleAIMatch struct {
	ID         string  `json:"id"`
	Name       string  `json:"name"`
	Confidence float64 `json:"confidence"`
	Reason     string  `json:"reason"`
}

func (s *Store) ArticleAISettings(ctx context.Context) (sqlc.ArticleAiSetting, error) {
	return s.queries.GetArticleAISettings(ctx)
}

func (s *Store) SaveArticleAISettings(ctx context.Context, input sqlc.SaveArticleAISettingsParams) (row sqlc.ArticleAiSetting, err error) {
	if input.AutoTranslateScope == "" {
		input.AutoTranslateScope = "summary"
	}
	if input.TranslationTargetLang == "" {
		input.TranslationTargetLang = "zh-CN"
	}
	err = s.transaction(ctx, func(q *sqlc.Queries) error {
		before, err := q.GetArticleAISettings(ctx)
		if err != nil {
			return err
		}
		row, err = q.SaveArticleAISettings(ctx, input)
		if errors.Is(err, sql.ErrNoRows) {
			return ErrConflict
		}
		if err != nil {
			return err
		}
		if row.Featured != before.Featured || row.MinimumImportance != before.MinimumImportance || row.MinimumRelevance != before.MinimumRelevance {
			return q.IncrementSearchGeneration(ctx)
		}
		return nil
	})
	return row, err
}

// SetTranslationMethod 使翻译模型分配与文章 AI 设置一次提交。
func (s *Store) SetTranslationMethod(ctx context.Context, engine, modelID string, revision int64) (row sqlc.ArticleAiSetting, err error) {
	err = s.transaction(ctx, func(q *sqlc.Queries) error {
		switch engine {
		case "ai":
			count, assignErr := q.SetModelAssignment(ctx, sqlc.SetModelAssignmentParams{TaskType: "translation", ModelID: modelID})
			if assignErr != nil {
				return assignErr
			}
			if count != 1 {
				return ErrArticleAIModel
			}
		case "google_free", "microsoft_edge":
		default:
			provider, providerErr := q.GetTranslationProvider(ctx, engine)
			if errors.Is(providerErr, sql.ErrNoRows) || (providerErr == nil && provider.CredentialRef == "") {
				return ErrArticleAIModel
			}
			if providerErr != nil {
				return providerErr
			}
		}
		row, err = q.SetArticleAITranslationEngine(ctx, sqlc.SetArticleAITranslationEngineParams{Engine: engine, Revision: revision})
		if errors.Is(err, sql.ErrNoRows) {
			return ErrConflict
		}
		if err != nil {
			return err
		}
		return q.IncrementSearchGeneration(ctx)
	})
	return row, err
}

func loadArticleAISnapshot(ctx context.Context, q *sqlc.Queries, id, task string, preview bool) (ArticleAISnapshot, error) {
	return loadAssessmentSnapshot(ctx, q, id, task, preview, false)
}

func loadAssessmentSnapshot(ctx context.Context, q *sqlc.Queries, id, task string, preview, legacy bool) (ArticleAISnapshot, error) {
	out := ArticleAISnapshot{Task: task}
	if task != "classification" && task != "featured" {
		return out, ErrInvalidInput
	}
	settings, err := q.GetArticleAISettings(ctx)
	if err != nil {
		return out, err
	}
	out.Settings = settings
	if !preview && (task == "classification" && settings.Classification == 0 || task == "featured" && settings.Featured == 0) {
		return out, ErrArticleAIDisabled
	}
	assignment, err := q.ResolveModelAssignment(ctx, task)
	if errors.Is(err, sql.ErrNoRows) {
		return out, ErrArticleAIModel
	}
	if err != nil {
		return out, err
	}
	out.ModelID, out.ModelRevision = assignment.AiModel.ID, assignment.AiModel.Revision
	out.ProviderID, out.ProviderRevision = assignment.AiProvider.ID, assignment.AiProvider.Revision
	if task == "classification" {
		if legacy {
			rows, e := q.LegacyAssessmentCategories(ctx)
			if e != nil {
				return out, e
			}
			for _, r := range rows {
				out.Categories = append(out.Categories, sqlc.ArticleAICategoriesRow(r))
			}
		} else {
			out.Categories, err = q.ArticleAICategories(ctx)
		}
		if err != nil {
			return out, err
		}
		if len(out.Categories) > 128 {
			return out, ErrArticleAICategories
		}
	}
	if !legacy && task == "featured" {
		out.Preference, err = q.ReadingPreference(ctx)
		if err != nil {
			return out, err
		}
	}
	if !legacy && id != "" {
		out.Examples, err = q.AssessmentExamples(ctx, task)
		if err != nil {
			return out, err
		}
	}
	out.ProfileKey = articleAIProfileKey(out)
	if id == "" {
		return out, nil
	}
	article, err := q.ArticleAIInput(ctx, id)
	if errors.Is(err, sql.ErrNoRows) {
		return out, ErrNotFound
	}
	if err != nil {
		return out, err
	}
	out.Article = article
	key := sha256.Sum256([]byte(out.ProfileKey + ":" + out.Article.ContentHash))
	out.Key = hex.EncodeToString(key[:])
	return out, nil
}

// 只把实际影响该用途输出的配置写入键，启停、预算和显示阈值可复用已有结果。
func articleAIProfileKey(snapshot ArticleAISnapshot) string {
	profile := struct {
		Task             string
		ModelID          string
		ModelRevision    int64
		ProviderID       string
		ProviderRevision int64
		Prompt           string
		Categories       []sqlc.ArticleAICategoriesRow
	}{
		Prompt: snapshot.Preference, Task: snapshot.Task, ModelID: snapshot.ModelID, ModelRevision: snapshot.ModelRevision,
		ProviderID: snapshot.ProviderID, ProviderRevision: snapshot.ProviderRevision,
	}
	if snapshot.Task == "classification" {
		profile.Prompt, profile.Categories = snapshot.Settings.Prompt, snapshot.Categories
	}
	data, _ := json.Marshal(profile)
	sum := sha256.Sum256(append([]byte("article-ai-v2:"), data...))
	return hex.EncodeToString(sum[:])
}

func (s *Store) ArticleAISnapshot(ctx context.Context, id, task string, preview bool) (ArticleAISnapshot, error) {
	tx, err := s.db.BeginTx(ctx, &sql.TxOptions{ReadOnly: true})
	if err != nil {
		return ArticleAISnapshot{}, err
	}
	defer tx.Rollback()
	return loadArticleAISnapshot(ctx, s.queries.WithTx(tx), id, task, preview)
}

func (s *Store) ArticleAICached(ctx context.Context, snapshot ArticleAISnapshot) (bool, error) {
	row, err := s.queries.GetArticleAIResult(ctx, sqlc.GetArticleAIResultParams{ArticleID: snapshot.Article.ID, Task: snapshot.Task})
	if errors.Is(err, sql.ErrNoRows) {
		return false, nil
	}
	return row.ProfileKey == snapshot.ProfileKey && row.ContentHash == snapshot.Article.ContentHash, err
}

// FeaturedAssessment returns a current score using the same inputs as the featured view.
func (s *Store) FeaturedAssessment(ctx context.Context, articleID string) (FeaturedAssessment, error) {
	tx, err := s.db.BeginTx(ctx, &sql.TxOptions{ReadOnly: true})
	if err != nil {
		return FeaturedAssessment{}, err
	}
	defer tx.Rollback()
	q := s.queries.WithTx(tx)
	snapshot, err := loadArticleAISnapshot(ctx, q, articleID, "featured", false)
	if err != nil {
		return FeaturedAssessment{}, err
	}
	row, err := q.GetArticleAIResult(ctx, sqlc.GetArticleAIResultParams{ArticleID: articleID, Task: "featured"})
	if errors.Is(err, sql.ErrNoRows) {
		return FeaturedAssessment{}, ErrNotFound
	}
	if err != nil {
		return FeaturedAssessment{}, err
	}
	if row.ProfileKey != snapshot.ProfileKey || row.ContentHash != snapshot.Article.ContentHash {
		return FeaturedAssessment{}, ErrNotFound
	}
	return FeaturedAssessment{
		ArticleAIScores: ArticleAIScores{Importance: row.Importance, Relevance: row.Relevance, Reason: row.Reason},
		EvaluatedAt:     row.EvaluatedAt,
	}, nil
}

// StartArticleAIRequest 在同一事务内复核输入、预留滚动预算并记录一次即将发出的请求。
func (s *Store) StartArticleAIRequest(ctx context.Context, snapshot ArticleAISnapshot, preview bool, estimate int64, now time.Time) (string, error) {
	id := rand.Text()
	err := s.transaction(ctx, func(q *sqlc.Queries) error {
		current, err := verifyArticleAISnapshot(ctx, q, snapshot, preview)
		if err != nil {
			return err
		}
		if estimate > current.Settings.TokensPerHour {
			return ErrArticleAIRequestBudget
		}
		if err := q.PruneArticleAIAttempts(ctx, now.Add(-time.Hour).UnixMilli()); err != nil {
			return err
		}
		n, err := q.ReserveArticleAIAttempt(ctx, sqlc.ReserveArticleAIAttemptParams{ID: id, StartedAt: now.UnixMilli(), Estimate: estimate})
		if err != nil {
			return err
		}
		if n == 0 {
			return ErrArticleAIBudget
		}
		return q.StartArticleAIUsage(ctx, sqlc.StartArticleAIUsageParams{
			ID: id, Task: snapshot.Task, ModelID: snapshot.ModelID, StartedAt: now.UnixMilli(),
		})
	})
	return id, err
}

func (s *Store) FinishArticleAIRequest(ctx context.Context, id string, input, output sql.NullInt64, now time.Time) error {
	return s.queries.FinishArticleAIUsage(ctx, sqlc.FinishArticleAIUsageParams{
		ID: id, InputTokens: input, OutputTokens: output, FinishedAt: sql.NullInt64{Int64: now.UnixMilli(), Valid: true},
	})
}

func verifyArticleAISnapshot(ctx context.Context, q *sqlc.Queries, snapshot ArticleAISnapshot, preview bool) (ArticleAISnapshot, error) {
	current, err := loadArticleAISnapshot(ctx, q, snapshot.Article.ID, snapshot.Task, preview)
	if err != nil {
		return current, err
	}
	if current.Key != snapshot.Key {
		return current, ErrConflict
	}
	return current, nil
}

func (s *Store) CommitArticleAI(ctx context.Context, snapshot ArticleAISnapshot, scores ArticleAIScores, matches []ArticleAIMatch, input, output sql.NullInt64, now time.Time) error {
	return s.transaction(ctx, func(q *sqlc.Queries) error {
		if _, err := verifyArticleAISnapshot(ctx, q, snapshot, false); err != nil {
			return err
		}
		if snapshot.Task == "classification" {
			if snapshot.Target != "" {
				if err := q.ClearSingleMembership(ctx, sqlc.ClearSingleMembershipParams{ArticleID: snapshot.Article.ID, CategoryID: snapshot.Target}); err != nil {
					return err
				}
				if err := q.RecordPartialAssessment(ctx, sqlc.RecordPartialAssessmentParams{ArticleID: snapshot.Article.ID, CategoryID: snapshot.Target, ContentHash: snapshot.Article.ContentHash, Profile: snapshot.ProfileKey, Evaluated: now.UnixMilli()}); err != nil {
					return err
				}
			} else {
				if err := q.ClearPartialAssessments(ctx, snapshot.Article.ID); err != nil {
					return err
				}
				if err := q.DeleteArticleAIMemberships(ctx, snapshot.Article.ID); err != nil {
					return err
				}
			}
			for _, match := range matches {
				if snapshot.Target != "" && match.ID != snapshot.Target {
					return ErrInvalidInput
				}
				err := q.AddArticleAIMembership(ctx, sqlc.AddArticleAIMembershipParams{
					ArticleID: snapshot.Article.ID, CategoryID: match.ID, Confidence: sql.NullFloat64{Float64: match.Confidence, Valid: true},
					Reason: sql.NullString{String: match.Reason, Valid: true}, ModelRef: sql.NullString{String: snapshot.ModelID, Valid: true},
					CreatedAt: now.UnixMilli(), UpdatedAt: now.UnixMilli(),
				})
				if err != nil {
					return err
				}
			}
		}
		if snapshot.Task == "featured" {
			if err := q.ClearScoringEvidence(ctx, snapshot.Article.ID); err != nil {
				return err
			}
			if d, e := snapshot.Dimensions, snapshot.Evidence; e != nil {
				ceiling, ok := e.Limit()
				if !ok || len(d) != 5 {
					return ErrInvalidInput
				}
				personalized := int64(0)
				if snapshot.Preference != "" {
					personalized = 1
				}
				if err := q.SaveScoringEvidence(ctx, sqlc.SaveScoringEvidenceParams{ArticleID: snapshot.Article.ID, Quality: d[1], Utility: d[2], Gain: d[4], Personalized: personalized, Kind: e.Kind, Sufficiency: e.Sufficiency, Flag: e.Flag, Ceiling: int64(ceiling)}); err != nil {
					return err
				}
				if err := q.ClearAssessmentDimensions(ctx, snapshot.Article.ID); err != nil {
					return err
				}
			} else if len(d) == 5 {
				if err := q.SaveAssessmentDimensions(ctx, sqlc.SaveAssessmentDimensionsParams{ArticleID: snapshot.Article.ID, Quality: d[1], Utility: d[2], Longevity: d[4]}); err != nil {
					return err
				}
			} else if err := q.ClearAssessmentDimensions(ctx, snapshot.Article.ID); err != nil {
				return err
			}
		}
		if snapshot.Target == "" {
			if err := q.SaveArticleAIResult(ctx, sqlc.SaveArticleAIResultParams{
				ArticleID: snapshot.Article.ID, Task: snapshot.Task, InputKey: snapshot.Key, ProfileKey: snapshot.ProfileKey, ContentHash: snapshot.Article.ContentHash,
				ModelID: snapshot.ModelID, ModelRevision: snapshot.ModelRevision, ProviderRevision: snapshot.ProviderRevision, SettingsRevision: snapshot.Settings.ProfileRevision,
				Importance: scores.Importance, Relevance: scores.Relevance, Reason: scores.Reason, InputTokens: input, OutputTokens: output, EvaluatedAt: now.UnixMilli(),
			}); err != nil {
				return err
			}
		}
		if err := q.CompleteAssessment(ctx, sqlc.CompleteAssessmentParams{ArticleID: snapshot.Article.ID, Task: snapshot.Task, Updated: now.UnixMilli()}); err != nil {
			return err
		}
		return q.IncrementSearchGeneration(ctx)
	})
}

const ArticleAIWindow = 7 * 24 * time.Hour

type ArticleAIWork struct {
	Target     string
	ItemID     int64
	Profile    string
	ArticleID  string
	ProviderID string
	ReadyAt    time.Time
}

func (s *Store) NextArticleAI(ctx context.Context, task string, cutoff, now time.Time) (ArticleAIWork, error) {
	tx, err := s.db.BeginTx(ctx, &sql.TxOptions{ReadOnly: true})
	if err != nil {
		return ArticleAIWork{}, err
	}
	defer tx.Rollback()
	profile, err := loadArticleAISnapshot(ctx, s.queries.WithTx(tx), "", task, false)
	if err != nil {
		return ArticleAIWork{}, err
	}
	work := ArticleAIWork{ProviderID: profile.ProviderID}
	if task == "classification" && len(profile.Categories) == 0 {
		return work, nil
	}
	err = tx.QueryRowContext(ctx, "SELECT id,article_id,profile,coalesce(t.category_id,'') FROM assessment_items i LEFT JOIN assessment_targets t ON t.batch=i.batch WHERE state='queued' AND task=? ORDER BY id LIMIT 1", task).Scan(&work.ItemID, &work.ArticleID, &work.Profile, &work.Target)
	if err == nil {
		return work, nil
	}
	if !errors.Is(err, sql.ErrNoRows) {
		return work, err
	}
	work.Profile = profile.ProfileKey
	var deferred sql.NullInt64
	err = tx.QueryRowContext(ctx, `SELECT a.id, d.until_at FROM articles a JOIN feeds f ON f.id=a.feed_id
LEFT JOIN article_ai_deferrals d ON d.article_id=a.id AND d.task=? AND d.until_at>?
WHERE f.archived_at IS NULL AND a.archived_at IS NULL AND a.sort_at>=?
AND NOT EXISTS(SELECT 1 FROM assessment_items i WHERE i.article_id=a.id AND i.task=? AND i.state IN ('queued','running','paused'))
AND NOT EXISTS(SELECT 1 FROM article_ai_results r WHERE r.article_id=a.id AND r.task=? AND r.content_hash=a.content_hash)
ORDER BY d.until_at IS NOT NULL,d.until_at,a.sort_at DESC,a.id DESC LIMIT 1`,
		task, now.UnixMilli(), cutoff.UnixMilli(), task, task).Scan(&work.ArticleID, &deferred)
	if errors.Is(err, sql.ErrNoRows) {
		return work, nil
	}
	if deferred.Valid {
		work.ReadyAt = time.UnixMilli(deferred.Int64)
	}
	return work, err
}

func (s *Store) DeferArticleAI(ctx context.Context, id, task string, until time.Time) error {
	return s.queries.RecordArticleAIDefer(ctx, sqlc.RecordArticleAIDeferParams{ArticleID: id, Task: task, UntilAt: until.UnixMilli()})
}
