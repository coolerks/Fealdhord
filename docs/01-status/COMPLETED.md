# 已完成阶段

## 2026-12-29 补归档

日期沿用原完成记录或对应交付日。阅读增强、Today 和官网预览依据 12 月 3、13、16 日交接与实现补结项。OpenUI 的完成提交为 `740b0a01`。归档只覆盖原任务范围，实机缺口仍见[待办](BACKLOG.md)。

- 12-03 [阅读器与库管理能力增强](../../.trellis/tasks/archive/2026-12/12-03-reader-library-enhancements/task.json)
- 12-10 [AI 生成式 UI（OpenUI Lang）](../../.trellis/tasks/archive/2026-12/12-10-ai-generative-ui/task.json)
- 12-12 [交互动效升级：物理连贯性与零跳变布局](../../.trellis/tasks/archive/2026-12/12-12-spatial-continuity-motion/task.json)
- 12-13 [Today 每日阅读台与多风格视图](../../.trellis/tasks/archive/2026-12/12-13-today-dashboard/task.json)
- 12-16 [真实 UI 沙箱、主题预览重做与全量产品文档](../../.trellis/tasks/archive/2026-12/12-16-real-ui-preview-website-docs/task.json)
- 12-21 [备份与恢复 v1（本地导出恢复与定时 S3 备份）](../../.trellis/tasks/archive/2026-12/12-21-backup-and-restore/task.json)
- 12-21 [通知中心 v1 与全应用通知规范重构](../../.trellis/tasks/archive/2026-12/12-21-notification-center/task.json)

[阅读增强逐项提交](../08-handoffs/history/2026-12-03-reader-library-enhancements.md) · [十语归档](../../.trellis/tasks/archive/2026-12/12-27-i18n/task.json) · [Go 回归归档](../../.trellis/tasks/archive/2026-12/12-28-go-regressions/task.json)

## 原阶段记录

- 2026-12-28 六项 Go 回归修复完成。历史库构造、只读提示预算及通知断言已修正。全量 go test ./... -count=1 通过。

- 2026-12-28 [十语界面交付记录](../08-handoffs/i18n-2026-12-28.md) 覆盖桌面与自托管 Web，十语各 3239 键。前端 485 项测试、生产构建、lint 和国际化检查通过。交付时的 6 项 Go 测试失败已在后续回归修复中解决，跨平台实机及远程 CI 未验收。

2026-11-04：完成 v2.0 原文归档、需求与官方技术研究、首版中文规格编写和静态文档核验。随后用户已批准实施；该条只记录规格阶段，不代表全部应用完成。实际检查结果见 docs/09-research/validation.md。

2026-11-04：Phase 0 工程与基础调用链本机验收完成；已按持续授权提交为 0b654c3 并归档；开发规则提交为 1611640。

2026-11-04：Phase 1 正式 Shell、虚拟双视图、主题／动态模式、键盘和 SQLite 偏好恢复完成；前端 19 项、设置 5 项及 race、Go test／vet 与原生构建通过。未新增 E2E；生产库为空，RSS 与完整数据基础待后续阶段。

2026-11-04：原生阅读体验修订完成（942ec94），包括系统／应用菜单、全局右键、中性配色与真实窗口材质、内部图标动画。随后按持续授权完成 Phase 2 数据基础，首批迁移／快照恢复提交为 8253005，真实领域仓储／FTS／状态及前端有界接线同阶段完成。

2026-11-05：[Phase 3 RSS](../../.trellis/tasks/archive/2026-11/11-05-phase3-rss/task.json)及四个子任务实现、检查并归档。网络解析 24bd2a8，订阅刷新 0f02953，首图与装配 9a37105，界面接线及联验 264c3df。Go 全包／相关 race、前端 54 项、绑定与原生构建／调试签名通过；[验收记录](../09-research/phase3-validation.md)。未新增 E2E 或自动推送。

2026-11-06：[Phase 4 基础阅读器](../../.trellis/tasks/archive/2026-11/11-05-phase4-reader/task.json)及四个子任务完成并归档。查询c1a3960、分类a034025、阅读47e695a、OPML af5589e；调试签名构建修复6cf26d3。Go全包test／vet与相关race、前端20文件80项／类型／lint、SQLC／绑定、production构建和macOS调试签名通过；[验收](../09-research/phase4-validation.md)列出未测范围。无E2E或自动推送。

2026-12-12：[文章 AI 评估管理](../../.trellis/tasks/archive/2026-12/12-12-article-ai-management/implement.md) 完成。设置、阅读入口与 Agent 工具共用评估队列，支持联合评估、单分类更新、五维精选、批量试跑及反馈。

2026-12-12：[精选预设与 AI 规则草案](../../.trellis/tasks/archive/2026-12/12-12-scoring-presets/implement.md) 完成四套预设、质量门槛、信息增量和对话生成方案。
