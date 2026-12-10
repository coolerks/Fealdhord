package chat

import (
	"context"
	_ "embed"
	"encoding/json"
	"strings"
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
	b.WriteString("当可视化图表、结构化卡片、对比矩阵、站内文章/订阅卡片或交互表单比纯文本更清晰时，可在 Markdown 回复中按需使用 ```openui 代码块渲染交互式界面；简单问答请继续使用普通 Markdown，不要强行使用。\n")
	b.WriteString("图标参数 `icon` 支持任意标准 Lucide 图标名（kebab-case，如 `sparkles`、`book-open`、`trending-up`、`bar-chart-3`、`check-circle-2`、`clock`、`star`、`filter`）。\n")
	if disableInteractive {
		b.WriteString("当前为无人值守定时任务：如使用 ```openui，仅输出只读展示与图表组件，不要输出需要用户填写提交的表单或回发按钮。\n")
	}
	b.WriteString("\n")
	b.WriteString(prompt)
	return b.String()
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
