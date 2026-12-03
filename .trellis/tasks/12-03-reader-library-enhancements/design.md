# 阅读器与库管理能力增强（技术设计）

## 1. 数据库迁移规划

当前最新迁移为 `00041_translation_progress.sql`。遵循跨版本升级安全约束（不修改已提交迁移、新增列可空或带合法默认值、同步登记 `sqlc.yaml`）：

### 迁移 `00042_article_lifecycle_and_auto_read.sql`
1. `articles` 新增列：
   - `archived_at INTEGER`（可空，UTC 毫秒时间戳；非空表示已归档）
   - 索引：`idx_articles_archived_at ON articles(archived_at)`
2. 新增墓碑表 `deleted_article_identities`：
   ```sql
   CREATE TABLE deleted_article_identities (
     feed_id TEXT NOT NULL,
     kind TEXT NOT NULL,
     value TEXT NOT NULL,
     deleted_at INTEGER NOT NULL,
     PRIMARY KEY (feed_id, kind, value)
   );
   CREATE INDEX idx_deleted_article_identities_feed ON deleted_article_identities(feed_id, deleted_at);
   ```
   - 删除文章时，将 `article_identities` 中属于该文章的所有 `(feed_id, kind, value)` 复制到 `deleted_article_identities`，再删除 `articles` 行。
   - 刷新入库 `upsertArticle` 时，先查 `deleted_article_identities`；命中则跳过不入库。
   - 取消订阅并重建同 URL 订阅（或恢复/重新订阅）时清理该 `feed_id` 对应墓碑；手动「稍后读」保存时允许删除对应墓碑记录并正常入库。
3. `feeds` 新增列：
   - `system_kind TEXT NOT NULL DEFAULT ''`（`''` 普通订阅；`'read_later'` 稍后读系统订阅）
   - `auto_read_mode TEXT NOT NULL DEFAULT 'inherit'`（`inherit` | `off` | `custom`）
   - `auto_read_days INTEGER`（自定义天数，可空）
   - `auto_read_basis TEXT NOT NULL DEFAULT 'fetched_at'`（`fetched_at` | `sort_at`）
   - `auto_read_skip_favorites INTEGER NOT NULL DEFAULT 1`

### 迁移 `00043_article_highlights.sql`
```sql
CREATE TABLE article_highlights (
  id TEXT PRIMARY KEY,
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  content_version TEXT NOT NULL DEFAULT '',
  target_side TEXT NOT NULL DEFAULT 'original' CHECK(target_side IN ('original', 'translation')),
  target_lang TEXT NOT NULL DEFAULT '',
  block_index INTEGER NOT NULL DEFAULT -1,
  exact TEXT NOT NULL,
  prefix TEXT NOT NULL DEFAULT '',
  suffix TEXT NOT NULL DEFAULT '',
  start_offset INTEGER NOT NULL DEFAULT 0,
  color TEXT NOT NULL DEFAULT '#fde68a',
  note TEXT NOT NULL DEFAULT '',
  orphaned INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_article_highlights_article ON article_highlights(article_id, created_at DESC);
CREATE INDEX idx_article_highlights_updated ON article_highlights(updated_at DESC);
```

## 2. 模块与 API 设计

### 2.1 P1-4 对话框固定头尾
- 改造 `frontend/src/components/ui/dialog.tsx`：
  - `DialogContent` 改为 `flex flex-col max-h-[85vh] overflow-hidden`（保留 `sm:max-w-sm` 等默认宽度与外部 `className` 覆写）。
  - `DialogHeader` 固定 `shrink-0 pr-8`（为右上角关闭按钮预留安全空间）。
  - `DialogFooter` 固定 `shrink-0`（保持 `border-t bg-muted/50`）。
  - 新增导出 `DialogBody`（`flex-1 min-h-0 overflow-y-auto -mx-4 px-4`），便于长表单和列表内容滚动。
  - 排查全项目使用 `DialogContent` 的组件（含 `AlertDialog` 与 `<form>` 包裹场景），确保表单弹窗将 `<form>` 设为 `flex flex-col min-h-0 flex-1 overflow-hidden`，头尾不随正文滚动。

### 2.2 P0-0 文章归档与删除 + 关联会话只读
- **查询隔离**：
  - `library/query.go`、`database/queries/library.sql`、`navigation/service.go`、`database/search.go`、`articleai` 等全部普通文章查询增加 `a.archived_at IS NULL`。
  - 新增「已归档文章」查询接口：`ListArchivedArticles(ctx, search, limit, offset)`、`ArchiveArticles(ctx, ids)`、`RestoreArticles(ctx, ids)`、`DeleteArticlesPermanently(ctx, ids)`。
- **关联会话只读判定**：
  - 在 `chat` 模块为会话明细增加只读状态字段（如 `ReadOnly bool`, `ReadOnlyReason string`）：当 `conversation_context_links` 中存在 `kind='article'` 的关联记录，且对应文章不存在（已删除）或 `archived_at IS NOT NULL`（已归档）时，判定为只读。
  - `SendMessage` / `StreamReply` / `ForkConversation` 在后端强校验该只读状态，拒绝追问与分叉并返回明确错误码；前端据此隐藏/禁用输入框和分叉按钮，展示只读提示条，同时保留复制、导出、归档/删除会话操作。

### 2.3 P0-1 批量已读、选择模式与自动已读
- **批量已读与撤销**：
  - `library.Service` 新增：
    - `MarkQueryRead(ctx, query, before *time.Time) ([]string, error)`（分批 200 条提交，仅对当前未读且未归档文章写入 `reading_states`，返回实际变更的 `article_ids`）。
    - `PreviewMarkQueryRead(ctx, query, before *time.Time) (int, error)`（供 AI dry-run 与预览）。
    - `BatchSetRead(ctx, ids []string, isRead bool) ([]string, error)`（批量标已读/未读，返回实际变更 ID 供撤销）。
    - `BatchSetFavorite(ctx, ids []string, fav bool) (int, error)`。
- **自动已读**：
  - `settings.Preferences` 新增：`AutoReadEnabled bool`、`AutoReadDays int`、`AutoReadBasis string`（`fetched_at` | `sort_at`）、`AutoReadSkipFavorites bool`。
  - `feed.Feed` 暴露单源覆盖字段（`auto_read_mode` / `auto_read_days` / `auto_read_basis` / `auto_read_skip_favorites`）。
  - 在应用启动后及刷新任务完成后触发轻量 `ApplyAutoRead(ctx)`，按每订阅有效策略（覆盖优先、默认继承全局）分批将过期未读文章标为已读并记录 `slog.Info`。
- **AI 工具**：`appagent` 新增 `article.mark_query_read`（支持 `dry_run: true` 返回预计影响数，非 dry-run 默认需要审批）。

### 2.4 P1-3 高亮、批注与笔记
- 新增 `internal/highlight` 包（或扩展 `internal/library`）：
  - `ListByArticle(ctx, articleID)`、`ListAll(ctx, search, limit, offset)`、`Create(ctx, input)`、`Update(ctx, id, color, note)`、`Delete(ctx, id)`、`MarkOrphaned(ctx, ids)`、`ExportMarkdown(ctx, articleID)`。
- 偏好设置 `settings.Preferences` 新增 `CustomHighlightColors []string`（保存用户自定义颜色列表）。
- 前端阅读器渲染：
  - 基于文本偏移 + 上下文前后缀（`prefix`/`exact`/`suffix`）定位 DOM `Range`，通过 CSS Custom Highlight API 按颜色槽位注册独立 `Highlight`（命名如 `fh-hl-<idx>`，与查找高亮 `reader-find` 隔离）。
  - 同侧高亮直接着色；异侧高亮（如仅译文模式下原文高亮，或仅原文模式下译文高亮）按 `block_index` 在段落前渲染紧凑批注图标 + `HoverCard` 预览（含批注与摘录文本）。
  - 划词工具栏新增「高亮」「批注」；点击已有高亮区域弹出 `Popover` 编辑批注、换色（含 `ColorPicker` 新增自定义色）、删除或询问 AI。
- 侧栏「笔记」系统视图：新增 `scope = 'notes'`（或独立导航视图），按文章聚合显示高亮/批注卡片，点击定位并高亮原文段落，提供单篇/全部 Markdown 导出。
- AI 工具：`highlight.list`、`highlight.create`，并内置只读 Skill `weekly-highlight-review`。

### 2.5 P0-2 存储管理与文章清理
- 新增 `internal/storage`（或扩展 `internal/media` / `internal/library`）提供 `StorageService`：
  - `ScanStorage(ctx)`：统计 SQLite 主文件大小、FTS 占用估算、`reader_contents` 大小、`article_translations` 大小、`article_summaries` 大小、媒体图片缓存目录大小、日志目录大小，以及按时间分桶的文章数量统计（7 天内 / 30 天内 / 90 天内 / 1 年内 / 1 年以上）。
  - `CleanCaches(ctx, targets)`：按用户勾选集合清理对应缓存，返回释放字节数与清理条目数；不删除 `articles`。
  - `CompactDatabase(ctx)`：执行 FTS `optimize` 与 SQLite `VACUUM`。
  - `PreviewArticleCleanup(ctx, filter)` / `ExecuteArticleCleanup(ctx, filter)`：按时间范围、关键词筛选文章，强制排除收藏与有高亮的文章，按勾选排除未读与关联会话文章；执行前自动调用数据库一致快照，删除时写入墓碑表。

### 2.6 P0-3 复制与导出
- 偏好设置 `settings.Preferences` 新增：
  - `ArticleCopyFormat string`（`default` | `plain` | `rich` | `markdown`）
  - `ChatCopyFormat string`（`default` | `plain` | `rich` | `markdown`）
- 前端统一复制助手：监听阅读器与聊天消息区 `copy` 事件及悬浮工具栏复制按钮，按对应设置输出纯文本、HTML+纯文本双 MIME（`ClipboardItem`）或 HTML→Markdown 转换文本。
- 导出能力（文章 & AI 会话）：
  - **Markdown**：前端/后端统一组装 Markdown 并通过系统原生保存文件对话框保存。
  - **单文件 HTML**：生成完整自包含 HTML + 内联排版 CSS；图片选项支持保留在线 URL（默认）或经后端安全抓取/本地缓存读取转 Base64 `data:` URI。
  - **PDF**：在隐藏打印文档/打印样式 `@media print` 中渲染目标文章或会话，调用 `window.print()` 触发系统打印另存为 PDF。
  - AI 会话导出弹窗提供勾选：包含思考过程、包含工具调用摘要、包含引用胶囊。

### 2.7 P1-5 稍后读与 `web.fetch` 工具
- 系统订阅管理：懒创建或迁移/服务层确保存在 `system_kind = 'read_later'`、标题「稍后读」的订阅记录；侧栏订阅列表查询时，对 `system_kind = 'read_later'` 且无未归档文章的记录自动隐藏。
- 保存网页服务 `SaveURL(ctx, input)`：
  - 校验 URL（`netpolicy` SSRF 防护），抓取并走 `reader` 正文提取器，自动生成标题/摘要/正文/FTS；允许指定目标 `feed_id`（默认「稍后读」）与 `published_at`（默认当前时间）；保存前清除同 URL 在目标订阅的删除墓碑。
  - 支持批量 `SaveURLs(ctx, items)`（受控并发，逐条汇报成功/失败结果）。
- 前端入口：命令面板、应用菜单栏、设置中默认关闭的「剪贴板链接检测提示」（窗口聚焦检测新 URL，非侵入提示条）。
- AI 工具：
  - `web.fetch`（只读，复用 `netpolicy` + Reader 提取，按内容版本分页返回，带不可信内容边界提示）。
  - `article.save_url`（需审批，支持单条与批量 URL 数组）。
