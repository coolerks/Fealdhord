-- +goose Up
CREATE TABLE IF NOT EXISTS assessment_items (
 id INTEGER PRIMARY KEY, batch TEXT NOT NULL, article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
 task TEXT NOT NULL CHECK(task IN ('classification','featured')), profile TEXT NOT NULL,
 state TEXT NOT NULL, code TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, updated INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS assessment_active ON assessment_items(article_id,task) WHERE state IN ('queued','running','paused');
CREATE INDEX IF NOT EXISTS assessment_recent ON assessment_items(article_id,task,id DESC);
CREATE INDEX IF NOT EXISTS assessment_queue ON assessment_items(state,id);
CREATE INDEX IF NOT EXISTS assessment_batch ON assessment_items(batch,state);
CREATE TABLE IF NOT EXISTS assessment_preferences(id INTEGER PRIMARY KEY CHECK(id=1),prompt TEXT NOT NULL);
INSERT OR IGNORE INTO assessment_preferences VALUES(1,'');
CREATE TABLE IF NOT EXISTS assessment_rules(category_id TEXT PRIMARY KEY REFERENCES categories(id) ON DELETE CASCADE,
 enabled INTEGER NOT NULL, inclusion TEXT NOT NULL, exclusion TEXT NOT NULL, strategy TEXT NOT NULL);
-- +goose Down
DROP TABLE assessment_rules;
DROP TABLE assessment_preferences;
DROP TABLE assessment_items;
