# 实施计划：真实 UI 沙箱、主题预览重做与全量产品文档

## 批次 1：纯前端沙箱运行时 + 软件内主题预览重做
1. 编写 `frontend/scripts/generate-demo-bindings.mjs`（自动生成绑定 ID 映射与 18 套真实主题 CSS 数据）。
2. 实现 `frontend/src/demo/`（`wails-proxy.ts`、`demo-data.ts`、`demo-runtime.ts`），并在 `frontend/vite.config.ts` 中接入安全透传/沙箱拦截与 `build:demo` 模式。
3. 在 `frontend/src/App.tsx` 与 `frontend/src/app/Shell.tsx` 中支持 Demo 模式的 URL 场景路由与 `postMessage` 实时控制（含动态注入任意主题 CSS）。
4. 重做 `frontend/src/features/themes/ThemePreviewDialog.tsx` 的「页面场景」为真实折栈 UI 嵌入，更新相关测试并通过 `typecheck` / `eslint` / `vitest` / `build` / `build:demo`。
5. 提交批次 1 Git commit。

## 批次 2：官网首页重做（全真实 UI 嵌入）
1. 运行 `npm --prefix frontend run build:demo` 产出 `website/public/app-demo/`。
2. 在 `website/src/components/RealAppEmbed.tsx` 实现懒加载真实应用嵌入组件（支持场景切换、18 套真实主题实时换肤、浅/深色切换）。
3. 重做 `website/src/app/(home)/page.tsx` 为全真实 UI 展示并移除旧假 Demo 组件。
4. 本地 `npm --prefix website run build` 验证通过并提交批次 2 Git commit。

## 批次 3：Fumadocs 文档站全面重写 + 状态同步
1. 编写全部 10 篇功能与用法指南（`content/docs/guides/*.mdx`），每篇嵌入对应真实 UI 场景。
2. 编写全部 4 大分组 19 个分页的全量设置项参考手册（`content/docs/settings/*.mdx`），逐项核对代码中的真实默认值与作用，并嵌入对应设置页真实 UI。
3. 验证 `npm --prefix website run build` 全路由静态生成通过。
4. 同步更新 `docs/01-status/CURRENT.md` 与 `docs/08-handoffs/LATEST.md`，提交批次 3 Git commit。
