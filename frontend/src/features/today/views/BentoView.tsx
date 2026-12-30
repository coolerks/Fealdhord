import { useLocale, useUI } from '@/i18n'
import { useMemo, useState } from 'react'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  BarChart3,
  Bell,
  Blocks,
  Bookmark,
  BotMessageSquare,
  CalendarClock,
  Check,
  CheckCheck,
  ChevronDown,
  Clock,
  Command,
  FileText,
  FolderPlus,
  HardDrive,
  Highlighter,
  Languages,
  Link2,
  LoaderCircle,
  Monitor,
  Moon,
  Palette,
  RefreshCw,
  Rss,
  Shuffle,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Webhook,
} from 'lucide-react'
import { AnimatedNumber } from '@/components/animated-number'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { useArticleAISettings } from '@/features/article-ai/settings-query'
import { useNavigation } from '@/features/categories/use-navigation'
import { openChat, openGlobalConversation } from '@/features/chat/chat-scope'
import { FeedIcon } from '@/features/feeds/FeedIcon'
import { markQueryReadWithUndo } from '@/lib/batch-read'
import { defaultTranslationProviders } from '@/lib/translation-api'
import { cn } from '@/lib/utils'
import { useRefresh } from '@/stores/refresh'
import { useWorkspace } from '@/stores/workspace'
import * as AppAgentAPI from '../../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/api'
import * as ArticleAIAPI from '../../../../bindings/github.com/coolerks/Fealdhord/internal/articleai/api'
import * as ChatAPI from '../../../../bindings/github.com/coolerks/Fealdhord/internal/chat/api'
import * as NotificationAPI from '../../../../bindings/github.com/coolerks/Fealdhord/internal/notification/api'
import { EmptyDateBanner, TodayCover, todayCoverSrc } from '../TodayModules'
import { todayQueryRoot } from '../today-api'
import { formatFrequency, formatDayKey, formatPeriod, formatDuration, formatTimeShort, type ArticleItem, type TodayViewSharedProps } from '../today-types'

type FeedViewTab = 'picks' | 'all' | 'read_later' | 'topics'
type MemoryTab = 'on_this_day' | 'notes' | 'rare'

function formatCompactBarDuration(seconds: number, locale: string): string {
  const s = Math.max(0, Math.round(seconds))
  if (s === 0) return '—'
  const fmt = (value: number, unit: 'second' | 'minute' | 'hour', maxFrac = 0) =>
    new Intl.NumberFormat(locale, {
      style: 'unit',
      unit,
      unitDisplay: 'narrow',
      maximumFractionDigits: maxFrac,
    }).format(value)
  if (s < 60) return fmt(s, 'second')
  const minutes = Math.round(s / 60)
  if (minutes < 60) return fmt(minutes, 'minute')
  return fmt(Number((minutes / 60).toFixed(1)), 'hour', 1)
}

function formatNextRun(uiText: ReturnType<typeof useUI>, locale: string, ms?: number): string {
  if (!ms || ms <= 0) return uiText('hub_unscheduled')
  const diff = ms - Date.now()
  if (diff <= 0) return uiText('hub_soon')
  const mins = Math.round(diff / 60_000)
  const relative = new Intl.RelativeTimeFormat(locale)
  if (mins < 60) return relative.format(mins, 'minute')
  const hours = Math.floor(mins / 60)
  if (hours < 24) return relative.format(hours, 'hour')
  return new Date(ms).toLocaleString(locale, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })

}

function featuredStateLabel(uiText: ReturnType<typeof useUI>, state?: string): { text: string; active: boolean } {
  switch (state) {
    case 'ready':
    case 'running':
      return { text: uiText('hub_running'), active: true }
    case 'paused':
      return { text: uiText('palette_paused'), active: false }
    case 'backoff':
      return { text: uiText('hub_backoff'), active: false }
    case 'disabled':
      return { text: uiText('hub_off'), active: false }
    case 'unconfigured':
      return { text: uiText('hub_noModel'), active: false }
    default:
      return { text: uiText('hub_idle'), active: true }
  }
}

/**
 * C 端「资讯 + 全景状态 + 原地控制」个人工作台（Home Hub）：
 * - 顶部 6 格全景实时状态矩阵（今日消化 / 阅读与连续 / 全库资产 / 订阅健康 / AI与翻译 / 自动化与扩展）
 * - 左栏（7/12）：今日简报 + 快捷 AI 提问与最近会话续聊 + 清爽资讯流
 * - 右栏（5/12）：原地快捷控制开关 & 即时操作 + 自动化/MCP/技能实时状态 + 7 天趋势与订阅雷达 + 个人沉淀 + 全应用直达
 */
export function BentoView(props: TodayViewSharedProps) {
  const uiText = useUI()
  const locale = useLocale()
  const { snapshot, visibleModules, onOpenArticle, onToggleRead, onToggleFavorite } = props
  const show = (id: Parameters<typeof visibleModules.has>[0]) => visibleModules.has(id)

  const client = useQueryClient()
  const nav = useNavigation().data
  const aiSettings = useArticleAISettings().data
  const refreshPending = useRefresh(s => s.pending)
  const preferences = useWorkspace(s => s.preferences)
  const patch = useWorkspace(s => s.patch)
  const showSettings = useWorkspace(s => s.showSettings)
  const selectScope = useWorkspace(s => s.selectScope)

  // 拉取全应用实时子系统状态（全部复用现有只读绑定，轻量且带缓存）
  const { data: featuredStatus } = useQuery({
    queryKey: ['workbench', 'featured-status'],
    queryFn: () => ArticleAIAPI.FeaturedStatus(),
    staleTime: 30_000,
    retry: false,
  })
  const { data: scheduledTasks } = useQuery({
    queryKey: ['workbench', 'tasks'],
    queryFn: async () => (await NotificationAPI.ListTasks()) ?? [],
    staleTime: 30_000,
    retry: false,
  })
  const { data: notifyChannels } = useQuery({
    queryKey: ['workbench', 'channels'],
    queryFn: async () => (await NotificationAPI.ListChannels()) ?? [],
    staleTime: 30_000,
    retry: false,
  })
  const { data: mcpClients } = useQuery({
    queryKey: ['workbench', 'mcp'],
    queryFn: async () => (await AppAgentAPI.MCPClients()) ?? [],
    staleTime: 30_000,
    retry: false,
  })
  const { data: skills } = useQuery({
    queryKey: ['workbench', 'skills'],
    queryFn: async () => (await AppAgentAPI.Skills()) ?? [],
    staleTime: 30_000,
    retry: false,
  })
  const { data: recentChats } = useQuery({
    queryKey: ['workbench', 'recent-chats'],
    queryFn: async () => {
      const list = (await ChatAPI.List({ kind: 'global', id: '' })) ?? []
      return list.filter(c => !c.archivedAt && !c.scheduledTaskId).slice(0, 3)
    },
    staleTime: 20_000,
    retry: false,
  })

  const [feedTab, setFeedTab] = useState<FeedViewTab>('picks')
  const [onlyUnread, setOnlyUnread] = useState(false)
  const [memoryTab, setMemoryTab] = useState<MemoryTab>('on_this_day')
  const [quickAsk, setQuickAsk] = useState('')
  const [cleaningOld, setCleaningOld] = useState(false)
  const [controlsOpen, setControlsOpen] = useState(false)
  const [extensionsOpen, setExtensionsOpen] = useState(false)

  const totalFeeds = nav?.feeds?.length ?? 0
  const totalCategories = nav?.categories?.length ?? 0
  const totalUnreadLibrary = nav?.totals?.unread ?? 0
  const totalFavoritesLibrary = nav?.totals?.favorites ?? 0
  const failedCount = snapshot.feed_pulse.failed_feeds.length

  const enabledTasks = useMemo(() => (scheduledTasks ?? []).filter(t => t.enabled), [scheduledTasks])
  const enabledChannels = useMemo(() => (notifyChannels ?? []).filter(c => c.enabled), [notifyChannels])
  const connectedMCP = useMemo(() => (mcpClients ?? []).filter(c => c.connected), [mcpClients])
  const mcpToolCount = useMemo(
    () => connectedMCP.reduce((sum, c) => sum + (c.tools?.length ?? 0), 0),
    [connectedMCP],
  )
  const enabledSkillsCount = useMemo(() => (skills ?? []).filter(s => s.enabled).length, [skills])

  const weekTotalSeconds = useMemo(
    () => snapshot.stats.week_days.reduce((sum, d) => sum + d.reading_seconds, 0),
    [snapshot.stats.week_days],
  )

  const readPct = snapshot.stats.total_articles > 0
    ? Math.round((snapshot.stats.read_articles / snapshot.stats.total_articles) * 100)
    : 0

  const providerLabel = useMemo(() => {
    const id = aiSettings?.translationEngine || 'ai'
    const meta = defaultTranslationProviders.find(p => p.id === id)
    if (!meta || id === 'ai') return uiText('hub_model')
    const names: Record<string, string> = {
      google_free: 'Google Translate', alibaba: 'Alibaba Cloud', caiyun: 'Caiyun', baidu: 'Baidu', youdao: 'Youdao',
    }
    if (!locale.startsWith('zh') && names[id]) return names[id]
    return meta.label.replace(/（.*?）/, '')
  }, [aiSettings?.translationEngine, locale, uiText])

  const featuredBadge = featuredStateLabel(uiText, featuredStatus?.state)

  const availableFeedTabs: { id: FeedViewTab; label: string; count?: number; enabled: boolean }[] = [
    { id: 'picks', label: uiText('module_picks'), count: snapshot.picks.length, enabled: show('picks') },
    { id: 'all', label: uiText('hub_new'), count: snapshot.articles.length, enabled: show('article_stream') },
    { id: 'read_later', label: uiText('focus_later'), count: snapshot.read_later_total, enabled: show('read_later') },
    { id: 'topics', label: uiText('focus_topics'), count: snapshot.topics.length, enabled: show('topics') && snapshot.topics.length > 0 },
  ]
  const visibleFeedTabs = availableFeedTabs.filter(t => t.enabled)
  const activeFeedTab: FeedViewTab = visibleFeedTabs.some(t => t.id === feedTab)
    ? feedTab
    : (visibleFeedTabs[0]?.id ?? 'all')

  const displayedArticles = useMemo<ArticleItem[]>(() => {
    const base =
      activeFeedTab === 'picks'
        ? snapshot.picks
        : activeFeedTab === 'read_later'
          ? snapshot.read_later
          : snapshot.articles
    return onlyUnread ? base.filter(a => !a.is_read) : base
  }, [activeFeedTab, onlyUnread, snapshot.articles, snapshot.picks, snapshot.read_later])

  const unreadIdsInTab = useMemo(
    () => displayedArticles.filter(a => !a.is_read).map(a => a.id),
    [displayedArticles],
  )

  const memoryTabs: { id: MemoryTab; label: string; count: number; enabled: boolean }[] = [
    { id: 'on_this_day', label: uiText('module_on_this_day'), count: snapshot.on_this_day.length, enabled: show('on_this_day') },
    { id: 'notes', label: uiText('focus_notes'), count: snapshot.today_notes.length, enabled: show('today_notes') },
    { id: 'rare', label: uiText('focus_rare'), count: snapshot.rare_gems.length, enabled: show('rare_gems') && snapshot.rare_gems.length > 0 },
  ]
  const visibleMemoryTabs = memoryTabs.filter(t => t.enabled)
  const activeMemoryTab: MemoryTab = visibleMemoryTabs.some(t => t.id === memoryTab)
    ? memoryTab
    : (visibleMemoryTabs[0]?.id ?? 'on_this_day')

  const report = snapshot.briefing?.report
  const sources = snapshot.briefing?.sources ?? []
  const maxWeekSec = Math.max(60, ...snapshot.stats.week_days.map(d => d.reading_seconds))

  const handleMarkOlderThan7Days = async () => {
    if (cleaningOld) return
    setCleaningOld(true)
    try {
      await markQueryReadWithUndo(
        client,
        { scope: { kind: 'all', id: '' }, sort: 'published_desc' },
        { beforeDays: 7, label: uiText('hub_old') },
      )
      void client.invalidateQueries({ queryKey: todayQueryRoot })
    } finally {
      setCleaningOld(false)
    }
  }

  const shortcuts = [
    { label: uiText('common_subscribe'), icon: Rss, onClick: () => showSettings('feeds') },
    { label: uiText('cmd_categories'), icon: FolderPlus, onClick: () => showSettings('categories') },
    { label: uiText('nav_assess'), icon: Sparkles, onClick: () => showSettings('article-ai') },
    { label: uiText('hub_engine'), icon: Languages, onClick: () => showSettings('translation') },
    { label: uiText('appearance'), icon: Palette, onClick: () => showSettings('appearance') },
    { label: uiText('nav_notes'), icon: Highlighter, onClick: () => selectScope('notes') },
    { label: uiText('archives'), icon: Bookmark, onClick: () => showSettings('archives') },
    { label: uiText('data'), icon: HardDrive, onClick: () => showSettings('data') },
  ]

  const activeExtensionCount = connectedMCP.length + enabledSkillsCount + enabledTasks.length + enabledChannels.length

  return (
    <div className="mx-auto max-w-[1360px] space-y-4 pb-10">
      {/* 一、紧凑轻摘要条：聚焦核心阅读指标，不再堆砌 6 张仪表盘大卡 */}
      <section
        aria-label={uiText('hub_status')}
        className="grid grid-cols-2 divide-y divide-border/60 overflow-hidden rounded-xl border border-border/70 bg-card @2xl:grid-cols-4 @2xl:divide-x @2xl:divide-y-0"
      >
        {/* 1. 今日消化 */}
        <button
          type="button"
          onClick={() => {
            setFeedTab('all')
            setOnlyUnread(true)
          }}
          className="group flex flex-col justify-center gap-1 px-3.5 py-2.5 text-left transition-colors hover:bg-muted/35"
        >
          <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
            <span className="truncate">{uiText('hub_progress')}</span>
            <span className="shrink-0 tabular-nums">{readPct}%</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex items-baseline gap-1 text-sm font-semibold tracking-tight tabular-nums text-foreground">
              <AnimatedNumber value={snapshot.stats.read_articles} />
              <span className="text-[11px] font-normal text-muted-foreground">/ {snapshot.stats.total_articles}</span>
            </span>
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-foreground/75 transition-all duration-300" style={{ width: `${readPct}%` }} />
            </div>
          </div>
        </button>

        {/* 2. 今日阅读 */}
        <button
          type="button"
          onClick={props.onOpenStats}
          className="group flex flex-col justify-center gap-0.5 px-3.5 py-2.5 text-left transition-colors hover:bg-muted/35"
        >
          <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
            <span className="truncate">{uiText('press_reading')}</span>
            <span className="shrink-0 tabular-nums">
              {uiText('press_streak', { days: snapshot.stats.streak_days.toLocaleString(locale, { style: 'unit', unit: 'day' }) })}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="shrink-0 text-sm font-semibold tracking-tight tabular-nums text-foreground">
              {formatDuration(snapshot.stats.reading_seconds, locale)}
            </span>
            <span className="min-w-0 truncate text-[11px] text-muted-foreground tabular-nums">
              {uiText('hub_week')} {formatDuration(weekTotalSeconds, locale)}
            </span>
          </div>
        </button>

        {/* 3. 全库未读 */}
        <button
          type="button"
          onClick={() => selectScope('unread')}
          className="group flex flex-col justify-center gap-0.5 px-3.5 py-2.5 text-left transition-colors hover:bg-muted/35"
        >
          <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
            <span className="truncate">{uiText('hub_unread')}</span>
            <span className="shrink-0 tabular-nums">{totalCategories} {uiText('categories')}</span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="shrink-0 text-sm font-semibold tracking-tight tabular-nums text-foreground">
              <AnimatedNumber value={totalUnreadLibrary} />
            </span>
            <span className="min-w-0 truncate text-[11px] text-muted-foreground tabular-nums">
              {uiText('favorites')} {totalFavoritesLibrary} · {uiText('focus_later')} {snapshot.read_later_total}
            </span>
          </div>
        </button>

        {/* 4. 订阅与同步 */}
        <button
          type="button"
          onClick={() => (failedCount > 0 ? showSettings('feeds') : props.onRefreshFeeds())}
          className="group flex flex-col justify-center gap-0.5 px-3.5 py-2.5 text-left transition-colors hover:bg-muted/35"
        >
          <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
            <span className="truncate">{uiText('palette_feed')}</span>
            {refreshPending ? (
              <LoaderCircle className="size-3 shrink-0 animate-spin text-primary" />
            ) : failedCount > 0 ? (
              <span className="inline-flex shrink-0 items-center gap-0.5 text-destructive">
                <AlertCircle className="size-3" />
                {uiText('hub_errors', { n: String(failedCount) })}
              </span>
            ) : (
              <span className="size-1.5 shrink-0 rounded-full bg-emerald-500" />
            )}
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="shrink-0 text-sm font-semibold tracking-tight tabular-nums text-foreground">
              {totalFeeds} <span className="text-[11px] font-normal text-muted-foreground">{uiText('feeds')}</span>
            </span>
            <span className="min-w-0 truncate text-[11px] text-muted-foreground tabular-nums">
              {refreshPending ? uiText('hub_refresh') : uiText('hub_sync', { n: String(preferences?.refresh_interval_minutes ?? 30) })}
            </span>
          </div>
        </button>
      </section>

      <EmptyDateBanner
        snapshot={snapshot}
        onSelectDate={props.onSelectDate}
        onRefreshFeeds={props.onRefreshFeeds}
      />

      {/* 二、主体双栏：左栏资讯与 AI 续聊（7/12） | 右栏原地控制中心与实时状态（5/12） */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* 左侧主区 */}
        <div className="space-y-4 lg:col-span-7">
          {/* 今日简报 + 嵌入式提问 + 最近 AI 会话快捷续聊 */}
          {show('briefing') && (
            <section className="rounded-xl border border-border/75 bg-card px-4 pt-3 pb-3.5">
              <header className="mb-2.5 flex items-center justify-between gap-2">
                <div className="flex items-baseline gap-2">
                  <h2 className="text-sm font-semibold text-foreground">{uiText('module_briefing')}</h2>
                  {snapshot.briefing?.generated_at ? (
                    <span className="text-[11px] text-muted-foreground tabular-nums">
                      {formatTimeShort(snapshot.briefing.generated_at, locale)}
                      {snapshot.briefing.stale ? ' · ' + uiText('hub_updated') : ''}
                    </span>
                  ) : null}
                </div>
                {snapshot.ai_available && snapshot.articles.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={props.briefingPending}
                    className="-my-1 h-6 gap-1 px-2 text-xs text-muted-foreground"
                    onClick={() => props.onGenerateBriefing(Boolean(report))}
                  >
                    {props.briefingPending ? <LoaderCircle className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
                    {report ? uiText('common_refresh') : uiText('hub_generate')}
                  </Button>
                )}
              </header>

              {props.briefingError && (
                <div className="mb-3 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  {props.briefingError}
                </div>
              )}

              {report ? (
                <div className="space-y-3">
                  <p className="text-[14px] leading-relaxed text-foreground">{report.summary.text}</p>
                  {report.highlights && report.highlights.length > 0 && (
                    <ul className="divide-y divide-border/50 border-t border-border/50">
                      {report.highlights.slice(0, 4).map((h, idx) => {
                        const firstRef = h.refs?.[0] ? sources[h.refs[0] - 1] : undefined
                        return (
                          <li key={idx} className="flex items-baseline justify-between gap-3 py-2 text-[13px] leading-relaxed">
                            <button
                              type="button"
                              onClick={() => firstRef && onOpenArticle(firstRef.id)}
                              className="min-w-0 flex-1 text-left text-foreground/90 transition-colors hover:text-primary"
                            >
                              <span className="mr-2 font-mono text-[11px] text-muted-foreground">0{idx + 1}</span>
                              {h.text}
                            </button>
                            {firstRef && (
                              <span className="max-w-24 shrink-0 truncate text-[11px] text-muted-foreground">{firstRef.feed}</span>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </div>
              ) : (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {snapshot.articles.length === 0
                    ? uiText('press_none')
                    : snapshot.ai_available
                      ? uiText('hub_hint')
                      : uiText('hub_ai')}
                </p>
              )}

              <form
                className="mt-4 flex items-center gap-2 border-t border-border/50 pt-3.5"
                onSubmit={e => {
                  e.preventDefault()
                  const q = quickAsk.trim()
                  if (!q) return
                  setQuickAsk('')
                  props.onAskAI(q)
                }}
              >
                <Input
                  value={quickAsk}
                  onChange={e => setQuickAsk(e.target.value)}
                  placeholder={uiText('hub_prompt')}
                  aria-label={uiText('today_ask')}
                  className="h-8 flex-1 rounded-lg bg-muted/35 text-xs focus-visible:bg-background"
                />
                <Button type="submit" size="sm" variant="secondary" className="h-8 px-3 text-xs" disabled={!quickAsk.trim()}>
                  {uiText('hub_ask')}
                </Button>
              </form>

              {recentChats && recentChats.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span className="shrink-0">{uiText('hub_recent')}</span>
                  {recentChats.map(conv => (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => openGlobalConversation(conv.id)}
                      className="max-w-44 truncate rounded-md bg-muted/55 px-2 py-0.5 text-foreground/85 transition-colors hover:bg-muted hover:text-primary"
                    >
                      {conv.title || uiText('palette_unnamed')}
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* 核心资讯流 */}
          {visibleFeedTabs.length > 0 && (
            <section className="rounded-xl border border-border/75 bg-card px-4 pt-3 pb-3.5">
              <header className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2.5">
                <div className="flex flex-wrap items-center gap-4">
                  {visibleFeedTabs.map(tab => {
                    const active = activeFeedTab === tab.id
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setFeedTab(tab.id)}
                        className={cn(
                          'pb-0.5 text-sm transition-colors',
                          active ? 'font-semibold text-foreground' : 'text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {tab.label}
                        {tab.count != null && tab.count > 0 && (
                          <span className="ml-1 text-xs font-normal text-muted-foreground tabular-nums">{tab.count}</span>
                        )}
                      </button>
                    )
                  })}
                </div>

                <div className="flex items-center gap-2 text-xs">
                  {activeFeedTab !== 'topics' && (
                    <button
                      type="button"
                      onClick={() => setOnlyUnread(v => !v)}
                      className={cn(
                        'rounded-md px-2 py-0.5 transition-colors',
                        onlyUnread ? 'bg-muted font-medium text-foreground' : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {uiText('list_unread')}
                    </button>
                  )}
                  {activeFeedTab === 'read_later' && snapshot.read_later_total > snapshot.read_later.length && (
                    <button
                      type="button"
                      onClick={props.onNextReadLater}
                      className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                    >
                      <Shuffle className="size-3" />
                      {uiText('common_shuffle')}
                    </button>
                  )}
                  {activeFeedTab !== 'topics' && unreadIdsInTab.length > 0 && (
                    <button
                      type="button"
                      onClick={() => props.onMarkAllRead(unreadIdsInTab, uiText('day_articles', { n: String(unreadIdsInTab.length) }))}
                      className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                    >
                      <CheckCheck className="size-3.5" />
                      {uiText('nav_markAll')}
                    </button>
                  )}
                </div>
              </header>

              {activeFeedTab === 'topics' ? (
                <div className="divide-y divide-border/50">
                  {snapshot.topics.map(cluster => (
                    <div key={cluster.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-foreground">
                        <span>{cluster.title}</span>
                        <span className="font-normal text-muted-foreground tabular-nums">{cluster.articles.length}</span>
                      </div>
                      <div className="space-y-1">
                        {cluster.articles.map(a => (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => onOpenArticle(a.id)}
                            className="group flex w-full items-baseline justify-between gap-2 text-left text-[13px]"
                          >
                            <span className="line-clamp-1 flex-1 text-foreground/90 group-hover:text-primary">{a.title}</span>
                            <span className="shrink-0 text-[11px] text-muted-foreground">{a.feed_title}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : displayedArticles.length === 0 ? (
                <div className="py-10 text-center text-xs text-muted-foreground">{uiText('hub_noResults')}</div>
              ) : (
                <div className="divide-y divide-border/50">
                  {displayedArticles.map((article, idx) => {
                    const thumb = todayCoverSrc(article, props.showImages)
                    const featuredRow = activeFeedTab === 'picks' && idx < 2
                    return (
                      <article
                        key={article.id}
                        onClick={() => onOpenArticle(article.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={e => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            onOpenArticle(article.id)
                          }
                        }}
                        className={cn(
                          'group flex cursor-pointer items-start gap-3.5 py-3 first:pt-0 last:pb-0',
                          article.is_read && 'opacity-60',
                        )}
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-2">
                            {!article.is_read && <span className="size-1.5 shrink-0 rounded-full bg-primary" />}
                            <h3 className={cn('line-clamp-1 leading-snug text-foreground group-hover:text-primary', featuredRow ? 'text-[15px] font-semibold' : 'text-[13.5px] font-medium')}>
                              {article.title}
                            </h3>
                          </div>

                          {(featuredRow || activeFeedTab === 'picks') && article.summary && (
                            <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">{article.summary}</p>
                          )}

                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                              <FeedIcon data={article.feed_icon} />
                              {article.feed_title}
                            </span>
                            {article.category_name && <span>· {article.category_name}</span>}
                            <span className="inline-flex items-center gap-0.5 tabular-nums">
                              <Clock className="size-3" />
                              {article.read_minutes}m
                            </span>
                            <span className="tabular-nums">· {formatTimeShort(article.sort_at, locale)}</span>
                          </div>
                        </div>

                        {thumb && featuredRow && (
                          <div className="hidden h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-border/50 bg-muted sm:block">
                            <TodayCover src={thumb} aspectClass="h-16 w-24" />
                          </div>
                        )}

                        <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-7"
                            aria-label={article.is_favorite ? uiText('article_unsave') : uiText('favorites')}
                            onClick={e => {
                              e.stopPropagation()
                              onToggleFavorite(article)
                            }}
                          >
                            <Star className={cn('size-3.5', article.is_favorite && 'fill-amber-400 text-amber-500')} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-7"
                            aria-label={article.is_read ? uiText('tools_unread') : uiText('list_mark')}
                            onClick={e => {
                              e.stopPropagation()
                              onToggleRead(article)
                            }}
                          >
                            <Check className={cn('size-3.5', article.is_read && 'text-emerald-500')} />
                          </Button>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </section>
          )}
        </div>

        {/* 右侧辅助栏：先阅读趋势与沉淀，后可折叠快捷控制与自动化扩展，不喧宾夺主 */}
        <aside className="space-y-4 lg:col-span-5">
          {/* 1. 近 7 天阅读趋势 + 订阅源动态 */}
          {(show('reading_pace') || show('feed_pulse')) && (
            <section className="space-y-3.5 rounded-xl border border-border/75 bg-card px-4 pt-3 pb-3.5">
              {show('reading_pace') && snapshot.stats.week_days.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <h2 className="text-sm font-semibold text-foreground">{uiText('hub_seven')}</h2>
                      <span className="text-[11px] text-muted-foreground tabular-nums">
                        {formatDuration(weekTotalSeconds, locale)}
                      </span>
                    </div>
                    <button type="button" onClick={props.onOpenStats} className="inline-flex items-center gap-0.5 text-[11px] text-muted-foreground hover:text-foreground">
                      <BarChart3 className="size-3" />
                      {uiText('stats')}
                    </button>
                  </div>
                  <div className="grid grid-cols-7 gap-2">
                    {snapshot.stats.week_days.map(day => {
                      const h = day.reading_seconds > 0 ? Math.max(18, Math.round((day.reading_seconds / maxWeekSec) * 100)) : 8
                      const shortValue = formatCompactBarDuration(day.reading_seconds, locale)
                      return (
                        <SimpleTooltip key={day.date_key} content={`${formatDayKey(day.date_key, locale)} · ${formatDuration(day.reading_seconds, locale)}`}>
                          <div className="flex flex-col items-center gap-1">
                            <span className="max-w-full truncate text-[10px] leading-none text-muted-foreground tabular-nums">{shortValue}</span>
                            <div className="flex h-10 w-full items-end justify-center">
                              <div className={cn('w-2.5 rounded-xs transition-all', day.active ? 'bg-foreground/80' : 'bg-muted')} style={{ height: `${h}%` }} />
                            </div>
                            <span className="text-[10px] text-muted-foreground">{formatDayKey(day.date_key, locale, true)}</span>
                          </div>
                        </SimpleTooltip>
                      )
                    })}
                  </div>
                </div>
              )}

              {show('feed_pulse') && (snapshot.feed_pulse.active_feeds.length > 0 || snapshot.feed_pulse.failed_feeds.length > 0) && (
                <div className={cn('space-y-2', show('reading_pace') && 'border-t border-border/50 pt-4')}>
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-foreground">{uiText('focus_pulse')}</h3>
                    <button type="button" onClick={() => showSettings('logs')} className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground">
                      <FileText className="size-3" />
                      {uiText('logs')}
                    </button>
                  </div>

                  {snapshot.feed_pulse.failed_feeds.length > 0 && (
                    <div className="space-y-1.5">
                      {snapshot.feed_pulse.failed_feeds.map(f => (
                        <div key={f.feed_id} className="flex items-center justify-between gap-2 rounded-lg bg-destructive/8 px-2.5 py-1.5 text-xs">
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-medium text-foreground">{f.title}</div>
                            <div className="truncate text-[11px] text-destructive/85">{f.last_error || uiText('hub_failures', { n: String(f.error_count) })}</div>
                          </div>
                          <Button variant="ghost" size="sm" className="h-6 shrink-0 px-2 text-[11px]" onClick={() => props.onRetryFeed(f.feed_id)}>
                            {uiText('reader_retry')}
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}

                  {snapshot.feed_pulse.active_feeds.length > 0 && (
                    <div className="space-y-1.5 text-xs">
                      {snapshot.feed_pulse.active_feeds.slice(0, 5).map(f => (
                        <div key={f.feed_id} className="flex items-center justify-between gap-2">
                          <span className="inline-flex min-w-0 items-center gap-1.5 truncate text-foreground/85">
                            <FeedIcon data={f.icon} />
                            <span className="truncate">{f.title}</span>
                          </span>
                          <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                            {uiText('day_articles', { n: String(f.article_count) })}{f.unread_count > 0 ? ' · ' + uiText('palette_unread', { n: String(f.unread_count) }) : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {/* 2. 个人沉淀（历史上的今天 / 今日笔记 / 低频更新） */}
          {visibleMemoryTabs.length > 0 && (
            <section className="rounded-xl border border-border/75 bg-card px-4 pt-3 pb-3.5">
              <header className="mb-2.5 flex items-center gap-4 border-b border-border/60 pb-2">
                {visibleMemoryTabs.map(tab => {
                  const active = activeMemoryTab === tab.id
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setMemoryTab(tab.id)}
                      className={cn(
                        'text-xs transition-colors',
                        active ? 'font-semibold text-foreground' : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {tab.label}
                      {tab.count > 0 && <span className="ml-1 text-[11px] font-normal text-muted-foreground tabular-nums">{tab.count}</span>}
                    </button>
                  )
                })}
              </header>

              {activeMemoryTab === 'on_this_day' && (
                snapshot.on_this_day.length === 0 ? (
                  <p className="py-3 text-xs text-muted-foreground">{uiText('hub_noPast')}</p>
                ) : (
                  <div className="divide-y divide-border/50">
                    {snapshot.on_this_day.map((item, idx) => (
                      <button
                        key={`${item.article_id}-${idx}`}
                        type="button"
                        onClick={() => onOpenArticle(item.article_id, item.highlight_id || undefined)}
                        className="group block w-full py-2 text-left first:pt-0 last:pb-0"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                          <span>{formatPeriod(item.period_label, locale)}</span>
                          <span className="truncate">{item.feed_title}</span>
                        </div>
                        <div className="mt-0.5 line-clamp-1 text-[13px] text-foreground/90 group-hover:text-primary">{item.title}</div>
                      </button>
                    ))}
                  </div>
                )
              )}

              {activeMemoryTab === 'notes' && (
                snapshot.today_notes.length === 0 ? (
                  <p className="py-3 text-xs text-muted-foreground">{uiText('hub_noNotes')}</p>
                ) : (
                  <div className="divide-y divide-border/50">
                    {snapshot.today_notes.map(note => (
                      <button
                        key={note.id}
                        type="button"
                        onClick={() => onOpenArticle(note.article_id, note.id)}
                        className="group block w-full py-2 text-left first:pt-0 last:pb-0"
                      >
                        <blockquote className="line-clamp-2 border-l-2 pl-2.5 text-xs text-foreground/90" style={{ borderLeftColor: note.color || 'var(--foreground)' }}>
                          {note.quote}
                        </blockquote>
                        <div className="mt-1 truncate text-[11px] text-muted-foreground group-hover:text-primary">{note.article_title}</div>
                      </button>
                    ))}
                  </div>
                )
              )}

              {activeMemoryTab === 'rare' && (
                <div className="divide-y divide-border/50">
                  {snapshot.rare_gems.map(gem => (
                    <button
                      key={gem.article.id}
                      type="button"
                      onClick={() => onOpenArticle(gem.article.id)}
                      className="group block w-full py-2 text-left first:pt-0 last:pb-0"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                        <span className="truncate">{gem.article.feed_title}</span>
                        <span className="shrink-0">{formatFrequency(gem.frequency_note, uiText)}</span>
                      </div>
                      <div className="mt-0.5 line-clamp-1 text-[13px] text-foreground/90 group-hover:text-primary">{gem.article.title}</div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* 3. 快捷控制（默认折叠，保留高频入口与命令面板，按需展开设置开关） */}
          <section className="rounded-xl border border-border/75 bg-card px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                aria-expanded={controlsOpen}
                onClick={() => setControlsOpen(v => !v)}
                className="flex min-w-0 flex-1 items-center gap-2 text-left text-xs font-semibold text-foreground"
              >
                <ChevronDown className={cn('size-3.5 shrink-0 text-muted-foreground transition-transform', !controlsOpen && '-rotate-90')} />
                <span className="truncate">{uiText('hub_controls')}</span>
              </button>
              <div className="flex shrink-0 items-center gap-1">
                <SimpleTooltip content={uiText('common_url')}>
                  <Button variant="ghost" size="icon-xs" aria-label={uiText('common_url')} onClick={props.onOpenSaveURL}>
                    <Link2 className="size-3.5 text-muted-foreground" />
                  </Button>
                </SimpleTooltip>
                <SimpleTooltip content={uiText('cmd_chat')}>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={uiText('cmd_chat')}
                    onClick={() => openChat({ kind: 'global', id: '', label: uiText('chat') })}
                  >
                    <BotMessageSquare className="size-3.5 text-muted-foreground" />
                  </Button>
                </SimpleTooltip>
                <SimpleTooltip content={uiText('nav_palette')}>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={uiText('nav_palette')}
                    onClick={() => useWorkspace.setState({ paletteOpen: true })}
                  >
                    <Command className="size-3.5 text-muted-foreground" />
                  </Button>
                </SimpleTooltip>
              </div>
            </div>

            {controlsOpen && (
              <div className="mt-3 space-y-3 border-t border-border/50 pt-3">
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" size="sm" className="h-8 justify-start gap-2 text-xs font-normal" onClick={props.onRefreshFeeds} disabled={refreshPending}>
                    <RefreshCw className={cn('size-3.5 text-muted-foreground', refreshPending && 'animate-spin text-primary')} />
                    {refreshPending ? uiText('hub_refresh') : uiText('today_refreshAll')}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 justify-start gap-2 text-xs font-normal"
                    disabled={cleaningOld}
                    onClick={() => void handleMarkOlderThan7Days()}
                  >
                    {cleaningOld ? <LoaderCircle className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5 text-muted-foreground" />}
                    {uiText('hub_clean')}
                  </Button>
                </div>

                {preferences && (
                  <div className="divide-y divide-border/50 border-t border-border/50 pt-1 text-xs">
                    <div className="flex items-center justify-between py-2">
                      <span className="text-foreground/90">{uiText('appearance')}</span>
                      <div className="inline-flex rounded-lg bg-muted/70 p-0.5">
                        {([
                          { id: 'light', label: uiText('look_light'), icon: Sun },
                          { id: 'dark', label: uiText('look_dark'), icon: Moon },
                          { id: 'system', label: uiText('hub_auto'), icon: Monitor },
                        ] as const).map(opt => {
                          const Icon = opt.icon
                          const active = preferences.theme === opt.id
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => patch({ theme: opt.id })}
                              className={cn(
                                'inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] transition-colors',
                                active ? 'bg-background font-medium text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground',
                              )}
                            >
                              <Icon className="size-3" />
                              {opt.label}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <div className="flex items-center justify-between py-2">
                      <span className="text-foreground/90">{uiText('hub_layout')}</span>
                      <div className="inline-flex rounded-lg bg-muted/70 p-0.5">
                        {([
                          { id: 'drawer', label: uiText('layout_drawer') },
                          { id: 'fill', label: uiText('layout_fill') },
                        ] as const).map(opt => {
                          const active = (preferences.reader_layout === 'fill' ? 'fill' : 'drawer') === opt.id
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => patch({ reader_layout: opt.id })}
                              className={cn(
                                'rounded-md px-2.5 py-1 text-[11px] transition-colors',
                                active ? 'bg-background font-medium text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground',
                              )}
                            >
                              {opt.label}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <label className="flex cursor-pointer items-center justify-between py-2">
                      <span className="text-foreground/90">{uiText('layout_show')}</span>
                      <Switch
                        checked={preferences.list_show_translated}
                        aria-label={uiText('layout_show')}
                        onCheckedChange={checked => patch({ list_show_translated: checked })}
                      />
                    </label>

                    <label className="flex cursor-pointer items-center justify-between py-2 last:pb-0">
                      <span className="text-foreground/90">{uiText('hub_read')}</span>
                      <Switch
                        checked={preferences.reader_auto_read}
                        aria-label={uiText('hub_read')}
                        onCheckedChange={checked => patch({ reader_auto_read: checked })}
                      />
                    </label>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 4. 自动化与扩展（单一数据源、默认折叠避免零态刷屏，展开可查看排程与子系统状态） */}
          <section className="rounded-xl border border-border/75 bg-card px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                aria-expanded={extensionsOpen}
                onClick={() => setExtensionsOpen(v => !v)}
                className="flex min-w-0 flex-1 items-center gap-2 text-left text-xs font-semibold text-foreground"
              >
                <ChevronDown className={cn('size-3.5 shrink-0 text-muted-foreground transition-transform', !extensionsOpen && '-rotate-90')} />
                <span className="shrink-0">{uiText('hub_extensions')}</span>
                <span className="truncate font-normal text-[11px] text-muted-foreground tabular-nums">
                  MCP {connectedMCP.length}/{mcpClients?.length ?? 0} · Skills {enabledSkillsCount} · {uiText('common_tasks')} {enabledTasks.length}
                </span>
              </button>
              <span
                aria-hidden="true"
                className={cn(
                  'size-1.5 shrink-0 rounded-full',
                  activeExtensionCount > 0 || (featuredBadge.active && snapshot.ai_available) ? 'bg-emerald-500' : 'bg-muted-foreground/35',
                )}
              />
            </div>

            {extensionsOpen && (
              <div className="mt-3 space-y-3 border-t border-border/50 pt-3">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>AI / {uiText('translation')} · {providerLabel} ({featuredBadge.text})</span>
                  <button type="button" onClick={() => showSettings('article-ai')} className="hover:text-foreground">
                    {uiText('hub_manage')}
                  </button>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1"><CalendarClock className="size-3" />{uiText('common_tasks')}</span>
                    <span className="tabular-nums">{enabledTasks.length} {uiText('hub_active')}</span>
                  </div>
                  {enabledTasks.length === 0 ? (
                    <div className="text-xs text-muted-foreground">{uiText('hub_noTasks')}</div>
                  ) : (
                    <div className="divide-y divide-border/50">
                      {enabledTasks.slice(0, 3).map(task => (
                        <button
                          key={task.id}
                          type="button"
                          onClick={() => showSettings('notifications')}
                          className="flex w-full items-center justify-between gap-2 py-1.5 text-left text-xs transition-colors hover:text-primary"
                        >
                          <span className="truncate font-medium text-foreground/90">{task.name}</span>
                          <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">{formatNextRun(uiText, locale, task.next_at)}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 border-t border-border/50 pt-3 text-xs">
                  <button
                    type="button"
                    onClick={() => showSettings('mcp')}
                    className="rounded-lg bg-muted/35 p-2.5 text-left transition-colors hover:bg-muted/70"
                  >
                    <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                      <Webhook className="size-3" />
                      MCP
                    </div>
                    <div className="mt-1 font-semibold tabular-nums text-foreground">
                      {connectedMCP.length} {uiText('hub_connected')}
                    </div>
                    <div className="text-[10px] text-muted-foreground tabular-nums">{mcpToolCount} {uiText('hub_tools')}</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => showSettings('skills')}
                    className="rounded-lg bg-muted/35 p-2.5 text-left transition-colors hover:bg-muted/70"
                  >
                    <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                      <Blocks className="size-3" />
                      Skills
                    </div>
                    <div className="mt-1 font-semibold tabular-nums text-foreground">
                      {enabledSkillsCount} {uiText('palette_enabled')}
                    </div>
                    <div className="text-[10px] text-muted-foreground tabular-nums">{uiText('hub_total')} {skills?.length ?? 0}</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => showSettings('notifications')}
                    className="rounded-lg bg-muted/35 p-2.5 text-left transition-colors hover:bg-muted/70"
                  >
                    <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                      <Bell className="size-3" />
                      {uiText('common_channels')}
                    </div>
                    <div className="mt-1 font-semibold tabular-nums text-foreground">
                      {enabledChannels.length} {uiText('palette_enabled')}
                    </div>
                    <div className="text-[10px] text-muted-foreground tabular-nums">{uiText('hub_total')} {notifyChannels?.length ?? 0}</div>
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* 5. 全应用便捷直达 */}
          <section className="rounded-xl border border-border/75 bg-card p-3.5">
            <div className="grid grid-cols-4 gap-1.5">
              {shortcuts.map(item => {
                const Icon = item.icon
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={item.onClick}
                    className="group flex flex-col items-center gap-1.5 rounded-lg py-2 text-center transition-colors hover:bg-muted/60"
                  >
                    <Icon className="size-4 text-muted-foreground transition-colors group-hover:text-foreground" />
                    <span className="text-[11px] text-foreground/85">{item.label}</span>
                  </button>
                )
              })}
            </div>
          </section>
        </aside>
      </div>
    </div>
  )
}
