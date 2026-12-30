# 折栈全应用 UI / UX 审查与三批精修记录

- **审查日期**：2026-12-30
- **起始基线**：`af6f735b`（在 Codex 审查基线 `caa12c4d` 之上含 1 笔命令面板 Windows 毛玻璃修复）
- **审查依据**：Codex 首轮审查报告与 70 张全量截图证据、当前前端源码、`AGENTS.md`（界面与三方体验 / shadcn/ui / i18n 约束）及 `docs/02-design/*`
- **执行方式**：分 3 批实施（Batch 1 → Batch 2 → Batch 3），每批完成后运行类型检查、十语校验、ESLint、定向测试与生产构建，并同步本文档“修改前后对比”与本地提交，供后续 Codex 复核。

---

## 一、对 Codex 首轮审查的复核结论

Codex 首轮共报告 6 项 P1/P2 问题与 2 项 Demo 数据阻碍，经逐一核对源码与 70 张截图：

1. **工程交互与可访问性判断准确**：6 项问题（详情 Tab 穿透背景列表及返回层级冲突、Skill 编辑误点遮罩丢稿、MCP 窄窗搜索框被遮、多弹窗关闭焦点丢失、MCP 详情未加载完误报模板无效、阅读器查找忽略关闭动画）全部成立，纳入本轮全数修复。
2. **视觉与信息架构盲区明显**：Codex 未做系统的视觉排版与信息密度审查，放行了多处明显破版与认知过载问题（包括 `15.png` 概览插画压字、`s10.png` 五组控件与三套分段条混排、`01.png` Today 首页仪表盘信息双重重复、设置区普遍误用全局 `sm:` 断点、`17.png` 搜索高亮泄露原生荧光黄、`19.png` 查找栏原生蓝色 `×` 形成双叉、`32.png` Skill 编辑框缩成 3.5 行等）。
3. **底层工程纪律良好**：扫描确认全前端原生 `<select>` / `<input type="checkbox">` / `<input type="radio">` 违规 **0 处**，绕过 `SearchableSelect` 使用旧 `Select` **0 处**；阅读器排版、命令面板、深色模式代码块均具备高质量基础，本轮采用**增量精修**而非推倒重做。

---

## 二、用户确认的核心产品决策

1. **Today 工作台定位**：顶部 6 张 KPI 卡片精简为轻摘要条；「快捷控制」和与顶部重复的「自动化与扩展」改为默认折叠或降级至右侧次级位置，把首屏视觉重心还给「今日简报 + 今日必读」。
2. **侧栏「全部」计数规则**：隐藏侧栏「全部」项的未读角标，避免与「未读」角标重复以及与主栏总篇数（「全部文章 N 篇」）产生数字冲突。
3. **分批推进与文档可复核**：按 Batch 1 → Batch 2 → Batch 3 逐批修复、测试、更新修改前后说明并提交。

---

## 三、三批改造总表与进度追踪

### Batch 1：止损与破版修复

| 编号 | 来源 | 修改前的样子 | 修改思路与目标样子 | 状态 |
| --- | --- | --- | --- | --- |
| **B1-1** | Codex #1 | MCP / Skills 详情覆盖层打开时，底层设置列表仍可被 Tab 聚焦并触发 Enter 操作；且详情页左上孤立 `<` 仅退详情，按 `Esc` 却从设置直接退回阅读工作区。 | 在 `SettingsOverlayContext` 维护活跃覆盖层计数与关闭回调栈：覆盖层打开时仅对被遮挡的设置主体（`body`）设置 `inert` 与 `aria-hidden`，保留左侧导航可见；进入详情将焦点移入覆盖层，返回时恢复触发卡片焦点；`Esc` 优先退出最上层详情，再退出设置。 | 已完成 |
| **B1-2** | Codex #2 | Skill 编辑器（`AIPlatformSettings.tsx`）修改 `SKILL.md` 后误点遮罩或按 `Esc` 立即关闭并丢失未保存草稿。 | 记录编辑会话初始快照计算 `isDirty`；内容未变更保持轻量关闭；有未保存修改时拦截隐式关闭（遮罩/Esc/右上关闭/取消），弹出确认放弃弹窗或继续编辑。 | 已完成 |
| **B1-3** | 本轮 P1-1 | 分类/订阅概览卡片在窄容器（`≤ 660px`）下，右下角 `114px` 高插画与 `.edition-content` 仅 `56px` 的底部留白形成 `58px` 重叠，导致元信息文字直接压在狐狸头顶。 | 调整 `category-overview.css` 的 `@container (max-width: 660px)` 规则：加大文字与插画分离安全距并强化顶部渐隐遮罩（或将插画下沉至独立底部视觉带），确保文字与插画零重叠。 | 已完成 |
| **B1-4** | 本轮 P1-2 / Codex #3 | MCP 市场顶栏第一行塞入 3 套并排分段条（`MCP 市场/外部连接/MCP 服务端` + `精选/全部` + `原文/双语/译文`）及 `?`、`↻`；第二行搜索框与 3 个下拉框挤在单行，宽屏 placeholder 截断，680/720 窄窗搜索框塌缩被分类框覆盖、`×` 飘出左边界、刷新按钮掉第 3 行。 | 一级导航（`MCP 市场 | 外部连接 | MCP 服务端` + `?`）独占顶层与市场内工具栏明确分层；市场内筛选区改用容器查询（`@container`），宽容器下搜索框保底最小可读宽度，中等/窄容器下搜索框自动独占整行、筛选下拉组整齐落到下一行；翻译模式开关与来源切换视觉层级区分，不再出现三套同权重胶囊挤成一行。 | 已完成 |
| **B1-5** | 本轮 P1-3 | 全设置区与引导弹窗多处用视口断点 `sm:`（640px）控制多列，但桌面最小宽即 640px 且有 220px 侧栏，导致内容净宽仅 420–720px 时仍强行多列挤压（MCP 搜索栏、统计 4 列 KPI、新手引导双栏）。 | 给设置主滚动容器声明 `@container`，将统计页 KPI 网格、MCP/Skills 工具栏与卡片网格改为容器查询断点（`@md:`/`@lg:`/`@2xl:`）；将 `OnboardingDialog` 侧栏显隐从 `sm:flex` 调整为 `md:flex`，避免 640px 最小窗时右侧画布过窄。 | 已完成 |
| **B1-6** | 本轮 P1-4 | 聊天主视图底部悬浮输入框直接压在下方 OpenUI 组件与消息上方，生硬截断下方标签页，缺乏过渡缓冲。 | 为聊天悬浮输入区增加柔和的底部背景渐隐过渡层，并增大消息滚动区底部安全留白，保证末条 OpenUI 卡片可完整滚出输入框上方。 | 已完成 |

### Batch 2：信息架构与核心心流精修

| 编号 | 来源 | 修改前的样子 | 修改思路与目标样子 | 状态 |
| --- | --- | --- | --- | --- |
| **B2-1** | 本轮 P2-5 | Today 工作台首屏被 6 张独立 KPI 大卡 + 右侧「快捷控制」（设置开关）+ 重复的「自动化与扩展」卡片占满，核心「今日必读」跌至首屏最底端；窄窗顶栏折 3 行。 | 顶部 6 卡收拢为紧凑单行状态摘要条；「自动化与扩展」与顶部零重复且在无启用项时默认折叠；「快捷控制」改为默认折叠的次级抽屉/折叠卡；精简窄窗顶栏至最多 2 行；把首屏视觉重心还给「今日简报 + 今日必读」。 | 已完成 |
| **B2-2** | 本轮 P2-6 | 侧栏「全部」显示未读数（如 `5`），既与「未读 5」重复，又与右侧主栏「全部文章 6 篇」冲突；瀑布流卡片左下角孤立空心书签易被误判为未收藏操作按钮。 | 隐藏侧栏「全部」角标；卡片已收藏指示改为实心强调星标并移入头部元信息栏与日期并排，消除底部参差空行与视觉歧义。 | 已完成 |
| **B2-3** | 本轮 P2-8 / Codex #5 | MCP 详情在 `installations` 未加载完或失败时直接误报“配置模板无效”；Skills 详情失败红框缺「重试」；详情页左上孤立 `<` 无文字；侧栏收起后详情靠左偏置；单接入方式出现双安装按钮；两处翻译入口职责重叠；空端点仍画空框。 | 明确区分加载中（骨架/加载态）、加载失败（含原地「重试」按钮）与真正无模板；左上返回按钮补清目标文案；全屏侧栏收起后内容水平居中；仅单一接入方式时不重复渲染卡片内安装按钮；无远程端点时不渲染空白端点框；整理右侧栏布局减少悬空感。 | 已完成 |
| **B2-4** | 本轮 P2-7 | 主题预览弹窗头部双栏共 14 个交互触点（`浅色/深色`、`同时应用`、`设为浅色`、`设为深色`、`×` 及两套视图 Tab），窄窗折成 3 层挤压预览视口。 | 合并应用按钮为「应用主题」主按钮 + 附属菜单（设为浅色 / 设为深色），减少头部高度与按钮堆积，长简介归入「主题介绍」Tab，显著扩大预览画布。 | 已完成 |
| **B2-5** | Codex #4 | 关闭素笺主题预览、新增 MCP 连接、Skill 编辑、MCP 安装确认后，焦点落回 `BODY`，键盘用户丢失位置。 | 复用 `AISettings.tsx` 触发点恢复模式：记录触发元素引用，弹窗关闭后稳定恢复焦点至原触发按钮（若元素已卸载则回退至邻近稳定控件）。 | 已完成 |

### Batch 3：视觉一致性与精致度收口

| 编号 | 来源 | 修改前的样子 | 修改思路与目标样子 | 状态 |
| --- | --- | --- | --- | --- |
| **B3-1** | 本轮 P2-11 | `HighlightText` 渲染裸 `<mark>`，直接回落到浏览器默认刺眼荧光黄 `#FFFF00`。 | 统一定义主题语义高亮样式（柔和主色/暖琥珀半透明底 + 前景色 + 圆角），兼容浅色、深色与 18 套主题。 | 已完成 |
| **B3-2** | 本轮 P2-12 | `ReaderFindBar` 使用 `type="search"` 触发浏览器原生蓝色 `×`，与关闭 `×` 并列形成双叉。 | 保留 `type="search"` 无障碍 `searchbox` 角色的同时隐藏 `-webkit-search-cancel-button`，并加细分隔线隔开计数与导航/关闭按钮。 | 已完成 |
| **B3-3** | 本轮 P2-13 | `Textarea` 默认 `field-sizing-content` 导致 `SKILL.md` 编辑器的 `rows={12}` 失效，缩成 3.5 行扁条。 | 为 Skill Markdown 编辑器显式设置舒适最小高度（`min-h-[260px]`）与最大高度滚动（`max-h-[55vh] field-sizing-fixed`），支持流畅编辑长文。 | 已完成 |
| **B3-4** | 本轮 P2-9 | 统计页「近 52 周」热力图仅渲染数据覆盖的 8 列挂在左上角留白 65%；Today「近 7 天阅读」柱状图无数值标注。 | 热力图在 `recent` 模式下补齐完整 52 周空底格（最新一周自然靠右）；Today 近 7 天柱图增加柱顶短时长标注与本周总时长（已在 Batch 2 同步落地）。 | 已完成 |
| **B3-5** | 本轮 P2-10 | 设置表单右侧 `SearchableSelect` 宽度随内容伸缩呈锯齿状；「服务与模型」重复出现两处「添加模型」；「文章 AI」底部三按钮三分漂浮；「审批提示方式」缺默认值回退。 | 统一设置行右侧选择控件固定宽度档位（`w-48`/`w-52`/`w-56`）；去除已有模型服务的重复「添加模型」入口并给删除按钮补破坏性悬停语义；「文章 AI」主次操作右聚拢；补齐审批设置默认值回退。 | 已完成 |
| **B3-6** | Codex #6 | 阅读器查找（`ReaderFindBar.tsx`）、聊天定位（`ChatWorkspacePanel.tsx`）和 MCP 安装滚动（`MCPInstallDialog.tsx`）写死 `behavior: 'smooth'`，忽略关闭动画设置。 | 抽离共享 `getScrollBehavior()` 读取 `document.documentElement.dataset.motion`，`off` 时统一返回 `'instant'`，覆盖全部滚动定位点。 | 已完成 |
| **B3-7** | 本轮 P3-14/15 | 单轮对话左侧悬空短横线 `-`；空态风格分裂；市场加载为单行纯文字；设置侧栏底边硬截断。 | 单轮对话隐藏时间轴（`turns.length < 2`）；定时任务与归档管理接入统一 `Empty`/`SettingEmpty`；市场加载升级为卡片骨架屏；设置侧栏增加底部渐隐遮罩。 | 已完成 |

---

## 四、分批实施详情与验证记录

### Batch 1：止损与破版修复

- **修改前后对比与实现思路**：
  1. **详情覆盖层焦点隔离与逐层返回（B1-1）**：
     - **改前**：详情覆盖层通过 Portal 覆盖在设置右侧，但底层 `.settings-body` 仍在 Tab 序列和可访问树中；按 `Esc` 直接由 `Shell.tsx` 退出整个设置。
     - **改后**：`settings-header-context.tsx` 引入覆盖层回调栈与全局 `closeActiveSettingsOverlay()`；`SettingsDialog.tsx` 在 `hasOverlay` 为真时仅对 `.settings-body` 施加 `inert` + `aria-hidden`（左侧导航保持可用）；覆盖层挂载自动聚焦内部首个可聚焦元素、退出时自动恢复原触发元素焦点；全屏（`Shell.tsx`）与弹窗（`SettingsDialog.tsx`）按下 `Esc` 优先退出最上层详情。
  2. **Skill 编辑器未保存草稿保护（B1-2）**：
     - **改前**：编辑 `SKILL.md` 后点击外部遮罩或按 `Esc` 立即关闭并丢失修改。
     - **改后**：`AIPlatformSettings.tsx` 记录编辑初始快照并计算 `isSkillDirty`；未改动时轻量关闭，有未保存修改或待确认导入包时拦截外部点击、`Esc`、右上关闭与取消，弹出 `ConfirmDialog`（新增十语键 `skillUI_discardDesc`）。
  3. **概览窄窗插画防压字（B1-3）**：
     - **改前**：`category-overview.css` 在 `@container (max-width: 660px)` 下插画高 `114px`、内容底距仅 `56px`，形成 `58px` 图文重叠。
     - **改后**：内容底距提高至 `108px`、插画高度收至 `96px` 并加柔化遮罩与 `opacity: 0.9`，确保元信息与插画分离。
  4. **MCP 顶栏层级分离与设置区 `@container` 容器查询化（B1-4 / B1-5）**：
     - **改前**：MCP 页顶栏单行并排三套灰底分段条及刷新；设置区多处使用全局 `sm:` 视口断点，忽略 220px 侧栏，导致 680/720 窄窗下搜索框被遮盖、统计 4 列 KPI 截断、640px 引导弹窗画布过窄。
     - **改后**：设置主体内层声明 `@container`；MCP 一级页签独立顶行，市场次级工具栏改为轻量左切换 + 右翻译/刷新；MCP 搜索筛选改用 `@3xl:grid-cols-[minmax(220px,1fr)_auto]` 保证中等/窄容器下搜索框独占一行；MCP/Skills 卡片网格改用 `@xl:grid-cols-2`；统计 KPI 改用 `@2xl:grid-cols-4`；`OnboardingDialog` 侧栏改用 `md:flex`。
  5. **聊天悬浮输入框底部渐隐与安全区（B1-6）**：
     - **改前**：`chat-workspace.css` 设 `--chat-composer-overlap: 18px` 且无过渡遮罩，输入框直接硬切下方 OpenUI 标签。
     - **改后**：收敛 overlap 至 `4px`、加大 `--chat-timeline-inset` 至 `32px`，并在 `.chat-timeline-viewport::after` 添加 `28px` 背景渐变过渡层。
- **变更文件**：`settings-header-context.tsx`、`SettingsDialog.tsx`、`Shell.tsx`、`AIPlatformSettings.tsx`、`MCPMarketPanel.tsx`、`SkillMarketPanel.tsx`、`StatsPanel.tsx`、`OnboardingDialog.tsx`、`category-overview.css`、`chat-workspace.css`、`marketplace.test.tsx` 及 10 份 locale JSON。
- **验证结果**：`tsc --noEmit` 通过；`i18n:check` / `i18n:lint`（10 语各 3510 键、直接中文 JSX 0 行）通过；改动文件 ESLint 0 错；`marketplace.test.tsx`（7/7，含新增 2 项回归）、`StatsPanel.test.tsx`（2/2）、`OnboardingDialog.test.tsx`（8/8）、`App.test.tsx`（104/104）合计 121/121 全部通过；`npm run build` 通过。
- **Commit**：`69e2185a`

### Batch 2：信息架构与核心心流精修

- **修改前后对比与实现思路**：
  1. **Today 工作台瘦身与顶栏防折行（B2-1）**：
     - **改前**：`BentoView.tsx` 顶部渲染 6 张大 KPI 卡（其中「自动化与扩展」与右侧大卡完全重复），右侧栏首屏常驻「快捷控制」设置开关与满屏 0 数据的扩展卡片，把「今日必读」挤到首屏底端；窄窗下 `TodayView.tsx` 顶栏折成 3 行；「近 7 天阅读」柱图无数值读数。
     - **改后**：顶部收拢为 1 条紧凑 4 格状态摘要条（今日消化 / 今日阅读 / 全库未读 / 订阅状态，窄容器 2×2）；右侧栏优先呈现「近 7 天阅读趋势（补柱顶短时长标签 + 本周总时长）与订阅雷达」「个人沉淀」；「快捷控制」与「自动化与扩展」均改为默认折叠卡片（标题栏保留高频快捷图标与紧凑状态摘要，按需一键展开）；`TodayView` 声明 `@container`，窄容器下「自定义模块」按钮收缩为图标+Tooltip，控制顶栏不超过 2 行。
  2. **侧栏隐藏「全部」角标与卡片收藏指示语义优化（B2-2）**：
     - **改前**：`Sidebar.tsx` 给「全部」和「未读」绑定同一 `totals.unread`，导致「全部 5」与顶部「全部文章 6 篇」数字冲突；`ArticleItem.tsx` 将收藏图标放在卡片左下角且因 CSS `fill` 写在 `span` 上未能作用于 Lucide `svg` 而渲染为空心书签，造成高度不齐与语义混淆。
     - **改后**：隐藏侧栏「全部」角标（仅「未读」「收藏」显示角标），同步更新 `Sidebar.test.tsx`；卡片收藏指示改为实心主色 `Star` 并移入头部元信息栏与日期并排。
  3. **市场详情状态区分、返回文案、居中对齐与去重（B2-3）**：
     - **改前**：`MCPInstallDialog.tsx` 在 `installations` 尚在拉取或网络失败时直接提示“配置模板无效”；`SkillInstallDialog.tsx` 失败红框无重试按钮；两页左上均仅有一枚无文字 `<` 箭头；侧栏收起后详情靠左偏置；单接入方式重复渲染两处安装按钮；右栏无实质内容时仍开双栏孤悬两行提示；安装弹窗空端点仍画空白框。
     - **改后**：严格区分 `isPending`（加载中）、`isError`（失败+原地重试）与空模板；Skills 失败框补原地重试；两页顶栏 `<` 按钮补充清晰的返回文案；滚动内容包裹 `mx-auto w-full max-w-[52rem]` 实现全场景水平居中；仅多接入方式时渲染卡片内独立安装按钮；右栏无实质内容自动收敛为单栏；空预览端点不再渲染空壳框。
  4. **主题预览头部精简（B2-4）**：
     - **改前**：`ThemePreviewDialog.tsx` 头部同时排列「浅色/深色」「同时应用」「设为浅色」「设为深色」与长描述，窄窗折成 3 层挤压预览视口。
     - **改后**：双色主题合并为「同时应用」主按钮 + `DropdownMenu` 下拉收纳「设为浅色 / 设为深色」；长描述仅在宽屏（`lg:inline`）展示，窄窗直入「主题介绍」Tab 查看。
  5. **多弹窗关闭焦点恢复（B2-5）**：
     - **改前**：关闭主题预览、新增/编辑 MCP 连接、Skill 编辑器、MCP 安装确认后焦点落回 `BODY`。
     - **改后**：分别在 `ThemeSettingsSection` / `ThemePreviewDialog`、`AIPlatformSettings` / `MCPClientEditor`、`MCPInstallConfigModal` 中记录打开前触发元素并在 `onCloseAutoFocus` 精确还原焦点。
- **变更文件**：`BentoView.tsx`、`TodayView.tsx`、`Sidebar.tsx`、`Sidebar.test.tsx`、`ArticleItem.tsx`、`style.css`、`MCPInstallDialog.tsx`、`SkillInstallDialog.tsx`、`ThemePreviewDialog.tsx`、`ThemeSettingsSection.tsx`、`MCPClientEditor.tsx`、`AIPlatformSettings.tsx`、`marketplace.test.tsx`。
- **验证结果**：`tsc --noEmit`、`i18n:check` / `i18n:lint`、改动文件 ESLint 0 错；10 个测试文件共 26/26（含新增 MCP 详情加载/失败/重试回归测试）及 `npm run build` 全部通过。
- **Commit**：`b18f4339`

### Batch 3：视觉一致性与精致度收口

- **修改前后对比与实现思路**：
  1. **搜索命中 `<mark>` 主题语义高亮（B3-1）**：
     - **改前**：`HighlightText.tsx` 输出裸 `<mark>`，回落到浏览器原生刺眼荧光黄 `#FFFF00`。
     - **改后**：`HighlightText.tsx` 与 `style.css` 统一使用柔和主色半透明底（`bg-primary/18` / `color-mix(in srgb, var(--primary) 18%, transparent)` + 圆角），兼顾浅/深色与 18 套主题，且不干扰 `.field-selection mark`。
  2. **阅读器查找栏去双叉（B3-2）**：
     - **改前**：`ReaderFindBar.tsx` 的 `type="search"` 触发 WebKit/Chromium 原生蓝色 `×`，紧挨右侧关闭 `×` 易误操作。
     - **改后**：保留 `type="search"` 与 `searchbox` 无障碍角色，使用 `[&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden` 隐藏原生蓝色 `×`，并以细竖线隔开匹配计数与导航/关闭操作。
  3. **Skill 编辑框舒适高度（B3-3）**：
     - **改前**：`Textarea` 默认 `field-sizing-content` 覆盖了 `rows={12}`，短内容时缩成 ~3.5 行扁条。
     - **改后**：`AIPlatformSettings.tsx` 显式设置 `min-h-[260px] max-h-[55vh] field-sizing-fixed`，恢复舒适长文编辑体验。
  4. **统计页「近 52 周」热力图补齐底格（B3-4）**：
     - **改前**：`StatsPanel.tsx` 仅按实际有数据的 2 个月生成 8 列，悬在左上角、右侧留白 65%。
     - **改后**：新增 `padHeatmapToFullWeeks`，在 `recent` 模式下以末日倒推补齐 364 天零值空底格，最新一周自然贴右。
  5. **设置表单右栏对齐、动作分组与去重（B3-5）**：
     - **改前**：`AISettings.tsx` / `SettingsDialog.tsx` 下拉宽度参差呈锯齿边缘；服务行与模型组紧贴重复两个「添加模型」；`AssessmentPanel.tsx` 底部三按钮 `justify-between` 令「批量试跑」悬空居中；「审批提示方式」无回退值显示灰色「请选择」。
     - **改后**：统一右栏 `SearchableSelect` 宽度档位（`w-48`/`w-52`/`w-56`）；已有模型的服务不再在服务行重复渲染「添加模型」；服务删除按钮补破坏性悬停色；「文章 AI」将「批量试跑」与「发起评估」右聚拢；审批下拉补齐 `'inline'` / `'ask'` 回退值。
  6. **全局关闭动画滚动统一（B3-6）**：
     - **改前**：`ReaderFindBar.tsx`、`ChatWorkspacePanel.tsx`、`MCPInstallDialog.tsx` 写死 `behavior: 'smooth'`，忽略关闭动画设置。
     - **改后**：在 `lib/motion-tokens.ts` 抽离 `getScrollBehavior()`（`off` 返回 `'instant'`），统一接入以上 3 处与 `ChatTimelineRail.tsx`。
  7. **单轮横线、空态统一、骨架屏与侧栏底边（B3-7）**：
     - **改前**：单轮对话左侧悬空一根短横线；定时任务（裸文字）与归档管理（扁平左对齐行）空态风格割裂；市场加载仅一行静态文字；设置侧栏底边硬截断。
     - **改后**：`ChatTimelineRail.tsx` 改为 `turns.length < 2` 隐藏并补充单测；`ScheduledTasks.tsx` 接入 `Empty`、`ArchivedArticles.tsx` 接入 `SettingEmpty`；`MCPMarketPanel.tsx` / `SkillMarketPanel.tsx` 加载态升级为 2×2 卡片骨架屏；`.settings-workspace-nav` 增加底部柔和渐隐遮罩。
- **变更文件**：`motion-tokens.ts`、`HighlightText.tsx`、`style.css`、`ReaderFindBar.tsx`、`ChatTimelineRail.tsx`、`ChatTimelineRail.test.tsx`、`ChatWorkspacePanel.tsx`、`ScheduledTasks.tsx`、`AIPlatformSettings.tsx`、`AISettings.tsx`、`SettingsDialog.tsx`、`StatsPanel.tsx`、`ArchivedArticles.tsx`、`MCPInstallDialog.tsx`、`MCPMarketPanel.tsx`、`SkillMarketPanel.tsx`、`AssessmentPanel.tsx`。
- **验证结果**：`tsc --noEmit`、`i18n:check` / `i18n:lint`、16 个改动文件 ESLint 0 错；11 个测试文件（`Reader.test.tsx` 48/48、`ChatTimelineRail.test.tsx` 3/3、`StatsPanel.test.tsx` 2/2、`marketplace.test.tsx` 8/8 等）合计 87/87 及 `npm run build` 全部通过。
- **Commit**：`5dc0750c`

### 全量前端回归校验（三批合并后）

- 运行 `cd frontend && npm test`（93 个测试文件，共 532 项）：**92 个文件 / 531 项通过，1 项失败**。
- 唯一失败项为 `src/demo/demo-render.test.tsx:95`（`tab=mcp` 仍断言旧版默认页签文案 `/启用 MCP 服务/`，而 MCP 默认首屏已为「MCP 市场」，属既有演示测试滞后，非本轮回归）。
- 最终生产构建 `npm run build`、类型检查 `tsc --noEmit`、十语校验 `i18n:check` & `i18n:lint`（10 语各 3510 键、直接中文 JSX 0 行）全部通过。未做原生桌面窗口实机 E2E。

### Batch 4：Codex 二次复核问题全量收口

基于 Codex 对 `3f4abc61` 的双引擎（Chromium + WebKit）二次复核报告，逐项修复其检出的 6 项真实交互/布局缺陷并顺手补齐 2 项打磨：

1. **Skill 保存期间锁定编辑（P1，原有并发窗口）**：
   - **改前**：`AIPlatformSettings.tsx` 保存中仅禁用了按钮与图标颜色，普通 `Textarea` 仅检查 `readOnly={skill.builtin}`、多文件 `SkillFileTreeViewer` 仅检查 `editable={!skill.builtin}`，慢响应时用户继续输入会被成功后的 `setSkill(null)` 静默丢弃。
   - **改后**：普通 `Textarea` 增加 `readOnly={skill.builtin || busy}`、`disabled={busy}` 与 `onChange` 守卫，`SkillFileTreeViewer` 改为 `editable={!skill.builtin && !busy}`，彻底封堵保存期间丢稿路径。
2. **市场详情退出精准恢复原卡片焦点（P2）**：
   - **改前**：`SettingsDetailOverlay` 在父组件 `useLayoutEffect` 中捕获 `document.activeElement`，但 React 先执行子组件 `SlideOverlayLayer` 的 `useLayoutEffect` 并已将焦点移入详情，导致父层记下的是前景元素，退出卸载后焦点落回 `BODY`。
   - **改后**：由 `SlideOverlayLayer` 在抢占焦点前通过 `onCaptureTrigger` 上报原触发元素，并在底层解除 `inert`（`hasOverlay === false`）且用户未主动移焦至侧栏新目标时，精准还焦至原卡片。
3. **Skill 保存成功后与取消放弃确认后的焦点恢复（P2）**：
   - **改前**：保存关闭瞬间触发按钮尚处于 `disabled`，`onCloseAutoFocus` 调 `focus()` 被忽略且清空引用；放弃确认弹窗点取消/按 `Esc` 后焦点落回 `BODY`。
   - **改后**：引入 `pendingSkillFocus`（对齐 `AISettings.tsx` 策略），在 `!busy && !skill` 后自动还焦给触发按钮；放弃确认取消关闭时在 `onCloseAutoFocus` 精准还焦至 `SKILL.md` 编辑区。
4. **统计页 52 周热力图默认对齐最新一周且占位格不伪造零值（P2）**：
   - **改前**：补齐 52 周后总宽超出容器，横向滚动默认停在最左侧（1 月空白格），最新的 12 月记录藏在视口外；且补齐格渲染为带 0 分钟提示的可聚焦按钮。
   - **改后**：给横向滚动容器挂 `heatmapScrollRef`，在 `recent` 模式下 `useLayoutEffect` 自动设置 `scrollLeft = scrollWidth` 默认展示最新记录（保留用户向左滚动历史）；补齐的占位日渲染为纯装饰性 `aria-hidden="true"` 浅底格，键盘漫游与 `Ctrl+Home`/`Ctrl+End` 严格锚定真实数据。
5. **MCP 来源标签恢复左右方向键切换（P2）**：
   - **改前**：`AIPlatformSettings.tsx` 用原生 `<button role="tab">` 替换 `ChoiceTabs`，丢失左右方向键漫游。
   - **改后**：保留轻量分层视觉样式，底层换回 Radix `Tabs` / `TabsList` / `TabsTrigger`，恢复完整的 `ArrowLeft`/`ArrowRight` 键盘切换。
6. **审批提示方式枚举值归一化（P2）**：
   - **改前**：`SettingsDialog.tsx` 回退错写为 `'inline'`，与 `demo-data.ts:77` 一样不在合法选项 `'composer' | 'dialog'` 内，导致仍显示灰色「请选择」。
   - **改后**：`SettingsDialog.tsx` 按 `=== 'dialog' ? 'dialog' : 'composer'` 归一化，同步修正 `demo-data.ts:77` 为 `'composer'`。
7. **Today 窄窗主数字保护、柱顶本地化短时长与德语顶栏紧凑化**：
   - **改前**：Today 2×2 摘要条窄窗下主数字 `38 分钟` 被次要 `本周累计` 挤成 `38 ...`；近 7 天柱顶硬编码英文 `h`/`m`/`<1m`；德语 680px 顶栏自定义按钮掉至第 3 行。
   - **改后**：`BentoView.tsx` 主数字加 `shrink-0`、副文案 `min-w-0 truncate`；柱顶时长改用 `Intl.NumberFormat` `unitDisplay: 'narrow'` 按界面语言格式化；`TodayView.tsx` 窄容器下收紧样式 Tab 内边距与工具组间距。
8. **Demo 模式「文章 AI」与「备份恢复」零白屏修复**：
   - **改前**：`demo-runtime.ts` 中 `articleai/api.Settings` 字段名过时、`backup/service.ListRestoreBackups` 未处理返回对象而非数组，导致两页白屏。
   - **改后**：`demo-runtime.ts` 补齐 `articleai/api.Settings`、`AssessmentOverview`、`AssessmentRules`、`backup/service.GetConfig` 与 `backup/service.ListRestoreBackups` 合法形状；同时在 `AssessmentPanel.tsx` 与 `BackupRestoreSettings.tsx` 增加空值/数组防御兜底。

- **变更文件**：`settings-header-context.tsx`、`AIPlatformSettings.tsx`、`StatsPanel.tsx`、`SettingsDialog.tsx`、`BentoView.tsx`、`TodayView.tsx`、`AssessmentPanel.tsx`、`BackupRestoreSettings.tsx`、`demo-data.ts`、`demo-runtime.ts`、`marketplace.test.tsx`。
- **验证结果**：`tsc --noEmit`、`i18n:check` / `i18n:lint`（10 语各 3510 键、0 候选中文 JSX）、11 个改动文件 ESLint 0 错；`marketplace.test.tsx`（10/10，含新增保存中禁用+还焦、覆盖层原卡还焦、MCP 来源方向键切换回归）、`StatsPanel.test.tsx`（2/2）、`TodayView`、`article-ai`（17/17）、`BackupRestoreSettings.test.tsx`（1/1）共 8 文件 38/38 全绿；`npm run build` 通过。

### 真机实测补充微调（2026-12-30）

基于 macOS 真机截图反馈，即时收口两项视觉问题：

1. **Today 四张主卡片顶部留白过大**：
   - **成因**：`BentoView.tsx` 四张主卡片沿用 `p-5`（20px），叠加头部右侧 `h-7`/`py-1` 按钮垂直居中外推与中文字形顶部行距，导致标题上方实测视觉留白达 23.5–29px，与下方收紧后的折叠卡（`px-4 py-3`）落差明显。
   - **改后**：四张主卡片内边距收紧为 `px-4 pt-3 pb-3.5`，左侧栏卡片间距收紧至 `space-y-4`，头部「生成/刷新」按钮改为 `-my-1 h-6`、「仅未读」改为 `py-0.5`，消除头部高度外推，使顶部视觉留白与左侧 16px 视觉均衡。
2. **MCP / Skills 详情顶栏重复「返回」文字**：
   - **成因**：Batch 2 将详情顶栏返回按钮改成 `< 返回` 文字按钮，与左侧设置侧栏的 `< 返回 [Esc]` 并列出现重复文案。
   - **改后**：`MCPInstallDialog.tsx` 与 `SkillInstallDialog.tsx` 均恢复为纯图标 `<`（`SemanticButton`，保留 `aria-label`、Tooltip、`Esc` 分层退出及原卡焦点恢复），与阅读器顶栏保持一致。

---

## 五、供 Codex 下一轮 Review 的重点核验清单

1. **交互安全与焦点链**：
   - 打开 MCP / Skills 详情页 → 连续 `Tab` / `Shift+Tab` 确认不会穿透到背景卡片 → 按 `Esc` 优先退出详情且焦点回到原卡片（而非退回阅读工作区）。
   - 编辑 Skill 修改内容 → 点外部遮罩 / 按 `Esc` / 点取消 → 均弹出放弃确认；未修改时直接轻量关闭；关闭弹窗后焦点回到触发按钮。
   - 关闭主题预览、新增/编辑 MCP 连接、MCP 安装确认弹窗后，验证 `document.activeElement` 回到对应触发按钮而非 `BODY`。
2. **响应式与防破版（680 / 720 / 900 / 1280 宽 + 中德双语）**：
   - 订阅/分类概览卡片在 680/720 窄窗下验证底部文字与右下角插画零重叠。
   - MCP 市场在 680/720/900/1280 宽及德语下验证顶栏分层、搜索框独占整行可读、清除图标与放大镜无错位。
   - 统计页在中等窗口下验证 4 卡 KPI 自动 2×2 不截断、52 周热力图铺满 52 列靠右。
   - Today 首页验证顶部轻摘要条、「快捷控制」与「自动化与扩展」默认折叠、首屏聚焦「今日简报 + 今日必读」、窄窗顶栏不超 2 行、近 7 天柱图带柱顶时长读数。
3. **细节与动效**：
   - 关闭动画（`data-motion=off`）下阅读器 `⌘F` 跳转无平滑滚动。
   - 阅读器查找栏无原生蓝色 `×` 双叉；命令面板搜索命中高亮为柔和主题色而非荧光黄。
   - 侧栏「全部」不显示重复角标；卡片已收藏显示头部实心星标；单轮聊天左侧无孤立短横线；定时任务与归档管理空态统一。
