package appagent

import (
	"context"
	"time"

	"github.com/coolerks/Fealdhord/internal/notification"
)

type taskVersion struct {
	ID       string `json:"id" jsonschema:"required"`
	Revision int64  `json:"revision" jsonschema:"required"`
}
type notificationInput struct {
	Channels []string             `json:"channels" jsonschema:"required"`
	Message  notification.Message `json:"message" jsonschema:"required"`
}

func notificationResult(data any, err error) any {
	if err != nil {
		return map[string]any{"ok": false, "error": err.Error()}
	}
	return map[string]any{"ok": true, "data": data}
}

func registerNotificationTools(r *Registry, service *notification.Service) {
	registerPlanningTool(r, "notification.channel.list", "列出保存的通知渠道和启用、测试状态（含内置应用内通知中心，供规则与定时任务选择；notification.send 仅支持外部渠道）", func(ctx context.Context, _ empty) any {
		return notificationResult(service.ListChannels(ctx))
	})
	registerPlanningTool(r, "notification.rule.list", "查看文章推送规则和范围", func(ctx context.Context, _ empty) any {
		return notificationResult(service.ListRules(ctx))
	})
	Register(r, "notification.send", "向用户选择且测试过的外部通知渠道发送消息（不包含内置通知中心）", false, func(ctx context.Context, input notificationInput) any {
		return notificationResult(nil, service.Send(ctx, input.Channels, input.Message))
	})
	registerPlanningTool(r, "schedule.list", "列出 AI 定时任务及当前本机时间；next_at 是 Unix 毫秒", func(ctx context.Context, _ empty) any {
		tasks, err := service.ListTasks(ctx)
		return notificationResult(map[string]any{"tasks": tasks, "local_time": time.Now().Format(time.RFC3339)}, err)
	})
	registerPlanningTool(r, "schedule.get", "读取定时任务详情与版本", func(ctx context.Context, input id) any {
		return notificationResult(service.GetTask(ctx, input.ID))
	})
	Register(r, "schedule.create", "创建 AI 对话定时任务，id 留空，enabled=true。到点后由 AI 助手以绕过审批模式执行 text 中的完整指令。conversation_mode 可选 same（默认，同一会话）或 new（每次新建会话）；可指定 model_id、reasoning_effort、group_id（可选绑定分组）。calendar 接受 once、daily、weekly，明确 IANA 时区；once_at 用 RFC3339，周日起算 0。创建前必须先向用户反问确认：1）需求与执行指令；2）是否需要在任务完成后发送通知（notify_enabled）；若用户需要通知，先调用 notification.channel.list 检查可用渠道并让用户选择一个或多个 channels，若当前无已启用且已验证的通知渠道，必须明确提示用户前往「设置 → 通知」配置，或暂以应用内通知接收。创建需确认", true, func(ctx context.Context, task notification.Task) any {
		if task.ID != "" || task.Revision != 0 {
			return map[string]any{"ok": false, "error": "创建任务时不能指定 ID 或版本"}
		}
		task.Enabled = true
		return notificationResult(service.SaveTask(ctx, task))
	})
	Register(r, "schedule.update", "按已有 ID 和 revision 修改 AI 定时任务，提交完整配置（含指令 text、conversation_mode、model_id、reasoning_effort、group_id、notify_enabled 与 channels），需确认", true, func(ctx context.Context, task notification.Task) any {
		if task.ID == "" || task.Revision <= 0 {
			return map[string]any{"ok": false, "error": "修改任务时需要任务 ID 和版本"}
		}
		return notificationResult(service.SaveTask(ctx, task))
	})
	Register(r, "schedule.pause", "暂停定时任务，需确认", true, func(ctx context.Context, input taskVersion) any {
		return notificationResult(service.SetTaskEnabled(ctx, input.ID, input.Revision, false))
	})
	Register(r, "schedule.resume", "恢复定时任务，需确认", true, func(ctx context.Context, input taskVersion) any {
		return notificationResult(service.SetTaskEnabled(ctx, input.ID, input.Revision, true))
	})
	Register(r, "schedule.delete", "删除定时任务，需确认", true, func(ctx context.Context, input taskVersion) any {
		return notificationResult(nil, service.DeleteTask(ctx, input.ID, input.Revision))
	})
}
