import { useId, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ChartNoAxesColumn, ArrowUpRight, ChevronDown, Newspaper, Radio, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { libraryAPI } from '@/lib/library-api'
import { SourceLink } from './OverviewStory'
import type { OverviewSource } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articlesummary/models'

type Actions = { open: (id: string) => void; busy: boolean }
type Pick = { source: OverviewSource; reason?: string }

// 装饰图与报道内容分离，使用主题颜色，不请求外部图片。
function Landscape() {
  const id = useId()
  return <svg aria-hidden="true" className="edition-landscape" viewBox="0 0 540 220" preserveAspectRatio="xMaxYMax slice">
    <defs>
      <linearGradient id={id + 'sky'} x2="0" y2="1">
        <stop stopColor="var(--sky)"/><stop offset=".63" stopColor="var(--horizon)"/>
      </linearGradient>
      <filter id={id + 'grain'}><feTurbulence baseFrequency=".64" numOctaves="3" stitchTiles="stitch"/></filter>
    </defs>
    <path fill={'url(#' + id + 'sky)'} d="M0 0H540V220H0Z"/>
    <circle cx="410" cy="83" r="36" fill="var(--sun)"/>
    <g fill="var(--ridge)">
      <path opacity=".22" d="M0 138L78 110 117 119 168 90 179 96 211 84 225 89 253 74 268 80 274 77 322 100 370 110 447 91 474 97 540 65V220H0Z"/>
      <path opacity=".33" d="M0 124L130 90 167 117 198 108 245 123 271 119 330 141 356 127 390 128 421 112 444 106 478 83 490 87 540 69V220H0Z"/>
      <path opacity=".48" d="M0 90L83 114 124 110 170 131 211 124 255 135 270 134 303 146 353 157 373 176 540 197V220H0Z"/>
      <path opacity=".66" d="M186 220L302 185 323 170 363 159 383 145 427 134 449 122 460 123 502 104 526 101 540 95V220Z"/>
      <path d="M0 143Q144 135 226 176L258 181 314 202 372 219 417 220H0ZM327 220L396 193 409 184 452 177 479 161 512 155 540 140V220Z"/>
    </g>
    <g fill="none" stroke="var(--ridge)" strokeWidth="1.4" strokeLinecap="round">
      <path d="M309 57q5 -1 8 3 2 -5 7 -6M335 44q3 0 5 2 2 -3 5 -4M342 68q3 -1 6 2 1 -3 4 -4"/>
    </g>
    <path filter={'url(#' + id + 'grain)'} opacity=".19" d="M0 0H540V220H0Z"/>
  </svg>
}

function usePreview(source: OverviewSource) {
  return useQuery({
    queryKey: ['brief-preview', source.id, source.title],
    queryFn: () => libraryAPI.article(source.id),
    staleTime: 60000, retry: false, gcTime: 60000,
  }).data
}

function Headline({ source, open, busy }: Actions & { source: OverviewSource }) {
  const article = usePreview(source)
  return <>
    <div className="edition-label"><Newspaper/>最新发布<span>·</span><span className="truncate">{source.feed}</span></div>
    <h2 className="line-clamp-3 text-xl leading-snug font-semibold text-balance">{source.title || source.feed}</h2>
    {article?.summary && article.summary !== source.title && <p className="mt-2 line-clamp-2 text-sm leading-relaxed">{article.summary}</p>}
    <Button variant="ghost" size="sm" className="-ml-2 mt-3" onClick={() => open(source.id)} disabled={busy}>阅读原文<ArrowUpRight/></Button>
  </>
}

export function EditionLead({ source, children, ...actions }: Actions & { source: OverviewSource; children?: React.ReactNode }) {
  return <section className="edition-lead">
    <Landscape/>
    <div className="edition-content">
      {children ? <><h2 className="edition-label"><Sparkles/>本期简报</h2>{children}</>
        : <Headline source={source} {...actions}/>}
    </div>
  </section>
}

export function ReadingPick({ source, reason, index, images, open, busy }: Pick & Actions & { index: number; images: boolean }) {
  const article = usePreview(source)
  const [failed, setFailed] = useState('')
  const url = images && article?.cover?.url
  const excerpt = reason || article?.summary
  return <Button variant="ghost" className="edition-pick" disabled={busy} onClick={() => open(source.id)}>
    {url && url.startsWith('/media/') && failed !== url && <img src={url} loading="lazy" onError={() => setFailed(url)} alt=""/>}
    <span className="edition-byline">
      <span className="edition-index">0{index + 1}</span>
      <span className="truncate">{source.feed}</span>
      <ArrowUpRight className="ml-auto size-3.5 shrink-0"/>
    </span>
    <span className="line-clamp-3 text-[15px] leading-relaxed font-semibold text-balance wrap-anywhere">{source.title || source.feed}</span>
    {excerpt && excerpt !== source.title && <span className="line-clamp-2 text-[13px] leading-relaxed font-normal text-muted-foreground wrap-anywhere">{excerpt}</span>}
  </Button>
}

const dayMs = 86_400_000

// 只展示本期样本覆盖的日期，长区间按相同天数合并，避免把未采集的日期显示成零。
export function publicationBuckets(sources: OverviewSource[]) {
  const dated = sources.map(source => ({ source, time: Date.parse(source.date) })).filter(row => Number.isFinite(row.time))
  if (!dated.length) return []
  const first = Math.min(...dated.map(row => row.time))
  const days = 1 + (Math.max(...dated.map(row => row.time)) - first) / dayMs
  const step = Math.ceil(days / 14)
  const label = (day: number) => new Date(first + day * dayMs).toISOString().slice(5, 10).replace('-', '/')
  return Array.from({ length: Math.ceil(days / step) }, (_, index) => {
    const start = index * step
    const end = Math.min(start + step, days) - 1
    const items = dated.filter(({ time }) => time >= first + start * dayMs && time <= first + end * dayMs)
    return { label: label(start), title: start === end ? label(start) : label(start) + '–' + label(end), items: items.map(i => i.source) }
  })
}

export function PublicationChart({ sources, ...actions }: Actions & { sources: OverviewSource[] }) {
  const [selected, setSelected] = useState('')
  const buckets = publicationBuckets(sources)
  if (buckets.length < 2) return null
  const peak = Math.max(...buckets.map(b => b.items.length))
  const current = buckets.find(b => b.title === selected)
  return <section>
    <h2 className="brief-heading"><ChartNoAxesColumn/>发文分布</h2>
    <div className="mt-3 flex gap-1">
      {buckets.map(({ title, items }) => {
        const label = title + ' · ' + items.length + ' 篇'
        return <Button key={title} variant="ghost" className="edition-bar" title={label} aria-label={label}
          disabled={!items.length} aria-expanded={selected === title} onClick={() => setSelected(selected === title ? '' : title)}>
          <span className="text-[11px] tabular-nums">{items.length || ''}</span>
          <span style={{ height: Math.max(2, items.length / peak * 48) }}/>
        </Button>
      })}
    </div>
    <div className="mt-1 flex justify-between text-[11px] text-muted-foreground tabular-nums">
      <span>{buckets[0].label}</span><span>{buckets.at(-1)?.title.split('–').at(-1)}</span>
    </div>
    {current && <div className="mt-3 divide-y">{current.items.map(source => <SourceLink key={source.id} source={source} {...actions}/>)}</div>}
  </section>
}

export function Sources({ sources, ...actions }: Actions & { sources: OverviewSource[] }) {
  const [expanded, setExpanded] = useState<string>()
  const [all, setAll] = useState(false)
  const groups = new Map<string, OverviewSource[]>()
  for (const source of sources) {
    const feed = source.feed || '未知来源'
    if (!groups.has(feed)) groups.set(feed, [])
    groups.get(feed)?.push(source)
  }
  const rows = Array.from(groups).sort((a, b) => b[1].length - a[1].length)
  return <section>
    <h2 className="brief-heading mb-3"><Radio/>来源分布</h2>
    {rows.slice(0, all ? rows.length : 5).map(([feed, list]) => <div key={feed}>
      <Button variant="ghost" aria-label={feed + ' · ' + list.length + ' 篇'} aria-expanded={expanded === feed}
        className="my-1 h-auto w-full flex-col items-stretch gap-2 px-1.5 py-2 text-[13px] font-normal"
        onClick={() => setExpanded(expanded === feed ? undefined : feed)}>
        <span className="flex items-center gap-2">
          <span className="truncate">{feed}</span>
          <span className="ml-auto text-muted-foreground tabular-nums">{list.length}</span>
          <ChevronDown className={expanded === feed ? 'size-3 rotate-180' : 'size-3'}/>
        </span>
        <span className="h-1 rounded-full bg-muted">
          <span className="block h-full rounded-full bg-[var(--brief-ink)] opacity-60" style={{ width: list.length / sources.length * 100 + '%' }}/>
        </span>
      </Button>
      {expanded === feed && list.map(source => <SourceLink key={source.id} source={source} {...actions}/>)}
    </div>)}
    {rows.length > 5 && <Button size="sm" variant="ghost" onClick={() => setAll(!all)}>{all ? '收起' : '全部 ' + rows.length + ' 个来源'}</Button>}
  </section>
}
