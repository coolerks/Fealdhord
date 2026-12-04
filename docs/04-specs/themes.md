# 主题系统规格与设计

> 状态：已实现核心主题系统、16 套内置主题、隔离预览、导入导出、内置只读 Skill 与 AI 工具。原生文件框、跨平台侧栏材质和 AI 实机换肤的验证进度见 [CURRENT.md](../01-status/CURRENT.md)。

---

## 1. 目标与核心原则

参考 Obsidian 的目录化主题包与明暗解耦模型，并吸收 Typora 的轻量单文件导入体验，为折栈（Fealdhord）提供一套**安全、可恢复、可视化预览、且对人与 AI 均友好**的主题系统：

1. **明暗拆分与正交绑定**：外观模式（浅色 / 深色 / 跟随系统）与主题包解耦；主题包内浅色（`light.css`）与深色（`dark.css`）独立存放，设置页可分别为浅色模式与深色模式指定不同主题。
2. **自由 CSS + 禁外链安全底线**：暂不对 CSS 选择器或属性做白名单拦截，允许主题作者自由编写样式；但**严格禁止加载任何外部网络资源**（`@import`、`http://`、`https://`、`//`），字体与图片须统一打包在主题目录内离线加载。
3. **目录可访问 + 删除即自愈**：所有自定义主题存放在明确的本地目录中；一旦某主题搞崩软件界面样式，用户只需在文件管理器中删除该主题目录，应用即自动回退到默认主题恢复正常。
4. **完整预览与说明**：支持不污染当前界面的隔离预览（覆盖常见页面场景与全套 shadcn/ui 组件）、自定义浅/深色预览图，以及内置 Markdown 渲染查看主题 `README.md`。
5. **AI 一键创作与迭代**：提供内置只读 Skill（`theme-designer`）与 `theme.*` 内置工具，支持通过文字描述或粘贴配色参考图生成、保存、实时切换并持续微调主题。

---

## 2. 主题存储目录与包结构

### 2.1 存储位置

- **内置预设主题**：通过 Go `embed.FS` 随应用打包，包含 `default` 原生默认主题和 15 套风格化主题。内置主题只读，可导出为 `.zip` 作为二次创作模板。
- **自定义主题目录**：`<AppDataDir>/themes/<theme-id>/`（设置页提供「打开主题文件夹」入口，便于外部编辑器直接修改或排查故障）。

#### 内置主题清单（共 16 套，均支持浅色和深色）

| # | ID | 名称 | 设计流派 | 关键组件与视觉语言 | 推荐代码高亮（浅 / 深） |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 0 | `default` | 默认 | 折栈原生极简 | 保持三端原生毛玻璃/亚克力与克制极简风格不变 | 应用既有默认 |
| 1 | `sujian` | 素笺 | 宣纸花笺 | 落叶水印、朱砂细线、首字下沉 | `base16/atelier-plateau-light` / `base16/atelier-plateau` |
| 2 | `neumorphism` | 新拟态 | 同色浮雕 | 双侧高光和阴影、内凹按压态 | `stackoverflow-light` / `nord` |
| 3 | `claymorphism` | 粘土拟态 | 黏土造型 | 糖果配色、大圆角、内外双层阴影 | `rose-pine-dawn` / `rose-pine` |
| 4 | `brutalist` | 新粗野主义 | 波普设计 | 粗描边和硬阴影、浅色瀑布流三色轮换 | `stackoverflow-light` / `ir-black` |
| 5 | `sketch` | 手绘风格 | 铅笔草图 | 方格底纹、不规则边框、斜线排线 | `grayscale` / `nord` |
| 6 | `tactile` | 工业设计 | 电子设备面板 | 磨砂表面、立体键帽、橙色状态灯 | `stackoverflow-light` / `atom-one-dark` |
| 7 | `swiss` | 瑞士主义 | 国际主义排版 | 直角网格、黑白粗线、无衬线标题 | `grayscale` / `ir-black` |
| 8 | `eink` | 电子墨水 | 电子纸 | 灰阶图标、实线边框、键盘焦点描边 | `grayscale` / `ir-black` |
| 9 | `editorial` | 刊物 | 印刷社论 | 细线分栏、衬线刊头、朱砂竖条 | `base16/atelier-plateau-light` / `base16/atelier-plateau` |
| 10 | `porcelain` | 瓷韵 | 骨瓷微雕 | 细高光描边、双层柔影、青瓷色阶 | `base16/atelier-lakeside-light` / `base16/atelier-lakeside` |
| 11 | `paper-craft` | 纸境 | 再生纸工艺 | 离线纸纹、装订侧栏、卡纸叠影 | `base16/atelier-forest-light` / `base16/atelier-forest` |
| 12 | `fresh-breeze` | 晴岚 | 日系浅色排版 | 薄荷白和蓝绿色、轻量圆角 | `base16/atelier-forest-light` / `base16/atelier-lakeside` |
| 13 | `bauhaus` | 包豪斯 | 现代主义构成 | 红黄蓝原色、几何网格 | `stackoverflow-light` / `tokyo-night-dark` |
| 14 | `retro-os` | 经典桌面 | 复古工作站 | 凹凸斜角、渐变标题栏、机械按键 | `github` / `nord` |
| 15 | `terminal` | 终端 | 工程仪表 | 等宽字体、虚线分栏、状态灯 | `base16/atelier-forest-light` / `ir-black` |

除原生 `default` 外，名单中的风格使用 `builtin:<ID>` 作为应用偏好和工具的选择标识。导出包使用表中的短 ID，可再次导入为自定义主题。升级时，同名自定义目录继续使用原 ID，只有目录缺失且匹配未加前缀的内置预设时才迁移现有偏好。

应用升级后，指向已下架内置主题的浅色或深色绑定会回到 `default`。另一侧的有效绑定会保留。

### 2.2 标准目录结构

```text
<AppDataDir>/themes/<theme-id>/
├── manifest.json          # 必填：主题清单与元数据
├── light.css              # 可选（与 dark.css 至少存在其一）：浅色模式样式
├── dark.css               # 可选（与 light.css 至少存在其一）：深色模式样式
├── README.md              # 可选：主题完整介绍（或由 manifest.readme 指定其他文件名）
├── fonts/                 # 可选：随主题包打包的本地字体文件
│   ├── ThemeSerif-Regular.woff2
│   └── ThemeSerif-Bold.woff2
└── images/                # 可选：主题图片目录（供预览图与 README 引用）
    ├── preview-light.png
    ├── preview-dark.png
    └── detail-reader.webp
```

### 2.3 `manifest.json` 契约

```json
{
  "id": "sepia-paper",
  "name": "暖纸书香",
  "description": "低对比度暖米色纸张质感，适合长时间阅读",
  "author": "Author Name",
  "url": "https://github.com/example/fealdhord-theme-sepia",
  "version": "1.0.0",
  "modes": ["light", "dark"],
  "readme": "README.md",
  "preview": {
    "light": {
      "background": "#f8f5ef",
      "sidebar": "#efeae0",
      "foreground": "#2b2620",
      "primary": "#8c5a3c"
    },
    "dark": {
      "background": "#1b1917",
      "sidebar": "#23201d",
      "foreground": "#e7e2da",
      "primary": "#d49b72"
    }
  },
  "previewImages": {
    "light": "images/preview-light.png",
    "dark": "images/preview-dark.png"
  },
  "codeTheme": {
    "light": "atom-one-light",
    "dark": "atom-one-dark"
  }
}
```

#### 字段说明与校验规则

| 字段 | 类型 | 必填 | 说明与校验规则 |
| :--- | :--- | :---: | :--- |
| `id` | `string` | 是 | 小写字母、数字、短横线组成（`^[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?$`），与目录名一致；不可与保留 ID `default` 或内置主题 ID 冲突。 |
| `name` | `string` | 是 | 主题展示名称，非空，最多 64 字符。 |
| `description` | `string` | 否 | 一句话简介，最多 240 字符。 |
| `author` | `string` | 否 | 作者名，最多 64 字符。 |
| `url` | `string` | 否 | 主题主页/仓库/个人博客/个人网站等任意正常网页链接；不限制域名，仅校验合法 `http://` 或 `https://` 协议，拒绝 `javascript:`、`file:`、`data:` 等非网页协议。 |
| `version` | `string` | 否 | 版本号字符串（如 `1.0.0`），最多 32 字符。 |
| `modes` | `string[]` | 否 | 声明支持的模式（`light`、`dark`）；实际可用模式以 `light.css` / `dark.css` 文件存在为准，二者至少存在其一。 |
| `readme` | `string` | 否 | 主题介绍 Markdown 文件的相对路径（如 `README.md`、`docs/INTRO.md`、`说明.md`）。未指定时自动探测主题根目录下的 `README.md`（不区分大小写兼容 `readme.md`）。禁止路径穿越。 |
| `preview` | `object` | 否 | 浅色/深色各自的颜色字段（`background`、`sidebar`、`foreground`、`primary`、`card`、`border`）、`titlebar`（实色或无资源渐变）、`radius`、`borderWidth`、`shadow` 和缩略图样式 `style`。缩略图只使用过滤后的字面值，丢弃资源地址和动态 CSS 值。颜色缺省时可从 CSS 变量提取，再按同一规则过滤。 |
| `previewImages` | `object \| string` | 否 | 指定主题预览图相对路径（须位于主题目录内，推荐放在 `images/` 下）。支持 `{ "light": "...", "dark": "..." }` 分别指定浅/深色预览图，也兼容单字符串共用。 |
| `codeTheme` | `object` | 否 | 可选推荐的 `highlight.js` 代码高亮主题（`{ "light": "...", "dark": "..." }`）。仅当用户将阅读器/聊天/文件预览代码主题设为「跟随应用（`app`）」时生效，不覆盖用户手动指定的主题。 |

---

## 3. CSS 规范、本地资产加载与安全边界

### 3.1 CSS 编写与自由度

- 主题作者可在 `light.css` 与 `dark.css` 中自由编写 CSS 规则与变量覆盖，**一期不做选择器或属性白名单拦截**。
- 推荐以 [style.css](../../frontend/src/style.css) 定义的语义 CSS 变量为核心进行覆盖；实施阶段需先消除 `style.css` 中 macOS 侧栏（`.glass-sidebar`）等硬编码色值，将其收口为可覆写变量（如 `--sidebar-surface`、`--sidebar-muted-foreground`、`--sidebar-hover` 等），确保主题在 macOS、Windows 与 Linux 上表现一致。
- 同时维护一份面向作者与 AI 的**标准 CSS 变量字典**（涵盖基础界面、侧栏与窗口材质、阅读器排版、AI 聊天区四层变量）。
- 内置主题的配色回归检查覆盖主界面、标题栏、侧栏、卡片、阅读区和弹层的不透明十六进制色值，文字对比度目标为 4.5:1。自定义主题保存时将低对比度返回为提示。半透明色、渐变和纹理需按实际合成效果判断。
- 订阅和全屏设置的选中态需要使用配套的前景色与底色。文章的打开和批量勾选样式分别保持标题、来源和摘要可读。主题修改控件阴影时须保留可见的键盘焦点。瀑布流的轮换颜色依据文章在结果集中的序号。

### 3.2 外部资源禁止与本地资源托管

1. **禁止外部网络资源**：
   - CSS 校验和改写共用记号解析流程，处理转义、注释、引号以及 `image-set()` 等图片来源。仅接受主题内字体和图片的相对路径及文档内片段。拒绝 `@import`、外部地址和解析时无法确定的图片来源。
   - `README.md` 的图片只从当前主题包加载。预览样式表和图片的请求受预览文档的资源策略约束。
2. **本地字体与图片统一打包**：
   - **字体目录（`fonts/`）**：允许 `.woff2`（推荐）、`.woff`、`.ttf`、`.otf`。允许在 CSS 中通过 `@font-face` 以相对路径引用，例如 `url("./fonts/ThemeSerif-Regular.woff2")`。
   - **图片目录（`images/`）**：允许 `.png`、`.jpg`、`.jpeg`、`.webp`、`.gif`、`.svg`（`svg` 仅作为静态图像使用，不内联脚本）。可存放多张图片，供 `previewImages`、CSS 背景或 `README.md` 引用。
3. **Wails 本地静态资产路由**：
   - 参照现有 `/media/` 路由模式，为 `internal/theme` 注册 `ServiceOptions{Route: "/themes/"}`，提供只读静态资源访问：`GET /themes/<theme-id>/assets/<relative-path>`。
   - 已注册的 `builtin:*` 主题从应用内嵌资源读取纹理。自定义主题使用普通主题 ID，从本地主题目录读取资产。
   - 按路径逐级打开主题根、子目录和常规文件。拒绝 `..`、符号链接和绝对路径。资产读取、保存和导出都受主题目录句柄约束。静态资产设置对应 `Content-Type`，SVG 响应禁用脚本和外部资源。
   - 后端向前端下发 `light.css` / `dark.css` 时，自动将合法的相对 `url(...)` 重写为 `/themes/<theme-id>/assets/<relative-path>?v=<revision>`，避免将字体或图片 base64 内联到 DOM 造成内存膨胀。
4. **体积与条目上限**：
   - 单个 CSS 或 Markdown 文件 ≤ 512 KiB；
   - 单个字体文件 ≤ 10 MiB，单张图片 ≤ 8 MiB；
   - 单个主题包（解包总计 / 导入 ZIP）≤ 64 MiB，文件总数 ≤ 256，目录层级 ≤ 8。

---

## 4. 明暗主题绑定、热加载与删除自愈

### 4.1 偏好设置扩展

在 [preferences.go](../../internal/settings/preferences.go) 中保持现有 `theme`（外观模式：`light` / `dark` / `system`）不变，新增：

- `light_theme_id string`（默认 `"default"`）：浅色外观下生效的主题 ID（加载其 `light.css`）。
- `dark_theme_id string`（默认 `"default"`）：深色外观下生效的主题 ID（加载其 `dark.css`）。

### 4.2 前端动态生效机制

- 根据当前有效外观（`light` 或 `dark`，含 `system` 跟随系统实时变化），选取对应的 `light_theme_id` 或 `dark_theme_id`。
- 当目标主题 ID 为 `"default"` 时，移除自定义 `<style id="fealdhord-theme">` 标签，零额外开销。
- 默认主题使用设置中的圆角、强调色、表面与边框、侧栏选中样式、界面密度和窗口材质。侧栏选中样式覆盖系统入口、分类、订阅、AI 会话和全屏设置分区。实心样式使用配套的强调色背景和前景色。
- 当目标主题为非默认主题时，将后端返回的已重写 CSS 注入 `<style id="fealdhord-theme">`（位于 `style.css` 之后），并在 `<html>` 上同步 `data-color-theme="<id>"`，毫秒级热切换无需刷新页面。

### 4.3 目录热监听与删除自愈（防样式崩溃兜底）

1. **目录监听（`fsnotify`）**：监听 `<AppDataDir>/themes/` 目录变更（结合防抖合批）：
   - 修改当前激活主题的 `light.css` / `dark.css` / `manifest.json`：自动重新加载并经 Wails Event 推送到前端热更新。
   - **删除当前激活主题目录或对应 CSS 文件**：后端立即检测到目标不可用，自动将受影响的 `light_theme_id` 和/或 `dark_theme_id` 回退重置为 `"default"`，持久化偏好，推送事件通知前端立即移除坏样式并弹出提示，同时记录 `WARN` 日志。
   - 写入时复核失效主题是否仍在对应模式下使用。回退仅更新仍指向该失效主题的模式。
2. **启动与读取校验**：应用启动加载偏好或切换外观模式时，若 `light_theme_id` / `dark_theme_id` 指向的主题已不存在、清单损坏或缺少对应模式的 CSS 文件，均自动静默回退到 `"default"` 并修正持久化状态。
3. **多入口硬重置**：
   - 桌面原生菜单栏「视图 → 恢复默认主题」；
   - 命令面板「恢复默认主题」；
   - AI 切换主题后，前端弹出带「撤销（恢复上一主题）」按钮的 Toast。

---

## 5. 前端交互与主题预览系统

### 5.1 「设置 → 外观与浏览」主题管理区

遵循项目 shadcn/ui 与简洁界面约束：

- 保留原有「外观模式」（浅色 / 深色 / 跟随系统）分段控件。
- 新增**主题选择与管理区域**：
  - 顶部显示当前「浅色主题」与「深色主题」绑定状态（支持快捷 `SearchableSelect` 切换或点击卡片应用）。
  - 操作栏提供「导入主题」「打开主题文件夹」和「让 AI 设计主题」。在全局 AI 聊天的 `/` 菜单选择 `theme-designer`。
  - 主题网格提供「全部」「风格流派」「办公伪装」「自定义」分类。当前分类因删除或列表刷新而消失时，返回「全部」。
  - 主题网格卡片：
    - 封面区域：**若配置了当前模式对应的 `previewImages`，优先展示预览图**；否则使用 `preview` 4 色块渲染简洁的侧栏+正文迷你示意图。
    - 卡片信息：主题名称、简介、支持模式标识（浅色/深色）、来源标识（内置 / 自定义 / AI）、可选 `url` 外链点击图标（系统浏览器打开）。
    - 卡片操作：**预览**、应用（设为浅色 / 设为深色 / 同时应用）、**查看说明**（存在 README 时显示）、导出、删除（内置主题不可删除，支持「复制副本」或「导出」）。

### 5.2 隔离主题预览弹窗

点击主题卡片的「预览」打开大尺寸预览弹窗，**全程不修改主窗口当前主题**：

- 页面场景、组件和主题介绍使用独立的预览文档。基础样式、主题 CSS 与组件浮层均在该文档内，允许同源父层渲染且禁止预览脚本。弹窗控制留在主文档。预览内先由下拉控件处理 Escape，未消费的 Escape 关闭预览。
- 默认主题的浅色和深色预览实时应用已选个性化设置。切换至其他主题预览时清除默认主题专用属性。
- 页面场景按当前桌面平台呈现窗口栏。macOS 预览保留侧栏和内容区。代码示例使用对应浅色或深色的 `codeTheme`，高亮样式安装在预览文档中。
- 顶栏菜单与折叠侧栏按钮使用顶栏配色计算悬停、展开和按压状态。系统偏好减少透明度或提高对比度时，主题顶栏和侧栏使用不透明底色并关闭模糊。内置主题中的阅读排版遵守用户选定的正文字体，代码继续使用等宽字体。
- **弹窗顶栏**：主题名称、作者、版本、`url` 外链按钮、**浅色 / 深色预览切换**（单模式主题锁定可用侧）、一键应用按钮（设为浅色 / 设为深色 / 同时应用）。
- **预览视图标签页**：
  1. **页面场景预览**：
     - 缩微三栏布局：侧栏（导航选中态、未读计数、分类图标）+ 文章列表（未读圆点、标题、摘要、时间）+ 阅读器正文（标题、正文、引用块、链接、行内代码、代码块、AI 摘要卡片）；
     - 缩微 AI 聊天片段（用户消息、AI Markdown 回复、折叠思考条、输入框）。
  2. **组件样式预览（shadcn/ui 全家桶）**：
     - 覆盖 `frontend/src/components/ui/` 实际使用的控件与状态：`Button`（各变体与禁用态）、`Input`、`Textarea`、`SearchableSelect`、`Switch`、`Checkbox`、`Slider`、`SegmentedControl`、`Toggle` / `ToggleGroup`、`Card`、`Popover` / `HoverCard` 表面、`Progress`、`Skeleton`、`Kbd`、`Separator`、`Empty`、`Toast` 样式，以及真实可交互的焦点环（`--ring`）与滚动条。
  3. **主题介绍（当存在 `README.md` 或 `manifest.readme` 时展示）**：
     - 展示主题高清预览图（若配置了 `previewImages`，随当前浅/深色切换）；
     - 完整渲染主题的 Markdown 介绍文档，并正确解析指向主题包内 `images/` 的相对路径图片。

---

## 6. 主题导入与导出

### 6.1 导出主题

- 任意主题（含内置预设主题）支持点击「导出」，调用原生系统保存对话框导出为 `<theme-id>.zip`。
- 导出内容包含 `manifest.json`、存在的 `light.css` / `dark.css`、说明文档（若有）、`fonts/` 与 `images/` 全部文件，保持与本地目录 1:1 一致。

### 6.2 导入主题

- **`.zip` 完整主题包导入（主路径）**：
  - 兼容根目录直接包含 `manifest.json` 或包裹一层顶层文件夹的 ZIP。
  - 严格校验：防 Zip Slip 路径穿越、禁止符号链接、体积与文件数限制、`manifest.json` 与 `url` 校验、CSS 外链拦截、字体与图片扩展名白名单。
  - 暂存目录完整通过正式主题校验后才发布。覆盖期间保留原目录，发布失败时恢复原主题，启动时可恢复未完成替换留下且目标缺失的备份。
  - **重名冲突处理**：若目标 `id` 与已有自定义主题冲突，弹窗提示选择「覆盖更新」或「保留双方（自动生成新 ID）」；目标 `id` 为 `default` 或内置主题 ID 时，仅允许另存为新 ID。
- **单文件 `.css` 快捷导入（Typora 风格兼容）**：
  - 选择单个 `.css` 文件后弹出轻量表单：填写主题名称、可选链接 `url`、指定作为「浅色样式」还是「深色样式」，自动生成标准主题目录结构并校验保存。

---

## 7. AI 生成与切换主题（内置只读 Skill + 工具）

### 7.1 内置只读 Skill：`theme-designer`

- 通过 Go `embed.FS` 随应用发布，不落盘为用户可改文件，**随应用升级自动同步最新 CSS 变量字典**。
- 在「设置 → 技能」列表和聊天 `/` 斜杠菜单中展示，附「内置」标识：允许用户查看详情与启用/禁用，禁止编辑与删除。
- 内置结构：
  ```text
  theme-designer/
  ├── SKILL.md                   # 创作流程：需求/贴图分析 -> 配色设计 -> 生成校验 -> 应用预览 -> 多轮微调
  └── references/
      ├── tokens.md              # 完整 CSS 变量字典、跨平台侧栏材质说明、对比度建议
      └── examples.md            # 高质量浅色/深色主题变量配比范例
  ```

### 7.2 内置 App Tools（`theme.*` 域）

注册到 `internal/appagent/` 并纳入「设置 → 工具权限」管理：

| 工具名 | 职责 | 默认权限建议 |
| :--- | :--- | :--- |
| `theme.list` | 列出所有内置与自定义主题及当前浅/深色绑定状态 | 放行 |
| `theme.get` | 读取用于微调的清单、资源和 CSS 源码。`lightCss` 和 `darkCss` 保留主题内相对路径，可传给 `theme.save`。 | 放行 |
| `theme.save` | 创建或更新自定义主题（写入 `manifest`、`light_css`、`dark_css`、可选 `readme`），保留既有 `fonts/` 与 `images/`；执行外链校验并对核心配色对比度偏低时返回结构化提示供 AI 自修 | 按会话策略 / 放行 |
| `theme.apply` | 切换 `light_theme_id`、`dark_theme_id` 及可选外观模式 `appearance`，持久保存并推送事件实时热切换 | 按会话策略 / 放行 |
| `theme.delete` | 删除自定义主题（禁止删除内置主题；删除当前主题时自动回退 `default`） | 审批 |

> 配合全局聊天已有的**多模态图片粘贴**与 `AskUserQuestion` 工具，用户可直接贴入参考配色图/壁纸，让 AI 吸色生成浅/深双模式主题并实时换肤，不满意再继续对话微调。

---

## 8. 后端日志与分期范围

### 8.1 日志规范

`internal/theme` 关键节点按项目 `log/slog` 规范记录结构化日志（`component="theme"`）：
- `INFO`：主题加载汇总、主题切换、导入/导出完成、AI 创建/更新/删除主题。
- `WARN`：当前激活主题被删除或损坏触发自动回退 `default`、CSS 拦截外链资源、导入校验失败。
- `ERROR`：主题目录读写失败、文件系统监听初始化失败。
- `DEBUG`：`fsnotify` 防抖合批与热重载细节。

### 8.2 分期与后续预留

- **一期（当前规划范围）**：完整落地本文档全部能力（双文件明暗主题、自由 CSS + 禁外链、本地字体与图片打包、`README.md` 与 `url` 支持、删除自愈、隔离预览弹窗、ZIP/CSS 导入导出、内置只读 Skill `theme-designer` 与 `theme.*` 工具）。
- **二期预留（本期暂不做）**：Obsidian 风格的独立可多选开关 **CSS Snippets**（`snippets/*.css`），以及类似 Style Settings 的主题内参数化滑块/取色器。

---

## 9. 验收标准

- **双文件与切换**：可分别为浅色模式与深色模式绑定不同主题；切换外观模式或跟随系统明暗变化时，自动切换对应 `light.css` / `dark.css` 且零刷新生效。
- **安全与本地资产**：包含 `@import` 或 `url(https://...)` 的 CSS 被明确拒绝；打包在 `fonts/` 与 `images/` 的本地字体、预览图与 README 图片在断网环境下正常加载，且无法通过 `..` 越界访问其他文件。
- **删除自愈**：在应用运行中或关闭后手动删除当前激活主题目录，应用自动回退到 `default` 默认主题并正常显示界面。
- **预览与介绍**：预览弹窗可独立切换浅/深色查看页面场景、全套 shadcn/ui 组件、`previewImages` 预览图及完整 `README.md`，关闭预览不改变主界面当前主题；`manifest.url` 点击后通过系统浏览器打开。
- **导入导出**：内置与自定义主题导出为 `.zip` 后可完整重新导入（含字体、图片与 README）；单文件 `.css` 可正常导入并生效；同 ID 冲突可选择覆盖或另存副本。
- **AI 闭环**：在全局聊天中通过 `/theme-designer`（文字或贴图）可生成、保存并实时应用新主题，前端展示可撤销提示，且可通过后续对话微调当前主题。
