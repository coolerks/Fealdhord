# 自托管 Web 版与桌面密码

## 开发构建

在仓库根目录执行。构建机需要 Go、Node.js、npm、Python 3 和 POSIX shell。已安装前端依赖时可略过 npm ci。

```sh
(cd frontend && npm ci && npm run build)
./scripts/build-server.sh ./fealdhord-server
FEALDHORD_DATA_DIR=./data ./fealdhord-server
```

默认打开 http://127.0.0.1:8080 。监听地址和端口分别用 WAILS_SERVER_HOST、WAILS_SERVER_PORT 指定。Linux amd64 可用以下命令交叉构建。

```sh
GOOS=linux GOARCH=amd64 CGO_ENABLED=0 ./scripts/build-server.sh ./fealdhord-server-linux-amd64
```

运行只需生成的二进制和可写数据目录。脚本在临时模块副本中给 Wails 3.0.0 增加总入口守卫与绑定筛选，退出清理副本，不改 Go 模块缓存中的源码。只用 go build -tags server 生成的程序缺少该保护，会拒绝启动。框架升级后须复核两个接入点。

## 首次访问

**请先在可信网络设置管理员密码，再开放访问。** 首个成功提交密码的访问者取得唯一管理员权限，无初始化码。外网访问需要 HTTPS，本阶段只验证了 HTTP 回环访问，不建议直接开放公网。

桌面端默认直接使用，可在「设置 → 通用 → 安全与访问」设置密码、锁定或验证当前密码后关闭保护。Web 端同一位置可改密、退出登录和调整访问限制。Web 会话保存在内存，最长 24 小时，服务器重启或改密后重新登录。多浏览器共享同一资料库。

## 访问规则与失联恢复

数据目录默认是进程工作目录下的 data。使用独立持久化目录，禁止与桌面端共用。Web 设置和文件使用同一份 config/server.yaml。Host 包含实际端口，Origin 包含协议。默认保留浏览器同源校验和 Wails 回环保护，不要求预填 IP 或域名。

```yaml
hosts:
  - "reader.example.org:8080"
origins:
  - "http://reader.example.org:8080"
```

误配后停止服务，将该文件改为以下内容并重启。不要删除密码文件或凭据密钥。

```yaml
hosts: []
origins: []
```

config/password.hash 保存 bcrypt 哈希。config/credentials.key 和同目录的 .secret 文件需要一起保护。文件加密不防止有权读取整个目录的主机用户取得凭据。应用密码不加密 SQLite。

## 平台边界

Web 端支持阅读、订阅、刷新、OPML 上传预览与下载、文章和对话文件下载。外链由浏览器打开。AI 对话禁用主机工具与本地附件，桌面更新、主机目录访问、MCP、Skills、整库恢复等不向浏览器开放。部分共享界面仍可能显示不可用操作。Docker、内置 TLS 和发行验收留在阶段五。
