-- +goose Up
CREATE TABLE IF NOT EXISTS feed_icon_attempts (
    feed_id TEXT PRIMARY KEY REFERENCES feeds(id) ON DELETE CASCADE
);
INSERT OR IGNORE INTO feed_icon_attempts(feed_id)
SELECT id FROM feeds WHERE icon_url <> '' OR custom_icon_url <> '';

-- +goose Down
DROP TABLE IF EXISTS feed_icon_attempts;
