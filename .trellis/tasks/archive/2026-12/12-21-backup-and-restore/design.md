# 备份与恢复 v1 技术设计

## 1. 包格式与加密封装

- 扩展名：`.fhbak`
- 明文容器：标准 ZIP（`archive/zip`），根目录包含：
  - `manifest.json`：格式版本（`format_version: 1`）、`created_at`（RFC3339 UTC）、`app_version`、`db_schema_version`、`device_id`、`device_name`、`os`、`arch`、`includes`（`media_cache`、`themes`、`skills`、`configs`）、`files`（每项相对路径、大小、SHA-256）。
  - `db/fealdhord.db`：由 `Store.Backup`（`VACUUM INTO`）生成的一致性快照。
  - `themes/...`：自定义主题目录。
  - `skills/metadata/...`、`skills/packages/...`、`skills/builtin-skills-state.json`。
  - `configs/tool-permissions.json`、`configs/mcp-clients.json`（剥离 `secretRef` 与凭据字段）。
  - `media/...`（可选，文章配图与封面缓存）。
- 加密容器：单文件流式 AEAD 封装（Magic `FHBAK01\x00`）：
  - Header（固定明文头，仅含格式与 KDF 参数，不含任何业务元数据）：
    - Magic: 8 字节 `FHBAK01\x00`
    - Version: 1 字节 `0x01`
    - KDF: `Argon2id`（`time=3`, `memory=64MiB`, `threads=4`, `keyLen=32`）+ 16 字节随机 Salt + 参数长度编码
    - Base Nonce: 12 字节随机 Nonce，分块序号 XOR 派生每块唯一 Nonce（防截断/重排，末块设置 `AAD` final 标志）
    - Cipher: `AES-256-GCM`，每块 64 KiB 明文。
  - 这样在输入密码前仅能识别“这是受密码保护的折栈备份包”，输密码校验通过后流式解密为临时 ZIP 并读取 `manifest.json` 展示预览。

## 2. 数据库变更（迁移 `00054_backup_restore.sql`）

1. `conversations` 表新增 `restored_read_only INTEGER NOT NULL DEFAULT 0`：
   - 恢复换入数据库校验通过时，对库内所有历史会话执行 `UPDATE conversations SET restored_read_only = 1`。
   - `chat.Service` 将 `restored_read_only == 1` 的会话标记为 `ReadOnly = true`、`ReadOnlyReason = "backup_restored"`，自动复用既有只读拦截（禁止发送、引导、分叉、OpenUI 回发）。
   - 恢复后新建的会话默认 `restored_read_only = 0`，可正常使用。
   - 聊天附件与工作区路径解析：对 `restored_read_only == 1` 的会话，前端不尝试打开外部附件或工作区路径，统一标注「未包含在备份中」。
2. 恢复后 AI 定时任务静默保护：
   - 换入数据库校验通过时，执行 `UPDATE scheduled_tasks SET enabled = 0 WHERE enabled = 1`（并在返回结果中告知已暂停的定时任务数量，提示用户按需重新开启）。

## 3. WebView 概览配置迁移至 SQLite `app_settings`

- 新增设置键 `overview_preferences`（存储在 `app_settings`），保存：
  - `tracking`（原 `fealdhord.category-tracking.v1` 的 `global`、`landing`、`entries`）
  - `moreMode`（原 `overview.more`）
  - `autoTranslate`（原 `overview.autoTranslate`）
  - `ranges`（原 `overview.range.<id>` 映射）
- 后端 `internal/settings` 提供 `GetOverviewPreferences` / `SaveOverviewPreferences`。
- 前端启动加载时若后端为空且 `localStorage` 存在旧值，自动一次性迁移并持久化至后端；后续修改同步写入后端（同时维护内存状态）。

## 4. 本地留底与原子恢复替换

- 留底目录：`<UserConfigDir>/Fealdhord/restore-backups/`，每次留底生成独立时间戳目录（如 `20261221T101500Z/`），包含留底 `fealdhord.db`（通过 `Store.Backup`）、`themes/`、`ai-platform/`（skills + 配置）及可选 `media/`（若将被替换）。
- 留底清理：恢复完成后按配置保留最近 N 份（默认 3），支持设置页查看列表并手动删除单份或清空。
- 恢复执行顺序：
  1. 解析并校验包（密码解密 → 解压至临时目录 → 校验每个文件 SHA-256 与相对路径防穿越 → 只读打开 `db/fealdhord.db` 检查 `PRAGMA quick_check`、外键及 `goose` 版本 `<= 当前应用支持版本`）。
  2. 若现有库非空，执行完整留底；留底失败立即中止。
  3. 调用回调暂停后台服务（刷新、翻译、文章 AI、媒体、定时任务、主题监听、Today 调度）并关闭 `*database.Store` 释放文件锁。
  4. 将目标目录当前文件移至临时回滚槽，移入解压后的新数据库（同时清除旧 `-wal`/`-shm`）、主题、Skill、配置（以及若包内含媒体缓存则替换媒体目录）。
  5. 调用 `database.Open` 重新打开新库（自动执行旧版升迁、完整性与外键校验），执行历史会话只读标记与 AI 定时任务暂停；若任一步失败，立即恢复回滚槽里的原文件并重新打开原库。
  6. 校验成功后清理临时目录、保留留底，返回结果并在前端提示后调用重启钩子重启折栈（或立即重启）。

## 5. S3 兼容客户端、定时调度与保留策略

- 配置文件：`<UserConfigDir>/Fealdhord/backup-config.json`（独立于 SQLite，不进备份包，避免恢复覆盖本机设备身份与调度）。
  - 字段：`device_id`（首次生成不可变 UUID）、`device_name`（默认主机名）、`local_restore_keep_count`（默认 3）、`s3`（`enabled`, `endpoint`, `bucket`, `prefix`, `region`, `access_key`, `path_style`, `schedule_time`, `keep_count`, `include_media`, `notify_on_failure`）、`status`（最近成功/尝试时间、上传状态、清理状态、错误信息、待重试临时包路径与重试次数）。
- 凭据存系统钥匙串（复用 `aiconfig.SystemCredentials`）：
  - `backup:s3:secret_key`
  - `backup:s3:password`（独立备份加密密码）
- S3 协议实现：使用 `github.com/aws/aws-sdk-go-v2/service/s3`（配合 `RequestChecksumCalculationWhenRequired`、`ResponseChecksumValidationWhenRequired` 兼容 R2/OSS/B2/MinIO），HTTP Transport 接入 `internal/netproxy.ProxyFunc`。
- 对象路径：`<prefix>/fealdhord/<device_id>/<YYYYMMDDTHHMMSSZ>_<os>_<arch>.fhbak`，附带自定义元数据 `x-amz-meta-fealdhord-device-name`、`x-amz-meta-fealdhord-created-at`、`x-amz-meta-fealdhord-os`、`x-amz-meta-fealdhord-app-version`、`x-amz-meta-fealdhord-includes` 以便列表页展示（不暴露隐私内容）。
- 定时与重试：
  - 每天一次按本地时间 `schedule_time`（默认 `03:00`）触发；启动时若距上次成功已跨过计划点，延迟 30 秒在后台补跑一次（跨多天只补一次）。
  - 先在本机 `<UserCacheDir>/Fealdhord/backup-staging/` 生成并校验加密 `.fhbak`，记录待上传路径；上传失败保留该文件并按 `15m -> 60m` 最多自动重试 2 次（也可手动点「立即重试」复用同一包）；上传成功后删除本地暂存包，再独立执行本设备前缀下超额最旧备份的删除。
  - 删除失败不覆盖上传成功状态，分别记录 `upload_status = "succeeded"` 与 `cleanup_status = "failed"` 及具体原因。
