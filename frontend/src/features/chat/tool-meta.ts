import type { AnimatedIconName } from '@/components/icon-catalog'

export type BuiltinToolCategory = 'articles' | 'feeds' | 'categories' | 'schedules' | 'notifications' | 'app'

export const builtinToolCategories: readonly { id: BuiltinToolCategory; label: string; icon: AnimatedIconName }[] = [
  { id: 'articles', label: '文章', icon: 'book-text' },
  { id: 'feeds', label: '订阅', icon: 'radio-tower' },
  { id: 'categories', label: '分类', icon: 'folder-tree' },
  { id: 'schedules', label: '定时任务', icon: 'clock' },
  { id: 'notifications', label: '通知', icon: 'bell' },
  { id: 'app', label: '应用与视图', icon: 'sliders-horizontal' },
]

export type BuiltinToolGroup = {
  summary: string
  runningSummary: string
  icon: AnimatedIconName
  priority: number
  category: BuiltinToolCategory
}

export type ToolMeta = {
  label: string
  summary: string
  runningSummary: string
  icon: AnimatedIconName
  priority: number
  builtin: boolean
  category?: BuiltinToolCategory
}

const groups = {
  askUser: { summary: '向用户确认了需求', runningSummary: '向用户确认需求中', icon: 'circle-help', priority: 5, category: 'app' },
  confirmPlan: { summary: '提交了执行计划', runningSummary: '等待用户确认计划', icon: 'file-text', priority: 6, category: 'app' },
  searchArticles: { summary: '搜索了文章', runningSummary: '搜索文章中', icon: 'search', priority: 10, category: 'articles' },
  listArticles: { summary: '查看了文章列表', runningSummary: '获取文章列表中', icon: 'layers', priority: 15, category: 'articles' },
  readArticles: { summary: '读取了文章', runningSummary: '读取文章中', icon: 'book-text', priority: 20, category: 'articles' },
  extractArticles: { summary: '提取了文章正文', runningSummary: '提取文章正文中', icon: 'scan-text', priority: 25, category: 'articles' },
  updateReadState: { summary: '更新了阅读状态', runningSummary: '更新阅读状态中', icon: 'check-check', priority: 30, category: 'articles' },
  updateFavorites: { summary: '更新了文章收藏', runningSummary: '更新文章收藏中', icon: 'bookmark', priority: 32, category: 'articles' },
  updateArticleCategories: { summary: '调整了文章分类', runningSummary: '调整文章分类中', icon: 'folder-tree', priority: 35, category: 'articles' },
  draftScoring: { summary: '生成了精选草案', runningSummary: '生成精选草案中', icon: 'sparkles', priority: 39, category: 'articles' },
  viewAssessments: { summary: '查看了文章评估', runningSummary: '查看文章评估中', icon: 'sparkles', priority: 39, category: 'articles' },
  manageAssessments: { summary: '更新了评估任务', runningSummary: '更新评估任务中', icon: 'sparkles', priority: 40, category: 'articles' },
  viewFeaturedAssessment: { summary: '查看了精选评分', runningSummary: '查看精选评分中', icon: 'sparkles', priority: 39, category: 'articles' },
  evaluateArticles: { summary: '评估了文章', runningSummary: '评估文章中', icon: 'sparkles', priority: 40, category: 'articles' },
  viewFeeds: { summary: '查看了订阅', runningSummary: '查看订阅中', icon: 'radio-tower', priority: 45, category: 'feeds' },
  manageFeeds: { summary: '更新了订阅', runningSummary: '更新订阅中', icon: 'radio-tower', priority: 48, category: 'feeds' },
  refreshFeeds: { summary: '刷新了订阅', runningSummary: '刷新订阅中', icon: 'refresh-cw', priority: 50, category: 'feeds' },
  viewCategories: { summary: '查看了分类', runningSummary: '查看分类中', icon: 'folder-tree', priority: 55, category: 'categories' },
  manageCategories: { summary: '更新了分类', runningSummary: '更新分类中', icon: 'folder-tree', priority: 58, category: 'categories' },
  viewStats: { summary: '查看了视图统计', runningSummary: '查看视图统计中', icon: 'layout-grid', priority: 60, category: 'app' },
  handleOPML: { summary: '处理了 OPML 数据', runningSummary: '处理 OPML 数据中', icon: 'database-backup', priority: 65, category: 'app' },
  viewSettings: { summary: '查看了应用设置', runningSummary: '查看应用设置中', icon: 'sliders-horizontal', priority: 70, category: 'app' },
  updateSettings: { summary: '更新了应用设置', runningSummary: '更新应用设置中', icon: 'sliders-horizontal', priority: 72, category: 'app' },
  viewThemes: { summary: '查看了主题', runningSummary: '查看主题中', icon: 'palette', priority: 73, category: 'app' },
  manageThemes: { summary: '更新了主题', runningSummary: '更新主题中', icon: 'palette', priority: 74, category: 'app' },
  viewDiagnostics: { summary: '查看了诊断状态', runningSummary: '查看诊断状态中', icon: 'activity', priority: 75, category: 'app' },
  viewSchedules: { summary: '查看了定时任务', runningSummary: '查看定时任务中', icon: 'clock', priority: 80, category: 'schedules' },
  manageSchedules: { summary: '管理了定时任务', runningSummary: '管理定时任务中', icon: 'clock', priority: 82, category: 'schedules' },
  readFiles: { summary: '读取了本地文件', runningSummary: '读取本地文件中', icon: 'book-text', priority: 87, category: 'app' },
  writeFiles: { summary: '更新了本地文件', runningSummary: '更新本地文件中', icon: 'file-text', priority: 88, category: 'app' },
  runCommands: { summary: '运行了命令', runningSummary: '运行命令中', icon: 'blocks', priority: 89, category: 'app' },
  findTools: { summary: '查找了可用工具', runningSummary: '查找可用工具中', icon: 'blocks', priority: 85, category: 'app' },
  runBuiltinTool: { summary: '调用了内置工具', runningSummary: '调用内置工具中', icon: 'blocks', priority: 86, category: 'app' },
  loadMCP: { summary: '加载了 MCP 连接', runningSummary: '加载 MCP 连接中', icon: 'webhook', priority: 86, category: 'app' },
  viewNotifications: { summary: '查看了通知配置', runningSummary: '查看通知配置中', icon: 'bell', priority: 95, category: 'notifications' },
  sendNotification: { summary: '发送了通知', runningSummary: '发送通知中', icon: 'send', priority: 100, category: 'notifications' },
} satisfies Record<string, BuiltinToolGroup>

type BuiltinToolEntry = { label: string; group: BuiltinToolGroup }

const canonicalBuiltinTools: Record<string, BuiltinToolEntry> = {
  read: { label: '读取本地文件', group: groups.readFiles },
  write: { label: '写入本地文件', group: groups.writeFiles },
  edit: { label: '编辑本地文件', group: groups.writeFiles },
  shell: { label: '运行命令', group: groups.runCommands },
  // 用户澄清与计划确认
  AskUserQuestion: { label: '向用户提问', group: groups.askUser },
  ConfirmPlan: { label: '确认执行计划', group: groups.confirmPlan },
  // 文章查询与阅读
  'article.search': { label: '搜索文章', group: groups.searchArticles },
  'library.search': { label: '搜索本地文章', group: groups.searchArticles },
  'article.list': { label: '列出文章', group: groups.listArticles },
  'article.stats': { label: '统计文章更新频次', group: groups.viewStats },
  'reading.stats': { label: '查看阅读与 AI 统计', group: groups.viewStats },
  'reading.day_detail': { label: '查看单日阅读明细', group: groups.viewStats },
  'storage.scan': { label: '扫描本地存储空间', group: groups.viewStats },
  'article.list_archived': { label: '查看已归档文章', group: groups.listArticles },
  'article.archive': { label: '归档文章', group: groups.updateReadState },
  'article.restore': { label: '恢复已归档文章', group: groups.updateReadState },
  'article.get': { label: '读取文章正文', group: groups.readArticles },
  'article.read': { label: '读取文章正文', group: groups.readArticles },
  read_article: { label: '读取授权文章', group: groups.readArticles },
  'article.get_metadata': { label: '读取文章摘要', group: groups.readArticles },
  'article.extract': { label: '提取文章正文', group: groups.extractArticles },
  'web.fetch': { label: '读取外部网页', group: groups.readArticles },
  'article.save_url': { label: '保存网页到文章库', group: groups.updateReadState },
  // 主题管理
  'theme.list': { label: '列出主题', group: groups.viewThemes },
  'theme.get': { label: '读取主题详情', group: groups.viewThemes },
  'theme.save': { label: '保存主题', group: groups.manageThemes },
  'theme.apply': { label: '切换主题', group: groups.manageThemes },
  'theme.delete': { label: '删除主题', group: groups.manageThemes },
  // 文章状态与分类
  'article.mark_read': { label: '标为已读', group: groups.updateReadState },
  'article.mark_query_read': { label: '按条件批量标为已读', group: groups.updateReadState },
  'highlight.list': { label: '列出高亮笔记', group: groups.readArticles },
  'highlight.create': { label: '创建高亮笔记', group: groups.updateReadState },
  'highlight.update': { label: '更新高亮笔记', group: groups.updateReadState },
  'highlight.delete': { label: '删除高亮笔记', group: groups.updateReadState },
  'article.mark_unread': { label: '标为未读', group: groups.updateReadState },
  'article.favorite': { label: '收藏文章', group: groups.updateFavorites },
  'article.unfavorite': { label: '取消收藏', group: groups.updateFavorites },
  'article.add_category': { label: '将文章加入分类', group: groups.updateArticleCategories },
  'article.remove_category': { label: '将文章移出分类', group: groups.updateArticleCategories },
  'category.article_memberships': { label: '查看文章分类关系', group: groups.updateArticleCategories },
  // 文章 AI
  'article_ai.draft_policy': { label: '生成精选方案', group: groups.draftScoring },
  'article_ai.get_overview': { label: '查看评估概览', group: groups.viewAssessments },
  'article_ai.list_assessments': { label: '列出评估结果', group: groups.viewAssessments },
  'article_ai.get_assessment': { label: '读取文章评估', group: groups.viewAssessments },
  'article_ai.preview_job': { label: '预估评估范围', group: groups.viewAssessments },
  'article_ai.list_jobs': { label: '查看评估任务', group: groups.viewAssessments },
  'article_ai.create_job': { label: '创建评估任务', group: groups.manageAssessments },
  'article_ai.control_job': { label: '管理评估任务', group: groups.manageAssessments },
  'article_ai.evaluate': { label: '评估文章', group: groups.evaluateArticles },
  'article_ai.preview': { label: '试跑文章评估', group: groups.evaluateArticles },
  'article_ai.get_featured_assessment': { label: '读取精选评分', group: groups.viewFeaturedAssessment },
  // 订阅
  'feed.list': { label: '列出订阅', group: groups.viewFeeds },
  'feed.get': { label: '读取订阅详情', group: groups.viewFeeds },
  'feed.discover': { label: '发现订阅源', group: groups.viewFeeds },
  'feed.add': { label: '添加订阅', group: groups.manageFeeds },
  'feed.update': { label: '更新订阅', group: groups.manageFeeds },
  'feed.remove': { label: '归档订阅', group: groups.manageFeeds },
  'feed.restore': { label: '恢复订阅', group: groups.manageFeeds },
  'feed.refresh': { label: '刷新订阅', group: groups.refreshFeeds },
  'feed.refresh_all': { label: '刷新全部订阅', group: groups.refreshFeeds },
  'feed.refresh_status': { label: '查看刷新进度', group: groups.refreshFeeds },
  'feed.cancel_refresh': { label: '取消刷新任务', group: groups.refreshFeeds },
  // 分类
  'category.list': { label: '列出分类', group: groups.viewCategories },
  'category.get': { label: '读取分类详情', group: groups.viewCategories },
  'category.preview_remove': { label: '预览移除分类', group: groups.viewCategories },
  'category.create': { label: '创建分类', group: groups.manageCategories },
  'category.update': { label: '更新分类', group: groups.manageCategories },
  'category.remove': { label: '移除分类', group: groups.manageCategories },
  'category.add_feed': { label: '将订阅加入分类', group: groups.manageCategories },
  'category.remove_feed': { label: '将订阅移出分类', group: groups.manageCategories },
  // 视图与统计
  'view.list': { label: '列出内置视图', group: groups.viewStats },
  'view.get_counts': { label: '获取文章计数', group: groups.viewStats },
  // OPML
  'opml.preview_import': { label: '预览导入 OPML', group: groups.handleOPML },
  'opml.import': { label: '导入 OPML', group: groups.handleOPML },
  'opml.export': { label: '导出 OPML', group: groups.handleOPML },
  // 应用设置与诊断
  'app.get_settings': { label: '查看阅读偏好', group: groups.viewSettings },
  'app.get_refresh_settings': { label: '查看刷新间隔', group: groups.viewSettings },
  'app.get_version': { label: '查看应用版本', group: groups.viewSettings },
  'app.update_reading_settings': { label: '修改阅读偏好', group: groups.updateSettings },
  'app.update_refresh_settings': { label: '修改刷新间隔', group: groups.updateSettings },
  'app.get_diagnostics': { label: '查看刷新诊断', group: groups.viewDiagnostics },
  // 定时任务
  'schedule.list': { label: '列出定时任务', group: groups.viewSchedules },
  'schedule.get': { label: '读取定时任务', group: groups.viewSchedules },
  'schedule.create': { label: '创建定时任务', group: groups.manageSchedules },
  'schedule.update': { label: '更新定时任务', group: groups.manageSchedules },
  'schedule.pause': { label: '暂停定时任务', group: groups.manageSchedules },
  'schedule.resume': { label: '恢复定时任务', group: groups.manageSchedules },
  'schedule.delete': { label: '删除定时任务', group: groups.manageSchedules },
  // 元工具
  find_app_tools: { label: '查找可用工具', group: groups.findTools },
  run_app_tool: { label: '调用内置工具', group: groups.runBuiltinTool },
  load_mcp: { label: '加载 MCP 连接', group: groups.loadMCP },
  // 通知（最低优先级）
  'notification.channel.list': { label: '列出通知渠道', group: groups.viewNotifications },
  'notification.rule.list': { label: '查看推送规则', group: groups.viewNotifications },
  'notification.send': { label: '发送通知', group: groups.sendNotification },
}

// 后端暴露给模型时会将工具名中的 `.` 替换为 `_`（如 feed.list -> feed_list），两种命名均统一识别为内置工具。
const builtinTools = new Map<string, BuiltinToolEntry>()
for (const [name, entry] of Object.entries(canonicalBuiltinTools)) {
  builtinTools.set(name, entry)
  const wireName = name.replaceAll('.', '_')
  if (wireName !== name) {
    builtinTools.set(wireName, entry)
  }
}

const EXTERNAL_PRIORITY = 90

export function getToolMeta(name: string): ToolMeta {
  const entry = builtinTools.get(name)
  if (entry) {
    return {
      label: entry.label,
      summary: entry.group.summary,
      runningSummary: entry.group.runningSummary,
      icon: entry.group.icon,
      priority: entry.group.priority,
      builtin: true,
      category: entry.group.category,
    }
  }
  return {
    label: name,
    summary: `调用了 ${name} 工具`,
    runningSummary: `调用 ${name} 工具中`,
    icon: 'wrench',
    priority: EXTERNAL_PRIORITY,
    builtin: false,
  }
}

export function summarizeToolActivity(toolNames: readonly string[]): { text: string; icon: AnimatedIconName } {
  const builtinBySummary = new Map<string, { summary: string; icon: AnimatedIconName; priority: number }>()
  const externalNames = new Set<string>()

  for (const name of toolNames) {
    const meta = getToolMeta(name)
    if (meta.builtin) {
      if (!builtinBySummary.has(meta.summary)) {
        builtinBySummary.set(meta.summary, {
          summary: meta.summary,
          icon: meta.icon,
          priority: meta.priority,
        })
      }
    } else {
      externalNames.add(name)
    }
  }

  const entries = Array.from(builtinBySummary.values())
  if (externalNames.size === 1) {
    const [single] = externalNames
    entries.push({ summary: `调用了 ${single} 工具`, icon: 'wrench', priority: EXTERNAL_PRIORITY })
  } else if (externalNames.size > 1) {
    entries.push({ summary: '调用了多个外部工具', icon: 'wrench', priority: EXTERNAL_PRIORITY })
  }

  if (entries.length === 0) {
    return { text: '进行了思考', icon: 'sparkles' }
  }

  entries.sort((a, b) => a.priority - b.priority)
  return {
    text: entries.map(item => item.summary).join('，'),
    icon: entries[0].icon,
  }
}
