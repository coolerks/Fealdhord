package appagent

import (
	"context"

	"github.com/coolerks/Fealdhord/internal/articleai"
	"github.com/coolerks/Fealdhord/internal/assessment"
)

type assessmentJobInput struct {
	Filter   assessment.Filter `json:"filter" jsonschema:"required"`
	Mode     string            `json:"mode" jsonschema:"required,enum=missing,enum=stale,enum=failed,enum=force"`
	Expected int               `json:"expected,omitempty"`
}

func jobFilter(input assessmentJobInput) (assessment.Filter, bool) {
	f := input.Filter
	if f.State != "" || f.Task != "classification" && f.Task != "featured" {
		return f, false
	}
	switch input.Mode {
	case "missing", "stale", "failed":
		f.State = input.Mode
	case "force":
	default:
		return f, false
	}
	return f, true
}

func registerAssessmentTools(r *Registry, api *articleai.API) {
	failure := func(code string) any { return map[string]string{"error": code} }
	read := func(ctx context.Context, f assessment.Filter, kind string) any {
		if api == nil {
			return failure("StorageError")
		}
		out, err := api.AssessmentOverview(ctx, f)
		if err != nil {
			return failure(err.Error())
		}
		switch kind {
		case "items":
			return map[string]any{"items": out.Items, "counts": out.Counts, "offset": f.Offset}
		case "jobs":
			return out.Batches
		default:
			return map[string]any{"counts": out.Counts, "blocked": out.Blocked, "retryAt": out.RetryAt, "requests": out.Requests, "tokens": out.Tokens}
		}
	}
	type policyRequest struct {
		Message string             `json:"message" jsonschema:"required"`
		Current *assessment.Policy `json:"current,omitempty"`
	}
	Register(r, "article_ai.draft_policy", "根据用户对精选评分的自然语言要求生成可编辑方案，不保存或重评。message 为本次要求，current 可传上一版方案以继续修改。将要求与草案发送给精选模型并消耗预算。权重依次为相关性、质量、实用与启发、重要性、信息增量。", true, func(ctx context.Context, in policyRequest) any {
		if api == nil {
			return failure("StorageError")
		}
		p := assessment.Policy{Weights: []int{15, 30, 20, 10, 25}, MinimumScore: 75, MinimumQuality: 60}
		if in.Current != nil {
			p = *in.Current
		}
		draft, err := api.DraftPolicy(ctx, in.Message, p)
		if err != nil {
			return failure(err.Error())
		}
		return draft
	})
	const scope = "task 为 featured 或 classification。from、until 使用毫秒时间戳，feed 限定订阅，category 筛选已有分类，target 仅更新指定分类，ids 限定文章。"
	registerPlanningTool(r, "article_ai.get_overview", "查看评估覆盖率、暂停原因和小时用量。"+scope, func(ctx context.Context, f assessment.Filter) any { return read(ctx, f, "overview") })
	registerPlanningTool(r, "article_ai.list_assessments", "查询评估结果，state 可为 missing/queued/running/done/stale/failed/paused，offset 每次递增 30。"+scope, func(ctx context.Context, f assessment.Filter) any { return read(ctx, f, "items") })
	type detail struct {
		ID     string `json:"id" jsonschema:"required"`
		Task   string `json:"task" jsonschema:"required"`
		Target string `json:"target,omitempty"`
	}
	registerPlanningTool(r, "article_ai.get_assessment", "读取单篇评分分项或分类结果及理由。"+scope, func(ctx context.Context, in detail) any {
		if in.ID == "" {
			return failure("ValidationError")
		}
		return read(ctx, assessment.Filter{Task: in.Task, Target: in.Target, IDs: []string{in.ID}}, "items")
	})
	type jobs struct {
		Task string `json:"task" jsonschema:"required"`
	}
	registerPlanningTool(r, "article_ai.list_jobs", "查看指定用途最近 50 个手动任务及进度，task 为 featured 或 classification", func(ctx context.Context, in jobs) any { return read(ctx, assessment.Filter{Task: in.Task}, "jobs") })
	const job = "filter.state 留空。mode 为 missing 补全、stale 更新、failed 重试、force 强制重评。" + scope
	registerPlanningTool(r, "article_ai.preview_job", "只读预估待评估篇数，不调用模型。"+job, func(ctx context.Context, in assessmentJobInput) any {
		f, ok := jobFilter(in)
		if !ok {
			return failure("ValidationError")
		}
		if api == nil {
			return failure("StorageError")
		}
		o, err := api.AssessmentOverview(ctx, f)
		if err != nil {
			return failure(err.Error())
		}
		n := 0
		for state, count := range o.Counts {
			if state != "queued" && state != "running" && state != "paused" && (f.State == "" || f.State == state) {
				n += count
			}
		}
		return map[string]any{"expected": n, "blocked": o.Blocked, "counts": o.Counts}
	})
	Register(r, "article_ai.create_job", "创建可能消耗额度的评估任务。必须传入 preview_job 预估的 expected 篇数。"+job, true, func(ctx context.Context, in assessmentJobInput) any {
		f, ok := jobFilter(in)
		if !ok || in.Expected <= 0 {
			return failure("ValidationError")
		}
		if api == nil {
			return failure("StorageError")
		}
		batch, err := api.QueueAssessment(ctx, f, in.Expected)
		if err != nil {
			return failure(err.Error())
		}
		return map[string]string{"batch": batch}
	})
	type control struct {
		Batch  string `json:"batch" jsonschema:"required"`
		Action string `json:"action" jsonschema:"required,enum=pause,enum=resume,enum=cancel"`
	}
	Register(r, "article_ai.control_job", "暂停、恢复或取消手动评估任务的剩余项目。action 为 pause、resume、cancel", true, func(ctx context.Context, in control) any {
		if api == nil {
			return failure("StorageError")
		}
		if err := api.ControlAssessment(ctx, in.Batch, in.Action); err != nil {
			return failure(err.Error())
		}
		return map[string]bool{"ok": true}
	})
}
