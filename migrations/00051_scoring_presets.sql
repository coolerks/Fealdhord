-- +goose Up
CREATE TABLE IF NOT EXISTS scoring_policy (
 id INTEGER PRIMARY KEY CHECK(id=1), relevance INTEGER NOT NULL, quality INTEGER NOT NULL,
 utility INTEGER NOT NULL, importance INTEGER NOT NULL, gain INTEGER NOT NULL,
 minimum_score INTEGER NOT NULL, minimum_quality INTEGER NOT NULL
);
INSERT OR IGNORE INTO scoring_policy VALUES(1,15,30,20,10,25,75,60);
CREATE TABLE IF NOT EXISTS scoring_evidence (
 article_id TEXT PRIMARY KEY REFERENCES articles(id) ON DELETE CASCADE,
 quality REAL NOT NULL, utility REAL NOT NULL, gain REAL NOT NULL, personalized INTEGER NOT NULL,
 kind TEXT NOT NULL, sufficiency TEXT NOT NULL, flag TEXT NOT NULL, ceiling INTEGER NOT NULL
);
CREATE VIEW IF NOT EXISTS scoring_totals AS
 SELECT r.article_id, e.article_id IS NOT NULL AS modern, e.quality, e.sufficiency, e.flag,
 p.minimum_score, p.minimum_quality,
 CASE WHEN e.article_id IS NULL THEN l.total
 ELSE min(e.ceiling / 100.0, (e.quality*p.quality + e.utility*p.utility + e.gain*p.gain + r.importance*p.importance +
 r.relevance*p.relevance*e.personalized) / (100 - p.relevance*(1-e.personalized))) END AS total
 FROM article_ai_results r CROSS JOIN scoring_policy p
 JOIN assessment_totals l ON l.article_id=r.article_id
 LEFT JOIN scoring_evidence e ON e.article_id=r.article_id
 WHERE r.task='featured';
-- +goose Down
DROP VIEW scoring_totals;
DROP TABLE scoring_evidence;
DROP TABLE scoring_policy;
