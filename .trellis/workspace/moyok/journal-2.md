# Journal - moyok (Part 2)

> Continuation from `journal-1.md` (archived at ~2000 lines)
> Started: 2026-11-26

---



## Session 78: 文章正文流式翻译
<!-- trellis-session: v=2 fp=14c5d701dac6157b -->

**Date**: 2026-11-26
**Task**: 文章正文流式翻译
**Branch**: `codex/interface-clarity`

### Summary

正文按输入输出预算串行流式组批，按段提交与续译，支持定位漏段和配置批大小。

### Git Commits

| Hash | Message |
|------|---------|
| `e448eac` | feat(reader): 按段流式保存和续译文章正文 |

### Testing

- [OK] Go 全量、vet、相关竞态及前端 231 项回归、类型、lint、构建通过。

### Status

[OK] **Completed**

### Next Steps

- 使用用户实际模型和网关测量《Google Antigravity 完整指南》的首段与全文耗时。


## Session 79: 修复正文翻译首轮预算和逐段回填
<!-- trellis-session: v=2 fp=939f99257f4da168 -->

**Date**: 2026-11-26
**Task**: 修复正文翻译首轮预算和逐段回填
**Branch**: `codex/interface-clarity`

### Summary

首轮输出为译文及推理留出余量，优先使用已配置的低推理档位。完整译段在流中独立落库和发布。同网关六段及 89 段样例均一次完成。Go 全量、竞态、静态检查及阅读器回归通过。

### Git Commits

| Hash | Message |
|------|---------|
| `07b09e3` | fix(reader): 修复首轮翻译预算并即时逐段回填 |

### Status

[OK] **Completed**


## Session 80: 修复多引擎文章翻译
<!-- trellis-session: v=2 fp=f9e2abd6030e3d3e -->

**Date**: 2026-11-27
**Task**: 修复多引擎文章翻译
**Branch**: `codex/interface-clarity`

### Summary

修复阿里云协议、凭据来源、标题和摘要完成状态、正文续译和取消、百度限流、后台队列及设置入口。

### Git Commits

| Hash | Message |
|------|---------|
| `3439e50` | fix(translation): 修复多引擎翻译与续译可靠性 |

### Testing

- [OK] Go 全量、相关包竞态与 vet 通过。
- [OK] 前端专项 45 项通过。首次全量有两项失败，单独复跑通过，限制并发并允许一次重试后全量 235 项通过。

### Status

[OK] **Completed**

### Next Steps

- 真实厂商凭据和桌面实机待验证。


## Session 81: 修复聊天工作区文件审查问题
<!-- trellis-session: v=2 fp=c628f6196d2aa81a -->

**Date**: 2026-11-27
**Task**: 修复聊天工作区文件审查问题
**Branch**: `codex/interface-clarity`

### Summary

修复真实产物记录、路径授权、另存为、链接和文本预览及目录分页的七项审查问题。

### Git Commits

| Hash | Message |
|------|---------|
| `bd879a1` | fix(chat): 修复工作区文件审查问题 |

### Testing

- [OK] Go 全量、vet 与相关包竞态通过。
- [OK] 前端 125 项回归、类型检查、lint、生产构建及 Windows 交叉编译通过。

### Status

[OK] **Completed**


## Session 82: 修复运行日志、翻译设置与任务会话回归
<!-- trellis-session: v=2 fp=8c93b8ee6210946e -->

**Date**: 2026-11-30
**Task**: 修复运行日志、翻译设置与任务会话回归
**Branch**: `codex/interface-clarity`

### Summary

完成八项审查修复和四类日志补充。Go 全量、vet、相关竞态、前端类型、lint、生产构建及定向回归通过。前端全量七项其他失败在修复前基线复现。

### Git Commits

| Hash | Message |
|------|---------|
| `e818e93` | fix(logs): 统一脱敏并按已保存偏好落盘 |
| `9c7f76e` | fix(translation): 串行保存设置并原子切换翻译方式 |
| `63e64e2` | fix(schedule): 分页读取任务会话并补齐投递终态日志 |
| `105f871` | fix(logs): 补齐后端诊断与配置生命周期日志 |
| `4a61175` | test(schedule): 验证主工作区打开任务会话和返回草稿 |

### Status

[OK] **Completed**


## Session 83: 修复主题系统审查问题
<!-- trellis-session: v=2 fp=6d107109b5be9f63 -->

**Date**: 2026-12-01
**Task**: 修复主题系统审查问题
**Branch**: `codex/interface-clarity`

### Summary

完成主题切换、覆盖导入回滚、目录边界、离线 CSS、预览隔离及 AI 微调的六项审查修复。

### Git Commits

| Hash | Message |
|------|---------|
| `0f67f3b` | fix(theme): 修复主题切换、存储、预览与 AI 编辑 |

### Testing

- [OK] Go 竞态、全包 vet 与构建、前端类型、lint、构建、主题定向回归和 Chromium 预览通过。
- [OK] 前端全量复跑 267 项通过，4 项失败均在修改前复现。

### Status

[OK] **Completed**


## Session 84: 修复定时任务、运行日志与聊天交互
<!-- trellis-session: v=2 fp=e4e0381b65fa952f -->

**Date**: 2026-12-02
**Task**: 修复定时任务、运行日志与聊天交互
**Branch**: `codex/interface-clarity`

### Summary

定时任务沿用主聊天模型选择，任务故障保留错误码。运行日志支持选中复制，补齐工具准备反馈并清理内嵌查找状态。相关 Go 竞态、应用构建和 23 项前端回归通过。

### Git Commits

| Hash | Message |
|------|---------|
| `5c3169a` | fix: 修复定时任务执行、日志复制与聊天反馈 |

### Status

[OK] **Completed**


## Session 85: 修复阅读器与文章库审查问题
<!-- trellis-session: v=2 fp=01778e913d0e47f4 -->

**Date**: 2026-12-03
**Task**: 修复阅读器与文章库审查问题
**Branch**: `codex/interface-clarity`

### Summary

修复审查列出的 13 项问题并恢复原文章右键菜单。Go 全量测试、前端 300 项用例、类型检查及构建通过。

### Git Commits

| Hash | Message |
|------|---------|
| `e991eed` | fix: 修复阅读器与文章库审查问题 |

### Status

[OK] **Completed**


## Session 86: 修复新内置主题与默认主题个性化审查问题
<!-- trellis-session: v=2 fp=7a99d286449c84a6 -->

**Date**: 2026-12-04
**Task**: 修复新内置主题与默认主题个性化审查问题
**Branch**: `codex/interface-clarity`

### Summary

恢复离线纹理加载，修复默认主题侧栏选中样式与预览同步，补齐分类回退和文字对比度检查。

### Git Commits

| Hash | Message |
|------|---------|
| `55d2847` | fix: 恢复内置主题的纹理资源加载 |
| `5a9ea12` | fix: 修复默认主题预览、选中样式与配色 |

### Testing

- [OK] Go 主题和设置竞态、AI 主题工具、定向 vet 和构建通过。前端 27 项定向测试、类型检查、ESLint、生产构建及 Chrome 样式核对通过。存储管理测试的同一失败在修复前版本已复现。

### Status

[OK] **Completed**


## Session 87: 修复主题精简后的界面回归
<!-- trellis-session: v=2 fp=e82cf743570bc8bb -->

**Date**: 2026-12-04
**Task**: 修复主题精简后的界面回归
**Branch**: `codex/interface-clarity`

### Summary

修复电子墨水与瑞士主义的选中对比度和电子墨水键盘焦点，校正浅色主按钮渐变与瀑布流轮换配色，更新 16 套主题规格。

### Git Commits

| Hash | Message |
|------|---------|
| `fc8906e` | fix: 修复内置主题可读性、焦点与瀑布流配色 |

### Testing

- [OK] Go 竞态、定向 vet 与 Go 构建，前端 22 项定向测试、类型检查、ESLint 和生产构建通过。Chrome 85 项样式断言通过。

### Status

[OK] **Completed**


## Session 88: 修复生成式 UI 审查问题
<!-- trellis-session: v=2 fp=61c6c060e7aa0e77 -->

**Date**: 2026-12-10
**Task**: 修复生成式 UI 审查问题
**Branch**: `codex/interface-clarity`

### Summary

修复 11 项审查发现并更新聊天规格、绑定契约与交接。Go 相关包竞态测试、聊天前端 72 项、类型检查、lint、构建和绑定比对通过。前端全量 347 项通过，3 项基线失败。

### Git Commits

| Hash | Message |
|------|---------|
| `02c754b` | fix(chat): 修复生成式 UI 安全边界与交互回归 |

### Status

[OK] **Completed**


## Session 89: 受限 RSS 订阅地址二次确认
<!-- trellis-session: v=2 fp=19c84e89203ac05a -->

**Date**: 2026-12-11
**Task**: 受限 RSS 订阅地址二次确认
**Branch**: `codex/interface-clarity`

### Summary

完成受限订阅拨号前确认、逐跳检查和刷新授权，相关 Go 与前端验证通过。

### Git Commits

| Hash | Message |
|------|---------|
| `b034f86` | feat(rss): 添加受限订阅地址二次确认 |

### Status

[OK] **Completed**


## Session 90: 统一手动和 AI 订阅地址规则
<!-- trellis-session: v=2 fp=e3c73a0a14aa5d5c -->

**Date**: 2026-12-11
**Task**: 统一手动和 AI 订阅地址规则
**Branch**: `codex/interface-clarity`

### Summary

移除 RSS 地址的额外确认，修正聊天工具限制并完成本机订阅入库回归。

### Git Commits

| Hash | Message |
|------|---------|
| `696c8c8` | fix(rss): 手动与 AI 订阅直接支持内网地址 |

### Status

[OK] **Completed**


## Session 91: 文章 AI 评估管理与个性化
<!-- trellis-session: v=2 fp=5fe8ff59a0cd2445 -->

**Date**: 2026-12-12
**Task**: 文章 AI 评估管理与个性化
**Branch**: `codex/interface-clarity`

### Summary

完成五维评分、分类规则、范围任务、批量试跑、反馈以及 Agent 和 MCP 管理。全仓 Go 测试、前端构建、相关 lint 和 98 个组件测试通过。未调用真实模型或运行原生 UI。

### Git Commits

| Hash | Message |
|------|---------|
| `1efb9b6` | feat: 持久化文章评估队列并接入阅读偏好和分类规则 |
| `7dae134` | feat: 在文章 AI 设置追踪进度、选择范围重评并编辑偏好与分类规则 |
| `915f34f` | feat: 支持五维精选、单分类更新、联合评估和反馈样本 |
| `8ccb37b` | feat: 在阅读和设置中联合评估、调整权重、试跑对比和反馈 |
| `d493db8` | feat: 为 Agent 与 MCP 提供评估查询、预估和任务管理工具 |

### Status

[OK] **Completed**


## Session 92: 精选预设与 AI 对话方案
<!-- trellis-session: v=2 fp=0c13570f1cdea31b -->

**Date**: 2026-12-12
**Task**: 精选预设与 AI 对话方案
**Branch**: `codex/interface-clarity`

### Summary

四套预设、增量评分和对话修订已交付。全仓 Go 测试、前端构建、相关 lint 与 100 项前端测试通过。未实机或真实模型验收。

### Git Commits

| Hash | Message |
|------|---------|
| `ba9c5cc` | feat: 接入信息增量评分、质量门槛和可修订的精选方案生成 |
| `7cda425` | feat: 提供四套精选预设与可预览、追问和应用的 AI 方案 |

### Status

[OK] **Completed**


## Session 93: 分类专题追踪与动态概览
<!-- trellis-session: v=2 fp=b81abdc9f63f0e58 -->

**Date**: 2026-12-12
**Task**: 分类专题追踪与动态概览
**Branch**: `codex/interface-clarity`

### Summary

完成分类首页两级偏好、时间回顾、目标及摘要生成。前端 99 项和 Go 摘要测试通过，真实模型和原生窗口未测。

### Git Commits

| Hash | Message |
|------|---------|
| `91543c3` | feat: 为分类增加 AI 追踪概览、时间回顾与两级首页偏好 |

### Status

[OK] **Completed**


## Session 94: 折栈自托管 Web 与桌面密码保护阶段一至四
<!-- trellis-session: v=2 fp=d2a5f028fdf9bdb1 -->

**Date**: 2026-12-26
**Task**: 折栈自托管 Web 与桌面密码保护阶段一至四
**Branch**: `main`

### Summary

接入 Gin 和 Wails 总入口鉴权，浏览器实测设密、文章绑定、刷新事件、OPML 及注销。Linux 静态交叉构建通过。Chat 原有预算断言失败，阶段五未实施。

### Git Commits

| Hash | Message |
|------|---------|
| `e8fca278` | feat: 支持折栈自托管 Web 服务、单管理员认证及桌面密码保护 |

### Status

[OK] **Completed**


## Session 95: Web 服务端发行与维护
<!-- trellis-session: v=2 fp=d373c03aba7160ec -->

**Date**: 2026-12-26
**Task**: Web 服务端发行与维护
**Branch**: `main`

### Summary

五平台交叉构建、双架构容器、HTTPS、离线维护及发布自动化。Docker 重建、认证、TLS 和升级回归通过，未发布，完整部署验收待做。

### Git Commits

| Hash | Message |
|------|---------|
| `4795d230` | test: 补齐旧库升级夹具中的通知中心回退步骤 |
| `3bfbf1a1` | feat: 支持自托管服务五平台发行、HTTPS、离线维护与多架构容器发布 |

### Status

[OK] **Completed**


## Session 96: 十语界面迁移与回归收尾
<!-- trellis-session: v=2 fp=6b32244bab3bf02e -->

**Date**: 2026-12-28
**Task**: 十语界面迁移与回归收尾
**Branch**: `main`

### Summary

补齐原生文件对话框、通知和动态图标，验证阅读与聊天状态、客户端语言隔离。十语各 3239 键，前端 485 项测试通过。Go 仍有 6 项既有失败，实机显示待发布核验。

### Git Commits

| Hash | Message |
|------|---------|
| `34c4b35b` | fix: 区分正文重新提取失败并校准本地化回归测试 |
| `987f5f8c` | feat: 让桌面文件对话框跟随界面语言 |
| `f706c764` | fix: 按当前语言展示备份、任务与外部投递通知 |
| `d879be05` | fix: 本地化图标名称与搜索并同步动画测试时钟 |
| `c63b6d3e` | test: 验证语言切换隔离与阅读会话保留并统一数字格式 |
| `ce427f16` | docs: 记录十语界面验收结果与平台验证范围 |

### Status

[OK] **Completed**


## Session 97: 修复六项 Go 回归
<!-- trellis-session: v=2 fp=76151453303a9117 -->

**Date**: 2026-12-28
**Task**: 修复六项 Go 回归
**Branch**: `main`

### Summary

重建历史 v21 夹具，精简无人值守 OpenUI 提示，按外部渠道和结构化事件检验通知。全量 Go 测试通过。

### Git Commits

| Hash | Message |
|------|---------|
| `c0068c45` | test: 通过历史迁移构造 v21 旧库并验证真实升级 |
| `fc1ccb66` | fix: 移除无人值守 OpenUI 提示中冲突的交互示例 |
| `207a5365` | test: 区分外部通知渠道与内置收件箱并核验告警日志 |
| `29244a30` | docs: 记录六项 Go 回归验证及历史库构造规范 |

### Status

[OK] **Completed**


## Session 98: 统一发布基线与任务状态
<!-- trellis-session: v=2 fp=500acc844caceff8 -->

**Date**: 2026-12-29
**Task**: 统一发布基线与任务状态
**Branch**: `main`

### Summary

核实 alpha.72 和四项未发布提交，补归档七项交付，保留 Web 部署与跨平台验收。

### Git Commits

| Hash | Message |
|------|---------|
| `43f9ac47` | docs: 核对 alpha.72 与本地进度，统一状态入口并补归档七项任务 |

### Testing

- [OK] 任务上下文、80 份任务关系和状态链接、i18n:check、i18n:lint、git diff --check 通过。未重跑业务全量测试。

### Status

[OK] **Completed**

### Next Steps

- 按 docs/01-status/BACKLOG.md 补部署、安装升级和真实库性能验收。
