import { Check, Clock, Star } from 'lucide-react'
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
  TodayNotesModule,
  TopicsModule,
} from '../TodayModules'
import { formatDuration, formatTimeShort, type ArticleItem, type TodayViewSharedProps } from '../today-types'

function coverSrc(article: ArticleItem, showImages: boolean): string | undefined {
  if (!showImages) return undefined
  if (article.cover_cache_key) return `/media/${encodeURIComponent(article.cover_cache_key)}`
  return article.cover_url || undefined
}

export function EditorialView(props: TodayViewSharedProps) {
  const { snapshot, visibleModules } = props
  const show = (id: Parameters<typeof visibleModules.has>[0]) => visibleModules.has(id)
  const lead = snapshot.picks[0]
  const secondary = snapshot.picks.slice(1)
  const leadCover = lead ? coverSrc(lead, props.showImages) : undefined

  return (
    <div className="mx-auto max-w-[1160px] space-y-6">
      {/* 报刊刊头 */}
      <header className="border-y-2 border-foreground/80 py-4 text-center">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] uppercase tracking-widest text-muted-foreground">
          <span>FEALDHORD DAILY</span>
          <span className="tabular-nums">{snapshot.date_key} · {snapshot.weekday}</span>
          <span className="tabular-nums">
            今日 {snapshot.stats.total_articles} 篇 · 未读 {snapshot.stats.unread_articles} · 已读 {formatDuration(snapshot.stats.reading_seconds)}
          </span>
        </div>
        <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          折栈日报
        </h1>
      </header>

      <EmptyDateBanner
        snapshot={snapshot}
        onSelectDate={props.onSelectDate}
        onRefreshFeeds={props.onRefreshFeeds}
      />

      {/* 头版：主头条 + 右侧社论与次头条 */}
      {(show('picks') || show('briefing')) && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {show('picks') && lead && (
            <article
              onClick={() => props.onOpenArticle(lead.id)}
              role="button"
              tabIndex={0}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  props.onOpenArticle(lead.id)
                }
              }}
              className={cn(
                'group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-border/80 bg-card transition-colors hover:border-primary/45',
                show('briefing') ? 'lg:col-span-7' : 'lg:col-span-12',
              )}
            >
              {leadCover && (
                <div className="aspect-[16/9] w-full overflow-hidden bg-muted">
                  <img
                    src={leadCover}
                    alt=""
                    className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                </div>
              )}
              <div className="flex flex-1 flex-col gap-2.5 p-5">
                <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5 font-medium text-primary">
                    <FeedIcon data={lead.feed_icon} />
                    {lead.feed_title}
                    {lead.category_name ? ` · ${lead.category_name}` : ''}
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Clock className="size-3.5" />
                    {lead.read_minutes} 分钟 · {formatTimeShort(lead.sort_at)}
                  </span>
                </div>
                <h2 className="font-serif text-2xl font-bold leading-snug text-foreground group-hover:text-primary">
                  {lead.title}
                </h2>
                {(lead.pick_reason || lead.summary) && (
                  <p className="line-clamp-4 text-sm leading-relaxed text-muted-foreground">
                    {lead.summary || lead.pick_reason}
                  </p>
                )}
                <div className="mt-auto flex items-center justify-between border-t border-border/50 pt-3">
                  <span className="text-xs text-primary/90">{lead.pick_reason || '头版焦点'}</span>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7"
                      aria-label={lead.is_favorite ? '取消收藏' : '收藏'}
                      onClick={e => {
                        e.stopPropagation()
                        props.onToggleFavorite(lead)
                      }}
                    >
                      <Star className={cn('size-3.5', lead.is_favorite && 'fill-amber-400 text-amber-500')} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7"
                      aria-label={lead.is_read ? '标为未读' : '标为已读'}
                      onClick={e => {
                        e.stopPropagation()
                        props.onToggleRead(lead)
                      }}
                    >
                      <Check className={cn('size-3.5', lead.is_read && 'text-emerald-500')} />
                    </Button>
                  </div>
                </div>
              </div>
            </article>
          )}

          {show('briefing') && (
            <div className={cn('flex flex-col gap-4', show('picks') && lead ? 'lg:col-span-5' : 'lg:col-span-12')}>
              <BriefingModule
                variant="editorial"
                briefing={snapshot.briefing}
                aiAvailable={snapshot.ai_available}
                hasArticles={snapshot.articles.length > 0}
                pending={props.briefingPending}
                error={props.briefingError}
                onGenerate={props.onGenerateBriefing}
                onOpenArticle={id => props.onOpenArticle(id)}
                onAskAI={props.onAskAI}
                className="flex-1"
              />
            </div>
          )}
        </div>
      )}

      {/* 次头条横栏 */}
      {show('picks') && secondary.length > 0 && (
        <section className="border-t border-border/80 pt-5">
          <h3 className="mb-3 font-serif text-base font-bold tracking-wide text-foreground">要闻导读</h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {secondary.map(article => (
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
                  'group cursor-pointer border-l-2 border-border/80 pl-3.5 transition-colors hover:border-primary',
                  article.is_read && 'opacity-65',
                )}
              >
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span className="truncate font-medium">{article.feed_title}</span>
                  <span>·</span>
                  <span className="tabular-nums">{article.read_minutes}m</span>
                </div>
                <h4 className="mt-1 line-clamp-2 font-serif text-[15px] font-semibold leading-snug text-foreground group-hover:text-primary">
                  {article.title}
                </h4>
                {(article.pick_reason || article.summary) && (
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {article.pick_reason || article.summary}
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 专栏区：低频宝藏 + 热点聚合 + 阅读节奏 */}
      {(show('rare_gems') || show('topics') || show('reading_pace')) && (
        <div className="grid grid-cols-1 gap-4 border-t border-border/70 pt-5 lg:grid-cols-3">
          {show('rare_gems') && <RareGemsModule gems={snapshot.rare_gems} onOpenArticle={id => props.onOpenArticle(id)} />}
          {show('topics') && <TopicsModule topics={snapshot.topics} onOpenArticle={id => props.onOpenArticle(id)} />}
          {show('reading_pace') && <ReadingPaceModule stats={snapshot.stats} onOpenStats={props.onOpenStats} />}
        </div>
      )}

      {/* 简讯与副刊 */}
      <div className="grid grid-cols-1 gap-4 border-t border-border/70 pt-5 lg:grid-cols-12">
        {show('article_stream') && (
          <ArticleStreamModule
            articles={snapshot.articles}
            onOpenArticle={id => props.onOpenArticle(id)}
            onToggleRead={props.onToggleRead}
            onToggleFavorite={props.onToggleFavorite}
            onMarkAllRead={props.onMarkAllRead}
            className="lg:col-span-8"
          />
        )}
        <div className={cn('space-y-4', show('article_stream') ? 'lg:col-span-4' : 'lg:col-span-12')}>
          {show('on_this_day') && <OnThisDayModule items={snapshot.on_this_day} onOpenArticle={props.onOpenArticle} />}
          {show('read_later') && (
            <ReadLaterModule
              items={snapshot.read_later}
              total={snapshot.read_later_total}
              onOpenArticle={id => props.onOpenArticle(id)}
              onNextBatch={props.onNextReadLater}
              onOpenSaveURL={props.onOpenSaveURL}
            />
          )}
          {show('today_notes') && <TodayNotesModule notes={snapshot.today_notes} onOpenArticle={props.onOpenArticle} />}
          {show('feed_pulse') && <FeedPulseModule pulse={snapshot.feed_pulse} onRetryFeed={props.onRetryFeed} />}
        </div>
      </div>
    </div>
  )
}
