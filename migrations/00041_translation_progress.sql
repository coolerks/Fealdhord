-- +goose Up
CREATE TABLE article_translation_progress (
 article_id TEXT NOT NULL,
 target_lang TEXT NOT NULL,
 source_mode TEXT NOT NULL,
 updated_at INTEGER NOT NULL,
 delta_json TEXT NOT NULL CHECK (json_valid(delta_json)),
 PRIMARY KEY (article_id, target_lang, source_mode, updated_at),
 FOREIGN KEY (article_id, target_lang, source_mode)
   REFERENCES article_translations(article_id, target_lang, source_mode) ON DELETE CASCADE
) WITHOUT ROWID;

-- Reevaluate former Cyrillic-only Russian skips with the stricter detector.
DELETE FROM article_translations WHERE target_lang='ru' AND status='skipped_same_lang';

-- +goose Down
DROP TABLE article_translation_progress;
