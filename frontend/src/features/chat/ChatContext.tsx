import { useLocale, useUI } from '@/i18n'
import { Switch } from '@/components/ui/switch'
import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { chatContextKey } from './useChatMessages'
import { Textarea } from '@/components/ui/textarea'
import { ContextStatus, GenerateContextSummary, PinContextArticle, SaveContext, SetAutomaticCompaction } from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/api'

export function ChatContext({ id, modelId, modelRevision, disabled, attachments, open, onOpenChange }: {
  id: string; modelId: string; modelRevision: number; disabled: boolean; attachments: { id: string; title: string }[]; open: boolean; onOpenChange: (open: boolean) => void
}) {
  const uiText = useUI()
  const locale = useLocale()
  const formatPercent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 })
  const cache = useQueryClient()
  const [preview, setPreview] = useState(false)
  const [summary, setSummary] = useState<string>()
  const summaryRequest = useRef(0)
  const key = [...chatContextKey(id), modelId, modelRevision]
  const state = useQuery({ queryKey: key, queryFn: () => ContextStatus(id, modelId), retry: false })
  const save = useMutation({
    mutationFn: (restore: boolean) => Promise.resolve(SaveContext(id, summary ?? state.data?.summary ?? '', restore)),
    onSuccess: async () => { await cache.invalidateQueries({ queryKey: key }); setSummary(undefined) },
  })
  const summarize = useMutation<string, Error, number>({
    mutationFn: () => Promise.resolve(GenerateContextSummary(id, modelId)),
    onSuccess: (value, request) => {
      if (request === summaryRequest.current) setSummary(value)
    },
  })
  const pin = useMutation({
    mutationFn: ({ article, pinned }: { article: string; pinned: boolean }) => Promise.resolve(PinContextArticle(id, article, pinned)),
    onSuccess: () => cache.invalidateQueries({ queryKey: key }),
  })
  const automatic = useMutation({
    mutationFn: (enabled: boolean) => Promise.resolve(SetAutomaticCompaction(id, enabled)),
    onSuccess: () => cache.invalidateQueries({ queryKey: key }),
  })
  const pins = state.data?.pins ?? []
  const ratio = state.data && state.data.budget.inputLimit > 0
    ? state.data.used / state.data.budget.inputLimit : undefined
  const percent = ratio === undefined ? undefined : ratio > 0 && ratio < 0.001 ? `<${formatPercent.format(0.001)}` : formatPercent.format(ratio)
  return (
    <Dialog open={open} onOpenChange={next => {
      onOpenChange(next)
      setPreview(false)
      setSummary(undefined)
      summaryRequest.current++
      summarize.reset()
    }}>
      <HoverCard open={preview && !open} onOpenChange={setPreview} openDelay={250}>
        <HoverCardTrigger asChild>
          <DialogTrigger asChild>
            <Button type="button" size="icon-sm" variant="ghost" aria-label={uiText('chatPref_context')}
              aria-description={percent ? uiText('context_percent', { n: percent }) : undefined}>
              <svg viewBox="0 0 24 24" fill="none" strokeWidth="3" aria-hidden="true">
                <circle cx="12" cy="12" r="9" className="stroke-muted-foreground/25" />
                {ratio !== undefined && ratio > 0 && <circle cx="12" cy="12" r="9" pathLength="100"
                  transform="rotate(-90 12 12)" strokeLinecap="round" className="stroke-muted-foreground"
                  strokeDasharray={`${Math.min(ratio, 1) * 100} 100`} />}
              </svg>
            </Button>
          </DialogTrigger>
        </HoverCardTrigger>
        <HoverCardContent side="top" sideOffset={8} className="w-auto min-w-48">
          {state.data && percent ? <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1">
            <dt className="font-medium">{uiText('context_usage')}</dt><dd className="text-right tabular-nums">{percent}</dd>
            <dt className="text-muted-foreground">{uiText('context_used')}</dt>
            <dd className="text-right tabular-nums">{state.data.used.toLocaleString(locale)} / {state.data.budget.inputLimit.toLocaleString(locale)}</dd>
            <dt className="text-muted-foreground">{uiText('context_window')}</dt><dd className="text-right tabular-nums">{state.data.budget.context.toLocaleString(locale)}</dd>
          </dl> : <p className="text-muted-foreground">{state.isPending ? uiText('context_loading') : uiText('context_unavailable')}</p>}
        </HoverCardContent>
      </HoverCard>
      <DialogContent>
        <DialogHeader><DialogTitle>{uiText('chatPref_context')}</DialogTitle>
          <DialogDescription>{uiText('context_hint')}</DialogDescription></DialogHeader>
        <DialogBody className="flex flex-col gap-3">
        {state.isPending && <p role="status" className="text-sm text-muted-foreground">{uiText('context_loading')}</p>}
        {state.isError && <p role="alert" className="text-sm text-destructive">{uiText('context_failed')}</p>}
        {state.data && <>
          <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted-foreground">{uiText(state.data.budget.estimated ? 'context_estimate' : 'context_window')}</dt><dd className="text-right tabular-nums">{state.data.budget.context.toLocaleString(locale)}</dd>
            <dt className="text-muted-foreground">{uiText('context_input')}</dt><dd className="text-right tabular-nums">{state.data.budget.inputLimit.toLocaleString(locale)}</dd>
            <dt className="text-muted-foreground">{uiText('context_output')}</dt><dd className="text-right tabular-nums">{state.data.budget.outputReserve.toLocaleString(locale)}</dd>
            <dt className="text-muted-foreground">{uiText('context_history')}</dt><dd className="text-right tabular-nums">{state.data.used.toLocaleString(locale)}</dd>
            <dt className="text-muted-foreground">{uiText('context_turns')}</dt><dd className="text-right tabular-nums">{state.data.history.toLocaleString(locale)}</dd>
            {state.data.lastInput > 0 && <><dt className="text-muted-foreground" title={state.data.lastModel}>{uiText('context_tokens')}</dt><dd className="text-right tabular-nums">{state.data.lastInput.toLocaleString(locale)}</dd></>}
          </dl>
          {id && <>
            <div className="flex items-center gap-2 text-sm">
              <Switch id="chat-context-auto" checked={state.data.autoCompact} disabled={disabled || automatic.isPending} onCheckedChange={value => automatic.mutate(value)} />
              <label htmlFor="chat-context-auto">{uiText('context_auto')}</label>
            </div>
            {pins.length > 0 && <div className="space-y-1">
              <h3 className="text-sm font-medium">{uiText('context_pinned')}</h3>
              {pins.map(article => <div key={article.id} className="flex items-center gap-2 text-sm">
                <span className="mr-auto truncate" title={article.title}>{article.title}</span>
                <Button size="sm" variant="ghost" aria-label={uiText('context_unpin', { name: article.title })} disabled={disabled || pin.isPending}
                  onClick={() => pin.mutate({ article: article.id, pinned: false })}>{uiText('context_remove')}</Button>
              </div>)}
            </div>}
            {attachments.filter(article => !pins.some(item => item.id === article.id)).map(article => <div key={article.id} className="flex items-center gap-2 text-sm">
              <span className="mr-auto truncate" title={article.title}>{article.title}</span>
              <Button size="sm" variant="outline" aria-label={uiText('context_pin', { name: article.title })} disabled={disabled || pin.isPending || pins.length >= 3}
                onClick={() => pin.mutate({ article: article.id, pinned: true })}>{uiText('context_pinSummary')}</Button>
            </div>)}
            <label htmlFor="chat-context-summary" className="text-sm">{uiText('context_keep')}</label>
            <Textarea id="chat-context-summary" rows={4} className="field-sizing-fixed max-h-[28dvh] overflow-y-auto"
              disabled={summarize.isPending || save.isPending} value={summary ?? state.data.summary} onChange={event => setSummary(event.target.value)} />
          </>}
          {automatic.isError && <p role="alert" className="text-sm text-destructive">{uiText('context_autoError')}</p>}
          {pin.isError && <p role="alert" className="text-sm text-destructive">{uiText('context_pinError')}</p>}
          {summarize.isError && <p role="alert" className="text-sm text-destructive">
            {summarize.error?.message.includes('ContextSummaryInvalid')
              ? uiText('context_invalid')
              : summarize.error?.message.includes('ContextWindowExceeded')
                ? uiText('context_over')
                : uiText('context_manual')}
          </p>}
          {save.isError && <p role="alert" className="text-sm text-destructive">
            {save.error?.message.includes('ContextSummaryInvalid') ? uiText('context_tags') : uiText('context_saveError')}
          </p>}
        </>}
        </DialogBody>
        {state.data && id && <DialogFooter className="flex-wrap">
          <SimpleTooltip content={uiText('context_cost')}>
            <Button variant="outline" disabled={disabled || save.isPending || summarize.isPending || !state.data.history}
              onClick={() => summarize.mutate(++summaryRequest.current)}>
              {summarize.isPending ? uiText('context_working') : uiText('context_generate')}
            </Button>
          </SimpleTooltip>
          {state.data.contextAfter > 0 && <Button variant="outline" disabled={disabled || save.isPending} onClick={() => save.mutate(true)}>{uiText('context_restore')}</Button>}
          <Button variant="destructive" disabled={disabled || save.isPending || summarize.isPending} onClick={() => save.mutate(false)}>{uiText('context_reset')}</Button>
        </DialogFooter>}
      </DialogContent>
    </Dialog>
  )
}
