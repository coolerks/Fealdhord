-- +goose Up
CREATE TABLE reading_stats_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  reset_at INTEGER NOT NULL
);
INSERT INTO reading_stats_state(id, reset_at) VALUES (1, 0);

CREATE TABLE article_reading_activity (
  session_id TEXT NOT NULL REFERENCES article_reading_sessions(id) ON DELETE CASCADE,
  day_key TEXT NOT NULL,
  hour INTEGER NOT NULL CHECK (hour BETWEEN 0 AND 23),
  duration_seconds INTEGER NOT NULL CHECK (duration_seconds > 0),
  PRIMARY KEY (session_id, day_key, hour)
);
CREATE INDEX idx_reading_activity_day ON article_reading_activity(day_key, session_id);
INSERT INTO article_reading_activity(session_id, day_key, hour, duration_seconds)
SELECT id, day_key, COALESCE(CAST(strftime('%H', started_at / 1000, 'unixepoch', 'localtime') AS INTEGER), 0), duration_seconds
FROM article_reading_sessions WHERE duration_seconds > 0;

CREATE TABLE chat_usage_records (
  message_id TEXT PRIMARY KEY,
  model_name TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  input_tokens INTEGER NOT NULL,
  output_tokens INTEGER NOT NULL
);
CREATE INDEX idx_chat_usage_created_at ON chat_usage_records(created_at);
-- 历史分支保留原消息的时间、位置、正文和详情。只有已知时间的相同记录才合并。
INSERT INTO chat_usage_records(message_id, model_name, created_at, input_tokens, output_tokens)
SELECT MIN(id), model_name, created_at,
  CASE WHEN json_valid(reply_details) THEN MAX(0, COALESCE(CAST(json_extract(reply_details, '$.inputTokens') AS INTEGER), 0)) ELSE 0 END,
  CASE WHEN json_valid(reply_details) THEN MAX(0, COALESCE(CAST(json_extract(reply_details, '$.outputTokens') AS INTEGER), 0)) ELSE 0 END
FROM messages
WHERE role = 'assistant' AND (status = 'complete' OR reply_details <> '')
GROUP BY created_at, position, model_name, content, reply_details, status, CASE WHEN created_at = 0 THEN id END;

-- +goose StatementBegin
CREATE TRIGGER record_finished_chat_usage
AFTER UPDATE OF status ON messages
WHEN OLD.status = 'running' AND NEW.status <> 'running' AND NEW.role = 'assistant'
  AND (NEW.status = 'complete' OR NEW.reply_details <> '')
BEGIN
  INSERT INTO chat_usage_records(message_id, model_name, created_at, input_tokens, output_tokens)
  VALUES (NEW.id, NEW.model_name, NEW.created_at,
    CASE WHEN json_valid(NEW.reply_details) THEN MAX(0, COALESCE(CAST(json_extract(NEW.reply_details, '$.inputTokens') AS INTEGER), 0)) ELSE 0 END,
    CASE WHEN json_valid(NEW.reply_details) THEN MAX(0, COALESCE(CAST(json_extract(NEW.reply_details, '$.outputTokens') AS INTEGER), 0)) ELSE 0 END)
  ON CONFLICT(message_id) DO NOTHING;
END;
-- +goose StatementEnd

-- +goose Down
DROP TRIGGER record_finished_chat_usage;
DROP TABLE chat_usage_records;
DROP TABLE article_reading_activity;
DROP TABLE reading_stats_state;
