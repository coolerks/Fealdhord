import { useLocale, useUI } from '@/i18n'
import { useMemo, useState } from 'react'
import { Check, CheckCheck, Clock, LoaderCircle, MessageSquareText, RefreshCw, Shuffle, Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FeedIcon } from '@/features/feeds/FeedIcon'
import { cn } from '@/lib/utils'
import { EmptyDateBanner, TodayCover, todayCoverSrc } from '../TodayModules'
import { formatFrequency, formatDayKey, formatPeriod, formatDuration, formatTimeShort, type TodayViewSharedProps } from '../today-types'

/**
 * 报刊头版风（Editorial）：
 * 彻底摒弃现代圆角白卡片，采用传统印刷报纸的多栏分割线、报耳、粗细双横线、大号衬线标题与专栏排版。
 */
export function EditorialView(props: TodayViewSharedProps) {
  const uiText = useUI()
  const locale = useLocale()
  const { snapshot, visibleModules } = props
  const show = (id: Parameters<typeof visibleModules.has>[0]) => visibleModules.has(id)

  const [streamOnlyUnread, setStreamOnlyUnread] = useState(false)
  const lead = snapshot.picks[0]
  const sideBriefs = snapshot.picks.slice(1, 5)
  const leadCover = lead ? todayCoverSrc(lead, props.showImages) : undefined
  const report = snapshot.briefing?.report
  const sources = snapshot.briefing?.sources ?? []

  const streamArticles = useMemo(
    () => (streamOnlyUnread ? snapshot.articles.filter(a => !a.is_read) : snapshot.articles),
    [snapshot.articles, streamOnlyUnread],
  )
  const unreadIds = useMemo(() => streamArticles.filter(a => !a.is_read).map(a => a.id), [streamArticles])

  return (
    <div className="mx-auto max-w-[1200px] pb-12 text-foreground">
      {/* 印刷报头：左右报耳 + 居中超大衬线刊名 + 粗细双线 */}
      <header className="mb-6">
        <div className="grid grid-cols-1 items-center gap-3 border-t-2 border-foreground/85 pt-3 pb-4 md:grid-cols-12">
          <div className="hidden border border-foreground/25 px-3 py-2 text-[11px] leading-relaxed md:col-span-3 md:block">
            <div className="font-semibold tracking-wider text-foreground/80">{uiText('press_reading')}</div>
            <div className="tabular-nums text-muted-foreground">
              {uiText('article_read')} {snapshot.stats.read_articles}/{snapshot.stats.total_articles} · {formatDuration(snapshot.stats.reading_seconds, locale)}
            </div>
            <div className="tabular-nums text-muted-foreground">{uiText('press_streak', { days: snapshot.stats.streak_days.toLocaleString(locale, { style: 'unit', unit: 'day' }) })}</div>
          </div>

          <div className="text-center md:col-span-6">
            <div className="font-mono text-[10px] uppercase tracking-[0.28em] text-muted-foreground">
              FEALDHORD DAILY EDITION
            </div>
            <h1 className="mt-1 font-serif text-4xl font-black tracking-tight text-foreground sm:text-5xl">
              {uiText('press_daily')}
            </h1>
          </div>

          <div className="hidden border border-foreground/25 px-3 py-2 text-right text-[11px] leading-relaxed md:col-span-3 md:block">
            <div className="font-semibold tracking-wider text-foreground/80">{uiText('press_published')}</div>
            <div className="tabular-nums text-muted-foreground">{formatDayKey(snapshot.date_key, locale)}</div>
            <div className="text-muted-foreground">{formatDayKey(snapshot.date_key, locale, true)} · {snapshot.is_today ? uiText('press_issue') : uiText('press_archive')}</div>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-y border-foreground/30 py-1.5 text-[11px] text-muted-foreground">
          <span className="tabular-nums">{formatDayKey(snapshot.date_key, locale)} · {formatDayKey(snapshot.date_key, locale, true)}</span>
          <span>{uiText('day_articles', { n: snapshot.stats.total_articles.toLocaleString(locale) })} · {uiText('palette_unread', { n: snapshot.stats.unread_articles.toLocaleString(locale) })}</span>
          <button type="button" className="underline-offset-4 hover:text-foreground hover:underline" onClick={props.onOpenStats}>
            {uiText('press_stats')} →
          </button>
        </div>
      </header>

      <div className="mb-6">
        <EmptyDateBanner
          snapshot={snapshot}
          onSelectDate={props.onSelectDate}
          onRefreshFeeds={props.onRefreshFeeds}
        />
      </div>

      {/* 第一版：三栏经典报纸头版（左：要闻编号导读 | 中：头版主文 | 右：今日社论） */}
      {(show('picks') || show('briefing')) && (
        <section className="grid grid-cols-1 gap-6 border-b-2 border-foreground/80 pb-8 lg:grid-cols-12 lg:gap-0 lg:divide-x lg:divide-foreground/15">
          {/* 左栏：要闻导读 */}
          {show('picks') && sideBriefs.length > 0 && (
            <aside className="space-y-4 lg:col-span-3 lg:pr-5">
              <div className="border-b border-foreground/40 pb-1 font-serif text-xs font-bold uppercase tracking-widest text-foreground/80">
                {uiText('press_headlines')}
              </div>
              <div className="divide-y divide-foreground/10">
                {sideBriefs.map((article, idx) => (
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
                    className={cn('group cursor-pointer py-3 first:pt-1', article.is_read && 'opacity-60')}
                  >
                    <div className="flex items-baseline gap-2">
                      <span className="font-serif text-lg font-bold leading-none text-foreground/35 tabular-nums">
                        0{idx + 2}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-serif text-[15px] font-bold leading-snug text-foreground group-hover:text-primary">
                          {article.title}
                        </h3>
                        <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                          <span className="truncate">{article.feed_title}</span>
                          <span>·</span>
                          <span className="tabular-nums">{article.read_minutes.toLocaleString(locale, { style: 'unit', unit: 'minute' })}</span>
                        </div>
                        {(article.pick_reason || article.summary) && (
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                            {article.pick_reason || article.summary}
                          </p>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </aside>
          )}

          {/* 中栏：头版主头条 */}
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
                'group cursor-pointer lg:px-6',
                sideBriefs.length > 0 && show('briefing')
                  ? 'lg:col-span-5'
                  : show('briefing')
                    ? 'lg:col-span-8 lg:pl-0'
                    : sideBriefs.length > 0
                      ? 'lg:col-span-9 lg:pr-0'
                      : 'lg:col-span-12 lg:px-0',
              )}
            >
              <div className="mb-2 flex items-center justify-between text-[11px] uppercase tracking-widest text-muted-foreground">
                <span className="font-semibold text-primary">{uiText('press_lead')} · {lead.category_name || uiText('nav_featured')}</span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Clock className="size-3" />
                  {lead.read_minutes.toLocaleString(locale, { style: 'unit', unit: 'minute' })} · {formatTimeShort(lead.sort_at, locale)}
                </span>
              </div>

              <h2 className="font-serif text-3xl font-black leading-[1.2] tracking-tight text-foreground group-hover:text-primary">
                {lead.title}
              </h2>

              <div className="mt-2.5 flex items-center justify-between border-y border-foreground/15 py-1.5 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 font-medium text-foreground/85">
                  <FeedIcon data={lead.feed_icon} />
                  {lead.feed_title}
                  {lead.author ? ` / ${lead.author}` : ''}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-6"
                    aria-label={lead.is_favorite ? uiText('article_unsave') : uiText('favorites')}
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
                    className="size-6"
                    aria-label={lead.is_read ? uiText('tools_unread') : uiText('list_mark')}
                    onClick={e => {
                      e.stopPropagation()
                      props.onToggleRead(lead)
                    }}
                  >
                    <Check className={cn('size-3.5', lead.is_read && 'text-emerald-500')} />
                  </Button>
                </div>
              </div>

              {leadCover && (
                <div className="my-4 border border-foreground/15">
                  <TodayCover src={leadCover} aspectClass="aspect-[16/10]" imgClass="transition-transform duration-500 group-hover:scale-[1.02]" />
                </div>
              )}

              {(lead.summary || lead.pick_reason) && (
                <p className="mt-3 font-serif text-[15px] leading-[1.8] text-foreground/85 first-letter:float-left first-letter:mr-2 first-letter:font-serif first-letter:text-4xl first-letter:font-bold first-letter:leading-none">
                  {lead.summary || lead.pick_reason}
                </p>
              )}
            </article>
          )}

          {/* 右栏：今日社论（AI 简报，纯报纸专栏排版） */}
          {show('briefing') && (
            <aside
              className={cn(
                'space-y-4 lg:pl-5',
                show('picks') && lead ? 'lg:col-span-4' : 'lg:col-span-12 lg:pl-0',
              )}
            >
              <div className="flex items-center justify-between border-b border-foreground/40 pb-1">
                <span className="font-serif text-xs font-bold uppercase tracking-widest text-foreground/80">{uiText('press_editorial')}</span>
                <div className="flex items-center gap-1">
                  {snapshot.articles.length > 0 && (
                    <Button variant="ghost" size="sm" className="h-6 gap-1 px-1.5 text-[11px]" onClick={() => props.onAskAI()}>
                      <MessageSquareText className="size-3" />
                      {uiText('press_ask')}
                    </Button>
                  )}
                  {snapshot.ai_available && snapshot.articles.length > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={props.briefingPending}
                      className="h-6 gap-1 px-1.5 text-[11px]"
                      onClick={() => props.onGenerateBriefing(Boolean(report))}
                    >
                      {props.briefingPending ? <LoaderCircle className="size-3 animate-spin" /> : <RefreshCw className="size-3" />}
                      {report ? uiText('press_edit') : uiText('press_publish')}
                    </Button>
                  )}
                </div>
              </div>

              {props.briefingError && (
                <div className="border-l-2 border-destructive pl-2.5 text-xs text-destructive">{props.briefingError}</div>
              )}

              {report ? (
                <div className="space-y-4">
                  <p className="font-serif text-[14.5px] leading-[1.75] text-foreground/95">
                    {report.summary.text}
                  </p>

                  {report.highlights && report.highlights.length > 0 && (
                    <ol className="space-y-2.5 border-t border-foreground/15 pt-3">
                      {report.highlights.map((h, idx) => {
                        const firstRef = h.refs?.[0] ? sources[h.refs[0] - 1] : undefined
                        return (
                          <li key={idx} className="text-xs leading-relaxed text-foreground/90">
                            <span className="mr-1.5 font-mono font-bold text-foreground/50">{idx + 1}.</span>
                            <span>{h.text}</span>
                            {firstRef && (
                              <button
                                type="button"
                                onClick={() => props.onOpenArticle(firstRef.id)}
                                className="ml-1.5 text-[11px] text-primary underline-offset-2 hover:underline"
                              >
                                [{firstRef.feed}]
                              </button>
                            )}
                          </li>
                        )
                      })}
                    </ol>
                  )}

                  {report.topics && report.topics.length > 0 && (
                    <div className="border-t border-foreground/15 pt-3">
                      <div className="mb-1.5 text-[10px] uppercase tracking-widest text-muted-foreground">{uiText('press_keywords')}</div>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium text-foreground/85">
                        {report.topics.map((t, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              const ref = t.refs?.[0] ? sources[t.refs[0] - 1] : undefined
                              if (ref) props.onOpenArticle(ref.id)
                            }}
                            className="hover:text-primary"
                          >
                            #{t.text}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="font-serif text-xs leading-relaxed text-muted-foreground">
                  {snapshot.ai_available && snapshot.articles.length > 0
                    ? uiText('press_start')
                    : uiText('press_rules')}
                </p>
              )}
            </aside>
          )}
        </section>
      )}

      {/* 第二版：专栏与副刊（按有内容的栏目自适应列数，低频拾珠仅在有更新时出现，避免留白） */}
      {(() => {
        const showRareCol = show('rare_gems') && snapshot.rare_gems.length > 0
        const showTopicsCol = show('topics') && snapshot.topics.length > 0
        const showHistoryCol = show('on_this_day') && snapshot.on_this_day.length > 0
        const cols = [showRareCol, showTopicsCol, showHistoryCol].filter(Boolean).length
        if (cols === 0) return null
        return (
          <section
            className={cn(
              'grid grid-cols-1 gap-6 border-b border-foreground/30 py-7 lg:gap-0 lg:divide-x lg:divide-foreground/15',
              cols === 2 && 'lg:grid-cols-2',
              cols === 3 && 'lg:grid-cols-3',
            )}
          >
            {showRareCol && (
              <div className={cn('space-y-3', cols > 1 && 'lg:pr-6')}>
                <h3 className="border-b border-foreground/40 pb-1 font-serif text-xs font-bold uppercase tracking-widest">
                  {uiText('module_rare_gems')}
                </h3>
                <div className="divide-y divide-foreground/10">
                  {snapshot.rare_gems.map(gem => (
                    <button
                      key={gem.article.id}
                      type="button"
                      onClick={() => props.onOpenArticle(gem.article.id)}
                      className="group block w-full py-2.5 text-left first:pt-0"
                    >
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>{gem.article.feed_title}</span>
                        <span className="italic">{formatFrequency(gem.frequency_note, uiText)}</span>
                      </div>
                      <div className="mt-0.5 font-serif text-sm font-semibold text-foreground group-hover:text-primary">
                        {gem.article.title}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {showTopicsCol && (
              <div
                className={cn(
                  'space-y-3',
                  showRareCol && showHistoryCol && 'lg:px-6',
                  showRareCol && !showHistoryCol && 'lg:pl-6',
                  !showRareCol && showHistoryCol && 'lg:pr-6',
                )}
              >
                <h3 className="border-b border-foreground/40 pb-1 font-serif text-xs font-bold uppercase tracking-widest">
                  {uiText('module_topics')}
                </h3>
                <div className="space-y-3.5">
                  {snapshot.topics.map(cluster => (
                    <div key={cluster.id}>
                      <div className="font-serif text-sm font-bold text-foreground">{cluster.title}</div>
                      <ul className="mt-1 space-y-1">
                        {cluster.articles.map(a => (
                          <li key={a.id}>
                            <button
                              type="button"
                              onClick={() => props.onOpenArticle(a.id)}
                              className="line-clamp-1 text-left text-xs text-muted-foreground hover:text-primary"
                            >
                              — {a.title}（{a.feed_title}）
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {showHistoryCol && (
              <div className={cn('space-y-3', (showRareCol || showTopicsCol) && 'lg:pl-6')}>
                <h3 className="border-b border-foreground/40 pb-1 font-serif text-xs font-bold uppercase tracking-widest">
                  {uiText('module_on_this_day')}
                </h3>
                <div className="space-y-3">
                  {snapshot.on_this_day.map((item, idx) => (
                    <button
                      key={`${item.article_id}-${idx}`}
                      type="button"
                      onClick={() => props.onOpenArticle(item.article_id, item.highlight_id || undefined)}
                      className="group block w-full border border-dashed border-foreground/25 p-3 text-left transition-colors hover:border-foreground/50"
                    >
                      <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                        {formatPeriod(item.period_label, locale)} · {formatDayKey(item.date_key, locale)}
                      </div>
                      <div className="mt-0.5 font-serif text-sm font-semibold text-foreground group-hover:text-primary">
                        {item.title}
                      </div>
                      {item.quote && <p className="mt-1 line-clamp-2 font-serif text-xs italic text-muted-foreground">“{item.quote}”</p>}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        )
      })()}

      {/* 第三版：全览简讯索引 + 案头摘录与稍后读 */}
      <section className="grid grid-cols-1 gap-6 pt-7 lg:grid-cols-12 lg:gap-0 lg:divide-x lg:divide-foreground/15">
        {show('article_stream') && (
          <div className={cn('space-y-3', show('read_later') || show('today_notes') || show('feed_pulse') ? 'lg:col-span-8 lg:pr-6' : 'lg:col-span-12')}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/40 pb-1.5">
              <h3 className="font-serif text-xs font-bold uppercase tracking-widest">{uiText('press_all')} ({streamArticles.length})</h3>
              <div className="flex items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => setStreamOnlyUnread(v => !v)}
                  className={cn('transition-colors', streamOnlyUnread ? 'font-semibold text-primary' : 'text-muted-foreground hover:text-foreground')}
                >
                  {streamOnlyUnread ? uiText('menu_showAll') : uiText('press_only')}
                </button>
                {unreadIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => props.onMarkAllRead(unreadIds, uiText('day_articles', { n: unreadIds.length.toLocaleString(locale) }))}
                    className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                  >
                    <CheckCheck className="size-3.5" />
                    {uiText('nav_markAll')}
                  </button>
                )}
              </div>
            </div>

            {streamArticles.length === 0 ? (
              <p className="py-6 text-xs text-muted-foreground">{uiText('press_none')}</p>
            ) : (
              <div className="grid grid-cols-1 gap-x-6 gap-y-2.5 md:grid-cols-2">
                {streamArticles.map(article => (
                  <button
                    key={article.id}
                    type="button"
                    onClick={() => props.onOpenArticle(article.id)}
                    className={cn(
                      'group flex items-baseline justify-between gap-2 border-b border-foreground/10 pb-2 text-left',
                      article.is_read && 'opacity-55',
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="line-clamp-1 font-serif text-[13.5px] font-medium text-foreground group-hover:text-primary">
                        {article.title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-muted-foreground">
                        {article.feed_title} · {article.read_minutes.toLocaleString(locale, { style: 'unit', unit: 'minute' })} · {formatTimeShort(article.sort_at, locale)}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {(show('read_later') || show('today_notes') || show('feed_pulse')) && (
          <aside className={cn('space-y-6 lg:pl-6', show('article_stream') ? 'lg:col-span-4' : 'lg:col-span-12 lg:pl-0')}>
            {show('read_later') && (
              <div className="space-y-2">
                <div className="flex items-center justify-between border-b border-foreground/40 pb-1">
                  <h3 className="font-serif text-xs font-bold uppercase tracking-widest">{uiText('press_later')}</h3>
                  {snapshot.read_later_total > snapshot.read_later.length && (
                    <button type="button" onClick={props.onNextReadLater} className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground">
                      <Shuffle className="size-3" />{uiText('common_shuffle')}
                    </button>
                  )}
                </div>
                {snapshot.read_later.length === 0 ? (
                  <p className="text-xs text-muted-foreground">{uiText('press_clear')}</p>
                ) : (
                  <ul className="space-y-1.5">
                    {snapshot.read_later.map(item => (
                      <li key={item.id}>
                        <button type="button" onClick={() => props.onOpenArticle(item.id)} className="line-clamp-1 text-left font-serif text-xs text-foreground/90 hover:text-primary">
                          ▪ {item.title}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {show('today_notes') && (
              <div className="space-y-2">
                <h3 className="border-b border-foreground/40 pb-1 font-serif text-xs font-bold uppercase tracking-widest">{uiText('press_extracts')}</h3>
                {snapshot.today_notes.length === 0 ? (
                  <p className="text-xs text-muted-foreground">{uiText('notes_none')}</p>
                ) : (
                  <div className="space-y-2.5">
                    {snapshot.today_notes.map(note => (
                      <button key={note.id} type="button" onClick={() => props.onOpenArticle(note.article_id, note.id)} className="block w-full border-l-2 border-foreground/35 pl-2.5 text-left hover:border-primary">
                        <div className="line-clamp-2 font-serif text-xs italic text-foreground/90">“{note.quote}”</div>
                        <div className="mt-0.5 truncate text-[10px] text-muted-foreground">—— {note.article_title}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {show('feed_pulse') && snapshot.feed_pulse.active_feeds.length > 0 && (
              <div className="space-y-2">
                <h3 className="border-b border-foreground/40 pb-1 font-serif text-xs font-bold uppercase tracking-widest">{uiText('press_ranking')}</h3>
                <div className="space-y-1 text-xs">
                  {snapshot.feed_pulse.active_feeds.map(f => (
                    <div key={f.feed_id} className="flex items-center justify-between text-muted-foreground">
                      <span className="truncate text-foreground/85">{f.title}</span>
                      <span className="font-mono text-[11px] tabular-nums">{uiText('day_articles', { n: f.article_count.toLocaleString(locale) })}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>
        )}
      </section>
    </div>
  )
}
