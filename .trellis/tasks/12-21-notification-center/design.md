# 通知中心 v1 · 技术设计

## 1. 数据模型（`migrations/00055_notification_center.sql`）

1. 新增 `notification_inbox` 表：
   - `id TEXT PRIMARY KEY`
   - `source TEXT NOT NULL`（`article_rule` | `scheduled_task` | `ai` | `refresh` | `backup` | `update` | `delivery` | `system`）
   - `kind TEXT NOT NULL`（业务细分，如 `rule_match` / `daily_digest` / `task_done` / `task_failed` / `ai_approval` / `ai_question` / `ai_plan` / `ai_reply_done` / `ai_error` / `refresh_failed` / `backup_done` / `backup_failed` / `update_available` / `delivery_failed` / `delivery_unknown`）
   - `severity TEXT NOT NULL DEFAULT 'info'`（`info` | `success` | `warning` | `error`）
   - `title TEXT NOT NULL`
   - `body TEXT NOT NULL DEFAULT ''`
   - `read_at INTEGER NOT NULL DEFAULT 0`（0 表示未读）
   - `action_state TEXT NOT NULL DEFAULT 'none'`（`none` | `pending` | `resolved` | `expired`）
   - `sticky INTEGER NOT NULL DEFAULT 0`（1 表示前台弹常驻 Toast）
   - `dedupe_key TEXT NOT NULL DEFAULT ''`（用于同类事件合并/更新）
   - `occurrence_count INTEGER NOT NULL DEFAULT 1`（合并计数）
   - `target_json TEXT NOT NULL DEFAULT '{}'`（结构化跳转载荷：文章列表 `articles[]`、单篇 `article_id`、会话 `conversation_id`、任务 `task_id` / `occurrence`、设置页 `settings_section`、审批请求 `request_id` 等）
   - `created_at INTEGER NOT NULL`
   - `updated_at INTEGER NOT NULL`
   - 索引：`(action_state, created_at DESC)`、`(read_at, created_at DESC)`、`(dedupe_key)`。

2. `notification_article_events` 新增 `refresh_batch_id TEXT NOT NULL DEFAULT ''`：
   - 刷新服务在 `RecordNotificationArticle` 时写入本次刷新的 `operation_id`（无刷新操作时为空字符串，按单条或独立批次处理）。
   - `processRule` 投递到内置渠道 `builtin:inbox` 时，按 `(rule_id, rule_revision, refresh_batch_id)` 使用 `dedupe_key` 聚合写入 `notification_inbox`，并将命中的文章列表（去重）合并进 `target_json.articles`，解决单次查询 100 条分页拆分问题。

3. 兼容旧数据迁移（Go 启动迁移逻辑，幂等）：
   - `scheduled_tasks` 中 `notify_enabled = 1` 且 `channels` 为空的任务，自动将 `channels` 映射为 `["builtin:inbox"]`；
   - `scheduled_runs` 中 `local_pending = 1` 的记录，在同一事务内写入 `notification_inbox`（`dedupe_key = "task-local:" + task_id + ":" + occurrence`）并清除 `local_pending = 0`。

4. 备份恢复保护（`internal/database/backup.go` `MarkRestoredState`）：
   - `UPDATE notification_inbox SET read_at = now WHERE read_at = 0`；
   - `UPDATE notification_inbox SET action_state = 'expired' WHERE action_state = 'pending'`；
   - `UPDATE notification_deliveries SET state = 'cancelled', detail = 'backup_restored' WHERE state = 'pending'`。

## 2. 内置渠道设计（`builtin:inbox`）

- 常量 `BuiltinInboxChannelID = "builtin:inbox"`，不在 `notification_channels` 中写入虚假凭据，而是由 `Service` 层合成虚拟内置渠道对象：
  - `ListChannels()`（渠道管理、规则配置、定时任务选择用）：置顶返回内置渠道（`Builtin: true, Enabled: true, Verified: true`）。
  - `ListExternalChannels()`（手动文章发送、AI `notification.send`、全部外部渠道）：严格排除 `builtin:inbox`。
  - `validTargets()` 允许 `builtin:inbox` 直接通过校验；删除/测试/配对/验证接口明确拒绝内置渠道。
- 规则与定时任务投递时：
  - 若选中 `builtin:inbox`，直接写入 `notification_inbox`（并广播 `fealdhord:inbox-notice` 事件），不走外部 HTTP 队列；
  - 若选中外部渠道，仍走 `notification_deliveries`；外部渠道在同一次 source+payload 终态出现 `failed` 或 `unknown` 时，按 `dedupe_key = "delivery-fail:" + channel_id + ":" + detail` 在 30 分钟窗口内合并告警写入 `notification_inbox`（且不递归外发）。

## 3. 偏好设置扩展（`internal/settings/preferences.go`）

新增并兼容字段：
- `system_notification_mode`: `"background"`（默认，仅最小化或失焦） | `"always"` | `"off"`；
  - 兼容迁移：若老配置没有该字段，则按原 `notification_mode` 映射：`native` -> `"background"`，`toast` -> `"off"`（不打扰老用户，不强弹权限请求）；全新安装默认 `"background"`。
- `bell_badge_mode`: `"count"`（默认） | `"dot"` | `"none"`；
- `ai_completion_notifications_enabled`: `bool`（默认 `true`）；
- `refresh_notifications_enabled`: 保留现有（默认 `false`），语义调整为「刷新完成提醒」（成功仅临时 Toast，失败始终写入通知中心，开启时额外部署失败提醒）。

## 4. 前后端事件与统一收口

- 后端事件：`fealdhord:inbox-notice`（携带新创建/更新的 `InboxItem` + `silent` 标记 + 是否触发提醒元数据）。
- 前端统一通知模块 `frontend/src/lib/notifications.ts`：
  - `toastFeedback(title, options?)` / `toastFeedbackWithUndo(...)`：瞬时反馈，永远只弹自动关闭 Toast，不入库不发系统通知；
  - `emitInboxNotice(input)`：调用后端 `CreateInboxItem` 入库并按路由规则决定前台 Toast（普通自动关闭 / 异常或待处理常驻）与后台系统通知（脱敏摘要）；
  - `useInboxMonitor()`：订阅 `fealdhord:inbox-notice`、维护窗口前台/失焦/隐藏状态、处理 AI 审批/提问/计划确认/异常/完成路由、与 React Query 缓存联动。
- 侧栏与 Popover：
  - `Shell.tsx` 侧栏底部：`TabsList` → `NotificationBell`（设置左侧）→ `Settings` 按钮；
  - `NotificationPopover.tsx`：Popover 浮层卡片，`全部 / 未读 / 待处理` 切换，待处理置顶，合并文章列表可展开与单篇直达，点击标已读并路由跳转；
  - 命令面板注册「打开通知中心」命令（`open-notifications`），侧栏折叠时也能打开（使用独立锚点或浮层居中降级）。
