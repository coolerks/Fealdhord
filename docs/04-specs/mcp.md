# MCP 功能规格

Phase 10 Client，Phase 11 Server。固定 SDK 与协商矩阵在实现前复核，参见 [MCP 调研](../09-research/mcp-sdk-notes.md)。

Client 配置：id、name、transport、command／args 或 url、env credential refs、enabled、permission_policy。stdio 与 HTTP 字段互斥；程序以 argv 启动、不给 shell 解释。UI 显示连接状态、Tools／Resources／Prompts、每工具 auto/ask/deny；外部写默认 ask，未知效果不信任服务注解。

逻辑工具名 `mcp.<server_id>.<tool_name>`，server_id 稳定且唯一。厂商工具名称限制通过映射解决，不能仅用展示名拼接导致重名。断线标不可用，重新连接后重新列举；工具变化不会继承原更宽权限。认证、环境变量与日志脱敏。

Streamable HTTP 连接只要配置 Bearer 或任意非空自定义请求头，就要求远端地址使用 HTTPS。直接使用 `localhost`、回环 IP 或私有 IP 时仍可使用 HTTP。检查在协商和发送请求头之前执行。

Server 初始白名单：search_articles{query}、get_article{id}、list_feeds{cursor?,limit?}、list_categories{cursor?,limit?}、favorite_article{id,is_favorite}、mark_article_read{ids,is_read}。前四只读，后两写；默认读取授权、写入逐客户端策略，拒绝无人批准的危险动作。MCP 外部名称与内置名称独立映射同应用服务。

服务端的「公开工具」和客户端授权的「允许的工具」使用「工具权限」中的中文工具名，支持按中文名称或协议 ID 搜索。配置和授权仍保存协议 ID。

Resources：`fealdhord://article/{id}`、`fealdhord://feed/{id}`、`fealdhord://category/{id}`，只返回清理且有界内容，不暴露文件路径、数据库或 credential。资源 ID 不存在返回协议规范错误；Prompt 是用户选择的内容模板，不是权限。

## 验收

- MCP-01：stdio／Streamable HTTP 均通过发现、读取、工具、取消、超时与断线测试；两服务器同工具名不冲突。
- MCP-02：secret env 不落普通 DB／日志，恶意 annotation 不提升权限，外部写不自动重放。
- MCP-03：Server 默认不监听；启用后认证、Origin、只读／写策略有效；绕过 UI 仍无法越权，资源不泄漏宿主文件。
- MCP-04：至少当前候选协议与一个仍支持的旧客户端完成互操作；版本协商结果写平台矩阵。
## 全局聊天按需连接

聊天将可用的已保存连接名称、稳定 ID 和已知工具名称提供给模型。模型通过 `load_mcp(id)` 按需连接，随后可在本轮使用新发现的工具。连接使用原配置与凭据，沿用既有的技能、计划模式及工具权限。意外断开可重新连接。手动断开会暂停自动连接，重新在设置连接即可恢复。外部调用结果未知时保留原状态，后续连接不会自动重复执行。

## 文章评估管理

服务端可按工具授权开放 article_ai_get_overview、article_ai_list_assessments、article_ai_get_assessment、article_ai_list_jobs、article_ai_preview_job、article_ai_create_job 和 article_ai_control_job。仅适用于未限定数据范围的授权，订阅和分类受限客户端不可见。前五项只读，后两项沿用外部审批。参数和续读见[工具契约](../05-api/tool-contract.md)。

article_ai_draft_policy 只能为未限定数据范围的客户端单独授权，调用沿用审批，使用精选模型生成方案，无配置写权限。
