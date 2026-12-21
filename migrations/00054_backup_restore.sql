-- +goose Up
ALTER TABLE conversations ADD COLUMN restored_read_only INTEGER NOT NULL DEFAULT 0 CHECK(restored_read_only IN (0, 1));

-- +goose Down
ALTER TABLE conversations DROP COLUMN restored_read_only;
