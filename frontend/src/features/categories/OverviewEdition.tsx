import { useUI } from '@/i18n'
import { useEffect, useState } from 'react'
import { EditionLandscape } from './EditionLandscape'
import { useQuery } from '@tanstack/react-query'
import { Images, ArrowRight, ChartNoAxesColumn, ChevronDown, Newspaper, Radio, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { libraryAPI } from '@/lib/library-api'
import { SourceLink } from './OverviewStory'
import type { OverviewSource } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articlesummary/models'

type Actions = { open: (id: string) => void; busy: boolean }
type ChartActions = Actions & { selectedLabel?: string; onFilter?: (label: string, items: OverviewSource[]) => void }
type Pick = { score?: number | null; read?: boolean; source: OverviewSource; reason?: string }

function usePreviewQuery(source: OverviewSource) {
  return useQuery({
    queryKey: ['brief-preview', source.id, source.title],
    queryFn: () => libraryAPI.article(source.id),
    staleTime: 60000,
    retry: false,
    gcTime: 60000,
  })
}

export function usePreview(source: OverviewSource) {
  return usePreviewQuery(source).data
}

function formatShortDate(date: string) {
  return date ? date.slice(5).replace('-', '/') : ''
}

function Headline({ source, open, busy, hideFeed }: Actions & { source: OverviewSource; hideFeed?: boolean }) {
  const uiText = useUI()
  const article = usePreview(source)
  const meta = hideFeed ? formatShortDate(source.date) : source.feed
  return (
    <div className="edition-headline">
      <div className="edition-label">
        <Newspaper />
        <span>{uiText('brief_latest')}</span>
        {meta && (
          <>
            <span aria-hidden="true">·</span>
            <span className={hideFeed ? 'truncate tabular-nums' : 'truncate'}>{meta}</span>
          </>
        )}
        <ArrowRight className="edition-headline-arrow size-3.5" aria-hidden="true" />
      </div>
      <h2 className="mt-1.5 text-xl leading-snug font-semibold text-balance">
        <button
          type="button"
          className="edition-headline-trigger line-clamp-3 text-left outline-none after:absolute after:inset-0 disabled:pointer-events-none disabled:opacity-50"
          data-article-trigger={source.id}
          onClick={() => open(source.id)}
          disabled={busy}
        >
          {source.title || source.feed}
        </button>
      </h2>
      {article?.summary && article.summary !== source.title && (
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{article.summary}</p>
      )}
    </div>
  )
}

function ArticleCover({ candidates }: { candidates: OverviewSource[] }) {
  const [order] = useState(() => {
    const deck = [...candidates]
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[deck[i], deck[j]] = [deck[j], deck[i]]
    }
    return deck
  })
  const [index, setIndex] = useState(0)
  const [failed, setFailed] = useState<string[]>([])
  const choices = order.filter((s) => !failed.includes(s.id))
  const source = choices[index % choices.length]
  if (!source) return <EditionLandscape />
  return (
    <CoverCandidate
      key={source.id}
      source={source}
      reject={() => setFailed((ids) => [...ids, source.id])}
      next={choices.length > 1 ? () => setIndex((i) => i + 1) : undefined}
    />
  )
}

function CoverCandidate({ source, reject, next }: { source: OverviewSource; reject: () => void; next?: () => void }) {
  const uiText = useUI()
  const query = usePreviewQuery(source)
  const url = query.data?.cover?.url
  useEffect(() => {
    if (!query.isPending && !url?.startsWith('/media/')) reject()
  }, [query.isPending, url, reject])
  if (!url?.startsWith('/media/')) return null
  return (
    <>
      <img className="edition-landscape edition-photo" src={url} alt="" onError={reject} />
      {next && (
        <SimpleTooltip content={uiText('brief_switch')}>
          <Button
            size="icon-sm"
            variant="ghost"
            className="edition-switch"
            aria-label={uiText('brief_switch')}
            onClick={next}
          >
            <Images />
          </Button>
        </SimpleTooltip>
      )}
    </>
  )
}

export function EditionLead({
  candidates = [],
  source,
  meta,
  hideFeed = false,
  children,
  ...actions
}: Actions & {
  source: OverviewSource
  candidates?: OverviewSource[]
  meta?: string
  hideFeed?: boolean
  children?: React.ReactNode
}) {
  const uiText = useUI()
  return (
    <section className="edition-lead">
      {candidates.length ? (
        <ArticleCover key={JSON.stringify(candidates.map((s) => s.id))} candidates={candidates} />
      ) : (
        <EditionLandscape />
      )}
      <div className="edition-content">
        {children ? (
          <>
            <div className="edition-header">
              <h2 className="edition-label">
                <Sparkles />
                {uiText('brief_issue')}
              </h2>
              {meta && <span className="edition-meta">{meta}</span>}
            </div>
            {children}
          </>
        ) : (
          <Headline source={source} hideFeed={hideFeed} {...actions} />
        )}
      </div>
    </section>
  )
}

export function ReadingPick({
  source,
  reason,
  score,
  read,
  index,
  images,
  hideFeed = false,
  open,
  busy,
}: Pick & Actions & { index: number; images: boolean; hideFeed?: boolean }) {
  const uiText = useUI()
  const article = usePreview(source)
  const [failed, setFailed] = useState('')
  const url = images && article?.cover?.url
  const excerpt = reason || article?.summary
  const bylineMeta = hideFeed ? formatShortDate(source.date) : source.feed
  return (
    <Button
      variant="ghost"
      className="edition-pick"
      data-read={read || undefined}
      data-article-trigger={source.id}
      disabled={busy}
      onClick={() => open(source.id)}
    >
      {url && url.startsWith('/media/') && failed !== url && (
        <span className="edition-cover">
          <img src={url} loading="lazy" onError={() => setFailed(url)} alt="" />
        </span>
      )}
      <span className="edition-byline">
        {score != null ? (
          <span className="brief-score shrink-0" aria-label={uiText('brief_featured', { score: String(score) })}>
            ★ {score}
          </span>
        ) : (
          <span className="edition-index">0{index + 1}</span>
        )}
        {bylineMeta && (
          <span className={hideFeed ? 'min-w-0 truncate tabular-nums' : 'min-w-0 truncate'}>{bylineMeta}</span>
        )}
        {read && (
          <span className="ml-auto shrink-0 whitespace-nowrap rounded-full bg-muted px-1.5 py-0.5 text-[11px] leading-none text-muted-foreground">
            {uiText('article_read')}
          </span>
        )}
      </span>
      <span className="line-clamp-2 text-[14px] leading-snug font-semibold text-balance wrap-anywhere">
        {source.title || source.feed}
      </span>
      {excerpt && excerpt !== source.title && (
        <span className="line-clamp-3 text-[13px] leading-relaxed font-normal text-muted-foreground wrap-anywhere">
          {excerpt}
        </span>
      )}
    </Button>
  )
}

const dayMs = 86_400_000

// 只展示本期样本覆盖的日期，长区间按相同天数合并，避免把未采集的日期显示成零。
export function publicationBuckets(sources: OverviewSource[]) {
  const dated = sources
    .map((source) => ({ source, time: Date.parse(source.date) }))
    .filter((row) => Number.isFinite(row.time))
  if (!dated.length) return []
  const first = Math.min(...dated.map((row) => row.time))
  const days = 1 + (Math.max(...dated.map((row) => row.time)) - first) / dayMs
  const step = Math.ceil(days / 14)
  const label = (day: number) => new Date(first + day * dayMs).toISOString().slice(5, 10).replace('-', '/')
  return Array.from({ length: Math.ceil(days / step) }, (_, index) => {
    const start = index * step
    const end = Math.min(start + step, days) - 1
    const items = dated.filter(({ time }) => time >= first + start * dayMs && time <= first + end * dayMs)
    return {
      label: label(start),
      title: start === end ? label(start) : label(start) + '–' + label(end),
      items: items.map((i) => i.source),
    }
  })
}

export function PublicationChart({
  sources,
  onFilter,
  selectedLabel,
  ...actions
}: ChartActions & { sources: OverviewSource[] }) {
  const uiText = useUI()
  const [selected, setSelected] = useState('')
  const buckets = publicationBuckets(sources)
  if (buckets.length < 2) return null
  const peak = Math.max(...buckets.map((b) => b.items.length))
  const current = buckets.find((b) => b.title === selected)
  return (
    <section className="brief-card">
      <h2 className="brief-heading">
        <ChartNoAxesColumn />
        {uiText('brief_distribution')}
      </h2>
      <div className="mt-3 flex gap-1">
        {buckets.map(({ title, items }) => {
          const label = title + ' · ' + uiText('brief_count', { n: String(items.length) })
          return (
            <SimpleTooltip key={title} content={label}>
              <Button
                variant="ghost"
                className="edition-bar"
                aria-label={label}
                disabled={!items.length}
                aria-pressed={onFilter ? selectedLabel === title : undefined}
                aria-expanded={onFilter ? undefined : selected === title}
                onClick={() => (onFilter ? onFilter(title, items) : setSelected(selected === title ? '' : title))}
              >
                <span className="text-[11px] tabular-nums">{items.length || ''}</span>
                <span style={{ height: Math.max(2, (items.length / peak) * 48) }} />
              </Button>
            </SimpleTooltip>
          )
        })}
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-muted-foreground tabular-nums">
        <span>{buckets[0].label}</span>
        <span>{buckets.at(-1)?.title.split('–').at(-1)}</span>
      </div>
      {current && (
        <div className="mt-3 divide-y">
          {current.items.map((source) => (
            <SourceLink key={source.id} source={source} {...actions} />
          ))}
        </div>
      )}
    </section>
  )
}

export function Sources({
  sources,
  onFilter,
  selectedLabel,
  ...actions
}: ChartActions & { sources: OverviewSource[] }) {
  const uiText = useUI()
  const [expanded, setExpanded] = useState<string>()
  const [all, setAll] = useState(false)
  const groups = new Map<string, OverviewSource[]>()
  for (const source of sources) {
    const feed = source.feed || ''
    if (!groups.has(feed)) groups.set(feed, [])
    groups.get(feed)?.push(source)
  }
  const rows = Array.from(groups).sort((a, b) => b[1].length - a[1].length)
  return (
    <section className="brief-card">
      <h2 className="brief-heading mb-2">
        <Radio />
        {uiText('brief_spread')}
      </h2>
      {rows.slice(0, all ? rows.length : 5).map(([feed, list]) => (
        <div key={feed}>
          <Button
            variant="ghost"
            aria-label={(feed || uiText('brief_unknown')) + ' · ' + uiText('brief_count', { n: String(list.length) })}
            aria-pressed={onFilter ? selectedLabel === feed : undefined}
            aria-expanded={onFilter ? undefined : expanded === feed}
            className="my-1 h-auto w-full flex-col items-stretch gap-2 px-1.5 py-2 text-[13px] font-normal"
            onClick={() => (onFilter ? onFilter(feed, list) : setExpanded(expanded === feed ? undefined : feed))}
          >
            <span className="flex items-center gap-2">
              <span className="truncate">{feed || uiText('brief_unknown')}</span>
              <span className="ml-auto text-muted-foreground tabular-nums">{list.length}</span>
              {!onFilter && <ChevronDown className={expanded === feed ? 'size-3 rotate-180' : 'size-3'} />}
            </span>
            <span className="h-1 rounded-full bg-muted">
              <span
                className="block h-full rounded-full bg-[var(--brief-ink)] opacity-60"
                style={{ width: (list.length / sources.length) * 100 + '%' }}
              />
            </span>
          </Button>
          {expanded === feed && list.map((source) => <SourceLink key={source.id} source={source} {...actions} />)}
        </div>
      ))}
      {rows.length > 5 && (
        <Button size="sm" variant="ghost" onClick={() => setAll(!all)}>
          {all ? uiText('inbox_collapse') : uiText('brief_sources', { n: String(rows.length) })}
        </Button>
      )}
    </section>
  )
}
