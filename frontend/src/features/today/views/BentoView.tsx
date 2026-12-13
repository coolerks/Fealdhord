import { useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowUpRight,
  BarChart3,
  Bell,
  Bookmark,
  BotMessageSquare,
  Check,
  CheckCheck,
  Clock,
  Command,
  Download,
  FileText,
  FolderPlus,
  HardDrive,
  Highlighter,
  Languages,
  Link2,
  LoaderCircle,
  Palette,
  RefreshCw,
  Rss,
  Shuffle,
  Sparkles,
  Star,
} from 'lucide-react'
import { AnimatedNumber } from '@/components/animated-number'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useArticleAISettings } from '@/features/article-ai/settings-query'
import { useNavigation } from '@/features/categories/use-navigation'
import { openChat } from '@/features/chat/chat-scope'
import { FeedIcon } from '@/features/feeds/FeedIcon'
import { defaultTranslationProviders } from '@/lib/translation-api'
import { cn } from '@/lib/utils'
import { useRefresh } from '@/stores/refresh'
import { useWorkspace } from '@/stores/workspace'
import { EmptyDateBanner, TodayCover, todayCoverSrc } from '../TodayModules'
import { formatDuration, formatTimeShort, type ArticleItem, type TodayViewSharedProps } from '../today-types'

type FeedViewTab = 'picks' | 'all' | 'read_later' | 'topics'
type MemoryTab = 'on_this_day' | 'notes' | 'rare'

/**
 * C 端「资讯 + 功能」个人工作台（Home Hub）：
 * - 顶部一行全局实时状态带（今日进度 / 阅读节奏 / 全库统计 / 订阅健康 / AI与翻译状态）
 * - 左侧主区（7/12）：今日简报 + 快捷 AI 提问框 + 精简单一资讯流（必读 / 全部 / 稍后读 / 同题）
 * - 右侧功能区（5/12）：全应用快捷功能启动台（12 个高频直达入口）+ 7 天节奏与订阅动态 + 个人沉淀（历史/笔记/低频）
 */
export function BentoView(props: TodayViewSharedProps) {
  const { snapshot, visibleModules, onOpenArticle, onToggleRead, onToggleFavorite } = props
  const show = (id: Parameters<typeof visibleModules.has>[0]) => visibleModules.has(id)

  const nav = useNavigation().data
  const aiSettings = useArticleAISettings().data
  const refreshPending = useRefresh(s => s.pending)
  const preferences = useWorkspace(s => s.preferences)
  const showSettings = useWorkspace(s => s.showSettings)
  const selectScope = useWorkspace(s => s.selectScope)

  const [feedTab, setFeedTab] = useState<FeedViewTab>('picks')
  const [onlyUnread, setOnlyUnread] = useState(false)
  const [memoryTab, setMemoryTab] = useState<MemoryTab>('on_this_day')
  const [quickAsk, setQuickAsk] = useState('')

  const totalFeeds = nav?.feeds?.length ?? 0
  const totalUnreadLibrary = nav?.totals?.unread ?? 0
  const totalFavoritesLibrary = nav?.totals?.favorites ?? 0
  const failedCount = snapshot.feed_pulse.failed_feeds.length

  const readPct = snapshot.stats.total_articles > 0
    ? Math.round((snapshot.stats.read_articles / snapshot.stats.total_articles) * 100)
    : 0

  const providerLabel = useMemo(() => {
    const id = aiSettings?.translationEngine || 'ai'
    const meta = defaultTranslationProviders.find(p => p.id === id)
    return meta ? meta.label.replace(/（.*?）/, '') : 'AI 模型'
  }, [aiSettings?.translationEngine])

  const availableFeedTabs: { id: FeedViewTab; label: string; count?: number; enabled: boolean }[] = [
    { id: 'picks', label: '今日必读', count: snapshot.picks.length, enabled: show('picks') },
    { id: 'all', label: '全部新文', count: snapshot.articles.length, enabled: show('article_stream') },
    { id: 'read_later', label: '稍后读', count: snapshot.read_later_total, enabled: show('read_later') },
    { id: 'topics', label: '同题专题', count: snapshot.topics.length, enabled: show('topics') && snapshot.topics.length > 0 },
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
    { id: 'on_this_day', label: '历史上的今天', count: snapshot.on_this_day.length, enabled: show('on_this_day') },
    { id: 'notes', label: '今日笔记', count: snapshot.today_notes.length, enabled: show('today_notes') },
    { id: 'rare', label: '低频更新', count: snapshot.rare_gems.length, enabled: show('rare_gems') && snapshot.rare_gems.length > 0 },
  ]
  const visibleMemoryTabs = memoryTabs.filter(t => t.enabled)
  const activeMemoryTab: MemoryTab = visibleMemoryTabs.some(t => t.id === memoryTab)
    ? memoryTab
    : (visibleMemoryTabs[0]?.id ?? 'on_this_day')

  const report = snapshot.briefing?.report
  const sources = snapshot.briefing?.sources ?? []
  const maxWeekSec = Math.max(60, ...snapshot.stats.week_days.map(d => d.reading_seconds))

  const quickActions = [
    {
      label: '添加订阅',
      icon: Rss,
      onClick: () => showSettings('feeds'),
    },
    {
      label: '存网页链接',
      icon: Link2,
      onClick: () => props.onOpenSaveURL(),
    },
    {
      label: 'AI 助手',
      icon: BotMessageSquare,
      onClick: () => openChat({ kind: 'global', id: '', label: 'AI 助手' }),
    },
    {
      label: '文章评估',
      icon: Sparkles,
      onClick: () => showSettings('article-ai'),
    },
    {
      label: '全部笔记',
      icon: Highlighter,
      onClick: () => selectScope('notes'),
    },
    {
      label: '阅读统计',
      icon: BarChart3,
      onClick: () => showSettings('stats'),
    },
    {
      label: '分类管理',
      icon: FolderPlus,
      onClick: () => showSettings('categories'),
    },
    {
      label: '翻译引擎',
      icon: Languages,
      onClick: () => showSettings('translation'),
    },
    {
      label: '外观主题',
      icon: Palette,
      onClick: () => showSettings('appearance'),
    },
    {
      label: '通知与定时',
      icon: Bell,
      onClick: () => showSettings('notifications'),
    },
    {
      label: '导入导出',
      icon: Download,
      onClick: () => showSettings('data'),
    },
    {
      label: '运行日志',
      icon: FileText,
      onClick: () => showSettings('logs'),
    },
  ]

  return (
    <div className="mx-auto max-w-[1340px] space-y-5 pb-10">
      {/* 一、顶部全局状态总览带：一眼看清全库、今日、订阅健康与 AI 状态 */}
      <section aria-label="全局状态总览" className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
        {/* 今日进度 */}
        <button
          type="button"
          onClick={() => {
            setFeedTab('all')
            setOnlyUnread(true)
          }}
          className="group flex flex-col justify-between rounded-xl border border-border/70 bg-card px-3.5 py-3 text-left transition-colors hover:border-foreground/25"
        >
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>今日消化</span>
            <span className="tabular-nums">{readPct}%</span>
          </div>
          <div className="mt-1.5 flex items-baseline gap-1 text-lg font-semibold tracking-tight tabular-nums text-foreground">
            <AnimatedNumber value={snapshot.stats.read_articles} />
            <span className="text-xs font-normal text-muted-foreground">/ {snapshot.stats.total_articles} 篇</span>
          </div>
          <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-foreground/80 transition-all duration-300" style={{ width: `${readPct}%` }} />
          </div>
        </button>

        {/* 阅读节奏 */}
        <button
          type="button"
          onClick={props.onOpenStats}
          className="group flex flex-col justify-between rounded-xl border border-border/70 bg-card px-3.5 py-3 text-left transition-colors hover:border-foreground/25"
        >
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>专注阅读</span>
            <ArrowUpRight className="size-3 opacity-0 transition-opacity group-hover:opacity-100" />
          </div>
          <div className="mt-1.5 text-lg font-semibold tracking-tight tabular-nums text-foreground">
            {formatDuration(snapshot.stats.reading_seconds)}
          </div>
          <div className="mt-1 text-[11px] text-muted-foreground tabular-nums">
            连续打卡 {snapshot.stats.streak_days} 天
          </div>
        </button>

        {/* 全库待办 */}
        <button
          type="button"
          onClick={() => selectScope('unread')}
          className="group flex flex-col justify-between rounded-xl border border-border/70 bg-card px-3.5 py-3 text-left transition-colors hover:border-foreground/25"
        >
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>全库未读</span>
            <ArrowUpRight className="size-3 opacity-0 transition-opacity group-hover:opacity-100" />
          </div>
          <div className="mt-1.5 text-lg font-semibold tracking-tight tabular-nums text-foreground">
            <AnimatedNumber value={totalUnreadLibrary} />
          </div>
          <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-foreground tabular-nums">
            <span>收藏 {totalFavoritesLibrary}</span>
            <span>·</span>
            <span>稍后读 {snapshot.read_later_total}</span>
          </div>
        </button>

        {/* 订阅健康 */}
        <button
          type="button"
          onClick={() => (failedCount > 0 ? showSettings('feeds') : props.onRefreshFeeds())}
          className="group flex flex-col justify-between rounded-xl border border-border/70 bg-card px-3.5 py-3 text-left transition-colors hover:border-foreground/25"
        >
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>订阅源</span>
            {refreshPending ? (
              <LoaderCircle className="size-3 animate-spin text-primary" />
            ) : failedCount > 0 ? (
              <span className="inline-flex items-center gap-0.5 text-destructive">
                <AlertCircle className="size-3" />
                {failedCount} 异常
              </span>
            ) : (
              <span className="size-1.5 rounded-full bg-emerald-500" />
            )}
          </div>
          <div className="mt-1.5 text-lg font-semibold tracking-tight tabular-nums text-foreground">
            {totalFeeds} <span className="text-xs font-normal text-muted-foreground">个源</span>
          </div>
          <div className="mt-1 text-[11px] text-muted-foreground">
            {refreshPending ? '正在同步更新…' : failedCount > 0 ? '点击查看异常订阅' : '全部正常 · 点击刷新'}
          </div>
        </button>

        {/* AI 与翻译状态 */}
        <button
          type="button"
          onClick={() => showSettings('ai')}
          className="group col-span-2 flex flex-col justify-between rounded-xl border border-border/70 bg-card px-3.5 py-3 text-left transition-colors hover:border-foreground/25 sm:col-span-1"
        >
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>AI 与翻译</span>
            <span className={cn('size-1.5 rounded-full', snapshot.ai_available ? 'bg-emerald-500' : 'bg-muted-foreground/40')} />
          </div>
          <div className="mt-1.5 truncate text-sm font-semibold text-foreground">
            {snapshot.ai_available ? '模型已就绪' : '未配置模型'}
          </div>
          <div className="mt-1 truncate text-[11px] text-muted-foreground">
            翻译：{providerLabel}{preferences?.list_show_translated ? ' · 自动译' : ''}
          </div>
        </button>
      </section>

      <EmptyDateBanner
        snapshot={snapshot}
        onSelectDate={props.onSelectDate}
        onRefreshFeeds={props.onRefreshFeeds}
      />

      {/* 二、主体双栏：左侧资讯（7/12） + 右侧功能启动台与状态沉淀（5/12） */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* 左侧主区：简报与快捷提问 + 清爽单一资讯流 */}
        <div className="space-y-5 lg:col-span-7">
          {/* 今日简报 + 快捷 AI 指令框 */}
          {show('briefing') && (
            <section className="rounded-xl border border-border/75 bg-card p-5">
              <header className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-baseline gap-2">
                  <h2 className="text-sm font-semibold text-foreground">今日简报</h2>
                  {snapshot.briefing?.generated_at ? (
                    <span className="text-[11px] text-muted-foreground tabular-nums">
                      {formatTimeShort(snapshot.briefing.generated_at)}
                      {snapshot.briefing.stale ? ' · 有新文章' : ''}
                    </span>
                  ) : null}
                </div>
                {snapshot.ai_available && snapshot.articles.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={props.briefingPending}
                    className="h-7 gap-1 px-2 text-xs text-muted-foreground"
                    onClick={() => props.onGenerateBriefing(Boolean(report))}
                  >
                    {props.briefingPending ? <LoaderCircle className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
                    {report ? '刷新' : '生成'}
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
                    ? '当前日期暂无文章。'
                    : snapshot.ai_available
                      ? '点击右上角「生成」梳理今日要点与热点脉络。'
                      : '配置 AI 模型后可自动生成今日全库简报。'}
                </p>
              )}

              {/* 嵌入式快捷 AI 提问条 */}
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
                  placeholder="直接基于今日内容向 AI 提问，或输入指令…"
                  aria-label="向 AI 提问今日内容"
                  className="h-8 flex-1 rounded-lg bg-muted/35 text-xs focus-visible:bg-background"
                />
                <Button type="submit" size="sm" variant="secondary" className="h-8 px-3 text-xs" disabled={!quickAsk.trim()}>
                  提问
                </Button>
              </form>
            </section>
          )}

          {/* 核心资讯流：单排清爽切换，零多层嵌套 */}
          {visibleFeedTabs.length > 0 && (
            <section className="rounded-xl border border-border/75 bg-card p-5">
              <header className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
                <div className="flex flex-wrap items-center gap-4">
                  {visibleFeedTabs.map(tab => {
                    const active = activeFeedTab === tab.id
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setFeedTab(tab.id)}
                        className={cn(
                          'relative pb-0.5 text-sm transition-colors',
                          active
                            ? 'font-semibold text-foreground'
                            : 'text-muted-foreground hover:text-foreground',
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
                        'rounded-md px-2 py-1 transition-colors',
                        onlyUnread ? 'bg-muted font-medium text-foreground' : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      仅未读
                    </button>
                  )}
                  {activeFeedTab === 'read_later' && snapshot.read_later_total > snapshot.read_later.length && (
                    <button
                      type="button"
                      onClick={props.onNextReadLater}
                      className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                    >
                      <Shuffle className="size-3" />
                      换一批
                    </button>
                  )}
                  {activeFeedTab !== 'topics' && unreadIdsInTab.length > 0 && (
                    <button
                      type="button"
                      onClick={() => props.onMarkAllRead(unreadIdsInTab, `当前列表 ${unreadIdsInTab.length} 篇文章`)}
                      className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                    >
                      <CheckCheck className="size-3.5" />
                      全标已读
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
                        <span className="font-normal text-muted-foreground tabular-nums">{cluster.articles.length} 篇</span>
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
                <div className="py-10 text-center text-xs text-muted-foreground">当前分类下没有文章</div>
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
                            <span className="tabular-nums">· {formatTimeShort(article.sort_at)}</span>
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
                            aria-label={article.is_favorite ? '取消收藏' : '收藏'}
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
                            aria-label={article.is_read ? '标为未读' : '标为已读'}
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

        {/* 右侧功能区：快捷功能启动台 + 节奏与订阅状态 + 个人沉淀 */}
        <aside className="space-y-5 lg:col-span-5">
          {/* 1. 全应用快捷功能启动台 */}
          <section className="rounded-xl border border-border/75 bg-card p-5">
            <header className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">快捷功能</h2>
              <button
                type="button"
                onClick={() => useWorkspace.setState({ paletteOpen: true })}
                className="inline-flex items-center gap-1 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
              >
                <Command className="size-3" />
                命令面板
              </button>
            </header>

            <div className="grid grid-cols-3 gap-2">
              {quickActions.map(action => {
                const Icon = action.icon
                return (
                  <button
                    key={action.label}
                    type="button"
                    onClick={action.onClick}
                    className="group flex flex-col items-start gap-2 rounded-lg border border-border/60 bg-muted/25 px-3 py-2.5 text-left transition-colors hover:border-foreground/25 hover:bg-muted/60"
                  >
                    <Icon className="size-4 text-muted-foreground transition-colors group-hover:text-foreground" />
                    <span className="truncate text-xs font-medium text-foreground/90">{action.label}</span>
                  </button>
                )
              })}
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-border/50 pt-3 text-[11px] text-muted-foreground">
              <button
                type="button"
                onClick={() => showSettings('archives')}
                className="inline-flex items-center gap-1 hover:text-foreground"
              >
                <Bookmark className="size-3" />
                归档管理
              </button>
              <button
                type="button"
                onClick={() => showSettings('data')}
                className="inline-flex items-center gap-1 hover:text-foreground"
              >
                <HardDrive className="size-3" />
                存储与清理
              </button>
              <button
                type="button"
                onClick={() => showSettings('mcp')}
                className="inline-flex items-center gap-1 hover:text-foreground"
              >
                <Sparkles className="size-3" />
                MCP 与技能
              </button>
            </div>
          </section>

          {/* 2. 7 天阅读趋势 + 订阅源动态 */}
          {(show('reading_pace') || show('feed_pulse')) && (
            <section className="rounded-xl border border-border/75 bg-card p-5 space-y-4">
              {show('reading_pace') && snapshot.stats.week_days.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-foreground">近 7 天阅读</h2>
                    <button type="button" onClick={props.onOpenStats} className="text-[11px] text-muted-foreground hover:text-foreground">
                      详细统计
                    </button>
                  </div>
                  <div className="grid grid-cols-7 gap-2">
                    {snapshot.stats.week_days.map(day => {
                      const h = day.reading_seconds > 0 ? Math.max(18, Math.round((day.reading_seconds / maxWeekSec) * 100)) : 8
                      return (
                        <div key={day.date_key} className="flex flex-col items-center gap-1" title={`${day.date_key} · ${formatDuration(day.reading_seconds)}`}>
                          <div className="flex h-11 w-full items-end justify-center">
                            <div className={cn('w-2.5 rounded-xs transition-all', day.active ? 'bg-foreground/80' : 'bg-muted')} style={{ height: `${h}%` }} />
                          </div>
                          <span className="text-[10px] text-muted-foreground">{day.label.replace('周', '')}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {show('feed_pulse') && (snapshot.feed_pulse.active_feeds.length > 0 || snapshot.feed_pulse.failed_feeds.length > 0) && (
                <div className={cn('space-y-2', show('reading_pace') && 'border-t border-border/50 pt-4')}>
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-foreground">订阅动态</h3>
                    <button type="button" onClick={props.onRefreshFeeds} className="text-[11px] text-muted-foreground hover:text-foreground">
                      刷新全部
                    </button>
                  </div>

                  {snapshot.feed_pulse.failed_feeds.length > 0 && (
                    <div className="space-y-1.5">
                      {snapshot.feed_pulse.failed_feeds.map(f => (
                        <div key={f.feed_id} className="flex items-center justify-between gap-2 rounded-lg bg-destructive/8 px-2.5 py-1.5 text-xs">
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-medium text-foreground">{f.title}</div>
                            <div className="truncate text-[11px] text-destructive/85">{f.last_error || `连续失败 ${f.error_count} 次`}</div>
                          </div>
                          <Button variant="ghost" size="sm" className="h-6 shrink-0 px-2 text-[11px]" onClick={() => props.onRetryFeed(f.feed_id)}>
                            重试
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
                            {f.article_count} 篇{f.unread_count > 0 ? ` · ${f.unread_count} 未读` : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {/* 3. 个人沉淀：历史上的今天 / 今日笔记 / 低频更新 合一收纳 */}
          {visibleMemoryTabs.length > 0 && (
            <section className="rounded-xl border border-border/75 bg-card p-5">
              <header className="mb-3 flex items-center gap-4 border-b border-border/60 pb-2.5">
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
                  <p className="py-4 text-xs text-muted-foreground">暂无往期同日记录</p>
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
                          <span>{item.period_label}</span>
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
                  <p className="py-4 text-xs text-muted-foreground">当日尚未记录高亮或批注</p>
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
                        <span className="shrink-0">{gem.frequency_note}</span>
                      </div>
                      <div className="mt-0.5 line-clamp-1 text-[13px] text-foreground/90 group-hover:text-primary">{gem.article.title}</div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}
        </aside>
      </div>
    </div>
  )
}
