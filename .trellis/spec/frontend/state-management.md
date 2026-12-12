# 状态所有权与恢复

状态：已评审代码契约；Phase 0 已有基础工程，涉及其余领域的规则仍待对应阶段实现。

## 1. 范围与触发条件

新增持久偏好、筛选、缓存或乐观 mutation 时。

## 2. 签名

UI 状态 `articleViewMode/listDensity/listThumbnail/masonryImageMode`；锚点 `{article_id,offset}`；持久设置含 schema_version。

## 3. 契约

SQLite 是事实源；TanStack Query 管领域缓存；Zustand 管 UI 并用 selector；局部状态不泛化为全局。持久偏好由 Go SettingsService 保存。

## 4. 校验与错误矩阵

非法旧枚举→安全默认；mutation 失败→回滚；游标过期→重查保留锚点。

## 5. 良好、基础和异常案例

良好：跨视图收藏一致；基础：System 主题；异常：Zustand 复制 100k 文章导致分叉。

## 6. 必需测试

重启恢复、主题跟随、状态回滚、图片到达锚点偏差、scope 切换不混数据。

## 7. 错误与正确做法

错误：用 scrollTop 作为所有布局唯一锚点。正确：article_id＋offset，布局测量后定位。

权威详细设计：[架构](../../../docs/03-architecture/frontend.md)。

## Phase 1 真实依据

workspace.initialize 仅在首次偏好恢复／显式重载时调用；patch 用 PreferenceWriter 串行保存，并合并等待中的最新版本，SQLite revision 只在成功后推进。saveStatus 区分 saving／saved／error，不把乐观界面当落盘成功。冲突不能自动覆盖，允许显式重载。scroll_anchors 共用最多 32 项，Reader 键为 reader|article_id；布局锚点必须以 ID＋offset 恢复，恢复期间不捕获顶部，退出时冲刷防抖值。

## Phase 2 真实依据

library Query 现在保存 Page={items,hasMore}，生产从 Go 读取，不再是固定空数组；Reader 正文按 article_id 独立缓存，列表不得加载全部正文。文章状态由 article-state 串行落盘，失败只把最新意图回滚到最后保存值，不能回滚到另一个失败请求的乐观值。RFC3339 不同小数精度不能直接字符串排序，比较真实时间。hasMore 必须提示加载范围，不能把当前有界页冒充全库。

## Phase 4 分页缓存

library Query 迁移为 InfiniteData<LibraryPage>；libraryKey 包含 scope／search／read／favorite／sort／limit，cursor 是 pageParam，不是独立键。默认全库时间倒序50条保留基础 articleQueryKey。只能通过 libraryArticles／findCachedArticle／updateCachedArticle 访问跨页缓存；文章状态串行写入同步所有相关文章页，过滤页失效重取，不复制到 Zustand。搜索防抖150ms，signal 取消 Wails CancellablePromise；旧响应留在旧键，不覆盖新查询。命令读取 activeArticleQueryKey 的已加载结果，切换 list／masonry 不变查询键。

分类与订阅选择保存 selected_scope／selected_scope_id；导航 Query=['navigation'] 来自独立全库计数，禁止从分页数据计数。readFilter／favoriteFilter 为短期 UI 状态并进入查询键。滚动锚点键使用 libraryAnchorKey 的有界64位UI哈希，不能把512字搜索 JSON 直接写入≤512字节的偏好键；此哈希不是安全游标签名。

侧栏与系统视图命令共用 `selectScope(scope, id?)`。瀑布流使用铺满阅读布局时，在更新 `selected_scope`／`selected_scope_id` 的同一笔偏好中将 `reader_open` 设为 `false`，使目标查询结果立即可见。

看图索引和缩放、目录悬停状态只存在阅读区组件。看图覆盖原正文滚动容器，退出后焦点还给入口图片。设置只持久化 `reader_image_wheel` 和 `reader_outline`。正文 HTML 对象在字符串相同期间保持稳定，确保目录与看图使用的 DOM 引用和焦点恢复仍有效。

看图左键拖动使用 Pointer Capture，释放、取消和丢失捕获时清除抓手，实际拖动后的点击需阻止空白关闭。macOS 前端在看图期间同步视口边界，AppKit 在该范围内消费有滑动或惯性阶段的原生滚动事件，并把同一个事件的双轴位移交给图片视口。普通滚轮与捏合沿用 WebKit 入口。来源分流不能依赖 `MayBegin`、异步 DOM 时间戳配对、滚轮步长或像素模式。回归须从 AppKit 事件入口覆盖直接进入 `Began`、惯性、普通滚轮和看图区域外的滚动，不能预先注入来源标记。事件阶段见 [AppKit NSEvent.phase](https://developer.apple.com/documentation/appkit/nsevent/phase-swift.property?language=objc)。

## 阅读工具栏常驻偏好

`reader_toolbar_pinned` 通过既有 SettingsService 和 `workspace.patch` 持久化。偏好包含稳定操作 ID。空数组表示全部收进菜单。读取旧记录时，缺失或无效字段使用默认四项。字段定义、写入校验与测试见[偏好契约](../../../docs/04-specs/preferences.md)。

通知方式和订阅结果 Toast 的自动收起开关由「通知」设置页通过 `workspace.patch` 独立保存。旧记录缺少 `refresh_toast_auto_dismiss` 时按 `false` 读取。Toast 超时是单条通知的参数，全局 Provider 默认值继续供其他通知使用。

## 设置工作区呈现

`settings_open_mode` 是持久默认值，`settingsPresentation` 是本次打开的状态。入口打开时从偏好读取，临时全屏、返回及 Escape 不写默认值。全屏使用 Shell 的侧栏宿主与内容栏，遮挡的阅读与全局 AI 仍挂载并设为 inert。对话框与工作区共用设置分区及稳定的表单宿主，切换呈现不丢未提交的表单。退出时恢复焦点。

进入和退出全屏设置时，当前侧栏和内容区由 `animateWorkspaceEntry` 同步播放入场。有效动效为完整时淡入并位移 6px，轻微时只淡入，关闭时即时显示。切换时立即更新可交互区域，取消离开界面尚未结束的动画，保留原有组件状态和焦点恢复。

## 文章 AI 设置写入

文章 AI 与翻译页共用按 QueryClient 持有的保存队列。每项提交应用到上一次确认的设置或查询缓存的最新版本。切页只解除视图订阅，允许在途写入完成。遇到版本冲突时重读服务器设置，重放当次字段更新一次。翻译引擎和 AI 模型选择使用 `SetTranslationMethod`，等待事务提交后展示新方式。StrictMode 每次 effect setup 恢复挂载标记，cleanup 才置为已卸载。

## 主题样式与偏好同步

有效外观和本地选中的主题 ID 决定样式查询。查询键与 Wails `theme.API.Get(id)` 使用同一 ID。只应用仍匹配当前选择的响应。默认主题立即移除自定义样式和推荐代码主题。失效选择已持久化时由 `ActiveCSS()` 触发后端自愈。

`PreferenceWriter` 以已确认的设置版本为基准合并字段补丁。单模式主题操作只改对应 ID。AI 应用或自动回退事件收到更高版本时，先合并未确认的本地补丁。保存冲突时重读并重放当次补丁一次。用延迟写入、响应反序、默认复位和外部快照测试覆盖这条路径。

## 聊天正文后的进度

回复仍在运行时，供应商可能在最后一段可见正文和第一个工具事件之间长时间无输出。聊天前端根据正文停顿补齐底部进行中提示。收到新正文、工具实际开始、重试或回复结束时更新提示，延时显示引起的高度变化遵循既有的滚动跟随状态。回归须覆盖无工具事件的等待窗口。

## 分类进入偏好

追踪配置在 features/categories/tracking.ts 按分类 ID 持久化。未启用时固定文章页，否则按单分类覆盖、全局设置、概览默认值的优先级解析。workspace.categoryPage 只保留本次浏览的临时选择，selectScope 包括重选当前分类时重置。概览缓存不能将旧来源编号直接映射到新列表，来源移出时隐藏旧报告。
