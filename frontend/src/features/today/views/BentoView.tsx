import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCheck,
  Clock,
  Copy,
  Link2,
  LoaderCircle,
  MessageSquareText,
  RefreshCw,
  Search,
  Shuffle,
  Sparkles,
  Star,
  X,
} from 'lucide-react'
import { AnimatedNumber } from '@/components/animated-number'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FeedIcon } from '@/features/feeds/FeedIcon'
import { notify } from '@/lib/notifications'
import { cn } from '@/lib/utils'
import { EmptyDateBanner, TodayCover, todayCoverSrc } from '../TodayModules'
import { formatDuration, formatTimeShort, type ArticleItem, type TodayViewSharedProps } from '../today-types'

type QueueTab = 'picks' | 'all' | 'read_later' | 'topics' | 'notes'
type CompanionTab = 'inspector' | 'briefing' | 'memory'
type LengthFilter = 'all' | 'quick' | 'deep'

/**
 * C 端个人阅读工作台（Reading Desk）：
 * 拒绝 B 端后台式静态仪表盘，打造类似 Things 3 / Readwise Reader / Craft 的双栏桌面书桌：
 * - 顶部轻状态与高频动作条（今日消化进度、搜索、快存链接、一键已读）
 * - 左侧可切换、可筛选、可键盘 ↑/↓ 操控的阅读分诊队列
 * - 右侧实时文章速览与快捷操作台（读全文 / 已读并跳下一篇 / 收藏 / 问 AI / 复制 Markdown 引用）
 *   + 可随时切换的「简报与追问」「拾遗与脉动」伴侣面板
 */
export function BentoView(props: TodayViewSharedProps) {
  const { snapshot, visibleModules, onOpenArticle, onToggleRead, onToggleFavorite } = props
  const show = useCallback((id: Parameters<typeof visibleModules.has>[0]) => visibleModules.has(id), [visibleModules])

  const [queueTab, setQueueTab] = useState<QueueTab>('all')
  const [companionTab, setCompanionTab] = useState<CompanionTab>('inspector')
  const [onlyUnread, setOnlyUnread] = useState(false)
  const [lengthFilter, setLengthFilter] = useState<LengthFilter>('all')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [quickPrompt, setQuickPrompt] = useState('')

  // 可用的左侧队列视图（跟随自定义模块开关）
  const queueTabs = useMemo(() => {
    const list: { id: QueueTab; label: string; count?: number; enabled: boolean }[] = [
      { id: 'all', label: '今日新文', count: snapshot.articles.length, enabled: show('article_stream') || true },
      { id: 'picks', label: '必读精选', count: snapshot.picks.length, enabled: show('picks') },
      { id: 'read_later', label: '稍后读', count: snapshot.read_later_total, enabled: show('read_later') },
      { id: 'topics', label: '同题专题', count: snapshot.topics.length, enabled: show('topics') && snapshot.topics.length > 0 },
      { id: 'notes', label: '今日笔记', count: snapshot.today_notes.length, enabled: show('today_notes') },
    ]
    return list.filter(t => t.enabled)
  }, [snapshot.articles.length, snapshot.picks.length, snapshot.read_later_total, snapshot.topics.length, snapshot.today_notes.length, show])

  const activeQueueTab: QueueTab = queueTabs.some(t => t.id === queueTab) ? queueTab : (queueTabs[0]?.id ?? 'all')

  const categories = useMemo(() => {
    const map = new Map<string, string>()
    for (const a of snapshot.articles) {
      if (a.category_id && a.category_name && !map.has(a.category_id)) {
        map.set(a.category_id, a.category_name)
      }
    }
    return Array.from(map.entries())
  }, [snapshot.articles])

  const baseArticles = useMemo<ArticleItem[]>(() => {
    if (activeQueueTab === 'picks') return snapshot.picks
    if (activeQueueTab === 'read_later') return snapshot.read_later
    return snapshot.articles
  }, [activeQueueTab, snapshot.articles, snapshot.picks, snapshot.read_later])

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return baseArticles.filter(a => {
      if (onlyUnread && a.is_read) return false
      if (categoryFilter && a.category_id !== categoryFilter) return false
      if (lengthFilter === 'quick' && a.length_bucket !== 'quick') return false
      if (lengthFilter === 'deep' && a.length_bucket !== 'deep') return false
      if (q) {
        const hay = `${a.title} ${a.summary ?? ''} ${a.feed_title} ${a.category_name ?? ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [baseArticles, categoryFilter, lengthFilter, onlyUnread, searchQuery])

  // 所有可在速览台查到的文章索引
  const articleById = useMemo(() => {
    const map = new Map<string, ArticleItem>()
    for (const a of snapshot.articles) map.set(a.id, a)
    for (const p of snapshot.picks) if (!map.has(p.id)) map.set(p.id, p)
    for (const r of snapshot.read_later) if (!map.has(r.id)) map.set(r.id, r)
    return map
  }, [snapshot.articles, snapshot.picks, snapshot.read_later])

  const selectedArticle = useMemo(() => {
    if (selectedId && articleById.has(selectedId)) return articleById.get(selectedId)
    return filteredArticles[0] ?? snapshot.picks[0] ?? snapshot.articles[0]
  }, [articleById, filteredArticles, selectedId, snapshot.articles, snapshot.picks])

  const unreadInView = useMemo(
    () => filteredArticles.filter(a => !a.is_read).map(a => a.id),
    [filteredArticles],
  )

  const readPct = snapshot.stats.total_articles > 0
    ? Math.round((snapshot.stats.read_articles / snapshot.stats.total_articles) * 100)
    : 0

  const selectAndInspect = useCallback((id: string) => {
    setSelectedId(id)
    setCompanionTab('inspector')
  }, [])

  const handleMarkReadAndNext = useCallback(
    (article: ArticleItem) => {
      const idx = filteredArticles.findIndex(a => a.id === article.id)
      const next = filteredArticles[idx + 1] ?? filteredArticles[idx - 1]
      onToggleRead(article)
      if (next && !article.is_read) {
        setSelectedId(next.id)
      }
    },
    [filteredArticles, onToggleRead],
  )

  const handleCopyMarkdownRef = useCallback(async (article: ArticleItem) => {
    const lines = [`- [${article.title}](${article.url || '#'}) — ${article.feed_title}`]
    if (article.summary) lines.push(`  > ${article.summary}`)
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      void notify('已复制 Markdown 引用')
    } catch {
      void notify('复制失败，请检查剪贴板权限', undefined, true)
    }
  }, [])

  // 键盘效率操控：↑/↓ 或 J/K 切换队列项，Enter 打开全文，D 标已读并下一篇，F 收藏
  useEffect(() => {
    if (activeQueueTab === 'topics' || activeQueueTab === 'notes') return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target
      if (target instanceof Element && target.closest('input,textarea,select,[contenteditable=true],[role=dialog]')) return
      if (filteredArticles.length === 0) return

      const curIdx = selectedArticle ? filteredArticles.findIndex(a => a.id === selectedArticle.id) : -1
      const k = e.key.toLowerCase()
      if (e.key === 'ArrowDown' || k === 'j') {
        e.preventDefault()
        const next = filteredArticles[Math.min(filteredArticles.length - 1, curIdx < 0 ? 0 : curIdx + 1)]
        if (next) selectAndInspect(next.id)
      } else if (e.key === 'ArrowUp' || k === 'k') {
        e.preventDefault()
        const prev = filteredArticles[Math.max(0, curIdx <= 0 ? 0 : curIdx - 1)]
        if (prev) selectAndInspect(prev.id)
      } else if (e.key === 'Enter' && selectedArticle) {
        e.preventDefault()
        onOpenArticle(selectedArticle.id)
      } else if (k === 'd' && selectedArticle) {
        e.preventDefault()
        handleMarkReadAndNext(selectedArticle)
      } else if (k === 'f' && selectedArticle) {
        e.preventDefault()
        onToggleFavorite(selectedArticle)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeQueueTab, filteredArticles, handleMarkReadAndNext, onOpenArticle, onToggleFavorite, selectAndInspect, selectedArticle])

  const report = snapshot.briefing?.report
  const sources = snapshot.briefing?.sources ?? []
  const maxWeekSec = Math.max(60, ...snapshot.stats.week_days.map(d => d.reading_seconds))

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      {/* 顶部温润状态与高频动作带（非 B 端大指标卡） */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border/60 px-5 py-2.5">
        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground tabular-nums">
          {show('reading_pace') && (
            <>
              <div className="flex items-center gap-2">
                <span className="font-medium text-foreground">
                  已读 <AnimatedNumber value={snapshot.stats.read_articles} /> / {snapshot.stats.total_articles}
                </span>
                <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary transition-all duration-300" style={{ width: `${readPct}%` }} />
                </div>
              </div>
              <span>专注 {formatDuration(snapshot.stats.reading_seconds)}</span>
              <span>连续 {snapshot.stats.streak_days} 天</span>
              <button type="button" onClick={props.onOpenStats} className="inline-flex items-center gap-0.5 text-muted-foreground transition-colors hover:text-foreground">
                统计
                <ArrowUpRight className="size-3" />
              </button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-48 sm:w-56">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="筛选今日内容…"
              aria-label="筛选今日内容"
              className="h-8 rounded-full border-border/70 bg-muted/40 pl-8 pr-7 text-xs focus-visible:bg-background"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="清除筛选"
                onClick={() => setSearchQuery('')}
                className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <Button variant="ghost" size="sm" className="h-8 gap-1.5 rounded-full px-3 text-xs" onClick={props.onOpenSaveURL}>
            <Link2 className="size-3.5" />
            存链接
          </Button>
        </div>
      </div>

      {/* 主体：左分诊队列 + 右实时速览与伴侣台 */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
        {/* 左侧：阅读分诊队列 */}
        <section className="flex min-h-0 flex-col border-border/60 lg:col-span-7 lg:border-r">
          {/* 队列切换与轻量过滤条 */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border/50 px-5 py-2.5">
            <div className="flex flex-wrap items-center gap-1">
              {queueTabs.map(tab => {
                const active = activeQueueTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setQueueTab(tab.id)}
                    className={cn(
                      'rounded-full px-3 py-1 text-xs font-medium transition-colors',
                      active
                        ? 'bg-foreground text-background'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                  >
                    {tab.label}
                    {tab.count != null && tab.count > 0 ? (
                      <span className={cn('ml-1 text-[11px] tabular-nums', active ? 'opacity-75' : 'opacity-65')}>
                        {tab.count}
                      </span>
                    ) : null}
                  </button>
                )
              })}
            </div>

            {activeQueueTab !== 'topics' && activeQueueTab !== 'notes' && (
              <div className="flex items-center gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => setOnlyUnread(v => !v)}
                  className={cn(
                    'rounded-md px-2 py-1 transition-colors',
                    onlyUnread ? 'bg-primary/12 font-medium text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  仅未读
                </button>
                <button
                  type="button"
                  onClick={() => setLengthFilter(cur => (cur === 'quick' ? 'all' : 'quick'))}
                  className={cn(
                    'rounded-md px-2 py-1 transition-colors',
                    lengthFilter === 'quick' ? 'bg-primary/12 font-medium text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  速读
                </button>
                <button
                  type="button"
                  onClick={() => setLengthFilter(cur => (cur === 'deep' ? 'all' : 'deep'))}
                  className={cn(
                    'rounded-md px-2 py-1 transition-colors',
                    lengthFilter === 'deep' ? 'bg-primary/12 font-medium text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  深读
                </button>
                {activeQueueTab === 'read_later' && snapshot.read_later_total > snapshot.read_later.length && (
                  <button
                    type="button"
                    onClick={props.onNextReadLater}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <Shuffle className="size-3" />
                    换一批
                  </button>
                )}
                {unreadInView.length > 0 && (
                  <button
                    type="button"
                    onClick={() => props.onMarkAllRead(unreadInView, `当前列表 ${unreadInView.length} 篇文章`)}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <CheckCheck className="size-3.5" />
                    全标已读
                  </button>
                )}
              </div>
            )}
          </div>

          {/* 分类胶囊（仅在有多个分类且查看今日新文时出现） */}
          {activeQueueTab === 'all' && categories.length > 1 && (
            <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-border/40 px-5 py-2 text-[11px]">
              <button
                type="button"
                onClick={() => setCategoryFilter('')}
                className={cn(
                  'rounded-full px-2.5 py-0.5 transition-colors',
                  categoryFilter === '' ? 'bg-muted font-medium text-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                全部分类
              </button>
              {categories.map(([id, name]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCategoryFilter(cur => (cur === id ? '' : id))}
                  className={cn(
                    'rounded-full px-2.5 py-0.5 transition-colors',
                    categoryFilter === id ? 'bg-muted font-medium text-foreground' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {name}
                </button>
              ))}
            </div>
          )}

          {/* 左侧独立滚动列表 */}
          <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
            {snapshot.window_mode === 'empty' && activeQueueTab === 'all' && (
              <div className="mb-3 px-2">
                <EmptyDateBanner
                  snapshot={snapshot}
                  onSelectDate={props.onSelectDate}
                  onRefreshFeeds={props.onRefreshFeeds}
                />
              </div>
            )}

            {activeQueueTab === 'topics' ? (
              <div className="space-y-3 px-2">
                {snapshot.topics.map(cluster => (
                  <div key={cluster.id} className="rounded-xl border border-border/60 bg-card/60 p-3.5">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-sm font-semibold text-foreground">{cluster.title}</span>
                      <span className="text-xs text-muted-foreground tabular-nums">{cluster.articles.length} 篇</span>
                    </div>
                    <div className="divide-y divide-border/40">
                      {cluster.articles.map(a => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => selectAndInspect(a.id)}
                          onDoubleClick={() => onOpenArticle(a.id)}
                          className={cn(
                            'flex w-full items-baseline justify-between gap-2 py-2 text-left text-[13px] transition-colors hover:text-primary',
                            selectedArticle?.id === a.id && 'font-medium text-primary',
                          )}
                        >
                          <span className="line-clamp-1 flex-1">{a.title}</span>
                          <span className="shrink-0 text-[11px] text-muted-foreground">{a.feed_title}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : activeQueueTab === 'notes' ? (
              snapshot.today_notes.length === 0 ? (
                <div className="py-16 text-center text-xs text-muted-foreground">当日尚未记录高亮或批注</div>
              ) : (
                <div className="space-y-2.5 px-2">
                  {snapshot.today_notes.map(note => (
                    <button
                      key={note.id}
                      type="button"
                      onClick={() => onOpenArticle(note.article_id, note.id)}
                      className="group block w-full rounded-xl border border-border/60 bg-card/70 p-3.5 text-left transition-colors hover:border-foreground/25"
                    >
                      <blockquote className="border-l-2 pl-3 text-[13.5px] leading-relaxed text-foreground" style={{ borderLeftColor: note.color || 'var(--primary)' }}>
                        {note.quote}
                      </blockquote>
                      {note.note && <p className="mt-1.5 pl-3 text-xs text-muted-foreground">{note.note}</p>}
                      <div className="mt-2 pl-3 text-[11px] text-muted-foreground group-hover:text-primary">
                        {note.article_title} · {note.feed_title}
                      </div>
                    </button>
                  ))}
                </div>
              )
            ) : filteredArticles.length === 0 ? (
              <div className="py-16 text-center text-xs text-muted-foreground">
                {searchQuery || onlyUnread || lengthFilter !== 'all' || categoryFilter
                  ? '当前筛选条件下没有文章'
                  : '暂无文章'}
              </div>
            ) : (
              <div className="space-y-1">
                {filteredArticles.map(article => {
                  const active = selectedArticle?.id === article.id
                  const thumb = todayCoverSrc(article, props.showImages)
                  return (
                    <div
                      key={article.id}
                      onClick={() => selectAndInspect(article.id)}
                      onDoubleClick={() => onOpenArticle(article.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          onOpenArticle(article.id)
                        }
                      }}
                      className={cn(
                        'group flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition-colors',
                        active
                          ? 'bg-muted/90'
                          : 'hover:bg-muted/45',
                        article.is_read && !active && 'opacity-65',
                      )}
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          {!article.is_read && <span className="size-1.5 shrink-0 rounded-full bg-primary" />}
                          <h3 className={cn('line-clamp-1 text-[13.5px] leading-snug text-foreground', active ? 'font-semibold' : 'font-medium')}>
                            {article.title}
                          </h3>
                        </div>

                        {article.summary && (
                          <p className="line-clamp-1 text-xs text-muted-foreground">{article.summary}</p>
                        )}

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <FeedIcon data={article.feed_icon} />
                            {article.feed_title}
                          </span>
                          {article.category_name && <span>· {article.category_name}</span>}
                          <span className="tabular-nums">· {article.read_minutes}m</span>
                          <span className="tabular-nums">· {formatTimeShort(article.sort_at)}</span>
                        </div>
                      </div>

                      {thumb && (
                        <div className="hidden size-12 shrink-0 overflow-hidden rounded-lg border border-border/50 bg-muted sm:block">
                          <TodayCover src={thumb} aspectClass="size-12" />
                        </div>
                      )}

                      <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-7"
                          aria-label={article.is_favorite ? '取消收藏' : '收藏'}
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
                          className="size-7"
                          aria-label={article.is_read ? '标为未读' : '标为已读'}
                          onClick={e => {
                            e.stopPropagation()
                            handleMarkReadAndNext(article)
                          }}
                        >
                          <Check className={cn('size-3.5', article.is_read && 'text-emerald-500')} />
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </section>

        {/* 右侧：实时速览与伴侣台 */}
        <aside className="flex min-h-0 flex-col bg-muted/[0.18] lg:col-span-5">
          {/* 右侧顶部轻切换 */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/50 px-5 py-2.5">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCompanionTab('inspector')}
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-medium transition-colors',
                  companionTab === 'inspector'
                    ? 'bg-foreground text-background'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                速览
              </button>
              {show('briefing') && (
                <button
                  type="button"
                  onClick={() => setCompanionTab('briefing')}
                  className={cn(
                    'rounded-full px-3 py-1 text-xs font-medium transition-colors',
                    companionTab === 'briefing'
                      ? 'bg-foreground text-background'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  简报
                </button>
              )}
              {(show('on_this_day') || show('rare_gems') || show('feed_pulse')) && (
                <button
                  type="button"
                  onClick={() => setCompanionTab('memory')}
                  className={cn(
                    'rounded-full px-3 py-1 text-xs font-medium transition-colors',
                    companionTab === 'memory'
                      ? 'bg-foreground text-background'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  拾遗与动态
                </button>
              )}
            </div>

            {companionTab === 'inspector' && selectedArticle && (
              <span className="text-[11px] text-muted-foreground">双击左侧或按 Enter 读全文</span>
            )}
          </div>

          {/* 右侧独立滚动内容区 */}
          <div className="min-h-0 flex-1 overflow-y-auto p-5">
            {companionTab === 'inspector' ? (
              selectedArticle ? (
                <div className="flex h-full flex-col gap-4">
                  {/* 封面图（上图下文干净分界） */}
                  {(() => {
                    const cover = todayCoverSrc(selectedArticle, props.showImages)
                    if (!cover) return null
                    return (
                      <div
                        onClick={() => onOpenArticle(selectedArticle.id)}
                        className="cursor-pointer overflow-hidden rounded-xl border border-border/60 bg-muted"
                      >
                        <TodayCover src={cover} aspectClass="aspect-[16/9]" />
                      </div>
                    )
                  })()}

                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5 font-medium text-foreground/85">
                        <FeedIcon data={selectedArticle.feed_icon} />
                        {selectedArticle.feed_title}
                        {selectedArticle.category_name ? ` · ${selectedArticle.category_name}` : ''}
                      </span>
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Clock className="size-3.5" />
                        {selectedArticle.read_minutes} 分钟 · {formatTimeShort(selectedArticle.sort_at)}
                      </span>
                    </div>

                    <h2
                      onClick={() => onOpenArticle(selectedArticle.id)}
                      className="cursor-pointer text-xl font-semibold leading-snug tracking-tight text-foreground transition-colors hover:text-primary"
                    >
                      {selectedArticle.title}
                    </h2>

                    {selectedArticle.pick_reason && (
                      <div className="border-l-2 border-primary/70 pl-3 text-xs text-foreground/80">
                        {selectedArticle.pick_reason}
                      </div>
                    )}

                    {selectedArticle.summary ? (
                      <p className="text-[14px] leading-[1.8] text-muted-foreground">{selectedArticle.summary}</p>
                    ) : (
                      <p className="text-xs text-muted-foreground">暂无摘要，可直接打开阅读器查看完整正文。</p>
                    )}
                  </div>

                  {/* 书桌高频动作栏 */}
                  <div className="mt-auto space-y-3 border-t border-border/60 pt-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Button className="h-9 gap-1.5 rounded-full px-4" onClick={() => onOpenArticle(selectedArticle.id)}>
                        <BookOpen className="size-4" />
                        阅读全文
                      </Button>
                      <Button
                        variant="secondary"
                        className="h-9 gap-1.5 rounded-full px-4"
                        onClick={() => handleMarkReadAndNext(selectedArticle)}
                      >
                        <Check className="size-4" />
                        {selectedArticle.is_read ? '标为未读' : '已读并下一篇'}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-9 rounded-full"
                        aria-label={selectedArticle.is_favorite ? '取消收藏' : '收藏'}
                        onClick={() => onToggleFavorite(selectedArticle)}
                      >
                        <Star className={cn('size-4', selectedArticle.is_favorite && 'fill-amber-400 text-amber-500')} />
                      </Button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 gap-1.5 rounded-full px-3 text-xs"
                        onClick={() =>
                          props.onAskAI(`请帮我深度解读这篇文章并提炼核心观点：《${selectedArticle.title}》（来源：${selectedArticle.feed_title}）`)
                        }
                      >
                        <Sparkles className="size-3.5" />
                        基于这篇问 AI
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 gap-1.5 rounded-full px-3 text-xs"
                        onClick={() => void handleCopyMarkdownRef(selectedArticle)}
                      >
                        <Copy className="size-3.5" />
                        复制 Markdown 引用
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                  在左侧选择任意文章即可速览与处理
                </div>
              )
            ) : companionTab === 'briefing' ? (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">今日简报</h3>
                    {snapshot.briefing?.generated_at ? (
                      <div className="text-[11px] text-muted-foreground tabular-nums">
                        更新于 {formatTimeShort(snapshot.briefing.generated_at)}
                      </div>
                    ) : null}
                  </div>
                  {snapshot.ai_available && snapshot.articles.length > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={props.briefingPending}
                      className="h-7 gap-1 rounded-full px-3 text-xs"
                      onClick={() => props.onGenerateBriefing(Boolean(report))}
                    >
                      {props.briefingPending ? <LoaderCircle className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
                      {report ? '刷新' : '生成简报'}
                    </Button>
                  )}
                </div>

                {props.briefingError && <div className="text-xs text-destructive">{props.briefingError}</div>}

                {report ? (
                  <div className="space-y-4">
                    <p className="text-[14px] leading-[1.8] text-foreground">{report.summary.text}</p>
                    {report.highlights && report.highlights.length > 0 && (
                      <ul className="divide-y divide-border/50 border-t border-border/50">
                        {report.highlights.map((h, idx) => {
                          const firstRef = h.refs?.[0] ? sources[h.refs[0] - 1] : undefined
                          return (
                            <li key={idx} className="py-2.5 text-[13px] leading-relaxed">
                              <button
                                type="button"
                                onClick={() => firstRef && selectAndInspect(firstRef.id)}
                                className="w-full text-left text-foreground/90 transition-colors hover:text-primary"
                              >
                                <span className="mr-2 font-mono text-[11px] text-muted-foreground">0{idx + 1}</span>
                                {h.text}
                              </button>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </div>
                ) : (
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {snapshot.ai_available && snapshot.articles.length > 0
                      ? '点击右上角「生成简报」，让 AI 梳理今日全库核心动态。'
                      : '配置 AI 模型后可生成今日简报。'}
                  </p>
                )}

                {/* 直接在工作台里发起今日追问 */}
                <form
                  className="flex items-center gap-2 border-t border-border/60 pt-4"
                  onSubmit={e => {
                    e.preventDefault()
                    const text = quickPrompt.trim()
                    if (!text) return
                    setQuickPrompt('')
                    props.onAskAI(text)
                  }}
                >
                  <Input
                    value={quickPrompt}
                    onChange={e => setQuickPrompt(e.target.value)}
                    placeholder="针对今天的内容向 AI 提问…"
                    className="h-9 flex-1 rounded-full bg-background text-xs"
                  />
                  <Button type="submit" size="sm" className="h-9 gap-1 rounded-full px-3.5 text-xs" disabled={!quickPrompt.trim()}>
                    <MessageSquareText className="size-3.5" />
                    提问
                  </Button>
                </form>
              </div>
            ) : (
              /* 拾遗与动态 */
              <div className="space-y-6">
                {show('rare_gems') && snapshot.rare_gems.length > 0 && (
                  <section className="space-y-2.5">
                    <h3 className="text-xs font-semibold text-foreground">低频源上新</h3>
                    <div className="divide-y divide-border/50">
                      {snapshot.rare_gems.map(gem => (
                        <button
                          key={gem.article.id}
                          type="button"
                          onClick={() => selectAndInspect(gem.article.id)}
                          className="group block w-full py-2 text-left first:pt-0"
                        >
                          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                            <span>{gem.article.feed_title}</span>
                            <span>{gem.frequency_note}</span>
                          </div>
                          <div className="mt-0.5 line-clamp-1 text-[13px] font-medium text-foreground group-hover:text-primary">
                            {gem.article.title}
                          </div>
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                {show('on_this_day') && (
                  <section className="space-y-2.5">
                    <h3 className="text-xs font-semibold text-foreground">历史上的今天</h3>
                    {snapshot.on_this_day.length === 0 ? (
                      <p className="text-xs text-muted-foreground">暂无往期同日记录</p>
                    ) : (
                      <div className="divide-y divide-border/50">
                        {snapshot.on_this_day.map((item, idx) => (
                          <button
                            key={`${item.article_id}-${idx}`}
                            type="button"
                            onClick={() => onOpenArticle(item.article_id, item.highlight_id || undefined)}
                            className="group block w-full py-2 text-left first:pt-0"
                          >
                            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                              <span>{item.period_label}</span>
                              <span className="truncate">{item.feed_title}</span>
                            </div>
                            <div className="mt-0.5 line-clamp-1 text-[13px] text-foreground group-hover:text-primary">{item.title}</div>
                          </button>
                        ))}
                      </div>
                    )}
                  </section>
                )}

                {show('reading_pace') && snapshot.stats.week_days.length > 0 && (
                  <section className="space-y-2.5 border-t border-border/50 pt-4">
                    <h3 className="text-xs font-semibold text-foreground">近 7 天阅读节奏</h3>
                    <div className="grid grid-cols-7 gap-2">
                      {snapshot.stats.week_days.map(day => {
                        const h = day.reading_seconds > 0 ? Math.max(18, Math.round((day.reading_seconds / maxWeekSec) * 100)) : 8
                        return (
                          <div key={day.date_key} className="flex flex-col items-center gap-1" title={`${day.date_key} · ${formatDuration(day.reading_seconds)}`}>
                            <div className="flex h-10 w-full items-end justify-center">
                              <div className={cn('w-2.5 rounded-xs', day.active ? 'bg-foreground/80' : 'bg-muted')} style={{ height: `${h}%` }} />
                            </div>
                            <span className="text-[10px] text-muted-foreground">{day.label.replace('周', '')}</span>
                          </div>
                        )
                      })}
                    </div>
                  </section>
                )}

                {show('feed_pulse') && (snapshot.feed_pulse.active_feeds.length > 0 || snapshot.feed_pulse.failed_feeds.length > 0) && (
                  <section className="space-y-2.5 border-t border-border/50 pt-4">
                    <h3 className="text-xs font-semibold text-foreground">订阅动态</h3>
                    <div className="space-y-1.5 text-xs">
                      {snapshot.feed_pulse.active_feeds.map(f => (
                        <div key={f.feed_id} className="flex items-center justify-between text-muted-foreground">
                          <span className="inline-flex min-w-0 items-center gap-1.5 truncate text-foreground/85">
                            <FeedIcon data={f.icon} />
                            <span className="truncate">{f.title}</span>
                          </span>
                          <span className="shrink-0 tabular-nums">{f.article_count} 篇</span>
                        </div>
                      ))}
                      {snapshot.feed_pulse.failed_feeds.map(f => (
                        <div key={f.feed_id} className="flex items-center justify-between gap-2 rounded-lg bg-destructive/8 px-2.5 py-1.5">
                          <span className="truncate text-foreground">{f.title}</span>
                          <Button variant="ghost" size="sm" className="h-6 px-2 text-[11px]" onClick={() => props.onRetryFeed(f.feed_id)}>
                            重试
                          </Button>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
