package chat

import (
	"context"
	_ "embed"
	"encoding/json"
	"strings"

	"github.com/coolerks/Fealdhord/internal/ai"
)

//go:embed openui_prompt.txt
var rawOpenUIPrompt string

func openUISystemPrompt(disableInteractive bool) string {
	prompt := strings.TrimSpace(rawOpenUIPrompt)
	if prompt == "" {
		return ""
	}
	var b strings.Builder
	b.WriteString("\n\n【生成式 UI 能力（OpenUI Lang）】\n")
	b.WriteString("结构化卡片、图表、对比矩阵、站内文章/订阅或交互表单比纯文本更清晰时，按需使用 ```openui 代码块；简单问答仍用普通 Markdown。\n")
	b.WriteString("严守下方签名表：首行 `root = Stack([...])`，每行 `变量 = 组件(位置参数...)`，跳过可选参数用 `null`，禁用 `{ ... }` 块语法、命名参数及未声明组件名。\n")
	if disableInteractive {
		// 生成目录中的交互表单示例与无人值守规则冲突。保留所有组件签名和后续校验规则。
		if before, examples, ok := strings.Cut(prompt, "\n## Examples\n"); ok {
			if _, after, ok := strings.Cut(examples, "\n## "); ok {
				prompt = before + "\n## " + after
			}
		}
		b.WriteString("当前为无人值守定时任务：如使用 ```openui，仅输出只读展示与图表组件，不要输出需要用户填写提交的表单或回发按钮。\n")
	}
	b.WriteString("\n")
	b.WriteString(prompt)
	return b.String()
}

func compactOpenUISystemPrompt(readOnly bool) string {
	compact := "\n\n【生成式 UI（OpenUI Lang 精简目录）】\n" +
		"可在 Markdown 中用 ```openui 围栏展示界面。硬性规则：首行 `root = Stack([...])`，每行 `变量 = 组件(位置参数...)`，严禁 `{ ... }` 块语法、`key=value` 命名参数或编造未列组件名（禁止 `CardHeader`/`Table`/`TextContent`/`Markdown`/`Metric`/`Article`/`Text`）。\n" +
		"可用组件：\n" +
		"- Stack(children, direction?, gap?)\n" +
		"- Grid(children, columns?, gap?)\n" +
		"- Card(children, title?, subtitle?, icon?, badge?)\n" +
		"- StatsRow(items: [{label, value, unit?, icon?, delta?}])\n" +
		"- MetricCard(label, value, unit?, delta?, deltaTone?, caption?, icon?)\n" +
		"- ArticleCard(title, articleId?, feedName?, publishedAt?, summary?, score?, url?, favorited?, unread?)\n" +
		"- ArticleList(title, items: ArticleCard[], subtitle?, icon?)\n" +
		"- FeedSubscribeCard(title, url, description?, category?, frequency?, badge?, icon?) / FeedSubscribeList(title, items: FeedSubscribeCard[], subtitle?, icon?, layout?: \"list\"|\"grid\") — 推荐订阅源时优先使用，自动展示站点图标与末尾 + 一键添加弹窗\n" +
		"- DataTable(columns: [{key, label, align?}], rows: [{...}], title?, searchable?)\n" +
		"- BarChart(data, xKey, series: [{key, label?}], title?, subtitle?, options?: {icon?, layout?, stacked?, showLegend?, height?}) / LineChart / PieChart(data: [{name, value}], title?, subtitle?, options?: {donut?, height?})\n" +
		"- Callout(title, body, tone?, icon?) / Badge(label, tone?, icon?) / MarkdownText(content)\n" +
		"- Form(name, children, title?, description?, icon?, submitLabel?, submitMessage?) / FormField(label, input) / TextInput(name, placeholder?) / SelectField(name, options, multiple?) / RadioGroup(name, options) / Button(label, action?, variant?)\n" +
		"示例：\n" +
		"root = Stack([stats, list])\n" +
		"stats = StatsRow([{label: \"今日更新\", value: 5, unit: \"篇\", icon: \"newspaper\"}])\n" +
		"list = ArticleList(\"今日新文章\", [a1])\n" +
		"a1 = ArticleCard(\"文章标题\", \"art-1\", \"来源名\", \"21:59\", \"一句话摘要\", 88)"
	if readOnly {
		compact += "\n当前为无人值守定时任务：仅生成只读展示和图表，不要生成表单或提交按钮。"
	}
	return compact
}

func selectOpenUIPrompt(inputLimit, baseTokens int, readOnly bool) string {
	// Keep room for tool results and history without starving the model of OpenUI syntax.
	available := min(inputLimit/2, inputLimit-baseTokens-inputLimit/8)
	if available <= 0 {
		return ""
	}
	full := openUISystemPrompt(readOnly)
	if ai.EstimateTokens(full) <= available {
		return full
	}
	compact := compactOpenUISystemPrompt(readOnly)
	if ai.EstimateTokens(compact) <= available {
		return compact
	}
	return ""
}

func (s *Service) generativeUIEnabled(ctx context.Context) bool {
	if s == nil || s.store == nil {
		return true
	}
	record, err := s.store.LoadPreferences(ctx)
	if err != nil {
		return true
	}
	var raw struct {
		Enabled *bool `json:"chat_generative_ui_enabled"`
	}
	if json.Unmarshal([]byte(record.JSON), &raw) != nil || raw.Enabled == nil {
		return true
	}
	return *raw.Enabled
}
