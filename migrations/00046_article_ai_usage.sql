-- +goose Up
CREATE TABLE article_ai_usage (
  id TEXT PRIMARY KEY,
  task TEXT NOT NULL CHECK (task IN ('classification', 'featured')),
  model_id TEXT NOT NULL,
  started_at INTEGER NOT NULL,
  finished_at INTEGER,
  input_tokens INTEGER,
  output_tokens INTEGER
);
CREATE INDEX idx_article_ai_usage_started_at ON article_ai_usage(started_at);
-- 旧库只有每篇文章各用途的最后一个结果，按已有记录保留历史。
INSERT INTO article_ai_usage(id, task, model_id, started_at, finished_at, input_tokens, output_tokens)
SELECT 'legacy:' || task || ':' || article_id, task, model_id, evaluated_at, evaluated_at, input_tokens, output_tokens
FROM article_ai_results;

-- +goose Down
DROP TABLE article_ai_usage;
