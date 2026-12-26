# 设计草案

## 运行边界

从 main.go:45 的嵌入资源和 main.go:475 起的服务注册提取共享初始化和关闭逻辑。通过构建标签隔离 main.go:677 起的窗口、托盘和菜单。服务器启动任务无需等待 WindowRuntimeReady。桌面继续使用 internal/desktop/runtime_guard.go。

## 入口与认证

参考 [Server Build](https://v3.wails.io/guides/server-build/) 和 [Gin Services](https://v3.wails.io/guides/gin-services/)。Gin 承担认证和文件路由。Wails v3.0.0 的 application_server.go:230-237 将事件和流独立挂载，Assets.Middleware 无法覆盖全部入口。先验证能否统一拦截，否则评估进程内前置 HTTP 处理器和隔离的内部监听，验证无旁路后才允许外部访问。

公开范围限初始化、登录所需资源和最小健康检查。业务绑定按平台显式注册。使用密码哈希、HttpOnly 会话、写请求 CSRF 防护和登录限速。注销或改密要撤销会话并断开对应长连接。桌面锁定期间同样阻止受保护调用。密码保护不等于数据库加密。

## 配置与恢复

建议 data/config/server.yaml 统一持久化监听、TLS 和访问规则。默认无自定义白名单，保留同源和框架回环保护。Host 限制请求目标，Origin 校验来源，两者分别验证。保存前预警当前地址被排除，原子写入并保留上次有效配置。配置错误明确报告，不静默放宽权限。建议命令行优先于环境变量、文件及默认值，界面标注覆盖来源。

## 数据与平台

服务器数据目录独立，禁止双进程共用活动数据库。敏感凭据独立于访问规则文件，验证无系统钥匙串场景。上传下载仅使用授权资源标识。备份恢复、MCP、Skills 和主机文件访问逐项评估。结构化日志禁止记录密码、初始化码、会话和正文。
