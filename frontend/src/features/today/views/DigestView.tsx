import { useLocale, useUI } from '@/i18n'
import { useMemo, useState } from 'react'
import { ArrowUpRight, Check, CheckCheck, LoaderCircle, MessageSquareText, RefreshCw, Shuffle, Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FeedIcon } from '@/features/feeds/FeedIcon'
import { cn } from '@/lib/utils'
import { EmptyDateBanner, TodayCover, todayCoverSrc } from '../TodayModules'
import { formatFrequency, formatDayKey, formatPeriod, formatDuration, formatTimeShort, type TodayViewSharedProps } from '../today-types'

/**
 * 杂志风格（Magazine）：
 * 强调呼吸感、大画幅封面故事跨页（Cover Story）、卷首语（Editor's Letter）+ 本期目录（Contents）、
 * 专题画报（Feature Gallery）、居中拉框引语（Pull Quote）与封底索引。
 */
export function DigestView(props: TodayViewSharedProps) {
  const uiText = useUI()
  const locale = useLocale()
  const { snapshot, visibleModules } = props
  const show = (id: Parameters<typeof visibleModules.has>[0]) => visibleModules.has(id)

  const [onlyUnread, setOnlyUnread] = useState(false)
  const report = snapshot.briefing?.report
  const sources = snapshot.briefing?.sources ?? []

  // 封面故事优先选带封面的必读文章
  const coverStory = useMemo(() => {
    if (snapshot.picks.length === 0) return undefined
    return snapshot.picks.find(p => Boolean(todayCoverSrc(p, props.showImages))) ?? snapshot.picks[0]
  }, [snapshot.picks, props.showImages])

  const coverStoryImage = coverStory ? todayCoverSrc(coverStory, props.showImages) : undefined

  // 目录条目（除封面故事外的其余必读 + 补充新文）
  const tocItems = useMemo(() => {
    const rest = snapshot.picks.filter(p => p.id !== coverStory?.id)
    if (rest.length >= 4) return rest.slice(0, 6)
    const seen = new Set([coverStory?.id, ...rest.map(r => r.id)])
    const extra = snapshot.articles.filter(a => !seen.has(a.id)).slice(0, 5 - rest.length)
    return [...rest, ...extra]
  }, [coverStory?.id, snapshot.picks, snapshot.articles])

  // 专题画册：挑出有封面的其余文章，若不足则取长文
  const featureArticles = useMemo(() => {
    const excluded = new Set([coverStory?.id])
    const withCover = snapshot.articles.filter(a => !excluded.has(a.id) && Boolean(todayCoverSrc(a, props.showImages)))
    if (withCover.length >= 2) return withCover.slice(0, 3)
    return snapshot.articles.filter(a => !excluded.has(a.id)).slice(0, 3)
  }, [coverStory?.id, snapshot.articles, props.showImages])

  // 杂志拉框引语（优先取今日笔记，其次取历史上的今天高亮）
  const pullQuote = useMemo(() => {
    const todayNote = snapshot.today_notes.find(n => n.quote)
    if (todayNote) {
      return {
        quote: todayNote.quote,
        source: todayNote.article_title,
        articleId: todayNote.article_id,
        highlightId: todayNote.id,
        label: uiText('press_todayQuote'),
      }
    }
    const histQuote = snapshot.on_this_day.find(i => i.quote)
    if (histQuote && histQuote.quote) {
      return {
        quote: histQuote.quote,
        source: `${histQuote.title} · ${formatPeriod(histQuote.period_label, locale)}`,
        articleId: histQuote.article_id,
        highlightId: histQuote.highlight_id || undefined,
        label: uiText('press_pastQuote'),
      }
    }
    return null
  }, [snapshot.today_notes, snapshot.on_this_day, locale, uiText])

  const indexArticles = useMemo(
    () => (onlyUnread ? snapshot.articles.filter(a => !a.is_read) : snapshot.articles),
    [snapshot.articles, onlyUnread],
  )
  const unreadIds = useMemo(() => indexArticles.filter(a => !a.is_read).map(a => a.id), [indexArticles])

  const dayNum = snapshot.date_key.slice(8, 10)
  const monthYear = `${snapshot.date_key.slice(0, 4)}.${snapshot.date_key.slice(5, 7)}`

  return (
    <div className="mx-auto max-w-[1120px] space-y-12 py-2 pb-16 text-foreground">
      {/* 极简刊物眉标 */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3 text-[11px] tracking-[0.18em] uppercase text-muted-foreground">
        <span className="font-semibold text-foreground">FEALDHORD MAGAZINE</span>
        <span className="tabular-nums">ISSUE {monthYear}.{dayNum} · {formatDayKey(snapshot.date_key, locale, true)}</span>
        <span className="tabular-nums">
          {uiText('day_articles', { n: snapshot.stats.total_articles.toLocaleString(locale) })} · {formatDuration(snapshot.stats.reading_seconds, locale)}
        </span>
      </header>

      <EmptyDateBanner
        snapshot={snapshot}
        onSelectDate={props.onSelectDate}
        onRefreshFeeds={props.onRefreshFeeds}
      />

      {/* 第一跨页：封面故事（Cover Story） */}
      {show('picks') && coverStory && (
        <section
          onClick={() => props.onOpenArticle(coverStory.id)}
          role="button"
          tabIndex={0}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              props.onOpenArticle(coverStory.id)
            }
          }}
          className="group grid cursor-pointer grid-cols-1 items-stretch gap-8 lg:grid-cols-12"
        >
          {/* 左侧大画幅视觉封面 */}
          <div className="lg:col-span-7">
            {coverStoryImage ? (
              <div className="overflow-hidden border border-border/70 bg-muted">
                <TodayCover
                  src={coverStoryImage}
                  aspectClass="aspect-[4/3]"
                  imgClass="transition-transform duration-700 group-hover:scale-[1.02]"
                />
              </div>
            ) : (
              <div className="flex aspect-[4/3] flex-col justify-between border border-border/70 bg-muted/40 p-8">
                <div className="font-mono text-xs tracking-[0.25em] uppercase text-muted-foreground">
                  {uiText('press_cover')} · {coverStory.category_name || uiText('nav_featured')}
                </div>
                <div className="font-serif text-8xl font-extralight leading-none tracking-tighter text-foreground/20 tabular-nums">
                  {dayNum}
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{coverStory.feed_title}</span>
                  <span className="tabular-nums">{formatDayKey(snapshot.date_key, locale)}</span>
                </div>
              </div>
            )}
          </div>

          {/* 右侧封面文案 */}
          <div className="flex flex-col justify-between py-1 lg:col-span-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between text-[11px] tracking-[0.2em] uppercase text-muted-foreground">
                <span className="font-semibold text-primary">{uiText('press_cover')}</span>
                <span className="tabular-nums">{coverStory.read_minutes.toLocaleString(locale, { style: 'unit', unit: 'minute' })}</span>
              </div>

              <h1 className="font-serif text-3xl font-semibold leading-[1.22] tracking-tight text-foreground transition-colors group-hover:text-primary sm:text-[34px]">
                {coverStory.title}
              </h1>

              {(coverStory.summary || coverStory.pick_reason) && (
                <p className="line-clamp-5 text-[14.5px] leading-[1.85] text-muted-foreground">
                  {coverStory.summary || coverStory.pick_reason}
                </p>
              )}
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-border/60 pt-4">
              <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
                <FeedIcon data={coverStory.feed_icon} />
                <span className="truncate font-medium text-foreground/85">{coverStory.feed_title}</span>
                {coverStory.author && <span className="truncate">· {coverStory.author}</span>}
              </div>

              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  aria-label={coverStory.is_favorite ? uiText('article_unsave') : uiText('favorites')}
                  onClick={e => {
                    e.stopPropagation()
                    props.onToggleFavorite(coverStory)
                  }}
                >
                  <Star className={cn('size-3.5', coverStory.is_favorite && 'fill-amber-400 text-amber-500')} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  aria-label={coverStory.is_read ? uiText('tools_unread') : uiText('list_mark')}
                  onClick={e => {
                    e.stopPropagation()
                    props.onToggleRead(coverStory)
                  }}
                >
                  <Check className={cn('size-3.5', coverStory.is_read && 'text-emerald-500')} />
                </Button>
                <span className="ml-1 inline-flex items-center gap-1 text-xs font-medium text-foreground group-hover:text-primary">
                  {uiText('day_read')}
                  <ArrowUpRight className="size-3.5" />
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 第二跨页：左页卷首语（Editor's Letter） + 右页本期目录（Contents） */}
      {(show('briefing') || (show('picks') && tocItems.length > 0)) && (
        <section className="grid grid-cols-1 gap-10 border-t border-border/70 pt-10 lg:grid-cols-12">
          {/* 左页：卷首语 */}
          {show('briefing') && (
            <div className={cn('space-y-5', show('picks') && tocItems.length > 0 ? 'lg:col-span-5' : 'lg:col-span-12')}>
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-mono text-[10px] tracking-[0.22em] uppercase text-muted-foreground">EDITOR&apos;S LETTER</div>
                  <h2 className="mt-0.5 font-serif text-xl font-semibold text-foreground">{uiText('press_letter')}</h2>
                </div>
                <div className="flex items-center gap-1">
                  {snapshot.articles.length > 0 && (
                    <Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs text-muted-foreground" onClick={() => props.onAskAI()}>
                      <MessageSquareText className="size-3.5" />
                      {uiText('press_chat')}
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
                      {report ? uiText('press_rewrite') : uiText('press_write')}
                    </Button>
                  )}
                </div>
              </div>

              {props.briefingError && <div className="text-xs text-destructive">{props.briefingError}</div>}

              {report ? (
                <div className="space-y-4">
                  <p className="font-serif text-[15px] leading-[1.9] text-foreground/90">
                    {report.summary.text}
                  </p>
                  {report.highlights && report.highlights.length > 0 && (
                    <ul className="space-y-2.5 border-t border-border/50 pt-4 text-[13px] leading-relaxed text-muted-foreground">
                      {report.highlights.slice(0, 4).map((h, idx) => {
                        const ref = h.refs?.[0] ? sources[h.refs[0] - 1] : undefined
                        return (
                          <li key={idx} className="flex items-start gap-2.5">
                            <span className="mt-0.5 font-mono text-[10px] text-muted-foreground/70">0{idx + 1}</span>
                            <button
                              type="button"
                              onClick={() => ref && props.onOpenArticle(ref.id)}
                              className="text-left transition-colors hover:text-foreground"
                            >
                              {h.text}
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                  {report.topics && report.topics.length > 0 && (
                    <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 font-mono text-[11px] text-muted-foreground">
                      {report.topics.map((t, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            const ref = t.refs?.[0] ? sources[t.refs[0] - 1] : undefined
                            if (ref) props.onOpenArticle(ref.id)
                          }}
                          className="hover:text-foreground"
                        >
                          #{t.text}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <p className="font-serif text-sm leading-relaxed text-muted-foreground">
                  {snapshot.ai_available && snapshot.articles.length > 0
                    ? uiText('press_intro')
                    : uiText('press_sorted', { n: snapshot.stats.total_articles.toLocaleString(locale) })}
                </p>
              )}
            </div>
          )}

          {/* 右页：本期目录（Contents） */}
          {show('picks') && tocItems.length > 0 && (
            <div className={cn('space-y-5', show('briefing') ? 'lg:col-span-7 lg:border-l lg:border-border/60 lg:pl-10' : 'lg:col-span-12')}>
              <div>
                <div className="font-mono text-[10px] tracking-[0.22em] uppercase text-muted-foreground">CONTENTS</div>
                <h2 className="mt-0.5 font-serif text-xl font-semibold text-foreground">{uiText('press_contents')}</h2>
              </div>

              <div className="divide-y divide-border/50">
                {tocItems.map((article, idx) => (
                  <button
                    key={article.id}
                    type="button"
                    onClick={() => props.onOpenArticle(article.id)}
                    className={cn(
                      'group flex w-full items-baseline gap-5 py-3.5 text-left first:pt-0 last:pb-0',
                      article.is_read && 'opacity-60',
                    )}
                  >
                    <span className="w-10 shrink-0 font-serif text-2xl font-light leading-none text-muted-foreground/55 tabular-nums transition-colors group-hover:text-primary">
                      {String((idx + 1) * 4).padStart(2, '0')}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-muted-foreground">
                        <span>{article.category_name || article.feed_title}</span>
                        <span>·</span>
                        <span className="tabular-nums">{article.read_minutes} MIN</span>
                      </div>
                      <div className="font-serif text-[16px] font-medium leading-snug text-foreground transition-colors group-hover:text-primary">
                        {article.title}
                      </div>
                      {article.summary && (
                        <div className="line-clamp-1 text-xs text-muted-foreground">{article.summary}</div>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 第三跨页：专题画报（Feature Gallery） */}
      {show('picks') && featureArticles.length > 0 && (
        <section className="space-y-6 border-t border-border/70 pt-10">
          <div className="flex items-end justify-between">
            <div>
              <div className="font-mono text-[10px] tracking-[0.22em] uppercase text-muted-foreground">FEATURES</div>
              <h2 className="mt-0.5 font-serif text-xl font-semibold text-foreground">{uiText('press_features')}</h2>
            </div>
          </div>

          <div
            className={cn(
              'grid grid-cols-1 gap-8',
              featureArticles.length === 2 && 'md:grid-cols-2',
              featureArticles.length >= 3 && 'md:grid-cols-3',
            )}
          >
            {featureArticles.map(article => {
              const img = todayCoverSrc(article, props.showImages)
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
                  className={cn('group flex cursor-pointer flex-col gap-3', article.is_read && 'opacity-65')}
                >
                  {img && (
                    <div className="overflow-hidden border border-border/60 bg-muted">
                      <TodayCover
                        src={img}
                        aspectClass="aspect-[4/3]"
                        imgClass="transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-muted-foreground">
                      <span className="truncate">{article.category_name || article.feed_title}</span>
                      <span className="shrink-0 tabular-nums">{article.read_minutes.toLocaleString(locale, { style: 'unit', unit: 'minute' })}</span>
                    </div>
                    <h3 className="line-clamp-2 font-serif text-lg font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
                      {article.title}
                    </h3>
                    {article.summary && (
                      <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">{article.summary}</p>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      )}

      {/* 杂志经典居中拉框引语（Pull Quote） */}
      {(show('today_notes') || show('on_this_day')) && pullQuote && (
        <section className="mx-auto max-w-2xl border-y border-border/80 py-9 text-center">
          <div className="font-mono text-[10px] tracking-[0.24em] uppercase text-muted-foreground">{pullQuote.label}</div>
          <button
            type="button"
            onClick={() => props.onOpenArticle(pullQuote.articleId, pullQuote.highlightId)}
            className="group mt-4 block w-full"
          >
            <blockquote className="font-serif text-xl font-normal italic leading-relaxed text-foreground transition-colors group-hover:text-primary sm:text-2xl">
              “{pullQuote.quote}”
            </blockquote>
            <div className="mt-4 text-xs tracking-wider text-muted-foreground">—— {pullQuote.source}</div>
          </button>
        </section>
      )}

      {/* 特别企划（同题） + 旧刊重温（历史上的今天） + 稀缺来稿 / 书签清单 */}
      {(() => {
        const showDossier = show('topics') && snapshot.topics.length > 0
        const showArchive = show('on_this_day') && snapshot.on_this_day.length > 0
        const showRare = show('rare_gems') && snapshot.rare_gems.length > 0
        const showReadLater = show('read_later') && snapshot.read_later.length > 0
        const blocks = [showDossier, showArchive, showRare || showReadLater].filter(Boolean).length
        if (blocks === 0) return null

        return (
          <section
            className={cn(
              'grid grid-cols-1 gap-10 border-t border-border/70 pt-10',
              blocks === 2 && 'lg:grid-cols-2',
              blocks === 3 && 'lg:grid-cols-3',
            )}
          >
            {showDossier && (
              <div className="space-y-4">
                <div>
                  <div className="font-mono text-[10px] tracking-[0.22em] uppercase text-muted-foreground">DOSSIER</div>
                  <h2 className="mt-0.5 font-serif text-lg font-semibold text-foreground">{uiText('press_dossier')}</h2>
                </div>
                <div className="space-y-4">
                  {snapshot.topics.map(cluster => (
                    <div key={cluster.id} className="space-y-1.5 border-l border-border pl-3.5">
                      <div className="font-serif text-sm font-semibold text-foreground">{cluster.title}</div>
                      {cluster.articles.map(a => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => props.onOpenArticle(a.id)}
                          className="block w-full truncate text-left text-xs text-muted-foreground hover:text-primary"
                        >
                          {a.title}
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {showArchive && (
              <div className="space-y-4">
                <div>
                  <div className="font-mono text-[10px] tracking-[0.22em] uppercase text-muted-foreground">FROM THE ARCHIVE</div>
                  <h2 className="mt-0.5 font-serif text-lg font-semibold text-foreground">{uiText('press_past')}</h2>
                </div>
                <div className="divide-y divide-border/50">
                  {snapshot.on_this_day.map((item, idx) => (
                    <button
                      key={`${item.article_id}-${idx}`}
                      type="button"
                      onClick={() => props.onOpenArticle(item.article_id, item.highlight_id || undefined)}
                      className="group block w-full py-2.5 text-left first:pt-0"
                    >
                      <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                        {formatPeriod(item.period_label, locale)} · {formatDayKey(item.date_key, locale)}
                      </div>
                      <div className="mt-0.5 line-clamp-1 font-serif text-sm font-medium text-foreground group-hover:text-primary">
                        {item.title}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {(showRare || showReadLater) && (
              <div className="space-y-6">
                {showRare && (
                  <div className="space-y-3">
                    <div>
                      <div className="font-mono text-[10px] tracking-[0.22em] uppercase text-muted-foreground">RARE DISPATCH</div>
                      <h2 className="mt-0.5 font-serif text-lg font-semibold text-foreground">{uiText('press_rare')}</h2>
                    </div>
                    <div className="divide-y divide-border/50">
                      {snapshot.rare_gems.map(gem => (
                        <button
                          key={gem.article.id}
                          type="button"
                          onClick={() => props.onOpenArticle(gem.article.id)}
                          className="group block w-full py-2 text-left first:pt-0"
                        >
                          <div className="text-[11px] text-muted-foreground">{gem.article.feed_title} · {formatFrequency(gem.frequency_note, uiText)}</div>
                          <div className="mt-0.5 font-serif text-sm font-medium text-foreground group-hover:text-primary">{gem.article.title}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {showReadLater && (
                  <div className="space-y-3">
                    <div className="flex items-end justify-between">
                      <div>
                        <div className="font-mono text-[10px] tracking-[0.22em] uppercase text-muted-foreground">READING LIST</div>
                        <h2 className="mt-0.5 font-serif text-lg font-semibold text-foreground">{uiText('press_bookmarks')}</h2>
                      </div>
                      {snapshot.read_later_total > snapshot.read_later.length && (
                        <button type="button" onClick={props.onNextReadLater} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                          <Shuffle className="size-3" />{uiText('common_shuffle')}
                        </button>
                      )}
                    </div>
                    <div className="divide-y divide-border/50">
                      {snapshot.read_later.map(item => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => props.onOpenArticle(item.id)}
                          className="group flex w-full items-baseline justify-between gap-2 py-2 text-left first:pt-0"
                        >
                          <span className="line-clamp-1 font-serif text-sm text-foreground/90 group-hover:text-primary">{item.title}</span>
                          <span className="shrink-0 font-mono text-[11px] text-muted-foreground">{item.read_minutes}m</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        )
      })()}

      {/* 封底索引（Index） */}
      {show('article_stream') && indexArticles.length > 0 && (
        <section className="space-y-4 border-t border-border/70 pt-10">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="font-mono text-[10px] tracking-[0.22em] uppercase text-muted-foreground">INDEX</div>
              <h2 className="mt-0.5 font-serif text-lg font-semibold text-foreground">{uiText('press_index')} ({indexArticles.length})</h2>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => setOnlyUnread(v => !v)}
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                {onlyUnread ? uiText('menu_showAll') : uiText('press_only')}
              </button>
              {unreadIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => props.onMarkAllRead(unreadIds, uiText('day_articles', { n: unreadIds.length.toLocaleString(locale) }))}
                  className="inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
                >
                  <CheckCheck className="size-3.5" />
                  {uiText('nav_markAll')}
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-x-10 gap-y-2 md:grid-cols-2">
            {indexArticles.map(article => (
              <button
                key={article.id}
                type="button"
                onClick={() => props.onOpenArticle(article.id)}
                className={cn(
                  'group flex items-baseline justify-between gap-3 border-b border-border/45 py-2 text-left',
                  article.is_read && 'opacity-55',
                )}
              >
                <span className="line-clamp-1 text-[13.5px] text-foreground transition-colors group-hover:text-primary">
                  {article.title}
                </span>
                <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                  {article.feed_title} · {formatTimeShort(article.sort_at, locale)}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
