package database

import (
	"crypto/sha256"
	"encoding/hex"
	"path/filepath"
	"testing"
	"time"

	"github.com/coolerks/Fealdhord/internal/database/sqlc"
	"github.com/pressly/goose/v3"
)

func TestArticleAIUpgradeRetainsValidProfilesAndExistingUsage(t *testing.T) {
	ctx := t.Context()
	file := filepath.Join(t.TempDir(), "article-ai-v45.db")
	old, err := openWithMigrations(ctx, file, sqlMigrationsBefore(t, "00046"), goose.WithGoMigrations(
		goose.NewGoMigration(21, &goose.GoFunc{RunTx: repairNotificationSchema}, nil),
		goose.NewGoMigration(22, &goose.GoFunc{RunTx: repairAISchema}, nil),
	))
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = old.Close() }()
	if _, err := old.db.ExecContext(ctx, `
		INSERT INTO ai_providers (id,name,protocol,base_url,enabled,created_at,updated_at)
		VALUES ('provider','测试服务','responses','https://example.test',1,1,1);
		INSERT INTO ai_models (id,provider_id,model,display_name,enabled,created_at,updated_at)
		VALUES ('model','provider','mock','测试模型',1,1,1);
		INSERT INTO model_assignments(task_type,model_id) VALUES ('featured','model'),('classification','model');
		UPDATE article_ai_settings SET featured=1,classification=1 WHERE id=1;
	`); err != nil {
		t.Fatal(err)
	}
	if _, err := old.SaveCategory(ctx, CategoryInput{Name: "开发"}); err != nil {
		t.Fatal(err)
	}
	feed, err := old.EnsureFeed(ctx, "https://example.test/rss", "订阅")
	if err != nil {
		t.Fatal(err)
	}
	now := time.Now()
	id, _, err := upsertArticle(ctx, old.queries, ArticleInput{FeedID: feed, GUID: "article", Text: "原文"})
	if err != nil {
		t.Fatal(err)
	}
	for _, task := range []string{"classification", "featured"} {
		snapshot, err := loadAssessmentSnapshot(ctx, old.queries, id, task, false, true)
		if err != nil {
			t.Fatal(err)
		}
		legacy, err := legacyArticleAIProfileJSON(snapshot)
		if err != nil {
			t.Fatal(err)
		}
		profile := sha256.Sum256(append([]byte("article-ai-v1:"), legacy...))
		if err := old.queries.SaveArticleAIResult(ctx, sqlc.SaveArticleAIResultParams{
			ArticleID: id, Task: task, ProfileKey: hex.EncodeToString(profile[:]), ContentHash: snapshot.Article.ContentHash,
			ModelID: snapshot.ModelID, ModelRevision: snapshot.ModelRevision, ProviderRevision: snapshot.ProviderRevision,
			SettingsRevision: snapshot.Settings.ProfileRevision, Importance: .9, Relevance: .85, EvaluatedAt: now.UnixMilli(),
		}); err != nil {
			t.Fatal(err)
		}
	}
	if err := old.Close(); err != nil {
		t.Fatal(err)
	}
	store, err := Open(ctx, file)
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = store.Close() }()
	if backups, err := filepath.Glob(file + ".backups/before-v45-*.db"); err != nil || len(backups) != 1 {
		t.Fatalf("v45 升级快照：%v %v", backups, err)
	}
	for _, task := range []string{"classification", "featured"} {
		snapshot, err := store.ArticleAISnapshot(ctx, id, task, false)
		if err != nil {
			t.Fatal(err)
		}
		if cached, err := store.ArticleAICached(ctx, snapshot); err != nil || !cached {
			t.Fatalf("升级后 %s 缓存未保留：%t %v", task, cached, err)
		}
	}
	stats, err := store.GetReadingStats(ctx, ReadingStatsFilter{Now: now})
	if err != nil || stats.AI.EvaluationCount != 2 {
		t.Fatalf("历史用量未保留：%+v %v", stats.AI, err)
	}
}
