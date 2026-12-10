# AI 生成式 UI 技术设计

## 1. 架构概览

- **前端渲染链路**：`ReplyProgress` → `ChatMarkdown`（拦截 ` ```openui ` 围栏）→ 懒加载 `ChatOpenUI` → `@openuidev/react-lang` `<Renderer library={openuiLibrary} isStreaming={streaming} onAction={...} />`。
- **Prompt 单一来源**：前端 `frontend/src/features/chat/openui/library.ts` 定义全部组件与自定义动作，脚本 `frontend/scripts/generate-openui-prompt.ts` 调用 `openuiLibrary.prompt(...)` 导出 `internal/chat/openui_prompt.txt`，由 Go 后端 `//go:embed openui_prompt.txt` 嵌入。
- **数据持久化**：消息正文仍以纯 Markdown（含 ` ```openui ` 围栏）保存，零数据库迁移风险，复制/导出/搜索兼容无损。

## 2. 后端变更

1. `internal/settings/preferences.go`：
   - 新增 `ChatGenerativeUIEnabled bool`（json: `chat_generative_ui_enabled`），默认值 `true`。
   - 合并更新与旧配置补全逻辑确保老用户升级后默认开启（`chat_generative_ui_enabled` 缺省时为 `true`）。
2. `internal/chat/openui_prompt.go` + `internal/chat/openui_prompt.txt`：
   - `//go:embed openui_prompt.txt` 嵌入组件与语法说明。
   - 在 `Service.send` 组装 `request.System` 时读取 `preferences.ChatGenerativeUIEnabled`：仅当开启且非纯工具禁用特殊模式时追加 OpenUI 提示词；定时任务（`DisableInteractiveTools`）追加只读说明（禁止要求用户填写表单提交）。
   - 使用 `slog.DebugContext` 记录是否启用生成式 UI 提示词及字节长度。

## 3. 前端设计

### 3.1 shadcn/ui Chart 与主题色板
- 新增 `frontend/src/components/ui/chart.tsx`（shadcn/ui 官方 Recharts 封装，适配 React 19 与 Tailwind v4）。
- 在 `frontend/src/style.css` 的 `:root`、`.dark` 与 `@theme inline` 中定义 `--chart-1` ～ `--chart-5` 与 `--color-chart-1` ～ `--color-chart-5`。

### 3.2 模块目录结构
```
frontend/src/features/chat/openui/
  icon.tsx                 # OpenUIIcon：复用 useLucideRegistry 支持全量 Lucide 图标
  actions.ts               # defineAction（OpenArticle/OpenFeed/OpenCategory/OpenFile/CopyText）与动作执行桥接
  components-layout.tsx    # Stack/Grid/Card/Tabs/Accordion/Collapsible/Separator/ScrollBox
  components-display.tsx   # Icon/MetricCard/Badge/Callout/DataTable/ComparisonMatrix/Timeline/Steps/ProgressBar/KeyValueList/CodeSnippet/MarkdownText/EmptyState
  components-charts.tsx    # Bar/Line/Area/Pie/Radar/RadialBar/Scatter/Composed 8 类 Recharts 图表
  components-forms.tsx     # Form/FormField/TextInput/TextArea/SelectField/SwitchField/CheckboxGroup/RadioGroup/SegmentedField/SliderField/RatingField/TagInput/Button
  components-domain.tsx    # ArticleCard/ArticleList/FeedCard/HighlightCard/ScoreBreakdown/BriefingCard/WorkspaceFileCard/StatsRow
  library.ts               # createLibrary 聚合导出 + promptOptions
  ChatOpenUI.tsx           # 围栏壳子：悬停工具栏（视图/源码/复制）、错误边界、降级展示
```

### 3.3 动作回调透传
- `ChatMarkdown` 新增可选 `onOpenUIAction?: (action: OpenUIActionPayload) => void`（通过 React Context 透传到 `OpenUIFence`，不破坏现有调用方）。
- `ReplyProgress`、`ChatDialog`、`InlineChatPanel` 接入统一动作处理：
  - `continue_conversation`（`@ToAssistant`）：格式化 `humanFriendlyMessage` 与 `formState` 为清晰用户消息并调用当前会话的发送函数（只读态给出 Toast 提示）。
  - `open_article` / `open_feed` / `open_category`：调用 `useWorkspace` 导航并按需关闭/收起全局聊天抽屉或切换文章。
  - `open_file`：调用现有 `onOpenFileLink`。
  - `open_url`：校验 `http/https` 后 `native.openURL`。
  - `copy_text`：调用 `native.copy` 并 Toast。

### 3.4 流式与容错
- `stream-reveal.ts` 在扫描代码块时跳过 `openui` 围栏，避免逐字动画干扰 `<Renderer />`。
- `ChatOpenUI` 内部包裹 React `ErrorBoundary`，结合 `<Renderer onError>` 在流式结束后若无有效根元素或存在语法错误时自动显示错误提示并允许切换源码。
