# AI 功能代码审查

首次审查日期 2026-12-01，源码基线 `433b22b1e6be`。范围包括全局和内嵌聊天、模型配置与协议、工具与计划审批、Skill、MCP 客户端和服务端、定时任务、文章摘要、翻译、自动分类和精选。问题证据使用审查时的源码位置，修复状态记录在各项下。

共记录 10 项问题，2 项 P1 和 8 项 P2 均已修复。P1 涉及应用退出或明确承诺的审批边界失效。P2 涉及特定操作、配置或故障下的内容丢失、错误状态、凭据传输或功能不可用。

## P1

### AI-01 定时 AI 任务在首个模型请求前使应用退出

已修复。会话工具与本轮追加工具独立保存，首轮请求和目录刷新共用合并与过滤路径。回归覆盖带生产工具注册的定时轮次、工具调用及续轮回复落盘。

`RunScheduledTurn` 打开 `DisableInteractiveTools`，`Send` 随即移除 `ConfirmPlan` 等交互工具。后面的 `additionalTools := tools[len(toolSession.Tools):]` 仍用过滤前的长度截取过滤后的切片。生产工具注册始终包含 `ConfirmPlan`，所以即使用户未配置通知或 MCP，只要定时任务通过模型配置等前置检查，也会触发越界。定时执行位于后台 goroutine，panic 向外传播并结束桌面进程，当前任务来不及写入终态。

临时 SQLite 与真实工具注册器已复现 `slice bounds out of range [49:48]`，未发出模型请求。现有聊天侧定时测试只检查过滤函数。

证据：[后台定时调用 chat/scheduled.go:108](../../internal/chat/scheduled.go) · [先过滤 chat/service.go:614](../../internal/chat/service.go) · [越界截取 chat/service.go:646](../../internal/chat/service.go) · [正式接线 main.go:343](../../main.go) · [调度 goroutine notification/service.go:143](../../internal/notification/service.go)

### AI-02 计划获批前仍可保存或应用主题并发送通知

已修复。通过独立的计划阶段工具标记控制模型目录，只有用户批准后才启用常规工具。回归覆盖直接目录的批准与拒绝，以及压缩目录对执行操作的拦截和获批后的工具发现。

`/plan` 以 `RequiresApproval=false` 选取规划阶段工具，但该标记表示普通会话是否默认要求审批。保存主题、应用主题和发送通知都注册成默认免审批。它们仍进入规划目录，默认审批模式下也会直接执行。结果是用户还未确认计划，主题已经写入或应用，通知也可进入外部投递队列。目录压缩通过被选中的原工具继续调用，同样保留这些操作。

证据：[计划目录 chat/service.go:631](../../internal/chat/service.go) · [工具授权 appagent/tools.go:231](../../internal/appagent/tools.go) · [主题写入与应用 appagent/theme_tools.go:47](../../internal/appagent/theme_tools.go) · [发送通知 appagent/notification_tools.go:33](../../internal/appagent/notification_tools.go) · [通知入队 notification/tasks.go:339](../../internal/notification/tasks.go)

## P2

### AI-03 聊天显示引导发送成功，内容仍可能丢失

已修复。后端等到有后续轮次接收引导才确认成功。未接收时前端保留原草稿或待发项。回归覆盖最后一轮和回复结束事件先到达的情况。

`Steer` 只检查会话是否在 `active` 中，写入内存队列即返回成功。模型运行到最后一个允许的轮次时，正常结束分支跳过引导队列；在其他轮次，最后一次检查引导和聊天清除活动状态之间也存在空窗。此时后端接受的引导既不会进入后续模型请求，也不会写入回复记录。前端收到成功后会清除相应草稿或移除排队条目。

证据：[接受引导 chat/service.go:718](../../internal/chat/service.go) · [正常结束 agentrun/stream.go:121](../../internal/agentrun/stream.go) · [清除活动轮次 chat/service.go:1046](../../internal/chat/service.go) · [前端清稿 ChatDialog.tsx:385](../../frontend/src/features/chat/ChatDialog.tsx)

### AI-04 中途引导的新文件或目录只有路径，读取工具缺少授权

已修复。后续轮次取得已提交的附件只读授权，回复过程保留附件路径。回归使用工作区之外的临时文件验证实际工具读取。

前端把文件和目录随引导提交。常规发送会把 `prepareAttachments` 返回的授权路径加入工作区，引导则丢弃这些路径，只把“可通过 read 工具只读查看”的文字加进模型输入。如果文件在会话工作区和原有附件范围之外，模型接到引导后仍会收到 `PathNotAllowed`，也无法从该引导的本地记录中找回附件。图片内容块走独立通道。

证据：[引导附件 ChatDialog.tsx:849](../../frontend/src/features/chat/ChatDialog.tsx) · [丢弃授权 chat/service.go:724](../../internal/chat/service.go) · [路径和提示的两个返回值 chat/attachments.go:216](../../internal/chat/attachments.go) · [读取检查 appagent/local_tools.go:81](../../internal/appagent/local_tools.go)

### AI-05 聊天终态保存失败后，会话持续被判为运行中

已修复。写盘失败后释放运行状态，界面读取时显示存储错误，下次发送前补写失败终态。回归使用 SQLite 写入故障验证可归档、恢复和继续发送。

`FinishChatMessage` 出错时，运行已经结束，内存中的回复也会显示 `StorageError`，但 `active` 仍保留该轮次。再次发送、归档或删除因此持续返回 `Conflict`。停止按钮只取消已经结束的上下文，手动重试队列也无法释放会话。应用重启时会恢复数据库中的未结束状态。

证据：[保存终态 chat/service.go:1048](../../internal/chat/service.go) · [内存中的失败状态 chat/service.go:363](../../internal/chat/service.go) · [再次发送 chat/service.go:395](../../internal/chat/service.go) · [归档和删除 chat/conversations.go:73](../../internal/chat/conversations.go) · [重启恢复 database/queries/chat.sql:99](../../internal/database/queries/chat.sql)

### AI-06 定时结果可能取到同会话的另一条回复

已修复。定时执行只等待启动时取得的运行对象，取消亦只影响该次运行。回归覆盖同一会话的人工追问紧接定时回复完成。

聊天启动接口只返回错误，定时执行随后按会话 ID 重新查找当前运行。如果自己的轮次已经结束且同一会话已有下一轮（例如用户追问或聊天队列继续发送），这里可能等待下一轮并读取它的消息；找不到活动轮次时则回退到会话最新的助手消息。任务会把取到的文本当成本次结果，在开启通知时可能投递给任务的接收目标。

证据：[定时运行按会话重查 chat/scheduled.go:108](../../internal/chat/scheduled.go) · [最新助手消息回退 chat/scheduled.go:138](../../internal/chat/scheduled.go) · [输出与投递 notification/tasks.go:215](../../internal/notification/tasks.go)

### AI-07 无人值守定时任务仍可能等待原生文件对话框

已修复。工具明确声明是否等待桌面交互，定时任务的首轮和工具刷新均排除原生文件选择器、提问和计划确认。

定时工具过滤仅排除 `AskUserQuestion` 和 `ConfirmPlan`，仍提供需要用户选择路径的 OPML 预览和导出。定时轮次使用绕过审批模式，原生文件选择会在工具返回前同步等待。定时工作器串行等待每项任务完成，因此后台任务遇到这类操作时，随后到期的任务也会被延迟。

证据：[过滤规则 chat/scheduled.go:33](../../internal/chat/scheduled.go) · [OPML 工具 appagent/app_tools.go:377](../../internal/appagent/app_tools.go) · [原生选择器 main.go:236](../../main.go) · [串行调度 notification/tasks.go:143](../../internal/notification/tasks.go)

### AI-08 AI 摘要翻译会将空译文保存为成功并重复复用

已修复。完整性校验覆盖 AI 响应和旧缓存，已有译文保留，缺失字段重新进入补译候选。回归覆盖空对象、缺漏、截断和错误的同语种结果。

标题或摘要有内容时，模型只返回 `{}` 或漏掉必需译文字段，也能通过 JSON 解码并以 `completed` 落库。随后同一原文的普通请求会复用这条记录。缺失译文的缓存校验目前只适用于 `mt:` 厂商记录。已用模拟模型和临时 SQLite 复现：两次调用都得到空的 `completed`，模型实际只调用一次。

证据：[缓存复用 translation/service.go:408](../../internal/translation/service.go) · [完成记录 translation/service.go:609](../../internal/translation/service.go) · [缓存校验只覆盖 MT translation/summary_api.go:14](../../internal/translation/summary_api.go)

### AI-09 MCP 自定义认证头可通过公网 HTTP 明文发送

已修复。Bearer 与非空自定义请求头共用 HTTPS 校验，保留回环和私有 IP 的既有 HTTP 配置。回归只测试传输配置，未发送凭据。

客户端配置将自定义请求头当作凭据保存，传输层却只按少数固定头名称和 Bearer 决定是否拒绝公网 HTTP。使用服务商专有头名的令牌不会触发同一校验，连接握手会明文发送该值。该问题的触发条件是用户为公网 MCP 配置 HTTP 地址和未列入检查的认证头。审查仅核对代码，未连接外部服务。

证据：[请求头配置 MCPClientEditor.tsx:155](../../frontend/src/features/settings/MCPClientEditor.tsx) · [请求头凭据解析 appagent/client.go:255](../../internal/appagent/client.go) · [HTTP 门槛 appagent/client_transport.go:47](../../internal/appagent/client_transport.go) · [写入请求头 appagent/client_transport.go:26](../../internal/appagent/client_transport.go)

### AI-10 自动分类和精选忽略已配置的模型输入与输出上限

已修复。分类与精选使用模型预算，类别分组共享有界文章预览。回归覆盖小窗口、较低输出额度、分类覆盖完整及必需内容超限。

评估服务收到解析后的模型配置，却只传入模型名称，按固定 16 个分类分组，并始终请求最多 4096 个输出 token。请求不进行模型预算校验。输出上限小于 4096 的服务可能直接拒绝，正文或分类说明较长时也可能超过模型的输入上限。失败前已占用一次评估预算，后台会按异常退避。

证据：[固定分组 articleai/service.go:228](../../internal/articleai/service.go) · [固定请求上限与预算预留 articleai/service.go:288](../../internal/articleai/service.go) · [协议传递上限 ai/chat.go:164](../../internal/ai/chat.go) · [后台失败处理 articleai/worker.go:33](../../internal/articleai/worker.go)

## 首次审查验证记录

- 临时探针复现 AI-01 和 AI-08，使用临时 SQLite 和模拟配置，未访问真实模型。其余问题按代码分支和调用链核对。
- 前端 `npm run typecheck` 通过。聊天和文章 AI 共 17 个 Vitest 文件、54 项测试通过。
- 后端 9 个相关包的 `go vet` 通过。7 个包的 `go test` 通过（命中 Go 测试缓存）；`appagent` 和 `notification` 的全包测试因当前沙盒无法绑定回环端口而中止。独立的主题、内置主题 Skill 和计划确认定向测试通过。
- 通知定时测试另行运行，`TestScheduledRunRecoveryAndDigestBoundaries` 仍未收到期望的本机通知，与已有交接记录一致。相关测试夹具沿用旧提醒类型，基线失败与 AI-01 的崩溃是两个现象。
- 未执行桌面端到端测试、真实模型调用或外部通知投递。
