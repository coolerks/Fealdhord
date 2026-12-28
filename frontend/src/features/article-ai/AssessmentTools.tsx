import { useLocale, useUI } from '@/i18n'
import { useEffect, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { dimensionLabels, trialScore } from './ScoringEditor'
import { SearchableSelect } from '@/components/ui/searchable-select'

import { AssessmentOverview, SaveFeedback, TrialAssessment } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articleai/api'
import type { Evidence, Filter, Item, Rules } from '../../../bindings/github.com/coolerks/Fealdhord/internal/assessment/models'
import { articleAIErrorMessage } from './settings-query'

const key = ['article-ai', 'assessment']

export function ScoreDetails({ values, evidence }: { values?: number[] | null, evidence?: Evidence | null }) {
  const uiText = useUI()
  const locale = useLocale()
  if (values?.length !== 5) return null
  const dimensions = evidence ? dimensionLabels(uiText) : [uiText('scoreUI_personal'), uiText('scoreUI_quality'), uiText('scoreUI_practicalValue'), uiText('scoreUI_importance'), uiText('scoreUI_longTerm')]
  const sufficiency: Record<string, string> = {
    充分: uiText('trialUI_full'), 部分充分: uiText('trialUI_partial'),
    不足: uiText('trialUI_short'), 无效: uiText('trialUI_invalid'),
  }
  const flags: Record<string, string> = {
    广告: uiText('trialUI_ad'), 垃圾: uiText('trialUI_spam'), 明确排除: uiText('trialUI_explicit'),
    标题党: uiText('trialUI_clickbait'), 营销: uiText('trialUI_marketing'), 拼凑: uiText('trialUI_compilation'),
    夸大: uiText('trialUI_exaggerated'), 简单转载: uiText('trialUI_repost'),
  }
  const flag = evidence && evidence.flag !== '无' ? flags[evidence.flag] ?? evidence.flag : ''
  return <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs tabular-nums text-muted-foreground">
    {evidence ? <span>{evidence.kind} · {sufficiency[evidence.sufficiency] ?? evidence.sufficiency}
      {flag && <> · {evidence.ceiling ? uiText('trialUI_cap', { flag, n: evidence.ceiling.toLocaleString(locale) }) : uiText('trialUI_excluded', { flag })}</>}
    </span> : <span>{uiText('trialUI_legacy')}</span>}
    {dimensions.map((name, i) => <span key={name}>{name} {Math.round(values[i] * 100).toLocaleString(locale)}</span>)}
  </div>
}

export function Feedback({ item, target }: { item: Item, target: string }) {
  const uiText = useUI()
  const client = useQueryClient()
  const [open, setOpen] = useState(false)
  const vote = useMutation({
    mutationFn: (v: number) => SaveFeedback(item.id, target, v),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: key }); setOpen(false) },
  })
  const labels = target ? [uiText('trialUI_fits'), uiText('trialUI_wrong')] : [uiText('trialUI_recommend'), uiText('trialUI_uninterested')]
  return <div className="space-y-1">
    <Button variant="ghost" size="xs" aria-expanded={open} onClick={() => setOpen(!open)}>{item.feedback ? labels[item.feedback > 0 ? 0 : 1] : uiText('trialUI_feedback')}</Button>
    {open && <>
      <p className="text-xs text-muted-foreground">{uiText('trialUI_privacy')}</p>
      <div className="flex gap-1">{[1, -1, 0].map((v, i) => <Button key={v} size="xs" variant="outline" disabled={vote.isPending || (item.feedback ?? 0) === v} onClick={() => vote.mutate(v)}>{labels[i] ?? uiText('trialUI_withdraw')}</Button>)}</div>
      {vote.error && <p role="alert">{articleAIErrorMessage(vote.error)}</p>}
    </>}
  </div>
}

type Comparison = { evidence?: Evidence | null, title: string, before: string, after: string, reason?: string, dimensions?: number[] | null }

export function TrialDialog({ filter, rules, available }: { filter: Filter, rules: Rules, available: number }) {
  const uiText = useUI()
  const locale = useLocale()
  const [size, setSize] = useState('10')
  const [rows, setRows] = useState<Comparison[]>([])
  const [error, setError] = useState('')
  const [running, setRunning] = useState(false)
  const active = useRef<AbortController | null>(null)
  useEffect(() => () => active.current?.abort(), [])
  const count = Math.min(available, Number(size))
  const featured = filter.task === 'featured'
  async function run() {
    const controller = new AbortController()
    active.current = controller
    const signal = controller.signal
    setRunning(true)
    setRows([])
    setError('')
    try {
      const items: Item[] = []
      for (let offset = 0; offset < count; offset += 30) {
        const page = await AssessmentOverview({ ...filter, offset })
        if (signal.aborted) return
        items.push(...(page.items ?? []))
      }
      for (const item of items.slice(0, count)) {
        if (signal.aborted) break
        const before = item.evaluated ? (featured ? uiText('trialUI_points', { n: item.score.toLocaleString(locale) }) : item.categories || uiText('trialUI_noActive')) : uiText('trialUI_unevaluated')
        const request = TrialAssessment(item.id, filter.task, filter.target ?? '')
        const cancel = () => { void request.cancel() }
        signal.addEventListener('abort', cancel)
        try {
          const result = await request
          if (signal.aborted) break
          const score = trialScore(result.dimensions ?? [], rules, result.evidence)
          const matches = result.matches ?? []
          const categories = matches.filter(m => m.confidence >= (rules.categories?.find(r => r.id === m.id)?.threshold ?? 0.7))
          const after = featured ? uiText('trialUI_points', { n: Math.round(score ?? 0).toLocaleString(locale) }) : new Intl.ListFormat(locale, { type: 'unit' }).format(categories.map(m => m.name)) || uiText('trialUI_noCandidate')
          const reason = featured ? result.scores.reason : matches.map(m => m.name + ' ' + m.confidence.toLocaleString(locale, { style: 'percent' }) + ' ' + m.reason).join(' · ')
          setRows(prev => [...prev, { title: item.title, before, after, reason, evidence: result.evidence, dimensions: result.dimensions }])
        } finally { signal.removeEventListener('abort', cancel) }
      }
    } catch (cause) {
      if (!signal.aborted) setError(articleAIErrorMessage(cause))
    } finally { setRunning(false) }
  }
  return <DialogContent aria-describedby={undefined} className="sm:max-w-xl">
    <DialogHeader><DialogTitle>{uiText('trialUI_batch')} · {featured ? uiText('articleConfig_featured') : uiText('articleConfig_classification')}</DialogTitle></DialogHeader>
    <DialogBody className="space-y-3 text-sm">
      <SearchableSelect label={uiText('trialUI_size')} value={size} disabled={running} options={['5', '10', '20', '50'].map(value => ({ value, label: uiText('trialUI_first', { n: value }) }))} onValueChange={setSize} />
      <p className="text-xs text-muted-foreground">{uiText('trialUI_hint')}</p>
      {rows.map((row, i) => <div key={i} className="space-y-1 border-t pt-2">
        <p>{row.title}</p><p className="font-medium">{row.before} → {row.after}</p>
        <ScoreDetails values={row.dimensions} evidence={row.evidence} /><p className="text-xs text-muted-foreground">{row.reason}</p>
      </div>)}
      {error && <p role="alert">{error}</p>}
    </DialogBody>
    <DialogFooter>{running ? <Button variant="outline" onClick={() => active.current?.abort()}>{uiText('trialUI_stop')} · {rows.length}/{count}</Button> :
      <Button disabled={!count} onClick={() => void run()}>{uiText('trialUI_run', { n: count.toLocaleString(locale) })}</Button>}</DialogFooter>
  </DialogContent>
}
