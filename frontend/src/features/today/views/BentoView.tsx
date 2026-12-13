import { useMemo } from 'react'
import {
  ArrowUpRight,
  Check,
  LoaderCircle,
  MessageSquareText,
  Plus,
  RefreshCw,
  Shuffle,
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

function LeadPickCard({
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
        'group flex h-full cursor-pointer flex-col overflow-hidden rounded-xl border border-border/75 bg-card transition-colors hover:border-foreground/25 focus-visible:outline-2 focus-visible:outline-ring',
        article.is_read && 'opacity-70',
      )}
    >
      {cover && (
        <div className="border-b border-border/60">
          <TodayCover
            src={cover}
            aspectClass="aspect-[16/9]"
            imgClass="transition-transform duration-300 group-hover:scale-[1.015]"
          />
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <FeedIcon data={article.feed_icon} />
            <span className="truncate font-medium text-foreground/80">{article.feed_title}</span>
            {article.category_name && <span className="shrink-0">· {article.category_name}</span>}
          </span>
          <span className="shrink-0 tabular-nums">{article.read_minutes} 分钟</span>
        </div>

        <h3 className="line-clamp-2 text-[17px] font-semibold leading-snug tracking-tight text-foreground group-hover:text-primary">
          {article.title}
        </h3>

        {(article.summary || article.pick_reason) && (
          <p className="line-clamp-3 text-[13px] leading-relaxed text-muted-foreground">
            {article.summary || article.pick_reason}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between pt-2 text-[11px] text-muted-foreground">
          <span className="tabular-nums">{formatTimeShort(article.sort_at)}</span>
          <div className="flex items-center gap-0.5 opacity-70 transition-opacity group-hover:opacity-100">
            <Button
              variant="ghost"
              size="icon"
              className="size-7"
              aria-label={article.is_favorite ? '取消收藏' : '收藏'}
              onClick={e => {
                e.stopPropagation()
                onToggleFavorite()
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
                onToggleRead()
              }}
            >
              <Check className={cn('size-3.5', article.is_read && 'text-emerald-500')} />
            </Button>
          </div>
        </div>
      </div>
    </article>
  )
}

function Panel({
  title,
  meta,
  action,
  className,
  children,
}: {
  title: string
  meta?: React.ReactNode
  action?: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  return (
    <section className={cn('flex flex-col rounded-xl border border-border/75 bg-card p-4', className)}>
      <header className="mb-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-baseline gap-2">
          <h2 className="truncate text-[13px] font-semibold text-foreground">{title}</h2>
          {meta && <span className="truncate text-[11px] text-muted-foreground tabular-nums">{meta}</span>}
        </div>
        {action && <div className="flex shrink-0 items-center gap-1">{action}</div>}
      </header>
      <div className="min-w-0 flex-1">{children}</div>
    </section>
  )
}

/**
 * 工作台（Bento）：
 * 克制的原生桌面仪表台风格——去渐变、去装饰图标、去套娃嵌套、上图下文清晰分界。
 */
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

  const leadPick = snapshot.picks[0]
  const restPicks = snapshot.picks.slice(1, 5)
  const report = snapshot.briefing?.report
  const sources = snapshot.briefing?.sources ?? []

  // 有内容的右侧辅助面板优先展示，避免空白大盒子占位
  const hasRareGems = snapshot.rare_gems.length > 0
  const showRareInRightRail = show('rare_gems') && hasRareGems

  return (
    <div className="mx-auto max-w-[1320px] space-y-4 pb-8">
      <EmptyDateBanner
        snapshot={snapshot}
        onSelectDate={props.onSelectDate}
        onRefreshFeeds={props.onRefreshFeeds}
      />

      {/* 第一排：简报 + 阅读进度 */}
      {(show('briefing') || show('reading_pace')) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {show('briefing') && (
            <Panel
              title="简报"
              meta={
                snapshot.briefing?.generated_at
                  ? `${formatTimeShort(snapshot.briefing.generated_at)}${snapshot.briefing.stale ? ' · 待更新' : ''}`
                  : undefined
              }
              action={
                <>
                  {snapshot.articles.length > 0 && (
                    <Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs text-muted-foreground" onClick={() => props.onAskAI()}>
                      <MessageSquareText className="size-3.5" />
                      追问
                    </Button>
                  )}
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
                </>
              }
              className={show('reading_pace') ? 'lg:col-span-8' : 'lg:col-span-12'}
            >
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
                              onClick={() => firstRef && props.onOpenArticle(firstRef.id)}
                              className="min-w-0 flex-1 text-left text-foreground/90 transition-colors hover:text-primary"
                            >
                              <span className="mr-2 font-mono text-[11px] text-muted-foreground">0{idx + 1}</span>
                              {h.text}
                            </button>
                            {firstRef && (
                              <span className="max-w-28 shrink-0 truncate text-[11px] text-muted-foreground">
                                {firstRef.feed}
                              </span>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  )}

                  {report.topics && report.topics.length > 0 && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-xs text-muted-foreground">
                      {report.topics.map((t, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            const ref = t.refs?.[0] ? sources[t.refs[0] - 1] : undefined
                            if (ref) props.onOpenArticle(ref.id)
                          }}
                          className="transition-colors hover:text-foreground"
                        >
                          #{t.text}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-2 text-xs text-muted-foreground">
                  {snapshot.articles.length === 0
                    ? '当前日期暂无文章。'
                    : snapshot.ai_available
                      ? '点击右上角「生成」梳理今日要点与议题。'
                      : '当前按规则聚合今日内容，配置 AI 模型后可生成简报。'}
                </div>
              )}
            </Panel>
          )}

          {show('reading_pace') && (
            <Panel
              title="阅读进度"
              action={
                <Button variant="ghost" size="sm" className="h-7 gap-0.5 px-2 text-xs text-muted-foreground" onClick={props.onOpenStats}>
                  统计
                  <ArrowUpRight className="size-3" />
                </Button>
              }
              className={show('briefing') ? 'lg:col-span-4' : 'lg:col-span-12'}
            >
              <div className="flex h-full flex-col justify-between gap-4">
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <div className="text-[11px] text-muted-foreground">已读</div>
                    <div className="mt-0.5 text-xl font-semibold tracking-tight tabular-nums text-foreground">
                      <AnimatedNumber value={snapshot.stats.read_articles} />
                      <span className="text-xs font-normal text-muted-foreground">/{snapshot.stats.total_articles}</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-muted-foreground">时长</div>
                    <div className="mt-0.5 text-xl font-semibold tracking-tight tabular-nums text-foreground">
                      {formatDuration(snapshot.stats.reading_seconds)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-muted-foreground">连续</div>
                    <div className="mt-0.5 text-xl font-semibold tracking-tight tabular-nums text-foreground">
                      <AnimatedNumber value={snapshot.stats.streak_days} />
                      <span className="ml-0.5 text-xs font-normal text-muted-foreground">天</span>
                    </div>
                  </div>
                </div>

                {/* 极细进度条 */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
                    <span>今日消化</span>
                    <span>{readPct}%</span>
                  </div>
                  <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-foreground/80 transition-all duration-300" style={{ width: `${readPct}%` }} />
                  </div>
                </div>

                {/* 纤细 7 天活跃条 */}
                {snapshot.stats.week_days.length > 0 && (
                  <div className="grid grid-cols-7 gap-2 pt-1">
                    {snapshot.stats.week_days.map(day => {
                      const h = day.reading_seconds > 0 ? Math.max(16, Math.round((day.reading_seconds / maxWeekSec) * 100)) : 6
                      return (
                        <div key={day.date_key} className="flex flex-col items-center gap-1" title={`${day.date_key} · ${formatDuration(day.reading_seconds)}`}>
                          <div className="flex h-10 w-full items-end justify-center">
                            <div
                              className={cn('w-2.5 rounded-xs transition-all', day.active ? 'bg-foreground/80' : 'bg-muted')}
                              style={{ height: `${h}%` }}
                            />
                          </div>
                          <span className="text-[10px] text-muted-foreground">{day.label.replace('周', '')}</span>
                        </div>
                      )
                    })}
                  </div>
                )}

                {categoryBreakdown.length > 0 && (
                  <div className="flex flex-wrap gap-x-3 gap-y-1 border-t border-border/50 pt-2.5 text-[11px] text-muted-foreground tabular-nums">
                    {categoryBreakdown.map(([name, count]) => (
                      <span key={name}>{name} {count}</span>
                    ))}
                  </div>
                )}
              </div>
            </Panel>
          )}
        </div>
      )}

      {/* 第二排：今日必读（主卡 + 紧凑列表） + 有内容时的低频更新 */}
      {(show('picks') || showRareInRightRail) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {show('picks') && (
            <div className={cn('grid grid-cols-1 gap-4 md:grid-cols-12', showRareInRightRail ? 'lg:col-span-8' : 'lg:col-span-12')}>
              {leadPick ? (
                <>
                  <div className={restPicks.length > 0 ? 'md:col-span-6' : 'md:col-span-12'}>
                    <LeadPickCard
                      article={leadPick}
                      showImages={props.showImages}
                      onOpen={() => props.onOpenArticle(leadPick.id)}
                      onToggleRead={() => props.onToggleRead(leadPick)}
                      onToggleFavorite={() => props.onToggleFavorite(leadPick)}
                    />
                  </div>

                  {restPicks.length > 0 && (
                    <Panel title="更多必读" meta={`${restPicks.length} 篇`} className="md:col-span-6">
                      <div className="divide-y divide-border/50">
                        {restPicks.map(article => {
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
                                'group flex cursor-pointer items-center gap-3 py-3 first:pt-0 last:pb-0',
                                article.is_read && 'opacity-60',
                              )}
                            >
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                  <FeedIcon data={article.feed_icon} />
                                  <span className="truncate">{article.feed_title}</span>
                                  <span className="tabular-nums">· {article.read_minutes}m</span>
                                </div>
                                <h4 className="line-clamp-2 text-[13.5px] font-medium leading-snug text-foreground group-hover:text-primary">
                                  {article.title}
                                </h4>
                              </div>
                              {thumb && (
                                <div className="size-14 shrink-0 overflow-hidden rounded-lg border border-border/50 bg-muted">
                                  <TodayCover src={thumb} aspectClass="size-14" />
                                </div>
                              )}
                            </article>
                          )
                        })}
                      </div>
                    </Panel>
                  )}
                </>
              ) : (
                <Panel title="今日必读" className="md:col-span-12">
                  <div className="py-6 text-center text-xs text-muted-foreground">暂无推荐文章</div>
                </Panel>
              )}
            </div>
          )}

          {showRareInRightRail && (
            <Panel
              title="低频更新"
              meta={`${snapshot.rare_gems.length} 篇`}
              className={show('picks') ? 'lg:col-span-4' : 'lg:col-span-12'}
            >
              <div className="divide-y divide-border/50">
                {snapshot.rare_gems.map(gem => (
                  <button
                    key={gem.article.id}
                    type="button"
                    onClick={() => props.onOpenArticle(gem.article.id)}
                    className="group block w-full py-2.5 text-left first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                      <span className="truncate">{gem.article.feed_title}</span>
                      <span className="shrink-0">{gem.frequency_note}</span>
                    </div>
                    <div className="mt-0.5 line-clamp-2 text-[13px] font-medium text-foreground group-hover:text-primary">
                      {gem.article.title}
                    </div>
                  </button>
                ))}
              </div>
            </Panel>
          )}
        </div>
      )}

      {/* 第三排：同题 / 稍后读 / 历史上的今天（统一克制卡片，按实际数量自适应列数） */}
      {(show('topics') || show('read_later') || show('on_this_day')) && (
        <div
          className={cn(
            'grid grid-cols-1 gap-4',
            [show('topics'), show('read_later'), show('on_this_day')].filter(Boolean).length === 2 && 'lg:grid-cols-2',
            [show('topics'), show('read_later'), show('on_this_day')].filter(Boolean).length === 3 && 'lg:grid-cols-3',
          )}
        >
          {show('topics') && (
            <Panel title="同题" meta={snapshot.topics.length > 0 ? `${snapshot.topics.length}` : undefined}>
              {snapshot.topics.length === 0 ? (
                <div className="py-4 text-xs text-muted-foreground">今日暂无跨源重合话题</div>
              ) : (
                <div className="divide-y divide-border/50">
                  {snapshot.topics.map(cluster => (
                    <div key={cluster.id} className="py-2.5 first:pt-0 last:pb-0">
                      <div className="mb-1 flex items-center justify-between text-xs font-medium text-foreground">
                        <span>{cluster.title}</span>
                        <span className="text-[11px] font-normal text-muted-foreground tabular-nums">{cluster.articles.length} 篇</span>
                      </div>
                      <div className="space-y-1">
                        {cluster.articles.map(a => (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => props.onOpenArticle(a.id)}
                            className="block w-full truncate text-left text-xs text-muted-foreground transition-colors hover:text-primary"
                          >
                            {a.title}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Panel>
          )}

          {show('read_later') && (
            <Panel
              title="稍后读"
              meta={snapshot.read_later_total > 0 ? `${snapshot.read_later_total}` : undefined}
              action={
                <>
                  {snapshot.read_later_total > snapshot.read_later.length && (
                    <Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs text-muted-foreground" onClick={props.onNextReadLater}>
                      <Shuffle className="size-3" />
                      换一批
                    </Button>
                  )}
                  <Button variant="ghost" size="icon" className="size-7 text-muted-foreground" aria-label="保存网页链接" onClick={props.onOpenSaveURL}>
                    <Plus className="size-3.5" />
                  </Button>
                </>
              }
            >
              {snapshot.read_later.length === 0 ? (
                <div className="py-4 text-xs text-muted-foreground">稍后读已清空</div>
              ) : (
                <div className="divide-y divide-border/50">
                  {snapshot.read_later.map(item => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => props.onOpenArticle(item.id)}
                      className="group flex w-full items-baseline justify-between gap-2 py-2 text-left first:pt-0 last:pb-0"
                    >
                      <span className="line-clamp-1 text-[13px] text-foreground/90 group-hover:text-primary">{item.title}</span>
                      <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">{item.read_minutes}m</span>
                    </button>
                  ))}
                </div>
              )}
            </Panel>
          )}

          {show('on_this_day') && (
            <Panel title="历史上的今天" meta={snapshot.on_this_day.length > 0 ? `${snapshot.on_this_day.length}` : undefined}>
              {snapshot.on_this_day.length === 0 ? (
                <div className="py-4 text-xs text-muted-foreground">暂无往期同日记录</div>
              ) : (
                <div className="divide-y divide-border/50">
                  {snapshot.on_this_day.map((item, idx) => (
                    <button
                      key={`${item.article_id}-${idx}`}
                      type="button"
                      onClick={() => props.onOpenArticle(item.article_id, item.highlight_id || undefined)}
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
              )}
            </Panel>
          )}
        </div>
      )}

      {/* 第四排：今日笔记与订阅雷达 */}
      {(show('today_notes') || show('feed_pulse')) && (
        <div className={cn('grid grid-cols-1 gap-4', show('today_notes') && show('feed_pulse') && 'lg:grid-cols-2')}>
          {show('today_notes') && (
            <Panel title="今日笔记" meta={snapshot.today_notes.length > 0 ? `${snapshot.today_notes.length}` : undefined}>
              {snapshot.today_notes.length === 0 ? (
                <div className="py-4 text-xs text-muted-foreground">当日尚未记录高亮或批注</div>
              ) : (
                <div className="divide-y divide-border/50">
                  {snapshot.today_notes.map(note => (
                    <button
                      key={note.id}
                      type="button"
                      onClick={() => props.onOpenArticle(note.article_id, note.id)}
                      className="group block w-full py-2.5 text-left first:pt-0 last:pb-0"
                    >
                      <blockquote className="line-clamp-2 border-l-2 pl-2.5 text-xs text-foreground/90" style={{ borderLeftColor: note.color || 'var(--foreground)' }}>
                        {note.quote}
                      </blockquote>
                      <div className="mt-1 truncate text-[11px] text-muted-foreground group-hover:text-primary">{note.article_title}</div>
                    </button>
                  ))}
                </div>
              )}
            </Panel>
          )}

          {show('feed_pulse') && (
            <FeedPulseModule pulse={snapshot.feed_pulse} onRetryFeed={props.onRetryFeed} className="rounded-xl shadow-none" />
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
          className="rounded-xl shadow-none"
        />
      )}
    </div>
  )
}
