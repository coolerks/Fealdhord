import { useLocale, useUI } from '@/i18n'
import { useEffect, useState } from 'react'
import { Check, Copy, GitBranch, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { MorphingContent } from '@/components/ui/morphing-state'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { SimpleTooltip, Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { native } from '@/lib/native'
import { notify } from '@/lib/notifications'
import { cn } from '@/lib/utils'
import { formatMessageTime, formatMessageTimeTitle } from './format-time'
import type { Message } from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/models'

export function ReplyActions({ message, branchDisabled, onBranch }: {
  message: Message
  branchDisabled: boolean
  onBranch: () => void
}) {
  const locale = useLocale()
  const t = useUI()
  const numbers = new Intl.NumberFormat(locale)
  const decimals = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 })
  const count = (value?: number | null) => typeof value === 'number' ? numbers.format(value) : undefined
  const formatDuration = (value: number) => t('reply_seconds', {value: decimals.format(value / 1000)})
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 1600)
    return () => window.clearTimeout(timer)
  }, [copied])

  const details = message.details
  const legacySuffix = ' · 工具模式（关闭思考）'
  const legacyToolMode = message.modelName.endsWith(legacySuffix)
  const modelName = legacyToolMode ? message.modelName.slice(0, -legacySuffix.length) : message.modelName
  const firstToken = details?.firstTokenMs
  const speed = details?.outputTokensPerSecond
  const rows: [string, string | undefined][] = [
    [t('reply_duration'), details ? formatDuration(details.durationMs) : undefined],
    [t('reply_first'), typeof firstToken === 'number' ? formatDuration(firstToken) : undefined],
    [t('reply_speed'), typeof speed === 'number' ? `${decimals.format(speed)} token/s` : undefined],
    [t('reply_rounds'), count(details?.rounds)],
    [t('reply_model'), modelName || undefined],
    [t('reply_reasoning'), details?.reasoningEffort || (legacyToolMode ? t('reply_off') : undefined)],
    [t('reply_input'), count(details?.inputTokens)],
    [t('reply_cached'), count(details?.cachedInputTokens)],
    [t('reply_output'), count(details?.outputTokens)],
  ]

  async function copy() {
    try {
      await native.copy(message.text)
      setCopied(true)
      void notify(t('reply_copied'))
    } catch {
      void notify(t('reply_failed'), undefined, true)
    }
  }

  const timeLabel = formatMessageTime(message.createdAt, undefined, locale)
  const timeTitle = formatMessageTimeTitle(message.createdAt, locale)

  return <div className="mt-2 flex items-center gap-1 text-muted-foreground" role="group" aria-label={t('reply_actions')}>
    <Tooltip>
      <TooltipTrigger asChild>
        <Button type="button" variant="ghost" size="icon-xs" aria-label={t('reply_copy')}
          disabled={!message.text} onClick={() => void copy()}>
          <MorphingContent stateKey={copied ? 'copied' : 'copy'}>
            {copied ? <Check className="text-emerald-600 dark:text-emerald-400" /> : <Copy />}
          </MorphingContent>
        </Button>
      </TooltipTrigger>
      <TooltipContent>{copied ? t('reader_copied') : t('menu_copy')}</TooltipContent>
    </Tooltip>
    <Tooltip>
      <TooltipTrigger asChild>
        <Button type="button" variant="ghost" size="icon-xs" aria-label={t('reply_branch')}
          disabled={branchDisabled} onClick={onBranch}>
          <GitBranch />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{t('reply_from')}</TooltipContent>
    </Tooltip>
    <Dialog>
      <Tooltip>
        <TooltipTrigger asChild>
          <DialogTrigger asChild>
            <Button type="button" variant="ghost" size="icon-xs" aria-label={t('reply_view')}>
              <Info />
            </Button>
          </DialogTrigger>
        </TooltipTrigger>
        <TooltipContent>{t('reply_details')}</TooltipContent>
      </Tooltip>
      <DialogContent aria-describedby={undefined} className="max-w-sm">
        <DialogHeader><DialogTitle>{t('reply_title')}</DialogTitle></DialogHeader>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-sm">
          {rows.map(([label, value]) => <div key={label} className="contents">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className={cn('wrap-anywhere text-right tabular-nums', value == null && 'text-muted-foreground')}>{value ?? t('reply_missing')}</dd>
          </div>)}
        </dl>
      </DialogContent>
    </Dialog>
    {timeLabel && <SimpleTooltip content={timeTitle}><time className="ml-1.5 text-xs tabular-nums text-muted-foreground/80">{timeLabel}</time></SimpleTooltip>}
  </div>
}
