-- +goose Up
CREATE TABLE IF NOT EXISTS today_briefings (
  date_key TEXT PRIMARY KEY,
  fingerprint TEXT NOT NULL DEFAULT '',
  report_json TEXT NOT NULL DEFAULT '',
  sources_json TEXT NOT NULL DEFAULT '[]',
  model_name TEXT NOT NULL DEFAULT '',
  generated_at INTEGER NOT NULL DEFAULT 0
);

-- +goose Down
DROP TABLE IF EXISTS today_briefings;
