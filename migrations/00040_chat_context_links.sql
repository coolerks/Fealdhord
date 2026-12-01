-- +goose Up
CREATE TABLE conversation_context_links (
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  context_type TEXT NOT NULL CHECK (context_type IN ('article', 'category')),
  context_id TEXT NOT NULL,
  context_title TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  PRIMARY KEY (conversation_id, context_type, context_id)
);

CREATE INDEX idx_conv_context_lookup ON conversation_context_links(context_type, context_id, created_at DESC);

ALTER TABLE messages ADD COLUMN quote_text TEXT NOT NULL DEFAULT '';

INSERT OR IGNORE INTO conversation_context_links (conversation_id, context_type, context_id, context_title, created_at)
SELECT id, scope_type, scope_id, title, created_at
FROM conversations
WHERE scope_type IN ('article', 'category') AND scope_id <> '';

UPDATE conversations
SET scope_type = 'global',
    scope_id = '',
    workspace_day = CASE
      WHEN workspace_day = '' THEN COALESCE(strftime('%Y-%m-%d', created_at / 1000, 'unixepoch'), '')
      ELSE workspace_day
    END
WHERE scope_type IN ('article', 'category');

-- +goose Down
SELECT 1;
