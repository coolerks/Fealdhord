# AI 生成式 UI 实施计划

## 阶段 1：基础设施、Chart 底座与设置开关
1. 在 `frontend/` 安装 `@openuidev/react-lang`、`zod`、`recharts`。
2. 新增 `frontend/src/components/ui/chart.tsx` 与 `frontend/src/style.css` 的 `--chart-1..5` 变量。
3. 后端 `internal/settings/preferences.go` 新增 `ChatGenerativeUIEnabled`（默认 `true`，兼容旧 JSON 缺省值），更新测试与 Wails/TS 类型夹具。
4. 设置页 `SettingsDialog.tsx` 在「聊天显示」新增「生成式 UI」开关。
5. 后端 `internal/chat` 新增 `openui_prompt.go` + 占位 `openui_prompt.txt`，按偏好注入系统提示词并记录结构化日志。
6. 验证：Go `settings` / `chat` 单测 + 前端 `typecheck` / `lint`，本地提交 Git。

## 阶段 2：Lucide 图标桥接、布局/展示与 8 类专业图表组件
1. 实现 `openui/icon.tsx`（全量 Lucide 懒加载解析 + 安全降级）。
2. 实现 `openui/components-layout.tsx`（8 个布局容器）。
3. 实现 `openui/components-display.tsx`（12+ 信息展示组件，含可搜索排序 `DataTable` 与 `ComparisonMatrix`）。
4. 实现 `openui/components-charts.tsx`（8 类 Recharts + shadcn/ui Chart 组件）。
5. 验证：前端 `typecheck` / `lint`，本地提交 Git。

## 阶段 3：深度表单、折栈专属组件、Prompt 生成与动作闭环
1. 实现 `openui/components-forms.tsx`（11+ shadcn/ui 表单与交互控件，支持 `formState` 与 `$var` 联动）。
2. 实现 `openui/components-domain.tsx`（8 个折栈专属业务组件）与 `openui/actions.ts`。
3. 聚合 `openui/library.ts` 并运行脚本生成最终 `internal/chat/openui_prompt.txt`。
4. 实现 `openui/ChatOpenUI.tsx`（错误边界、工具栏、界面/源码切换、复制）、接入 `ChatMarkdown.tsx` 围栏懒加载与 `stream-reveal.ts` 跳过逻辑。
5. 在 `ReplyProgress.tsx`、`ChatDialog.tsx`、`InlineChatPanel.tsx` 接通全部 8 种动作闭环（发回对话、打开文章/源/分类/文件/链接、复制）。
6. 验证：前端 `typecheck` / `lint` / `build` + Go `build`，本地提交 Git。

## 阶段 4：测试验证与文档收口
1. 补齐 Go 测试：偏好默认值/旧配置兼容、Prompt 按开关注入与定时任务只读提示。
2. 补齐前端测试：OpenUI 围栏渲染、图表/表单/折栈专属组件、`onAction` 表单提交与导航回调、错误降级与源码切换、关闭设置开关后历史块仍渲染。
3. 运行全量必要检查：`go vet ./...`、`go test ./internal/settings/... ./internal/chat/...`、`npm run typecheck`、`npm run lint`、`npm run test`、`npm run build`。
4. 更新 `docs/01-status/CURRENT.md`、`docs/08-handoffs/LATEST.md` 与任务状态，本地提交 Git。


## 审查回归

本轮沿用生成式 UI 交付记录。修复覆盖请求预算、生成式回发权限、草稿隔离、图表样式、嵌套 Markdown、站内跳转、必填校验、变量联动、重置、提交状态和键盘导航。实现接线分别位于聊天请求组装、OpenUI 动作分发和共享 UI 控件。回归覆盖 4K／8K 预算选择、已有工具重试和计划审批、定时会话 `Send`／`Steer`、三种回发路径、未缓存文章、图表与表单。验证结果见最近交接。
