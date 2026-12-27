import { useUI } from '@/i18n'
import { useId, useState } from 'react'
import { ChevronDown, Files, FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import type { OverviewSource } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articlesummary/models'

type Links = { open: (id: string) => void; busy: boolean }

export function SourceLink({
  source,
  open,
  busy,
  reason,
  layout = 'card',
  hideFeed = false,
}: Links & {
  source: OverviewSource
  reason?: string
  layout?: 'card' | 'row'
  hideFeed?: boolean
}) {
  const dateText = source.date.slice(5).replace('-', '/')
  const titleText = source.title || source.feed
  if (layout === 'row' && !reason) {
    return (
      <Button
        variant="ghost"
        data-article-trigger={source.id}
        disabled={busy}
        onClick={() => open(source.id)}
        className="brief-link-row -mx-2 flex h-auto w-[calc(100%+1rem)] items-center justify-between gap-3 px-2 py-2.5 text-left font-normal"
      >
        <span className="min-w-0 flex-1 truncate text-[14px] font-medium" title={titleText}>
          {titleText}
        </span>
        <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground tabular-nums">
          {!hideFeed && <span className="max-w-36 truncate">{source.feed}</span>}
          <time dateTime={source.date}>{dateText}</time>
        </span>
      </Button>
    )
  }
  return (
    <Button
      variant="ghost"
      data-article-trigger={source.id}
      disabled={busy}
      onClick={() => open(source.id)}
      className="brief-link -mx-2 flex h-auto w-[calc(100%+1rem)] flex-col items-stretch gap-1 px-2 py-2 text-left whitespace-normal"
    >
      <span className="flex min-w-0 items-center gap-2 text-xs font-normal text-muted-foreground">
        {!hideFeed && <span className="truncate">{source.feed}</span>}
        <time className={hideFeed ? 'shrink-0 tabular-nums' : 'ml-auto shrink-0 tabular-nums'} dateTime={source.date}>
          {dateText}
        </time>
      </span>
      <span className="line-clamp-2 text-[13px] leading-snug font-medium wrap-anywhere">{titleText}</span>
      {reason && (
        <span className="text-[12px] leading-relaxed font-normal text-muted-foreground wrap-anywhere">{reason}</span>
      )}
    </Button>
  )
}

export function Story({ text, refs, open, busy }: Links & { text: string; refs: OverviewSource[] }) {
  const uiText = useUI()
  const [expanded, setExpanded] = useState(false)
  const id = useId()
  if (!text) return null
  const feedCount = new Set(refs.map((item) => item.feed).filter(Boolean)).size
  return (
    <div className="min-w-0">
      <p className="brief-copy whitespace-pre-line wrap-anywhere">{text}</p>
      {refs.length === 1 && (
        <SimpleTooltip content={refs[0].title || refs[0].feed}>
          <Button
            size="xs"
            variant="ghost"
            data-article-trigger={refs[0].id}
            disabled={busy}
            className="brief-reference -ml-1.5 mt-1.5 max-w-full gap-1.5 px-1.5 font-normal text-muted-foreground hover:text-foreground"
            onClick={() => open(refs[0].id)}
          >
            <FileText className="size-3.5 shrink-0" />
            <span className="max-w-[45%] truncate">{refs[0].feed}</span>{' '}
            {refs[0].title && (
              <span className="truncate opacity-80">
                <span className="brief-separator">· </span>
                {refs[0].title}
              </span>
            )}
          </Button>
        </SimpleTooltip>
      )}
      {refs.length > 1 && (
        <>
          <Button
            size="xs"
            variant="ghost"
            className="brief-reference -ml-1.5 mt-1.5 max-w-full gap-1.5 px-1.5 font-normal text-muted-foreground"
            aria-expanded={expanded}
            aria-controls={id}
            onClick={() => setExpanded(!expanded)}
          >
            <Files />
            <span className="truncate">
              {refs[0].feed}
              {feedCount > 1 ? ' ' + uiText('brief_others') : ''}
            </span>{' '}
            <span className="shrink-0">· {uiText('day_articles', { n: String(refs.length) })}</span>
            <ChevronDown className={expanded ? 'rotate-180' : ''} />
          </Button>
          <div
            id={id}
            hidden={!expanded}
            className="brief-references mt-2 divide-y divide-border/50 rounded-lg bg-muted/50 px-3"
          >
            {expanded && refs.map((source) => <SourceLink key={source.id} source={source} open={open} busy={busy} />)}
          </div>
        </>
      )}
    </div>
  )
}
