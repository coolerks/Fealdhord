# 错误与取消

状态：已评审代码契约；Phase 0 已有基础工程，涉及其余领域的规则仍待对应阶段实现。

## 1. 范围与触发条件

所有 I/O、绑定和长任务。

## 2. 签名

`AppError={code,message,retryable,operation_id?,details?}`；所有内部 I/O 首参数 context.Context。

## 3. 契约

内部包装错误保留 cause，边界映射中文消息与安全细节；cancel 是明确终态，不吞错误。完整错误矩阵见 docs/05-api/wails-bindings.md。

## 4. 校验与错误矩阵

输入错→ValidationError；认证→AuthenticationError；限流→RateLimitError；超时→Timeout；取消→Cancelled。

## 5. 良好、基础和异常案例

良好：失败回滚缓存并保留旧内容；基础：空结果成功；异常：EOF 无协议终态不能当成功。

## 6. 必需测试

取消贯穿 HTTP／模型／等待事务；错误分类可 errors.Is/As；前端不收到 secret 或原始 Go stack。

## 7. 错误与正确做法

错误：`_ = save()` 或全部返回“失败”。正确：处理、分类、记录安全诊断，并明确重试语义。

权威详细设计：[架构](../../../docs/03-architecture/backend.md)。

## Phase 0 真实依据

[基础契约](../../../docs/04-specs/bootstrap.md)记录实际服务、DTO、事件合并、测试与生成命令。生成绑定不能手改；早到乱序事件使用同一个 sequence 合并器，类型与构建测试必须采用兼容的 Vite／Vitest 版本。

## 模型工具流

整条聊天使用可取消的运行上下文。审批、提问与计划确认等用户操作只等待明确决定或调用取消。模型协议适配器负责单次模型请求的时限，并在上游仍活跃时发出超时事件。重试仅重发失败的模型请求，并复用已执行工具的结果。验证须覆盖长时间等待后的继续与取消、持续流输出及部分输出后超时的重试次数。

Chat Completions 的参数增量只是进度。适配器在完整协议终态和整批校验通过后才发布完成调用，Runtime 需等待消息成功终态并独立校验参数 Schema。任何调用损坏时，整批不产生完成调用。协议详情与限制见[统一模型契约](../../../docs/05-api/model-contract.md)。

工具准备状态由 `tool_call_start` 触发。聊天只投影临时布尔状态，部分参数留在模型适配层。工具步骤由实际执行事件记录。重试与终态丢弃临时准备状态。
