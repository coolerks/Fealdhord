# 日志与执行审计

状态：已评审代码契约；Phase 0 已有基础工程，涉及其余领域的规则仍待对应阶段实现。

## 1. 范围与触发条件

后台操作、模型、MCP、凭据或数据库记录时。

## 2. 签名

结构化字段 `level,component,operation_id,run_id?,code?,duration_ms`；级别 debug/info/warn/error。

## 3. 契约

运行日志使用 Go slog，默认 INFO。已保存的开发者模式可启用 DEBUG。所有级别均使用安全字段，工具审计和运行日志分别存储。

## 4. 校验与错误矩阵

密钥／Authorization／Cookie／secret query→必须脱敏；外部写超时→OutcomeUnknown，不能写 success。

## 5. 良好、基础和异常案例

良好：记录安全 code 和耗时；基础：普通完成 info；异常：认证失败只记服务 ID 与错误类别。

## 6. 必需测试

对嵌套 header／env／body 的日志脱敏断言；并发日志含正确 run_id；清历史不删文章。

## 7. 错误与正确做法

错误：输出整个请求结构。正确：显式白名单字段与敏感值脱敏。

权威详细设计：[架构](../../../docs/03-architecture/security.md)。

## 运行日志的启动、脱敏与落盘

- `applog.New(defaultDir, stderr)` 仅启用内存及 stderr。读取成功后调用 `Configure(dir, retentionDays, debug, revision)`，按有效配置补写启动缓冲并执行首次清理。运行期只应用更新版本的已保存偏好。
- Handler 在分发前统一清理字段和完整 URL。调用端使用实体 ID、稳定错误码及耗时，例如 `slog.WarnContext(ctx, "添加订阅抓取失败", "component", "feed", "code", code)`。避免记录 URL、原始 panic、响应或完整请求。历史 JSONL 通过应用读取或导出时再次清理结构化字段，旧文件原文可在应用外访问。
- 日志页通过 `StorageStatus()` 读初值并订阅 `applog:storage`。状态含递增 `sequence`、`state` 和 `hasGap`。偏好未加载为 `pending`，目录缺失为 `unavailable`，目录或写入故障为 `failed`，可用时为 `ready`。序列阻止较晚到达的旧事件回退状态。落盘缺口在本次进程运行内持续可见。
- 验证启动早于偏好时无目录清理，长保留期不丢文件，较旧偏好版本被忽略，stderr 与 JSONL、实时事件、历史导出均脱敏。模拟不可写目录后切换到有效目录，确认恢复状态和历史缺口同时可见。
- 历史查询和导出按日志显示使用的本地日期与分钟筛选。夏令时回拨时，同一个本地分钟的两段日志均应命中。

## 生命周期与事件分级

- 定时任务在领取、恢复和终态持久化完成后记录 `task_id` 与 `occurrence`。通知平台的 `accepted` 代表已接受请求。终态写入须确认修改了一条投递，`unknown` 与状态冲突分别记录。通知正文和收件地址只沿用既有投递存储。
- MCP 桌面操作和聊天按需连接共用实际连接日志，字段使用稳定的 `connection_id`。连接的意外结束使用 WARN，避免为已连通的复用、主动停用后的清理和应用退出重复记连接结束。
- AI 服务、模型和订阅写入记录对象 ID，钥匙串错误记录安全代码。翻译的用户取消、预算等待和可预期冲突使用 DEBUG，部分结果记录实际状态，正文批次使用 `component`、`article_id`、来源模式和耗时关联。

Chat 只读工具执行状态由 00013 持久化，使用助手消息 ID 与调用编号摘要定位。开始记录成功才读文章，终态记录失败时结束模型续轮。原始编号、工具参数及返回正文不写入活动记录。恢复事务同时关闭遗留消息与工具活动。
