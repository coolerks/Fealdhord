-- +goose Up
ALTER TABLE feed_icon_attempts ADD COLUMN attempted_at INTEGER NOT NULL DEFAULT 0;
ALTER TABLE feed_icon_attempts ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0;
UPDATE feed_icon_attempts
SET attempted_at = CAST(strftime('%s', 'now') AS INTEGER) * 1000
WHERE attempted_at = 0;

-- +goose Down
ALTER TABLE feed_icon_attempts DROP COLUMN pinned;
ALTER TABLE feed_icon_attempts DROP COLUMN attempted_at;
