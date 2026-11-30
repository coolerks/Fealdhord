-- +goose Up
ALTER TABLE scheduled_runs ADD COLUMN session_id TEXT NOT NULL DEFAULT '';
ALTER TABLE scheduled_runs ADD COLUMN input_snapshot TEXT NOT NULL DEFAULT '';
ALTER TABLE scheduled_runs ADD COLUMN output_snapshot TEXT NOT NULL DEFAULT '';
CREATE INDEX scheduled_runs_session ON scheduled_runs(task_id, session_id, occurrence DESC);

-- +goose Down
SELECT 1;
