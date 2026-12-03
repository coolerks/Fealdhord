-- name: CreateConversation :one
INSERT INTO conversations (id,scope_type,scope_id,title,created_at,updated_at,group_id,workspace_day,workspace_root,scheduled_task_id)
VALUES (?,?,?,?,?,?,?,?,?,?) RETURNING *;

-- name: ListConversations :many
SELECT * FROM conversations WHERE scope_type=? AND scope_id=? AND group_id IS NULL AND scheduled_task_id='' AND archived_at IS NULL ORDER BY pinned_at DESC,updated_at DESC,id LIMIT 100;

-- name: ListGroupConversations :many
SELECT * FROM conversations WHERE scope_type='global' AND group_id=? AND scheduled_task_id='' AND archived_at IS NULL
AND EXISTS (SELECT 1 FROM chat_groups g WHERE g.id=conversations.group_id AND g.archived_at IS NULL)
ORDER BY pinned_at DESC,updated_at DESC,id LIMIT 100;

-- name: ListScheduledTaskConversations :many
SELECT * FROM conversations WHERE scope_type='global' AND scheduled_task_id=? AND archived_at IS NULL
ORDER BY updated_at DESC,id LIMIT 100;

-- name: LatestScheduledTaskConversation :one
SELECT * FROM conversations WHERE scope_type='global' AND scheduled_task_id=? AND archived_at IS NULL
ORDER BY updated_at DESC,id LIMIT 1;

-- name: UpdateConversationGroup :exec
UPDATE conversations SET group_id=? WHERE id=?;

-- name: InsertChatGroup :exec
INSERT INTO chat_groups (id,name,created_at,icon,color) VALUES (?,?,?,?,?);

-- name: InsertChatGroupFolder :exec
INSERT INTO chat_group_folders (group_id,position,path) VALUES (?,?,?);

-- name: ListChatGroups :many
SELECT * FROM chat_groups WHERE archived_at IS NULL ORDER BY created_at DESC,id;

-- name: ListArchivedChatGroups :many
SELECT * FROM chat_groups WHERE archived_at IS NOT NULL ORDER BY archived_at DESC,id;

-- name: UpdateChatGroup :one
UPDATE chat_groups SET name=?,icon=?,color=? WHERE id=? AND archived_at IS NULL RETURNING *;

-- name: ClearChatGroupFolders :exec
DELETE FROM chat_group_folders WHERE group_id=?;

-- name: SetChatGroupArchive :execrows
UPDATE chat_groups SET archived_at=sqlc.narg(archived_at) WHERE id=sqlc.arg(id);

-- name: DeleteChatGroup :execrows
DELETE FROM chat_groups WHERE id=sqlc.arg(id) AND (archived_at IS NOT NULL)=sqlc.arg(archived);

-- name: ChatGroupHasActiveRun :one
SELECT EXISTS (SELECT 1 FROM conversations c JOIN messages m ON m.conversation_id=c.id
WHERE c.group_id=? AND m.status='running');

-- name: ListChatGroupFolders :many
SELECT path FROM chat_group_folders WHERE group_id=? ORDER BY position;

-- name: GetChatGroup :one
SELECT * FROM chat_groups WHERE id=?;

-- name: ListArchivedConversations :many
SELECT * FROM conversations WHERE scope_type='global' AND scheduled_task_id='' AND archived_at IS NOT NULL
ORDER BY archived_at DESC,id LIMIT 51 OFFSET sqlc.arg(page_offset);

-- name: RenameGlobalConversation :one
UPDATE conversations SET title=sqlc.arg(title)
WHERE id=sqlc.arg(id) AND scope_type='global' AND archived_at IS NULL RETURNING *;

-- name: SetGlobalConversationPin :one
UPDATE conversations SET pinned_at=sqlc.narg(pinned_at)
WHERE id=sqlc.arg(id) AND scope_type='global' AND archived_at IS NULL RETURNING *;

-- name: ArchiveGlobalConversation :execrows
UPDATE conversations SET archived_at=sqlc.arg(now)
WHERE id=sqlc.arg(id) AND scope_type='global' AND archived_at IS NULL;

-- name: RestoreGlobalConversation :execrows
UPDATE conversations SET archived_at=NULL, updated_at=sqlc.arg(now)
WHERE id=sqlc.arg(id) AND scope_type='global' AND archived_at IS NOT NULL;

-- name: DeleteGlobalConversation :execrows
DELETE FROM conversations WHERE id=? AND scope_type='global' AND archived_at IS NULL;

-- name: DeleteArchivedGlobalConversation :execrows
DELETE FROM conversations WHERE id=? AND scope_type='global' AND archived_at IS NOT NULL;

-- name: GetConversation :one
SELECT * FROM conversations WHERE id=?;

-- name: ListConversationMessages :many
SELECT * FROM (SELECT * FROM messages WHERE conversation_id=? ORDER BY position DESC LIMIT 100) ORDER BY position;

-- name: GetChatMessage :one
SELECT * FROM messages WHERE id=?;

-- name: AppendChatMessage :one
INSERT INTO messages (id,conversation_id,position,role,content,status,model_name,created_at,attachments,selected_skills,quote_text)
VALUES (sqlc.arg(id),sqlc.arg(conversation_id),
 (SELECT COALESCE(MAX(position),0)+1 FROM messages WHERE conversation_id=sqlc.arg(conversation_id)),
 sqlc.arg(role),sqlc.arg(content),sqlc.arg(status),sqlc.arg(model_name),sqlc.arg(created_at),sqlc.arg(attachments),sqlc.narg(selected_skills),sqlc.arg(quote_text)) RETURNING *;

-- name: FinishChatMessage :execrows
UPDATE messages SET status=?, content=?, error_code=?, reply_details=? WHERE id=? AND status='running';

-- name: InterruptChatMessages :exec
UPDATE messages SET status='interrupted' WHERE status='running';

-- name: TouchConversation :exec
UPDATE conversations SET updated_at=? WHERE id=?;

-- name: ChatCategoryContext :many
SELECT a.title, a.summary FROM effective_article_categories e
JOIN articles a ON a.id=e.article_id
WHERE e.category_id=? AND a.archived_at IS NULL ORDER BY a.sort_at DESC,a.id LIMIT 5;

-- name: CheckpointChatMessage :exec
UPDATE messages SET content=? WHERE id=? AND status='running';

-- name: ChatArticleContext :one
SELECT title, summary FROM articles WHERE id=? AND archived_at IS NULL;

-- name: StartChatToolAudit :exec
INSERT INTO chat_tool_audit(message_id,call_id,tool_name,status,started_at)
VALUES(?,?,?,'running',?);

-- name: FinishChatToolAudit :exec
UPDATE chat_tool_audit SET status=?,error_code=?,finished_at=?
WHERE message_id=? AND call_id=? AND status='running';

-- name: InterruptChatToolAudit :exec
UPDATE chat_tool_audit SET status='interrupted',error_code='Interrupted',finished_at=?
WHERE status='running';

-- name: ListChatToolAudit :many
SELECT a.* FROM chat_tool_audit a JOIN (
 SELECT id FROM messages WHERE conversation_id=? ORDER BY position DESC LIMIT 100
) recent ON recent.id=a.message_id
ORDER BY a.rowid;

-- name: ListContextMessages :many
SELECT * FROM (
 SELECT * FROM messages WHERE conversation_id = sqlc.arg(conversation_id)
 AND position > sqlc.arg(context_after) ORDER BY position DESC LIMIT 200
) ORDER BY position;

-- name: SaveConversationContext :execrows
UPDATE conversations SET context_after = (SELECT COALESCE(MAX(position),0) FROM messages WHERE conversation_id=sqlc.arg(id)),
 context_summary = sqlc.arg(summary) WHERE id=sqlc.arg(id) AND scope_type='global' AND archived_at IS NULL;

-- name: RestoreConversationContext :execrows
UPDATE conversations SET context_after=0, context_summary='' WHERE id=? AND scope_type='global' AND archived_at IS NULL;

-- name: SaveContextPins :execrows
UPDATE conversations SET context_pins=? WHERE id=? AND scope_type='global' AND archived_at IS NULL;

-- name: RecordContextUsage :exec
UPDATE conversations SET last_input_tokens=?, last_usage_model=? WHERE id=?;

-- name: ArticleInToolScope :one
SELECT COUNT(1)
FROM articles a JOIN feeds f ON f.id=a.feed_id
WHERE a.id=sqlc.arg(article_id) AND a.archived_at IS NULL AND f.archived_at IS NULL
AND ((sqlc.arg(scope_kind)='feed' AND a.feed_id=sqlc.arg(scope_id))
 OR (sqlc.arg(scope_kind)='category' AND EXISTS(
 SELECT 1 FROM effective_article_categories c WHERE c.article_id=a.id AND c.category_id=sqlc.arg(scope_id))));

-- name: SetAutomaticCompaction :execrows
UPDATE conversations SET auto_compact=? WHERE id=? AND scope_type='global' AND archived_at IS NULL;

-- name: AdvanceContextSummary :execrows
UPDATE conversations SET context_after=sqlc.arg(new_after), context_summary=sqlc.arg(summary)
WHERE id=sqlc.arg(id) AND context_after=sqlc.arg(old_after) AND auto_compact=1;

-- name: CreateChatBranch :one
INSERT INTO conversations (id, scope_type, scope_id, title, created_at, updated_at, context_after, context_summary, auto_compact, group_id, workspace_day, workspace_root)
SELECT sqlc.arg(new_id), c.scope_type, c.scope_id, c.title, sqlc.arg(now), sqlc.arg(now),
 min(c.context_after, m.position), CASE WHEN c.context_after <= m.position THEN c.context_summary ELSE '' END, c.auto_compact,
 c.group_id, sqlc.arg(workspace_day), sqlc.arg(workspace_root)
FROM conversations c JOIN messages m ON m.conversation_id=c.id
WHERE c.id=sqlc.arg(source_id) AND c.archived_at IS NULL AND m.id=sqlc.arg(message_id) AND m.role='assistant' AND m.status<>'running'
AND (c.group_id IS NULL OR EXISTS (SELECT 1 FROM chat_groups g WHERE g.id=c.group_id AND g.archived_at IS NULL))
RETURNING *;

-- name: CopyChatBranchMessages :exec
INSERT INTO messages (id, conversation_id, position, role, content, status, error_code, model_name, reply_details, created_at, attachments, selected_skills, quote_text)
SELECT lower(hex(randomblob(16))), sqlc.arg(new_id), source.position, source.role, source.content, source.status, source.error_code, source.model_name, source.reply_details, source.created_at, source.attachments, source.selected_skills, source.quote_text
FROM messages source
WHERE source.conversation_id=sqlc.arg(source_id) AND source.position <= (
 SELECT branch_point.position FROM messages branch_point WHERE branch_point.id=sqlc.arg(message_id)
);

-- name: LatestGlobalBranchPoint :one
SELECT m.id FROM messages m JOIN conversations c ON c.id=m.conversation_id
WHERE c.id=? AND c.scope_type='global' AND c.archived_at IS NULL AND m.role='assistant' AND m.status<>'running'
ORDER BY m.position DESC LIMIT 1;

-- name: LinkConversationContext :exec
INSERT OR IGNORE INTO conversation_context_links (conversation_id, context_type, context_id, context_title, created_at)
VALUES (?, ?, ?, ?, ?);

-- name: ListContextConversations :many
SELECT c.*
FROM conversation_context_links l
JOIN conversations c ON c.id = l.conversation_id
WHERE l.context_type = ? AND l.context_id = ? AND c.archived_at IS NULL AND c.scheduled_task_id = ''
ORDER BY c.updated_at DESC, c.id
LIMIT 100;

-- name: ListConversationContextLinks :many
SELECT * FROM conversation_context_links
WHERE conversation_id = ?
ORDER BY created_at DESC, context_type, context_id;

-- name: CopyChatBranchContextLinks :exec
INSERT OR IGNORE INTO conversation_context_links (conversation_id, context_type, context_id, context_title, created_at)
SELECT sqlc.arg(new_id), l.context_type, l.context_id, l.context_title, sqlc.arg(now)
FROM conversation_context_links l
WHERE l.conversation_id = sqlc.arg(source_id);

-- name: ChatCategoryTitle :one
SELECT name FROM categories WHERE id = ?;
