import type { QueryClient } from '@tanstack/react-query'
import type { IconMeaning } from '@/components/animated-glyph'
import { runCommand } from '@/lib/commands'
import type { CommandID } from '@/lib/commands'
import { commandIcons, commandShortcut } from '@/lib/command-presentation'
import { native } from '@/lib/native'
import { useWorkspace } from '@/stores/workspace'
import { markQueryReadWithUndo } from '@/lib/batch-read'
import { openChat, startNewGlobalConversation, useChatTarget } from '@/features/chat/chat-scope'

export type PaletteSubmenu = 'themes' | 'today-style'

export type CommandDescriptor = {
  id: string
  commandId?: CommandID
  label: string
  group: 'context' | 'navigation' | 'actions' | 'appearance' | 'system'
  icon: IconMeaning
  keywords: string[]
  shortcut?: string
  shortcutKeys?: string
  submenu?: PaletteSubmenu
  /** 执行前是否需要先退出设置页和全局 AI 工作区回到阅读主界面。 */
  requiresReadingWorkspace?: boolean
  /** 仅在满足条件时展示（如开发者模式、有当前文章等）。 */
  when?: () => boolean
  execute: (client: QueryClient) => void
}

function shortcutMeta(id?: CommandID) {
  if (!id) return {}
  const sc = commandShortcut(id, native.isMac())
  return sc ? { shortcut: sc.label, shortcutKeys: sc.keys } : {}
}

export function buildStaticCommands(): CommandDescriptor[] {
  const std = (
    id: CommandID,
    label: string,
    group: CommandDescriptor['group'],
    keywords: string[],
    options?: { when?: () => boolean; requiresReadingWorkspace?: boolean },
  ): CommandDescriptor => ({
    id: `cmd:${id}`,
    commandId: id,
    label,
    group,
    icon: commandIcons[id],
    keywords,
    ...shortcutMeta(id),
    requiresReadingWorkspace: options?.requiresReadingWorkspace,
    when: options?.when,
    execute: client => runCommand(id, client),
  })

  return [
    // ── 导航 ──
    std('today', '今天 (Today)', 'navigation', ['today', 'daily', '简报', '今日', '首页'], { requiresReadingWorkspace: true }),
    std('all', '全部文章', 'navigation', ['all', 'articles', 'library', '文章'], { requiresReadingWorkspace: true }),
    std('unread', '未读文章', 'navigation', ['unread', '未读'], { requiresReadingWorkspace: true }),
    std('favorites', '收藏文章', 'navigation', ['favorites', 'starred', '收藏', '星标'], { requiresReadingWorkspace: true }),
    std('featured', '精选文章', 'navigation', ['featured', 'ai', '精选', '推荐'], { requiresReadingWorkspace: true }),
    {
      id: 'cmd:notes',
      label: '高亮与笔记',
      group: 'navigation',
      icon: 'file-text',
      keywords: ['notes', 'highlights', '笔记', '高亮', '批注', '划线'],
      execute: () => {
        const ws = useWorkspace.getState()
        if (ws.settingsOpen) ws.closeSettings()
        if (useChatTarget.getState().target?.kind === 'global') useChatTarget.setState({ target: null })
        ws.selectScope('notes')
      },
    },
    std('chat', '打开 AI 助手', 'navigation', ['ai', 'chat', 'assistant', '聊天', '对话', '助手']),
    std('notification-center', '打开通知中心', 'navigation', ['notification', 'inbox', '通知', '消息', '铃铛']),
    std('settings', '打开设置', 'navigation', ['settings', 'preferences', '设置', '偏好']),

    // ── 常用操作 ──
    std('refresh', '刷新订阅', 'actions', ['refresh', 'sync', '更新', '拉取', 'rss']),
    {
      id: 'cmd:save-url',
      label: '保存网页到稍后读…',
      group: 'actions',
      icon: 'book',
      keywords: ['save', 'url', 'read later', '稍后读', '收藏网页', '链接'],
      execute: () => useWorkspace.getState().openSaveURL(''),
    },
    {
      id: 'cmd:mark-view-read',
      label: '将当前视图全部标为已读',
      group: 'actions',
      icon: 'read',
      keywords: ['mark', 'read', 'all', '全部已读', '清未读'],
      execute: client => {
        const ws = useWorkspace.getState()
        const prefs = ws.preferences
        if (!prefs) return
        void markQueryReadWithUndo(client, {
          scope: { kind: prefs.selected_scope, id: prefs.selected_scope_id },
          search: ws.search.trim(),
          read: ws.readFilter,
          favorite: ws.favoriteFilter === 'favorites' ? true : ws.favoriteFilter === 'unstarred' ? false : undefined,
          sort: ws.sort === 'oldest' ? 'published_asc' : ws.sort === 'relevance' ? 'relevance' : 'published_desc',
        })
      },
    },
    std('search', '在文章列表中搜索', 'actions', ['search', 'find', '搜索文章', '查找'], { requiresReadingWorkspace: true }),
    std('list', '切换为列表视图', 'actions', ['list', 'view', '列表'], { requiresReadingWorkspace: true }),
    std('masonry', '切换为瀑布流视图', 'actions', ['masonry', 'grid', '瀑布流', '卡片'], { requiresReadingWorkspace: true }),
    std('sidebar', '显示/隐藏侧栏', 'actions', ['sidebar', 'collapse', '侧边栏', '折叠']),
    std('import-opml', '导入 OPML…', 'actions', ['import', 'opml', '导入订阅']),
    std('export-opml', '导出 OPML…', 'actions', ['export', 'opml', '导出订阅']),

    // ── 外观与二级快切 ──
    {
      id: 'cmd:switch-theme',
      label: '切换主题…',
      group: 'appearance',
      icon: 'palette',
      keywords: ['theme', 'color', 'skin', '主题', '皮肤', '配色', '换肤'],
      submenu: 'themes',
      execute: () => {},
    },
    {
      id: 'cmd:switch-today-style',
      label: '切换 Today 风格…',
      group: 'appearance',
      icon: 'sun',
      keywords: ['today', 'style', 'bento', 'editorial', 'digest', 'focus', '今天风格', '报刊', '简报'],
      submenu: 'today-style',
      execute: () => {},
    },
    std('theme-system', '外观：跟随系统', 'appearance', ['theme', 'system', '自动', '跟随系统']),
    std('theme-light', '外观：浅色模式', 'appearance', ['theme', 'light', '浅色', '日间']),
    std('theme-dark', '外观：深色模式', 'appearance', ['theme', 'dark', '深色', '夜间', '暗黑']),
    std('theme-reset', '恢复默认主题', 'appearance', ['theme', 'reset', 'default', '重置主题']),

    // ── 系统与扩展快捷入口 ──
    std('feeds', '订阅管理…', 'system', ['feeds', 'rss', 'add', '添加订阅', '订阅源']),
    std('categories', '分类管理…', 'system', ['categories', 'folder', '分类']),
    {
      id: 'cmd:backup',
      label: '备份与恢复…',
      group: 'system',
      icon: 'cloud-backup',
      keywords: ['backup', 'restore', 's3', 'fhbak', '备份', '恢复'],
      execute: () => useWorkspace.getState().showSettings('backup'),
    },
    {
      id: 'cmd:archives',
      label: '归档管理…',
      group: 'system',
      icon: 'box',
      keywords: ['archives', '归档', '回收'],
      execute: () => useWorkspace.getState().showSettings('archives'),
    },
    {
      id: 'cmd:stats',
      label: '阅读与 AI 统计…',
      group: 'system',
      icon: 'chart-spline',
      keywords: ['stats', 'analytics', '统计', '热力图', 'token'],
      execute: () => useWorkspace.getState().showSettings('stats'),
    },
    std('ai', 'AI 服务与模型…', 'system', ['ai', 'provider', 'model', '模型', '服务商']),
    std('article-ai', '文章 AI 与精选方案…', 'system', ['article-ai', 'featured', '评分', '精选']),
    std('translation', '翻译设置…', 'system', ['translation', '翻译']),
    std('tool-permissions', '权限与终端…', 'system', ['permissions', 'terminal', '权限', '审批']),
    std('mcp', 'MCP 扩展…', 'system', ['mcp', '扩展']),
    std('skills', 'Skills 管理…', 'system', ['skills', '技能']),
    std('notifications', '通知设置…', 'system', ['notifications', '通知']),
    std('logs', '运行日志…', 'system', ['logs', 'debug', '日志']),
    std('diagnostics', '连接诊断…', 'system', ['diagnostics', 'network', '诊断']),
    std('help', '键盘快捷键', 'system', ['help', 'shortcuts', 'keyboard', '快捷键', '帮助']),
    {
      id: 'cmd:onboarding',
      label: '打开新手引导',
      group: 'system',
      icon: 'sparkles',
      keywords: ['onboarding', 'guide', 'welcome', 'setup', '新手', '引导', '向导'],
      execute: () => useWorkspace.getState().openOnboarding(),
    },
    std('about', '关于折栈与检查更新', 'system', ['about', 'update', '关于', '更新']),
    std('devtools', '打开开发者工具', 'system', ['devtools', 'inspect', '开发者工具'], { when: () => Boolean(useWorkspace.getState().preferences?.developer_mode) }),
    std('openui-devtools', '切换 OpenUI 调试器', 'system', ['openui', 'devtools', '调试'], { when: () => Boolean(useWorkspace.getState().preferences?.developer_mode) }),
  ]
}

/** 生成当前上下文专属的快捷命令（阅读文章 / 分类概览 / AI 助手）。 */
export function buildContextCommands(context: {
  articleId?: string
  articleTitle?: string
  inCategoryOrFeed?: boolean
  isOverviewActive?: boolean
  inGlobalChat?: boolean
}): CommandDescriptor[] {
  const list: CommandDescriptor[] = []
  if (context.articleId) {
    const titleHint = context.articleTitle ? `「${context.articleTitle.slice(0, 20)}」` : '当前文章'
    list.push(
      {
        id: 'ctx:open-original',
        commandId: 'open-original',
        label: `在浏览器打开原文`,
        group: 'context',
        icon: 'book',
        keywords: ['open', 'browser', 'original', '原文', '浏览器', titleHint],
        execute: client => runCommand('open-original', client, context.articleId),
      },
      {
        id: 'ctx:favorite',
        commandId: 'favorite',
        label: '收藏 / 取消收藏当前文章',
        group: 'context',
        icon: 'favorite',
        keywords: ['favorite', 'star', '收藏', titleHint],
        ...shortcutMeta('favorite'),
        execute: client => runCommand('favorite', client, context.articleId),
      },
      {
        id: 'ctx:read',
        commandId: 'read',
        label: '切换当前文章已读状态',
        group: 'context',
        icon: 'read',
        keywords: ['read', 'unread', '已读', '未读', titleHint],
        ...shortcutMeta('read'),
        execute: client => runCommand('read', client, context.articleId),
      },
      {
        id: 'ctx:reader-mode',
        commandId: 'reader-mode',
        label: '切换阅读模式（全文提取 / 原始）',
        group: 'context',
        icon: 'book',
        keywords: ['reader', 'extract', '阅读模式', '全文提取'],
        execute: client => runCommand('reader-mode', client, context.articleId),
      },
      {
        id: 'ctx:ask-article-ai',
        label: '向 AI 询问当前文章',
        group: 'context',
        icon: 'ai',
        keywords: ['ai', 'ask', 'chat', '询问', '总结', titleHint],
        execute: () => {
          openChat({ kind: 'article', id: context.articleId!, label: context.articleTitle || '当前文章' })
        },
      },
    )
  }

  if (context.inCategoryOrFeed) {
    const nextPage = context.isOverviewActive ? 'articles' : 'overview'
    list.push({
      id: 'ctx:toggle-overview',
      label: nextPage === 'overview' ? '切换到概览视图' : '切换到文章列表',
      group: 'context',
      icon: 'grid',
      keywords: ['overview', 'articles', '概览', '文章列表'],
      requiresReadingWorkspace: true,
      execute: () => useWorkspace.setState({ categoryPage: nextPage }),
    })
  }

  if (context.inGlobalChat) {
    list.push({
      id: 'ctx:new-chat',
      label: '新建 AI 对话',
      group: 'context',
      icon: 'ai',
      keywords: ['new', 'chat', 'conversation', '新建对话'],
      execute: () => startNewGlobalConversation(),
    })
  }

  return list
}
