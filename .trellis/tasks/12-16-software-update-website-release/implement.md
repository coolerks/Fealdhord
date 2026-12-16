# 实施计划：软件更新、官网文档与全平台打包发布

## 执行阶段

### 阶段 1：官网、Fumadocs 文档与更新清单链路（`website/`）
1. 初始化 `website/`（Next.js + Fumadocs + Tailwind CSS v4），配置 `vercel.json` 与 `next.config.mjs`。
2. 编写 `website/scripts/generate-updates.mjs`（拉取 GitHub Releases 与 `SHA256SUMS.txt`，生成 `public/updates/{stable,beta,alpha,releases}.json`）及同步 16 套内置主题元数据/CSS 的构建脚本。
3. 实现四大交互 Demo 组件：
   - 16 套内置主题实时切换台
   - Today 每日阅读台 4 风格切换交互演示
   - 阅读器排版、双语翻译与划词高亮演示
   - AI 助手与生成式 UI 卡片演示
4. 实现官网首页 `/`、三渠道多平台下载页 `/download`、Fumadocs 文档站 `/docs`（覆盖全部核心功能指南并嵌入交互 Demo）。
5. 本地验证 `npm run build`，部署至 Vercel，获取正式访问地址与 Deploy Hook，并提交阶段 1 Git commit。

### 阶段 2：客户端软件更新功能（Go 后端 + 前端 UI）
1. 扩展 `internal/app` 注入 `installKind` 与 `defaultUpdateBaseURL`。
2. 实现 `internal/updater` 包：
   - 配置模型与持久化（渠道、自动检查、自定义更新源、忽略版本）
   - Semver 与三渠道向上兼容解析比较
   - 多源拉取（自定义源优先 + 默认源回退，复用 `http.DefaultTransport` / `netproxy`）
   - 下载进度事件、SHA-256 校验、多平台替换重启与降级打开策略
   - `log/slog` 结构化日志与全面单元测试（含 `go test -race`）
3. 在 `main.go` 注册 `updater.Service` 并重新生成 Wails TypeScript bindings。
4. 实现 `frontend/src/lib/updater.ts` 适配层与 `frontend/src/features/settings/UpdateSection.tsx`，集成进 `AboutPanel.tsx`（全量采用 shadcn/ui 组件）。
5. 运行 Go 测试、`go vet`、前端 `typecheck` / `lint` / `test` / `build`，提交阶段 2 Git commit。

### 阶段 3：CI 全平台多格式打包矩阵与收尾
1. 验证 `GOARCH=386` Windows 编译兼容性并确定最终 Windows 架构列表。
2. 新增打包配置：`build/nfpm/`（`.deb`/`.rpm`/`.pkg.tar.zst`）、`build/windows/installer.nsi`（NSIS）、`build/windows/fealdhord.wxs`（WiX MSI）、`build/linux/appimage.sh`、`build/darwin/package.sh`（DMG/PKG）。
3. 升级 `.github/workflows/release.yml` 覆盖 Windows / macOS / Linux 多架构多格式，注入 `installKind`，发布后自动触发 Vercel Deploy Hook。
4. 更新 `docs/01-status/CURRENT.md` 与 `docs/08-handoffs/LATEST.md`，提交阶段 3 Git commit。
