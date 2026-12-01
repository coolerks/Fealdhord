# 设置与默认值

设置采用分组侧栏导航（通用：外观与浏览／阅读排版／通知；内容与数据：订阅／分类／媒体与数据；AI 与扩展：服务与模型／文章 AI／MCP 与权限／Skills；系统：关于）与右侧分组卡片表单；不保留可点击但无结果的假控件。即时偏好项采用卡片内水平行自动保存；实体管理（服务、模型、渠道、规则、订阅、分类、MCP 连接、客户端授权、Skill）统一通过弹窗创建与编辑，破坏性操作统一使用确认弹窗；凭据与服务连接设置必须显式保存，失败保留输入并解释，不误报成功。

全屏设置的分区标题位于内容区顶部。刷新状态出现时排在标题下方，设置表单在其下独立滚动，保存状态位于底部。侧栏收起后仍沿用此布局。弹窗在顶部显示「设置」，表单在弹窗内滚动。

应用共用的下拉选择菜单按选项内容取宽，受窗口空间限制。搜索框和选项行同为 32px 高，左右对齐，使用统一的弹层内边距。搜索框与第一行之间留 4px。长选项单行省略，悬停显示完整名称，勾选留在右侧。超出可用高度时可纵向滚动，滚动条隐去。达到 10 项时展开即显示搜索框。少于 10 项时先显示选项，键盘输入后展开搜索框并过滤。方向键、Enter 和 Esc 可用于选择和关闭。

| 分区 | 首版内容与建议默认 |
| --- | --- |
| General | 启动与刷新策略；不开系统登录启动、不请求通知权限 |
| Appearance | Theme=System；Animation=Full；Follow System Reduce Motion=true |
| Reader | 字体、17px、1.7 行高、720px；打开正文成功后已读=true |
| Article View | List；Compact；Thumbnail=None；Masonry ratio=Original |
| Media & Image Loading | Subscriptions Only；网页补图=false；缓存上限与清除 |
| Animation / Reduced Motion | Full／Subtle／Off 与系统优先级说明 |
| Feeds | 添加、编辑、归档、刷新、分类与错误源 |
| AI Providers | 多服务、三协议、Key 与高级兼容配置 |
| Models | 模型能力与五类任务分配 |
| AI Classification | 默认关闭；分类 Prompt、阈值、样本测试与预算 |
| Skills | 查看／创建／编辑／启用／禁用／删除 |
| MCP | 默认无连接，Server 关闭；工具／资源／Prompt 与权限 |
| Tools and Permissions | 默认 read auto、write ask、destructive ask、external 写 ask |
| Data | OPML、备份、清缓存、清执行历史；首版不提供未设计的全库永久删除 |
| About | 版本、许可证、数据目录诊断与文档 |

上述默认值是本轮可逆方案，不是用户逐项确认。布局与阅读偏好存 SQLite，不因重启丢失；运行中切主题即时生效。危险数据动作显示影响与确认；不得输出 secret 到诊断导出。

验收 SETTINGS-01：非法旧值回退默认，保存失败显示错误；无 Key 可使用 RSS；键盘切分区、表单 label、错误关联和焦点恢复正确。
