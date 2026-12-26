# 自托管 Web 版与桌面密码

## 开发构建

在仓库根目录执行。构建机需要 Go、Node.js、npm、Python 3 和 POSIX shell。已安装前端依赖时可略过 npm ci。

```sh
(cd frontend && npm ci && npm run build)
./scripts/build-server.sh ./fealdhord-server
FEALDHORD_DATA_DIR=./data ./fealdhord-server
```

默认打开 http://127.0.0.1:8080 。监听地址和端口分别用 WAILS_SERVER_HOST、WAILS_SERVER_PORT 指定。批量构建输出到 bin/server，覆盖 Linux、macOS 的 amd64 / arm64 和 Windows amd64。

```sh
./scripts/build-server.sh --all
```

运行只需生成的二进制和可写数据目录。脚本在临时模块副本中给 Wails 3.0.0 增加总入口守卫与绑定筛选，退出清理副本，不改 Go 模块缓存中的源码。只用 go build -tags server 生成的程序缺少该保护，会拒绝启动。框架升级后须复核两个接入点。

## 首次访问

**请先在可信网络设置管理员密码，再开放访问。** 首个成功提交密码的访问者取得唯一管理员权限，无初始化码。外网访问需要 HTTPS，请配置有效证书后再对外监听。

桌面端默认直接使用，可在「设置 → 通用 → 安全与访问」设置密码、锁定或验证当前密码后关闭保护。Web 端同一位置可改密、退出登录和调整访问限制。Web 会话保存在内存，最长 24 小时，服务器重启或改密后重新登录。多浏览器共享同一资料库。

## 访问规则与失联恢复

数据目录默认是进程工作目录下的 data。使用独立持久化目录，禁止与桌面端共用。Web 设置和文件使用同一份 config/server.yaml。Host 包含实际端口，Origin 包含协议。默认保留浏览器同源校验和 Wails 回环保护，不要求预填 IP 或域名。

```yaml
hosts:
  - "reader.example.org:8080"
origins:
  - "http://reader.example.org:8080"
```

误配后停止服务，将该文件中的访问规则改为以下内容，保留 server 段并重启。不要删除密码文件或凭据密钥。

```yaml
hosts: []
origins: []
```

config/password.hash 保存 bcrypt 哈希。config/credentials.key 和同目录的 .secret 文件需要一起保护。文件加密不防止有权读取整个目录的主机用户取得凭据。应用密码不加密 SQLite。

## 平台边界

Web 端支持阅读、订阅、刷新、OPML 上传预览与下载、文章和对话文件下载。外链由浏览器打开。AI 对话禁用主机工具与本地附件，桌面更新、主机目录访问、MCP、Skills、整库恢复等不向浏览器开放。部分共享界面仍可能显示不可用操作。

## 启动与 HTTPS

命令行优先于环境变量，环境变量优先于文件，未设置时使用默认值。

| 参数 | 环境变量 | config/server.yaml | 默认 |
| --- | --- | --- | --- |
| --data-dir | FEALDHORD_DATA_DIR | 由此目录定位文件 | ./data |
| --host | WAILS_SERVER_HOST | server.host | 127.0.0.1 |
| --port | WAILS_SERVER_PORT | server.port | 8080 |
| --tls-cert | FEALDHORD_TLS_CERT | server.tls.cert_file | 空 |
| --tls-key | FEALDHORD_TLS_KEY | server.tls.key_file | 空 |

在已有 hosts、origins 同级添加以下配置。建议使用绝对路径，证书文件由部署者提供并续期。通过参数或环境变量指定任一证书路径即启用 HTTPS。缺少配对文件或证书不匹配时拒绝启动。网页保存访问规则会保留 server。手动编辑后重启生效。仅重置访问限制时请保留 server 段。

```yaml
server:
  host: 0.0.0.0
  port: 8443
  tls:
    enabled: true
    cert_file: /certs/fullchain.pem
    key_file: /certs/privkey.pem
```

```sh
./fealdhord-server config validate --data-dir ./data
./fealdhord-server --host 127.0.0.1 --port 8443 --tls-cert /certs/fullchain.pem --tls-key /certs/privkey.pem
```

## 维护、升级和迁移

GET /health 正常返回 HTTP 200。healthcheck 子命令使用与服务一致的监听配置，命令行覆盖项也要传给探针。SIGINT 或 SIGTERM 触发优雅停止。可使用 [systemd 示例](../../deploy/fealdhord.service) 管理重启，预先创建 fealdhord 系统用户和同名组，将程序放入 /usr/local/bin。执行 systemctl restart fealdhord 时先停旧进程再启动新版本。

以下维护操作必须先停服，并使用运行服务的系统用户。密码通过终端隐藏输入，也可从标准输入读取一行。重置密码只替换已初始化的密码。重置访问规则保留监听、TLS、管理员密码，若 YAML 已损坏需先修正语法。

```sh
./fealdhord-server admin reset-password --data-dir ./data
./fealdhord-server security reset-access --data-dir ./data
./fealdhord-server data migrate --data-dir ./data --to ./data-new
./fealdhord-server --data-dir ./data-new
```

迁移目标父目录必须存在，目标必须尚不存在且在源目录之外。迁移保留源目录，遇到符号链接或特殊文件中止。升级前建议停服复制整个数据目录，替换二进制后启动。数据库有待执行迁移时自动生成 fealdhord.db.backups 快照，拒绝打开版本更高的数据库。需要回退时使用旧程序和升级前目录副本。

## Docker 与发布

从仓库根目录执行。镜像复用前述 Linux 构建结果，以 UID 10001 运行。Compose 使用命名卷持久化 /data，默认仅将端口映射到主机回环地址。首次设密后可通过 FEALDHORD_BIND 和 FEALDHORD_PORT 调整主机映射。容器内监听 8080，HTTPS 证书应只读挂载且 UID 10001 可读。

```sh
./scripts/build-server.sh --all
docker build -t fealdhord-server:local .
export FEALDHORD_IMAGE=fealdhord-server:local
docker compose up -d
docker compose ps
docker compose restart
```

维护示例为 docker compose stop 后执行 docker compose run --rm fealdhord admin reset-password，再用 docker compose up -d 启动。不要使用 down -v 清理需要保留的数据卷。

发布工作流在推送版本标签时构建桌面和五个服务端文件，合并生成 SHA256SUMS.txt 并上传 GitHub Release。随后将 linux/amd64、linux/arm64 镜像发布到 ghcr.io/仓库所有者/仓库名，预发布只使用版本标签，正式版另更新 latest。Compose 默认引用 ghcr.io/coolerks/fealdhord:latest，远端实际发布前请按本地示例指定镜像。
