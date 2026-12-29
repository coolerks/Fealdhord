# Today 每日阅读台 — 实施计划

1. 数据库迁移 `00053_today_briefings.sql` 与 `internal/database/today.go` 查询方法。
2. 偏好设置 `internal/settings/preferences.go` 扩展与单测。
3. 后端 `internal/today` 数据聚合引擎、AI 简报生成、缓存、日志与单元测试，并接入 `main.go`。
4. 重新生成 Wails TypeScript 绑定。
5. 前端 `frontend/src/features/today/` 实现 4 套风格、自定义模块、日历回溯、来源过滤、导出 Markdown 与内嵌 AI 联动。
6. 接入 `Sidebar.tsx`、`Shell.tsx`、`Toolbar.tsx`、`commands.ts`、`CommandPalette.tsx` 与设置页配置项。
7. 注册 5 个 Today 领域组件到 OpenUI 并重新生成 `openui_prompt.txt`，补齐前端测试。
8. 运行 Go 测试/vet/构建 与 前端 typecheck/lint/test/build，更新 `docs/01-status/CURRENT.md` 与交接文档，分阶段提交 Git。
