-- +goose Up
ALTER TABLE articles ADD COLUMN archived_at INTEGER;
CREATE INDEX idx_articles_archived_at ON articles(archived_at);

CREATE TABLE deleted_article_identities (
  feed_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  value TEXT NOT NULL,
  deleted_at INTEGER NOT NULL,
  PRIMARY KEY (feed_id, kind, value)
);
CREATE INDEX idx_deleted_article_identities_feed ON deleted_article_identities(feed_id, deleted_at);

ALTER TABLE feeds ADD COLUMN system_kind TEXT NOT NULL DEFAULT '';
ALTER TABLE feeds ADD COLUMN auto_read_mode TEXT NOT NULL DEFAULT 'global';
ALTER TABLE feeds ADD COLUMN auto_read_days INTEGER;
ALTER TABLE feeds ADD COLUMN auto_read_basis TEXT NOT NULL DEFAULT 'fetched_at';
ALTER TABLE feeds ADD COLUMN auto_read_skip_favorites INTEGER NOT NULL DEFAULT 1;

-- +goose Down
DROP INDEX IF EXISTS idx_deleted_article_identities_feed;
DROP TABLE IF EXISTS deleted_article_identities;
DROP INDEX IF EXISTS idx_articles_archived_at;
