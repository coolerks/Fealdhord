-- +goose Up
DROP TRIGGER IF EXISTS articles_fts_update;
DROP TRIGGER IF EXISTS articles_fts_delete;
DROP TRIGGER IF EXISTS articles_fts_insert;
DROP TABLE IF EXISTS article_fts;

ALTER TABLE articles ADD COLUMN search_translated_text TEXT NOT NULL DEFAULT '';
ALTER TABLE articles ADD COLUMN search_feed_title TEXT NOT NULL DEFAULT '';
ALTER TABLE articles ADD COLUMN search_extra_cjk TEXT NOT NULL DEFAULT '';

UPDATE articles
SET search_feed_title = COALESCE((SELECT f.title FROM feeds f WHERE f.id = articles.feed_id), '');

UPDATE articles
SET search_translated_text = COALESCE((
  SELECT trim(t.translated_title || char(10) || t.translated_summary, char(10))
  FROM article_translations t
  WHERE t.article_id = articles.id
    AND t.source_mode = 'summary'
    AND t.content_hash = articles.content_hash
    AND (t.status = 'completed' OR (t.status = 'pending' AND t.translated_title <> ''))
  ORDER BY t.updated_at DESC
  LIMIT 1
), '');

CREATE VIRTUAL TABLE article_fts USING fts5(
  title,
  author,
  summary,
  content_text,
  cjk_terms,
  search_translated_text,
  search_feed_title,
  search_extra_cjk,
  content='articles',
  content_rowid='rowid',
  tokenize='unicode61'
);

-- +goose StatementBegin
CREATE TRIGGER articles_fts_insert AFTER INSERT ON articles BEGIN
  INSERT INTO article_fts(rowid,title,author,summary,content_text,cjk_terms,search_translated_text,search_feed_title,search_extra_cjk)
  VALUES (new.rowid,new.title,new.author,new.summary,new.content_text,new.cjk_terms,new.search_translated_text,new.search_feed_title,new.search_extra_cjk);
END;
-- +goose StatementEnd

-- +goose StatementBegin
CREATE TRIGGER articles_fts_delete AFTER DELETE ON articles BEGIN
  INSERT INTO article_fts(article_fts,rowid,title,author,summary,content_text,cjk_terms,search_translated_text,search_feed_title,search_extra_cjk)
  VALUES ('delete',old.rowid,old.title,old.author,old.summary,old.content_text,old.cjk_terms,old.search_translated_text,old.search_feed_title,old.search_extra_cjk);
END;
-- +goose StatementEnd

-- +goose StatementBegin
CREATE TRIGGER articles_fts_update AFTER UPDATE OF title,author,summary,content_text,cjk_terms,search_translated_text,search_feed_title,search_extra_cjk ON articles BEGIN
  INSERT INTO article_fts(article_fts,rowid,title,author,summary,content_text,cjk_terms,search_translated_text,search_feed_title,search_extra_cjk)
  VALUES ('delete',old.rowid,old.title,old.author,old.summary,old.content_text,old.cjk_terms,old.search_translated_text,old.search_feed_title,old.search_extra_cjk);
  INSERT INTO article_fts(rowid,title,author,summary,content_text,cjk_terms,search_translated_text,search_feed_title,search_extra_cjk)
  VALUES (new.rowid,new.title,new.author,new.summary,new.content_text,new.cjk_terms,new.search_translated_text,new.search_feed_title,new.search_extra_cjk);
END;
-- +goose StatementEnd

INSERT INTO article_fts(article_fts) VALUES('rebuild');

-- +goose Down
DROP TRIGGER IF EXISTS articles_fts_update;
DROP TRIGGER IF EXISTS articles_fts_delete;
DROP TRIGGER IF EXISTS articles_fts_insert;
DROP TABLE IF EXISTS article_fts;
CREATE VIRTUAL TABLE article_fts USING fts5(title,author,summary,content_text,cjk_terms,content='articles',content_rowid='rowid',tokenize='unicode61');
-- +goose StatementBegin
CREATE TRIGGER articles_fts_insert AFTER INSERT ON articles BEGIN
 INSERT INTO article_fts(rowid,title,author,summary,content_text,cjk_terms) VALUES (new.rowid,new.title,new.author,new.summary,new.content_text,new.cjk_terms);
END;
-- +goose StatementEnd
-- +goose StatementBegin
CREATE TRIGGER articles_fts_delete AFTER DELETE ON articles BEGIN
 INSERT INTO article_fts(article_fts,rowid,title,author,summary,content_text,cjk_terms) VALUES ('delete',old.rowid,old.title,old.author,old.summary,old.content_text,old.cjk_terms);
END;
-- +goose StatementEnd
-- +goose StatementBegin
CREATE TRIGGER articles_fts_update AFTER UPDATE ON articles BEGIN
 INSERT INTO article_fts(article_fts,rowid,title,author,summary,content_text,cjk_terms) VALUES ('delete',old.rowid,old.title,old.author,old.summary,old.content_text,old.cjk_terms);
 INSERT INTO article_fts(rowid,title,author,summary,content_text,cjk_terms) VALUES (new.rowid,new.title,new.author,new.summary,new.content_text,new.cjk_terms);
END;
-- +goose StatementEnd
INSERT INTO article_fts(article_fts) VALUES('rebuild');
