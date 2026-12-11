-- +goose Up
CREATE TABLE IF NOT EXISTS feed_restricted_targets (
    feed_id TEXT PRIMARY KEY REFERENCES feeds(id) ON DELETE CASCADE,
    feed_url TEXT NOT NULL,
    targets_json TEXT NOT NULL
);

-- +goose Down
DROP TABLE feed_restricted_targets;
