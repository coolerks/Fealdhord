-- +goose Up
CREATE TABLE article_highlights (
  id TEXT PRIMARY KEY,
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  content_version TEXT NOT NULL DEFAULT '',
  target_side TEXT NOT NULL DEFAULT 'original' CHECK(target_side IN ('original', 'translation')),
  target_lang TEXT NOT NULL DEFAULT '',
  block_id TEXT NOT NULL DEFAULT '',
  exact TEXT NOT NULL,
  prefix TEXT NOT NULL DEFAULT '',
  suffix TEXT NOT NULL DEFAULT '',
  start_offset INTEGER NOT NULL DEFAULT 0,
  color TEXT NOT NULL DEFAULT '#fde68a',
  note TEXT NOT NULL DEFAULT '',
  orphaned INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_article_highlights_article ON article_highlights(article_id, created_at DESC);
CREATE INDEX idx_article_highlights_updated ON article_highlights(updated_at DESC);

-- +goose Down
DROP INDEX IF EXISTS idx_article_highlights_updated;
DROP INDEX IF EXISTS idx_article_highlights_article;
DROP TABLE IF EXISTS article_highlights;
