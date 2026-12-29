# 活动任务索引

## 2026-12-29 Alpha 六批验收记录

[首轮验收报告](../../07-quality/alpha-acceptance.md) · [Trellis 总任务](../../../.trellis/tasks/12-29-alpha-acceptance/prd.md)。基线 d6abfa5f，六批已检查，待补实机和真实服务证据。高命中率搜索超预算、设置页 lint 错误及复跑情况见报告。首轮只记录，后续修复进展见报告。Skills 与 MCP 市场、自动更新暂缓。

## 原有任务记录

2026-12-29。生命周期以 Trellis 为准，交付口径见[当前状态](../CURRENT.md)。以下十项均为 in_progress。Phase 5 的三个子项尚未逐项结验，任务树完成数不表示功能完成率。

- [折栈项目需求与技术规格](../../../.trellis/tasks/11-04-fealdhord-spec/task.json)　规格评审和 Phase 0–4 已完成，保留父任务跟踪 Phase 5。
- [Phase 5 · AI 服务与基础 Chat](../../../.trellis/tasks/11-06-phase5-ai-chat/task.json)　三协议、设置、Chat 已接入，三个子项仍跟踪协议和实机验收。
- [模型契约与三协议 Adapter](../../../.trellis/tasks/11-06-ai-model-adapters/task.json)　文本与工具路径已有实现，待完整协议矩阵。
- [Provider、凭据与模型设置](../../../.trellis/tasks/11-06-ai-provider-settings/task.json)　设置与模型分配已接入，待各平台凭据实测。
- [基础 Chat 与本地会话](../../../.trellis/tasks/11-06-ai-basic-chat/task.json)　会话、历史及取消已实现，待真实模型与桌面复验。
- [Phase 6 自动分类与精选](../../../.trellis/tasks/11-06-phase6-classification-featured/task.json)　分类、评估和精选已有实现，待预算与手动覆盖验收。
- [Phase 7 受限工具运行时](../../../.trellis/tasks/11-06-phase7-tool-runtime/task.json)　已超出首个只读工具范围，与工具平台共同跟踪取消、恢复和审批验收。
- [AI 能力与工具平台](../../../.trellis/tasks/11-21-ai-tool-platform/task.json)　已接入内置工具、Skills、MCP 双端，待外部互操作与真实副作用验证。
- [软件更新、官网文档与全平台打包发布](../../../.trellis/tasks/12-16-software-update-website-release/task.json)　已发布 alpha.72。本地 7bd113a6 未发布，安装、自替换及线上更新源待核。
- [折栈自托管 Web 版与桌面密码保护](../../../.trellis/tasks/12-26-self-hosted-web/task.json)　保留 main 进行中状态。alpha.72 已提供服务端附件，阶段五第六项待验收。

## 本机另有三项未跟踪记录

- `00-bootstrap-guidelines` 是初始化任务，保留原状态，不计入产品阶段。
- `11-25-scheduled-task-conversations` 和同名镜像是旧规划。迁移 38–39、`162a91e8` 与 `internal/chat/scheduled.go` 已支持真实任务会话。原规划逐条定位、旧记录兼容等验收未逐项对齐，不能按旧模板重新实施或直接结项。
- `12-12-app-motion` 与已归档的空间连续性任务部分重叠。已有 `5586b0f8` 等实现，原 R1–R5 全局要求未逐项核验，保留草案。

已归档的父子关系按目录名跨 archive 查找。[阶段记录](../COMPLETED.md)收录补归档项。
