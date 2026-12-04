package appagent

import (
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
	"strings"
)

const builtinThemeDesignerName = "theme-designer"

const themeDesignerSkillMD = `---
name: theme-designer
description: 为折栈（Fealdhord）设计、生成、微调并实时切换浅色与深色主题（light.css / dark.css）。当用户想要定制外观、根据描述或参考图片换肤、或调整当前主题配色与阅读排版时使用。
---

# 折栈主题设计师

你正在帮助用户为折栈（Fealdhord）创作或微调桌面端主题。

## 工作流程

1. **先了解当前状态与用户意图**
   - 如需基于现有主题修改，先调用 ` + "`theme.list`" + ` 与 ` + "`theme.get`" + ` 读取当前激活主题及可编辑的 CSS 源码。微调同一主题时保留未修改的模式、资源相对路径与清单字段，只有用户要求才改动作者、简介或主页。
   - 如果用户只说“帮我换个好看的主题”且需求较模糊，可先简短确认偏好（例如风格基调、偏浅色/深色/双模式），再动手设计。
   - 如果用户粘贴了参考图片或截图，提取其中的主色、背景色、表面层级与点缀色作为灵感。

2. **阅读完整令牌字典**
   - 首次生成 CSS 前，请使用 ` + "`read`" + ` 读取 ` + "`skill://theme-designer/references/tokens.md`" + `，确保覆盖全部关键语义 CSS 变量。
   - 如需配色结构参考，可继续读取 ` + "`skill://theme-designer/references/examples.md`" + `。

3. **编写清晰可维护的浅色与深色样式**
   - 浅色样式写入 ` + "`light_css`" + `，深色样式写入 ` + "`dark_css`" + `，均以 ` + "`:root { ... }`" + ` 声明变量（系统会根据当前浅/深外观自动切换加载对应文件，无需写 ` + "`.dark`" + ` 嵌套）。
   - **禁止使用 ` + "`@import`" + ` 或任何 ` + "`http://` / `https://` / `//` / `data:`" + ` 外部资源链接**，否则校验会被拒绝。
   - 优先通过语义 CSS 变量完成全局配色与层次调整；如需调整阅读器排版，可辅以简洁的 ` + "`.reader-html`" + ` 规则，避免破坏主窗口布局或隐藏关键按钮。
   - 保证正文对比度舒适（主背景与主文字对比度建议 ≥ 7:1，主按钮与按钮文字 ≥ 4.5:1）。

4. **保存、自检并实时切换**
   - 调用 ` + "`theme.save`" + ` 保存主题，传入 ` + "`id`" + `、` + "`name`" + `、` + "`description`" + ` 以及主题已有或新增的 ` + "`light_css`" + ` / ` + "`dark_css`" + `。更新时原样传回已有的 ` + "`description`" + ` 和 ` + "`url`" + `，作者留空可保留原值。可用 ` + "`light_code_theme`" + ` / ` + "`dark_code_theme`" + ` 指定代码高亮，用 ` + "`readme`" + ` 更新介绍。
   - 若 ` + "`theme.save`" + ` 返回了对比度 ` + "`warnings`" + `，请主动微调对应色值并重新保存，直到消除可读性问题。
   - 调用 ` + "`theme.apply`" + ` 立即切换生效（如用户当前在浅色模式但只生成了深色主题，可一并传入 ` + "`appearance: \"dark\"`" + `）。

5. **向用户简洁汇报并引导微调**
   - 说明新建/更新的主题名称、核心色板思路及生效模式；
   - 告知用户如果不满意可直接点击提示条的「撤销」，或继续用自然语言微调（例如“侧栏再浅一点”“主色换成墨绿”）。
`

const themeDesignerTokensMD = `# 折栈 CSS 变量字典

浅色模式文件为 ` + "`light.css`" + `，深色模式文件为 ` + "`dark.css`" + `，两者均直接在 ` + "`:root { ... }`" + ` 中覆写以下变量。

## 1. 基础界面与组件色板（shadcn/ui 全局生效）

- ` + "`--background`" + `：主工作区与页面底色
- ` + "`--foreground`" + `：主文字颜色
- ` + "`--card`" + ` / ` + "`--card-foreground`" + `：卡片、设置项分组容器底色与文字
- ` + "`--popover`" + ` / ` + "`--popover-foreground`" + `：下拉菜单、弹出层、HoverCard 底色与文字
- ` + "`--muted`" + ` / ` + "`--muted-foreground`" + `：次级底色（输入框/标签/次级容器）与辅助说明文字
- ` + "`--border`" + `：全局分隔线与组件边框
- ` + "`--input`" + `：表单输入框边框色
- ` + "`--accent`" + ` / ` + "`--accent-foreground`" + `：悬停高亮底色与文字
- ` + "`--primary`" + ` / ` + "`--primary-foreground`" + `：主强调色（主按钮、激活态、重点图标）与主按钮文字
- ` + "`--secondary`" + ` / ` + "`--secondary-foreground`" + `：次级按钮底色与文字
- ` + "`--destructive`" + `：危险/删除/错误提示色
- ` + "`--ring`" + `：键盘焦点外环颜色
- ` + "`--radius`" + `：全局基础圆角（默认 ` + "`0.6rem`" + `）
- ` + "`--scrollbar-thumb`" + `：滚动条滑块颜色

## 2. 顶部菜单栏、侧栏与跨平台壳层

非默认主题可定制三端侧栏，以及 Windows 和 Linux 的应用顶栏。系统减少透明度或提高对比度时，应用为顶栏和侧栏使用实色并关闭模糊。

- ` + "`--titlebar-bg`" + ` / ` + "`--titlebar-foreground`" + ` / ` + "`--titlebar-border`" + ` / ` + "`--titlebar-backdrop`" + `：Windows / Linux 顶部菜单栏背景、文字、底边线与可选毛玻璃滤镜
- ` + "`--titlebar-window-control-foreground`" + `：窗口按钮图标色。窗口按钮有独立底色时设置该变量，菜单文字仍使用顶栏前景色
- ` + "`--sidebar`" + `：左侧栏底色或渐变（三端通用）
- ` + "`--sidebar-foreground`" + ` / ` + "`--sidebar-muted-foreground`" + `：侧栏主文字与图标/计数颜色
- ` + "`--sidebar-accent`" + ` / ` + "`--sidebar-accent-foreground`" + `：侧栏高亮与选中态底色及文字
- ` + "`--sidebar-border`" + ` / ` + "`--sidebar-border-width`" + ` / ` + "`--sidebar-border-style`" + ` / ` + "`--sidebar-backdrop`" + `：侧栏边线与可选毛玻璃
- ` + "`--theme-sidebar-hover`" + ` / ` + "`--theme-sidebar-selection`" + ` / ` + "`--theme-sidebar-press`" + `：侧栏悬停、选中与按压态
- ` + "`--glass-highlight`" + `：顶部高光色

## 3. 形状、字体与阴影设计令牌

不要只改颜色！通过以下变量与组件选择器重塑整套 UI 风格：

- 圆角：` + "`--theme-radius-sm`" + `、` + "`--theme-radius-md`" + `、` + "`--theme-radius-lg`" + `、` + "`--theme-radius-xl`" + `、` + "`--card-radius`" + `、` + "`--nav-radius`" + `、` + "`--segmented-radius`" + `、` + "`--segmented-item-radius`" + `
- 字体：` + "`--font-sans`" + `、` + "`--font-display`" + `（标题/刊头）、` + "`--font-serif`" + `、` + "`--font-mono`" + `
- 卡片阴影：` + "`--card-shadow`" + `
- 常用组件选择器：` + "`.application-menu`" + `、` + "`.glass-sidebar`" + `、` + "`.nav-selected-surface`" + `、` + "`.workspace-toolbar`" + `、` + "`.article-card`" + `、` + "`.article-row`" + `、` + "`.reader-pane`" + `、` + "`.reader-prose`" + `、` + "`[data-slot=button]`" + `、` + "`[data-slot=input]`" + `、` + "`[data-slot=switch]`" + `、` + "`[data-slot=checkbox]`" + `、` + "`[data-slot=segmented-control]`" + `、` + "`[data-slot=dialog-content]`" + `、` + "`[data-slot=popover-content]`" + `

## 4. 阅读器与信息状态

阅读器把用户选定的字体放在 ` + "`--reader-font-override`" + ` 上。定制文章标题或正文的字体时保留该变量的优先级，例如 ` + "`font-family: var(--reader-font-override, var(--font-display))`" + `。

- ` + "`--reader-background`" + `：文章阅读面板底色（可与 ` + "`--background`" + ` 保持一致或略微柔和）
- ` + "`--unread-indicator`" + `：未读圆点指示色

## 4. 推荐配套代码高亮主题（可选 ` + "`code_theme`" + `）

当用户将代码高亮设为「跟随应用（app）」时自动生效，常见可选值：
- 浅色：` + "`github`" + `、` + "`atom-one-light`" + `、` + "`stackoverflow-light`" + `、` + "`rose-pine-dawn`" + `、` + "`tokyo-night-light`" + `、` + "`grayscale`" + `、` + "`base16/atelier-plateau-light`" + `、` + "`base16/atelier-forest-light`" + `、` + "`base16/atelier-dune-light`" + `
- 深色：` + "`atom-one-dark`" + `、` + "`nord`" + `、` + "`rose-pine`" + `、` + "`tokyo-night-dark`" + `、` + "`ir-black`" + `、` + "`base16/atelier-plateau`" + `、` + "`base16/atelier-forest`" + `、` + "`base16/atelier-dune`" + `

## 5. 安全约束

- 严禁使用 ` + "`@import`" + `。
- 严禁在 ` + "`url(...)`" + ` 中使用 ` + "`http://`" + `、` + "`https://`" + `、` + "`//`" + ` 或 ` + "`data:`" + `。
`

const themeDesignerExamplesMD = `# 折栈主题编写范例

## 范例 1：浅色暖纸（light.css）

` + "```css" + `
:root {
  --background: #f8f4ec;
  --foreground: #2c251e;
  --card: #fdfaf4;
  --card-foreground: #2c251e;
  --popover: #fbf7ef;
  --popover-foreground: #2c251e;
  --muted: #eee7da;
  --muted-foreground: #736657;
  --border: #e2d8c7;
  --input: #d6cab6;
  --accent: #e7decb;
  --accent-foreground: #2c251e;
  --primary: #8b5a3c;
  --primary-foreground: #fdfaf4;
  --secondary: #eae1d1;
  --secondary-foreground: #2c251e;
  --unread-indicator: #b5693c;
  --destructive: #b83e35;
  --ring: #a47a5d;
  --sidebar: #f1eadc;
  --sidebar-foreground: #332a22;
  --sidebar-accent: rgba(92, 65, 42, .09);
  --sidebar-accent-foreground: #2c251e;
  --sidebar-border: rgba(92, 65, 42, .10);
  --sidebar-muted-foreground: #6d5f4f;
  --reader-background: #faf6ee;
  --glass-highlight: #fffdf8;
}
` + "```" + `

## 范例 2：深色暖炭（dark.css）

` + "```css" + `
:root {
  --background: #1d1a17;
  --foreground: #e8e0d5;
  --card: #25211d;
  --card-foreground: #e8e0d5;
  --popover: #2b2621;
  --popover-foreground: #e8e0d5;
  --muted: #2a2520;
  --muted-foreground: #a89d8e;
  --border: #3a332b;
  --input: #4b4238;
  --accent: #383028;
  --accent-foreground: #f2ebe1;
  --primary: #d49b72;
  --primary-foreground: #1d1a17;
  --secondary: #352e27;
  --secondary-foreground: #ede5da;
  --unread-indicator: #d99d6c;
  --destructive: #f08c82;
  --ring: #b88a68;
  --sidebar: #171411;
  --sidebar-foreground: #e4dcd1;
  --sidebar-accent: rgba(232, 224, 213, .09);
  --sidebar-accent-foreground: #f4ede4;
  --sidebar-border: rgba(232, 224, 213, .07);
  --sidebar-muted-foreground: #a49888;
  --reader-background: #201c18;
  --glass-highlight: #6b5f52;
}
` + "```" + `
`

const builtinHighlightReviewName = "weekly-highlight-review"

const highlightReviewSkillMD = `---
name: weekly-highlight-review
description: 根据用户本周在折栈中保存的文章高亮与批注，提炼核心主题、关键洞见与延伸思考，生成结构化回顾。
tools:
  - highlight.list
  - article.get
---

# 每周高亮回顾

当用户希望整理或回顾近期的阅读高亮、批注和笔记时，按以下步骤执行：

1. 调用 ` + "`highlight.list`" + `（可传 ` + "`since_days: 7`" + ` 或按用户指定天数/关键词）获取用户保存的高亮与批注。高亮和批注代表用户主动筛选的高可信度信号。
2. 按主题或文章来源对高亮进行聚类，优先保留用户的个人批注观点。
3. 输出结构化回顾，包含：
   - **本周关注主题**（2–4 个核心脉络）
   - **精选摘录与思考**（引用原文与用户批注，注明文章标题与链接）
   - **可继续探索的问题**（1–3 个延伸方向）
4. 如需补充某条高亮的上下文，再按需调用 ` + "`article.get`" + ` 读取对应文章。
`

func builtinSkillTemplates() []Skill {
	out := []Skill{}
	if parsed, err := parseSkill(themeDesignerSkillMD, true); err == nil {
		parsed.Builtin = true
		parsed.Icon = "palette"
		parsed.Color = "#8b5a3c"
		parsed.Resources = []SkillResource{
			{Path: "references/tokens.md", Text: themeDesignerTokensMD, Size: int64(len(themeDesignerTokensMD))},
			{Path: "references/examples.md", Text: themeDesignerExamplesMD, Size: int64(len(themeDesignerExamplesMD))},
		}
		out = append(out, parsed)
	}
	if review, err := parseSkill(highlightReviewSkillMD, true); err == nil {
		review.Builtin = true
		review.Icon = "highlighter"
		review.Color = "#d97706"
		out = append(out, review)
	}
	return out
}

func isBuiltinSkillName(name string) bool {
	trimmed := strings.TrimSpace(name)
	return trimmed == builtinThemeDesignerName || trimmed == builtinHighlightReviewName
}

func (a *Platform) builtinSkillStates() map[string]bool {
	states := make(map[string]bool)
	if a.dir == "" {
		return states
	}
	data, err := os.ReadFile(filepath.Join(a.dir, "builtin-skills-state.json"))
	if err != nil {
		return states
	}
	_ = json.Unmarshal(data, &states)
	return states
}

func (a *Platform) saveBuiltinSkillState(name string, enabled bool) error {
	if a.dir == "" {
		return errors.New("StorageError")
	}
	states := a.builtinSkillStates()
	states[name] = enabled
	data, err := json.Marshal(states)
	if err != nil {
		return errors.New("StorageError")
	}
	if err := atomicFile(a.dir, "builtin-skills-state.json", data); err != nil {
		return errors.New("StorageError")
	}
	return nil
}

func (a *Platform) builtinSkills() []Skill {
	templates := builtinSkillTemplates()
	if len(templates) == 0 {
		return nil
	}
	states := a.builtinSkillStates()
	out := make([]Skill, 0, len(templates))
	for _, item := range templates {
		if enabled, ok := states[item.Name]; ok {
			item.Enabled = enabled
		}
		out = append(out, item)
	}
	return out
}

func (a *Platform) builtinSkillByName(name string) (Skill, bool) {
	for _, item := range a.builtinSkills() {
		if item.Name == name {
			return item, true
		}
	}
	return Skill{}, false
}
