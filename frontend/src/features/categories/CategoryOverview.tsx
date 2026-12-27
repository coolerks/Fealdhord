import { useLocale, useUI } from '@/i18n'
import { BriefLayout } from './BriefLayout'
import { ActiveFilters, Questions, ReadingStatus, RecentNotes, Topics } from './BriefTools'
import { recommend, selectSources, type Selection, type Dimension } from './brief-selection'
import './category-overview.css'
import { EditionLead, PublicationChart, ReadingPick, Sources } from './OverviewEdition'
import { MoreArticles } from './MoreArticles'
import { Story } from './OverviewStory'
import { useEffect, useRef, useState } from 'react'
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query'
import { Activity, ArrowRight, BookOpen, CalendarDays, Inbox, LoaderCircle, RefreshCw, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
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
  const uiText = useUI()
  return (
    <ChoiceTabs
      aria-label={feed ? uiText('overview_feed') : uiText('overview_category')}
      value={page}
      onValueChange={(v) => useWorkspace.setState({ categoryPage: v === 'overview' ? v : 'articles' })}
    >
      <TabsTrigger value="overview">{uiText('track_overview')}</TabsTrigger>
      <TabsTrigger value="articles">{uiText('menu_article')}</TabsTrigger>
    </ChoiceTabs>
  )
}

function formatDateSpan(dates: string[], locale: string) {
  const validDates = dates.filter(Boolean).sort()
  if (!validDates.length) return ''
  const first = validDates[0]
  const last = validDates[validDates.length - 1]
  const sameYear = first.slice(0, 4) === last.slice(0, 4)
  const fmt = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString(locale, { year: sameYear ? undefined : 'numeric', month: 'short', day: 'numeric' })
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
  const locale = useLocale()
  const uiText = useUI()
  const feed = category.id.startsWith('feed:')
  const global = useTracking((s) => s.global)
  const layout = config.layout ?? global.layout ?? {}
  const [selection, setSelection] = useState<{ version: string; filters: Selection }>({ version: '', filters: {} })
  const clear = () => setSelection({ version: '', filters: {} })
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
    mutationFn: async ({ id, note }: { id: string; note?: string }) => {
      const article = await libraryAPI.article(id)
      const state = useWorkspace.getState()
      if (
        state.preferences?.selected_scope !== (feed ? 'feed' : 'category') ||
        state.preferences.selected_scope_id !== (feed ? category.id.slice(5) : category.id)
      )
        return
      cacheArticle(client, article)
      useWorkspace.setState({ overviewNote: note ? { article: id, id: note } : undefined })
      open(id)
    },
  })
  const snapshot = query.data
  const sources = snapshot?.sources ?? []
  const report = snapshot?.report
  function references(item: OverviewItem) {
    return (item.refs ?? []).flatMap((i) => sources[i - 1] ?? [])
  }
  const version = JSON.stringify([range, snapshot?.fingerprint, snapshot?.updated, snapshot?.added])
  const filters = version === selection.version ? selection.filters : {}
  const mainColumn = useRef<HTMLDivElement>(null)
  const filtered = Object.keys(filters).length > 0
  const select = (key: Dimension, label: string, items?: typeof sources) => {
    const next = { ...filters }
    if (next[key]?.label === label) delete next[key]
    else {
      const dates = key === 'date' ? items?.map((s) => s.date).sort() : undefined
      const scope = dates?.length
        ? sources.filter((s) => s.date >= dates[0] && s.date <= dates[dates.length - 1])
        : items
      next[key] = { label, ids: scope?.map((s) => s.id) }
    }
    setSelection({ version, filters: next })
    requestAnimationFrame(() => {
      const target = mainColumn.current?.firstElementChild
      const pane = mainColumn.current?.closest('.brief-page')?.parentElement
      if (target && pane) {
        const rect = target.getBoundingClientRect()
        const viewport = pane.getBoundingClientRect()
        if (rect.top < viewport.top || rect.top > viewport.bottom - 90) target.scrollIntoView?.({ block: 'start' })
      }
    })
  }
  const reading = snapshot?.reading
  const visible = selectSources(sources, reading, filters)
  const links = { open: (id: string) => jump.mutate({ id }), busy: jump.isPending }
  function renderItem(item: OverviewItem) {
    const refs = references(item)
    return <Story key={refs.map((s) => s.id).join()} text={item.text} refs={refs} {...links} />
  }
  const events = (report?.events ?? [])
    .filter((item) => references(item).some((s) => visible.includes(s)))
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
  const picks = report?.picks ?? []
  const candidates = visible.filter((s) => report || filtered || s !== sources[0] || reading?.[s.id]?.score != null)
  const highlights = recommend(candidates, reading, picks, sources, layout.count ?? 3)
  const remaining = candidates.filter((s) => !highlights.some((h) => h.source.id === s.id))
  const ready = valid && !query.isError && !!snapshot && sources.length > 0
  const contentRanges = [
    {
      value: 'smart',
      label: uiText('overview_smart'),
      group: uiText('overview_content'),
      description: uiText('overview_smartHint'),
    },
    { value: 'unread', label: uiText('list_unread'), group: uiText('overview_content'), description: uiText('overview_unreadHint') },
    { value: 'latest:20', label: uiText('overview_latest', { n: '20' }), group: uiText('overview_content') },
    { value: 'latest:40', label: uiText('overview_latest', { n: '40' }), group: uiText('overview_content') },
  ]

  const timeRanges = [
    { value: '1', label: uiText('overview_hours'), group: uiText('overview_time') },
    { value: '3', label: uiText('overview_days', { n: '3' }), group: uiText('overview_time') },
    { value: '7', label: uiText('overview_days', { n: '7' }), group: uiText('overview_time') },
    { value: '30', label: uiText('overview_days', { n: '30' }), group: uiText('overview_time') },
    { value: '90', label: uiText('overview_days', { n: '90' }), group: uiText('overview_time') },
    { value: 'custom', label: uiText('overview_custom'), group: uiText('overview_time') },
  ]
  const options = [
    ...contentRanges,
    ...(last ? [{ value: 'last:' + last, label: uiText('overview_since'), group: uiText('overview_time') }] : []),
    ...timeRanges,
  ]
  const span = formatDateSpan(sources.map((s) => s.date), locale)
  const metaParts = snapshot
    ? [
        uiText(snapshot.more ? 'overview_latest' : 'brief_count', { n: String(sources.length) }),
        span,
        feeds.length ? uiText('brief_sources', { n: String(feeds.length) }) : '',
        snapshot.updated
          ? uiText('reply_updated', {time:new Date(snapshot.updated).toLocaleString(locale, { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })})
          : '',
      ].filter(Boolean)
    : []
  const metaText = metaParts.join(' · ')
  return (
    <section
      aria-label={feed ? uiText('overview_feeds') : uiText('preview_category')}
      className="brief isolate flex min-h-0 min-w-0 flex-col"
      inert={inert || undefined}
      aria-hidden={inert || undefined}
    >
      <header className="workspace-toolbar articles-toolbar border-b">
        <div className="toolbar-lead">
          <div className="articles-heading">
            <h1>{category.name}</h1>
            <span>{snapshot ? uiText('overview_issue', { n: String(sources.length) }) : uiText('track_overview')}</span>
          </div>
          <CategoryTabs feed={feed} page="overview" />
        </div>
        <div className="toolbar-actions" role="group" aria-label={uiText('overview_actions')}>
          <SearchableSelect
            label={uiText('overview_range')}
            variant="ghost"
            className="w-auto gap-2 text-[13px]"
            options={options}
            value={period}
            disabled={generate.isPending}
            onValueChange={choosePeriod}
          />
          {!!sources.length && (
            <SimpleTooltip
              content={
                snapshot?.added
                  ? uiText('overview_added', { n: String(snapshot.added) }) + ' · ' + uiText('overview_disclose')
                  : uiText('overview_disclose')
              }
            >
              <Button
                size="sm"
                variant={report ? 'outline' : 'default'}
                className="brief-generate h-7 gap-1.5 px-2.5 text-xs"
                aria-label={generate.isPending ? uiText('overview_pending') : report ? uiText('overview_update') : uiText('overview_generate')}
                disabled={!valid || generate.isPending}
                onClick={() => generate.mutate()}
              >
                {generate.isPending ? (
                  <LoaderCircle className="size-3.5 motion-safe:animate-spin" />
                ) : report ? (
                  <RefreshCw className="size-3.5" />
                ) : (
                  <Sparkles className="size-3.5" />
                )}
                <span>{generate.isPending ? uiText('overview_pending') : report ? uiText('overview_update') : uiText('overview_generate')}</span>
                {!!snapshot?.added && !generate.isPending && (
                  <span className="brief-added-badge" aria-label={uiText('overview_added', { n: String(snapshot.added) })}>
                    +{snapshot.added}
                  </span>
                )}
              </Button>
            </SimpleTooltip>
          )}
          <BriefLayout id={category.id} config={config} clear={clear} />
          {!feed && (
            <SemanticButton
              icon={Sparkles}
              meaning="ai"
              label={uiText('list_category')}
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
                aria-label={uiText('overview_start')}
                className="w-40"
                type="date"
                disabled={generate.isPending}
                value={since}
                onChange={(e) => setSince(e.target.value)}
              />
              <span className="text-xs text-muted-foreground">{uiText('common_to')}</span>
              <Input
                aria-label={uiText('shell_end')}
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
              {uiText('overview_error')}
            </p>
          )}
          {jump.isError && (
            <p role="alert" className="mb-3 text-sm text-destructive">
              {uiText('feedback_unavailable')}
            </p>
          )}
          {ready && (
            <EditionLead
              key={range + ':' + snapshot.updated}
              candidates={
                images && effective(config, global, feed).cover === 'article'
                  ? report
                    ? references(report.summary)
                    : sources
                  : []
              }
              source={sources[0]}
              meta={metaText}
              hideFeed={feed}
              {...links}
            >
              {report && renderItem(report.summary)}
            </EditionLead>
          )}
          {ready && layout.topics !== false && (
            <Topics topics={report?.topics ?? []} filters={filters} select={select} refs={references} />
          )}
          <div className="brief-columns">
            <div ref={mainColumn} className="min-w-0">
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
                    ? uiText('overview_dates')
                    : query.isError
                      ? uiText('palette_readError')
                      : !snapshot
                        ? uiText('common_loading')
                        : period === 'unread'
                          ? uiText('feedback_none')
                          : period === 'smart' || period.startsWith('latest:')
                            ? uiText('press_none')
                            : uiText('overview_empty')}
                  {query.isError && (
                    <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
                      {uiText('overview_reload')}
                    </Button>
                  )}
                  {valid && snapshot && !sources.length && period !== 'smart' && (
                    <Button variant="outline" size="sm" onClick={() => choosePeriod('smart')}>
                      {uiText('overview_show')}
                    </Button>
                  )}
                </div>
              ) : (
                <>
                  {filtered && <ActiveFilters filters={filters} select={select} clear={clear} total={visible.length} />}
                  {filtered && !visible.length && (
                    <p className="py-8 text-center text-sm text-muted-foreground">{uiText('hub_noResults')}</p>
                  )}
                  {!!highlights.length && (
                    <section className="edition-reading">
                      <h2 className="brief-heading mb-4">
                        <BookOpen />
                        {picks.length || highlights.some((h) => h.score != null) ? uiText('overview_worth') : uiText('overview_recent')}
                      </h2>
                      <div className="edition-grid">
                        {highlights.map(({ source, reason, score }, index) => (
                          <ReadingPick
                            key={source.id + index}
                            source={source}
                            reason={reason}
                            score={score}
                            read={reading?.[source.id]?.read}
                            images={images}
                            hideFeed={feed}
                            index={index}
                            {...links}
                          />
                        ))}
                      </div>
                    </section>
                  )}
                  {layout.questions !== false && report && (
                    <Questions
                      name={category.name}
                      id={category.id}
                      items={report.questions ?? []}
                      reading={reading}
                      summary={report.summary.text}
                      goals={config.goals.filter((g) => g.status === 'active').map((g) => g.text)}
                      refs={references}
                      visible={visible}
                    />
                  )}
                  {events.length > 0 && (
                    <section>
                      <h2 className="brief-heading">
                        <Activity />
                        {uiText('overview_highlights')}
                      </h2>
                      <ol className="mt-5">
                        {events.map(({ item, date }, i) => (
                          <li className="brief-event" key={i}>
                            <time dateTime={date}>
                              {events[i - 1]?.date !== date && formatDateSpan([date], locale)}
                            </time>
                            {renderItem(item)}
                          </li>
                        ))}
                      </ol>
                    </section>
                  )}
                  {!!remaining.length && (
                    <section className="mt-7">
                      <MoreArticles sources={remaining} images={images} hideFeed={feed} {...links} />
                      <Button
                        variant="ghost"
                        size="sm"
                        className="-ml-2 mt-2 text-muted-foreground hover:text-foreground"
                        onClick={() => useWorkspace.setState({ categoryPage: 'articles' })}
                      >
                        {uiText('overview_all')}
                        <ArrowRight className="size-3.5" />
                      </Button>
                    </section>
                  )}
                </>
              )}
            </div>
            <aside className="brief-side">
              {ready && layout.reading !== false && (
                <ReadingStatus
                  filters={filters}
                  select={select}
                  reading={reading}
                  visible={visible}
                  sources={sources}
                />
              )}
              <OverviewGoals
                id={category.id}
                config={config}
                report={report}
                renderItem={renderItem}
                filter={(label, item) => select('goal', label, references(item))}
              />
              {layout.notes !== false && (
                <RecentNotes
                  busy={jump.isPending}
                  notes={snapshot?.notes ?? []}
                  open={(note) => jump.mutate({ id: note.article, note: note.id })}
                />
              )}
              {ready && layout.charts !== false && (
                <PublicationChart
                  key={range}
                  selectedLabel={filters.date?.label}
                  onFilter={(label, items) => select('date', label, items)}
                  sources={selectSources(sources, reading, { ...filters, date: undefined })}
                  {...links}
                />
              )}
              {ready && layout.charts !== false && !feed && (
                <Sources
                  selectedLabel={filters.feed?.label}
                  onFilter={(label) =>
                    select(
                      'feed',
                      label,
                      sources.filter((s) => (s.feed || '') === label),
                    )
                  }
                  sources={selectSources(sources, reading, { ...filters, feed: undefined })}
                  {...links}
                />
              )}
            </aside>
          </div>
        </div>
      </div>
    </section>
  )
}
