-- name: GetArticleAISettings :one
SELECT * FROM article_ai_settings WHERE id=1;

-- name: SaveArticleAISettings :one
UPDATE article_ai_settings SET
 profile_revision=CASE WHEN classification<>sqlc.arg(classification) OR featured<>sqlc.arg(featured) OR prompt<>sqlc.arg(prompt)
  THEN revision+1 ELSE profile_revision END,
 classification=sqlc.arg(classification),featured=sqlc.arg(featured),prompt=sqlc.arg(prompt),
 requests_per_hour=sqlc.arg(requests_per_hour),tokens_per_hour=sqlc.arg(tokens_per_hour),
 minimum_importance=sqlc.arg(minimum_importance),minimum_relevance=sqlc.arg(minimum_relevance),
 auto_translate=sqlc.arg(auto_translate),auto_translate_scope=sqlc.arg(auto_translate_scope),
 translate_on_open=sqlc.arg(translate_on_open),translation_target_lang=sqlc.arg(translation_target_lang),
 translation_prompt=sqlc.arg(translation_prompt),
 translation_batch_kib=COALESCE(sqlc.narg(translation_batch_kib),translation_batch_kib),
 translation_engine=COALESCE(sqlc.narg(translation_engine),translation_engine),
 summarize_on_open=COALESCE(sqlc.narg(summarize_on_open),summarize_on_open),
 summary_han_limit=COALESCE(sqlc.narg(summary_han_limit),summary_han_limit),
 summary_english_limit=COALESCE(sqlc.narg(summary_english_limit),summary_english_limit),
 revision=revision+1
WHERE id=1 AND revision=sqlc.arg(revision) RETURNING *;

-- name: SetArticleAITranslationEngine :one
UPDATE article_ai_settings
SET translation_engine=sqlc.arg(engine), revision=revision+1
WHERE id=1 AND revision=sqlc.arg(revision) RETURNING *;

-- name: ArticleAIInput :one
SELECT a.id, a.content_hash, substr(a.title,1,512) AS title, substr(a.summary,1,2048) AS summary,
 substr(a.content_text,1,4096) AS body
FROM articles a JOIN feeds f ON f.id=a.feed_id
WHERE a.id=? AND f.archived_at IS NULL AND a.archived_at IS NULL;

-- name: GetArticleAIResult :one
SELECT * FROM article_ai_results WHERE article_id=? AND task=?;

-- name: SaveArticleAIResult :exec
INSERT INTO article_ai_results(article_id,task,input_key,profile_key,content_hash,model_id,model_revision,provider_revision,settings_revision,importance,relevance,reason,input_tokens,output_tokens,evaluated_at)
VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
ON CONFLICT(article_id,task) DO UPDATE SET input_key=excluded.input_key,profile_key=excluded.profile_key,content_hash=excluded.content_hash,
 model_id=excluded.model_id,model_revision=excluded.model_revision,provider_revision=excluded.provider_revision,
 settings_revision=excluded.settings_revision,importance=excluded.importance,relevance=excluded.relevance,reason=excluded.reason,
 input_tokens=excluded.input_tokens,output_tokens=excluded.output_tokens,evaluated_at=excluded.evaluated_at;

-- name: DeleteArticleAIMemberships :exec
DELETE FROM article_categories WHERE article_id=? AND source='ai';

-- name: AddArticleAIMembership :exec
INSERT INTO article_categories(article_id,category_id,source,state,confidence,reason,model_ref,created_at,updated_at)
VALUES(?,?,'ai','included',?,?,?,?,?);

-- name: PruneArticleAIAttempts :exec
DELETE FROM article_ai_attempts WHERE started_at<=?;

-- name: ReserveArticleAIAttempt :execrows
INSERT INTO article_ai_attempts(id,started_at,estimated_tokens)
SELECT ?,?,sqlc.arg(estimate)
WHERE (SELECT count(*) FROM article_ai_attempts)<(SELECT requests_per_hour FROM article_ai_settings WHERE id=1)
 AND (SELECT CAST(COALESCE(sum(estimated_tokens),0) AS INTEGER) FROM article_ai_attempts)+sqlc.arg(estimate)<=(SELECT tokens_per_hour FROM article_ai_settings WHERE id=1);

-- name: IncrementSearchGeneration :exec
UPDATE search_state SET generation=generation+1 WHERE id=1;

-- name: RecordArticleAIDefer :exec
INSERT INTO article_ai_deferrals(article_id,task,until_at) VALUES(?,?,?)
ON CONFLICT(article_id,task) DO UPDATE SET until_at=excluded.until_at;

-- name: StartArticleAIUsage :exec
INSERT INTO article_ai_usage(id, task, model_id, started_at) VALUES(?,?,?,?);

-- name: FinishArticleAIUsage :exec
UPDATE article_ai_usage SET finished_at=?, input_tokens=?, output_tokens=? WHERE id=?;

-- name: ArticleAICategories :many
SELECT c.id,c.name,CAST(c.description || CASE WHEN r.category_id IS NULL THEN '' ELSE
 char(10)||'strategy: '||r.strategy||char(10)||'include: '||r.inclusion||char(10)||'exclude: '||r.exclusion END AS TEXT) AS description
FROM categories c LEFT JOIN assessment_rules r ON r.category_id=c.id WHERE coalesce(r.enabled,1)=1 ORDER BY c.id LIMIT 129;

-- name: ReadingPreference :one
SELECT prompt FROM assessment_preferences WHERE id=1;

-- name: CompleteAssessment :exec
UPDATE assessment_items SET state='done',code='',updated=? WHERE article_id=? AND task=? AND state='running';

-- name: LegacyAssessmentCategories :many
SELECT id,name,description FROM categories ORDER BY id LIMIT 129;

-- name: SaveAssessmentDimensions :exec
INSERT OR REPLACE INTO assessment_dimensions(article_id,quality,utility,longevity) VALUES(?,?,?,?);

-- name: ClearAssessmentDimensions :exec
DELETE FROM assessment_dimensions WHERE article_id=?;

-- name: ClearSingleMembership :exec
DELETE FROM article_categories WHERE source='ai' AND article_id=? AND category_id=?;

-- name: RecordPartialAssessment :exec
INSERT OR REPLACE INTO assessment_partial(article_id,category_id,profile,content_hash,evaluated) VALUES(?,?,?,?,?);

-- name: ClearPartialAssessments :exec
DELETE FROM assessment_partial WHERE article_id=?;

-- name: AssessmentExamples :many
SELECT substr(a.title,1,120) AS title,b.verdict,b.category_id FROM assessment_feedback b
JOIN articles a ON a.id=b.article_id JOIN feeds f ON f.id=a.feed_id
WHERE b.task=? AND f.archived_at IS NULL AND a.archived_at IS NULL
ORDER BY b.updated DESC,b.article_id,b.category_id LIMIT 6;

-- name: SaveScoringEvidence :exec
INSERT OR REPLACE INTO scoring_evidence(article_id,quality,utility,gain,personalized,kind,sufficiency,flag,ceiling) VALUES(?,?,?,?,?,?,?,?,?);

-- name: ClearScoringEvidence :exec
DELETE FROM scoring_evidence WHERE article_id=?;
