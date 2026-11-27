# 修复聊天工作区文件审查问题

## 目标

让全局 AI 会话的产物列表、文件操作和文件面板正确处理真实工具结果、路径边界及并发刷新。范围来自对 `abc643c` 至 `c6305bf` 的七项审查发现。

## 需求与验收

| 编号 | 问题与原定位 | 验收 |
| --- | --- | --- |
| R1 | P1 另存为同一文件会清空原件（`internal/chat/workspace_files.go:707`） | 同一路径或同一文件身份返回可识别错误并保留原件。复制失败保留原有目标。正常保存可覆盖用户选定的目标。 |
| R2 | P1 真实写入成功后卡片缺少路径（`internal/agentrun/stream.go:164`、`frontend/src/features/chat/EditedFilesCard.tsx:49`） | 用实际本地写入、编辑运行链验证路径记录，完成回复显示对应文件，重复路径只出现一次。失败调用及原始文件正文不进入产物记录。 |
| R3 | P1 打开、定位和导出采用弱路径授权（`internal/chat/workspace_files.go:414`、`internal/chat/api.go:290`） | 拒绝越界链接和被替换的会话根，拒绝时不调用原生打开或定位；合法根内文件和显式附件保持原有操作。保存对话框返回后复核授权并从受限文件句柄读取。 |
| R4 | P2 文件 URL 二次解码（`internal/chat/workspace_files.go:479`） | 文件名的字面百分号保留；空格、中文和行号锚点正常解析。 |
| R5 | P2 大段中文预览截断错误（`internal/chat/workspace_files.go:683`） | 在预览上限处只丢弃末尾不完整的 UTF-8 字符，保留完整前缀及截断标记。 |
| R6 | P2 编辑器原子保存后预览陈旧（`internal/chat/workspace_watcher.go:155`、`frontend/src/features/chat/ChatWorkspacePanel.tsx:240`） | 监听目录中的普通写入和原子替换均可刷新打开的预览，合批内其他文件的事件不会遮蔽当前预览必须刷新的变更。 |
| R7 | P2 重复翻页与过期响应污染列表（`frontend/src/features/chat/ChatWorkspacePanel.tsx:133,580`） | 加载期间重复点击只请求一次。刷新或切换会话后，过期页不可覆盖或追加到当前目录状态，失败可重试。 |

## 范围边界

本轮继续使用现有工作区布局、工具审批和 SQLite 消息详情；命令产物仍可通过模型提供的文件链接访问。桌面实机原生行为另行复测，当前以 Go 集成测试和前端组件验证覆盖可观察行为。
