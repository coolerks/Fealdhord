-- +goose Up
CREATE TABLE article_reading_sessions (
  id TEXT PRIMARY KEY,
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  started_at INTEGER NOT NULL,
  last_active_at INTEGER NOT NULL,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  is_reread INTEGER NOT NULL DEFAULT 0,
  day_key TEXT NOT NULL
);
CREATE INDEX idx_reading_sessions_day ON article_reading_sessions(day_key, started_at DESC);
CREATE INDEX idx_reading_sessions_article ON article_reading_sessions(article_id, last_active_at DESC);

-- +goose Down
DROP INDEX IF EXISTS idx_reading_sessions_article;
DROP INDEX IF EXISTS idx_reading_sessions_day;
DROP TABLE IF EXISTS article_reading_sessions;
