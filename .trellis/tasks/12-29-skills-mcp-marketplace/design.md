# Skills 与 MCP 市场技术设计

## 1. 后端模块拆分

### 1.1 新增 `internal/marketplace`
- `types.go`：统一模型定义
  - `SkillMarketItem`、`SkillAuditEntry`、`SkillAuditReport`、`SkillDownloadFile`、`SkillDownloadPackage`
  - `MCPMarketCategory`、`MCPMarketParameter`、`MCPInstallOption`、`MCPMarketItem`、`MCPMarketListResult`
- `client.go`：共享 HTTP 客户端（复用 `netproxy.ProxyFunc`、安全超时、禁止无限重定向、响应体上限、结构化 `slog` 日志）
- `skills_sh.go`：`skills.sh` 搜索（`q >= 2`）、下载（`files[]` + `hash`）、安全审计（`/api/v1/skills/audit/...`）
- `mcp_ravitemer.go`：`ravitemer/mcp-registry` 全量拉取、磁盘缓存（`marketplace-cache/ravitemer-registry.json`，6h TTL）、本地过滤/排序、安装配置模板解析
- `mcp_official.go`：Official MCP Registry `/v0.1/servers` 分页/搜索（`search >= 3`）、详情拉取、`packages[]`/`remotes[]` → `MCPInstallOption` 转换器
- `runtime_probe.go`：轻量 `exec.LookPath` 探测（`npx`/`node`/`uvx`/`python3`/`docker` 等），带内存缓存
- `service.go`：门面服务，聚合三大数据源、统一 `canonicalId` 计算（`officialRegistryName` 优先）与本机运行时状态注解

### 1.2 扩展 `internal/appagent`
- **Skills**（`skills.go`、`skill_packages.go`）：
  - `Skill` 新增 `Source *SkillSource`（`provider`/`id`/`repo`/`hash`/`installedAt`/`updatedAt`）。
  - 新增 `PreviewSkillFromFiles(ctx, files, source)`：写入 `skill-packages/import-*` 临时目录，100% 复用 `validPackagePath`、`parseSkill` 与大小上限校验，返回带 `importId` 的 `Skill` 及文件列表，另提供 `ReadSkillImportFile(importID, path)` 供前端左树右文只读预览任意文件内容。
  - 更新 `finishSkillImport`：保留来源元数据 `Source`；支持更新已有同源 Skill 时保留 `Enabled`/`Icon`/`Color`，若目标 `Name` 已存在但 `Source.ID` 不同则返回 `SkillNameConflict`。
- **MCP Client**（`client_config.go`、`client.go`、`api.go`）：
  - `ClientConfig` 新增 `Source *MCPClientSource`（`provider`/`serverId`/`canonicalId`/`version`/`installMethod`/`homepage`/`repository`/`installedAt`）。
  - `Platform` 新增 `activeConnects map[string]context.CancelFunc` 与 `CancelMCPConnect(attemptID string) bool`，在 `ConnectMCP` 登记可取消上下文，前端点「终止」立即中断连接与子进程。
- **Market API & AI Tools**（`marketplace_api.go`、`marketplace_tools.go`）：
  - 挂在 `appagent.API` 上统一暴露给桌面 Wails 与自托管 Web：
    - `SearchSkillMarket(ctx, query, limit)`
    - `PreviewMarketSkill(ctx, source, skillID)`（下载 + 并发查审计 + 写入临时导入目录）
    - `ReadSkillImportFile(importID, path)`
    - `CheckSkillUpdates(ctx)`（并发限流比对所有带 `source` 的 Skill 的远端 `hash`）
    - `ListMCPMarket(ctx, query)`（支持 `provider: "featured" | "official"`、搜索词、分类、传输类型、排序、游标、强制刷新）
    - `GetMCPMarketServer(ctx, provider, id)`
    - `CancelMCPConnect(attemptID)`
  - 注册 AI 工具：
    - `marketplace.search`（只读）与 `marketplace.install`（需审批），均以 `kind=skill|mcp` 区分来源。
    - 生产构造器在恢复内置 MCP 服务前注册。没有合并规则时按 kind 继承旧拒绝或询问，旧单类外部授权不自动扩大，需重新选择。
    - 超过 90 项时为发现和调用保留两个位置，按注册顺序保留原有工具。预算不足时使用原有紧凑目录。

## 2. 前端架构

- **复用组件**（`frontend/src/features/settings/marketplace/`）：
  - `SkillMarketPanel.tsx`：技能市场网格、快捷标签、搜索、来源与免责条
  - `SkillInstallDialog.tsx`：左树右文只读预览、4 家审计明细、风险提示、确认安装/更新（同时供设置页与聊天 OpenUI 复用！）
  - `MCPMarketPanel.tsx`：精选/官方双 Tab、分类与传输 `SearchableSelect`、排序、2 列卡片网格、图标优雅回退
  - `MCPInstallDialog.tsx`：安装方式切换、完整命令/URL 审查、参数与密钥表单、可调超时（默认 300s）、实时安装日志面板 +「终止」按钮（同时供设置页与聊天 OpenUI 复用！）
- **更新与翻译**：先按返回列表计算提示数量，再由 React 纯更新函数保留失败项的旧标记。设置加载完成后才发起翻译。双语与译文共用请求，逐批检查缓存和在途状态，取消后不再启动后续批次。响应引擎与目标语言必须匹配请求作用域。
- **设置页集成**（`AIPlatformSettings.tsx`、`settings-registry.ts`）：
  - Skills 页顶部 Tab：`技能市场` | `已安装`
  - MCP 页顶部 Tab：`MCP 市场` | `外部连接` | `MCP 服务端`
- **聊天 OpenUI 集成**（`frontend/src/features/chat/openui/` & `ChatDialog.tsx`）：
  - 新增 `MCPMarketCard`、`MCPMarketList`、`SkillMarketCard`、`SkillMarketList` 组件及 `@InstallMCP`、`@InstallSkill` 动作。
  - `SkillMarketCard` 使用可选的 `installable`，与设置页共享仓库来源检查。旧卡片无该字段时仍须满足 `owner/repo` 格式。
  - 在 `ChatDialog.tsx` 中响应 `InstallMCP` / `InstallSkill` 动作，直接唤起共享的 `MCPInstallDialog` / `SkillInstallDialog` 弹窗，完成人工确认安装与状态同步。
  - 精炼更新 `internal/chat/openui_prompt.txt` 并验证 `TestOpenUIPromptSelectionPreservesChatBudget` 预算测试通过。
