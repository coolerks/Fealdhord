-- +goose Up
ALTER TABLE conversations ADD COLUMN workspace_root TEXT NOT NULL DEFAULT '';

-- +goose Down
SELECT 1;
