import './category-overview.css'
import { EditionLead, PublicationChart, ReadingPick, Sources } from './OverviewEdition'
import { MoreArticles } from './MoreArticles'
import { Story } from './OverviewStory'
import { useEffect, useState } from 'react'
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query'
import { Activity, ArrowRight, BookOpen, CalendarDays, Inbox, LoaderCircle, RefreshCw, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { TabsTrigger } from '@/components/ui/tabs'
import { SemanticButton } from '@/components/semantic-button'
import { toggleInlineChat, useContextAIStatus } from '@/features/chat/chat-scope'
import { libraryAPI } from '@/lib/library-api'
import { cacheArticle } from '@/lib/library-query'
import type { Topic } from './overview-data'
import { effective, useTracking } from './tracking'
import { useWorkspace } from '@/stores/workspace'
import type { Tracking, Landing } from './tracking'
import { loadOverview, overviewKey, savedOverviewRange, saveOverviewRange } from './overview-data'
import { OverviewGoals } from './OverviewGoals'
import type { OverviewItem } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articlesummary/models'

export function CategoryTabs({ page, feed = false }: { page: Landing; feed?: boolean }) {
  return (
    <ChoiceTabs
      aria-label={feed ? '订阅视图' : '分类视图'}
      value={page}
      onValueChange={(v) => useWorkspace.setState({ categoryPage: v === 'overview' ? v : 'articles' })}
    >
      <TabsTrigger value="overview">概览</TabsTrigger>
      <TabsTrigger value="articles">文章</TabsTrigger>
    </ChoiceTabs>
  )
}

const contentRanges = [
  { value: 'smart', label: '智能近期', group: '按内容', description: '优先最近 7 天；文章不足 5 篇时自动补齐最新 20 篇' },
  { value: 'unread', label: '仅未读', group: '按内容', description: '汇总最新未读文章（最多 40 篇）' },
  { value: 'latest:20', label: '最新 20 篇', group: '按内容' },
  { value: 'latest:40', label: '最新 40 篇', group: '按内容' },
]

const timeRanges = [
  { value: '1', label: '最近 24 小时', group: '按时间' },
  { value: '3', label: '最近 3 天', group: '按时间' },
  { value: '7', label: '最近 7 天', group: '按时间' },
  { value: '30', label: '最近 30 天', group: '按时间' },
  { value: '90', label: '最近 90 天', group: '按时间' },
  { value: 'custom', label: '自定义日期', group: '按时间' },
]

function formatDateSpan(dates: string[]) {
  const validDates = dates.filter(Boolean).sort()
  if (!validDates.length) return ''
  const first = validDates[0]
  const last = validDates[validDates.length - 1]
  const sameYear = first.slice(0, 4) === last.slice(0, 4)
  const fmt = (d: string) => (sameYear ? d.slice(5) : d).replaceAll('-', '/')
  return first === last ? fmt(first) : `${fmt(first)}–${fmt(last)}`
}

export function CategoryOverview({
  category,
  config,
  open,
  inert = false,
}: {
  category: Topic
  config: Tracking
  open: (id: string) => void
  inert?: boolean
}) {
  const feed = category.id.startsWith('feed:')
  const global = useTracking((s) => s.global)
  const images = useWorkspace((s) => s.preferences?.remote_images !== 'never')
  const categoryAIStatus = useContextAIStatus('category', category.id)
  const visitKey = 'overview.visit.' + category.id
  const [last] = useState(() => Number(localStorage.getItem(visitKey)))
  useEffect(() => {
    localStorage.setItem(visitKey, String(Date.now()))
  }, [visitKey])
  const [period, setPeriod] = useState(() => savedOverviewRange(category.id))
  const choosePeriod = (next: string) => {
    setPeriod(next)
    saveOverviewRange(category.id, next)
    generate.reset()
  }
  const [since, setSince] = useState('')
  const [until, setUntil] = useState('')
  const range = period === 'custom' ? since + '/' + until : period
  const valid = period !== 'custom' || Boolean(since && until && since <= until)
  const client = useQueryClient()
  const queryKey = [...overviewKey(category.id), range, category.revision, config]
  const query = useQuery({
    queryKey,
    enabled: valid,
    retry: false,
    gcTime: 0,
    queryFn: () => loadOverview(category, config, range, 'read'),
    refetchInterval: 60000,
  })
  const generate = useMutation({
    mutationFn: async () => {
      const snapshot = await loadOverview(category, config, range, 'manual')
      await client.cancelQueries({ queryKey })
      client.setQueryData(queryKey, snapshot)
    },
  })
  const jump = useMutation({
    mutationFn: async (id: string) => {
      const article = await libraryAPI.article(id)
      const state = useWorkspace.getState()
      if (
        state.preferences?.selected_scope !== (feed ? 'feed' : 'category') ||
        state.preferences.selected_scope_id !== (feed ? category.id.slice(5) : category.id)
      )
        return
      cacheArticle(client, article)
      open(id)
    },
  })
  const snapshot = query.data
  const sources = snapshot?.sources ?? []
  const report = snapshot?.report
  function references(item: OverviewItem) {
    return (item.refs ?? []).flatMap((i) => sources[i - 1] ?? [])
  }
  const links = { open: jump.mutate, busy: jump.isPending }
  function renderItem(item: OverviewItem) {
    const refs = references(item)
    return <Story key={refs.map((s) => s.id).join()} text={item.text} refs={refs} {...links} />
  }
  const events = (report?.events ?? [])
    .map((item) => ({
      item,
      date:
        references(item)
          .map((s) => s.date)
          .sort()
          .at(-1) ?? '',
    }))
    .sort((a, b) => b.date.localeCompare(a.date))
  const feeds = [...new Set(sources.map((s) => s.feed))]
  const picks = (report?.picks ?? []).flatMap((item) =>
    references(item).map((source) => ({ source, reason: item.text })),
  )
  const highlights = picks.length
    ? picks
    : sources.slice(report ? 0 : 1, report ? 3 : 4).map((source) => ({ source, reason: '' }))
  const remaining = sources.filter((s) => (report || s !== sources[0]) && !highlights.some((h) => h.source.id === s.id))
  const ready = valid && !query.isError && !!snapshot && sources.length > 0
  const options = [
    ...contentRanges,
    ...(last ? [{ value: 'last:' + last, label: '自上次查看以来', group: '按时间' }] : []),
    ...timeRanges,
  ]
  const span = formatDateSpan(sources.map((s) => s.date))
  const metaParts = snapshot
    ? [
        `${snapshot.more ? '最近 ' : ''}${sources.length} 篇`,
        span,
        feeds.length ? `${feeds.length} 个来源` : '',
        snapshot.updated
          ? `${new Date(snapshot.updated).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })} 更新`
          : '',
      ].filter(Boolean)
    : []
  const metaText = metaParts.join(' · ')
  return (
    <section
      aria-label={feed ? '订阅概览' : '分类概览'}
      className="brief flex min-h-0 min-w-0 flex-col"
      inert={inert || undefined}
      aria-hidden={inert || undefined}
    >
      <header className="workspace-toolbar articles-toolbar border-b">
        <div className="toolbar-lead">
          <div className="articles-heading">
            <h1>{category.name}</h1>
            <span>{snapshot ? `本期 ${sources.length} 篇` : '概览'}</span>
          </div>
          <CategoryTabs feed={feed} page="overview" />
        </div>
        <div className="toolbar-actions" role="group" aria-label="概览操作">
          <SearchableSelect
            label="回顾范围"
            variant="ghost"
            className="w-auto gap-2 text-[13px]"
            options={options}
            value={period}
            disabled={generate.isPending}
            onValueChange={choosePeriod}
          />
          {!!sources.length && (
            <Button
              size="sm"
              variant={report ? 'outline' : 'default'}
              className="h-7 gap-1.5 px-2.5 text-xs"
              disabled={!valid || generate.isPending}
              title={
                snapshot?.added
                  ? `另有 ${snapshot.added} 篇新文章待更新；发送追踪方向、目标及文章标题、来源、日期和摘要至概览模型`
                  : '发送追踪方向、目标及文章标题、来源、日期和摘要至概览模型'
              }
              onClick={() => generate.mutate()}
            >
              {generate.isPending ? (
                <LoaderCircle className="size-3.5 motion-safe:animate-spin" />
              ) : report ? (
                <RefreshCw className="size-3.5" />
              ) : (
                <Sparkles className="size-3.5" />
              )}
              <span>{generate.isPending ? '生成中…' : report ? '更新概览' : '生成 AI 概览'}</span>
              {!!snapshot?.added && !generate.isPending && (
                <span className="brief-added-badge" aria-label={`另有 ${snapshot.added} 篇新文章待更新`}>
                  +{snapshot.added}
                </span>
              )}
            </Button>
          )}
          {!feed && (
            <SemanticButton
              icon={Sparkles}
              meaning="ai"
              label="分类 AI 助手"
              className={categoryAIStatus !== 'idle' ? 'ai-status-trigger' : undefined}
              data-ai-status={categoryAIStatus !== 'idle' ? categoryAIStatus : undefined}
              onClick={() =>
                toggleInlineChat(
                  { kind: 'category', id: category.id, label: category.name },
                  report ? [report.summary, ...(report.events ?? [])].map((i) => i.text).join('\n') : undefined,
                )
              }
            />
          )}
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="brief-page">
          {period === 'custom' && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <CalendarDays className="size-4 text-muted-foreground" />
              <Input
                aria-label="开始日期"
                className="w-40"
                type="date"
                disabled={generate.isPending}
                value={since}
                onChange={(e) => setSince(e.target.value)}
              />
              <span className="text-xs text-muted-foreground">至</span>
              <Input
                aria-label="结束日期"
                className="w-40"
                type="date"
                disabled={generate.isPending}
                value={until}
                onChange={(e) => setUntil(e.target.value)}
              />
            </div>
          )}
          {generate.isError && (
            <p role="alert" className="mb-3 text-sm text-destructive">
              生成失败，请检查概览模型配置、连接和上下文容量后重试。
            </p>
          )}
          {jump.isError && (
            <p role="alert" className="mb-3 text-sm text-destructive">
              原文暂时无法打开，请刷新后重试。
            </p>
          )}
          {ready && (
            <EditionLead key={range + ":" + snapshot.updated}
              candidates={
                images && effective(config, global, feed).cover === 'article'
                  ? report
                    ? references(report.summary)
                    : sources
                  : []
              }
              source={sources[0]}
              meta={metaText}
              {...links}
            >
              {report && renderItem(report.summary)}
            </EditionLead>
          )}
          <div className="brief-columns">
            <div className="min-w-0">
              {!valid || query.isError || !snapshot || !sources.length ? (
                <div
                  role={query.isError ? 'alert' : 'status'}
                  className="flex flex-col items-center gap-3 py-14 text-sm text-muted-foreground"
                >
                  {query.isPending && valid ? (
                    <LoaderCircle className="motion-safe:animate-spin" />
                  ) : (
                    <Inbox className="size-8" strokeWidth={1.4} />
                  )}
                  {!valid
                    ? '请选择有效的起止日期'
                    : query.isError
                      ? '无法读取文章'
                      : !snapshot
                        ? '正在读取…'
                        : period === 'unread'
                          ? '当前没有未读文章'
                          : period === 'smart' || period.startsWith('latest:')
                            ? '当前暂无文章'
                            : '这段时间没有文章'}
                  {query.isError && (
                    <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
                      重新加载
                    </Button>
                  )}
                  {valid && snapshot && !sources.length && period !== 'smart' && (
                    <Button variant="outline" size="sm" onClick={() => choosePeriod('smart')}>
                      查看智能近期
                    </Button>
                  )}
                </div>
              ) : (
                <>
                  {!!highlights.length && (
                    <section className="edition-reading">
                      <h2 className="brief-heading mb-4">
                        <BookOpen />
                        {picks.length ? '值得阅读' : '近期文章'}
                      </h2>
                      <div className="edition-grid">
                        {highlights.map(({ source, reason }, index) => (
                          <ReadingPick
                            key={source.id + index}
                            source={source}
                            reason={reason}
                            images={images}
                            index={index}
                            {...links}
                          />
                        ))}
                      </div>
                    </section>
                  )}
                  {events.length > 0 && (
                    <section>
                      <h2 className="brief-heading">
                        <Activity />
                        重要动态
                      </h2>
                      <ol className="mt-5">
                        {events.map(({ item, date }, i) => (
                          <li className="brief-event" key={i}>
                            <time dateTime={date}>
                              {events[i - 1]?.date !== date && date.slice(5).replace('-', '/')}
                            </time>
                            {renderItem(item)}
                          </li>
                        ))}
                      </ol>
                    </section>
                  )}
                  {!!remaining.length && (
                    <section className="mt-7">
                      <MoreArticles sources={remaining} images={images} {...links} />
                      <Button
                        variant="ghost"
                        size="sm"
                        className="-ml-2 mt-2 text-muted-foreground hover:text-foreground"
                        onClick={() => useWorkspace.setState({ categoryPage: 'articles' })}
                      >
                        在文章视图中查看全部
                        <ArrowRight className="size-3.5" />
                      </Button>
                    </section>
                  )}
                </>
              )}
            </div>
            <aside className="brief-side">
              <OverviewGoals id={category.id} config={config} report={report} renderItem={renderItem} />
              {ready && <PublicationChart key={range} sources={sources} {...links} />}
              {ready && <Sources sources={sources} {...links} />}
            </aside>
          </div>
        </div>
      </div>
    </section>
  )
}
