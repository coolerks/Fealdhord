-- +goose Up
CREATE TABLE notification_inbox (
    id TEXT PRIMARY KEY,
    source TEXT NOT NULL,
    kind TEXT NOT NULL,
    severity TEXT NOT NULL DEFAULT 'info' CHECK(severity IN ('info', 'success', 'warning', 'error')),
    title TEXT NOT NULL,
    body TEXT NOT NULL DEFAULT '',
    read_at INTEGER NOT NULL DEFAULT 0,
    action_state TEXT NOT NULL DEFAULT 'none' CHECK(action_state IN ('none', 'pending', 'resolved', 'expired')),
    sticky INTEGER NOT NULL DEFAULT 0 CHECK(sticky IN (0, 1)),
    dedupe_key TEXT NOT NULL DEFAULT '',
    occurrence_count INTEGER NOT NULL DEFAULT 1,
    target_json TEXT NOT NULL DEFAULT '{}',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);

CREATE INDEX idx_notification_inbox_action_created ON notification_inbox(action_state, created_at DESC);
CREATE INDEX idx_notification_inbox_read_created ON notification_inbox(read_at, created_at DESC);
CREATE INDEX idx_notification_inbox_dedupe ON notification_inbox(dedupe_key) WHERE dedupe_key <> '';

ALTER TABLE notification_article_events ADD COLUMN refresh_batch_id TEXT NOT NULL DEFAULT '';

-- +goose Down
DROP INDEX IF EXISTS idx_notification_inbox_dedupe;
DROP INDEX IF EXISTS idx_notification_inbox_read_created;
DROP INDEX IF EXISTS idx_notification_inbox_action_created;
DROP TABLE IF EXISTS notification_inbox;
ALTER TABLE notification_article_events DROP COLUMN refresh_batch_id;
