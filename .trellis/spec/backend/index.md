# 后端代码规范索引

状态：2026-11-04 整体规范已评审；Phase 0 基础调用链、原生阅读体验及 Phase 2 领域数据基础有实际源码和验证，其余领域规范仍需后续阶段落地。用户要求中文优先于旧模板的 English 提示。

| 规范 | 内容 |
| --- | --- |
| [Web 访问控制](web-access.md) | 服务端入口、登录、平台绑定和文件传输 |
| [后端目录与依赖边界](directory-structure.md) | 对应行为与验证门禁 |
| [数据库、迁移与身份](database-guidelines.md) | 对应行为与验证门禁 |
| [OPML 文件能力与事务](opml-guidelines.md) | 一次性授权、预览、事务导入及安全导出 |
| [安全正文与登记资源](reader-guidelines.md) | Reader HTML、提取、缓存、取消与本地资源边界 |
| [分类管理与导航](navigation-guidelines.md) | 分类 CAS、删除预览、全库计数及历史继承范围 |
| [全库文章查询与游标](article-query-guidelines.md) | 分页、FTS 版本、候选边界及纯文本命中范围 |
| [主题存储与离线资产](theme-storage.md) | 受限文件句柄、暂存发布、源码与渲染结果 |
| [受控网络与 Feed 解析](network-guidelines.md) | SSRF、压缩限额与三格式解析契约 |
| [错误与取消](error-handling.md) | 对应行为与验证门禁 |
| [文章 AI 评估](article-ai-guidelines.md) | 快照、预算、来源与精选游标 |
| [MCP 客户端授权](mcp-grants.md) | 创建、修改权限、轮换令牌与撤销 |
| [会话目录、Skill 与本地工具](chat-workspace-tools.md) | 分组目录、读取配额、安装及命令审批 |
| [通知收件人配对](notification-pairing.md) | 平台入站事件、临时监听与用户确认 |
| [微信通知绑定](wechat-binding.md) | 扫码请求、会话令牌与终止状态 |
| [文章手动发送](article-share.md) | 内容选择、通知渠道、全文与链接格式 |
| [日志与执行审计](logging-guidelines.md) | 对应行为与验证门禁 |
| [后端质量与验证](quality-guidelines.md) | 对应行为与验证门禁 |

相关产品契约以 [文档入口](../../../docs/README.md) 为索引；若后续实现改变契约，同阶段修改对应规格。禁止子代理，codex.dispatch_mode 保持 inline。

涉及界面、错误、命令、通知、语言或区域格式时，开发前阅读[国际化契约](../../../docs/04-specs/i18n.md)，执行 AGENTS.md 国际化检查。新增跨层字段使用稳定标识，明确用户可见文本的翻译位置。
