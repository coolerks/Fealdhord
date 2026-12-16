# 需求文档：软件更新、官网文档与全平台打包发布

## 背景与目标

折栈（Fealdhord）目前已有丰富的桌面端能力（RSS 阅读、Today 每日阅读台、16 套内置主题、AI 助手与生成式 UI、多引擎翻译、网络代理等），但尚缺少统一的软件更新能力、面向用户的官网与产品文档，以及完整的多平台安装包矩阵。

本次交付覆盖阶段 1 至阶段 3，一次打通「发布构建 → 官网与更新清单 → 客户端检查与更新」完整闭环：

1. **单仓官网、交互演示、Fumadocs 文档与更新清单链路（`website/`）**
   - 基于 Next.js + Fumadocs 搭建同仓官网与文档站，部署于 Vercel。
   - 首页展示产品核心价值，并内置可交互的 React 真实/高保真组件演示（16 套内置主题实时切换、Today 每日阅读台 4 种风格切换、阅读器排版与划词高亮、AI 生成式 UI 卡片等），减少静态截图并还原真实交互体验。
   - 下载页支持按更新渠道（`stable` / `beta` / `alpha`）与平台/架构选择安装包，展示版本更新日志与 SHA-256 校验和。
   - 文档页基于 Fumadocs（MDX）覆盖快速开始、核心功能指南（Today、阅读器与翻译、AI 助手与生成式 UI、16 套主题、网络代理、软件更新等），并在文档中嵌入交互式组件演示。
   - 构建期从 GitHub Releases 自动拉取版本与 `SHA256SUMS.txt`，产出静态更新清单 `/updates/stable.json`、`/updates/beta.json`、`/updates/alpha.json` 及 `/updates/releases.json`。

2. **客户端软件更新能力（Go 后端 + 前端设置页）**
   - 支持 3 种更新渠道：`stable`（正式版）、`beta`（测试版）、`alpha`（预览版），支持渠道向上兼容（如 `alpha` 可升至更新的 `beta`/`stable`）。
   - 支持默认更新源（Vercel 托管地址）与用户自定义更新源 URL（便于后续自定义域名或镜像源，防止换域名断更），并支持自动回退备用源。
   - 支持启动静默检查、手动检查、忽略某版本、查看更新日志、应用内下载（复用 `internal/netproxy` 全局网络代理）与 SHA-256 完整性校验。
   - 依据构建注入的 `installKind` 自动决策安装动作：
     - Windows 免安装版（`portable`）、macOS `.app`（`app_bundle`）、Linux `AppImage` / `tar.gz` 支持应用内下载校验后自动替换并重启更新（无证书可运行）。
     - Windows 安装版（`installer` / `msi`）、macOS `.pkg` / `.dmg`、Linux `.deb` / `.rpm` / `.pkg.tar.zst` 下载校验后打开安装包目录/唤起安装器或给出升级提示。
   - 前瞻架构约束：更新前端与官网复用组件遵守「UI 与 Wails 平台调用解耦」，为后续 Go 单体二进制浏览器访问（Web 自托管模式）预留适配层。

3. **CI 全平台多格式打包矩阵（`.github/workflows/release.yml`）**
   - Windows：`Setup.exe`（NSIS）、`.msi`（WiX）、免安装版（`.zip` / `.exe`），支持 `amd64`、`arm64`（并验证 `386` 兼容性）。
   - macOS：`.app.zip`、`.dmg`、`.pkg`，支持 `arm64`（Apple Silicon）、`amd64`（Intel）与 `universal`。
   - Linux：`.deb`、`.rpm`、`.pkg.tar.zst`（基于 `nfpm`）、`.tar.gz`、`.AppImage`，支持 `amd64` 与 `arm64`。
   - 为各产物注入对应 `installKind` 构建变量；GitHub Releases 发布完成后自动触发 Vercel Deploy Hook 刷新官网与更新清单。

## 验收标准

- [ ] `website/` 本地 `npm run build` 通过，包含首页（含多组特色交互 Demo）、下载页（三渠道与多平台选择）、Fumadocs 文档页与静态 `/updates/*.json` 生成脚本，且已成功部署到 Vercel。
- [ ] Go 新增 `internal/updater` 模块通过竞态测试（覆盖 Semver 与三渠道比较、向上兼容、自定义/备用更新源回退、SHA-256 校验、更新配置持久化、替换策略决策与 `slog` 结构化日志）。
- [ ] 前端「设置 → 关于」集成完整软件更新区块（全部使用 `components/ui/` shadcn/ui 控件，渠道下拉使用 `SearchableSelect`，开关使用 `Switch`，自定义源输入使用 `Input`），包含单元测试并通过类型检查、lint 与生产构建。
- [ ] `.github/workflows/release.yml` 及配套打包配置（`nfpm`、NSIS、WiX、macOS DMG/PKG、Deploy Hook）结构完整、YAML 与打包脚本校验通过。
- [ ] 同步更新 `docs/01-status/CURRENT.md` 与 `docs/08-handoffs/LATEST.md`，并按阶段完成本地 Git 提交。
