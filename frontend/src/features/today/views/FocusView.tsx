import { useMemo, useState } from 'react'
import { ArrowRight, BookOpen, Check, CheckCircle2, Clock, RotateCcw, SkipForward, Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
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
  TodayNotesModule,
  TopicsModule,
} from '../TodayModules'
import { formatTimeShort, type ArticleItem, type TodayViewSharedProps } from '../today-types'

function coverSrc(article: ArticleItem, showImages: boolean): string | undefined {
  if (!showImages) return undefined
  if (article.cover_cache_key) return `/media/${encodeURIComponent(article.cover_cache_key)}`
  return article.cover_url || undefined
}

export function FocusView(props: TodayViewSharedProps) {
  const { snapshot, visibleModules } = props
  const show = (id: Parameters<typeof visibleModules.has>[0]) => visibleModules.has(id)

  // 聚焦队列基于今日必读，若必读为空则回退前 6 篇未读
  const queue = useMemo(() => {
    if (snapshot.picks.length > 0) return snapshot.picks
    return snapshot.articles.filter(a => !a.is_read).slice(0, 6)
  }, [snapshot.picks, snapshot.articles])

  const [skippedIds, setSkippedIds] = useState<Set<string>>(() => new Set())
  const [cursor, setCursor] = useState(0)

  const remaining = useMemo(
    () => queue.filter(a => !a.is_read && !skippedIds.has(a.id)),
    [queue, skippedIds],
  )
  const completedCount = queue.length - remaining.length
  const progressPct = queue.length > 0 ? Math.round((completedCount / queue.length) * 100) : 100
  const current = remaining[cursor % Math.max(1, remaining.length)]
  const cover = current ? coverSrc(current, props.showImages) : undefined

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <EmptyDateBanner
        snapshot={snapshot}
        onSelectDate={props.onSelectDate}
        onRefreshFeeds={props.onRefreshFeeds}
      />

      {/* 中央聚焦翻牌主区 */}
      {show('picks') && queue.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="text-xs font-medium text-muted-foreground tabular-nums">
              今日聚焦进度 · {completedCount} / {queue.length}
            </div>
            {skippedIds.size > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 gap-1 px-2 text-xs text-muted-foreground"
                onClick={() => {
                  setSkippedIds(new Set())
                  setCursor(0)
                }}
              >
                <RotateCcw className="size-3" />
                恢复跳过
              </Button>
            )}
          </div>
          <Progress value={progressPct} className="h-1.5" />

          {current ? (
            <article className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
              {cover && (
                <div className="aspect-[21/8] w-full overflow-hidden bg-muted">
                  <img src={cover} alt="" className="size-full object-cover" />
                </div>
              )}
              <div className="space-y-3 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground/85">
                    <FeedIcon data={current.feed_icon} />
                    {current.feed_title}
                    {current.category_name ? ` · ${current.category_name}` : ''}
                  </span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Clock className="size-3.5" />
                    预计 {current.read_minutes} 分钟 · {formatTimeShort(current.sort_at)}
                  </span>
                </div>

                <h2 className="text-xl font-semibold leading-snug text-foreground">
                  {current.title}
                </h2>

                {(current.pick_reason || current.summary) && (
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {current.summary || current.pick_reason}
                  </p>
                )}

                {current.pick_reason && (
                  <div className="inline-flex rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                    {current.pick_reason}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-4">
                  <div className="flex items-center gap-2">
                    <Button className="gap-1.5" onClick={() => props.onOpenArticle(current.id)}>
                      <BookOpen className="size-4" />
                      立即阅读
                    </Button>
                    <Button
                      variant="secondary"
                      className="gap-1.5"
                      onClick={() => {
                        props.onToggleRead(current)
                      }}
                    >
                      <Check className="size-4" />
                      标已读并下一篇
                    </Button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="gap-1"
                      onClick={() => props.onToggleFavorite(current)}
                    >
                      <Star className={cn('size-4', current.is_favorite && 'fill-amber-400 text-amber-500')} />
                      {current.is_favorite ? '已收藏' : '收藏'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="gap-1 text-muted-foreground"
                      onClick={() => {
                        setSkippedIds(prev => {
                          const next = new Set(prev)
                          next.add(current.id)
                          return next
                        })
                        setCursor(c => c + 1)
                      }}
                    >
                      <SkipForward className="size-4" />
                      跳过
                    </Button>
                  </div>
                </div>
              </div>
            </article>
          ) : (
            <div className="flex flex-col items-center gap-2.5 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] px-6 py-10 text-center">
              <CheckCircle2 className="size-9 text-emerald-500" />
              <div className="text-base font-semibold text-foreground">今日精选已全部处理完成</div>
              <div className="text-xs text-muted-foreground">可以继续浏览下方的其余新文，或顺手清几篇稍后读。</div>
              {skippedIds.size > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-1 gap-1.5 text-xs"
                  onClick={() => {
                    setSkippedIds(new Set())
                    setCursor(0)
                  }}
                >
                  重看跳过的 {skippedIds.size} 篇
                  <ArrowRight className="size-3.5" />
                </Button>
              )}
            </div>
          )}
        </section>
      )}

      {show('briefing') && (
        <BriefingModule
          briefing={snapshot.briefing}
          aiAvailable={snapshot.ai_available}
          hasArticles={snapshot.articles.length > 0}
          pending={props.briefingPending}
          error={props.briefingError}
          onGenerate={props.onGenerateBriefing}
          onOpenArticle={id => props.onOpenArticle(id)}
          onAskAI={props.onAskAI}
        />
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {show('reading_pace') && <ReadingPaceModule stats={snapshot.stats} onOpenStats={props.onOpenStats} />}
        {show('rare_gems') && <RareGemsModule gems={snapshot.rare_gems} onOpenArticle={id => props.onOpenArticle(id)} />}
        {show('topics') && <TopicsModule topics={snapshot.topics} onOpenArticle={id => props.onOpenArticle(id)} />}
        {show('read_later') && (
          <ReadLaterModule
            items={snapshot.read_later}
            total={snapshot.read_later_total}
            onOpenArticle={id => props.onOpenArticle(id)}
            onNextBatch={props.onNextReadLater}
            onOpenSaveURL={props.onOpenSaveURL}
          />
        )}
        {show('on_this_day') && <OnThisDayModule items={snapshot.on_this_day} onOpenArticle={props.onOpenArticle} />}
        {show('today_notes') && <TodayNotesModule notes={snapshot.today_notes} onOpenArticle={props.onOpenArticle} />}
        {show('feed_pulse') && <FeedPulseModule pulse={snapshot.feed_pulse} onRetryFeed={props.onRetryFeed} />}
      </div>

      {show('article_stream') && (
        <ArticleStreamModule
          articles={snapshot.articles}
          onOpenArticle={id => props.onOpenArticle(id)}
          onToggleRead={props.onToggleRead}
          onToggleFavorite={props.onToggleFavorite}
          onMarkAllRead={props.onMarkAllRead}
        />
      )}
    </div>
  )
}
