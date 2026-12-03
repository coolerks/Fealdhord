# 实施计划（Implementation Plan）

按依赖顺序连续推进，每完成一个独立阶段即运行必要检查（Go 测试/vet、前端类型检查/lint/单测/构建）并直接执行本地 Git 提交。

## 阶段顺序

1. **阶段 1：P1-4 对话框固定头部、尾部**
   - 改造 `frontend/src/components/ui/dialog.tsx`（固定头尾 + `DialogBody` 滚动容器）。
   - 排查并适配全项目所有使用 `DialogContent` 的业务弹窗。
   - 验证：`pnpm --dir frontend exec tsc --noEmit`、`pnpm --dir frontend lint`、`pnpm --dir frontend build`；提交 Git。

2. **阶段 2：P0-0 文章归档与删除墓碑 + 关联会话只读**
   - 新增迁移 `00042_article_lifecycle_and_auto_read.sql`，更新 `sqlc.yaml` 并重新生成 `sqlc`。
   - 更新 `internal/database`、`internal/library`、`internal/navigation`、`internal/refresh`、`internal/chat`、`internal/appagent`，支持文章归档/恢复/永久删除、墓碑防复活、已归档过滤与关联会话只读锁定。
   - 前端接入文章归档/删除入口、设置「已归档文章」管理页、会话只读 UI 提示与操作禁用。
   - 验证：Go 竞态/升级测试 + 前端检查与构建；提交 Git。

3. **阶段 3：P0-1 批量标为已读、选择模式与自动已读**
   - 后端实现 `MarkQueryRead`、`PreviewMarkQueryRead`、`BatchSetRead`、`BatchSetFavorite`、`ApplyAutoRead`、订阅级自动已读配置及 `article.mark_query_read` 工具。
   - 前端实现侧栏右键全部已读、工具栏早于 N 天（含自定义天数）已读、可撤销 Toast、工具栏「选择模式」（多选 + `Shift+点击` 区间连选 + 6 项批量操作）、设置页全局自动已读及订阅编辑页单源覆盖。
   - 验证：Go 测试 + 前端检查与构建；提交 Git。

4. **阶段 4：P1-3 高亮、批注与笔记**
   - 新增迁移 `00043_article_highlights.sql`，更新 `sqlc.yaml` 并生成 `sqlc`。
   - 后端实现高亮 CRUD、Markdown 导出、自定义颜色偏好、`highlight.list` / `highlight.create` 工具与内置 Skill。
   - 前端实现阅读器原文/译文/双语高亮（Custom Highlight API + 异侧段落前批注图标 HoverCard）、划词工具栏按钮、高亮浮层、自定义颜色选择器与侧栏「笔记」系统视图。
   - 验证：Go 测试 + 前端锚点与组件单测 + 构建；提交 Git。

5. **阶段 5：P0-2 存储管理与文章清理**
   - 后端实现存储扫描、分项缓存清理、数据库压缩（`VACUUM` + FTS `optimize`）与带保护规则/快照/墓碑的批量文章清理。
   - 前端在「设置 → 媒体与数据」新增存储分布可视化、勾选式立即清理、数据库压缩及独立文章清理向导弹窗。
   - 验证：Go 测试 + 前端检查与构建；提交 Git。

6. **阶段 6：P0-3 文章与 AI 会话复制与导出**
   - 后端新增复制格式偏好字段、原生保存文件/图片 Base64 辅助接口。
   - 前端实现阅读器与聊天分开的默认复制策略（纯文本 / 保留原格式 / Markdown），以及文章与会话的 Markdown / 单文件 HTML（在线 URL 或 Base64）/ PDF（打印另存为）导出。
   - 验证：Go 测试 + 前端单测与构建；提交 Git。

7. **阶段 7：P1-5 稍后读与 `web.fetch` 工具**
   - 后端实现「稍后读」系统订阅（空时自动隐藏）、单条/批量网页保存服务、`web.fetch` 与 `article.save_url` 工具。
   - 前端实现命令面板、菜单栏、保存网页弹窗（可选目标订阅与发布日期）及默认关闭的剪贴板链接检测提示。
   - 验证：Go 测试 + 前端检查与构建；提交 Git。

8. **阶段 8：全量验证、文档同步与收尾**
   - 运行 Go 全量单测与 `go vet ./...`，前端类型检查、ESLint、单测与生产构建。
   - 更新 `docs/01-status/CURRENT.md`、`docs/08-handoffs/LATEST.md` 与任务镜像。
   - 提交文档收尾。
