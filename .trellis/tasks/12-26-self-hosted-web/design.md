# 阶段一至四设计

## 运行边界

从 main.go:45 的嵌入资源和 main.go:475 起的服务注册提取共享初始化和关闭逻辑。通过构建标签隔离 main.go:677 起的窗口、托盘和菜单。服务器启动任务无需等待 WindowRuntimeReady。桌面继续使用 internal/desktop/runtime_guard.go。

## 入口与认证

参考 [Server Build](https://v3.wails.io/guides/server-build/) 和 [Gin Services](https://v3.wails.io/guides/gin-services/)。Gin 承担认证和文件路由。Wails v3.0.0 的 application_server.go:230-237 将事件和流独立挂载，Assets.Middleware 无法覆盖全部入口。构建脚本在临时模块中为 Wails 总处理器和绑定注册安装守卫，不启用第二个监听端口。

首次打开页面不占用管理员资格。通过同目录临时文件和排他硬链接保存首个有效密码哈希，冲突请求转登录且不签发会话。数据库读取失败时禁止进入初始化流程。公网开放前建议先在可信网络完成设密，否则任何可访问者均可能抢先取得管理员权限。

公开范围限初始化、登录所需资源和最小健康检查。业务绑定按平台显式注册。使用密码哈希、HttpOnly 会话、写请求 CSRF 防护和登录限速。注销或改密要撤销会话并断开对应长连接。桌面锁定期间同样阻止受保护调用。密码保护不等于数据库加密。

## 配置与恢复

data/config/server.yaml 管理 hosts、origins。默认无自定义限制，保留同源与框架回环校验。界面阻止排除当前地址，文件原子替换。监听地址和端口通过 Wails 环境变量设置。详见[使用说明](../../../docs/04-specs/self-hosted-web.md)。

## 数据与平台

服务器数据目录独立，禁止双进程共用活动数据库。敏感凭据独立于访问规则文件，验证无系统钥匙串场景。上传下载仅使用授权资源标识。备份恢复、MCP、Skills 和主机文件访问逐项评估。结构化日志禁止记录密码、会话和正文。
