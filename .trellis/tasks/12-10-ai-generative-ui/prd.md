# AI 生成式 UI（OpenUI Lang）需求与验收标准

## 背景与目标

在折栈的全局 AI 对话、文章/分类内嵌 AI 助手以及定时任务会话展示中接入离线生成式 UI（基于 `@openuidev/react-lang`、shadcn/ui 与 Recharts），让模型在普通 Markdown 回复中按需穿插富信息卡片、8 类专业图表、深度交互表单与折栈专属业务组件，全面提升信息分析、数据可视化与多步交互体验。

## 范围

### 包含
1. **设置开关（默认开启）**
   - `internal/settings/preferences.go` 新增 `chat_generative_ui_enabled`（默认 `true`）。
   - 在「设置 → 服务与模型 → 聊天显示」提供 `Switch` 开关。
   - 开启时后端 `internal/chat` 在系统提示词中注入 OpenUI Lang 语法与组件目录；关闭时不再注入提示词。
   - **关闭后历史兼容**：前端始终正常渲染历史消息中已生成的 ` ```openui ` 代码块，可正常预览与使用本地交互。
2. **完整组件库（5 大类）**
   - 布局与容器（8 个）：`Stack`、`Grid`、`Card`、`Tabs`/`TabItem`、`Accordion`/`AccordionItem`、`Collapsible`、`Separator`、`ScrollBox`。
   - 信息展示（12 个）：`Icon`、`MetricCard`、`Badge`、`Callout`、`DataTable`（内置搜索与排序）、`ComparisonMatrix`、`Timeline`、`Steps`、`ProgressBar`、`KeyValueList`、`CodeSnippet`、`MarkdownText`、`EmptyState`。
   - 专业图表（8 个，Recharts + shadcn/ui `ChartContainer`）：`BarChart`、`LineChart`、`AreaChart`、`PieChart`、`RadarChart`、`RadialBarChart`、`ScatterChart`、`ComposedChart`。
   - 深度交互与表单（11+ 个，全部使用 shadcn/ui 控件 + OpenUI `$var` 响应式联动）：`Form`、`FormField`、`TextInput`、`TextArea`、`SelectField`（基于 `SearchableSelect` 单/多选模糊搜索）、`SwitchField`、`CheckboxGroup`、`RadioGroup`、`SegmentedField`、`SliderField`、`RatingField`、`TagInput`、`Button`。
   - 折栈专属业务组件（8 个）：`ArticleCard`、`ArticleList`、`FeedCard`、`HighlightCard`、`ScoreBreakdown`、`BriefingCard`、`WorkspaceFileCard`、`StatsRow`。
3. **全量 Lucide 图标复用**
   - 复用 `useLucideRegistry()` 懒加载注册表，支持任意 `kebab-case` / `PascalCase` Lucide 图标名，无效名安全降级。
4. **安全动作闭环**
   - `@ToAssistant`（回发表单与交互意图到当前会话，复用排队/引导/只读规则与后端审批流）、`@OpenArticle`、`@OpenFeed`、`@OpenCategory`、`@OpenFile`、`@OpenUrl`、`@CopyText`、`@Set` / `@Reset`。
5. **流式渲染、懒加载与容错**
   - `ChatMarkdown` 拦截 ` ```openui ` 围栏并动态 `import()` 拆包。
   - `revealMarkdown` 跳过 `openui` 围栏内部，由 `<Renderer isStreaming>` 增量渲染。
   - 悬停工具栏支持「界面 / 源码切换」「复制源码」；解析出错时友好提示并可切回源码，绝不白屏。

### 不包含
- 文章自动摘要、文章翻译、文章自动评估/精选流水线（保留原有固定卡片与 JSON Schema）。
- OpenUI Gateway 服务端代理（保持 100% 本地离线解析与渲染）。

## 验收标准

1. 设置页可切换「生成式 UI」开关，默认开启且持久化；关闭后新对话不再注入 OpenUI 系统提示词，但历史 ` ```openui ` 块仍正常渲染为 UI。
2. ` ```openui ` 围栏在全局对话、内嵌 AI 助手（含 400px 窄容器）、定时任务会话与工作区 Markdown 预览中均可正常懒加载渲染，且支持界面/源码切换与复制。
3. 8 类 Recharts 图表基于 `components/ui/chart.tsx` 与 `--chart-1..5` 令牌渲染，自适应容器宽度与深浅色主题。
4. 表单交互可收集完整 `formState` 并通过 `@ToAssistant` 发回对话；只读/归档会话与定时任务中本地交互可用、回发动作友好拦截。
5. Go 单测、`go vet`、`go build`、前端 `typecheck` / `lint` / `test` / `build` 全部通过。
