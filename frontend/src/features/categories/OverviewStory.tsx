import { useId, useState } from 'react'
import { ArrowUpRight, ChevronDown, Files } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { OverviewSource } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articlesummary/models'

type Links = { open: (id: string) => void; busy: boolean }

export function SourceLink({ source, open, busy, reason }: Links & { source: OverviewSource; reason?: string }) {
  return <Button variant="ghost" disabled={busy} onClick={() => open(source.id)}
    className="brief-link group -mx-2 grid h-auto w-[calc(100%+1rem)] grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-1.5 px-2 py-2.5 text-left whitespace-normal">
    <span className="col-span-2 flex min-w-0 items-center gap-2 text-xs font-normal text-muted-foreground">
      <span className="truncate">{source.feed}</span>
      <time className="shrink-0 tabular-nums" dateTime={source.date}>{source.date.slice(5).replace('-', '/')}</time>
    </span>
    <span className="line-clamp-3 leading-relaxed wrap-anywhere">{source.title || source.feed}</span>
    <ArrowUpRight className="size-3.5 text-muted-foreground opacity-50 group-hover:opacity-100"/>
    {reason && <span className="col-span-2 text-[13px] leading-relaxed font-normal text-muted-foreground wrap-anywhere">{reason}</span>}
  </Button>
}

export function Story({ text, refs, open, busy }: Links & { text: string; refs: OverviewSource[] }) {
  const [expanded, setExpanded] = useState(false)
  const id = useId()
  if (!text) return null
  return <div className="min-w-0">
    <p className="brief-copy whitespace-pre-line wrap-anywhere">{text}</p>
    {refs.length > 0 && <>
      <Button size="xs" variant="ghost" className="-ml-1.5 mt-1.5 max-w-full gap-1.5 px-1.5 font-normal text-muted-foreground"
        aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(!expanded)}>
        <Files/><span className="truncate">{refs[0].feed}</span>
        <span className="shrink-0">{refs.length > 1 ? '等 ' : ''}{refs.length} 篇来源</span>
        <ChevronDown className={expanded ? 'rotate-180' : ''}/>
      </Button>
      <div id={id} hidden={!expanded} className="mt-2 divide-y rounded-lg bg-muted/50 px-3">
        {expanded && refs.map(source => <SourceLink key={source.id} source={source} open={open} busy={busy}/>)}
      </div>
    </>}
  </div>
}
