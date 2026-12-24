# 命令面板与设置搜索设计规格

更新日期：2026-12-24。本文档定义折栈（Fealdhord）全能命令面板与设置页侧栏搜索的交互契约、数据边界、偏好持久化与验收要点，供实现对照与 Code Review 核查。

## 1. 目标与非目标

### 目标
1. **统一快速入口**：将命令执行（类似 VS Code `Ctrl+Shift+P`）与跨实体快速跳转（类似 VS Code `Ctrl+P` / IDEA Search Everywhere）融合到同一个 `Cmd/Ctrl+K` 面板中。
2. **降低记忆负担**：默认在面板顶部展示紧凑分类 Tab 栏（可在设置中隐藏），同时支持 VS Code 风格前缀自动跳转对应 Tab，既可零记忆点选/按 `Tab` 切换，也可纯键盘流操作。
3. **全库覆盖**：纳入命令、订阅源、分类、文章、AI 会话、定时任务、Skills、高亮笔记、设置项，以及二级快切（主题切换、Today 风格切换）与 URL 识别。
4. **设置页内搜索复用**：命令面板与设置页侧栏共享同一份设置项索引，支持在设置页返回按钮下方直接搜索并滚动高亮定位目标设置项。

### 非目标
- **不引入双击 `Shift` 唤起**：唤起快捷键保持现有的 `Cmd/Ctrl+K`，避免与中文输入法单击 `Shift` 切中英文冲突。
- **不新增外部拼音词库依赖**：使用轻量级零依赖方案实现中文拼音首字母与字符级模糊匹配。
- **不新增后端专用聚合搜索 RPC**：复用现有 `navigationAPI`、`libraryAPI`、`LibraryService.ListHighlights`、`ChatAPI`、`NotificationAPI`、`appagent.Skills`、`themesAPI` 接口。

---

## 2. 唤起、焦点与全局可用性

1. **全局快捷键**：
   - 保持 `Cmd/Ctrl + K`（`!altKey && !shiftKey`）开关命令面板，并在 `<Command>` 上显式设置 `vimBindings={false}`，避免 `cmdk` 默认 Vim 快捷键在 Windows/Linux 下消费 `Ctrl+K` 导致无法二次关闭。
   - 在 [Shell.tsx](../../frontend/src/app/Shell.tsx) 的全局键盘监听中，`Cmd/Ctrl + K` 必须在 `settingsOpen` 与 `globalChat` 的提前返回逻辑**之前**处理，确保在阅读器、Today、分类/订阅概览、全局 AI、全屏/弹窗设置页任意场景均可随时唤起与关闭。
   - 输入法组字状态（`event.isComposing`）或已被消费事件（`event.defaultPrevented`）不触发。
2. **焦点恢复**：
   - 关闭面板时阻止 Dialog 默认焦点回跳，按当前状态恢复焦点（非设置/非全局 AI 时回到 `#open-command` 或 `#sidebar-toggle`）。
3. **无障碍名称契约**：
   - `<Command>` 保持 `label="搜索命令"`，确保 `cmdk` 自动关联的 `aria-labelledby` 使搜索框 `combobox` 的可访问名称稳定为 `搜索命令`。
   - 快捷键 `<Kbd>` 渲染在 `[data-slot="command-shortcut"]` 内并设置 `aria-hidden="true"`（真实快捷键由 `CommandItem` 的 `aria-keyshortcuts` 提供），防止污染 `option` 的可访问名称。

---

## 3. 布局、视觉与动效

1. **固定顶部锚点（防跳动）**：
   - `.command-dialog` 固定位于视口顶部偏上 `top: 14vh`，水平居中（`transform: translate(-50%, 0)`），宽度 `min(640px, calc(100vw - 32px))`，列表区域 `max-h-[min(420px,54vh)]`。
   - 无论匹配结果为 0 条还是数十条，输入框与 Tab 栏位置保持静止。
2. **控件与主题一致**：
   - 复用 `frontend/src/components/ui/` 中的 `Dialog`、`Command`、`Tabs`、`Input`、`Switch`、`Kbd` 与语义令牌，自动适配全部内置与自定义主题，不出现原生系统表单控件。
3. **信息密度克制**：
   - 不堆砌引导标语或多余说明文字；行内仅呈现图标、标题（带命中高亮）与右侧轻量元信息（所属分类/订阅名、未读数、状态、快捷键）。
4. **动效降级**：
   - 命令面板保持快速进出时长（`--duration-fast` / `--duration-fast-exit`）；设置项滚动定位与高亮闪烁遵循 `full / subtle / off` 三档动效（`off` 模式下无平滑滚动动画、不触发闪烁动画）。

---

## 4. 范围切换（Tab 栏与前缀联动）

### 4.1 7 档紧凑分类 Tab

| Tab ID | 显示名称 | 自动跳转前缀 | 覆盖内容 |
| --- | --- | --- | --- |
| `all` | 全部 | 无 | 上下文动作 + 最近访问 + 常用命令（空态）；跨类聚合 Top N（有输入） |
| `commands` | 命令 | `>` | 全部声明式静态命令、上下文命令、二级快切入口 |
| `articles` | 文章 | 无 | 全库文章标题与正文（后端 FTS5 防抖检索） |
| `subscriptions` | 订阅 | `#` | 分类 + 订阅源（展示未读数） |
| `ai` | AI | `@` | AI 会话 + 定时任务 + Skills（按分组展示） |
| `notes` | 笔记 | 无 | 高亮与批注（后端 `ListHighlights` 防抖检索） |
| `settings` | 设置 | `,` / `，` | 4 大分组 19 个设置分区与具体设置项 |

### 4.2 交互规则
- **点击与键盘切 Tab**：点击顶部 Tab 触发器（`onMouseDown` 阻止抢夺输入框焦点），或在非二级子菜单时按 `Tab` / `Shift+Tab` 循环切换。
- **前缀自动跳转**：在 `all` Tab 且非二级子菜单时，输入单字符 `>`、`#`、`@`、`,`、`，` 立即切换到对应 Tab 并清空该前缀字符。
- **逐级退回**：
  - 输入为空时按 `Backspace`：若在二级子菜单则退出子菜单；否则若不在 `all` Tab 则退回 `all`。
  - 按 `Escape`：在 `DialogContent` 的 `onEscapeKeyDown` 中拦截——若在二级子菜单则阻止 Dialog 关闭、还原未保存的主题预览并退回上一级；顶层再按 `Escape` 关闭面板。
- **Tab 栏显隐偏好**：
  - 后端 [preferences.go](../../internal/settings/preferences.go) 新增 `CommandPaletteShowTabs bool`（JSON 字段 `command_palette_show_tabs`，`Defaults()` 为 `true`）。
  - 前端 [preferences.ts](../../frontend/src/lib/preferences.ts) 归一化缺省值为 `true`，在「设置 → 通用 → 窗口与交互」提供 `Switch` 开关。
  - 关闭 Tab 栏时，顶部隐藏 `Tabs`，前缀语法与 `Tab` 键切范围依然有效；当激活非 `all` 范围时，输入框左侧显示可点击关闭的范围胶囊。

---

## 5. 检索、排序与高亮引擎

### 5.1 模糊与拼音首字母匹配（[fuzzy-search.ts](../../frontend/src/lib/fuzzy-search.ts)）
- 禁用 `cmdk` 内置过滤（`shouldFilter={false}`），统一由前端评分器执行匹配与排序。
- 匹配策略按优先级：
  1. 连续子串匹配（前缀、词边界、完全匹配依次加权）；
  2. 纯 ASCII 查询匹配汉字拼音首字母（基于 `Intl.Collator('zh-Hans-CN')` 声母分界字二分查找 + 字符缓存，返回对应汉字的原始高亮区间）；
  3. 字符级模糊子序列匹配（首字、词边界、连续命中与紧凑度加权）；
  4. 空格分词多词组合匹配（所有词均需命中，可跨主标题 / 副标题 / 关键词）。
- 多字段权重：主标题加权 `+100`，副标题原分，关键词别名 `-25`，保证主标题命中始终优先于别名。
- 命中区间经 `splitHighlightSegments` 拆分后由 [HighlightText.tsx](../../frontend/src/components/HighlightText.tsx) 渲染 `<mark>` 高亮。

### 5.2 数据源与异步边界
- **本地 0ms 检索**：命令、分类、订阅源（`navigationAPI.list`）、AI 会话（`ChatAPI.List`）、定时任务（`NotificationAPI.ListTasks`）、Skills（`appagent.Skills`）、设置项（`SETTINGS_REGISTRY`）、主题与 Today 风格。
  - 所有 React Query `queryFn` 对空返回执行 `?? []` 兜底，避免 mock 或空响应触发 `undefined` 异常。
- **后端防抖检索（150ms）**：
  - 文章：`libraryAPI.list({ scope: { kind: 'all' }, search, sort: 'relevance', limit })`（`all` 限 5 条，`articles` 限 20 条），透传 `AbortSignal` 取消过期请求，标题命中复用 `HighlightText` 高亮。
  - 笔记：`LibraryService.ListHighlights({ search, limit, offset: 0 })`（`all` 限 5 条，`notes` 限 20 条）。
  - 使用 `placeholderData: prev => prev` 避免输入期间列表闪烁，输入区右侧显示轻量 `Loader2` 加载指示；当防抖未触发、请求在途或仍在展示占位数据时（`isAsyncPending`），拦截回车避免误打开旧结果或误发给 AI。

### 5.3 最近访问与 Frecency（[command-history.ts](../../frontend/src/lib/command-history.ts)）
- 持久化至 `localStorage`（键 `fealdhord.command-palette.recent.v1`，上限 30 条），读写异常静默降级。
- 根据最近使用时间与次数计算 `0 ~ 35` 的 Frecency 加分叠加至本地检索得分。
- 空态（`all` Tab）下展示最近访问 Top 6，自动过滤已失效的上下文命令，并从下方的「常用入口 / 应用与操作」中去重已出现在最近访问中的同一命令；点击最近访问中的具体设置项直接检索完整 `SETTINGS_REGISTRY`，历史文章/任务失效时清理记录并轻提示。

---

## 6. 上下文动作、二级快切与扩展修饰键

1. **上下文感知命令（[command-registry.ts](../../frontend/src/lib/command-registry.ts)）**：
   - 阅读器打开且存在当前文章：提供「在浏览器打开原文」「收藏 / 取消收藏当前文章」「切换当前文章已读状态」「切换阅读模式」「向 AI 询问当前文章」。
   - 当前位于分类或单订阅作用域：提供「切换到概览视图 / 切换到文章列表」。
   - 当前位于全局 AI 助手：提供「新建 AI 对话」。
2. **二级子菜单（Drill-down）**：
   - `themes`（切换主题…）：按当前有效明暗模式列出全部内置与自定义主题，当前激活项带勾选。方向键移动选中项时异步拉取对应 CSS 并调用 `applyActiveThemeCSS` **实时预览**（使用自增请求序号防止慢请求乱序覆盖）；按 `Enter` 写入偏好并标记已提交；按 `Backspace`、`Escape` 或关闭/卸载面板时，若未提交则自动调用 `themesAPI.activeCSS()` 还原原主题。
   - `today-style`（切换 Today 风格…）：列出 4 套风格（`bento` / `editorial` / `digest` / `focus`），回车即保存 `today_style`。
3. **粘贴 URL 智能识别**：
   - 匹配 `/^https?:\/\/\S+$/i` 时，在 `all` / `commands` 顶部置顶「保存网页到稍后读」与「前往添加为 RSS 订阅」。
4. **`Cmd/Ctrl + Enter` 扩展动作与文章/对话衔接**：
   - 选中文章：`Enter` 经 `requestOpenArticle` 由 `Shell` 统一消费（Today / 概览下复用 `openFromToday` / `openFromOverview` 原地打开阅读器）；`Cmd/Ctrl + Enter` 在系统浏览器打开原文；
   - 选中订阅/分类：打开另一视图（分类默认概览 → 文章，订阅默认文章 → 概览）；
   - 选中 Skill：调用 `openGlobalChatWithSkill` 打开全局 AI、选中该 Skill 胶囊并聚焦输入框（不自动发送）；
   - 「新建 AI 对话」：调用 `startNewGlobalConversation` 触发 `ChatDialog` 内部 `newConversation()` 真正清空当前会话；阅读导航类静态命令执行前自动退出设置与全局 AI；
   - 其他有输入场景按 `Cmd/Ctrl + Enter`（或全部检索完成且无匹配时按 `Enter`）：将当前输入发给全局 AI 提问。

---

## 7. 设置页侧栏搜索与精准定位

1. **单一设置项索引（[settings-registry.ts](../../frontend/src/features/settings/settings-registry.ts)）**：
   - 覆盖 4 大分组 19 个分区（`general`、`appearance`、`notifications`、`reader`、`feeds`、`categories`、`ai`、`chat`、`article-ai`、`translation`、`tool-permissions`、`mcp`、`skills`、`data`、`backup`、`archives`、`stats`、`logs`、`about`）及各分区高频具体设置项，包含 `id`、`tab`、`tabTitle`、`groupLabel`、`label`、`matchText`、`keywords`、`isSection`。
2. **侧栏搜索框（[SettingsDialog.tsx](../../frontend/src/features/settings/SettingsDialog.tsx)）**：
   - 全屏模式位于 `#settings-back` 返回按钮正下方；弹窗模式位于侧栏顶部。
   - 设置页内按 `Cmd/Ctrl + F` 或非输入焦点按 `/` 自动聚焦搜索框。
   - 空输入时展示原 4 大分组 19 个分区导航；有输入时切换为匹配的设置项列表（带 `HighlightText` 与 `分组 · 分区` 次级标签），支持 `↑↓` 选择、`Enter` 跳转、`Esc` 先清空搜索词再关闭设置页。
3. **精准滚动与闪烁高亮**：
   - [workspace.ts](../../frontend/src/stores/workspace.ts) 扩展 `showSettings(tab?, highlight?)` 与 `settingsHighlight` 状态。
   - 切换分区后在下一帧于设置内容区优先查找 `[data-setting-id="..."]`，未命中则按 `matchText` 查找匹配元素并向上取最近的 `[data-setting-row]`（由 [settings-primitives.tsx](../../frontend/src/features/settings/settings-primitives.tsx) 标记）或 `section`。
   - 调用 `scrollIntoView({ block: 'center' })` 并在非 `off` 动效模式下添加 `.setting-search-flash` 轮廓淡出动画（由独立 `ref` 管理 1.35s 清理，避免 `clearSettingsHighlight` 触发 cleanup 提前清除；异步子页最多重试 6 帧，设置页快捷键在 `paletteOpen` 时不穿透）。

---

## 8. 涉及文件清单

- 后端与绑定：
  - `internal/settings/preferences.go`
  - `frontend/bindings/github.com/coolerks/Fealdhord/internal/settings/models.ts`
- 前端核心与组件：
  - `frontend/src/lib/preferences.ts`
  - `frontend/src/lib/fuzzy-search.ts` / `frontend/src/lib/fuzzy-search.test.ts`
  - `frontend/src/lib/command-history.ts`
  - `frontend/src/lib/command-registry.ts`
  - `frontend/src/components/HighlightText.tsx`
  - `frontend/src/stores/workspace.ts`
  - `frontend/src/app/CommandPalette.tsx`
  - `frontend/src/app/Shell.tsx`
  - `frontend/src/features/settings/settings-registry.ts`
  - `frontend/src/features/settings/SettingsDialog.tsx`
  - `frontend/src/features/settings/settings-primitives.tsx`
  - `frontend/src/style.css`
- 测试夹具与沙箱数据：
  - `frontend/src/test/fixtures.ts`
  - `frontend/src/demo/demo-data.ts`

---

## 9. Code Review 重点核查清单

建议评审时重点检查以下风险点：

1. **主题实时预览的竞态与还原**：快速上下切换主题后立即按 `Esc`、点击遮罩关闭或直接按 `Cmd/Ctrl+K` 关闭，是否存在慢请求晚于还原回调到达导致样式残留？
2. **快捷键与焦点冲突**：
   - 在全屏设置、弹窗设置、全局 AI 输入框、阅读器、普通弹窗打开时按 `Cmd/Ctrl+K`、`Cmd/Ctrl+F`、`/`、`Esc` 的事件传播与焦点恢复是否符合预期？
   - 在设置页内同时打开命令面板时，按 `Cmd/Ctrl+F` 或 `Esc` 是否会穿透到下层设置页？
3. **最近访问与历史数据一致性**：
   - `executeRecent` 中对 `setting` 类型的查找目前调用 `searchSettingsRegistry('')`（仅返回 `isSection: true` 的分区项），若最近访问记录的是**具体子设置项**（`isSection` 为 falsy），点击最近访问是否会找不到目标？
   - 已删除的文章、订阅、分类、会话、定时任务或 Skill 仍留在 `localStorage` 最近访问中时，点击后的失败降级是否友好？
4. **`Cmd/Ctrl+Enter` 扩展动作的值解析**：
   - `selectedValue` 以 `:` 拼接（如 `feed:${id}`），若实体 ID 中包含冒号，简单 `split(':')` 是否会截断 ID？
5. **设置页高亮定位与懒加载/异步内容**：
   - 对于异步加载或带子 Tab 的设置页（如「备份与恢复」「Skills」「MCP」），单次 `requestAnimationFrame` 是否足以等到目标节点挂载，还是需要在节点未出现时做温和降级？
6. **测试覆盖缺口**：
   - 除 `fuzzy-search.test.ts` 与现有 `App.test.tsx` 回归外，是否需要补充针对「前缀自动切 Tab」「Tab 栏显隐偏好」「主题预览与取消还原」「设置页侧栏搜索与高亮定位」的专项组件测试？
