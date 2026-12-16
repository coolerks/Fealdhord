# 技术设计：真实 UI 沙箱、主题预览重做与全量产品文档

## 1. 纯前端沙箱 Demo 运行时（`frontend/src/demo/`）

### 1.1 自动绑定映射
- 新增 `frontend/scripts/generate-demo-bindings.mjs`，扫描 `frontend/bindings/github.com/coolerks/Fealdhord/internal/**/*.ts` 中的 `Call.ByID(<num>, ...)`，输出：
  - `frontend/src/demo/binding-map.generated.ts`：`Record<number, string>`（例如 `123456: "settings/service.Get"`）
  - `frontend/src/demo/builtin-themes.generated.ts`：扫描 `../internal/theme/builtins/*/manifest.json`、`light.css`、`dark.css` 与 `README.md`，使沙箱模式离线拥有全部 18 套真实主题的完整 CSS 规则（含全部自定义属性与组件覆盖样式）。

### 1.2 双模运行支持（应用内 `?demo=1` 与 官网独立 `build:demo`）
- **应用内主题预览**：Wails 运行时本身已加载完整的 `frontend/dist/index.html`。在 `ThemePreviewDialog` 中，隔离 `iframe` 直接加载 `/?demo=1&previewTheme=<id>&previewMode=<light|dark>&scene=today`（通过 `window.location.search` 检测 `?demo=1` 激活内存拦截，或者通过 `vite.config.ts` 的 `demo` 插件拦截 `@wailsio/runtime`）。
  - 关键点：为了**同时支持**「桌面端生产包里打开 `?demo=1` 预览 iframe」和「官网纯静态 `app-demo/`」，我们在 `frontend/vite.config.ts` 中提供一个轻量 Vite 插件/封装，把业务代码与绑定对 `@wailsio/runtime` 的调用通过一个极薄代理层（`src/demo/wails-proxy.ts`）转发：
    - 正常运行时（非 `?demo=1` 且非 `demo` 构建）：100% 透传给真实的 `@wailsio/runtime`，零行为改变、零额外开销。
    - 沙箱模式（`?demo=1` 或 `import.meta.env.MODE === 'demo'`）：全部由 `DemoRuntime` 在内存中处理 `Call.ByID`、`Events`、`Window`、`Browser`、`Clipboard`，并支持通过 `postMessage` 与宿主弹窗/官网实时同步主题切换、深浅色切换与场景切换！
- **场景初始化**：在 `App.tsx` / `Shell.tsx` 中，当处于 Demo 模式时读取 URL 参数（`scene=today|articles|reader|category|chat|settings|notes`、`todayStyle=bento|editorial|digest|focus`、`settingsTab=...`、`theme=...`、`mode=light|dark`）自动定位到对应真实界面，并监听 `postMessage({ type: 'fealdhord:demo-control', ... })` 实现宿主与真实 UI 的零刷新实时联动！

## 2. 软件内主题预览重做（`ThemePreviewDialog.tsx`）

- 保留顶部标题栏、浅/深色切换、`同时应用 / 当前浅色 / 当前深色` 操作按钮及「组件样式 / 主题介绍」Tab。
- 「页面场景」Tab 彻底移除原先手写的假侧栏、假瀑布流、假阅读器代码，改为嵌入真实 `iframe`（`src="/?demo=1&embeddedPreview=1&scene=today&previewTheme=..."`），并在顶部提供真实场景快捷切换（Today / 分类概览 / 文章与阅读器 / AI 助手 / 设置），同时通过 `postMessage` 实时推送当前待预览主题的真实 CSS（包括用户的自定义本地主题 CSS，不仅仅限于内置主题！）。

## 3. 官网首页与文档嵌入（`website/`）

- `npm --prefix frontend run build:demo` 输出到 `website/public/app-demo/`（配置 `base: './'` 相对路径，支持挂载在 `/app-demo/` 下）。
- 官网新增 `<RealAppEmbed scene="..." theme="..." mode="..." height={...} />` 组件：
  - 使用 `IntersectionObserver` 懒加载，滚到视口附近才挂载 iframe；
  - 顶部提供简洁窗口控制条（可切换真实场景、18 套真实内置主题、浅/深色模式、重置状态）；
  - 官网首页与文档页全部使用 `<RealAppEmbed />` 展示真实折栈 UI。

## 4. Fumadocs 文档信息架构重构

```
content/docs/
├── meta.json
├── index.mdx                # 快速开始与安装指南
├── guides/
│   ├── meta.json
│   ├── today.mdx            # Today 每日阅读台
│   ├── feeds-categories.mdx # 订阅与分类概览
│   ├── library.mdx          # 文章库、筛选与批量管理
│   ├── reader-translate.mdx # 沉浸阅读器、多引擎翻译与划词批注
│   ├── article-ai.mdx       # 文章 AI 与五维精选评估
│   ├── ai-assistant.mdx     # AI 助手、生成式 UI 与工作区文件
│   ├── schedules-notify.mdx # 定时 AI 会话与多渠道通知
│   ├── themes.mdx           # 18 套内置主题与自定义主题包
│   └── extensions-update.mdx# MCP、Skills、网络代理与软件更新
└── settings/
    ├── meta.json
    ├── general.mdx          # 常规：通用（含网络代理）、外观与主题、通知
    ├── reading.mdx          # 阅读与内容：浏览与阅读、订阅、分类
    ├── ai-extensions.mdx    # AI 与扩展：服务与模型、AI 助手、文章 AI、翻译、权限与终端、MCP、Skills
    └── data-system.mdx      # 数据与系统：数据与存储、归档管理、统计、日志、关于与更新
```
