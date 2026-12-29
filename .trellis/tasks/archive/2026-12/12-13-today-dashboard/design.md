# Today 每日阅读台 — 技术设计

## 数据与持久化

1. **迁移 `00053_today_briefings.sql`**：
   - 新增 `today_briefings` 表保存按 `(date_key, fingerprint)` 缓存的今日 AI 简报 JSON、模型名与生成时间，支持历史日期回看与按小时定时刷新判定。
2. **偏好设置 `internal/settings/preferences.go`**：
   - `SelectedScope` 新增 `"today"`。
   - 新增 `DefaultStartupScope`（`""` / `"today"` / `"all"` / `"unread"` / `"featured"`）。
   - 新增 `TodayStyle`（`"bento"` / `"editorial"` / `"digest"` / `"focus"`，默认 `"bento"`）。
   - 新增 `TodayHiddenModules`（`[]string`，默认空即全部显示）。
   - 新增 `TodayBriefingRefreshHours`（`int`，`0..168`，默认 `0` 手动）。
   - 新增 `TodayExcludedCategories`、`TodayExcludedFeeds`（`[]string`）。

## 后端服务 `internal/today`

- `Service` 注册到 Wails，提供：
  - `Snapshot(ctx, SnapshotRequest) (SnapshotResult, error)`：聚合选定日期的统计、必读推荐、低频宝藏源、同题聚类、稍后读队列、历史上的今天、当日笔记、订阅脉冲、完整文章流、当月活跃日期与已缓存简报。
  - `GenerateBriefing(ctx, BriefingRequest) (BriefingResult, error)`：基于当前日期文章集合调用概览/摘要模型生成结构化 JSON 简报并写入 `today_briefings`。
- 关键业务节点使用 `log/slog` 输出中文结构化日志，不输出敏感信息或正文全文。

## 前端架构 `frontend/src/features/today/`

- `today-api.ts`：封装 Wails 绑定与 React Query hooks，以及按小时自动刷新的定时逻辑。
- `TodayView.tsx`：统一顶栏（日期切换 + 日历弹窗 + 4 风格切换 + 自定义模块/来源过滤/刷新设置 + AI 追问 + 导出 Markdown）、空态兜底、共享文章筛选与分诊动作，按 `today_style` 渲染对应视图。
- 4 套风格视图：`EditorialView.tsx`、`DigestView.tsx`、`BentoView.tsx`、`FocusView.tsx`。
- 共享功能模块：`TodayModules.tsx`（含简报、必读、低频宝藏、同题聚合、阅读节奏、稍后读清库存、历史上的今天、今日笔记、订阅雷达、文章快扫流）。
- OpenUI 扩展：在 `frontend/src/features/chat/openui/components-domain.tsx` 和 `library.ts` 注册 `DailyDigestCard`、`TopicClusterCard`、`ReadingPaceCard`、`OnThisDayCard`、`RareGemCard`，运行 `npm run openui:prompt` 同步 `internal/chat/openui_prompt.txt`。
