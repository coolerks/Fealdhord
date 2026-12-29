# 路线图

沿用 Phase 0–12。阶段目标列保留原始验收口径，实际发布与验证见[当前状态](CURRENT.md)。

| 阶段 | 目标 | 前置依赖 | 完成标准 | 状态 |
| --- | --- | --- | --- | --- |
| 规格阶段 | 研究、契约与验收计划 | 原始指令 | 113 节映射、官方研究、文档核验、最终评审摘要 | 已评审 |
| Phase 0 | 工具链与最小桌面工程 | 规格评审批准 | 固定 Wails／Go／Node、doctor 诊断、窗口／绑定／事件往返 | 已完成（macOS arm64） |
| Phase 1 | 正式 Shell | Phase 0 | 玻璃、双布局、主题、调整宽度、图文／无图、语义动效、Reduced Motion | 已完成（组件测试／原生构建） |
| Phase 2 | 数据基础 | Phase 1 | 真实驱动、goose、sqlc、约束、FTS、迁移恢复 | 已完成（数据层／有界接线） |
| Phase 3 | RSS 纵向路径 | Phase 2 | 三格式、发现、条件请求、调度、去重、首图、分类继承 | 已完成（单元／集成／原生构建） |
| Phase 4 | 完整基础阅读器 | Phase 3 | 虚拟双视图、Reader、FTS、分类、状态、OPML、快捷键 | 已实现并通过相关检查（性能／其他平台实测待验收） |
| Phase 5 | AI 服务与基础 Chat | Phase 4 | 三协议流式与非流式契约、模型分配、系统凭据与基础 Chat | 基础功能已实现，验收进行中 |
| Phase 6 | 自动分类与精选 | Phase 5 | Prompt 测试、缓存、手动覆盖、预算和 Smart View | 基础功能已实现，扩展验收进行中 |
| Phase 7 | Runtime | Phase 5–6 | 有限工具循环、Context、审批、审计、取消与恢复 | 已有工具续轮、审批、执行记录与定时运行 |
| Phase 8 | 内置工具 | Phase 7 | 25 个工具 Schema、权限与真实副作用验证 | 已有文章、订阅等读写工具，原定数量不代表现有目录 |
| Phase 9 | Skills | Phase 8 | 声明式文件、CRUD、allowlist、版本与路径安全 | 已有解析、保存、导入和内置 Skill |
| Phase 10 | MCP Client | Phase 8–9 | 两 transport、工具／资源／Prompt、权限、互操作 | 已有 stdio 与 HTTP 客户端及互操作测试 |
| Phase 11 | MCP Server | Phase 10 | 默认关闭、认证、白名单接口与资源、同等权限 | 已有 Streamable HTTP 服务端及授权控制 |
| Phase 12 | 发布收敛 | Phase 0–11 | 五平台、性能、安全、打包、发布门禁 | 已发布 alpha 桌面包与独立服务端，跨平台验收未闭环 |

Phase 7–11 统一由工具平台跟进权限与互操作验证。实现依据包括 `internal/appagent` 下的 skills.go、client_transport.go、server.go 与 client_configuration_test.go。
