# 前端代码规范索引

状态：2026-11-04 整体规范已评审；Phase 0 基础调用链、原生阅读体验及 Phase 2 领域数据基础有实际源码和验证，其余领域规范仍需后续阶段落地。用户要求中文优先于旧模板的 English 提示。

| 规范 | 内容 |
| --- | --- |
| [前端目录与边界](directory-structure.md) | 对应行为与验证门禁 |
| [组件、视觉与可访问性](component-guidelines.md) | 对应行为与验证门禁 |
| [Hook、查询与订阅](hook-guidelines.md) | 对应行为与验证门禁 |
| [状态所有权与恢复](state-management.md) | 对应行为与验证门禁 |
| [TypeScript 与边界数据](type-safety.md) | 对应行为与验证门禁 |
| [RSS 功能接线](rss-guidelines.md) | 订阅表单、刷新恢复、Query 与隐私策略 |
| [前端质量与性能](quality-guidelines.md) | 对应行为与验证门禁 |

相关产品契约以 [文档入口](../../../docs/README.md) 为索引；若后续实现改变契约，同阶段修改对应规格。禁止子代理，codex.dispatch_mode 保持 inline。

涉及界面、错误、命令、通知、语言或区域格式时，开发前阅读[国际化契约](../../../docs/04-specs/i18n.md)，执行 AGENTS.md 国际化检查。新增跨层字段使用稳定标识，明确用户可见文本的翻译位置。
