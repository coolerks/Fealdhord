import { useMemo } from 'react'
import {
  ArrowUpRight,
  Bookmark,
  CalendarClock,
  Check,
  Clock,
  Flame,
  Gem,
  Highlighter,
  Layers,
  LoaderCircle,
  MessageSquareText,
  Plus,
  RefreshCw,
  Shuffle,
  Sparkles,
  Star,
} from 'lucide-react'
import { AnimatedNumber } from '@/components/animated-number'
import { Button } from '@/components/ui/button'
import { FeedIcon } from '@/features/feeds/FeedIcon'
import { cn } from '@/lib/utils'
import {
  ArticleStreamModule,
  EmptyDateBanner,
  FeedPulseModule,
  TodayCover,
  todayCoverSrc,
} from '../TodayModules'
import { formatDuration, formatTimeShort, type ArticleItem, type TodayViewSharedProps } from '../today-types'

function RadialProgress({ percent }: { percent: number }) {
  const radius = 26
  const stroke = 5
  const normalized = Math.max(0, Math.min(100, percent))
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (normalized / 100) * circumference
  return (
    <div className="relative flex size-16 shrink-0 items-center justify-center">
      <svg className="size-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r={radius} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-muted/70" />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="text-primary transition-all duration-500"
        />
      </svg>
      <span className="absolute text-xs font-bold tabular-nums text-foreground">{normalized}%</span>
    </div>
  )
}

function HeroPickCard({
  article,
  showImages,
  onOpen,
  onToggleRead,
  onToggleFavorite,
}: {
  article: ArticleItem
  showImages: boolean
  onOpen: () => void
  onToggleRead: () => void
  onToggleFavorite: () => void
}) {
  const cover = todayCoverSrc(article, showImages)
  return (
    <article
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onOpen()
        }
      }}
      className={cn(
        'group relative flex min-h-[250px] cursor-pointer flex-col justify-end overflow-hidden rounded-2xl border border-border/80 bg-card transition-all hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-ring',
        article.is_read && 'opacity-75',
      )}
    >
      {cover ? (
        <>
          <img
            src={cover}
            alt=""
            loading="lazy"
            className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/10" />
        </>
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-primary/14 via-primary/5 to-card" />
      )}

      <div className={cn('relative z-10 flex flex-col gap-2 p-5', cover ? 'text-white' : 'text-foreground')}>
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-medium backdrop-blur-sm',
              cover ? 'bg-white/15 text-white' : 'bg-primary/12 text-primary',
            )}
          >
            <FeedIcon data={article.feed_icon} />
            <span className="truncate">{article.feed_title}</span>
          </span>
          <span className={cn('inline-flex items-center gap-1 tabular-nums', cover ? 'text-white/80' : 'text-muted-foreground')}>
            <Clock className="size-3" />
            {article.read_minutes} 分钟
          </span>
        </div>

        <h3 className="line-clamp-2 text-lg font-bold leading-snug">{article.title}</h3>
        {(article.pick_reason || article.summary) && (
          <p className={cn('line-clamp-2 text-xs leading-relaxed', cover ? 'text-white/80' : 'text-muted-foreground')}>
            {article.pick_reason || article.summary}
          </p>
        )}

        <div className="mt-1 flex items-center justify-between">
          <span className={cn('text-[11px] tabular-nums', cover ? 'text-white/70' : 'text-muted-foreground')}>
            {formatTimeShort(article.sort_at)}
            {article.category_name ? ` · ${article.category_name}` : ''}
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className={cn('size-7', cover && 'text-white hover:bg-white/20 hover:text-white')}
              aria-label={article.is_favorite ? '取消收藏' : '收藏'}
              onClick={e => {
                e.stopPropagation()
                onToggleFavorite()
              }}
            >
              <Star className={cn('size-3.5', article.is_favorite && 'fill-amber-400 text-amber-400')} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={cn('size-7', cover && 'text-white hover:bg-white/20 hover:text-white')}
              aria-label={article.is_read ? '标为未读' : '标为已读'}
              onClick={e => {
                e.stopPropagation()
                onToggleRead()
              }}
            >
              <Check className={cn('size-3.5', article.is_read && 'text-emerald-400')} />
            </Button>
          </div>
        </div>
      </div>
    </article>
  )
}

export function BentoView(props: TodayViewSharedProps) {
  const { snapshot, visibleModules } = props
  const show = (id: Parameters<typeof visibleModules.has>[0]) => visibleModules.has(id)

  const readPct = snapshot.stats.total_articles > 0
    ? Math.round((snapshot.stats.read_articles / snapshot.stats.total_articles) * 100)
    : 0
  const maxWeekSec = Math.max(60, ...snapshot.stats.week_days.map(d => d.reading_seconds))

  const categoryBreakdown = useMemo(() => {
    const counts = new Map<string, number>()
    for (const a of snapshot.articles) {
      const name = a.category_name || '未分类'
      counts.set(name, (counts.get(name) ?? 0) + 1)
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
  }, [snapshot.articles])

  const heroPick = snapshot.picks[0]
  const restPicks = snapshot.picks.slice(1)
  const report = snapshot.briefing?.report
  const sources = snapshot.briefing?.sources ?? []

  return (
    <div className="mx-auto max-w-[1360px] space-y-4">
      <EmptyDateBanner
        snapshot={snapshot}
        onSelectDate={props.onSelectDate}
        onRefreshFeeds={props.onRefreshFeeds}
      />

      {/* 第一排：主色氛围 Hero 简报 + 环形数据驾驶舱 */}
      {(show('briefing') || show('reading_pace')) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {show('briefing') && (
            <section
              className={cn(
                'relative overflow-hidden rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/[0.08] via-card to-card p-5 shadow-xs',
                show('reading_pace') ? 'lg:col-span-8' : 'lg:col-span-12',
              )}
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex size-7 items-center justify-center rounded-lg bg-primary/15 text-primary">
                    <Sparkles className="size-4" />
                  </span>
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">今日情报脉络</h2>
                    {snapshot.briefing?.generated_at ? (
                      <div className="text-[11px] text-muted-foreground tabular-nums">
                        更新于 {formatTimeShort(snapshot.briefing.generated_at)}
                        {snapshot.briefing.stale ? ' · 有新文章待更新' : ''}
                      </div>
                    ) : null}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {snapshot.articles.length > 0 && (
                    <Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => props.onAskAI()}>
                      <MessageSquareText className="size-3.5" />
                      追问
                    </Button>
                  )}
                  {snapshot.ai_available && snapshot.articles.length > 0 && (
                    <Button
                      variant={report ? 'outline' : 'default'}
                      size="sm"
                      disabled={props.briefingPending}
                      className="h-7 gap-1 px-2.5 text-xs"
                      onClick={() => props.onGenerateBriefing(Boolean(report))}
                    >
                      {props.briefingPending ? <LoaderCircle className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
                      {report ? '刷新' : '生成简报'}
                    </Button>
                  )}
                </div>
              </div>

              {props.briefingError && (
                <div className="mb-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  {props.briefingError}
                </div>
              )}

              {report ? (
                <div className="space-y-3">
                  <p className="text-[14px] font-medium leading-relaxed text-foreground">{report.summary.text}</p>
                  {report.highlights && report.highlights.length > 0 && (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {report.highlights.slice(0, 4).map((h, idx) => {
                        const firstRef = h.refs?.[0] ? sources[h.refs[0] - 1] : undefined
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => firstRef && props.onOpenArticle(firstRef.id)}
                            className="group flex items-start gap-2 rounded-xl border border-border/60 bg-background/70 p-2.5 text-left text-xs leading-relaxed text-foreground/90 transition-colors hover:border-primary/40"
                          >
                            <span className="mt-0.5 font-mono text-[10px] font-bold text-primary">0{idx + 1}</span>
                            <span className="line-clamp-2 flex-1 group-hover:text-primary">{h.text}</span>
                          </button>
                        )
                      })}
                    </div>
                  )}
                  {report.topics && report.topics.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {report.topics.map((t, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            const ref = t.refs?.[0] ? sources[t.refs[0] - 1] : undefined
                            if (ref) props.onOpenArticle(ref.id)
                          }}
                          className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary transition-colors hover:bg-primary/20"
                        >
                          # {t.text}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-background/60 px-4 py-3 text-xs text-muted-foreground">
                  <span>
                    {snapshot.articles.length === 0
                      ? '当前日期暂无新文章。'
                      : snapshot.ai_available
                        ? '点击「生成简报」，用 AI 提炼今日全库的核心动态与话题。'
                        : '当前以规则引擎聚合今日精选、热点与阅读数据；配置 AI 后可解锁智能简报。'}
                  </span>
                </div>
              )}
            </section>
          )}

          {show('reading_pace') && (
            <section
              className={cn(
                'flex flex-col justify-between rounded-2xl border border-border/75 bg-card p-5 shadow-xs',
                show('briefing') ? 'lg:col-span-4' : 'lg:col-span-12',
              )}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Flame className="size-4 text-amber-500" />
                  <h2 className="text-sm font-semibold text-foreground">阅读驾驶舱</h2>
                </div>
                <Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs text-muted-foreground" onClick={props.onOpenStats}>
                  统计
                  <ArrowUpRight className="size-3" />
                </Button>
              </div>

              <div className="my-3 flex items-center gap-4">
                <RadialProgress percent={readPct} />
                <div className="grid flex-1 grid-cols-2 gap-2">
                  <div>
                    <div className="text-[11px] text-muted-foreground">今日已读</div>
                    <div className="text-lg font-bold tabular-nums text-foreground">
                      <AnimatedNumber value={snapshot.stats.read_articles} />
                      <span className="text-xs font-normal text-muted-foreground">/{snapshot.stats.total_articles}</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-muted-foreground">连续打卡</div>
                    <div className="text-lg font-bold tabular-nums text-foreground">
                      <AnimatedNumber value={snapshot.stats.streak_days} />
                      <span className="ml-0.5 text-xs font-normal text-muted-foreground">天</span>
                    </div>
                  </div>
                  <div className="col-span-2 text-xs text-muted-foreground">
                    专注阅读 <span className="font-semibold text-foreground">{formatDuration(snapshot.stats.reading_seconds)}</span>
                  </div>
                </div>
              </div>

              {snapshot.stats.week_days.length > 0 && (
                <div className="grid grid-cols-7 gap-1.5 border-t border-border/50 pt-3">
                  {snapshot.stats.week_days.map(day => {
                    const h = day.reading_seconds > 0 ? Math.max(20, Math.round((day.reading_seconds / maxWeekSec) * 100)) : 8
                    return (
                      <div key={day.date_key} className="flex flex-col items-center gap-1" title={`${day.date_key}：${formatDuration(day.reading_seconds)}`}>
                        <div className="flex h-9 w-full items-end rounded bg-muted/50 p-0.5">
                          <div className={cn('w-full rounded-xs', day.active ? 'bg-primary' : 'bg-muted-foreground/20')} style={{ height: `${h}%` }} />
                        </div>
                        <span className="text-[10px] text-muted-foreground">{day.label}</span>
                      </div>
                    )
                  })}
                </div>
              )}

              {categoryBreakdown.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-border/50 pt-2.5">
                  {categoryBreakdown.map(([name, count]) => (
                    <span key={name} className="rounded-md bg-muted/70 px-2 py-0.5 text-[10px] text-muted-foreground tabular-nums">
                      {name} {count}
                    </span>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* 第二排：非对称视觉必读画廊 + 低频宝藏琥珀卡 */}
      {(show('picks') || show('rare_gems')) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {show('picks') && (
            <div className={cn('space-y-3', show('rare_gems') ? 'lg:col-span-8' : 'lg:col-span-12')}>
              {heroPick ? (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                  <div className={restPicks.length > 0 ? 'md:col-span-7' : 'md:col-span-12'}>
                    <HeroPickCard
                      article={heroPick}
                      showImages={props.showImages}
                      onOpen={() => props.onOpenArticle(heroPick.id)}
                      onToggleRead={() => props.onToggleRead(heroPick)}
                      onToggleFavorite={() => props.onToggleFavorite(heroPick)}
                    />
                  </div>
                  {restPicks.length > 0 && (
                    <div className="flex flex-col gap-2.5 md:col-span-5">
                      {restPicks.slice(0, 3).map(article => {
                        const thumb = todayCoverSrc(article, props.showImages)
                        return (
                          <article
                            key={article.id}
                            onClick={() => props.onOpenArticle(article.id)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={e => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault()
                                props.onOpenArticle(article.id)
                              }
                            }}
                            className={cn(
                              'group flex flex-1 cursor-pointer items-center gap-3 rounded-xl border border-border/75 bg-card p-3 transition-colors hover:border-primary/40 hover:bg-muted/30',
                              article.is_read && 'opacity-65',
                            )}
                          >
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                <FeedIcon data={article.feed_icon} />
                                <span className="truncate">{article.feed_title}</span>
                                <span className="tabular-nums">· {article.read_minutes}m</span>
                              </div>
                              <h4 className="line-clamp-2 text-[13px] font-semibold leading-snug text-foreground group-hover:text-primary">
                                {article.title}
                              </h4>
                            </div>
                            {thumb && (
                              <div className="size-14 shrink-0 overflow-hidden rounded-lg bg-muted">
                                <TodayCover src={thumb} aspectClass="size-14" />
                              </div>
                            )}
                          </article>
                        )
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl border border-border/70 bg-card p-6 text-center text-xs text-muted-foreground">
                  暂无今日必读推荐
                </div>
              )}
            </div>
          )}

          {show('rare_gems') && (
            <section
              className={cn(
                'flex flex-col rounded-2xl border border-amber-500/25 bg-gradient-to-b from-amber-500/[0.06] to-card p-4 shadow-xs',
                show('picks') ? 'lg:col-span-4' : 'lg:col-span-12',
              )}
            >
              <header className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Gem className="size-4 text-amber-500" />
                  <h2 className="text-sm font-semibold text-foreground">低频宝藏上新</h2>
                </div>
                <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                  {snapshot.rare_gems.length}
                </span>
              </header>
              {snapshot.rare_gems.length === 0 ? (
                <div className="flex flex-1 items-center justify-center py-8 text-xs text-muted-foreground">今日暂无低频源更新</div>
              ) : (
                <div className="space-y-2">
                  {snapshot.rare_gems.map(gem => (
                    <button
                      key={gem.article.id}
                      type="button"
                      onClick={() => props.onOpenArticle(gem.article.id)}
                      className="group flex w-full flex-col gap-1 rounded-xl border border-amber-500/20 bg-background/80 p-2.5 text-left transition-colors hover:border-amber-500/50"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px]">
                        <span className="truncate font-medium text-muted-foreground">{gem.article.feed_title}</span>
                        <span className="shrink-0 font-semibold text-amber-600 dark:text-amber-400">{gem.frequency_note}</span>
                      </div>
                      <div className="line-clamp-2 text-xs font-medium text-foreground group-hover:text-primary">{gem.article.title}</div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* 第三排：功能矩阵（同题聚合 / 稍后读 / 历史时间轴 / 摘录便利贴 / 订阅雷达） */}
      {(show('topics') || show('read_later') || show('on_this_day')) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {show('topics') && (
            <section className="rounded-2xl border border-border/75 bg-card p-4 shadow-xs">
              <header className="mb-3 flex items-center gap-2">
                <Layers className="size-4 text-primary" />
                <h2 className="text-sm font-semibold text-foreground">同题热点聚合</h2>
              </header>
              {snapshot.topics.length === 0 ? (
                <div className="py-6 text-center text-xs text-muted-foreground">今日暂无跨源重合话题</div>
              ) : (
                <div className="space-y-2.5">
                  {snapshot.topics.map(cluster => (
                    <div key={cluster.id} className="rounded-xl bg-muted/45 p-3">
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="text-xs font-semibold text-foreground">{cluster.title}</span>
                        <span className="font-mono text-[10px] text-muted-foreground">{cluster.articles.length} 篇</span>
                      </div>
                      <div className="space-y-1">
                        {cluster.articles.map(a => (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => props.onOpenArticle(a.id)}
                            className="block w-full truncate text-left text-xs text-foreground/85 hover:text-primary"
                          >
                            · {a.title}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {show('read_later') && (
            <section className="rounded-2xl border border-border/75 bg-card p-4 shadow-xs">
              <header className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bookmark className="size-4 text-primary" />
                  <h2 className="text-sm font-semibold text-foreground">稍后读清库存</h2>
                </div>
                <div className="flex items-center gap-1">
                  {snapshot.read_later_total > snapshot.read_later.length && (
                    <Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={props.onNextReadLater}>
                      <Shuffle className="size-3" />
                      换一批
                    </Button>
                  )}
                  <Button variant="ghost" size="icon" className="size-7" aria-label="保存网页链接" onClick={props.onOpenSaveURL}>
                    <Plus className="size-3.5" />
                  </Button>
                </div>
              </header>
              {snapshot.read_later.length === 0 ? (
                <div className="py-6 text-center text-xs text-muted-foreground">稍后读已清空</div>
              ) : (
                <div className="space-y-2">
                  {snapshot.read_later.map(item => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => props.onOpenArticle(item.id)}
                      className="group flex w-full items-center justify-between gap-2 rounded-xl bg-muted/45 px-3 py-2 text-left transition-colors hover:bg-muted"
                    >
                      <span className="line-clamp-2 text-xs font-medium text-foreground group-hover:text-primary">{item.title}</span>
                      <span className="shrink-0 font-mono text-[10px] text-muted-foreground">{item.read_minutes}m</span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {show('on_this_day') && (
            <section className="rounded-2xl border border-border/75 bg-card p-4 shadow-xs">
              <header className="mb-3 flex items-center gap-2">
                <CalendarClock className="size-4 text-primary" />
                <h2 className="text-sm font-semibold text-foreground">历史上的今天</h2>
              </header>
              {snapshot.on_this_day.length === 0 ? (
                <div className="py-6 text-center text-xs text-muted-foreground">暂无往期同日记录</div>
              ) : (
                <div className="relative space-y-3 pl-4 before:absolute before:inset-y-1 before:left-1.5 before:w-px before:bg-border">
                  {snapshot.on_this_day.map((item, idx) => (
                    <button
                      key={`${item.article_id}-${idx}`}
                      type="button"
                      onClick={() => props.onOpenArticle(item.article_id, item.highlight_id || undefined)}
                      className="group relative block w-full text-left"
                    >
                      <span className="absolute -left-[13px] top-1.5 size-2 rounded-full border-2 border-card bg-primary" />
                      <div className="text-[10px] font-semibold text-primary">{item.period_label}</div>
                      <div className="line-clamp-1 text-xs font-medium text-foreground group-hover:text-primary">{item.title}</div>
                      {item.quote && <div className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">“{item.quote}”</div>}
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {(show('today_notes') || show('feed_pulse')) && (
        <div className={cn('grid grid-cols-1 gap-4', show('today_notes') && show('feed_pulse') && 'lg:grid-cols-2')}>
          {show('today_notes') && (
            <section className="rounded-2xl border border-border/75 bg-card p-4 shadow-xs">
              <header className="mb-3 flex items-center gap-2">
                <Highlighter className="size-4 text-primary" />
                <h2 className="text-sm font-semibold text-foreground">今日高亮与批注</h2>
              </header>
              {snapshot.today_notes.length === 0 ? (
                <div className="py-5 text-center text-xs text-muted-foreground">当日尚未记录高亮或批注</div>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {snapshot.today_notes.map(note => (
                    <button
                      key={note.id}
                      type="button"
                      onClick={() => props.onOpenArticle(note.article_id, note.id)}
                      className="group flex flex-col gap-1 rounded-xl border border-border/60 bg-muted/35 p-3 text-left transition-colors hover:border-primary/40"
                    >
                      <blockquote className="line-clamp-2 border-l-2 pl-2 text-xs text-foreground" style={{ borderLeftColor: note.color || 'var(--primary)' }}>
                        {note.quote}
                      </blockquote>
                      <div className="mt-auto truncate pt-1 text-[10px] text-muted-foreground group-hover:text-primary">{note.article_title}</div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {show('feed_pulse') && (
            <FeedPulseModule pulse={snapshot.feed_pulse} onRetryFeed={props.onRetryFeed} />
          )}
        </div>
      )}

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
