-- +goose Up
ALTER TABLE conversations ADD COLUMN scheduled_task_id TEXT NOT NULL DEFAULT '';
CREATE INDEX conversations_scheduled_task ON conversations(scheduled_task_id, updated_at DESC, id);

-- +goose Down
SELECT 1;
