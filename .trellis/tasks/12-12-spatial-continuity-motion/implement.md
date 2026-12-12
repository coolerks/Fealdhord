# 实施计划

## 阶段 1：P0 全局基础原语
1. 完善 `frontend/src/lib/motion-tokens.ts`（补充克制弹簧参数 `SPRING_INDICATOR`、`SPRING_COLLAPSE`、统一 `useMotionMode()` 响应式 Hook）。
2. 新增 `frontend/src/components/ui/animated-collapse.tsx` 与 `frontend/src/components/ui/morphing-state.tsx`（含 `ShakeContainer` / `CopyState`）。
3. 升级 `frontend/src/components/ui/tabs.tsx`（基于 `TabsContext` + `useId()` 隔离的 `layoutId` 弹簧滑块，支持水平方向与三档动效降级）。
4. 升级 `frontend/src/components/animated-number.tsx` 为按位独立滚动（`tabular-nums` + 逐字符比较），保留兼容性与现有测试。
5. 升级 `frontend/src/components/ui/button.tsx`（按压微缩反馈 `active:not-disabled:scale-[0.97]`，遵循 `data-motion`）。
6. 升级 `frontend/src/components/code-toolbar.tsx` 与侧栏/聊天/设置中的折叠与复制按钮接入新原语。
7. 编写针对性单测，执行 `typecheck` / `lint` / `test` / `build` 并提交。

## 阶段 2：P1 高频核心场景
1. AI 聊天（`ChatDialog` / `InlineChatPanel` / 工具卡片 / 思考块 / 消息操作栏）：工具调用汇总与折叠、发送/停止形变、流式文本柔和渐显、队列与审批卡片平滑撑开。
2. 文章批量选择与撤销（`ArticleList` / 批量栏 / `Toast`）：批量操作条动态浮现 + `AnimatedNumber` 选中计数。
3. 表单校验与反馈（添加订阅、模型/服务商、MCP、翻译引擎配置弹窗）：错误轻抖动 + 错误提示平滑撑开 + 测试连接/保存多态按钮。
4. 验证并提交。

## 阶段 3：P2 质感抛光
1. 媒体与正文就绪过渡（封面图/头图渐显 `SmoothImage`、阅读器译文段落渐显）。
2. 统计页与概览图表数值联动（指标卡接入 `AnimatedNumber` 与平滑切换）。
3. 后台任务进度反馈（批量刷新、文章评估、OPML 导入平滑进度与完成反馈）。
4. 同步 `docs/02-design/motion-system.md`、`docs/01-status/CURRENT.md`、`docs/08-handoffs/LATEST.md`，完成全量验证并提交。
