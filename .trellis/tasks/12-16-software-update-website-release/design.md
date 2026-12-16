# 技术设计：软件更新、官网文档与全平台打包发布

## 1. 总体架构

```
Git Tag (vX.Y.Z[-alpha.N|-beta.N])
  │
  ▼
GitHub Actions (.github/workflows/release.yml)
  ├─ 构建全平台多格式产物（注入 version + installKind）
  ├─ 生成 SHA256SUMS.txt 并发布至 GitHub Releases
  └─ POST $VERCEL_DEPLOY_HOOK_URL
        │
        ▼
Vercel 构建 website/ (Next.js + Fumadocs)
  ├─ 构建期脚本 scripts/generate-updates.mjs（使用 GITHUB_TOKEN 拉取 Releases + SHA256SUMS）
  ├─ 输出 public/updates/{stable,beta,alpha,releases}.json
  └─ 静态/预渲染官网首页、下载页、Fumadocs 文档页
        │
        ▼
Fealdhord 桌面客户端 (Go internal/updater + React UI)
  ├─ 请求 <baseURL>/updates/<channel>.json（支持自定义域名与多源回退，复用 netproxy）
  ├─ Semver + 三渠道向上兼容比较
  ├─ 下载对应 platform/arch/installKind 资产并校验 SHA-256
  └─ 按 installKind 执行原地重启替换或唤起安装器
```

## 2. 更新清单 JSON 契约

`/updates/{channel}.json`（`channel` ∈ `stable | beta | alpha`）：

```json
{
  "schema_version": 1,
  "channel": "alpha",
  "version": "0.1.0-alpha.54",
  "tag": "v0.1.0-alpha.54",
  "release_channel": "alpha",
  "published_at": "2026-12-16T00:00:00Z",
  "release_url": "https://github.com/coolerks/Fealdhord/releases/tag/v0.1.0-alpha.54",
  "notes": "### 更新内容\n...",
  "assets": [
    {
      "name": "Fealdhord-v0.1.0-alpha.54-macos-universal.app.zip",
      "platform": "darwin",
      "arch": "universal",
      "format": "app_zip",
      "install_kind": "app_bundle",
      "url": "https://github.com/coolerks/Fealdhord/releases/download/...",
      "size": 12345678,
      "sha256": "..."
    }
  ]
}
```

`/updates/releases.json` 包含按时间倒序的最近若干个发布版本，供官网下载页渲染历史版本与各渠道最新卡片。

### 渠道筛选与向上兼容规则
- Tag 分类：`vX.Y.Z` → `stable`；包含 `-beta` → `beta`；包含 `-alpha` → `alpha`；其他预发布默认归 `alpha`。
- 渠道候选集：
  - `stable` 渠道：仅考虑 `stable` 版本。
  - `beta` 渠道：考虑 `beta` 与 `stable` 版本，取 Semver 最大值。
  - `alpha` 渠道：考虑 `alpha`、`beta` 与 `stable` 版本，取 Semver 最大值。

## 3. Go 后端更新引擎（`internal/updater`）

- **构建元数据**：在 `internal/app/bootstrap.go` 扩展变量：
  - `version = "0.1.0-dev"`
  - `installKind = "dev"`（如 `portable`、`installer`、`msi`、`app_bundle`、`dmg`、`pkg`、`deb`、`rpm`、`arch`、`tar_gz`、`appimage`）
  - `defaultUpdateBaseURL = "https://fealdhord.vercel.app"`（支持通过 `-ldflags` 覆盖，并可在配置中自定义域名）
- **配置持久化**：`<AppDataDir>/Fealdhord/updater.json`
  - `channel`: `"stable" | "beta" | "alpha"`（默认根据当前版本号自动推导初始渠道，如 `alpha` 版本默认 `alpha`，正式版默认 `stable`）
  - `auto_check`: `bool`（默认 `true`）
  - `custom_base_url`: `string`（用户自定义的官网/镜像域名，如 `https://dl.example.com`，校验仅允许 `https://` 或本机 `http://localhost`）
  - `ignored_version`: `string`
  - `last_checked_at`: `string`
- **网络与安全**：
  - 使用 `http.DefaultTransport`（已全量接入 `internal/netproxy` 全局代理）。
  - 请求顺序：若配置了 `custom_base_url` 则优先请求；失败时按配置回退到默认 `defaultUpdateBaseURL`。
  - 下载到 `<CacheDir>/Fealdhord/updates/<version>/<filename>`，流式写入并实时发出 `updater:progress` 事件，完成后强制校验 `sha256`（清单缺少 sha256 或不匹配则拒绝安装并删除临时文件）。
- **无证书原地替换与重启策略**：
  - `windows` + `portable`：重命名当前 exe 为 `.old`（启动时清理旧 `.old`），从下载 zip 提取或移动新 exe 到原路径，启动新进程并通知退出当前进程。
  - `darwin` + `app_bundle`：定位当前 `.app` bundle 路径，校验当前目录可写后，用 Go 原生 `archive/zip` 解压新 `.app` 到临时目录（避免触发浏览器 `com.apple.quarantine`），生成独立后台 shell 脚本等待当前 PID 退出 → `rm -rf` 旧 `.app` 并 `mv` 新 `.app` → `open -a` 重启；若无写权限则自动降级为打开下载包所在目录。
  - `linux` + `appimage`：校验新 AppImage 并 `chmod 0755`，原子替换 `$APPIMAGE` 路径并重新拉起。
  - 其他形态（`installer`/`msi`/`pkg`/`dmg`/`deb`/`rpm`/`arch`）：标记 `can_self_replace: false`，调用系统打开安装包或所在文件夹，并在 UI 展示对应包管理器/安装指引。
- **结构化日志**：全流程使用 `log/slog`（`component="updater"`），覆盖配置变更、检查开始/结果、源回退、下载完成/失败、SHA-256 校验、应用安装/重启，绝不输出敏感字段。

## 4. 前端交互与平台解耦（`frontend/src/features/settings/`）

- 新增 `frontend/src/lib/updater.ts` 作为更新能力的轻量适配器接口（封装 Wails binding 与事件订阅），未来 Web 自托管模式仅需替换该适配实现。
- 在「设置 → 关于」（[AboutPanel.tsx](file:///Users/songxiaoxu/Project/go/Fealdhord/frontend/src/features/settings/AboutPanel.tsx)）整合「软件更新」分组：
  - 当前版本、安装形态标签、上次检查时间、「检查更新」按钮；
  - 更新渠道（使用 `SearchableSelect`：正式渠道 / Beta 渠道 / Alpha 渠道）；
  - 启动时自动检查更新（`Switch`）；
  - 自定义更新源域名（`Input`，支持留空使用默认 Vercel 源，支持校验与保存）；
  - 发现新版本时展示版本卡片、Markdown 更新日志、下载进度条（`Progress`）、一键「下载并更新」/「立即重启更新」/「打开安装包」与「忽略此版本」。

## 5. 官网与文档（`website/`）

- 技术栈：Next.js (App Router) + Fumadocs (`fumadocs-core`, `fumadocs-ui`, `fumadocs-mdx`) + Tailwind CSS v4 + Lucide React。
- 结构：
  - `/`：产品官网首页（Hero、核心能力概览、交互式 Live Playground 展区、下载入口）
  - `/download`：智能平台识别 + 三渠道切换（正式 / Beta / Alpha）+ 全平台架构下载矩阵 + 校验和与历史版本
  - `/docs`：Fumadocs 文档站（快速开始、Today 工作台、阅读器与翻译、AI 助手与生成式 UI、16 套内置主题、网络代理与隐私、软件更新与自托管展望），页面内嵌入真实交互演示组件
  - `scripts/generate-updates.mjs`：构建前从 GitHub Releases 拉取真实数据生成 `public/updates/*.json`（无网络或无 release 时优雅回退并保留有效 schema）
- 交互式特色组件 Demo（零 Wails 依赖，直接复用项目主题 CSS 变量体系与交互设计）：
  1. **16 套内置主题实时切换台**（读取/同步仓库 `internal/theme/builtins/` 的真实主题样式令牌，支持浅/深色切换与实时预览）
  2. **Today 每日阅读台 4 种风格切换器**（Bento 工作台 / 报刊头版 / 极简简报 / 聚焦清流，实时切换并交互）
  3. **阅读器排版、双语翻译与划词高亮演示**（实时调节字号/行宽、切换对照译文、支持文本划词弹出高亮/批注浮条）
  4. **AI 助手与生成式 UI（OpenUI）卡片演示**（展示五维精选评分卡、每日简报卡、跨源聚合卡与流式思考折叠交互）

## 6. 全平台打包矩阵（`.github/workflows/release.yml`）

- **Windows**：
  - `windows-amd64` / `windows-arm64` / `windows-386`（验证 `386` 编译，兼容则纳入，不兼容则明确标注并记录）
  - 产出：`-portable.zip`、`Setup.exe`（NSIS，支持 `/S` 静默更新）、`.msi`（WiX v4）
- **macOS**：
  - `macos-arm64`、`macos-amd64`、`macos-universal`
  - 产出：`.app.zip`、`.dmg`（`hdiutil`）、`.pkg`（`pkgbuild` + `productbuild`）
- **Linux**：
  - `linux-amd64`（`ubuntu-24.04`）、`linux-arm64`（`ubuntu-24.04-arm`）
  - 产出：`.deb`、`.rpm`、`.pkg.tar.zst`（通过 `nfpm` 统一生成）、`.tar.gz`、`.AppImage`
- **发布收尾**：汇总 `SHA256SUMS.txt`，上传 GitHub Releases，并在存在 `secrets.VERCEL_DEPLOY_HOOK_URL` 时触发 Vercel 重新构建。
