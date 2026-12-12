package database

import (
	"context"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"errors"

	"github.com/coolerks/Fealdhord/internal/database/sqlc"
)

// 迁移 47 将仍适用的旧结果提升到独立用途的缓存键。
func migrateArticleAIProfiles(ctx context.Context, tx *sql.Tx) error {
	for _, task := range []string{"classification", "featured"} {
		snapshot, err := loadAssessmentSnapshot(ctx, sqlc.New(tx), "", task, true, true)
		if errors.Is(err, ErrArticleAIModel) || errors.Is(err, ErrArticleAICategories) {
			continue
		}
		if err != nil {
			return err
		}
		if task == "featured" {
			// 历史精选始终使用相同的评分提示，分类设置和启停不会改变评分。
			_, err = tx.ExecContext(ctx, `UPDATE article_ai_results SET profile_key=?
WHERE task='featured' AND profile_key<>'' AND model_id=? AND model_revision=? AND provider_revision=?`,
				snapshot.ProfileKey, snapshot.ModelID, snapshot.ModelRevision, snapshot.ProviderRevision)
		} else {
			legacy, encodeErr := legacyArticleAIProfileJSON(snapshot)
			if encodeErr != nil {
				return encodeErr
			}
			sum := sha256.Sum256(append([]byte("article-ai-v1:"), legacy...))
			_, err = tx.ExecContext(ctx, `UPDATE article_ai_results SET profile_key=? WHERE task='classification' AND profile_key=?`,
				snapshot.ProfileKey, hex.EncodeToString(sum[:]))
		}
		if err != nil {
			return err
		}
	}
	return nil
}

// 保留 00011 的序列化顺序和字段，旧评分可以直接用于新阈值。
func legacyArticleAIProfileJSON(snapshot ArticleAISnapshot) ([]byte, error) {
	type profileSettings struct {
		ID             int64  `json:"id"`
		Classification int64  `json:"classification"`
		Featured       int64  `json:"featured"`
		Prompt         string `json:"prompt"`
		Revision       int64  `json:"revision"`
	}
	settings := snapshot.Settings
	return json.Marshal(struct {
		Article          sqlc.ArticleAIInputRow
		Settings         profileSettings
		Categories       []sqlc.ArticleAICategoriesRow
		ModelID          string
		ModelRevision    int64
		ProviderRevision int64
		Task             string
		Key              string
		ProfileKey       string
	}{
		Settings: profileSettings{ID: settings.ID, Classification: settings.Classification, Featured: settings.Featured,
			Prompt: settings.Prompt, Revision: settings.ProfileRevision},
		Categories: snapshot.Categories, ModelID: snapshot.ModelID, ModelRevision: snapshot.ModelRevision,
		ProviderRevision: snapshot.ProviderRevision, Task: snapshot.Task,
	})
}
