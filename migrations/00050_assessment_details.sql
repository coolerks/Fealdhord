-- +goose Up
CREATE TABLE IF NOT EXISTS assessment_weights (
 id INTEGER PRIMARY KEY CHECK(id=1), relevance INTEGER NOT NULL, quality INTEGER NOT NULL,
 utility INTEGER NOT NULL, importance INTEGER NOT NULL, longevity INTEGER NOT NULL
);
INSERT OR IGNORE INTO assessment_weights VALUES(1,35,25,20,10,10);
CREATE TABLE IF NOT EXISTS assessment_dimensions (
 article_id TEXT PRIMARY KEY REFERENCES articles(id) ON DELETE CASCADE,
 quality REAL NOT NULL, utility REAL NOT NULL, longevity REAL NOT NULL
);
CREATE VIEW IF NOT EXISTS assessment_totals AS
 SELECT r.article_id, CASE WHEN d.article_id IS NULL THEN 0.6*r.importance+0.4*r.relevance
 ELSE (r.relevance*w.relevance+d.quality*w.quality+d.utility*w.utility+r.importance*w.importance+d.longevity*w.longevity)/100.0 END AS total
 FROM article_ai_results r CROSS JOIN assessment_weights w LEFT JOIN assessment_dimensions d ON d.article_id=r.article_id WHERE r.task='featured';
CREATE TABLE IF NOT EXISTS assessment_targets(batch TEXT PRIMARY KEY,category_id TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS assessment_partial (
 article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE, category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
 profile TEXT NOT NULL, content_hash TEXT NOT NULL, evaluated INTEGER NOT NULL, PRIMARY KEY(article_id,category_id)
);
CREATE TABLE IF NOT EXISTS assessment_feedback (
 article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE, task TEXT NOT NULL, category_id TEXT NOT NULL,
 verdict INTEGER NOT NULL CHECK(verdict IN (-1,1)), updated INTEGER NOT NULL, PRIMARY KEY(article_id,task,category_id)
);
-- +goose Down
DROP TABLE assessment_feedback;
DROP TABLE assessment_partial;
DROP TABLE assessment_targets;
DROP VIEW assessment_totals;
DROP TABLE assessment_dimensions;
DROP TABLE assessment_weights;
