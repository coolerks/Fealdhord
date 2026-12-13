import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  RotateCcw,
  SkipForward,
  Sparkles,
  Star,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FeedIcon } from '@/features/feeds/FeedIcon'
import { cn } from '@/lib/utils'
import {
  ArticleStreamModule,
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
import { formatTimeShort, type TodayViewSharedProps } from '../today-types'

type DrawerTab = 'none' | 'briefing' | 'stream' | 'gems' | 'topics' | 'read_later' | 'on_this_day' | 'notes' | 'pace' | 'pulse'

/**
 * 聚焦清流风（Focus / Zen Stage）：
 * 整屏以单篇大舞台聚焦卡为绝对中心，支持键盘快捷键逐篇刷完（Enter/Space 阅读、D 标已读、S 跳过、F 收藏、←/→ 切卡），
 * 其余所有模块收进底部的单面板按需展开抽屉，绝不信息过载。
 */
export function FocusView(props: TodayViewSharedProps) {
  const { snapshot, visibleModules, onOpenArticle, onToggleRead, onToggleFavorite } = props
  const show = (id: Parameters<typeof visibleModules.has>[0]) => visibleModules.has(id)

  const queue = useMemo(() => {
    if (snapshot.picks.length > 0) return snapshot.picks
    return snapshot.articles.filter(a => !a.is_read).slice(0, 8)
  }, [snapshot.picks, snapshot.articles])

  const [skippedIds, setSkippedIds] = useState<Set<string>>(() => new Set())
  const [cursor, setCursor] = useState(0)
  const [activeDrawer, setActiveDrawer] = useState<DrawerTab>('none')

  const remaining = useMemo(
    () => queue.filter(a => !a.is_read && !skippedIds.has(a.id)),
    [queue, skippedIds],
  )
  const completedCount = queue.length - remaining.length
  const currentIdx = remaining.length > 0 ? ((cursor % remaining.length) + remaining.length) % remaining.length : 0
  const current = remaining[currentIdx]
  const cover = current ? todayCoverSrc(current, props.showImages) : undefined

  // 键盘快捷键操控翻牌
  useEffect(() => {
    if (!current) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target
      if (target instanceof Element && target.closest('input,textarea,select,[contenteditable=true],[role=dialog]')) return
      const k = e.key.toLowerCase()
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        setCursor(c => c + 1)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        setCursor(c => c - 1)
      } else if (k === 'd') {
        e.preventDefault()
        onToggleRead(current)
      } else if (k === 's') {
        e.preventDefault()
        setSkippedIds(prev => {
          const next = new Set(prev)
          next.add(current.id)
          return next
        })
      } else if (k === 'f') {
        e.preventDefault()
        onToggleFavorite(current)
      } else if (e.key === 'Enter') {
        e.preventDefault()
        onOpenArticle(current.id)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [current, onOpenArticle, onToggleRead, onToggleFavorite])

  const allDrawerButtons: { id: DrawerTab; label: string; count?: number; enabled: boolean }[] = [
    { id: 'briefing', label: '今日简报', enabled: show('briefing') },
    { id: 'stream', label: '其余新文', count: snapshot.articles.length, enabled: show('article_stream') },
    { id: 'gems', label: '低频宝藏', count: snapshot.rare_gems.length, enabled: show('rare_gems') },
    { id: 'topics', label: '同题聚合', count: snapshot.topics.length, enabled: show('topics') },
    { id: 'read_later', label: '稍后读', count: snapshot.read_later_total, enabled: show('read_later') },
    { id: 'on_this_day', label: '历史上的今天', count: snapshot.on_this_day.length, enabled: show('on_this_day') },
    { id: 'notes', label: '今日笔记', count: snapshot.today_notes.length, enabled: show('today_notes') },
    { id: 'pace', label: '阅读节奏', enabled: show('reading_pace') },
    { id: 'pulse', label: '订阅雷达', enabled: show('feed_pulse') },
  ]
  const drawerButtons = allDrawerButtons.filter(b => b.enabled)

  return (
    <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-between gap-8 py-4 pb-10">
      <div className="space-y-5">
        <EmptyDateBanner
          snapshot={snapshot}
          onSelectDate={props.onSelectDate}
          onRefreshFeeds={props.onRefreshFeeds}
        />

        {/* 一句话简报速览条 */}
        {show('briefing') && snapshot.briefing?.report?.summary.text && (
          <button
            type="button"
            onClick={() => setActiveDrawer(cur => (cur === 'briefing' ? 'none' : 'briefing'))}
            className="flex w-full items-center gap-2.5 rounded-full border border-border/75 bg-card/80 px-4 py-2 text-left text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
          >
            <Sparkles className="size-3.5 shrink-0 text-primary" />
            <span className="line-clamp-1 flex-1">{snapshot.briefing.report.summary.text}</span>
            <span className="shrink-0 text-[11px] text-primary">展开简报</span>
          </button>
        )}

        {/* 顶部胶囊分段进度条 */}
        {show('picks') && queue.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="tabular-nums">
                聚焦精选 · 已完成 <strong className="text-foreground">{completedCount}</strong> / {queue.length}
              </span>
              {skippedIds.size > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSkippedIds(new Set())
                    setCursor(0)
                  }}
                  className="inline-flex items-center gap-1 hover:text-foreground"
                >
                  <RotateCcw className="size-3" />
                  恢复跳过的 {skippedIds.size} 篇
                </button>
              )}
            </div>
            <div className="flex gap-1.5">
              {queue.map(item => {
                const done = item.is_read || skippedIds.has(item.id)
                const isCurrent = current?.id === item.id
                return (
                  <div
                    key={item.id}
                    className={cn(
                      'h-1.5 flex-1 rounded-full transition-all',
                      isCurrent ? 'bg-primary' : done ? 'bg-primary/35' : 'bg-muted',
                    )}
                  />
                )
              })}
            </div>
          </div>
        )}

        {/* 中央 Zen 聚焦大舞台 */}
        {show('picks') && queue.length > 0 && (
          current ? (
            <article className="overflow-hidden rounded-3xl border border-border/80 bg-card shadow-md">
              <TodayCover src={cover} aspectClass="aspect-[21/9]" />
              <div className="space-y-4 p-7 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-2 font-medium text-foreground">
                    <FeedIcon data={current.feed_icon} />
                    {current.feed_title}
                    {current.category_name && (
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-normal text-muted-foreground">
                        {current.category_name}
                      </span>
                    )}
                  </span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Clock className="size-3.5" />
                    预计 {current.read_minutes} 分钟 · {formatTimeShort(current.sort_at)}
                  </span>
                </div>

                <h2 className="text-2xl font-bold leading-snug tracking-tight text-foreground sm:text-[26px]">
                  {current.title}
                </h2>

                {(current.summary || current.pick_reason) && (
                  <p className="text-[15px] leading-relaxed text-muted-foreground">
                    {current.summary || current.pick_reason}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button size="lg" className="gap-2 rounded-full px-5" onClick={() => onOpenArticle(current.id)}>
                      <BookOpen className="size-4" />
                      立即阅读
                    </Button>
                    <Button
                      variant="secondary"
                      size="lg"
                      className="gap-1.5 rounded-full px-4"
                      onClick={() => onToggleRead(current)}
                    >
                      <Check className="size-4" />
                      标已读
                    </Button>
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={current.is_favorite ? '取消收藏' : '收藏'}
                      onClick={() => onToggleFavorite(current)}
                    >
                      <Star className={cn('size-4', current.is_favorite && 'fill-amber-400 text-amber-500')} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="跳过此篇"
                      onClick={() => {
                        setSkippedIds(prev => {
                          const next = new Set(prev)
                          next.add(current.id)
                          return next
                        })
                      }}
                    >
                      <SkipForward className="size-4" />
                    </Button>
                    {remaining.length > 1 && (
                      <>
                        <Button variant="ghost" size="icon" aria-label="上一篇" onClick={() => setCursor(c => c - 1)}>
                          <ArrowLeft className="size-4" />
                        </Button>
                        <Button variant="ghost" size="icon" aria-label="下一篇" onClick={() => setCursor(c => c + 1)}>
                          <ArrowRight className="size-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 pt-1 text-[11px] text-muted-foreground/80">
                  <span><kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px]">Enter</kbd> 阅读</span>
                  <span><kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px]">D</kbd> 已读</span>
                  <span><kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px]">S</kbd> 跳过</span>
                  <span><kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px]">F</kbd> 收藏</span>
                  <span><kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px]">←/→</kbd> 切牌</span>
                </div>
              </div>
            </article>
          ) : (
            <div className="flex flex-col items-center gap-3 rounded-3xl border border-emerald-500/25 bg-emerald-500/[0.06] px-6 py-14 text-center">
              <CheckCircle2 className="size-11 text-emerald-500" />
              <div className="text-lg font-semibold text-foreground">今日精选已全部清空</div>
              <div className="text-xs text-muted-foreground">你可以放心收工，或点击下方标签按需查看其余模块。</div>
            </div>
          )
        )}
      </div>

      {/* 底部按需展开模块栏：保持聚焦态清爽，点谁展开谁 */}
      {drawerButtons.length > 0 && (
        <section className="space-y-4 border-t border-border/60 pt-5">
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {drawerButtons.map(btn => {
              const active = activeDrawer === btn.id
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setActiveDrawer(cur => (cur === btn.id ? 'none' : btn.id))}
                  className={cn(
                    'rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
                    active
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  {btn.label}
                  {btn.count != null && btn.count > 0 ? <span className="ml-1 opacity-75 tabular-nums">{btn.count}</span> : null}
                </button>
              )
            })}
          </div>

          {activeDrawer === 'briefing' && (
            <BriefingModule
              briefing={snapshot.briefing}
              aiAvailable={snapshot.ai_available}
              hasArticles={snapshot.articles.length > 0}
              pending={props.briefingPending}
              error={props.briefingError}
              onGenerate={props.onGenerateBriefing}
              onOpenArticle={id => onOpenArticle(id)}
              onAskAI={props.onAskAI}
            />
          )}
          {activeDrawer === 'stream' && (
            <ArticleStreamModule
              articles={snapshot.articles}
              onOpenArticle={id => onOpenArticle(id)}
              onToggleRead={onToggleRead}
              onToggleFavorite={onToggleFavorite}
              onMarkAllRead={props.onMarkAllRead}
            />
          )}
          {activeDrawer === 'gems' && <RareGemsModule gems={snapshot.rare_gems} onOpenArticle={id => onOpenArticle(id)} />}
          {activeDrawer === 'topics' && <TopicsModule topics={snapshot.topics} onOpenArticle={id => onOpenArticle(id)} />}
          {activeDrawer === 'read_later' && (
            <ReadLaterModule
              items={snapshot.read_later}
              total={snapshot.read_later_total}
              onOpenArticle={id => onOpenArticle(id)}
              onNextBatch={props.onNextReadLater}
              onOpenSaveURL={props.onOpenSaveURL}
            />
          )}
          {activeDrawer === 'on_this_day' && <OnThisDayModule items={snapshot.on_this_day} onOpenArticle={onOpenArticle} />}
          {activeDrawer === 'notes' && <TodayNotesModule notes={snapshot.today_notes} onOpenArticle={onOpenArticle} />}
          {activeDrawer === 'pace' && <ReadingPaceModule stats={snapshot.stats} onOpenStats={props.onOpenStats} />}
          {activeDrawer === 'pulse' && <FeedPulseModule pulse={snapshot.feed_pulse} onRetryFeed={props.onRetryFeed} />}
        </section>
      )}
    </div>
  )
}
