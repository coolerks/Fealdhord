# Web 访问控制

## 1. 范围与触发条件
修改 Wails 版本、路由、服务注册、凭据和平台入口时检查本契约。

## 2. 签名
POST /auth/{status,setup,login,logout,change,disable,rules} 使用 JSON。POST /files/preview 使用 OPML 原始字节，POST /files/export 下载 XML。以上请求必须携带 X-Fealdhord: 1。

## 3. 契约
status 返回 web、configured、authenticated，已登录的 Web 用户还可读 rules。登录、首次设置用 password，修改另需 current，桌面关闭保护使用 current。rules 接收嵌套的 hosts、origins 数组。修改成功返回 204。Web 会话使用 HttpOnly、SameSite=Strict Cookie，注销与改密关闭对应长连接。reader.OpenLink 在 Web 下返回经验证的 url，桌面保持原行为。

## 4. 校验与错误矩阵
错误输入 400，未认证业务请求 401，Host、Origin 或关闭 Web 密码被拒 403，重复初始化 409，上传超限 413，连续五次失败后限速 429。未注册的 Wails 方法由框架拒绝。禁止记录密码、会话、正文或密钥。

## 5. 案例
正常路径为同源登录后调用设置绑定。空白名单允许通过实际地址访问。误配按[部署说明](../../../docs/04-specs/self-hosted-web.md)恢复，原有密码继续生效。

## 6. 必需测试
运行 internal/access、internal/transfer、internal/reader 的普通与 server 标签测试。验证并发设密只有一次成功，未授权无法调用绑定或订阅事件，注销断开 WebSocket，预览不可重复提交，外链不在主机打开。

## 7. 入口约束
仅保护 Assets.Middleware 会遗漏 /wails/events 与 /wails/stream/ws。通过 scripts/build-server.sh 在总处理器前鉴权，另在注册时剔除主机方法。新增敏感服务必须审查 main.go 服务集合和 mode_server.go 方法筛选，界面隐藏不能替代后端限制。

## 阶段五服务端契约

- internal/servercli.Run 在打开业务库前解析模式。空目录返回表示维护命令已完成，禁止继续启动。命令行覆盖环境变量，再覆盖文件值。Wails 二次读取环境变量时应使用最终解析值。
- config/server.yaml 将 hosts、origins 与 server 并列。浏览器仅能修改访问规则，写回时保留监听和证书。无效端口、未知字段、多份 YAML 或 TLS 配对错误均应失败，禁止自动回退明文。
- admin reset-password、security reset-access、data migrate 必须获得 fealdhord.db.lock，避免与数据库进程并发。迁移先复制到同卷临时目录，再改名发布，禁止递归或覆盖。
- 发布前执行服务端配置及访问控制竞态测试、跨平台构建、Compose 校验和工作流语法检查。确认 TLS 健康检查、SIGTERM 退出、迁移后登录、升级前快照和未来版本拒绝。
