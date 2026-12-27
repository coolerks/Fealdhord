import { translateUI } from '@/i18n'
import type { AnimatedIconName } from '@/components/icon-catalog'

export type BuiltinToolCategory = 'articles' | 'feeds' | 'categories' | 'schedules' | 'notifications' | 'app'

export const builtinToolCategories: readonly { id: BuiltinToolCategory; labelKey: Parameters<typeof translateUI>[0]; icon: AnimatedIconName }[] = [
  { id: 'articles', labelKey: 'menu_article', icon: 'book-text' },
  { id: 'feeds', labelKey: 'feeds', icon: 'radio-tower' },
  { id: 'categories', labelKey: 'categories', icon: 'folder-tree' },
  { id: 'schedules', labelKey: 'common_tasks', icon: 'clock' },
  { id: 'notifications', labelKey: 'notifications', icon: 'bell' },
  { id: 'app', labelKey: 'toolCategory_app', icon: 'sliders-horizontal' },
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

type BuiltinToolEntry = { labelKey: Parameters<typeof translateUI>[0]; group: BuiltinToolGroup }

const canonicalBuiltinTools: Record<string, BuiltinToolEntry> = {
  read: { labelKey: 'tool_read', group: groups.readFiles },
  write: { labelKey: 'tool_write', group: groups.writeFiles },
  edit: { labelKey: 'tool_edit', group: groups.writeFiles },
  shell: { labelKey: 'tool_shell', group: groups.runCommands },
  // 用户澄清与计划确认
  AskUserQuestion: { labelKey: 'tool_AskUserQuestion', group: groups.askUser },
  ConfirmPlan: { labelKey: 'tool_ConfirmPlan', group: groups.confirmPlan },
  // 文章查询与阅读
  'article.search': { labelKey: 'cmd_search', group: groups.searchArticles },
  'library.search': { labelKey: 'tool_library_search', group: groups.searchArticles },
  'article.list': { labelKey: 'tool_article_list', group: groups.listArticles },
  'article.stats': { labelKey: 'tool_article_stats', group: groups.viewStats },
  'reading.stats': { labelKey: 'tool_reading_stats', group: groups.viewStats },
  'reading.day_detail': { labelKey: 'tool_reading_day_detail', group: groups.viewStats },
  'storage.scan': { labelKey: 'tool_storage_scan', group: groups.viewStats },
  'article.list_archived': { labelKey: 'attach_view', group: groups.listArticles },
  'article.archive': { labelKey: 'tools_archive', group: groups.updateReadState },
  'article.restore': { labelKey: 'tool_article_restore', group: groups.updateReadState },
  'article.get': { labelKey: 'tool_article_read', group: groups.readArticles },
  'article.read': { labelKey: 'tool_article_read', group: groups.readArticles },
  read_article: { labelKey: 'tool_read_article', group: groups.readArticles },
  'article.get_metadata': { labelKey: 'tool_article_get_metadata', group: groups.readArticles },
  'article.extract': { labelKey: 'tool_article_extract', group: groups.extractArticles },
  'web.fetch': { labelKey: 'tool_web_fetch', group: groups.readArticles },
  'article.save_url': { labelKey: 'tool_article_save_url', group: groups.updateReadState },
  // 主题管理
  'theme.list': { labelKey: 'tool_theme_list', group: groups.viewThemes },
  'theme.get': { labelKey: 'tool_theme_get', group: groups.viewThemes },
  'theme.save': { labelKey: 'tool_theme_save', group: groups.manageThemes },
  'theme.apply': { labelKey: 'palette_theme', group: groups.manageThemes },
  'theme.delete': { labelKey: 'theme_remove', group: groups.manageThemes },
  // 文章状态与分类
  'article.mark_read': { labelKey: 'list_mark', group: groups.updateReadState },
  'article.mark_query_read': { labelKey: 'tool_article_mark_query_read', group: groups.updateReadState },
  'highlight.list': { labelKey: 'tool_highlight_list', group: groups.readArticles },
  'highlight.create': { labelKey: 'tool_highlight_create', group: groups.updateReadState },
  'highlight.update': { labelKey: 'tool_highlight_update', group: groups.updateReadState },
  'highlight.delete': { labelKey: 'tool_highlight_delete', group: groups.updateReadState },
  'article.mark_unread': { labelKey: 'tools_unread', group: groups.updateReadState },
  'article.favorite': { labelKey: 'article_save', group: groups.updateFavorites },
  'article.unfavorite': { labelKey: 'article_unsave', group: groups.updateFavorites },
  'article.add_category': { labelKey: 'tool_article_add_category', group: groups.updateArticleCategories },
  'article.remove_category': { labelKey: 'tool_article_remove_category', group: groups.updateArticleCategories },
  'category.article_memberships': { labelKey: 'tool_category_article_memberships', group: groups.updateArticleCategories },
  // 文章 AI
  'article_ai.draft_policy': { labelKey: 'tool_article_ai_draft_policy', group: groups.draftScoring },
  'article_ai.get_overview': { labelKey: 'tool_article_ai_get_overview', group: groups.viewAssessments },
  'article_ai.list_assessments': { labelKey: 'tool_article_ai_list_assessments', group: groups.viewAssessments },
  'article_ai.get_assessment': { labelKey: 'tool_article_ai_get_assessment', group: groups.viewAssessments },
  'article_ai.preview_job': { labelKey: 'tool_article_ai_preview_job', group: groups.viewAssessments },
  'article_ai.list_jobs': { labelKey: 'tool_article_ai_list_jobs', group: groups.viewAssessments },
  'article_ai.create_job': { labelKey: 'tool_article_ai_create_job', group: groups.manageAssessments },
  'article_ai.control_job': { labelKey: 'tool_article_ai_control_job', group: groups.manageAssessments },
  'article_ai.evaluate': { labelKey: 'tool_article_ai_evaluate', group: groups.evaluateArticles },
  'article_ai.preview': { labelKey: 'tool_article_ai_preview', group: groups.evaluateArticles },
  'article_ai.get_featured_assessment': { labelKey: 'tool_article_ai_get_featured_assessment', group: groups.viewFeaturedAssessment },
  // 订阅
  'feed.list': { labelKey: 'tool_feed_list', group: groups.viewFeeds },
  'feed.get': { labelKey: 'tool_feed_get', group: groups.viewFeeds },
  'feed.discover': { labelKey: 'tool_feed_discover', group: groups.viewFeeds },
  'feed.add': { labelKey: 'common_subscribe', group: groups.manageFeeds },
  'feed.update': { labelKey: 'tool_feed_update', group: groups.manageFeeds },
  'feed.remove': { labelKey: 'tool_feed_remove', group: groups.manageFeeds },
  'feed.restore': { labelKey: 'feed_restore', group: groups.manageFeeds },
  'feed.refresh': { labelKey: 'cmd_refresh', group: groups.refreshFeeds },
  'feed.refresh_all': { labelKey: 'today_refreshAll', group: groups.refreshFeeds },
  'feed.refresh_status': { labelKey: 'tool_feed_refresh_status', group: groups.refreshFeeds },
  'feed.cancel_refresh': { labelKey: 'tool_feed_cancel_refresh', group: groups.refreshFeeds },
  // 分类
  'category.list': { labelKey: 'tool_category_list', group: groups.viewCategories },
  'category.get': { labelKey: 'tool_category_get', group: groups.viewCategories },
  'category.preview_remove': { labelKey: 'tool_category_preview_remove', group: groups.viewCategories },
  'category.create': { labelKey: 'tool_category_create', group: groups.manageCategories },
  'category.update': { labelKey: 'tool_category_update', group: groups.manageCategories },
  'category.remove': { labelKey: 'tool_category_remove', group: groups.manageCategories },
  'category.add_feed': { labelKey: 'tool_category_add_feed', group: groups.manageCategories },
  'category.remove_feed': { labelKey: 'tool_category_remove_feed', group: groups.manageCategories },
  // 视图与统计
  'view.list': { labelKey: 'tool_view_list', group: groups.viewStats },
  'view.get_counts': { labelKey: 'tool_view_get_counts', group: groups.viewStats },
  // OPML
  'opml.preview_import': { labelKey: 'tool_opml_preview_import', group: groups.handleOPML },
  'opml.import': { labelKey: 'menu_import', group: groups.handleOPML },
  'opml.export': { labelKey: 'menu_export', group: groups.handleOPML },
  // 应用设置与诊断
  'app.get_settings': { labelKey: 'tool_app_get_settings', group: groups.viewSettings },
  'app.get_refresh_settings': { labelKey: 'tool_app_get_refresh_settings', group: groups.viewSettings },
  'app.get_version': { labelKey: 'tool_app_get_version', group: groups.viewSettings },
  'app.update_reading_settings': { labelKey: 'tool_app_update_reading_settings', group: groups.updateSettings },
  'app.update_refresh_settings': { labelKey: 'tool_app_update_refresh_settings', group: groups.updateSettings },
  'app.get_diagnostics': { labelKey: 'tool_app_get_diagnostics', group: groups.viewDiagnostics },
  // 定时任务
  'schedule.list': { labelKey: 'tool_schedule_list', group: groups.viewSchedules },
  'schedule.get': { labelKey: 'tool_schedule_get', group: groups.viewSchedules },
  'schedule.create': { labelKey: 'tool_schedule_create', group: groups.manageSchedules },
  'schedule.update': { labelKey: 'tool_schedule_update', group: groups.manageSchedules },
  'schedule.pause': { labelKey: 'tool_schedule_pause', group: groups.manageSchedules },
  'schedule.resume': { labelKey: 'tool_schedule_resume', group: groups.manageSchedules },
  'schedule.delete': { labelKey: 'tool_schedule_delete', group: groups.manageSchedules },
  // 元工具
  find_app_tools: { labelKey: 'tool_find_app_tools', group: groups.findTools },
  run_app_tool: { labelKey: 'tool_run_app_tool', group: groups.runBuiltinTool },
  load_mcp: { labelKey: 'tool_load_mcp', group: groups.loadMCP },
  // 通知（最低优先级）
  'notification.channel.list': { labelKey: 'tool_notification_channel_list', group: groups.viewNotifications },
  'notification.rule.list': { labelKey: 'tool_notification_rule_list', group: groups.viewNotifications },
  'notification.send': { labelKey: 'tool_notification_send', group: groups.sendNotification },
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

export function getToolMeta(name: string, t = translateUI): ToolMeta {
  const entry = builtinTools.get(name)
  if (entry) {
    return {
      label: t(entry.labelKey),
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
