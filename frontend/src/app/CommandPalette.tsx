import { useUI, useLocale } from '@/i18n'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import {
  ArrowLeft,
  Blocks,
  BookmarkPlus,
  Check,
  Clock,
  FileText,
  Folder,
  Highlighter,
  Loader2,
  MessageSquare,
  Palette,
  Rss,
  Search,
  Settings,
  Sparkles,
  Sun,
  X,
} from 'lucide-react'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { HighlightText } from '@/components/HighlightText'
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EASE_STANDARD, useMotionMode } from '@/lib/motion-tokens'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator, CommandShortcut } from '@/components/ui/command'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Kbd } from '@/components/ui/kbd'
import { useWorkspace } from '@/stores/workspace'
import { askGlobalAI, openChat, openGlobalChatWithSkill, openGlobalConversation, useChatTarget } from '@/features/chat/chat-scope'
import { buildContextCommands, buildStaticCommands } from '@/lib/command-registry'
import type { CommandDescriptor, PaletteSubmenu } from '@/lib/command-registry'
import { getFrecencyBoost, getRecentPaletteEntries, recordPaletteUsage, removePaletteEntry } from '@/lib/command-history'
import type { RecentPaletteEntry } from '@/lib/command-history'
import { fuzzyMatchText, scoreSearchableItem } from '@/lib/fuzzy-search'
import { HighlightText as ArticleHighlightText } from '@/features/articles/HighlightText'
import { pushSearchHistory } from '@/lib/search-history'
import type { MatchRange } from '@/lib/fuzzy-search'
import { navigationAPI, navigationQueryKey } from '@/lib/navigation-api'
import { libraryAPI } from '@/lib/library-api'
import { cacheArticle } from '@/lib/library-query'
import type { Article } from '@/lib/library'
import { readerAPI } from '@/lib/reader-api'
import { applyActiveThemeCSS, themesAPI } from '@/lib/themes'
import { useMediaQuery } from '@/lib/environment'
import { APIError } from '@/lib/api'
import { toastFeedback } from '@/lib/notifications'
import { effective, landingFor, newTracking, useTracking } from '@/features/categories/tracking'
import { skillsKey } from '@/features/settings/AIPlatformSettings'
import { SETTINGS_REGISTRY, searchSettingsRegistry, translateSetting } from '@/features/settings/settings-registry'
import * as ChatAPI from '../../bindings/github.com/coolerks/Fealdhord/internal/chat/api'
import * as NotificationAPI from '../../bindings/github.com/coolerks/Fealdhord/internal/notification/api'
import * as LibraryService from '../../bindings/github.com/coolerks/Fealdhord/internal/library/service'
import { Skills as listSkills } from '../../bindings/github.com/coolerks/Fealdhord/internal/appagent/api'
import type { Highlight } from '../../bindings/github.com/coolerks/Fealdhord/internal/library/models'
import type { Conversation } from '../../bindings/github.com/coolerks/Fealdhord/internal/chat/models'
import type { Task as ScheduledTask } from '../../bindings/github.com/coolerks/Fealdhord/internal/notification/models'
import type { Skill } from '../../bindings/github.com/coolerks/Fealdhord/internal/appagent/models'

type PaletteTab = 'all' | 'commands' | 'articles' | 'subscriptions' | 'ai' | 'notes' | 'settings'

const PREFIX_TO_TAB: Record<string, PaletteTab> = {
  '>': 'commands',
  '#': 'subscriptions',
  '@': 'ai',
  ',': 'settings',
  '，': 'settings',
}

const TODAY_STYLES = [
  { id: 'bento' as const, keywords: ['Bento 工作台', 'bento', '工作台', '卡片'] },
  { id: 'editorial' as const, keywords: ['报刊头版', 'editorial', '报刊', '头版', '报纸'] },
  { id: 'digest' as const, keywords: ['极简简报', 'digest', '简报', '极简'] },
  { id: 'focus' as const, keywords: ['聚焦清流', 'focus', '聚焦', '清流'] },
]

const urlPattern = /^https?:\/\/\S+$/i

function ShortcutBadge({ label }: { label?: string }) {
  if (!label) return null
  const parts = label.includes('+') ? label.split('+') : [label]
  return (
    <CommandShortcut aria-hidden="true" className="ml-auto inline-flex items-center gap-0.5 tracking-normal">
      {parts.map((part, index) => (
        <span key={`${part}-${index}`} className="inline-flex items-center gap-0.5">
          {index > 0 && <span className="text-muted-foreground/70">+</span>}
          <Kbd>{part}</Kbd>
        </span>
      ))}
    </CommandShortcut>
  )
}

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs)
    return () => window.clearTimeout(timer)
  }, [value, delayMs])
  return debounced
}

// 面板关闭后会卸载，下一次打开的预览也应使之前的恢复请求失效。
let themeRequest = 0

export function CommandPalette() {
  const open = useWorkspace(state => state.paletteOpen)
  const settingsOpen = useWorkspace(state => state.settingsOpen)
  const handedOffToSettings = useRef(false)
  // 面板退场可能晚于设置关闭，不能再抢回已交给设置页管理的焦点。
  useEffect(() => {
    if (open) handedOffToSettings.current = false
    else if (settingsOpen) handedOffToSettings.current = true
  }, [open, settingsOpen])
  const initialTab = useWorkspace(state => state.paletteInitialTab)
  const preferences = useWorkspace(state => state.preferences)
  const categoryPage = useWorkspace(state => state.categoryPage)
  const chatTarget = useChatTarget(state => state.target)
  const client = useQueryClient()
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)')

  const [activeTab, setActiveTab] = useState<PaletteTab>(initialTab)
  const [submenu, setSubmenu] = useState<PaletteSubmenu | null>(null)
  const [query, setQuery] = useState('')
  const [selectedValue, setSelectedValue] = useState('')
  const [wasOpen, setWasOpen] = useState(open)
  const [submenuTransitioning, setSubmenuTransitioning] = useState(false)

  const motionMode = useMotionMode()
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const themePreviewedRef = useRef(false)
  const themeCommittedRef = useRef(false)

  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setActiveTab(initialTab)
      setSubmenu(null)
      setQuery('')
      setSelectedValue('')
      setSubmenuTransitioning(false)
    }
  }

  useEffect(() => {
    if (open) {
      themePreviewedRef.current = false
      themeCommittedRef.current = false
    }
  }, [open])

  const showTabs = preferences?.command_palette_show_tabs ?? true
  const trimmed = query.trim()
  const debouncedQuery = useDebouncedValue(trimmed, 150)
  const isURL = urlPattern.test(trimmed)

  const effectiveDark = preferences?.theme === 'dark' || ((preferences?.theme || 'system') === 'system' && systemDark)
  const activeThemeId = (effectiveDark ? preferences?.dark_theme_id : preferences?.light_theme_id) || 'default'

  const feedScope = preferences?.selected_scope === 'feed'
  const topicId = feedScope
    ? 'feed:' + (preferences?.selected_scope_id ?? '')
    : preferences?.selected_scope === 'category'
      ? (preferences?.selected_scope_id ?? '')
      : ''
  const trackingEntry = useTracking(s => s.entries[topicId] ?? newTracking)
  const trackingGlobal = useTracking(s => s.global)
  const trackingLanding = useTracking(s => (feedScope ? s.global.feedLanding : s.landing))
  const isOverviewActive = Boolean(
    topicId &&
    effective(trackingEntry, trackingGlobal, Boolean(feedScope)).enabled &&
    (categoryPage ?? landingFor(trackingEntry, trackingLanding)) === 'overview',
  )

  const restoreThemeIfPreviewed = useCallback(() => {
    // 立即作废所有在途的主题预览异步请求，防止取消后慢请求回写
    if (!themePreviewedRef.current || themeCommittedRef.current) return
    themePreviewedRef.current = false
    const request = ++themeRequest
    void themesAPI.activeCSS().then(active => {
      if (request !== themeRequest) return
      const id = effectiveDark ? active.darkThemeId : active.lightThemeId
      const css = effectiveDark ? active.darkCss : active.lightCss
      applyActiveThemeCSS(id || 'default', css || '')
    }).catch(() => {})
  }, [effectiveDark])

  // 卸载或关闭时还原未确认的主题预览
  useEffect(() => {
    if (!open) restoreThemeIfPreviewed()
    return () => restoreThemeIfPreviewed()
  }, [open, restoreThemeIfPreviewed])

  const closePalette = useCallback(() => {
    restoreThemeIfPreviewed()
    useWorkspace.setState({ paletteOpen: false })
  }, [restoreThemeIfPreviewed])

  const handleExitComplete = useCallback(() => {
    if (useWorkspace.getState().paletteOpen) return
    setQuery('')
    setSubmenu(null)
    setSelectedValue('')
    setSubmenuTransitioning(false)
  }, [])

  // ── 数据源查询 ──
  const navQuery = useQuery({
    queryKey: navigationQueryKey,
    queryFn: () => navigationAPI.list(),
    enabled: open,
    staleTime: 30_000,
  })

  const conversationsQuery = useQuery({
    queryKey: ['chat', 'conversations', 'global', ''],
    queryFn: async () => (await ChatAPI.List({ kind: 'global', id: '' })) ?? [],
    enabled: open && (activeTab === 'all' || activeTab === 'ai'),
    staleTime: 15_000,
    retry: false,
  })

  const tasksQuery = useQuery({
    queryKey: ['scheduled-tasks'],
    queryFn: async () => (await NotificationAPI.ListTasks()) ?? [],
    enabled: open && (activeTab === 'all' || activeTab === 'ai'),
    staleTime: 30_000,
    retry: false,
  })

  const skillsQuery = useQuery({
    queryKey: skillsKey,
    queryFn: async () => (await listSkills()) ?? [],
    enabled: open && (activeTab === 'all' || activeTab === 'ai'),
    staleTime: 60_000,
    retry: false,
  })

  const themesQuery = useQuery({
    queryKey: ['themes', 'list'],
    queryFn: () => themesAPI.list(),
    enabled: open && submenu === 'themes',
    staleTime: 60_000,
    retry: false,
  })

  const shouldSearchArticles = open && !submenu && debouncedQuery.length > 0 && (activeTab === 'all' || activeTab === 'articles')
  const articlesQuery = useQuery({
    queryKey: ['palette', 'articles', debouncedQuery, activeTab],
    queryFn: ({ signal }) =>
      libraryAPI.list(
        {
          scope: { kind: 'all' },
          search: debouncedQuery,
          sort: 'relevance',
          limit: activeTab === 'articles' ? 20 : 5,
          skip_total: true,
        },
        signal,
      ),
    enabled: shouldSearchArticles,
    placeholderData: prev => prev,
    staleTime: 10_000,
    retry: false,
  })

  const shouldSearchNotes = open && !submenu && (activeTab === 'notes' || (activeTab === 'all' && debouncedQuery.length > 0))
  const notesQuery = useQuery({
    queryKey: ['palette', 'notes', debouncedQuery, activeTab],
    queryFn: async () => {
      const res = await LibraryService.ListHighlights({
        search: debouncedQuery,
        limit: activeTab === 'notes' ? 20 : 5,
        offset: 0,
      })
      return res.data?.items ?? []
    },
    enabled: shouldSearchNotes,
    placeholderData: prev => prev,
    staleTime: 10_000,
    retry: false,
  })

  const asyncLoading =
    (shouldSearchArticles && articlesQuery.isFetching) ||
    (shouldSearchNotes && notesQuery.isFetching)

  const needsAsyncSearch =
    !submenu &&
    (trimmed.length > 0 || debouncedQuery.length > 0 || activeTab === 'notes') &&
    (activeTab === 'all' || activeTab === 'articles' || activeTab === 'notes')

  const isAsyncPending =
    needsAsyncSearch &&
    (trimmed !== debouncedQuery ||
      (shouldSearchArticles && (articlesQuery.isFetching || articlesQuery.isPlaceholderData)) ||
      (shouldSearchNotes && (notesQuery.isFetching || notesQuery.isPlaceholderData)))

  // ── 实时主题预览（themes 子菜单方向键切换） ──
  useEffect(() => {
    if (!open || submenu !== 'themes') return
    if (!selectedValue.startsWith('theme:')) return
    const themeId = selectedValue.slice('theme:'.length)
    const reqId = ++themeRequest
    themePreviewedRef.current = true
    if (themeId === 'default') {
      applyActiveThemeCSS('default', '')
      return
    }
    void themesAPI.get(themeId).then(detail => {
      if (themeRequest !== reqId || themeCommittedRef.current) return
      const css = effectiveDark ? detail.darkCss : detail.lightCss
      applyActiveThemeCSS(themeId, css || '')
    }).catch(() => {})
  }, [open, submenu, selectedValue, effectiveDark])

  // ── 上下文与静态命令 ──
  const t = useUI()
  const locale = useLocale()
  const tabs: ReadonlyArray<{ id: PaletteTab; label: string; prefix?: string }> = [
    { id: 'all', label: t('nav_shortAll') },
    { id: 'commands', label: t('palette_commands'), prefix: '>' },
    { id: 'articles', label: t('menu_article') },
    { id: 'subscriptions', label: t('feeds'), prefix: '#' },
    { id: 'ai', label: 'AI', prefix: '@' },
    { id: 'notes', label: t('nav_notes') },
    { id: 'settings', label: t('settings'), prefix: ',' },
  ]
  const localizeCommand = useCallback((item: CommandDescriptor) => {
    if (locale === 'zh-Hans') return item
    const labels: Partial<Record<string, Parameters<typeof t>[0]>> = {
      'cmd:notes': 'notes_title',
      'cmd:save-url': 'shell_later',
      'cmd:mark-view-read': 'palette_markView',
      'cmd:switch-theme': 'palette_theme',
      'cmd:switch-today-style': 'palette_style',
      'cmd:backup': 'backup',
      'cmd:archives': 'archives',
      'cmd:stats': 'palette_stats',
      'cmd:onboarding': 'onboarding_cmdOpen',
      'ctx:ask-article-ai': 'palette_askArticle',
      'ctx:toggle-overview': isOverviewActive ? 'palette_articles' : 'palette_overview',
      'ctx:new-chat': 'palette_newChat',
    }
    const key = labels[item.id]
    const label = item.commandId ? t(`cmd_${item.commandId}`) : key ? t(key) : item.label
    return { ...item, label, keywords: [...item.keywords, item.label] }
  }, [locale, t, isOverviewActive])
  const staticCommands = useMemo(() => buildStaticCommands().map(localizeCommand), [localizeCommand])
  const contextCommands = useMemo(() => {
    const selectedArticleId = preferences?.reader_open ? preferences.selected_article_id : ''
    const cachedArticle = selectedArticleId ? client.getQueryData<Article>(['article', selectedArticleId]) : undefined
    return buildContextCommands({
      articleId: selectedArticleId || undefined,
      articleTitle: cachedArticle?.title,
      inCategoryOrFeed: preferences?.selected_scope === 'category' || preferences?.selected_scope === 'feed',
      isOverviewActive,
      inGlobalChat: chatTarget?.kind === 'global',
    }).map(localizeCommand)
  }, [preferences, isOverviewActive, chatTarget, client, localizeCommand])

  const allCommands = useMemo(() => {
    const visibleStatic = staticCommands.filter(cmd => !cmd.when || cmd.when())
    return [...contextCommands, ...visibleStatic]
  }, [contextCommands, staticCommands])

  // ── 各实体匹配计算 ──
  const matchedCommands = useMemo(() => {
    if (submenu) return []
    if (activeTab !== 'all' && activeTab !== 'commands') return []
    if (!trimmed) {
      return activeTab === 'commands'
        ? allCommands.map(cmd => ({ cmd, score: getFrecencyBoost(cmd.id), ranges: [] as MatchRange[] }))
        : []
    }
    const results: Array<{ cmd: CommandDescriptor; score: number; ranges: MatchRange[] }> = []
    for (const cmd of allCommands) {
      const m = scoreSearchableItem(trimmed, cmd.label, undefined, cmd.keywords)
      if (!m) continue
      results.push({ cmd, score: m.score + getFrecencyBoost(cmd.id), ranges: m.ranges })
    }
    results.sort((a, b) => b.score - a.score)
    return activeTab === 'all' ? results.slice(0, 6) : results
  }, [submenu, activeTab, trimmed, allCommands])

  const matchedSubscriptions = useMemo(() => {
    if (submenu) return []
    if (activeTab !== 'all' && activeTab !== 'subscriptions') return []
    const categories = navQuery.data?.categories ?? []
    const feeds = navQuery.data?.feeds ?? []
    const items: Array<{
      kind: 'category' | 'feed'
      id: string
      title: string
      unread: number
      iconData?: string
      score: number
      ranges: MatchRange[]
    }> = []

    for (const cat of categories) {
      const m = trimmed ? scoreSearchableItem(trimmed, cat.name, t('categories'), [cat.description]) : { score: 0, ranges: [] as MatchRange[] }
      if (!m) continue
      items.push({
        kind: 'category',
        id: cat.id,
        title: cat.name,
        unread: cat.unread,
        score: m.score + getFrecencyBoost(`category:${cat.id}`),
        ranges: m.ranges,
      })
    }
    for (const feed of feeds) {
      const m = trimmed ? scoreSearchableItem(trimmed, feed.title, t('palette_feed')) : { score: 0, ranges: [] as MatchRange[] }
      if (!m) continue
      items.push({
        kind: 'feed',
        id: feed.id,
        title: feed.title,
        unread: feed.unread,
        iconData: feed.icon_data,
        score: m.score + getFrecencyBoost(`feed:${feed.id}`),
        ranges: m.ranges,
      })
    }
    items.sort((a, b) => b.score - a.score || b.unread - a.unread)
    if (!trimmed && activeTab === 'all') return []
    return activeTab === 'all' ? items.slice(0, 6) : items.slice(0, 40)
  }, [submenu, activeTab, trimmed, navQuery.data, t])

  const matchedConversations = useMemo(() => {
    if (submenu) return []
    if (activeTab !== 'all' && activeTab !== 'ai') return []
    const list = conversationsQuery.data ?? []
    const results: Array<{ conv: Conversation; score: number; ranges: MatchRange[] }> = []
    for (const conv of list) {
      const title = conv.title || t('palette_unnamed')
      const m = trimmed ? scoreSearchableItem(trimmed, title, t('palette_chats')) : { score: 0, ranges: [] as MatchRange[] }
      if (!m) continue
      results.push({ conv, score: m.score + getFrecencyBoost(`conversation:${conv.id}`), ranges: m.ranges })
    }
    if (trimmed) results.sort((a, b) => b.score - a.score)
    if (!trimmed && activeTab === 'all') return []
    return activeTab === 'all' ? results.slice(0, 4) : results.slice(0, 20)
  }, [submenu, activeTab, trimmed, conversationsQuery.data, t])

  const matchedTasks = useMemo(() => {
    if (submenu) return []
    if (activeTab !== 'all' && activeTab !== 'ai') return []
    const list = tasksQuery.data ?? []
    const results: Array<{ task: ScheduledTask; score: number; ranges: MatchRange[] }> = []
    for (const task of list) {
      const m = trimmed
        ? scoreSearchableItem(trimmed, task.name, task.text, [t('common_tasks'), 'schedule', t(task.enabled ? 'palette_enabled' : 'palette_paused'), task.enabled ? '启用' : '暂停'])
        : { score: 0, ranges: [] as MatchRange[] }
      if (!m) continue
      results.push({ task, score: m.score + getFrecencyBoost(`task:${task.id}`), ranges: m.ranges })
    }
    if (trimmed) results.sort((a, b) => b.score - a.score)
    if (!trimmed && activeTab === 'all') return []
    return activeTab === 'all' ? results.slice(0, 3) : results.slice(0, 15)
  }, [submenu, activeTab, trimmed, tasksQuery.data, t])

  const matchedSkills = useMemo(() => {
    if (submenu) return []
    if (activeTab !== 'all' && activeTab !== 'ai') return []
    const list = skillsQuery.data ?? []
    const results: Array<{ skill: Skill; score: number; ranges: MatchRange[] }> = []
    for (const skill of list) {
      const m = trimmed
        ? scoreSearchableItem(trimmed, skill.name, skill.description, ['skill', '技能', skill.builtin ? t('common_builtin') : t('common_custom')])
        : { score: 0, ranges: [] as MatchRange[] }
      if (!m) continue
      results.push({ skill, score: m.score + getFrecencyBoost(`skill:${skill.name}`), ranges: m.ranges })
    }
    if (trimmed) results.sort((a, b) => b.score - a.score)
    if (!trimmed && activeTab === 'all') return []
    return activeTab === 'all' ? results.slice(0, 3) : results.slice(0, 15)
  }, [submenu, activeTab, trimmed, skillsQuery.data, t])

  const matchedSettings = useMemo(() => {
    if (submenu) return []
    if (activeTab !== 'all' && activeTab !== 'settings') return []
    if (!trimmed && activeTab === 'all') return []
    const res = searchSettingsRegistry(trimmed, t)
    return activeTab === 'all' ? res.slice(0, 5) : res
  }, [submenu, activeTab, trimmed, t])

  const matchedArticles = useMemo(() => {
    if (submenu || !shouldSearchArticles) return []
    return articlesQuery.data?.items ?? []
  }, [submenu, shouldSearchArticles, articlesQuery.data])

  const matchedNotes = useMemo(() => {
    if (submenu || !shouldSearchNotes) return []
    return notesQuery.data ?? []
  }, [submenu, shouldSearchNotes, notesQuery.data])

  const matchedThemes = useMemo(() => {
    if (submenu !== 'themes') return []
    const list = themesQuery.data ?? []
    const items = list.map(theme => {
      const m = trimmed ? scoreSearchableItem(trimmed, theme.manifest.name, theme.manifest.id, [theme.manifest.author || '', theme.builtin ? t('common_builtin') : t('common_custom')]) : { score: 0, ranges: [] as MatchRange[] }
      return m ? { theme, score: m.score, ranges: m.ranges } : null
    }).filter((x): x is NonNullable<typeof x> => x !== null)
    if (trimmed) items.sort((a, b) => b.score - a.score)
    return items
  }, [submenu, themesQuery.data, trimmed, t])

  const matchedTodayStyles = useMemo(() => {
    if (submenu !== 'today-style') return []
    return TODAY_STYLES.map(item => {
      const style = { ...item, label: t(`palette_${item.id}`), keywords: [...item.keywords, t(`layout_${item.id}`)] }
      const m = trimmed ? scoreSearchableItem(trimmed, style.label, style.id, style.keywords) : { score: 0, ranges: [] as MatchRange[] }
      return m ? { style, score: m.score, ranges: m.ranges } : null
    }).filter((x): x is NonNullable<typeof x> => x !== null)
  }, [submenu, trimmed, t])

  const recentEntries = useMemo(() => {
    if (!open || submenu || trimmed || activeTab !== 'all') return []
    const validCommandIds = new Set(allCommands.map(cmd => cmd.id))
    return getRecentPaletteEntries(12)
      .filter(entry => entry.kind !== 'command' || validCommandIds.has(entry.id))
      .slice(0, 6)
      .map(entry => {
        if (entry.kind !== 'setting') return entry
        const setting = SETTINGS_REGISTRY.find(item => item.id === entry.id)
        return setting ? { ...entry, title: translateSetting(setting, t).label } : entry
      })
  }, [open, submenu, trimmed, activeTab, allCommands, t])

  const recentKeys = useMemo(() => new Set(recentEntries.map(entry => entry.key)), [recentEntries])

  const quickNavCommands = useMemo(
    () => allCommands.filter(c => c.group === 'navigation' && !recentKeys.has(c.id)),
    [allCommands, recentKeys],
  )
  const quickActionCommands = useMemo(
    () => allCommands.filter(c => (c.group === 'actions' || c.group === 'appearance' || c.group === 'system') && !recentKeys.has(c.id)),
    [allCommands, recentKeys],
  )

  // ── 执行动作封装 ──
  function leaveSettingsAndChat() {
    const ws = useWorkspace.getState()
    if (ws.settingsOpen) ws.closeSettings()
    if (useChatTarget.getState().target?.kind === 'global') {
      useChatTarget.setState({ target: null })
    }
  }

  function executeCommand(cmd: CommandDescriptor) {
    if (cmd.submenu) {
      setSubmenuTransitioning(true)
      setSubmenu(cmd.submenu)
      setQuery('')
      setSelectedValue('')
      requestAnimationFrame(() => inputRef.current?.focus())
      return
    }
    recordPaletteUsage({ key: cmd.id, kind: 'command', id: cmd.id, title: cmd.label })
    closePalette()
    if (cmd.requiresReadingWorkspace) {
      leaveSettingsAndChat()
    }
    cmd.execute(client)
  }

  function openArticleItem(article: Article, inBrowser = false) {
    const currentQuery = debouncedQuery
    recordPaletteUsage({
      key: `article:${article.id}`,
      kind: 'article',
      id: article.id,
      title: article.translatedTitle || article.title,
      subtitle: article.feedTitle,
    })
    closePalette()
    if (inBrowser) {
      void readerAPI.open(article.id)
      return
    }
    leaveSettingsAndChat()
    cacheArticle(client, article)
    useWorkspace.getState().requestOpenArticle(article.id, currentQuery)
  }

  function openSubscription(kind: 'category' | 'feed', id: string, title: string, toggleView = false) {
    recordPaletteUsage({
      key: `${kind}:${id}`,
      kind,
      id,
      title,
      subtitle: kind === 'category' ? t('categories') : t('palette_feed'),
    })
    closePalette()
    leaveSettingsAndChat()
    const ws = useWorkspace.getState()
    ws.selectScope(kind, id)
    if (toggleView) {
      ws.patch({ reader_open: false })
      useWorkspace.setState({ categoryPage: kind === 'category' ? 'articles' : 'overview' })
    }
  }

  function openConversationItem(conv: Conversation) {
    const title = conv.title || t('palette_unnamed')
    recordPaletteUsage({ key: `conversation:${conv.id}`, kind: 'conversation', id: conv.id, title, subtitle: t('palette_chats') })
    closePalette()
    if (useWorkspace.getState().settingsOpen) useWorkspace.getState().closeSettings()
    openGlobalConversation(conv.id)
  }

  function openTaskItem(task: ScheduledTask) {
    recordPaletteUsage({ key: `task:${task.id}`, kind: 'task', id: task.id, title: task.name, subtitle: t('common_tasks') })
    closePalette()
    if (useWorkspace.getState().settingsOpen) useWorkspace.getState().closeSettings()
    void ChatAPI.ListScheduledConversations(task.id)
      .then(convs => {
        if (convs && convs.length > 0) {
          openGlobalConversation(convs[0].id)
        } else {
          openChat({ kind: 'global', id: '', label: t('chat') })
        }
      })
      .catch(() => openChat({ kind: 'global', id: '', label: t('chat') }))
  }

  function openSkillItem(skill: Skill, useInChat = false) {
    if (useInChat && (skillsQuery.isFetching || !skillsQuery.isSuccess)) {
      toastFeedback(t('palette_skillError'))
      return
    }
    if (useInChat && !skill.enabled) {
      toastFeedback(t('palette_skillOff'))
      return
    }
    recordPaletteUsage({ key: `skill:${skill.name}`, kind: 'skill', id: skill.name, title: skill.name, subtitle: 'Skill' })
    closePalette()
    if (useInChat) {
      if (useWorkspace.getState().settingsOpen) useWorkspace.getState().closeSettings()
      openGlobalChatWithSkill(skill.name)
      return
    }
    useWorkspace.getState().showSettings('skills', { matchText: skill.name })
  }

  function openNoteItem(note: Highlight) {
    closePalette()
    leaveSettingsAndChat()
    void libraryAPI.article(note.article_id).then(article => {
      cacheArticle(client, article)
      useWorkspace.setState({ overviewNote: { article: note.article_id, id: note.id } })
      useWorkspace.getState().requestOpenArticle(article.id)
    }).catch(() => {
      useWorkspace.getState().selectScope('notes')
    })
  }

  function openSettingItem(tab: Parameters<ReturnType<typeof useWorkspace.getState>['showSettings']>[0], id: string, label: string, matchText?: string) {
    recordPaletteUsage({ key: `setting:${id}`, kind: 'setting', id, title: label, subtitle: t('settings') })
    closePalette()
    useWorkspace.getState().showSettings(tab, { settingId: id, matchText })
  }

  function executeRecent(entry: RecentPaletteEntry) {
    if (entry.kind === 'command') {
      const found = allCommands.find(c => c.id === entry.id)
      if (found) executeCommand(found)
      return
    }
    if (entry.kind === 'category' || entry.kind === 'feed') {
      openSubscription(entry.kind, entry.id, entry.title)
      return
    }
    if (entry.kind === 'conversation') {
      closePalette()
      if (useWorkspace.getState().settingsOpen) useWorkspace.getState().closeSettings()
      openGlobalConversation(entry.id)
      return
    }
    if (entry.kind === 'article') {
      closePalette()
      leaveSettingsAndChat()
      void libraryAPI.article(entry.id).then(article => {
        cacheArticle(client, article)
        useWorkspace.getState().requestOpenArticle(article.id)
      }).catch(error => {
        if (error instanceof APIError && error.code === 'NotFound') {
          removePaletteEntry(entry.key)
          toastFeedback(t('palette_goneArticle'))
        } else {
          toastFeedback(t('palette_readError'))
        }
      })
      return
    }
    if (entry.kind === 'skill') {
      closePalette()
      useWorkspace.getState().showSettings('skills', { matchText: entry.id })
      return
    }
    if (entry.kind === 'task') {
      if (tasksQuery.isFetching) {
        toastFeedback(t('palette_loading'))
        return
      }
      if (!tasksQuery.isSuccess) {
        toastFeedback(t('palette_taskError'))
        void tasksQuery.refetch()
        return
      }
      const task = tasksQuery.data.find(t => t.id === entry.id)
      if (task) openTaskItem(task)
      else {
        removePaletteEntry(entry.key)
        closePalette()
        toastFeedback(t('palette_goneTask'))
      }
      return
    }
    if (entry.kind === 'setting') {
      const found = SETTINGS_REGISTRY.find(s => s.id === entry.id)
      if (found) openSettingItem(found.tab, found.id, translateSetting(found, t).label, found.matchText)
      else removePaletteEntry(entry.key)
    }
  }

  function commitTheme(themeId: string) {
    themeRequest += 1
    themeCommittedRef.current = true
    themePreviewedRef.current = false
    const key = effectiveDark ? 'dark_theme_id' : 'light_theme_id'
    useWorkspace.getState().patch({ [key]: themeId })
    closePalette()
  }

  function commitTodayStyle(styleId: string) {
    useWorkspace.getState().patch({ today_style: styleId })
    closePalette()
  }

  function saveURL(url: string) {
    closePalette()
    useWorkspace.getState().openSaveURL(url)
  }

  function askAI(text: string) {
    const q = text.trim()
    if (!q) return
    closePalette()
    if (useWorkspace.getState().settingsOpen) useWorkspace.getState().closeSettings()
    askGlobalAI(q)
  }

  // ── 输入变更：支持前缀自动切换 Tab ──
  function handleQueryChange(next: string) {
    if (!submenu && activeTab === 'all' && next.length === 1 && PREFIX_TO_TAB[next]) {
      setActiveTab(PREFIX_TO_TAB[next])
      setQuery('')
      return
    }
    setQuery(next)
  }

  // ── 键盘增强：Tab 切页、Backspace 退回、Esc 逐级返回、Cmd/Ctrl+Enter 扩展动作 ──
  function handleInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return

    if (event.key === 'Tab' && !submenu) {
      event.preventDefault()
      const idx = tabs.findIndex(t => t.id === activeTab)
      const nextIdx = (idx + (event.shiftKey ? -1 : 1) + tabs.length) % tabs.length
      setActiveTab(tabs[nextIdx].id)
      return
    }

    if (event.key === 'Backspace' && query === '') {
      if (submenu) {
        event.preventDefault()
        restoreThemeIfPreviewed()
        setSubmenuTransitioning(true)
        setSubmenu(null)
        return
      }
      if (activeTab !== 'all') {
        event.preventDefault()
        setActiveTab('all')
        return
      }
    }

    if (event.key === 'Escape' && submenu) {
      event.preventDefault()
      event.stopPropagation()
      restoreThemeIfPreviewed()
      setSubmenuTransitioning(true)
      setSubmenu(null)
      setQuery('')
      return
    }

    // 旧占位项不参与普通回车和扩展操作。未选中旧结果时仍可主动询问 AI。
    if (event.key === 'Enter' && isAsyncPending &&
        (selectedValue.startsWith('article:') || selectedValue.startsWith('note:'))) {
      event.preventDefault()
      return
    }

    // Cmd/Ctrl + Enter 扩展动作
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault()
      if (selectedValue.startsWith('article:')) {
        const id = selectedValue.slice('article:'.length)
        const art = matchedArticles.find(a => a.id === id)
        if (art) {
          openArticleItem(art, true)
          return
        }
      }
      if (selectedValue.startsWith('category:') || selectedValue.startsWith('feed:')) {
        const kind: 'category' | 'feed' = selectedValue.startsWith('category:') ? 'category' : 'feed'
        const id = selectedValue.slice(kind.length + 1)
        const sub = matchedSubscriptions.find(s => s.kind === kind && s.id === id)
        if (sub) {
          openSubscription(kind, id, sub.title, true)
          return
        }
      }
      if (selectedValue.startsWith('skill:')) {
        const name = selectedValue.slice('skill:'.length)
        const skill = matchedSkills.find(s => s.skill.name === name)?.skill
        if (skill) {
          openSkillItem(skill, true)
          return
        }
      }
      if (trimmed) {
        askAI(trimmed)
      }
      return
    }

    // 异步检索进行中（防抖未触发 / 请求未完成 / 仍在展示旧占位数据）时，阻止按 Enter 误打开旧文章或误发 AI
    if (event.key === 'Enter' && isAsyncPending) {
      if (
        activeTab === 'articles' ||
        activeTab === 'notes' ||
        !hasAnyResults
      ) {
        event.preventDefault()
        return
      }
    }

    // 仅在全部检索均已完成且无匹配结果时，回车兜底询问 AI
    if (event.key === 'Enter' && trimmed && !isAsyncPending && listRef.current?.querySelector('[data-slot="command-empty"]')) {
      event.preventDefault()
      askAI(trimmed)
    }
  }

  const hasAnyResults = submenu
    ? (submenu === 'themes' ? matchedThemes.length > 0 : matchedTodayStyles.length > 0)
    : (
        isURL ||
        matchedCommands.length > 0 ||
        matchedSubscriptions.length > 0 ||
        matchedArticles.length > 0 ||
        matchedConversations.length > 0 ||
        matchedTasks.length > 0 ||
        matchedSkills.length > 0 ||
        matchedNotes.length > 0 ||
        matchedSettings.length > 0 ||
        (!trimmed && activeTab === 'all' && (contextCommands.length > 0 || recentEntries.length > 0 || allCommands.length > 0))
      )

  const currentTabMeta = tabs.find(t => t.id === activeTab)
  const placeholder = submenu === 'themes'
    ? t(effectiveDark ? 'palette_findDark' : 'palette_findLight')
    : submenu === 'today-style'
      ? t('palette_choose')
      : activeTab === 'all'
        ? t('palette_find')
        : t('searchLabel', { label: currentTabMeta?.label ?? '' }) + '…'

  const overlayInitial = motionMode === 'off' ? false : { opacity: 0 }
  const overlayAnimate = {
    opacity: 1,
    transition: motionMode === 'off'
      ? { duration: 0 }
      : motionMode === 'subtle'
        ? { duration: 0.1 }
        : { duration: 0.2, ease: EASE_STANDARD },
  }
  const overlayExit = {
    opacity: 0,
    transition: motionMode === 'off'
      ? { duration: 0 }
      : motionMode === 'subtle'
        ? { duration: 0.08 }
        : { duration: 0.16, ease: [0.4, 0, 1, 1] as const },
  }

  const panelInitial = motionMode === 'off'
    ? false
    : motionMode === 'subtle'
      ? { opacity: 0 }
      : { opacity: 0, y: -16, scale: 0.94, filter: 'blur(4px)' }
  const panelAnimate = motionMode === 'off'
    ? { opacity: 1, transition: { duration: 0 } }
    : motionMode === 'subtle'
      ? { opacity: 1, transition: { duration: 0.1 } }
      : {
          opacity: 1,
          y: 0,
          scale: 1,
          filter: 'blur(0px)',
          transition: {
            y: { type: 'spring' as const, stiffness: 460, damping: 30, mass: 0.85 },
            scale: { type: 'spring' as const, stiffness: 460, damping: 30, mass: 0.85 },
            opacity: { duration: 0.18, ease: EASE_STANDARD },
            filter: { duration: 0.18, ease: EASE_STANDARD },
          },
        }
  const panelExit = motionMode === 'off'
    ? { opacity: 0, transition: { duration: 0 } }
    : motionMode === 'subtle'
      ? { opacity: 0, transition: { duration: 0.08 } }
      : {
          opacity: 0,
          y: -10,
          scale: 0.96,
          filter: 'blur(2px)',
          transition: { duration: 0.15, ease: [0.32, 0, 0.67, 0] as const },
        }

  return (
    <Dialog
      open={open}
      onOpenChange={value => {
        if (!value) closePalette()
        else useWorkspace.setState({ paletteOpen: true })
      }}
    >
      <AnimatePresence onExitComplete={handleExitComplete}>
        {open && (
          <DialogPrimitive.Portal key="command-palette-portal" forceMount>
            <DialogPrimitive.Overlay forceMount asChild>
              <motion.div
                data-slot="dialog-overlay"
                className="command-dialog-overlay fixed inset-0 isolate z-50"
                initial={overlayInitial}
                animate={overlayAnimate}
                exit={overlayExit}
              />
            </DialogPrimitive.Overlay>
            <DialogPrimitive.Content
              forceMount
              asChild
              onPointerDownOutside={event => {
                const target = event.detail.originalEvent.target
                if (target instanceof Element && target.closest('[data-slot="toast"]')) {
                  event.preventDefault()
                }
              }}
              onEscapeKeyDown={event => {
                if (submenu) {
                  event.preventDefault()
                  restoreThemeIfPreviewed()
                  setSubmenuTransitioning(true)
                  setSubmenu(null)
                  setQuery('')
                  requestAnimationFrame(() => inputRef.current?.focus())
                }
              }}
              onCloseAutoFocus={event => {
                event.preventDefault()
                const state = useWorkspace.getState()
                if (!handedOffToSettings.current && !state.paletteOpen && !state.settingsOpen && useChatTarget.getState().target?.kind !== 'global') {
                  document.getElementById(state.preferences?.sidebar_collapsed ? 'sidebar-toggle' : 'open-command')?.focus()
                }
              }}
            >
              <motion.div
                data-slot="dialog-content"
                className="command-dialog fixed inset-x-0 z-50 mx-auto flex flex-col overflow-hidden rounded-2xl text-sm text-popover-foreground outline-none"
                initial={panelInitial}
                animate={panelAnimate}
                exit={panelExit}
              >
                <DialogHeader className="sr-only">
                  <DialogTitle>{t('nav_palette')}</DialogTitle>
                  <DialogDescription>{t('palette_description')}</DialogDescription>
                </DialogHeader>

                <Command
                  label={t('common_search')}
                  shouldFilter={false}
                  vimBindings={false}
                  value={selectedValue}
                  onValueChange={setSelectedValue}
                  className="rounded-2xl! bg-transparent! p-0!"
                >
                  {/* 顶部输入区 */}
                  <div className="flex items-center gap-1.5 border-b border-border/60 px-2.5 py-2">
                    {submenu && (
                      <button
                        type="button"
                        onClick={() => {
                          restoreThemeIfPreviewed()
                          setSubmenuTransitioning(true)
                          setSubmenu(null)
                          setQuery('')
                          inputRef.current?.focus()
                        }}
                        className="inline-flex shrink-0 items-center gap-1 rounded-md bg-foreground/[0.07] px-2 py-1 text-xs font-medium text-foreground transition-colors hover:bg-foreground/[0.12]"
                      >
                        <ArrowLeft className="size-3" />
                        <span>{submenu === 'themes' ? t('palette_theme') : t('palette_style')}</span>
                      </button>
                    )}
            {!submenu && !showTabs && activeTab !== 'all' && (
              <button
                type="button"
                onClick={() => setActiveTab('all')}
                className="inline-flex shrink-0 items-center gap-1 rounded-md bg-primary/12 px-2 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/20"
              >
                <span>{currentTabMeta?.label}</span>
                <X className="size-3" />
              </button>
            )}
            <div className="min-w-0 flex-1 [&_[data-slot=command-input-wrapper]]:p-0! [&_[data-slot=input-group]]:border-0! [&_[data-slot=input-group]]:bg-transparent! [&_[data-slot=input-group]]:h-8!">
              <CommandInput
                ref={inputRef}
                placeholder={placeholder}
                aria-label={t('common_search')}
                value={query}
                onValueChange={handleQueryChange}
                onKeyDown={handleInputKeyDown}
              />
            </div>
            {asyncLoading && <Loader2 className="size-3.5 shrink-0 animate-spin text-muted-foreground" aria-hidden="true" />}
          </div>

          {/* 顶部紧凑分类 Tab 栏（IDEA Search Everywhere 风格，可在设置中隐藏） */}
          {!submenu && showTabs && (
            <div className="border-b border-border/60 px-2.5 py-1.5">
              <Tabs value={activeTab} onValueChange={value => {
                setActiveTab(value as PaletteTab)
                requestAnimationFrame(() => inputRef.current?.focus())
              }} className="gap-0">
                <TabsList aria-label={t('palette_tabs')} className="w-full justify-start">
                  {tabs.map(tab => (
                    <TabsTrigger
                      key={tab.id}
                      value={tab.id}
                      onClick={() => inputRef.current?.focus()}
                      className="flex-none px-2.5 py-1 text-xs font-normal data-[state=active]:font-medium"
                    >
                      {tab.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </div>
          )}

          {/* 结果列表 */}
          <CommandList ref={listRef} label={t('palette_results')} className="max-h-[min(420px,54vh)] p-1.5">
            <motion.div
              key={submenu ?? 'root'}
              initial={submenuTransitioning && motionMode === 'full' ? { opacity: 0, x: submenu ? 14 : -10 } : false}
              animate={{ opacity: 1, x: 0 }}
              transition={motionMode === 'full' ? { duration: 0.16, ease: EASE_STANDARD } : { duration: 0 }}
            >
            {!hasAnyResults && (
              <CommandEmpty className={trimmed ? 'p-1.5 text-left' : 'py-8 text-center text-sm text-muted-foreground'}>
                {trimmed ? (
                  <div className="space-y-1">
                    <p className="px-2 pt-1 text-xs text-muted-foreground">{t('palette_none')}</p>
                    {isURL && (
                      <button
                        type="button"
                        onClick={() => saveURL(trimmed)}
                        className="flex w-full items-center gap-2 rounded-lg bg-foreground/[0.06] px-2 py-1.5 text-left text-sm text-foreground transition-colors hover:bg-foreground/[0.11]"
                      >
                        <BookmarkPlus className="size-4 shrink-0 text-primary" />
                        <span className="min-w-0 flex-1 truncate">{t('palette_save', { url: trimmed })}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => askAI(trimmed)}
                      className="flex w-full items-center gap-2 rounded-lg bg-foreground/[0.06] px-2 py-1.5 text-left text-sm text-foreground transition-colors hover:bg-foreground/[0.11]"
                    >
                      <AnimatedGlyph meaning="ai" className="size-4 shrink-0 text-primary [&_svg]:size-4" />
                      <span className="min-w-0 flex-1 truncate">{t('palette_ask', { query: trimmed })}</span>
                      <Kbd data-slot="command-shortcut" aria-hidden="true" className="ml-auto shrink-0">Enter</Kbd>
                    </button>
                  </div>
                ) : t('palette_empty')}
              </CommandEmpty>
            )}

            {/* ── 二级子菜单：切换主题 ── */}
            {submenu === 'themes' && (
              <CommandGroup heading={t(effectiveDark ? 'palette_dark' : 'palette_light')}>
                {matchedThemes.map(({ theme, ranges }) => {
                  const themeId = theme.manifest.id
                  const isActive = themeId === activeThemeId
                  return (
                    <CommandItem
                      key={themeId}
                      value={`theme:${themeId}`}
                      onSelect={() => commitTheme(themeId)}
                    >
                      <Palette className="size-4 shrink-0 text-muted-foreground" />
                      <HighlightText text={theme.manifest.name} ranges={ranges} className="truncate" />
                      <span className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground">
                        {!theme.builtin && <span>{t('common_custom')}</span>}
                        {isActive && <Check className="size-3.5 text-primary" />}
                      </span>
                    </CommandItem>
                  )
                })}
              </CommandGroup>
            )}

            {/* ── 二级子菜单：Today 风格 ── */}
            {submenu === 'today-style' && (
              <CommandGroup heading={t('palette_style')}>
                {matchedTodayStyles.map(({ style, ranges }) => {
                  const isActive = (preferences?.today_style || 'bento') === style.id
                  return (
                    <CommandItem
                      key={style.id}
                      value={`today-style:${style.id}`}
                      onSelect={() => commitTodayStyle(style.id)}
                    >
                      <Sun className="size-4 shrink-0 text-muted-foreground" />
                      <HighlightText text={style.label} ranges={ranges} className="truncate" />
                      {isActive && <Check className="ml-auto size-3.5 text-primary" />}
                    </CommandItem>
                  )
                })}
              </CommandGroup>
            )}

            {/* ── URL 智能识别 ── */}
            {!submenu && isURL && (activeTab === 'all' || activeTab === 'commands') && (
              <CommandGroup heading={t('palette_links')}>
                <CommandItem value={`url:save:${trimmed}`} onSelect={() => saveURL(trimmed)}>
                  <BookmarkPlus className="size-4 shrink-0 text-primary" />
                  <span className="min-w-0 flex-1 truncate">{t('palette_save', { url: trimmed })}</span>
                </CommandItem>
                <CommandItem
                  value={`url:feed:${trimmed}`}
                  onSelect={() => {
                    closePalette()
                    useWorkspace.getState().showSettings('feeds')
                  }}
                >
                  <Rss className="size-4 shrink-0 text-primary" />
                  <span className="min-w-0 flex-1 truncate">{t('palette_rss')}</span>
                </CommandItem>
              </CommandGroup>
            )}

            {/* ── 空态（全部）：当前上下文 + 最近访问 + 常用导航 ── */}
            {!submenu && !trimmed && activeTab === 'all' && (
              <>
                {contextCommands.length > 0 && (
                  <CommandGroup heading={t('palette_context')}>
                    {contextCommands.map(cmd => (
                      <CommandItem
                        key={cmd.id}
                        value={cmd.id}
                        aria-keyshortcuts={cmd.shortcutKeys}
                        onSelect={() => executeCommand(cmd)}
                      >
                        <AnimatedGlyph meaning={cmd.icon} className="size-4 shrink-0 [&_svg]:size-4" />
                        <span className="truncate">{cmd.label}</span>
                        <ShortcutBadge label={cmd.shortcut} />
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}

                {recentEntries.length > 0 && (
                  <>
                    {contextCommands.length > 0 && <CommandSeparator />}
                    <CommandGroup heading={t('palette_recent')}>
                      {recentEntries.map(entry => {
                        const recentCmd = entry.kind === 'command' ? allCommands.find(c => c.id === entry.id) : undefined
                        const subtitle = ({
                          category: t('categories'), feed: t('palette_feed'), conversation: t('palette_chats'),
                          task: t('common_tasks'), setting: t('settings'),
                        } as Partial<Record<typeof entry.kind, string>>)[entry.kind] ?? entry.subtitle
                        return (
                          <CommandItem
                            key={entry.key}
                            value={`recent:${entry.key}`}
                            aria-keyshortcuts={recentCmd?.shortcutKeys}
                            onSelect={() => executeRecent(entry)}
                          >
                            <Clock className="size-3.5 shrink-0 text-muted-foreground" />
                            <span className="min-w-0 flex-1 truncate">{recentCmd?.label ?? entry.title}</span>
                            {recentCmd?.shortcut ? (
                              <ShortcutBadge label={recentCmd.shortcut} />
                            ) : subtitle ? (
                              <span className="ml-2 shrink-0 text-xs text-muted-foreground">{subtitle}</span>
                            ) : null}
                          </CommandItem>
                        )
                      })}
                    </CommandGroup>
                  </>
                )}

                {(contextCommands.length > 0 || recentEntries.length > 0) && <CommandSeparator />}
                <CommandGroup heading={t('palette_frequent')}>
                  {quickNavCommands.map(cmd => (
                    <CommandItem
                      key={cmd.id}
                      value={cmd.id}
                      aria-keyshortcuts={cmd.shortcutKeys}
                      onSelect={() => executeCommand(cmd)}
                    >
                      <AnimatedGlyph meaning={cmd.icon} className="size-4 shrink-0 [&_svg]:size-4" />
                      <span className="truncate">{cmd.label}</span>
                      <ShortcutBadge label={cmd.shortcut} />
                    </CommandItem>
                  ))}
                </CommandGroup>
                <CommandSeparator />
                <CommandGroup heading={t('palette_apps')}>
                  {quickActionCommands.map(cmd => (
                    <CommandItem
                      key={cmd.id}
                      value={cmd.id}
                      aria-keyshortcuts={cmd.shortcutKeys}
                      onSelect={() => executeCommand(cmd)}
                    >
                      <AnimatedGlyph meaning={cmd.icon} className="size-4 shrink-0 [&_svg]:size-4" />
                      <span className="truncate">{cmd.label}</span>
                      <ShortcutBadge label={cmd.shortcut} />
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}

            {/* ── 命令 ── */}
            {!submenu && matchedCommands.length > 0 && (
              <CommandGroup heading={t('palette_commands')}>
                {matchedCommands.map(({ cmd, ranges }) => (
                  <CommandItem
                    key={cmd.id}
                    value={cmd.id}
                    aria-keyshortcuts={cmd.shortcutKeys}
                    onSelect={() => executeCommand(cmd)}
                  >
                    <AnimatedGlyph meaning={cmd.icon} className="size-4 shrink-0 [&_svg]:size-4" />
                    <HighlightText text={cmd.label} ranges={ranges} className="min-w-0 flex-1 truncate" />
                    <ShortcutBadge label={cmd.shortcut} />
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {/* ── 订阅与分类 ── */}
            {!submenu && matchedSubscriptions.length > 0 && (
              <CommandGroup heading={t('palette_sources')}>
                {matchedSubscriptions.map(item => (
                  <CommandItem
                    key={`${item.kind}:${item.id}`}
                    value={`${item.kind}:${item.id}`}
                    onSelect={() => openSubscription(item.kind, item.id, item.title)}
                  >
                    {item.kind === 'category' ? (
                      <Folder className="size-4 shrink-0 text-muted-foreground" />
                    ) : item.iconData ? (
                      <img src={item.iconData} alt="" className="size-4 shrink-0 rounded-sm object-cover" />
                    ) : (
                      <Rss className="size-4 shrink-0 text-muted-foreground" />
                    )}
                    <HighlightText text={item.title} ranges={item.ranges} className="min-w-0 flex-1 truncate" />
                    <span className="ml-2 shrink-0 text-xs text-muted-foreground">
                      {item.unread > 0 ? t('palette_unread', { n: String(item.unread) }) : item.kind === 'category' ? t('categories') : t('feeds')}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {/* ── 文章 ── */}
            {!submenu && matchedArticles.length > 0 && (
              <CommandGroup heading={t('menu_article')}>
                {matchedArticles.map(article => {
                  const hasTranslated = Boolean(article.translatedTitle)
                  const displayTitle = hasTranslated ? article.translatedTitle! : article.title
                  const backendRanges = hasTranslated ? article.translatedTitleMatches : article.titleMatches
                  const titleRanges = backendRanges && backendRanges.length > 0
                    ? backendRanges
                    : (trimmed ? fuzzyMatchText(displayTitle, trimmed)?.ranges.map(([start, end]) => ({ start, end })) : undefined)
                  const snippet = article.matchSnippet && article.matchSnippet.matches.length > 0 ? article.matchSnippet : undefined
                  return (
                    <CommandItem
                      key={article.id}
                      value={`article:${article.id}`}
                      onSelect={() => openArticleItem(article)}
                    >
                      <FileText className="size-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate">
                          <ArticleHighlightText text={displayTitle} ranges={titleRanges} />
                        </div>
                        {snippet && (
                          <div className="truncate text-xs text-muted-foreground">
                            <ArticleHighlightText text={snippet.text} ranges={snippet.matches} />
                          </div>
                        )}
                      </div>
                      <span className="ml-2 max-w-36 shrink-0 truncate text-xs text-muted-foreground">
                        {article.feedTitle}
                      </span>
                    </CommandItem>
                  )
                })}
                {trimmed && (
                  <CommandItem
                    value={`article-view-all:${trimmed}`}
                    onSelect={() => {
                      pushSearchHistory(trimmed)
                      closePalette()
                      leaveSettingsAndChat()
                      const ws = useWorkspace.getState()
                      if (ws.preferences?.selected_scope === 'today' || ws.preferences?.selected_scope === 'notes') {
                        ws.selectScope('all')
                      }
                      useWorkspace.setState({
                        search: trimmed,
                        searchOpen: true,
                        searchScopeOverride: 'all',
                        searchSourceFilter: null,
                        searchTimeRange: 'all',
                        readFilter: 'all',
                        favoriteFilter: 'all',
                        sort: 'relevance',
                      })
                      requestAnimationFrame(() => document.getElementById('article-search')?.focus())
                    }}
                  >
                    <Search className="size-4 shrink-0 text-primary" />
                    <span className="min-w-0 flex-1 truncate text-primary">{t('search_viewAllResults')}</span>
                  </CommandItem>
                )}
              </CommandGroup>
            )}

            {/* ── AI 会话 ── */}
            {!submenu && matchedConversations.length > 0 && (
              <CommandGroup heading={t('palette_chats')}>
                {matchedConversations.map(({ conv, ranges }) => (
                  <CommandItem
                    key={conv.id}
                    value={`conv:${conv.id}`}
                    onSelect={() => openConversationItem(conv)}
                  >
                    <MessageSquare className="size-4 shrink-0 text-muted-foreground" />
                    <HighlightText text={conv.title || t('palette_unnamed')} ranges={ranges} className="min-w-0 flex-1 truncate" />
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {/* ── 定时任务 ── */}
            {!submenu && matchedTasks.length > 0 && (
              <CommandGroup heading={t('common_tasks')}>
                {matchedTasks.map(({ task, ranges }) => (
                  <CommandItem
                    key={task.id}
                    value={`task:${task.id}`}
                    onSelect={() => openTaskItem(task)}
                  >
                    <Clock className="size-4 shrink-0 text-muted-foreground" />
                    <HighlightText text={task.name} ranges={ranges} className="min-w-0 flex-1 truncate" />
                    <span className="ml-2 shrink-0 text-xs text-muted-foreground">
                      {task.enabled ? t('palette_enabled') : t('palette_paused')}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {/* ── Skills ── */}
            {!submenu && matchedSkills.length > 0 && (
              <CommandGroup heading="Skills">
                {matchedSkills.map(({ skill, ranges }) => (
                  <CommandItem
                    key={skill.name}
                    value={`skill:${skill.name}`}
                    onSelect={() => openSkillItem(skill)}
                  >
                    <Blocks className="size-4 shrink-0 text-muted-foreground" />
                    <HighlightText text={skill.name} ranges={ranges} className="shrink-0" />
                    {skill.description && (
                      <span className="ml-2 min-w-0 flex-1 truncate text-xs text-muted-foreground">
                        {skill.description}
                      </span>
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {/* ── 高亮与笔记 ── */}
            {!submenu && matchedNotes.length > 0 && (
              <CommandGroup heading={t('notes_title')}>
                {matchedNotes.map(note => (
                  <CommandItem
                    key={note.id}
                    value={`note:${note.id}`}
                    onSelect={() => openNoteItem(note)}
                  >
                    <Highlighter className="size-4 shrink-0 text-muted-foreground" />
                    <HighlightText text={note.note || note.exact} ranges={trimmed ? fuzzyMatchText(note.note || note.exact, trimmed)?.ranges : undefined} className="min-w-0 flex-1 truncate" />
                    <span className="ml-2 max-w-36 shrink-0 truncate text-xs text-muted-foreground">
                      {note.article_title}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {/* ── 设置 ── */}
            {!submenu && matchedSettings.length > 0 && (
              <CommandGroup heading={t('settings')}>
                {matchedSettings.map(({ item, ranges }) => (
                  <CommandItem
                    key={item.id}
                    value={`setting:${item.id}`}
                    onSelect={() => openSettingItem(item.tab, item.id, item.label, item.matchText)}
                  >
                    <Settings className="size-4 shrink-0 text-muted-foreground" />
                    <HighlightText text={item.label} ranges={ranges} className="min-w-0 flex-1 truncate" />
                    <span className="ml-2 shrink-0 text-xs text-muted-foreground">
                      {item.tabTitle}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {/* ── 兜底：直接询问 AI ── */}
            {!submenu && trimmed && hasAnyResults && (activeTab === 'all' || activeTab === 'ai') && (
              <>
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem value={`ask-ai:${trimmed}`} onSelect={() => askAI(trimmed)}>
                    <Sparkles className="size-4 shrink-0 text-primary" />
                    <span className="min-w-0 flex-1 truncate">{t('palette_ask', { query: trimmed })}</span>
                  </CommandItem>
                </CommandGroup>
              </>
            )}
            </motion.div>
          </CommandList>
                </Command>
              </motion.div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </Dialog>
  )
}
