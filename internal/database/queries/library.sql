-- name: CreateFeed :exec
INSERT INTO feeds(id,title,url,normalized_url,created_at,updated_at) VALUES(?,?,?,?,?,?);
-- name: GetFeedByURL :one
SELECT * FROM feeds WHERE normalized_url=?;
-- name: GetFeedRestrictedTargets :one
SELECT targets_json FROM feed_restricted_targets WHERE feed_id=? AND feed_url=?;
-- name: SaveFeedRestrictedTargets :exec
INSERT INTO feed_restricted_targets(feed_id,feed_url,targets_json) VALUES(?,?,?)
ON CONFLICT(feed_id) DO UPDATE SET feed_url=excluded.feed_url,targets_json=excluded.targets_json;
-- name: DeleteFeedRestrictedTargets :exec
DELETE FROM feed_restricted_targets WHERE feed_id=?;
-- name: RestoreFeed :exec
UPDATE feeds SET archived_at=NULL,updated_at=?,revision=revision+1 WHERE id=?;
-- name: ArchiveFeed :execrows
UPDATE feeds SET archived_at=?,updated_at=?,revision=revision+1 WHERE id=? AND revision=?;
-- name: ListFeeds :many
SELECT * FROM feeds WHERE archived_at IS NULL ORDER BY sort_position,title,id;
-- name: FindIdentity :one
SELECT article_id FROM article_identities WHERE feed_id=? AND kind=? AND value=?;
-- name: CreateArticle :exec
INSERT INTO articles(id,feed_id,guid,title,url,normalized_url,author,summary,content_html,content_text,cjk_terms,published_at,updated_at,fetched_at,sort_at,content_hash,dedup_key,feed_content_explicit)
VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?);
-- name: UpdateArticle :exec
UPDATE articles SET guid=COALESCE(?,guid),title=?,url=?,normalized_url=COALESCE(?,normalized_url),author=?,summary=?,content_html=?,content_text=?,cjk_terms=?,published_at=COALESCE(?,published_at),updated_at=?,content_hash=?,feed_content_explicit=?,revision=revision+1 WHERE id=?;
-- name: InsertIdentity :exec
INSERT INTO article_identities(article_id,feed_id,kind,value) VALUES(?,?,?,?) ON CONFLICT(feed_id,kind,value) DO NOTHING;
-- name: GetArticle :one
SELECT * FROM articles WHERE id=?;
-- name: DeleteArticle :execrows
DELETE FROM articles WHERE id=?;
-- name: ArchiveArticle :execrows
UPDATE articles SET archived_at=?,revision=revision+1 WHERE id=? AND archived_at IS NULL;
-- name: RestoreArticle :execrows
UPDATE articles SET archived_at=NULL,revision=revision+1 WHERE id=? AND archived_at IS NOT NULL;
-- name: CopyIdentitiesToTombstone :exec
INSERT OR IGNORE INTO deleted_article_identities(feed_id,kind,value,deleted_at)
SELECT feed_id,kind,value,? FROM article_identities WHERE article_id=?;
-- name: FindDeletedIdentity :one
SELECT 1 FROM deleted_article_identities WHERE feed_id=? AND kind=? AND value=? LIMIT 1;
-- name: DeleteTombstoneIdentity :exec
DELETE FROM deleted_article_identities WHERE feed_id=? AND kind=? AND value=?;
-- name: ClearFeedDeletedIdentities :exec
DELETE FROM deleted_article_identities WHERE feed_id=?;
-- name: ListArticles :many
SELECT a.id,a.title,a.url,a.author,substr(a.summary,1,500) AS summary,a.sort_at,a.feed_id,f.title AS feed_title,
 COALESCE(r.is_read,0) AS is_read,CASE WHEN fav.article_id IS NULL THEN 0 ELSE 1 END AS is_favorite,
 m.url AS cover_url,m.width AS cover_width,m.height AS cover_height,m.alt AS cover_alt,a.revision
FROM articles a JOIN feeds f ON f.id=a.feed_id
LEFT JOIN reading_states r ON r.article_id=a.id LEFT JOIN favorites fav ON fav.article_id=a.id
LEFT JOIN article_media m ON m.article_id=a.id AND m.status='ready'
WHERE f.archived_at IS NULL AND a.archived_at IS NULL
ORDER BY a.sort_at DESC,a.id DESC LIMIT ?;
-- name: GetArticleMetadata :one
SELECT a.id,a.title,a.url,a.author,substr(a.summary,1,500) AS summary,a.sort_at,a.feed_id,f.title AS feed_title,
 COALESCE(r.is_read,0) AS is_read,CASE WHEN fav.article_id IS NULL THEN 0 ELSE 1 END AS is_favorite,
 m.url AS cover_url,m.width AS cover_width,m.height AS cover_height,m.alt AS cover_alt,a.revision
FROM articles a JOIN feeds f ON f.id=a.feed_id
LEFT JOIN reading_states r ON r.article_id=a.id LEFT JOIN favorites fav ON fav.article_id=a.id
LEFT JOIN article_media m ON m.article_id=a.id AND m.status='ready'
WHERE a.id=?;
-- name: SetRead :exec
INSERT INTO reading_states(article_id,is_read,read_at,updated_at) VALUES(?,?,?,?)
ON CONFLICT(article_id) DO UPDATE SET is_read=excluded.is_read,read_at=excluded.read_at,updated_at=excluded.updated_at,revision=reading_states.revision+1;
-- name: AddFavorite :exec
INSERT INTO favorites(article_id,created_at) VALUES(?,?) ON CONFLICT(article_id) DO NOTHING;
-- name: RemoveFavorite :exec
DELETE FROM favorites WHERE article_id=?;
-- name: CreateCategory :exec
INSERT INTO categories(id,parent_id,name,normalized_name,created_at,updated_at) VALUES(?,?,?,?,?,?);
-- name: MoveCategory :execrows
UPDATE categories SET parent_id=?,updated_at=?,revision=revision+1 WHERE id=? AND revision=?;
-- name: SetMembership :exec
INSERT INTO article_categories(article_id,category_id,source,state,confidence,created_at,updated_at) VALUES(?,?,?,?,?,?,?)
ON CONFLICT(article_id,category_id,source) DO UPDATE SET state=excluded.state,confidence=excluded.confidence,updated_at=excluded.updated_at;
-- name: ResetManualMembership :exec
DELETE FROM article_categories WHERE article_id=? AND category_id=? AND source='manual';
-- name: EffectiveMembers :many
SELECT article_id FROM effective_article_categories WHERE category_id=? ORDER BY article_id;
-- name: InheritFeedCategories :exec
INSERT INTO article_categories(article_id,category_id,source,state,created_at,updated_at)
SELECT ?,category_id,'feed','included',?,? FROM feed_categories WHERE feed_id=?
ON CONFLICT(article_id,category_id,source) DO UPDATE SET state='included',updated_at=excluded.updated_at;
-- name: GetCategory :one
SELECT * FROM categories WHERE id=?;
-- name: MoveChildrenToParent :exec
UPDATE categories SET parent_id=?,updated_at=?,revision=revision+1 WHERE parent_id=?;
-- name: DeleteCategory :execrows
DELETE FROM categories WHERE id=?;
-- name: SetFeedCategory :exec
INSERT INTO feed_categories(feed_id,category_id,created_at) VALUES(?,?,?) ON CONFLICT(feed_id,category_id) DO NOTHING;
-- name: GetFeed :one
SELECT * FROM feeds WHERE id=?;
-- name: RemoveFeedCategories :exec
DELETE FROM feed_categories WHERE feed_id=?;
-- name: RemoveInheritedMemberships :exec
DELETE FROM article_categories WHERE source='feed' AND article_id IN (SELECT id FROM articles WHERE feed_id=?);
-- name: ApplyFeedCategories :exec
INSERT INTO article_categories(article_id,category_id,source,state,created_at,updated_at)
SELECT a.id,fc.category_id,'feed','included',?,? FROM articles a JOIN feed_categories fc ON fc.feed_id=a.feed_id WHERE a.feed_id=?
ON CONFLICT(article_id,category_id,source) DO UPDATE SET state='included',updated_at=excluded.updated_at;
-- name: ListAllFeeds :many
SELECT * FROM feeds ORDER BY sort_position,title,id;
-- name: ListDueFeeds :many
SELECT * FROM feeds WHERE archived_at IS NULL AND system_kind='' AND
 (CASE WHEN error_count>0 THEN next_check_at ELSE last_checked_at + sqlc.arg(interval_ms) END IS NULL OR
  CASE WHEN error_count>0 THEN next_check_at ELSE last_checked_at + sqlc.arg(interval_ms) END <= sqlc.arg(check_at))
 ORDER BY last_checked_at,id LIMIT 500;
-- name: SaveFeedDetails :execrows
UPDATE feeds SET title=sqlc.arg(title),url=sqlc.arg(url),normalized_url=sqlc.arg(normalized_url),
 site_url=sqlc.arg(site_url),description=sqlc.arg(description),
 reader_open_mode=sqlc.arg(reader_open_mode),
 auto_translate_mode=sqlc.arg(auto_translate_mode),
 auto_read_mode=sqlc.arg(auto_read_mode),
 auto_read_days=sqlc.narg(auto_read_days),
 auto_read_basis=sqlc.arg(auto_read_basis),
 auto_read_skip_favorites=sqlc.arg(auto_read_skip_favorites),
 icon_url=COALESCE(sqlc.narg(icon_data),icon_url),
 custom_icon_url=CASE WHEN sqlc.narg(icon_data) IS NULL THEN custom_icon_url ELSE sqlc.arg(custom_icon_url) END,updated_at=sqlc.arg(updated_at),revision=revision+1,
 etag=CASE WHEN normalized_url<>sqlc.arg(normalized_url) THEN '' ELSE etag END,
 last_modified=CASE WHEN normalized_url<>sqlc.arg(normalized_url) THEN '' ELSE last_modified END,
 last_checked_at=CASE WHEN normalized_url<>sqlc.arg(normalized_url) THEN NULL ELSE last_checked_at END,
 next_check_at=CASE WHEN normalized_url<>sqlc.arg(normalized_url) THEN NULL ELSE next_check_at END
WHERE id=sqlc.arg(id) AND revision=sqlc.arg(revision);
-- name: SaveFeedSuccess :exec
UPDATE feeds SET etag=?,last_modified=?,last_checked_at=?,last_success_at=?,next_check_at=?,error_count=0,last_error='',last_error_code='',updated_at=? WHERE id=?;
-- name: SaveFeedNotModified :exec
UPDATE feeds SET last_checked_at=?,last_success_at=?,next_check_at=?,error_count=0,last_error='',last_error_code='',updated_at=? WHERE id=?;
-- name: SaveFeedFailure :exec
UPDATE feeds SET last_checked_at=?,next_check_at=?,error_count=error_count+1,last_error=?,last_error_code=?,updated_at=? WHERE id=? AND archived_at IS NULL AND normalized_url=?;
-- name: ListCategories :many
SELECT * FROM categories ORDER BY sort_position,name,id;
-- name: ListFeedCategories :many
SELECT category_id FROM feed_categories WHERE feed_id=? ORDER BY category_id;
-- name: GetArticleMedia :one
SELECT m.*,a.feed_id,a.url AS article_url,f.archived_at FROM article_media m JOIN articles a ON a.id=m.article_id JOIN feeds f ON f.id=a.feed_id WHERE m.article_id=?;
-- name: GetMediaCandidates :many
SELECT * FROM article_media_candidates WHERE article_id=? ORDER BY position;
-- name: DeleteMediaCandidates :exec
DELETE FROM article_media_candidates WHERE article_id=?;
-- name: AddMediaCandidate :exec
INSERT INTO article_media_candidates(article_id,position,url,source,alt) VALUES(?,?,?,?,?);
-- name: RegisterMedia :exec
INSERT INTO article_media(article_id,status,generation) VALUES(?,'pending',1)
ON CONFLICT(article_id) DO UPDATE SET status='pending',generation=article_media.generation+1,url=NULL,width=NULL,height=NULL,cache_key=NULL,remote_url='',mime='';
-- name: SetMediaState :execrows
UPDATE article_media SET status=?,url=?,remote_url=?,source=?,width=?,height=?,alt=?,checked_at=?,retry_after=?,cache_key=?,mime=? WHERE article_id=? AND generation=?;
-- name: BlockAllMedia :exec
UPDATE article_media SET status='blocked',generation=generation+1;
-- name: ListPendingMedia :many
SELECT article_id FROM article_media WHERE article_id>sqlc.arg(after_id) AND (
 status='pending' OR (sqlc.arg(include_retries)=1 AND (
  status IN ('blocked','none') OR (status='failed' AND (retry_after IS NULL OR retry_after<=sqlc.arg(retry_after)))
 ))) ORDER BY article_id LIMIT 500;

-- name: CategoryDeletionCounts :one
SELECT CAST((SELECT COUNT(*) FROM effective_article_categories ec WHERE ec.category_id=sqlc.arg(category_id)) AS INTEGER) AS articles,
 CAST((SELECT COUNT(*) FROM feed_categories fc WHERE fc.category_id=sqlc.arg(category_id)) AS INTEGER) AS feeds;
-- name: SaveCategory :execrows
UPDATE categories SET name=?,normalized_name=?,parent_id=?,icon=?,color=?,description=?,sort_position=?,updated_at=?,revision=revision+1 WHERE id=? AND revision=?;
-- name: SaveReaderDocument :exec
INSERT INTO reader_contents(article_id,sanitized_html,content_text,source_url,fetched_at,extractor_version,content_hash,source_version) VALUES(?,?,?,?,?,?,?,?)
ON CONFLICT(article_id) DO UPDATE SET sanitized_html=excluded.sanitized_html,content_text=excluded.content_text,source_url=excluded.source_url,fetched_at=excluded.fetched_at,extractor_version=excluded.extractor_version,content_hash=excluded.content_hash,source_version=excluded.source_version;
-- name: RemoveReaderResources :exec
DELETE FROM reader_resources WHERE article_id=? AND mode=?;
-- name: AddReaderResource :exec
INSERT INTO reader_resources(id,article_id,article_hash,mode,kind,url) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET article_hash=excluded.article_hash,url=excluded.url;
-- name: ListAllFeedCategories :many
SELECT feed_id,category_id FROM feed_categories ORDER BY feed_id,category_id;
-- name: SetImportedSite :exec
UPDATE feeds SET site_url=? WHERE id=?;
-- name: TouchImportedFeed :exec
UPDATE feeds SET updated_at=?,revision=revision+1 WHERE id=?;
