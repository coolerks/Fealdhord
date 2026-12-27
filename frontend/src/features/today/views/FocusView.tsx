import { useLocale, useUI } from '@/i18n'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Languages,
  Layers,
  LoaderCircle,
  RotateCcw,
  Sparkles,
  Star,
  X,
} from 'lucide-react'
import { AnimatedNumber } from '@/components/animated-number'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useArticleAISettings } from '@/features/article-ai/settings-query'
import { FeedIcon } from '@/features/feeds/FeedIcon'
import { articleQueryKey } from '@/lib/library'
import { EASE_EXIT, EASE_STANDARD, SPRING_GENTLE, useMotionMode } from '@/lib/motion-tokens'
import { feedsQueryKey, rssAPI } from '@/lib/rss-api'
import { translationAPI } from '@/lib/translation-api'
import { cn } from '@/lib/utils'
import { useWorkspace } from '@/stores/workspace'
import {
  BriefingModule,
  EmptyDateBanner,
  FeedPulseModule,
  OnThisDayModule,
  RareGemsModule,
  ReadingPaceModule,
  ReadLaterModule,
  TodayCover,
  todayCoverSrc,
  TodayNotesModule,
  TopicsModule,
} from '../TodayModules'
import { todayAPI, todayQueryRoot } from '../today-api'
import {
  displayArticleSummary,
  displayArticleTitle,
  formatDuration,
  formatRelativeDayLabel,
  formatTimeShort,
  type ArticleItem,
  type TodayViewSharedProps,
} from '../today-types'

type PanelKey = 'briefing' | 'gems' | 'topics' | 'read_later' | 'on_this_day' | 'notes' | 'pace' | 'pulse'

interface FocusCardItem {
  article: ArticleItem
  tier: 'pick' | 'stream' | 'earlier'
}

interface LocalTranslation {
  title?: string
  summary?: string
  status: 'loading' | 'done' | 'skipped' | 'error'
}

/**
 * 聚焦沉浸流（Focus Feed）：
 * - 一屏一文、全视口沉浸画布，滚轮/触控板防抖上下滑刷，支持 ↑/↓/J/K/Enter/D/F/T 快捷操控
 * - 今天的精选与新文刷完后，无缝自动加载更早的文章继续刷（标注昨天/日期），不断档
 * - 自动翻译当前屏与下一屏的标题和摘要，支持随时一键切换原文/译文
 */
export function FocusView(props: TodayViewSharedProps) {
  const uiText = useUI()
  const locale = useLocale()
  const { snapshot, visibleModules, onOpenArticle, onToggleRead, onToggleFavorite } = props
  const show = (id: Parameters<typeof visibleModules.has>[0]) => visibleModules.has(id)
  const motionMode = useMotionMode()
  const client = useQueryClient()

  const preferences = useWorkspace(s => s.preferences)
  const showTranslatedPref = preferences?.list_show_translated ?? true
  const excludedCategories = useMemo(() => preferences?.today_excluded_categories ?? [], [preferences?.today_excluded_categories])
  const excludedFeeds = useMemo(() => preferences?.today_excluded_feeds ?? [], [preferences?.today_excluded_feeds])

  const aiSettings = useArticleAISettings().data
  const targetLang = aiSettings?.translationTargetLang || 'zh-CN'

  const { data: feedModes } = useQuery({
    queryKey: feedsQueryKey,
    queryFn: rssAPI.list,
    retry: false,
    select: page => new Map(page.items?.map(f => [f.id, f.auto_translate_mode])),
  })

  const [onlyUnread, setOnlyUnread] = useState(true)
  const [showTranslated, setShowTranslated] = useState(showTranslatedPref)
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(() => new Set())
  const [nav, setNav] = useState<{ index: number; dir: 1 | -1 }>({ index: 0, dir: 1 })
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [activePanel, setActivePanel] = useState<PanelKey>('briefing')

  // 往期文章无缝续刷状态（切换日期或切换仅未读时重置）
  const streamKey = `${snapshot.date_key}:${onlyUnread}`
  const [earlierState, setEarlierState] = useState<{
    key: string
    items: ArticleItem[]
    hasMore: boolean
    nextBefore: number
    loading: boolean
  }>({ key: streamKey, items: [], hasMore: true, nextBefore: 0, loading: false })

  const activeEarlier = earlierState.key === streamKey
    ? earlierState
    : { key: streamKey, items: [], hasMore: true, nextBefore: 0, loading: false }

  const loadingEarlierRef = useRef(false)

  // 本地实时翻译缓存（自动翻译当前屏与下一屏标题+摘要）
  const [translations, setTranslations] = useState<Record<string, LocalTranslation>>({})
  const translatingRef = useRef<Set<string>>(new Set())

  const wheelLockUntilRef = useRef(0)
  const wheelAccumRef = useRef(0)
  const wheelResetTimerRef = useRef<number | null>(null)

  // 构建连续流：今日精选 -> 今日其余 -> 往期文章（去重）
  const fullStream = useMemo<FocusCardItem[]>(() => {
    const seen = new Set<string>()
    const list: FocusCardItem[] = []
    for (const p of snapshot.picks) {
      if (!seen.has(p.id)) {
        seen.add(p.id)
        list.push({ article: p, tier: 'pick' })
      }
    }
    for (const a of snapshot.articles) {
      if (!seen.has(a.id)) {
        seen.add(a.id)
        list.push({ article: a, tier: 'stream' })
      }
    }
    for (const e of activeEarlier.items) {
      if (!seen.has(e.id)) {
        seen.add(e.id)
        list.push({ article: e, tier: 'earlier' })
      }
    }
    return list
  }, [snapshot.picks, snapshot.articles, activeEarlier.items])

  const feed = useMemo(() => {
    if (!onlyUnread) return fullStream
    return fullStream.filter(item => !item.article.is_read && !dismissedIds.has(item.article.id))
  }, [fullStream, onlyUnread, dismissedIds])

  const safeIndex = feed.length > 0 ? Math.min(nav.index, feed.length - 1) : 0
  const currentItem = feed[safeIndex]
  const nextItem = feed[safeIndex + 1]

  // 计算拉取往期文章的时间边界（当前日期最早一篇之前，或当前日期 0 点之前）
  const initialBeforeSortAt = useMemo(() => {
    let minSort = 0
    for (const a of snapshot.articles) {
      if (a.sort_at > 0 && (minSort === 0 || a.sort_at < minSort)) {
        minSort = a.sort_at
      }
    }
    if (minSort > 0) return minSort
    const [y, m, d] = snapshot.date_key.split('-').map(Number)
    return new Date(y || new Date().getFullYear(), (m || 1) - 1, d || 1, 0, 0, 0, 0).getTime()
  }, [snapshot.articles, snapshot.date_key])

  const loadMoreEarlier = useCallback(async () => {
    if (loadingEarlierRef.current || !activeEarlier.hasMore) return
    loadingEarlierRef.current = true
    const before = activeEarlier.nextBefore > 0 ? activeEarlier.nextBefore : initialBeforeSortAt
    setEarlierState(prev => ({
      ...(prev.key === streamKey ? prev : { key: streamKey, items: [], hasMore: true, nextBefore: 0 }),
      loading: true,
    }))
    try {
      const res = await todayAPI.earlierArticles({
        before_sort_at: before,
        only_unread: onlyUnread,
        excluded_categories: excludedCategories,
        excluded_feeds: excludedFeeds,
        limit: 20,
      })
      const nextItems = res.items ?? []
      setEarlierState(prev => {
        const base = prev.key === streamKey ? prev.items : []
        const seen = new Set(base.map(i => i.id))
        const merged = [...base, ...nextItems.filter(i => !seen.has(i.id))]
        return {
          key: streamKey,
          items: merged,
          hasMore: res.has_more && nextItems.length > 0,
          nextBefore: res.next_before_sort_at || before,
          loading: false,
        }
      })
    } catch {
      setEarlierState(prev => ({
        ...(prev.key === streamKey ? prev : { key: streamKey, items: [], hasMore: false, nextBefore: 0 }),
        hasMore: false,
        loading: false,
      }))
    } finally {
      loadingEarlierRef.current = false
    }
  }, [activeEarlier.hasMore, activeEarlier.nextBefore, excludedCategories, excludedFeeds, initialBeforeSortAt, onlyUnread, streamKey])

  // 当刷到流末尾（还剩 <= 2 篇）或今天未读为空时，自动无缝续拉往期文章
  useEffect(() => {
    if (!activeEarlier.hasMore || activeEarlier.loading) return
    if (feed.length === 0 || safeIndex >= feed.length - 2) {
      void loadMoreEarlier()
    }
  }, [activeEarlier.hasMore, activeEarlier.loading, feed.length, loadMoreEarlier, safeIndex])

  // 自动翻译单篇文章标题与摘要（支持手动强制重试）
  const translateOne = useCallback(
    async (article: ArticleItem, manual = false) => {
      if (translatingRef.current.has(article.id)) return
      if (!manual) {
        const feedMode = feedModes?.get(article.feed_id)
        if (feedMode === 'off') return
        if (article.translation_status === 'skipped_same_lang') return
        if (article.translated_title && (!article.summary || article.translated_summary)) return
        const existing = translations[article.id]
        if (existing && (existing.status === 'done' || existing.status === 'skipped' || existing.status === 'error')) return
      }

      translatingRef.current.add(article.id)
      setTranslations(prev => ({ ...prev, [article.id]: { ...prev[article.id], status: 'loading' } }))
      try {
        const res = await translationAPI.translate({
          articleId: article.id,
          targetLang,
          sourceMode: 'summary',
          force: manual,
        })
        if (res.status === 'skipped_same_lang') {
          setTranslations(prev => ({ ...prev, [article.id]: { status: 'skipped' } }))
        } else if (res.translatedTitle || res.translatedSummary) {
          setTranslations(prev => ({
            ...prev,
            [article.id]: {
              title: res.translatedTitle || undefined,
              summary: res.translatedSummary || undefined,
              status: 'done',
            },
          }))
          void client.invalidateQueries({ queryKey: articleQueryKey })
          void client.invalidateQueries({ queryKey: todayQueryRoot })
        } else {
          setTranslations(prev => ({ ...prev, [article.id]: { status: 'error' } }))
        }
      } catch {
        setTranslations(prev => ({ ...prev, [article.id]: { status: 'error' } }))
      } finally {
        translatingRef.current.delete(article.id)
      }
    },
    [client, feedModes, targetLang, translations],
  )

  // 自动翻译当前屏与下一屏（提前预译下一篇，滑过去秒出中文）
  useEffect(() => {
    if (!showTranslated) return
    if (currentItem) void translateOne(currentItem.article, false)
    if (nextItem) void translateOne(nextItem.article, false)
  }, [currentItem, nextItem, showTranslated, translateOne])

  const goStep = useCallback(
    (delta: 1 | -1) => {
      if (feed.length <= 1) return
      setNav(prev => {
        const cur = Math.min(prev.index, feed.length - 1)
        const next = Math.max(0, Math.min(feed.length - 1, cur + delta))
        if (next === cur) return prev
        return { index: next, dir: delta }
      })
    },
    [feed.length],
  )

  const markReadAndAdvance = useCallback(
    (article: ArticleItem) => {
      setNav(prev => ({ index: prev.index, dir: 1 }))
      if (!article.is_read) {
        if (onlyUnread) {
          setDismissedIds(prev => {
            const next = new Set(prev)
            next.add(article.id)
            return next
          })
        }
        onToggleRead(article)
      } else {
        goStep(1)
      }
    },
    [goStep, onToggleRead, onlyUnread],
  )

  // 键盘沉浸操控：↑/↓ 或 J/K 上下滑刷，Enter/Space 阅读全文，D {uiText('focus_advance')}，F {uiText('favorites')}，T 切换译文/原文
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || drawerOpen) return
      const target = e.target
      if (target instanceof Element && target.closest('input,textarea,select,[contenteditable=true],[role=dialog]')) return
      if (!currentItem) return

      const k = e.key.toLowerCase()
      if (e.key === 'ArrowDown' || k === 'j') {
        e.preventDefault()
        goStep(1)
      } else if (e.key === 'ArrowUp' || k === 'k') {
        e.preventDefault()
        goStep(-1)
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        onOpenArticle(currentItem.article.id)
      } else if (k === 'd') {
        e.preventDefault()
        markReadAndAdvance(currentItem.article)
      } else if (k === 'f') {
        e.preventDefault()
        onToggleFavorite(currentItem.article)
      } else if (k === 't') {
        e.preventDefault()
        setShowTranslated(v => !v)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [currentItem, drawerOpen, goStep, markReadAndAdvance, onOpenArticle, onToggleFavorite])

  // 触控板 / 滚轮防抖上下切篇
  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      if (drawerOpen || feed.length <= 1) return
      const scrollable = (e.target as HTMLElement | null)?.closest('[data-focus-scroll]')
      if (scrollable && scrollable.scrollHeight > scrollable.clientHeight + 4) {
        const atTop = scrollable.scrollTop <= 1
        const atBottom = scrollable.scrollTop + scrollable.clientHeight >= scrollable.scrollHeight - 1
        if ((e.deltaY < 0 && !atTop) || (e.deltaY > 0 && !atBottom)) return
      }

      const now = Date.now()
      if (now < wheelLockUntilRef.current) return

      wheelAccumRef.current += e.deltaY
      if (wheelResetTimerRef.current) window.clearTimeout(wheelResetTimerRef.current)
      wheelResetTimerRef.current = window.setTimeout(() => {
        wheelAccumRef.current = 0
      }, 160)

      if (Math.abs(wheelAccumRef.current) >= 65) {
        const dir: 1 | -1 = wheelAccumRef.current > 0 ? 1 : -1
        wheelAccumRef.current = 0
        wheelLockUntilRef.current = now + 460
        goStep(dir)
      }
    },
    [drawerOpen, feed.length, goStep],
  )

  const resolveTitle = (article: ArticleItem) => {
    const local = translations[article.id]
    if (showTranslated && local?.title) return local.title
    return displayArticleTitle(article, showTranslated)
  }

  const resolveSummary = (article: ArticleItem) => {
    const local = translations[article.id]
    if (showTranslated && local?.summary) return local.summary
    return displayArticleSummary(article, showTranslated)
  }

  const progressPct = feed.length > 0 ? Math.round(((safeIndex + 1) / feed.length) * 100) : 100

  const panelTabs: { key: PanelKey; label: string; enabled: boolean }[] = [
    { key: 'briefing', label: uiText('focus_brief'), enabled: show('briefing') },
    { key: 'gems', label: uiText('focus_rare'), enabled: show('rare_gems') && snapshot.rare_gems.length > 0 },
    { key: 'topics', label: uiText('focus_topics'), enabled: show('topics') && snapshot.topics.length > 0 },
    { key: 'read_later', label: uiText('focus_later'), enabled: show('read_later') },
    { key: 'on_this_day', label: uiText('module_on_this_day'), enabled: show('on_this_day') },
    { key: 'notes', label: uiText('focus_notes'), enabled: show('today_notes') },
    { key: 'pace', label: uiText('focus_pace'), enabled: show('reading_pace') },
    { key: 'pulse', label: uiText('focus_pulse'), enabled: show('feed_pulse') },
  ]
  const availablePanels = panelTabs.filter(t => t.enabled)

  const slideVariants = {
    enter: (dir: number) =>
      motionMode === 'off'
        ? { opacity: 1, y: 0, scale: 1 }
        : motionMode === 'subtle'
          ? { opacity: 0, y: 0, scale: 1 }
          : { opacity: 0, y: dir > 0 ? 54 : -54, scale: 0.98 },
    center: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: motionMode === 'full' ? SPRING_GENTLE : { duration: motionMode === 'off' ? 0 : 0.14, ease: EASE_STANDARD },
    },
    exit: (dir: number) =>
      motionMode === 'off'
        ? { opacity: 1, y: 0, scale: 1 }
        : motionMode === 'subtle'
          ? { opacity: 0, transition: { duration: 0.1 } }
          : { opacity: 0, y: dir > 0 ? -48 : 48, scale: 0.98, transition: { duration: 0.18, ease: EASE_EXIT } },
  }

  const currentTranslation = currentItem ? translations[currentItem.article.id] : undefined
  const isTranslatingCurrent = currentTranslation?.status === 'loading'

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden bg-background select-none"
      onWheel={handleWheel}
    >
      {/* 顶部 2px 极细沉浸进度线 */}
      <div className="h-[2px] w-full shrink-0 bg-muted/70">
        <div
          className="h-full bg-foreground/80 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* 顶部轻浮信息带 */}
      <div className="flex shrink-0 items-center justify-between gap-3 px-6 pt-3 pb-1 text-xs text-muted-foreground">
        <div className="flex items-center gap-3 tabular-nums">
          <span>
            {uiText('focus_read')} <strong className="font-semibold text-foreground"><AnimatedNumber value={snapshot.stats.read_articles} /></strong> / {snapshot.stats.total_articles}
          </span>
          {feed.length > 0 && (
            <span className="text-muted-foreground/80">
              {safeIndex + 1} / {feed.length}{activeEarlier.hasMore ? '+' : ''}
              {currentItem?.tier === 'earlier' ? ` · ${formatRelativeDayLabel(currentItem.article.sort_at, locale)}` : ''}
            </span>
          )}
          {activeEarlier.loading && (
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <LoaderCircle className="size-3 animate-spin" />
              {uiText('focus_earlier')}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowTranslated(v => !v)}
            className={cn(
              'inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs transition-colors',
              showTranslated ? 'bg-muted/80 font-medium text-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
          >
            {isTranslatingCurrent ? <LoaderCircle className="size-3 animate-spin" /> : <Languages className="size-3" />}
            {showTranslated ? uiText('focus_translated') : uiText('layout_source')}
          </button>

          <button
            type="button"
            onClick={() => {
              setOnlyUnread(v => !v)
              setNav({ index: 0, dir: 1 })
            }}
            className="rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {onlyUnread ? uiText('press_only') : uiText('focus_include')}
          </button>

          {availablePanels.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 gap-1.5 px-2.5 text-xs text-muted-foreground hover:text-foreground"
              onClick={() => {
                if (!availablePanels.some(p => p.key === activePanel)) {
                  setActivePanel(availablePanels[0].key)
                }
                setDrawerOpen(true)
              }}
            >
              <Layers className="size-3.5" />
              {uiText('focus_more')}
            </Button>
          )}
        </div>
      </div>

      {/* 全视口沉浸舞台 */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-6 py-4">
        {currentItem ? (
          <div className="flex h-full max-h-[650px] w-full max-w-[780px] items-center gap-5">
            {/* 中央单篇沉浸画布 */}
            <div className="relative flex h-full min-w-0 flex-1 flex-col justify-center">
              <AnimatePresence mode="wait" custom={nav.dir} initial={false}>
                <motion.article
                  key={currentItem.article.id}
                  custom={nav.dir}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="flex max-h-full w-full flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm"
                >
                  {(() => {
                    const cover = todayCoverSrc(currentItem.article, props.showImages)
                    if (!cover) return null
                    return (
                      <div
                        onClick={() => onOpenArticle(currentItem.article.id)}
                        className="shrink-0 cursor-pointer border-b border-border/60"
                      >
                        <TodayCover src={cover} aspectClass="aspect-[21/9]" />
                      </div>
                    )
                  })()}

                  <div
                    data-focus-scroll
                    className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto p-6 sm:p-8 select-text"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span className="inline-flex min-w-0 items-center gap-2">
                        <FeedIcon data={currentItem.article.feed_icon} />
                        <span className="truncate font-medium text-foreground/85">{currentItem.article.feed_title}</span>
                        {currentItem.article.category_name && <span>· {currentItem.article.category_name}</span>}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-2 tabular-nums">
                        {currentItem.tier === 'pick' && <span className="font-medium text-primary">{uiText('focus_picks')}</span>}
                        {currentItem.tier === 'earlier' && (
                          <span className="rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-foreground/80">
                            {formatRelativeDayLabel(currentItem.article.sort_at, locale)}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3.5" />
                          {currentItem.article.read_minutes.toLocaleString(locale, { style: 'unit', unit: 'minute' })}
                        </span>
                        <span>{formatTimeShort(currentItem.article.sort_at, locale)}</span>
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h2
                        onClick={() => onOpenArticle(currentItem.article.id)}
                        className="cursor-pointer text-2xl font-bold leading-[1.3] tracking-tight text-foreground transition-colors hover:text-primary sm:text-[28px]"
                      >
                        {resolveTitle(currentItem.article)}
                      </h2>
                      {showTranslated && resolveTitle(currentItem.article) !== currentItem.article.title && (
                        <div className="text-xs text-muted-foreground/80">{currentItem.article.title}</div>
                      )}
                    </div>

                    {currentItem.article.pick_reason && (
                      <div className="border-l-2 border-primary/70 pl-3 text-xs font-medium text-foreground/80">
                        {currentItem.article.pick_reason}
                      </div>
                    )}

                    {resolveSummary(currentItem.article) && (
                      <p className="text-[15px] leading-[1.75] text-muted-foreground">
                        {resolveSummary(currentItem.article)}
                      </p>
                    )}

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
                      <div className="flex items-center gap-2">
                        <Button
                          className="h-9 gap-2 rounded-full px-5"
                          onClick={() => onOpenArticle(currentItem.article.id)}
                        >
                          <BookOpen className="size-4" />
                          {uiText('focus_full')}
                        </Button>
                        <Button
                          variant="secondary"
                          className="h-9 gap-1.5 rounded-full px-4"
                          onClick={() => markReadAndAdvance(currentItem.article)}
                        >
                          <Check className="size-4" />
                          {currentItem.article.is_read ? uiText('cmd_next') : uiText('focus_advance')}
                        </Button>
                      </div>

                      {nextItem ? (
                        <button
                          type="button"
                          onClick={() => goStep(1)}
                          className="group hidden max-w-[260px] items-center gap-1.5 text-right text-xs text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
                        >
                          <span className="truncate">{uiText('cmd_next')} · {resolveTitle(nextItem.article)}</span>
                          <ChevronDown className="size-3.5 shrink-0 transition-transform group-hover:translate-y-0.5" />
                        </button>
                      ) : activeEarlier.hasMore ? (
                        <button
                          type="button"
                          disabled={activeEarlier.loading}
                          onClick={() => void loadMoreEarlier()}
                          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                        >
                          {activeEarlier.loading ? <LoaderCircle className="size-3.5 animate-spin" /> : <ChevronDown className="size-3.5" />}
                          {uiText('focus_load')}
                        </button>
                      ) : null}
                    </div>
                  </div>
                </motion.article>
              </AnimatePresence>
            </div>

            {/* 右侧极简竖向操作栏 */}
            <aside className="hidden shrink-0 flex-col items-center gap-2 sm:flex" aria-label={uiText('focus_actions')}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-10 rounded-full"
                    disabled={safeIndex <= 0}
                    aria-label={uiText('cmd_previous')}
                    onClick={() => goStep(-1)}
                  >
                    <ChevronUp className="size-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="left">{uiText('cmd_previous')} (↑ / K)</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-10 rounded-full"
                    aria-label={currentItem.article.is_favorite ? uiText('article_unsave') : uiText('favorites')}
                    onClick={() => onToggleFavorite(currentItem.article)}
                  >
                    <Star className={cn('size-4', currentItem.article.is_favorite && 'fill-amber-400 text-amber-500')} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="left">{uiText('favorites')} (F)</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-10 rounded-full"
                    aria-label={uiText('focus_advance')}
                    onClick={() => markReadAndAdvance(currentItem.article)}
                  >
                    <Check className={cn('size-4', currentItem.article.is_read && 'text-emerald-500')} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="left">{uiText('focus_advance')} (D)</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-10 rounded-full"
                    aria-label={uiText('focus_switch')}
                    onClick={() => {
                      if (!showTranslated) {
                        setShowTranslated(true)
                        void translateOne(currentItem.article, false)
                      } else if (currentTranslation?.status === 'error') {
                        void translateOne(currentItem.article, true)
                      } else {
                        setShowTranslated(false)
                      }
                    }}
                  >
                    {isTranslatingCurrent ? (
                      <LoaderCircle className="size-4 animate-spin" />
                    ) : (
                      <Languages className={cn('size-4', showTranslated && 'text-primary')} />
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="left">
                  {showTranslated ? uiText('notes_original') + ' (T)' : uiText('notes_translation') + ' (T)'}
                </TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-10 rounded-full"
                    disabled={safeIndex >= feed.length - 1 && !activeEarlier.hasMore}
                    aria-label={uiText('cmd_next')}
                    onClick={() => {
                      if (safeIndex >= feed.length - 1 && activeEarlier.hasMore) {
                        void loadMoreEarlier()
                      } else {
                        goStep(1)
                      }
                    }}
                  >
                    <ChevronDown className="size-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="left">{uiText('cmd_next')} (↓ / J)</TooltipContent>
              </Tooltip>
            </aside>
          </div>
        ) : activeEarlier.loading ? (
          <div className="flex flex-col items-center gap-3 text-xs text-muted-foreground">
            <LoaderCircle className="size-6 animate-spin text-primary" />
            <span>{uiText('focus_loading')}</span>
          </div>
        ) : snapshot.window_mode === 'empty' && activeEarlier.items.length === 0 ? (
          <div className="w-full max-w-xl">
            <EmptyDateBanner
              snapshot={snapshot}
              onSelectDate={props.onSelectDate}
              onRefreshFeeds={props.onRefreshFeeds}
            />
          </div>
        ) : (
          <div className="flex max-w-md flex-col items-center gap-4 text-center">
            <CheckCircle2 className="size-10 text-emerald-500" />
            <div className="space-y-1">
              <h2 className="text-xl font-semibold text-foreground">{uiText('focus_done')}</h2>
              <p className="text-sm text-muted-foreground tabular-nums">
                {uiText('press_reading')} · {formatDuration(snapshot.stats.reading_seconds, locale)} · {uiText('press_streak', { days: snapshot.stats.streak_days.toLocaleString(locale, { style: 'unit', unit: 'day' }) })}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 rounded-full px-4"
                onClick={() => {
                  setDismissedIds(new Set())
                  setOnlyUnread(false)
                  setNav({ index: 0, dir: 1 })
                }}
              >
                <RotateCcw className="size-3.5" />
                {uiText('focus_revisit')}
              </Button>
              {availablePanels.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 rounded-full px-4"
                  onClick={() => {
                    setActivePanel(show('on_this_day') ? 'on_this_day' : availablePanels[0].key)
                    setDrawerOpen(true)
                  }}
                >
                  <Sparkles className="size-3.5" />
                  {uiText('focus_history')}
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 底部极轻手势提示 */}
      {currentItem && (
        <footer className="flex shrink-0 items-center justify-center gap-4 pb-3 text-[11px] text-muted-foreground/75">
          <span>{uiText('focus_wheel')}</span>
          <span>·</span>
          <span>Enter {uiText('focus_full')}</span>
          <span>·</span>
          <span>D {uiText('focus_advance')}</span>
          <span>·</span>
          <span>T {uiText('notes_original')}/{uiText('notes_translation')}</span>
          <span>·</span>
          <span>F {uiText('favorites')}</span>
        </footer>
      )}

      {/* 右侧按需呼出的辅助模块抽屉 */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setDrawerOpen(false)}
              className="absolute inset-0 z-20 bg-black/25 backdrop-blur-[1px]"
            />
            <motion.aside
              initial={motionMode === 'off' ? false : { x: '100%' }}
              animate={{ x: 0 }}
              exit={motionMode === 'off' ? undefined : { x: '100%' }}
              transition={motionMode === 'full' ? SPRING_GENTLE : { duration: 0.16, ease: EASE_STANDARD }}
              className="absolute inset-y-0 right-0 z-30 flex w-full max-w-md flex-col border-l border-border bg-background shadow-xl"
            >
              <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border/70 px-4 py-3">
                <div className="flex min-w-0 flex-wrap gap-1">
                  {availablePanels.map(tab => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActivePanel(tab.key)}
                      className={cn(
                        'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                        activePanel === tab.key
                          ? 'bg-foreground text-background'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                      )}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <Button variant="ghost" size="icon" className="size-7 shrink-0" aria-label={uiText('focus_drawer')} onClick={() => setDrawerOpen(false)}>
                  <X className="size-4" />
                </Button>
              </header>

              <div className="min-h-0 flex-1 overflow-y-auto p-4">
                {activePanel === 'briefing' && (
                  <BriefingModule
                    briefing={snapshot.briefing}
                    aiAvailable={snapshot.ai_available}
                    hasArticles={snapshot.articles.length > 0}
                    pending={props.briefingPending}
                    error={props.briefingError}
                    onGenerate={props.onGenerateBriefing}
                    onOpenArticle={id => onOpenArticle(id)}
                    onAskAI={props.onAskAI}
                    className="shadow-none"
                  />
                )}
                {activePanel === 'gems' && <RareGemsModule gems={snapshot.rare_gems} onOpenArticle={id => onOpenArticle(id)} className="shadow-none" />}
                {activePanel === 'topics' && <TopicsModule topics={snapshot.topics} onOpenArticle={id => onOpenArticle(id)} className="shadow-none" />}
                {activePanel === 'read_later' && (
                  <ReadLaterModule
                    items={snapshot.read_later}
                    total={snapshot.read_later_total}
                    onOpenArticle={id => onOpenArticle(id)}
                    onNextBatch={props.onNextReadLater}
                    onOpenSaveURL={props.onOpenSaveURL}
                    className="shadow-none"
                  />
                )}
                {activePanel === 'on_this_day' && <OnThisDayModule items={snapshot.on_this_day} onOpenArticle={onOpenArticle} className="shadow-none" />}
                {activePanel === 'notes' && <TodayNotesModule notes={snapshot.today_notes} onOpenArticle={onOpenArticle} className="shadow-none" />}
                {activePanel === 'pace' && <ReadingPaceModule stats={snapshot.stats} onOpenStats={props.onOpenStats} className="shadow-none" />}
                {activePanel === 'pulse' && <FeedPulseModule pulse={snapshot.feed_pulse} onRetryFeed={props.onRetryFeed} className="shadow-none" />}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
