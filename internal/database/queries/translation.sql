-- name: GetArticleTranslation :one
SELECT * FROM article_translations WHERE article_id=? AND target_lang=? AND source_mode=?;

-- name: ListTranslationProgress :many
SELECT updated_at, delta_json FROM article_translation_progress
WHERE article_id=? AND target_lang=? AND source_mode=? ORDER BY updated_at;

-- name: ClearTranslationProgress :exec
DELETE FROM article_translation_progress WHERE article_id=? AND target_lang=? AND source_mode=?;

-- name: AppendTranslationProgress :execrows
INSERT INTO article_translation_progress(article_id, target_lang, source_mode, updated_at, delta_json)
SELECT t.article_id,t.target_lang,t.source_mode,sqlc.arg(updated_at),sqlc.arg(delta_json)
FROM article_translations t
JOIN articles a ON a.id=t.article_id AND a.content_hash=t.content_hash
JOIN feeds f ON f.id=a.feed_id AND f.archived_at IS NULL
WHERE t.article_id=sqlc.arg(article_id) AND t.target_lang=sqlc.arg(target_lang) AND t.source_mode=sqlc.arg(source_mode)
 AND t.status='translating' AND t.content_hash=sqlc.arg(content_hash) AND t.source_version=sqlc.arg(source_version)
 AND (t.source_mode='feed' OR EXISTS (
  SELECT 1 FROM reader_contents r WHERE r.article_id=a.id AND r.content_hash=a.content_hash AND r.source_version=t.source_version
 ));

-- name: GetCurrentTranslationSource :one
SELECT a.content_hash, a.title, a.summary, COALESCE(r.source_version,'') AS reader_source_version
FROM articles a JOIN feeds f ON f.id=a.feed_id
LEFT JOIN reader_contents r ON r.article_id=a.id AND r.content_hash=a.content_hash
WHERE a.id=? AND f.archived_at IS NULL;

-- name: GetTranslationBodyText :one
SELECT CAST(CASE WHEN sqlc.arg(source_mode)='reader' THEN r.content_text ELSE a.content_text END AS TEXT)
FROM articles a
LEFT JOIN reader_contents r ON r.article_id=a.id AND r.content_hash=a.content_hash
WHERE a.id=sqlc.arg(article_id)
 AND ((sqlc.arg(source_mode)='reader' AND r.source_version=sqlc.arg(source_version))
   OR (sqlc.arg(source_mode)='feed' AND a.content_hash=sqlc.arg(source_version)));

-- name: SaveArticleTranslation :exec
INSERT INTO article_translations(
 article_id,target_lang,source_mode,content_hash,detected_lang,status,
 translated_title,translated_summary,blocks_json,translated_blocks,total_blocks,
 model_id,input_tokens,output_tokens,error_code,updated_at,source_version,checkpoint_json
) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
ON CONFLICT(article_id,target_lang,source_mode) DO UPDATE SET
 content_hash=excluded.content_hash,
 detected_lang=excluded.detected_lang,
 status=excluded.status,
 translated_title=excluded.translated_title,
 translated_summary=excluded.translated_summary,
 blocks_json=excluded.blocks_json,
 translated_blocks=excluded.translated_blocks,
 total_blocks=excluded.total_blocks,
 model_id=excluded.model_id,
 input_tokens=excluded.input_tokens,
 output_tokens=excluded.output_tokens,
 error_code=excluded.error_code,
 updated_at=excluded.updated_at,
 source_version=excluded.source_version,
 checkpoint_json=excluded.checkpoint_json;

-- name: DeleteArticleTranslations :exec
DELETE FROM article_translations WHERE article_id=? AND target_lang=?;

-- name: DeleteAllArticleTranslations :exec
DELETE FROM article_translations WHERE article_id=?;

-- name: GetArticleForTranslation :one
SELECT a.id,a.feed_id,a.title,a.summary,a.content_html,a.content_text,a.url,a.content_hash,
 f.url AS feed_url,f.auto_translate_mode
FROM articles a JOIN feeds f ON f.id=a.feed_id
WHERE a.id=? AND f.archived_at IS NULL;

-- name: GetTranslationProvider :one
SELECT * FROM translation_providers WHERE id=?;

-- name: ListTranslationProviders :many
SELECT * FROM translation_providers ORDER BY id;

-- name: SaveTranslationProvider :exec
INSERT INTO translation_providers(id,app_id,region,endpoint,edition,credential_ref,updated_at)
VALUES(?,?,?,?,?,?,?)
ON CONFLICT(id) DO UPDATE SET
 app_id=excluded.app_id,
 region=excluded.region,
 endpoint=excluded.endpoint,
 edition=excluded.edition,
 credential_ref=excluded.credential_ref,
 updated_at=excluded.updated_at;

-- name: DeleteTranslationProvider :exec
DELETE FROM translation_providers WHERE id=?;
