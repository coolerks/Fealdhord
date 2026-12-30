# Skills 与 MCP 市场 PRD

## 目标

为折栈引入 Skills 市场与 MCP 市场，复用公开生态而不自建市场数据库，同时支持在设置页与 AI 聊天中发现、审查和安装外部 Skills 与 MCP 服务。

## 数据来源

1. **Skills 市场**：`skills.sh`（免认证 `/api/search`、`/api/download/{owner}/{repo}/{skill}`、`/api/v1/skills/audit/{owner}/{repo}/{skill}`），失败时保留本地 ZIP / `SKILL.md` 导入降级。
2. **MCP 市场（精选分类）**：`ravitemer/mcp-registry`（`registry.json` 与 `servers/{id}.json`），带 14 个分类、Star 数、NPM 下载量、官方/认证/精选标记与参数模板，后端磁盘缓存 + 本地秒搜。
3. **MCP 市场（官方目录）**：Official MCP Registry（`https://registry.modelcontextprotocol.io/v0.1/servers`），支持服务端搜索（≥3 字符）与游标分页。

## 核心需求与验收标准

1. **应用市场式界面与入口顺序**
   - Skills 设置页顶部切换：`技能市场` | `已安装`。
   - MCP 设置页顶部切换：`MCP 市场` | `外部连接` | `MCP 服务端`；市场内设 `精选` | `官方目录` 子 Tab 与 2 列卡片网格。
   - 尽可能丰富展示元数据：图标（失败优雅回退）、安装量/Star/NPM 下载量、仓库/官网外链跳转、分类、标签、版本号、许可证、官方/认证/精选/归档状态。
   - Skills 市场未输入搜索词时，提供快捷方向标签并自动触发初始检索铺底。
2. **数据来源标注与人工确认门禁**
   - 市场顶部标注当前数据来源与外链，并明确免责提示：「折栈不对该 MCP/Skill 来源及其内容负责，请人工确认安全后再安装」。
   - Skill 点击安装/更新弹出宽尺寸确认弹窗：展示风险提示、来源仓库外链、内容 Hash、多机构安全审计明细，以及**左侧文件树 + 右侧只读内容预览**，点击「确认安装/更新」落盘。
   - MCP 点击安装弹出配置审查确认弹窗：展示风险提示、来源链接、安装方式（桌面 Streamable HTTP 可选 OAuth，标明不支持的 SSE、stdio OAuth 和 MCPB）、完整执行命令或远程端点、本机运行时探测、参数/密钥表单（密钥存系统钥匙串）、可调启动超时（默认 300 秒）。点击「确认安装」后在弹窗内实时展示安装日志，并提供**「终止」按钮**随时中止进程。
   - 自托管 Web 模式同样允许安装 stdio 与 Streamable HTTP MCP。
   - 已安装 MCP 二次点击允许继续安装新实例（自动建议新名称）或快捷跳转编辑已有实例。
3. **Skill 检查更新**
   - 已安装 Skills 列表提供「检查更新」按钮，对来自市场的 Skill 并发比对远端 `hash`，有变更标出「有更新」并支持经只读预览弹窗确认更新（保留原启用状态、图标与颜色）。
4. **AI 工具与生成式 UI（OpenUI）**
   - 新增 AI 内置工具：搜索 Skill 市场、搜索 MCP 市场、安装 Skill（需审批）、安装 MCP（需审批）。
   - 新增 OpenUI 域组件：`MCPMarketCard`、`MCPMarketList`、`SkillMarketCard`、`SkillMarketList` 及 `@InstallMCP`、`@InstallSkill` 动作，支持在聊天页面直观展示市场结果并一键唤起确认安装弹窗。
5. **合规与质量**
   - 复用 `netproxy.ProxyFunc`、系统钥匙串凭据存储、工具权限审批体系与现有备份脱敏机制。
   - 前端使用 `frontend/src/components/ui/` shadcn/ui 组件，补齐十语 i18n 并通过 `i18n:check` / `i18n:lint`。

## 2026-12-30 桌面 OAuth 复核

- 同一 ID 的旧连接候选不能覆盖已提交的编辑、刷新、暂停或删除。取消成功后不得保存候选配置和凭据。
- 初始化、工具发现可触发交互。运行期挑战返回 MCPOAuthRequired，用户重新授权后自行重试，不重放工具。
- 根资源与路径资源分别验证换码、重启和刷新。错误回调与成功回调使用一致的 issuer 校验，页面不反射上游描述。
- 保持 Web 限制和市场工具审批。回归见 internal/appagent/client_commit_test.go、client_oauth_test.go 及 frontend/src/App.test.tsx。

## 2026-12-30 MCP Go SDK v1.9.1

保留默认协商。TestMCPClientProtocol、TestMCPHTTP 覆盖四版工具调用与服务端授权，TestMCPOAuthOIDCInsufficientScope 覆盖运行期 403 和 OIDC 元数据回退。仅用本地模拟服务验证。
