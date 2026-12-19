<div align="center">
  <img src="build/appicon.png" width="96" height="96" alt="折栈应用图标">
  <h1>折栈 · Fealdhord</h1>
  <p>
    <a href="#下载与安装"><img src="https://img.shields.io/badge/平台-macOS%20%7C%20Windows%20%7C%20Linux-475569" alt="支持 macOS、Windows 和 Linux"></a>
    <a href="go.mod"><img src="https://img.shields.io/badge/Go-1.26%2B-00ADD8?logo=go&amp;logoColor=white" alt="Go 1.26 及以上"></a>
    <a href="#从源码运行"><img src="https://img.shields.io/badge/Wails-3-DF5620?logo=wails&amp;logoColor=white" alt="Wails 3"></a>
    <a href="frontend/package.json"><img src="https://img.shields.io/badge/React-19-087EA4?logo=react&amp;logoColor=white" alt="React 19"></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/许可-MIT-16865A" alt="MIT 许可证"></a>
  </p>
  <p>本地优先的桌面 RSS 阅读器，支持文章整理、AI 精选与对话。</p>
  <p>
    <a href="https://github.com/coolerks/Fealdhord/releases"><strong>下载折栈</strong></a> ·
    <a href="#快速上手">快速上手</a> ·
    <a href="#从源码运行">从源码运行</a> ·
    <a href="docs/README.md">项目文档</a>
  </p>
</div>

折栈将不同网站的更新汇集到本地文章库。你可以按分类浏览未读文章，提取网页正文，把值得细读的内容加入收藏或记下笔记。**订阅、刷新和阅读都无需配置 AI。**

如果每天收到的文章太多，可以让 AI 按你的偏好筛选，再围绕感兴趣的文章提问。切换到 AI 工作区时，折栈会保留当前的阅读位置。

<p align="center"><img src="screenshots/today.png" alt="折栈的今天视图" width="90%"><br><em>从今天开始，浏览订阅更新与精选内容。</em></p>

## 下载与安装

打开 [GitHub Releases](https://github.com/coolerks/Fealdhord/releases)，在对应版本的 **Assets** 中按文件名后缀选择安装包。标有 **Pre-release** 的版本为预发布版。

| 平台 | 文件名后缀 | 安装方式 |
| --- | --- | --- |
| macOS · Apple Silicon / Intel | `macos-universal.zip` | 解压后将 `Fealdhord.app` 拖入「应用程序」 |
| Windows · x64 | `windows-amd64.zip` | 解压后运行 `Fealdhord.exe` |
| Linux · amd64 | `linux-amd64.deb` | 在 Ubuntu 24.04 等满足依赖的系统上用软件安装器打开 |

同一版本的 `SHA256SUMS.txt` 列出了各安装包的 SHA-256 校验值，可用于核对下载文件是否完整。

## 快速上手

1. **添加订阅**。打开「订阅管理」→「添加订阅」，粘贴 RSS、Atom 或 JSON Feed 地址。已有订阅列表时，选择「导入 OPML」即可批量迁移。
2. **开始阅读**。选择「刷新订阅」，从「未读文章」打开一篇文章。订阅源只提供摘要时，可以尝试提取网页正文，或在浏览器中打开原文。
3. **整理文章**。用分类管理订阅源，用收藏保留重要文章。读完后可以批量标为已读，归档的文章可在「设置」→「已归档文章」中恢复。
4. **按需启用 AI**。在「设置」→「服务与模型」中配置服务和模型，再到「文章 AI」选择精选方案。建议先用少量文章试跑，对比评分后再批量处理。

## 主要功能

折栈把订阅、阅读、整理和 AI 辅助放在同一个工作流中。订阅、刷新和阅读无需配置 AI；需要时再按自己的方式启用。

<p align="center"><img src="screenshots/feature-map.png" alt="折栈功能地图" width="90%"><br><em>折栈功能地图</em></p>

### 订阅与浏览

发现和管理订阅源，定时刷新，导入或导出 OPML；支持本机及内网订阅源。通过列表或瀑布流浏览文章，也可以并排阅读、搜索文章和正文。

<table><tr><td width="50%" align="center"><img src="screenshots/subscription.png" alt="订阅概览"><br><sub>订阅概览</sub></td><td width="50%" align="center"><img src="screenshots/all-articles.png" alt="全部文章"><br><sub>浏览全部文章</sub></td></tr></table>

### 深度阅读

提取正文、翻译、记录笔记和导出文章，并可自定义字体、间距与主题。围绕当前文章向 AI 提问，让阅读和追问留在同一上下文中。

<table><tr><td width="50%" align="center"><img src="screenshots/article.png" alt="文章阅读"><br><sub>文章阅读</sub></td><td width="50%" align="center"><img src="screenshots/article-ai.png" alt="文章与悬浮 AI 面板"><br><sub>文章 AI</sub></td></tr></table>

### AI 助手与筛选

在独立工作区对话、预览文件，并通过 Skills 和 MCP 扩展工具能力。文章筛选支持在均衡精选与深度阅读等方案间切换，调整评分权重并重新评估；服务与模型可在设置中配置。

<table><tr><td width="50%" align="center"><img src="screenshots/ai.png" alt="AI 工作区"><br><sub>AI 工作区</sub></td><td width="50%" align="center"><img src="screenshots/ai-settings.png" alt="AI 助手设置"><br><sub>AI 助手设置</sub></td></tr></table>

### 多套主题

选择适合自己的界面风格，在不同主题中继续同一阅读工作流。

<p align="center"><img src="screenshots/themes.png" alt="折栈主题展示" width="90%"><br><em>多套主题，一种熟悉的阅读体验。</em></p>

## 数据与隐私

折栈使用 SQLite 保存订阅、文章和设置。默认数据库位置如下。

| 系统 | 数据库路径 |
| --- | --- |
| macOS | `~/Library/Application Support/Fealdhord/fealdhord.db` |
| Windows | `%APPDATA%\Fealdhord\fealdhord.db` |
| Linux | `$XDG_CONFIG_HOME/Fealdhord/fealdhord.db`，未设置时为 `~/.config/Fealdhord/fealdhord.db` |

- **备份与迁移**。OPML 只用于迁移订阅列表。若要保留文章、笔记和阅读状态，请先完全退出折栈，再备份数据库所在的整个 `Fealdhord` 目录。
- **网络访问**。刷新订阅和提取正文会访问来源网站。使用远程 AI 服务时，相关正文、提问或附件内容可能发送至所选服务。处理私密内容前，请确认服务配置和工具权限。

## 从源码运行

折栈使用 Go 和 Wails 3 构建桌面应用，前端采用 React、TypeScript 和 Vite。以下命令从仓库根目录执行。

### 环境要求

| 工具 | 版本要求 |
| --- | --- |
| Go | 1.26.0 起，项目指定工具链为 `go1.27.3` |
| Wails CLI | 与 [go.mod](go.mod) 保持一致，当前为 `v3.0.0` |
| Node.js | 24.19.0 及以上的 24.x 版本 |
| npm | 10.2.5 至 12.0.0 之前，推荐 [项目指定的 11.17.0](frontend/package.json) |

### 获取源码与检查环境

```sh
git clone https://github.com/coolerks/Fealdhord.git
cd Fealdhord
go install github.com/wailsapp/wails/v3/cmd/wails3@v3.0.0
wails3 doctor
```

如果终端找不到 `wails3`，请将 `go env GOBIN` 指向的目录加入 `PATH`。若结果为空，使用 `go env GOPATH` 下的 `bin` 目录。根据 `wails3 doctor` 的输出补齐系统依赖后再构建。

<details>
<summary>Ubuntu 24.04 构建依赖</summary>

```sh
sudo apt-get update
sudo apt-get install -y build-essential pkg-config libfontconfig-dev libgtk-4-dev libwebkitgtk-6.0-dev libx11-dev
```

</details>

### 构建并启动

```sh
npm ci --prefix frontend
wails3 task build
wails3 task run
```

构建任务会生成 TypeScript 绑定、编译前端资源，并将桌面程序写入 `bin/local`。在 macOS 上，运行任务还会创建本地调试用的 `Fealdhord.app`。

### 开发与检查

| 命令 | 用途 |
| --- | --- |
| `wails3 task dev` | 启动桌面开发环境和前端热更新 |
| `wails3 task bindings` | 修改 Go 对外接口或数据结构后，重新生成前端绑定 |
| `wails3 task frontend:check` | 执行前端类型检查、ESLint 和 Vitest 测试 |
| `wails3 task check` | 执行 Go 测试、`go vet` 和全部前端检查 |

首次检查前先完成一次构建。Go 会嵌入 `frontend/dist` 中的资源，请避免同时运行构建和全量检查。直接在浏览器中打开 Vite 页面无法调用桌面端的 Go 接口。

## 参与贡献

提交问题前，可先查看[当前开发状态](docs/01-status/CURRENT.md)和[路线图](docs/01-status/ROADMAP.md)。在 [Issues](https://github.com/coolerks/Fealdhord/issues) 反馈问题时，请附上系统版本、折栈版本、复现步骤、预期结果和实际结果。分享日志前请移除密钥、私有订阅地址和个人内容。

准备贡献代码时，请先阅读[项目约定](AGENTS.md)和[架构概览](docs/03-architecture/overview.md)。构建与检查命令见 [Taskfile.yml](Taskfile.yml)，各平台打包流程见[发布工作流](.github/workflows/release.yml)。

## 许可证

折栈采用 [MIT 许可证](LICENSE)。
