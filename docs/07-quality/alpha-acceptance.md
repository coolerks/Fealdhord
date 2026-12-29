# Alpha 六批验收记录

2026-12-29，基线 `d6abfa5f`（本地标签 v0.1.0-alpha.73），macOS arm64，Go 1.27.3，Node 24.19.0。[Trellis 总任务](../../.trellis/tasks/12-29-alpha-acceptance/prd.md) · [验证策略](testing-strategy.md) · [性能预算](performance.md)

只记录，不修复。跳过 Skills 与 MCP 市场及自动更新的专项测试和验收。共享代码仍参与编译、类型和资源检查。未使用个人库、真实付费接口或外部安装。自动测试结论仅限本次运行的路径。

**首轮结论：六批首轮检查完成，整体验收待补证。** 优先关注高命中率全文检索超预算和设置页 ESLint 错误。Go 竞态测试最终通过 30 包，Vitest 范围内 507/513 首次通过，其余 6 项定向复跑通过。

## 第二阶段修复与复测

用户在首轮后授权处理 QA-01 至 QA-05。下方首轮数据保留作对照。

### QA-01、03、04、05 前端复测

- QA-01 将设置页代码主题 useMemo 移至偏好设置空值返回之前，确保 Hook 调用顺序一致。
- QA-03 TanStack Virtual 的实例仍可变。保留组件级 use no memo，仅在 useVirtualizer 一行声明 incompatible-library 例外，未全局关闭规则。此处是明确退出编译器优化，未宣称库已支持自动缓存。
- QA-04 图标 URL 改为一次粘贴并断言输入和提交。OPML 同时检查挂载数量、首尾可见性、翻页及全部 450 项选择结果。
- QA-05 手动推进 Motion 时钟并恢复，检查进出场中间帧、卸载和焦点。日期标签预先计算，模型关键词用粘贴输入。仅大型 OPML、统计跳转和完整 AI 工作区三项集成测试使用 15 秒上限。扩大复测发现普通 Skill 快捷操作在弹窗退场前读取背景，增加对命令面板退出无障碍树的等待。
- 前端定向并发复测连续三轮各 16 项通过。类型、ESLint、十语校验与 Vite 临时目录生产构建通过。保留原 bindings，未改写生成文件。

扩大复测还发现命令面板退出可能晚于设置页关闭，导致焦点回到命令面板入口。改为交由设置页恢复焦点，且不再保存即将退出的面板内元素。最终 90 个文件，范围内 513/513 一次通过。跳过两个市场卡片和两个默认设置页用例，排除 marketplace、UpdateMonitor、UpdateSection 三个文件。jsdom 仍提示未实现 canvas 和 scrollTo，原生 WebView 不在本次自动验证范围。

### QA-02 搜索复测

全库无额外筛选的相关性首页先按 ID 和分值排序，随后读取正文和状态。每个 Store 最多复用最近一次的 1001 个候选，查询、页大小、统计模式、索引代次或归档订阅集合变化均重新计算。已读、收藏和封面实时读取。后续页、筛选、时间排序仍走原查询。

Apple M2，macOS arm64。复用首轮合成数据和取样方法，独立运行 `go test ./internal/database -run '^$' -bench '^BenchmarkSearch100K$' -benchtime=30x`。每词 1 次首次查询和 30 次热查询，单位 ms。

| 词 | 修改前热 p95 | 修改后首次 | 修改后热 p95 |
| --- | ---: | ---: | ---: |
| astronomy | 15.54 | 12.88 | 6.57 |
| 折栈 | 12.18 | 12.74 | 11.07 |
| 栈 | 11.93 | 12.56 | 10.05 |
| 普通文章 | 661.03 | 378.20 | 8.39 |
| 普 | 570.56 | 382.00 | 8.17 |
| daily | 597.68 | 299.80 | 15.84 |
| missingword | 0.63 | 1.01 | 0.65 |

七组热查询均符合预算。首次查询与切换搜索词仍需排序，不能将热查询成绩外推给首次或 UI 端到端。仅优化 SQL 时“普通文章”热 p95 为 372.77 ms。数据库、文章库竞态测试、go vet、构建及搜索回归通过，覆盖状态变化、分页大小、统计模式、归档恢复和索引更新。

## 首轮验收方法

- 分批执行 Go 包测试，使用 `go test -race -count=1`，排除 marketplace、updater 包和相关命名测试。前端用 Vitest，排除 marketplace、UpdateMonitor、UpdateSection 文件和 ChatOpenUI 两个市场用例。按文件分组，跨模块测试归入实际运行批次。
- 基于规格和测试断言检查关键路径。真实设备、服务、交互和容量证据另列。超时保留首次结果，复跑不抵消首次失败。
- 性能实验通过临时 Go overlay 调用内部数据库接口，独立测试库按 1000 条一批写入并同步索引。单一订阅，GUID 为从 0 开始的序号，标题为“标题 ”加六位序号，正文为“普通文章 daily report”，每 100 条追加“ 折栈 astronomy”。各规模分别调用 QueryArticles 默认首页，预热一次，计时 30 次，取升序第 29 个样本。检查非空和零命中，未逐条比对排名。首轮与其他测试共享机器，结果只反映 Go 查询，不含 UI。

## 各批验收边界

| 批次 | 已检查的关键路径 | 尚需补充 |
| --- | --- | --- |
| 1 存储与备份 | WAL、迁移失败回退、并发唯一性、FTS 事务、备份包往返、恢复失败补偿、模拟 S3 重试与保留策略 | 真实跨机恢复、进程强退与磁盘故障、真实对象存储 |
| 2 订阅与检索 | 解析刷新、OPML 往返、分类和订阅归档、状态计数、Today、字段与排除词、分页快照、译文检索 | 桌面搜索跳转、高频操作下多客户端计数与耗时、复杂长文数据集 |
| 3 阅读与内容 | 提取缓存与取消、媒体策略、阅读高亮与字体、翻译迟到响应、部分重试、摘要语言与缓存 | 真实网站提取质量、付费翻译和模型输出质量、原生 WebView 排版 |
| 4 AI | Chat Completions、Responses、Messages 的模拟协议用例，流式终止、工具续轮、限流、预算、分类策略应用与精选评分 | 真实服务商兼容性、费用对账、人工评价分类与精选质量 |
| 5 工具与调度 | 一次性审批、Skill 白名单、MCP HTTP 与 stdio、撤权重启、定时会话快照、失败历史、夏令时 | 第三方客户端及服务端互操作、跨休眠定时触发、实际外部写入 |
| 6 系统与体验 | 首次管理员、会话撤销、桌面锁、TLS 配置、代理、通知、主题、语言目录、动效及快捷操作组件 | Windows、Intel Mac、systemd、原生 Linux amd64 与正式镜像、多浏览器并发、真实锁屏、系统通知、十语长文案与窄窗 |

## 问题与复验入口

| 编号 | 建议等级 | 证据与触发条件 | 判定 |
| --- | --- | --- | --- |
| QA-01 | P2 | `frontend/src/features/settings/SettingsDialog.tsx:319,463` 在 preferences 为空时提前返回，后面还有生成 codeThemes 的 useMemo。运行 `npm run lint` | ESLint rules-of-hooks 报错，阻塞 lint。父组件通常已有偏好设置，本轮未观察到真实崩溃 |
| QA-02 | P2 | `internal/database/article_query.go:329–342` 的计数与排序查询。100k 短文默认相关性首页，“普通文章”命中全部，首轮 p95 1415.54 ms | 超过拟定 300 ms 预算。尚未用查询计划定位瓶颈，不能归因于某一条语句 |
| QA-03 | P3 | `frontend/src/features/articles/ArticleCollection.tsx:59` 的 useVirtualizer 触发 incompatible-library | React Compiler 跳过该处优化。未证明存在滚动卡顿或状态错误 |
| QA-04 | 测试稳定性 | `FeedSettings.test.tsx:89` 自定义图标回填、`TransferPanel.test.tsx:37` 大型 OPML 预览首次分别耗时 5501、5369 ms，超过 5 秒。前端目录运行 `npm test -- FeedSettings.test.tsx TransferPanel.test.tsx --maxWorkers=1` | 两文件 13/13 通过，未修改超时配置。无法仅凭首次结果确认业务缺陷 |

## 构建和静态检查

- `go vet`、`go build` 对排除两个暂缓包后的包列表均返回 0。Go 报模块版本信息缓存写入受限，未影响退出状态。
- 前端 `npm run typecheck`、`npm run i18n:check`、`npm run i18n:lint` 通过，十语每种 3468 键，直接中文 JSX 候选 0 行。脚本无法证明动态提示及实际译文正确。
- Vite 生产构建输出到临时目录，通过，有超过 500 kB 的分块提示。沿用已有 bindings，未运行会改写生成文件的完整 npm build 脚本。ESLint 返回 1，见 QA-01、QA-03。

## 运行结果

| 批次 | Go 竞态检查最终通过包 | Vitest 首轮通过 / 范围内总数 | 定向复跑 |
| --- | --- | --- | --- |
| 1 | database、backup | 2/2 | 无前端失败 |
| 2 | feed、library、navigation、refresh、today、transfer | 82/84 | 两个文件 13/13，见 QA-04 |
| 3 | reader、media、translation、articlesummary | 67/67 | 无前端失败 |
| 4 | ai、aiconfig、articleai、chat | 53/53 | 无前端失败 |
| 5 | appagent、agentrun、schedule | 25/25 | 定时任务还由 chat、notification 覆盖 |
| 6 | access、app、applog、desktop、netpolicy、netproxy、notification、servercli、settings、theme、frontend/src/i18n | 278/282 | App 定向 7/7，见 QA-05 |

共 30 个有测试的 Go 包通过，未报告数据竞争。database、ai、aiconfig、chat、appagent、netpolicy、notification 首次被沙箱阻止绑定本机 httptest 端口，放开后整包复跑成功。assessment、localfs 无独立测试文件，不计通过数。分类与本地工具有调用方测试。

Vitest 共 90 个文件。范围内首次 507/513，6 项复跑通过，未获得一次全绿的整批结果。第 4 批显式跳过两项市场卡片测试。第 6 批通用 Demo 参数化测试间接渲染了 MCP 和 Skills 默认设置页，原始结果 279/284，剔除这两例（一过一失败），不对市场作判断。自动更新未做专项验收。

**QA-05 · 测试稳定性**　`frontend/src/App.test.tsx:224,1066` 的统计日明细跳转、全局 AI 会话切换首次超过 5 秒。列表与瀑布流 fill 布局在 1575 行未捕获位移动画中间帧，读到 0。单 worker 复跑上述四项、drawer 对照及两项代码主题测试均通过。历史 github-dark 失败此次未复现。复验命令如下。

```sh
cd frontend
npm test -- src/App.test.tsx --maxWorkers=1 -t '通过统计日明细|全局 AI 工作区切换|打开文章时从右侧推入|全局回复安全渲染|阅读排版可搜索'
```

## 自托管实测

1. 在临时工程使用本轮 Vite 输出和项目 `scripts/build-server.sh --all`。初次 Go 缓存写入受限，重跑生成 Linux arm64/amd64、macOS arm64/amd64、Windows amd64 五个文件，用 file 确认架构。
2. 本机 macOS arm64 使用独立空库和回环端口。首次设密、第二个 HTTP 客户端登录、两个独立 Cookie 会话并发读取状态共 20 次、一个退出后另一个保持登录，均通过。重启后已配置状态保留，旧会话失效，重新登录成功。未做多浏览器文章状态同步。
3. Docker Desktop 的 aarch64 Linux 环境，已有 Alpine 镜像，断网、只读根目录、UID 10001、临时 data 和 tmp。分别挂载 Linux amd64、arm64 二进制，均成功启动、通过 healthcheck、响应 SIGTERM 停止。amd64 为兼容执行，未验证原生 x86 主机、正式 scratch 镜像、卷持久化或 systemd。

## 搜索耗时明细

单位 ms。首轮 p95 与独立复测分开，破折号表示未测。第二轮在其他测试结束后重建临时库，所有非空查询首页均为 50 条，零命中返回 0 条。

| 搜索词 | 命中比例 | 首轮 1k p95 | 首轮 10k p95 | 首轮 100k p95 | 独立 100k p50 | 独立 100k p95 | 独立复测对照预算 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| astronomy | 1% | 1.80 | 4.20 | 25.02 | 14.72 | 15.54 | 符合 300 ms |
| 折栈 | 1% | 1.04 | 3.00 | 18.02 | 11.56 | 12.18 | 符合 300 ms |
| 栈 | 1% | 1.10 | 1.45 | 28.31 | 10.90 | 11.93 | 符合 800 ms |
| 普通文章 | 100% | 15.70 | 113.70 | 1415.54 | 603.19 | 661.03 | 超过 300 ms |
| 普 | 100% | — | — | — | 546.73 | 570.56 | 符合 800 ms |
| daily | 100% | — | — | — | 521.82 | 597.68 | 超过 300 ms |
| missingword | 0% | 1.26 | 1.89 | 1.01 | 0.50 | 0.63 | 符合 300 ms |

QA-02 在独立复测中仍出现，普通文章和 daily 均超预算。单字“普”适用 800 ms 预算。此处的 100% 命中为压力场景，不能外推到普通查询或用户真实库。未测完整 UI 延迟。
