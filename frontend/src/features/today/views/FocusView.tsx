import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Layers,
  RotateCcw,
  Sparkles,
  Star,
  X,
} from 'lucide-react'
import { AnimatedNumber } from '@/components/animated-number'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { FeedIcon } from '@/features/feeds/FeedIcon'
import { EASE_EXIT, EASE_STANDARD, SPRING_GENTLE, useMotionMode } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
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
import { formatDuration, formatTimeShort, type ArticleItem, type TodayViewSharedProps } from '../today-types'

type PanelKey = 'briefing' | 'gems' | 'topics' | 'read_later' | 'on_this_day' | 'notes' | 'pace' | 'pulse'

interface FocusCardItem {
  article: ArticleItem
  tier: 'pick' | 'stream'
}

/**
 * 聚焦沉浸流（Focus Feed）：
 * 借鉴短视频“一屏一条、低摩擦上下滑刷、即时正反馈、沉浸无干扰”的心流机制，
 * 转化为属于深度文字阅读的沉浸舞台：
 * - 精选在前 + 今日其余文章无缝衔接成一条连续流
 * - 滚轮/触控板防抖上下滑切篇，支持 ↑/↓/J/K/Enter/D/F 快捷操作
 * - 标已读后轻快上滑切入下一篇并联动今日已读滚轮计数
 * - 右侧极简操作栏 + 角落按需呼出辅助模块浮层，主舞台 100% 纯净
 */
export function FocusView(props: TodayViewSharedProps) {
  const { snapshot, visibleModules, onOpenArticle, onToggleRead, onToggleFavorite } = props
  const show = (id: Parameters<typeof visibleModules.has>[0]) => visibleModules.has(id)
  const motionMode = useMotionMode()

  // 构建连续流畅队列：精选必读排最前，后面无缝接今日其余文章（去重）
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
    return list
  }, [snapshot.picks, snapshot.articles])

  const [onlyUnread, setOnlyUnread] = useState(true)
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(() => new Set())
  const [nav, setNav] = useState<{ index: number; dir: 1 | -1 }>({ index: 0, dir: 1 })
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [activePanel, setActivePanel] = useState<PanelKey>('briefing')

  const wheelLockUntilRef = useRef(0)
  const wheelAccumRef = useRef(0)
  const wheelResetTimerRef = useRef<number | null>(null)

  const feed = useMemo(() => {
    if (!onlyUnread) return fullStream
    return fullStream.filter(item => !item.article.is_read && !dismissedIds.has(item.article.id))
  }, [fullStream, onlyUnread, dismissedIds])

  const safeIndex = feed.length > 0 ? Math.min(nav.index, feed.length - 1) : 0
  const currentItem = feed[safeIndex]
  const nextItem = feed[safeIndex + 1]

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

  // 键盘沉浸操控：↑/↓ 或 J/K 上下滑刷，Enter/Space 阅读全文，D 标已读并切下一篇，F 收藏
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
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [currentItem, drawerOpen, goStep, markReadAndAdvance, onOpenArticle, onToggleFavorite])

  // 触控板 / 滚轮防抖上下切篇（防止 macOS 惯性连跳）
  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      if (drawerOpen || feed.length <= 1) return
      // 若鼠标在卡片内可滚动摘要区且尚未滚到底/顶，不抢占滚动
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

  const totalCount = fullStream.length
  const progressPct = feed.length > 0 ? Math.round(((safeIndex + 1) / feed.length) * 100) : 100

  const panelTabs: { key: PanelKey; label: string; enabled: boolean }[] = [
    { key: 'briefing', label: '简报', enabled: show('briefing') },
    { key: 'gems', label: '低频更新', enabled: show('rare_gems') && snapshot.rare_gems.length > 0 },
    { key: 'topics', label: '同题', enabled: show('topics') && snapshot.topics.length > 0 },
    { key: 'read_later', label: '稍后读', enabled: show('read_later') },
    { key: 'on_this_day', label: '历史上的今天', enabled: show('on_this_day') },
    { key: 'notes', label: '今日笔记', enabled: show('today_notes') },
    { key: 'pace', label: '阅读进度', enabled: show('reading_pace') },
    { key: 'pulse', label: '订阅雷达', enabled: show('feed_pulse') },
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

      {/* 顶部轻浮信息带：极少元素，不抢主舞台焦点 */}
      <div className="flex shrink-0 items-center justify-between gap-3 px-6 pt-3 pb-1 text-xs text-muted-foreground">
        <div className="flex items-center gap-3 tabular-nums">
          <span>
            已读 <strong className="font-semibold text-foreground"><AnimatedNumber value={snapshot.stats.read_articles} /></strong> / {snapshot.stats.total_articles}
          </span>
          {feed.length > 0 && (
            <span className="text-muted-foreground/80">
              当前第 {safeIndex + 1} / {feed.length} 篇
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setOnlyUnread(v => !v)
              setNav({ index: 0, dir: 1 })
            }}
            className="rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {onlyUnread ? '仅刷未读' : `全部 ${totalCount} 篇`}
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
              简报与更多
            </Button>
          )}
        </div>
      </div>

      {/* 全视口沉浸舞台 */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-6 py-4">
        {snapshot.window_mode === 'empty' ? (
          <div className="w-full max-w-xl">
            <EmptyDateBanner
              snapshot={snapshot}
              onSelectDate={props.onSelectDate}
              onRefreshFeeds={props.onRefreshFeeds}
            />
          </div>
        ) : currentItem ? (
          <div className="flex h-full max-h-[640px] w-full max-w-[780px] items-center gap-5">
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
                  {/* 封面图（上图下文清晰分界） */}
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

                  {/* 核心内容钩子区 */}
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
                        {currentItem.tier === 'pick' && (
                          <span className="font-medium text-primary">精选</span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3.5" />
                          {currentItem.article.read_minutes} 分钟
                        </span>
                        <span>{formatTimeShort(currentItem.article.sort_at)}</span>
                      </span>
                    </div>

                    <h2
                      onClick={() => onOpenArticle(currentItem.article.id)}
                      className="cursor-pointer text-2xl font-bold leading-[1.3] tracking-tight text-foreground transition-colors hover:text-primary sm:text-[28px]"
                    >
                      {currentItem.article.title}
                    </h2>

                    {currentItem.article.pick_reason && (
                      <div className="border-l-2 border-primary/70 pl-3 text-xs font-medium text-foreground/80">
                        {currentItem.article.pick_reason}
                      </div>
                    )}

                    {currentItem.article.summary && (
                      <p className="text-[15px] leading-[1.75] text-muted-foreground">
                        {currentItem.article.summary}
                      </p>
                    )}

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
                      <div className="flex items-center gap-2">
                        <Button
                          className="h-9 gap-2 rounded-full px-5"
                          onClick={() => onOpenArticle(currentItem.article.id)}
                        >
                          <BookOpen className="size-4" />
                          读全文
                        </Button>
                        <Button
                          variant="secondary"
                          className="h-9 gap-1.5 rounded-full px-4"
                          onClick={() => markReadAndAdvance(currentItem.article)}
                        >
                          <Check className="size-4" />
                          {currentItem.article.is_read ? '下一篇' : '已读并下一篇'}
                        </Button>
                      </div>

                      {nextItem && (
                        <button
                          type="button"
                          onClick={() => goStep(1)}
                          className="group hidden max-w-[260px] items-center gap-1.5 text-right text-xs text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
                        >
                          <span className="truncate">下一篇：{nextItem.article.title}</span>
                          <ChevronDown className="size-3.5 shrink-0 transition-transform group-hover:translate-y-0.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </motion.article>
              </AnimatePresence>
            </div>

            {/* 右侧极简竖向操作栏（滚刷节奏落点） */}
            <aside className="hidden shrink-0 flex-col items-center gap-2 sm:flex" aria-label="聚焦快捷操作">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-10 rounded-full"
                    disabled={safeIndex <= 0}
                    aria-label="上一篇"
                    onClick={() => goStep(-1)}
                  >
                    <ChevronUp className="size-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="left">上一篇 (↑ / K)</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-10 rounded-full"
                    aria-label={currentItem.article.is_favorite ? '取消收藏' : '收藏'}
                    onClick={() => onToggleFavorite(currentItem.article)}
                  >
                    <Star className={cn('size-4', currentItem.article.is_favorite && 'fill-amber-400 text-amber-500')} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="left">收藏 (F)</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-10 rounded-full"
                    aria-label="标已读并切下一篇"
                    onClick={() => markReadAndAdvance(currentItem.article)}
                  >
                    <Check className={cn('size-4', currentItem.article.is_read && 'text-emerald-500')} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="left">已读并下一篇 (D)</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-10 rounded-full"
                    disabled={safeIndex >= feed.length - 1}
                    aria-label="下一篇"
                    onClick={() => goStep(1)}
                  >
                    <ChevronDown className="size-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="left">下一篇 (↓ / J)</TooltipContent>
              </Tooltip>
            </aside>
          </div>
        ) : (
          /* 全部刷完的克制终屏 */
          <div className="flex max-w-md flex-col items-center gap-4 text-center">
            <CheckCircle2 className="size-10 text-emerald-500" />
            <div className="space-y-1">
              <h2 className="text-xl font-semibold text-foreground">今日未读已全部刷完</h2>
              <p className="text-sm text-muted-foreground tabular-nums">
                今天专注阅读 {formatDuration(snapshot.stats.reading_seconds)} · 连续打卡第 {snapshot.stats.streak_days} 天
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
                重温今日全部（{totalCount} 篇）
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
                  看看简报与历史
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 底部极轻手势提示 */}
      {currentItem && (
        <footer className="flex shrink-0 items-center justify-center gap-4 pb-3 text-[11px] text-muted-foreground/75">
          <span>滚轮 / ↑↓ 切换</span>
          <span>·</span>
          <span>Enter 读全文</span>
          <span>·</span>
          <span>D 已读并下一篇</span>
          <span>·</span>
          <span>F 收藏</span>
        </footer>
      )}

      {/* 右侧按需呼出的辅助模块抽屉（平时完全隐藏，不破坏沉浸感） */}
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
                <Button variant="ghost" size="icon" className="size-7 shrink-0" aria-label="关闭抽屉" onClick={() => setDrawerOpen(false)}>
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
