import { useLocale, useUI } from '@/i18n'
import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowUpRight,
  Bookmark,
  BookOpen,
  CalendarClock,
  Check,
  CheckCheck,
  Clock,
  Flame,
  Gem,
  Highlighter,
  Layers,
  LoaderCircle,
  MessageSquareText,
  Plus,
  RefreshCw,
  Rss,
  Shuffle,
  Sparkles,
  Star,
} from 'lucide-react'
import { AnimatedNumber } from '@/components/animated-number'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { Progress } from '@/components/ui/progress'
import { FeedIcon } from '@/features/feeds/FeedIcon'
import { cn } from '@/lib/utils'
import type {
  ArticleItem,
  BriefingData,
  BriefingItem,
  NoteItem,
  RareGemItem,
} from '../../../bindings/github.com/coolerks/Fealdhord/internal/today/models'
import type { TodayOnThisDayItem } from '../../../bindings/github.com/coolerks/Fealdhord/internal/database/models'
import { formatFrequency, formatDayKey, formatPeriod, formatDuration, formatTimeShort, type SnapshotResult, type TopicCluster } from './today-types'

export function todayCoverSrc(article: ArticleItem, showImages: boolean): string | undefined {
  if (!showImages) return undefined
  if (article.cover_url && article.cover_url.startsWith('/media/')) return article.cover_url
  return undefined
}

export function TodayCover({ src, aspectClass, imgClass }: { src?: string; aspectClass: string; imgClass?: string }) {
  const [failedSrc, setFailedSrc] = useState('')
  if (!src || failedSrc === src) return null
  return (
    <div className={cn('w-full overflow-hidden bg-muted', aspectClass)}>
      <img
        src={src}
        alt=""
        loading="lazy"
        onError={() => setFailedSrc(src)}
        className={cn('size-full object-cover', imgClass)}
      />
    </div>
  )
}

function ScorePill({ score }: { score?: number | null }) {
  if (score == null) return null
  const tone =
    score >= 80
      ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
      : score >= 60
        ? 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25'
        : 'bg-muted text-muted-foreground border-border'
  return (
    <span className={cn('inline-flex items-center rounded-full border px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums', tone)}>
      {score}
    </span>
  )
}

function SectionFrame({
  icon,
  title,
  badge,
  action,
  className,
  children,
}: {
  icon?: React.ReactNode
  title: string
  badge?: React.ReactNode
  action?: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  return (
    <section className={cn('today-card flex flex-col rounded-2xl border border-border/75 bg-card/90 p-4 shadow-xs', className)}>
      <header className="mb-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          {icon && <span className="inline-flex shrink-0 text-primary">{icon}</span>}
          <h2 className="truncate text-sm font-semibold text-foreground">{title}</h2>
          {badge}
        </div>
        {action && <div className="flex shrink-0 items-center gap-1">{action}</div>}
      </header>
      <div className="min-w-0 flex-1">{children}</div>
    </section>
  )
}

/* ========================= 1. 今日简报模块 ========================= */
export function BriefingModule({
  briefing,
  aiAvailable,
  hasArticles,
  pending,
  error,
  onGenerate,
  onOpenArticle,
  onAskAI,
  className,
  variant = 'card',
}: {
  briefing?: BriefingData | null
  aiAvailable: boolean
  hasArticles: boolean
  pending: boolean
  error: string | null
  onGenerate: (force?: boolean) => void
  onOpenArticle: (articleId: string) => void
  onAskAI: (prompt?: string) => void
  className?: string
  variant?: 'card' | 'editorial' | 'minimal'
}) {
  const uiText = useUI()
  const locale = useLocale()
  const report = briefing?.report
  const sources = briefing?.sources ?? []

  const renderRefs = (item: BriefingItem) => {
    const refs = (item.refs ?? []).map(idx => sources[idx - 1]).filter(Boolean)
    if (!refs.length) return null
    return (
      <span className="ml-1.5 inline-flex flex-wrap items-center gap-1 align-middle">
        {refs.map((src, i) => (
          <SimpleTooltip key={`${src.id}-${i}`} content={`${src.feed} · ${src.title}`}>
            <button
              type="button"
              onClick={() => onOpenArticle(src.id)}
              className="inline-flex items-center rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary transition-colors hover:bg-primary/20"
            >
              {src.feed || uiText('notes_original')}
            </button>
          </SimpleTooltip>
        ))}
      </span>
    )
  }

  return (
    <SectionFrame
      icon={<Sparkles className="size-4" />}
      title={uiText('module_briefing')}
      badge={
        briefing?.generated_at ? (
          <span className="text-[11px] text-muted-foreground tabular-nums">
            {formatTimeShort(briefing.generated_at, locale)}
            {briefing.stale ? ' · ' + uiText('hub_updated') : ''}
          </span>
        ) : null
      }
      action={
        <>
          {hasArticles && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 gap-1 px-2 text-xs"
              onClick={() => onAskAI()}
            >
              <MessageSquareText className="size-3.5" />
              {uiText('press_ask')}
            </Button>
          )}
          {aiAvailable && hasArticles && (
            <Button
              variant={report ? 'ghost' : 'secondary'}
              size="sm"
              disabled={pending}
              className="h-7 gap-1 px-2 text-xs"
              onClick={() => onGenerate(Boolean(report))}
            >
              {pending ? <LoaderCircle className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
              {report ? uiText('common_refresh') : uiText('hub_generate')}
            </Button>
          )}
        </>
      }
      className={cn(
        variant === 'editorial' && 'border-primary/25 bg-primary/[0.03]',
        variant === 'minimal' && 'border-border/60 bg-transparent shadow-none',
        className,
      )}
    >
      {error && (
        <div className="mb-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </div>
      )}

      {report ? (
        <div className="space-y-3">
          <p className="text-[13.5px] leading-relaxed text-foreground/95">
            {report.summary.text}
            {renderRefs(report.summary)}
          </p>

          {report.highlights && report.highlights.length > 0 && (
            <ul className="space-y-1.5 border-t border-border/50 pt-2.5">
              {report.highlights.map((h, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs leading-relaxed text-foreground/90">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary/70" />
                  <span className="min-w-0 flex-1">
                    {h.text}
                    {renderRefs(h)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {report.topics && report.topics.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {report.topics.map((t, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    const firstRef = t.refs?.[0] ? sources[t.refs[0] - 1] : undefined
                    if (firstRef) onOpenArticle(firstRef.id)
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-muted/60 px-2.5 py-0.5 text-[11px] font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary"
                >
                  <span># {t.text}</span>
                </button>
              ))}
            </div>
          )}

          {report.questions && report.questions.length > 0 && (
            <div className="flex flex-wrap gap-1.5 border-t border-border/50 pt-2.5">
              {report.questions.map((q, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onAskAI(q.text)}
                  className="inline-flex items-center gap-1 rounded-lg border border-border/70 bg-background/80 px-2.5 py-1 text-left text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  <Sparkles className="size-3 shrink-0 text-primary/70" />
                  <span>{q.text}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-start justify-between gap-3 rounded-xl bg-muted/40 px-3.5 py-3 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <div>
            {!hasArticles
              ? uiText('stream_refresh')
              : aiAvailable
                ? uiText('hub_hint')
                : uiText('hub_ai')}
          </div>
          {aiAvailable && hasArticles && (
            <Button size="sm" disabled={pending} className="h-7 shrink-0 gap-1 text-xs" onClick={() => onGenerate(false)}>
              {pending ? <LoaderCircle className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}
              {uiText('hub_generate')}
            </Button>
          )}
        </div>
      )}
    </SectionFrame>
  )
}

/* ========================= 2. 今日必读模块 ========================= */
export function PicksModule({
  picks,
  showImages,
  onOpenArticle,
  onToggleRead,
  onToggleFavorite,
  className,
  columns = 2,
}: {
  picks: ArticleItem[]
  showImages: boolean
  onOpenArticle: (articleId: string) => void
  onToggleRead: (article: ArticleItem) => void
  onToggleFavorite: (article: ArticleItem) => void
  className?: string
  columns?: 1 | 2 | 3
}) {
  const uiText = useUI()
  const locale = useLocale()
  return (
    <SectionFrame
      icon={<Star className="size-4" />}
      title={uiText('module_picks')}
      badge={picks.length > 0 ? <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] tabular-nums text-muted-foreground">{picks.length}</span> : null}
      className={className}
    >
      {picks.length === 0 ? (
        <div className="py-6 text-center text-xs text-muted-foreground">{uiText('stream_picks')}</div>
      ) : (
        <div
          className={cn(
            'grid gap-3',
            columns === 1 && 'grid-cols-1',
            columns === 2 && 'grid-cols-1 md:grid-cols-2',
            columns === 3 && 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
          )}
        >
          {picks.map(article => {
            const cover = todayCoverSrc(article, showImages)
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
                  'group relative flex cursor-pointer flex-col overflow-hidden rounded-xl border border-border/70 bg-background/70 transition-all hover:border-primary/40 hover:bg-muted/30 focus-visible:outline-2 focus-visible:outline-ring',
                  article.is_read && 'opacity-70',
                )}
              >
                <TodayCover
                  src={cover}
                  aspectClass="aspect-[16/8]"
                  imgClass="transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <div className="flex flex-1 flex-col gap-1.5 p-3">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <FeedIcon data={article.feed_icon} />
                      <span className="truncate">{article.feed_title}</span>
                      {article.category_name && (
                        <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px]">{article.category_name}</span>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <ScorePill score={article.score} />
                      <span className="inline-flex items-center gap-0.5 tabular-nums">
                        <Clock className="size-3" />
                        {article.read_minutes.toLocaleString(locale, { style: 'unit', unit: 'minute' })}
                      </span>
                    </div>
                  </div>

                  <h3 className="line-clamp-2 text-[13.5px] font-semibold leading-snug text-foreground group-hover:text-primary">
                    {!article.is_read && <span className="mr-1.5 inline-block size-1.5 rounded-full bg-primary align-middle" />}
                    {article.title}
                  </h3>

                  {(article.pick_reason || article.summary) && (
                    <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {article.pick_reason || article.summary}
                    </p>
                  )}

                  <div className="mt-auto flex items-center justify-between pt-1.5">
                    <span className="text-[11px] text-muted-foreground tabular-nums">{formatTimeShort(article.sort_at, locale)}</span>
                    <div className="flex items-center gap-1 opacity-80 transition-opacity group-hover:opacity-100">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-6"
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
                        className="size-6"
                        aria-label={article.is_read ? uiText('tools_unread') : uiText('list_mark')}
                        onClick={e => {
                          e.stopPropagation()
                          onToggleRead(article)
                        }}
                      >
                        <Check className={cn('size-3.5', article.is_read && 'text-emerald-500')} />
                      </Button>
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </SectionFrame>
  )
}

/* ========================= 3. 低频宝藏源上新 ========================= */
export function RareGemsModule({
  gems,
  onOpenArticle,
  className,
}: {
  gems: RareGemItem[]
  onOpenArticle: (articleId: string) => void
  className?: string
}) {
  const uiText = useUI()
  return (
    <SectionFrame
      icon={<Gem className="size-4" />}
      title={uiText('module_rare_gems')}
      badge={gems.length > 0 ? <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary tabular-nums">{gems.length}</span> : null}
      className={className}
    >
      {gems.length === 0 ? (
        <div className="py-5 text-center text-xs text-muted-foreground">{uiText('stream_rare')}</div>
      ) : (
        <div className="space-y-2">
          {gems.map(gem => (
            <button
              key={gem.article.id}
              type="button"
              onClick={() => onOpenArticle(gem.article.id)}
              className="group flex w-full items-start gap-2.5 rounded-xl border border-border/60 bg-background/60 p-2.5 text-left transition-colors hover:border-primary/40 hover:bg-muted/40"
            >
              <FeedIcon data={gem.article.feed_icon} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-medium text-muted-foreground">{gem.article.feed_title}</span>
                  <span className="shrink-0 rounded-full bg-amber-500/12 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                    {formatFrequency(gem.frequency_note, uiText)}
                  </span>
                </div>
                <div className="mt-0.5 line-clamp-2 text-[13px] font-medium leading-snug text-foreground group-hover:text-primary">
                  {gem.article.title}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </SectionFrame>
  )
}

/* ========================= 4. 同题热点聚合 ========================= */
export function TopicsModule({
  topics,
  onOpenArticle,
  className,
}: {
  topics: TopicCluster[]
  onOpenArticle: (articleId: string) => void
  className?: string
}) {
  const uiText = useUI()
  return (
    <SectionFrame
      icon={<Layers className="size-4" />}
      title={uiText('module_topics')}
      badge={topics.length > 0 ? <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] tabular-nums text-muted-foreground">{topics.length}</span> : null}
      className={className}
    >
      {topics.length === 0 ? (
        <div className="py-5 text-center text-xs text-muted-foreground">{uiText('stream_topics')}</div>
      ) : (
        <div className="space-y-2.5">
          {topics.map(cluster => (
            <div key={cluster.id} className="rounded-xl border border-border/60 bg-background/60 p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-foreground">{cluster.title}</span>
                <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground tabular-nums">
                  {uiText('day_articles', { n: String(cluster.articles.length) })}
                </span>
              </div>
              <div className="space-y-1.5">
                {cluster.articles.map(a => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => onOpenArticle(a.id)}
                    className="group flex w-full items-baseline justify-between gap-2 text-left text-xs transition-colors hover:text-primary"
                  >
                    <span className="line-clamp-1 flex-1 text-foreground/90 group-hover:text-primary">{a.title}</span>
                    <span className="max-w-24 shrink-0 truncate text-[11px] text-muted-foreground">{a.feed_title}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </SectionFrame>
  )
}

/* ========================= 5. 阅读节奏与打卡 ========================= */
export function ReadingPaceModule({
  stats,
  onOpenStats,
  className,
}: {
  stats: SnapshotResult['stats']
  onOpenStats: () => void
  className?: string
}) {
  const uiText = useUI()
  const locale = useLocale()
  const readPercent = stats.total_articles > 0 ? Math.round((stats.read_articles / stats.total_articles) * 100) : 0
  const maxWeekSec = Math.max(60, ...(stats.week_days ?? []).map(d => d.reading_seconds))

  return (
    <SectionFrame
      icon={<Flame className="size-4" />}
      title={uiText('module_reading_pace')}
      action={
        <Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs text-muted-foreground" onClick={onOpenStats}>
          {uiText('stats')}
          <ArrowUpRight className="size-3" />
        </Button>
      }
      className={className}
    >
      <div className="space-y-3.5">
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-muted/45 p-2.5">
            <div className="text-[11px] text-muted-foreground">{uiText('focus_read')}</div>
            <div className="mt-0.5 text-lg font-semibold tabular-nums text-foreground">
              <AnimatedNumber value={stats.read_articles} />
              <span className="ml-0.5 text-xs font-normal text-muted-foreground">/{stats.total_articles}</span>
            </div>
          </div>
          <div className="rounded-xl bg-muted/45 p-2.5">
            <div className="text-[11px] text-muted-foreground">{uiText('stream_duration')}</div>
            <div className="mt-0.5 text-base font-semibold tabular-nums text-foreground">
              {formatDuration(stats.reading_seconds, locale)}
            </div>
          </div>
          <div className="rounded-xl bg-muted/45 p-2.5">
            <div className="text-[11px] text-muted-foreground">{uiText('stream_streak')}</div>
            <div className="mt-0.5 text-lg font-semibold tabular-nums text-foreground">
              <AnimatedNumber value={stats.streak_days} />
            </div>
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>{uiText('hub_progress')}</span>
            <span className="tabular-nums">{readPercent}%</span>
          </div>
          <Progress value={readPercent} className="h-1.5" />
        </div>

        {stats.week_days && stats.week_days.length > 0 && (
          <div className="grid grid-cols-7 gap-1.5 pt-1">
            {stats.week_days.map(day => {
              const heightPct = day.reading_seconds > 0 ? Math.max(18, Math.round((day.reading_seconds / maxWeekSec) * 100)) : 8
              return (
                <SimpleTooltip
                  key={day.date_key}
                  content={`${formatDayKey(day.date_key, locale)} · ${formatDuration(day.reading_seconds, locale)} · ${uiText('day_articles', { n: String(day.articles_read) })}`}
                >
                  <div className="flex flex-col items-center gap-1">
                    <div className="flex h-10 w-full items-end justify-center rounded-md bg-muted/40 p-1">
                      <div
                        className={cn('w-full rounded-sm transition-all', day.active ? 'bg-primary' : 'bg-muted-foreground/20')}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-muted-foreground">{formatDayKey(day.date_key, locale, true)}</span>
                  </div>
                </SimpleTooltip>
              )
            })}
          </div>
        )}
      </div>
    </SectionFrame>
  )
}

/* ========================= 6. 稍后读清库存 ========================= */
export function ReadLaterModule({
  items,
  total,
  onOpenArticle,
  onNextBatch,
  onOpenSaveURL,
  className,
}: {
  items: ArticleItem[]
  total: number
  onOpenArticle: (articleId: string) => void
  onNextBatch: () => void
  onOpenSaveURL: () => void
  className?: string
}) {
  const locale = useLocale()
  const uiText = useUI()
  return (
    <SectionFrame
      icon={<Bookmark className="size-4" />}
      title={uiText('module_read_later')}
      badge={total > 0 ? <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] tabular-nums text-muted-foreground">{total}</span> : null}
      action={
        <>
          {total > items.length && (
            <Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={onNextBatch}>
              <Shuffle className="size-3" />
              {uiText('common_shuffle')}
            </Button>
          )}
          <Button variant="ghost" size="icon" className="size-7" aria-label={uiText('common_url')} onClick={onOpenSaveURL}>
            <Plus className="size-3.5" />
          </Button>
        </>
      }
      className={className}
    >
      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-5 text-center text-xs text-muted-foreground">
          <span>{uiText('press_clear')}</span>
          <Button variant="outline" size="sm" className="h-7 text-xs" onClick={onOpenSaveURL}>
            {uiText('common_url')}
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {items.map(item => (
            <button
              key={item.id}
              type="button"
              onClick={() => onOpenArticle(item.id)}
              className="group flex w-full items-start justify-between gap-2 rounded-xl border border-border/60 bg-background/60 p-2.5 text-left transition-colors hover:border-primary/40 hover:bg-muted/40"
            >
              <div className="min-w-0 flex-1">
                <div className="line-clamp-2 text-[13px] font-medium leading-snug text-foreground group-hover:text-primary">
                  {item.title}
                </div>
                {item.summary && <div className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">{item.summary}</div>}
              </div>
              <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground tabular-nums">
                {item.read_minutes.toLocaleString(locale, { style: 'unit', unit: 'minute' })}
              </span>
            </button>
          ))}
        </div>
      )}
    </SectionFrame>
  )
}

/* ========================= 7. 历史上的今天 ========================= */
export function OnThisDayModule({
  items,
  onOpenArticle,
  className,
}: {
  items: TodayOnThisDayItem[]
  onOpenArticle: (articleId: string, highlightId?: string) => void
  className?: string
}) {
  const locale = useLocale()
  const uiText = useUI()
  return (
    <SectionFrame
      icon={<CalendarClock className="size-4" />}
      title={uiText('module_on_this_day')}
      badge={items.length > 0 ? <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] tabular-nums text-muted-foreground">{items.length}</span> : null}
      className={className}
    >
      {items.length === 0 ? (
        <div className="py-5 text-center text-xs text-muted-foreground">{uiText('hub_noPast')}</div>
      ) : (
        <div className="space-y-2">
          {items.map((item, idx) => (
            <button
              key={`${item.kind}-${item.article_id}-${idx}`}
              type="button"
              onClick={() => onOpenArticle(item.article_id, item.highlight_id || undefined)}
              className="group flex w-full flex-col gap-1 rounded-xl border border-border/60 bg-background/60 p-2.5 text-left transition-colors hover:border-primary/40 hover:bg-muted/40"
            >
              <div className="flex items-center justify-between gap-2 text-[10px]">
                <span className="rounded-full bg-primary/10 px-2 py-0.5 font-medium text-primary">{formatPeriod(item.period_label, locale)}</span>
                <span className="truncate text-muted-foreground">{item.feed_title}</span>
              </div>
              <div className="line-clamp-1 text-[13px] font-medium text-foreground group-hover:text-primary">{item.title}</div>
              {item.quote && (
                <blockquote className="line-clamp-2 border-l-2 border-primary/50 pl-2 text-xs text-muted-foreground">
                  {item.quote}
                </blockquote>
              )}
            </button>
          ))}
        </div>
      )}
    </SectionFrame>
  )
}

/* ========================= 8. 今日高亮与批注 ========================= */
export function TodayNotesModule({
  notes,
  onOpenArticle,
  className,
}: {
  notes: NoteItem[]
  onOpenArticle: (articleId: string, highlightId?: string) => void
  className?: string
}) {
  const uiText = useUI()
  return (
    <SectionFrame
      icon={<Highlighter className="size-4" />}
      title={uiText('module_today_notes')}
      badge={notes.length > 0 ? <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] tabular-nums text-muted-foreground">{notes.length}</span> : null}
      className={className}
    >
      {notes.length === 0 ? (
        <div className="py-5 text-center text-xs text-muted-foreground">{uiText('hub_noNotes')}</div>
      ) : (
        <div className="space-y-2">
          {notes.map(note => (
            <button
              key={note.id}
              type="button"
              onClick={() => onOpenArticle(note.article_id, note.id)}
              className="group flex w-full flex-col gap-1 rounded-xl border border-border/60 bg-background/60 p-2.5 text-left transition-colors hover:border-primary/40 hover:bg-muted/40"
            >
              <blockquote
                className="line-clamp-2 border-l-[3px] pl-2 text-xs leading-relaxed text-foreground/95"
                style={{ borderLeftColor: note.color || 'var(--primary)' }}
              >
                {note.quote}
              </blockquote>
              {note.note && <div className="line-clamp-2 text-xs text-muted-foreground">{note.note}</div>}
              <div className="truncate text-[11px] text-muted-foreground group-hover:text-primary">{note.article_title}</div>
            </button>
          ))}
        </div>
      )}
    </SectionFrame>
  )
}

/* ========================= 9. 订阅更新雷达 ========================= */
export function FeedPulseModule({
  pulse,
  onRetryFeed,
  className,
}: {
  pulse: SnapshotResult['feed_pulse']
  onRetryFeed: (feedId: string) => void
  className?: string
}) {
  const uiText = useUI()
  const active = pulse.active_feeds ?? []
  const failed = pulse.failed_feeds ?? []

  return (
    <SectionFrame
      icon={<Rss className="size-4" />}
      title={uiText('focus_pulse')}
      badge={
        failed.length > 0 ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-destructive/12 px-2 py-0.5 text-[10px] font-medium text-destructive">
            <AlertTriangle className="size-3" />
            {uiText('hub_errors', { n: String(failed.length) })}
          </span>
        ) : null
      }
      className={className}
    >
      {active.length === 0 && failed.length === 0 ? (
        <div className="py-5 text-center text-xs text-muted-foreground">{uiText('stream_pulse')}</div>
      ) : (
        <div className="space-y-3">
          {active.length > 0 && (
            <div className="space-y-1.5">
              {active.map(feed => (
                <div key={feed.feed_id} className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex min-w-0 items-center gap-2">
                    <FeedIcon data={feed.icon} />
                    <span className="truncate text-foreground/90">{feed.title}</span>
                  </div>
                  <span className="shrink-0 tabular-nums text-muted-foreground">
                    {uiText('day_articles', { n: String(feed.article_count) })}{feed.unread_count > 0 ? ' · ' + uiText('palette_unread', { n: String(feed.unread_count) }) : ''}
                  </span>
                </div>
              ))}
            </div>
          )}

          {failed.length > 0 && (
            <div className="space-y-1.5 border-t border-border/50 pt-2.5">
              {failed.map(feed => (
                <div key={feed.feed_id} className="flex items-center justify-between gap-2 rounded-lg bg-destructive/8 px-2.5 py-1.5 text-xs">
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium text-foreground">{feed.title}</div>
                    <div className="truncate text-[11px] text-destructive/85">{feed.last_error || uiText('hub_failures', { n: String(feed.error_count) })}</div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 shrink-0 px-2 text-[11px]"
                    onClick={() => onRetryFeed(feed.feed_id)}
                  >
                    {uiText('reader_retry')}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </SectionFrame>
  )
}

/* ========================= 10. 今日文章快扫流 ========================= */
type StreamFilter = 'all' | 'unread' | 'featured' | 'quick' | 'deep'

export function ArticleStreamModule({
  articles,
  onOpenArticle,
  onToggleRead,
  onToggleFavorite,
  onMarkAllRead,
  className,
}: {
  articles: ArticleItem[]
  onOpenArticle: (articleId: string) => void
  onToggleRead: (article: ArticleItem) => void
  onToggleFavorite: (article: ArticleItem) => void
  onMarkAllRead: (articleIds: string[], label: string) => void
  className?: string
}) {
  const uiText = useUI()
  const locale = useLocale()
  const [filter, setFilter] = useState<StreamFilter>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('')

  const categories = useMemo(() => {
    const map = new Map<string, string>()
    for (const a of articles) {
      if (a.category_id && a.category_name && !map.has(a.category_id)) {
        map.set(a.category_id, a.category_name)
      }
    }
    return Array.from(map.entries())
  }, [articles])

  const filtered = useMemo(() => {
    return articles.filter(a => {
      if (categoryFilter && a.category_id !== categoryFilter) return false
      if (filter === 'unread') return !a.is_read
      if (filter === 'featured') return a.score != null && a.score >= 70
      if (filter === 'quick') return a.length_bucket === 'quick'
      if (filter === 'deep') return a.length_bucket === 'deep'
      return true
    })
  }, [articles, filter, categoryFilter])

  const unreadIds = useMemo(() => filtered.filter(a => !a.is_read).map(a => a.id), [filtered])

  const filterChips: { id: StreamFilter; label: string }[] = [
    { id: 'all', label: uiText('nav_shortAll') },
    { id: 'unread', label: uiText('unread') },
    { id: 'featured', label: uiText('nav_featured') },
    { id: 'quick', label: uiText('stream_quick') },
    { id: 'deep', label: uiText('stream_deep') },
  ]

  return (
    <SectionFrame
      icon={<BookOpen className="size-4" />}
      title={uiText('module_article_stream')}
      badge={<span className="rounded-full bg-muted px-2 py-0.5 text-[11px] tabular-nums text-muted-foreground">{filtered.length}</span>}
      action={
        unreadIds.length > 0 ? (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-xs"
            onClick={() => onMarkAllRead(unreadIds, uiText('day_articles', { n: String(unreadIds.length) }))}
          >
            <CheckCheck className="size-3.5" />
            {uiText('stream_rest')}
          </Button>
        ) : null
      }
      className={className}
    >
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {filterChips.map(chip => (
          <button
            key={chip.id}
            type="button"
            onClick={() => setFilter(chip.id)}
            className={cn(
              'rounded-full px-2.5 py-1 text-xs font-medium transition-colors',
              filter === chip.id
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
          >
            {chip.label}
          </button>
        ))}

        {categories.length > 1 && (
          <>
            <span className="mx-1 h-3.5 w-px bg-border" />
            <button
              type="button"
              onClick={() => setCategoryFilter('')}
              className={cn(
                'rounded-full px-2.5 py-1 text-xs transition-colors',
                categoryFilter === ''
                  ? 'bg-secondary text-secondary-foreground font-medium'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              {uiText('shell_categories')}
            </button>
            {categories.map(([id, name]) => (
              <button
                key={id}
                type="button"
                onClick={() => setCategoryFilter(cur => (cur === id ? '' : id))}
                className={cn(
                  'rounded-full px-2.5 py-1 text-xs transition-colors',
                  categoryFilter === id
                    ? 'bg-secondary text-secondary-foreground font-medium'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                {name}
              </button>
            ))}
          </>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="py-8 text-center text-xs text-muted-foreground">{uiText('hub_noResults')}</div>
      ) : (
        <div className="divide-y divide-border/50">
          {filtered.map(article => (
            <div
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
                'group flex cursor-pointer items-center justify-between gap-3 py-2.5 transition-colors hover:bg-muted/35 -mx-2 px-2 rounded-lg',
                article.is_read && 'opacity-65',
              )}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  {!article.is_read && <span className="size-1.5 shrink-0 rounded-full bg-primary" />}
                  <span className="truncate text-[13.5px] font-medium text-foreground group-hover:text-primary">
                    {article.title}
                  </span>
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <FeedIcon data={article.feed_icon} />
                    {article.feed_title}
                  </span>
                  {article.category_name && <span>· {article.category_name}</span>}
                  <span className="tabular-nums">· {article.read_minutes.toLocaleString(locale, { style: 'unit', unit: 'minute' })}</span>
                  <span className="tabular-nums">· {formatTimeShort(article.sort_at, locale)}</span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <ScorePill score={article.score} />
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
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
                  className="size-7 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                  aria-label={article.is_read ? uiText('tools_unread') : uiText('list_mark')}
                  onClick={e => {
                    e.stopPropagation()
                    onToggleRead(article)
                  }}
                >
                  <Check className={cn('size-3.5', article.is_read && 'text-emerald-500')} />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </SectionFrame>
  )
}

/* ========================= 空日期引导 Banner ========================= */
export function EmptyDateBanner({
  snapshot,
  onSelectDate,
  onRefreshFeeds,
}: {
  snapshot: SnapshotResult
  onSelectDate: (dateKey: string) => void
  onRefreshFeeds: () => void
}) {
  const locale = useLocale()
  const uiText = useUI()
  if (snapshot.window_mode !== 'empty') return null
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-border bg-muted/35 px-4 py-3.5">
      <div className="space-y-0.5">
        <div className="text-sm font-medium text-foreground">
          {snapshot.is_today ? uiText('stream_empty') : `${formatDayKey(snapshot.date_key, locale)} · ${uiText('press_none')}`}
        </div>
        <div className="text-xs text-muted-foreground">
          {snapshot.nearest_active_date
            ? uiText('stream_nearest', { date: formatDayKey(snapshot.nearest_active_date, locale) })
            : uiText('stream_refresh')}
        </div>
      </div>
      <div className="flex items-center gap-2">
        {snapshot.nearest_active_date && (
          <Button variant="secondary" size="sm" className="h-8 text-xs" onClick={() => onSelectDate(snapshot.nearest_active_date!)}>
            {formatDayKey(snapshot.nearest_active_date, locale)} →
          </Button>
        )}
        {snapshot.is_today && (
          <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs" onClick={onRefreshFeeds}>
            <RefreshCw className="size-3.5" />
            {uiText('cmd_refresh')}
          </Button>
        )}
      </div>
    </div>
  )
}
