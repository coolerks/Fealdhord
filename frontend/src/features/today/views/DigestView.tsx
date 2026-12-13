import { useMemo, useState } from 'react'
import { Check, CheckCheck, LoaderCircle, MessageSquareText, RefreshCw, Shuffle, Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FeedIcon } from '@/features/feeds/FeedIcon'
import { cn } from '@/lib/utils'
import { EmptyDateBanner, TodayCover, todayCoverSrc } from '../TodayModules'
import { formatDuration, formatTimeShort, type TodayViewSharedProps } from '../today-types'

function greetingForNow(isToday: boolean, displayDate: string): string {
  if (!isToday) return `${displayDate} 简报存档`
  const h = new Date().getHours()
  if (h < 11) return '早上好'
  if (h < 14) return '中午好'
  if (h < 18) return '下午好'
  return '晚上好'
}

/**
 * 极简简报风（Digest / Newsletter）：
 * 单栏 680px 居中，零嵌套卡片边框，采用连续信件章节编号（01 / 02 / 03...）与克制留白。
 */
export function DigestView(props: TodayViewSharedProps) {
  const { snapshot, visibleModules } = props
  const show = (id: Parameters<typeof visibleModules.has>[0]) => visibleModules.has(id)

  const [onlyUnread, setOnlyUnread] = useState(false)
  const report = snapshot.briefing?.report
  const sources = snapshot.briefing?.sources ?? []

  const totalReadMins = useMemo(
    () => snapshot.picks.reduce((acc, p) => acc + p.read_minutes, 0),
    [snapshot.picks],
  )
  const stream = useMemo(
    () => (onlyUnread ? snapshot.articles.filter(a => !a.is_read) : snapshot.articles),
    [snapshot.articles, onlyUnread],
  )
  const unreadIds = useMemo(() => stream.filter(a => !a.is_read).map(a => a.id), [stream])

  let sectionNo = 0
  const nextSection = () => String(++sectionNo).padStart(2, '0')

  return (
    <article className="mx-auto max-w-[680px] space-y-10 py-4 pb-16">
      {/* 信件抬头 */}
      <header className="space-y-3 border-b border-border/70 pb-7">
        <div className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground tabular-nums">
          {snapshot.date_key} · {snapshot.weekday}
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          {greetingForNow(snapshot.is_today, snapshot.display_date)}。
        </h1>
        <p className="text-[15px] leading-relaxed text-muted-foreground">
          {snapshot.stats.total_articles > 0
            ? `为你汇集了 ${snapshot.stats.total_articles} 篇内容，目前还有 ${snapshot.stats.unread_articles} 篇未读；过完今日精选大约需要 ${Math.max(1, totalReadMins)} 分钟。`
            : '当前日期暂时没有新文章入库，下方为你保留了稍后读与往期回顾。'}
        </p>

        {show('reading_pace') && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-1 text-xs text-muted-foreground tabular-nums">
            <span>今日已读 <strong className="font-semibold text-foreground">{snapshot.stats.read_articles}</strong> 篇</span>
            <span>专注时长 <strong className="font-semibold text-foreground">{formatDuration(snapshot.stats.reading_seconds)}</strong></span>
            <span>连续阅读 <strong className="font-semibold text-foreground">{snapshot.stats.streak_days}</strong> 天</span>
            <button type="button" className="text-primary underline-offset-4 hover:underline" onClick={props.onOpenStats}>
              统计详情
            </button>
          </div>
        )}
      </header>

      <EmptyDateBanner
        snapshot={snapshot}
        onSelectDate={props.onSelectDate}
        onRefreshFeeds={props.onRefreshFeeds}
      />

      {/* 01 今日脉络 */}
      {show('briefing') && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              {nextSection()} / 今日脉络
            </h2>
            <div className="flex items-center gap-1.5">
              {snapshot.articles.length > 0 && (
                <Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => props.onAskAI()}>
                  <MessageSquareText className="size-3.5" />
                  追问
                </Button>
              )}
              {snapshot.ai_available && snapshot.articles.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={props.briefingPending}
                  className="h-7 gap-1 px-2 text-xs"
                  onClick={() => props.onGenerateBriefing(Boolean(report))}
                >
                  {props.briefingPending ? <LoaderCircle className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
                  {report ? '刷新' : '生成简报'}
                </Button>
              )}
            </div>
          </div>

          {props.briefingError && <div className="text-xs text-destructive">{props.briefingError}</div>}

          {report ? (
            <div className="space-y-4">
              <p className="border-l-2 border-primary pl-4 text-[15px] leading-[1.8] text-foreground">
                {report.summary.text}
              </p>
              {report.highlights && report.highlights.length > 0 && (
                <ul className="space-y-2.5 pl-1">
                  {report.highlights.map((h, idx) => {
                    const ref = h.refs?.[0] ? sources[h.refs[0] - 1] : undefined
                    return (
                      <li key={idx} className="text-[14px] leading-relaxed text-foreground/90">
                        <span className="mr-2 text-primary">—</span>
                        {h.text}
                        {ref && (
                          <button
                            type="button"
                            onClick={() => props.onOpenArticle(ref.id)}
                            className="ml-1.5 text-xs text-primary underline-offset-4 hover:underline"
                          >
                            {ref.feed}
                          </button>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              {snapshot.ai_available && snapshot.articles.length > 0
                ? '点击右侧「生成简报」，获取今日全库 AI 摘要。'
                : '无 AI 模式下自动按规则为你整理下方精选阅读。'}
            </p>
          )}
        </section>
      )}

      {/* 02 今日必读 */}
      {show('picks') && snapshot.picks.length > 0 && (
        <section className="space-y-5 border-t border-border/60 pt-8">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            {nextSection()} / 精选必读（{snapshot.picks.length}）
          </h2>

          <div className="space-y-6">
            {snapshot.picks.map((article, idx) => {
              const thumb = todayCoverSrc(article, props.showImages)
              return (
                <div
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
                  className={cn('group flex cursor-pointer items-start gap-4', article.is_read && 'opacity-60')}
                >
                  <span className="mt-0.5 w-6 shrink-0 font-mono text-xs font-semibold text-muted-foreground tabular-nums">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <h3 className="text-[16px] font-semibold leading-snug text-foreground group-hover:text-primary">
                      {article.title}
                    </h3>
                    {(article.summary || article.pick_reason) && (
                      <p className="line-clamp-2 text-[13.5px] leading-relaxed text-muted-foreground">
                        {article.summary || article.pick_reason}
                      </p>
                    )}
                    <div className="flex items-center justify-between pt-0.5 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <FeedIcon data={article.feed_icon} />
                        {article.feed_title} · {article.read_minutes} 分钟 · {formatTimeShort(article.sort_at)}
                      </span>
                      <span className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-6"
                          aria-label={article.is_favorite ? '取消收藏' : '收藏'}
                          onClick={e => {
                            e.stopPropagation()
                            props.onToggleFavorite(article)
                          }}
                        >
                          <Star className={cn('size-3.5', article.is_favorite && 'fill-amber-400 text-amber-500')} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-6"
                          aria-label={article.is_read ? '标为未读' : '标为已读'}
                          onClick={e => {
                            e.stopPropagation()
                            props.onToggleRead(article)
                          }}
                        >
                          <Check className={cn('size-3.5', article.is_read && 'text-emerald-500')} />
                        </Button>
                      </span>
                    </div>
                  </div>
                  {thumb && (
                    <div className="hidden size-20 shrink-0 overflow-hidden rounded-lg bg-muted sm:block">
                      <TodayCover src={thumb} aspectClass="size-20" />
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* 03 低频宝藏 & 同题热点 */}
      {(show('rare_gems') && snapshot.rare_gems.length > 0) && (
        <section className="space-y-4 border-t border-border/60 pt-8">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            {nextSection()} / 难得更新的宝藏源
          </h2>
          <div className="space-y-3">
            {snapshot.rare_gems.map(gem => (
              <button
                key={gem.article.id}
                type="button"
                onClick={() => props.onOpenArticle(gem.article.id)}
                className="group flex w-full items-baseline justify-between gap-3 text-left"
              >
                <span className="text-[14.5px] font-medium text-foreground group-hover:text-primary">{gem.article.title}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{gem.article.feed_title} · {gem.frequency_note}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {(show('topics') && snapshot.topics.length > 0) && (
        <section className="space-y-4 border-t border-border/60 pt-8">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            {nextSection()} / 热点专题
          </h2>
          <div className="space-y-4">
            {snapshot.topics.map(cluster => (
              <div key={cluster.id} className="space-y-1.5">
                <div className="text-sm font-semibold text-foreground">{cluster.title}</div>
                {cluster.articles.map(a => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => props.onOpenArticle(a.id)}
                    className="block w-full truncate pl-3 text-left text-[13.5px] text-muted-foreground hover:text-primary"
                  >
                    · {a.title} <span className="text-xs opacity-70">({a.feed_title})</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 04 稍后读、历史上的今天与笔记 */}
      {((show('read_later') && snapshot.read_later.length > 0) ||
        (show('on_this_day') && snapshot.on_this_day.length > 0) ||
        (show('today_notes') && snapshot.today_notes.length > 0)) && (
        <section className="space-y-5 border-t border-border/60 pt-8">
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              {nextSection()} / 拾遗与笔记
            </h2>
            {show('read_later') && snapshot.read_later_total > snapshot.read_later.length && (
              <button type="button" onClick={props.onNextReadLater} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                <Shuffle className="size-3" />换一批稍后读
              </button>
            )}
          </div>

          {show('on_this_day') && snapshot.on_this_day.length > 0 && (
            <div className="space-y-2">
              {snapshot.on_this_day.map((item, idx) => (
                <button
                  key={`${item.article_id}-${idx}`}
                  type="button"
                  onClick={() => props.onOpenArticle(item.article_id, item.highlight_id || undefined)}
                  className="group block w-full text-left"
                >
                  <span className="mr-2 font-mono text-[11px] text-primary">{item.period_label}</span>
                  <span className="text-sm text-foreground/90 group-hover:text-primary">{item.title}</span>
                </button>
              ))}
            </div>
          )}

          {show('read_later') && snapshot.read_later.length > 0 && (
            <div className="space-y-1.5">
              {snapshot.read_later.map(item => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => props.onOpenArticle(item.id)}
                  className="group flex w-full items-baseline justify-between gap-2 text-left text-sm"
                >
                  <span className="truncate text-foreground/90 group-hover:text-primary">稍后读 · {item.title}</span>
                  <span className="shrink-0 font-mono text-xs text-muted-foreground">{item.read_minutes}m</span>
                </button>
              ))}
            </div>
          )}

          {show('today_notes') && snapshot.today_notes.length > 0 && (
            <div className="space-y-3 pt-1">
              {snapshot.today_notes.map(note => (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => props.onOpenArticle(note.article_id, note.id)}
                  className="block w-full border-l-2 pl-3 text-left"
                  style={{ borderLeftColor: note.color || 'var(--primary)' }}
                >
                  <div className="text-sm text-foreground/90">“{note.quote}”</div>
                  <div className="mt-0.5 text-xs text-muted-foreground">{note.article_title}</div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 05 其余新文 */}
      {show('article_stream') && stream.length > 0 && (
        <section className="space-y-4 border-t border-border/60 pt-8">
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              {nextSection()} / 全部新文（{stream.length}）
            </h2>
            <button
              type="button"
              onClick={() => setOnlyUnread(v => !v)}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              {onlyUnread ? '查看全部' : '仅看未读'}
            </button>
          </div>
          <div className="divide-y divide-border/50">
            {stream.map(article => (
              <button
                key={article.id}
                type="button"
                onClick={() => props.onOpenArticle(article.id)}
                className={cn('group flex w-full items-baseline justify-between gap-3 py-2.5 text-left', article.is_read && 'opacity-55')}
              >
                <span className="line-clamp-1 text-sm font-medium text-foreground group-hover:text-primary">{article.title}</span>
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{article.feed_title} · {article.read_minutes}m</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 简报收尾仪式 */}
      <footer className="flex flex-col items-center gap-3 border-t border-border/70 pt-8 text-center">
        <div className="text-xs text-muted-foreground">—— 以上就是 {snapshot.date_key} 的全部简报 ——</div>
        {unreadIds.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 rounded-full px-4 text-xs"
            onClick={() => props.onMarkAllRead(unreadIds, `今日剩余 ${unreadIds.length} 篇文章`)}
          >
            <CheckCheck className="size-3.5" />
            收工：将剩余 {unreadIds.length} 篇标为已读
          </Button>
        )}
      </footer>
    </article>
  )
}
