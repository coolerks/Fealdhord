import { useLocale, useUI } from '@/i18n'
import { useEffect, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { Progress } from '@/components/ui/progress'
import { ApplyPolicy, DraftPolicy } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articleai/api'
import type { Evidence, Policy, Rules } from '../../../bindings/github.com/coolerks/Fealdhord/internal/assessment/models'
import { articleAIErrorMessage } from './settings-query'

export const dimensionLabels = (uiText: ReturnType<typeof useUI>) => [uiText('scoreUI_personal'), uiText('scoreUI_quality'), uiText('scoreUI_utility'), uiText('scoreUI_importance'), uiText('scoreUI_gain')]

const balancedWeights = [15, 30, 20, 10, 25]
const scoringPresets = (uiText: ReturnType<typeof useUI>) => [
  { value: 'balanced', label: uiText('scoreUI_balanced'), weights: balancedWeights, description: uiText('scoreUI_balancedHint') },
  { value: 'deep', label: uiText('scoreUI_deep'), weights: [10, 35, 20, 5, 30], description: uiText('scoreUI_deepHint') },
  { value: 'practical', label: uiText('scoreUI_practical'), weights: [20, 25, 35, 5, 15], description: uiText('scoreUI_practicalHint') },
  { value: 'interest', label: uiText('scoreUI_interest'), weights: [40, 20, 15, 10, 15], description: uiText('scoreUI_interestHint') },
]

export function trialScore(values: number[], rules: Rules, evidence?: Evidence | null) {
  const weights = rules.weights ?? balancedWeights
  const personal = !!rules.preference.trim()
  const points = values.reduce((sum, value, i) => sum + (i === 0 && !personal ? 0 : value * weights[i]), 0)
  return Math.round(Math.min(evidence?.ceiling ?? 100, points * 100 / (personal ? 100 : 100 - weights[0])))
}

const percentage = (n: number) => Number.isInteger(n) && n >= 0 && n <= 100
const display = (n: number) => Number.isFinite(n) ? n : ''

export function ScoringEditor({ rules, close }: { rules: Rules, close: () => void }) {
  const uiText = useUI()
  const locale = useLocale()
  const presets = scoringPresets(uiText)
  const client = useQueryClient()
  const [policy, setPolicy] = useState<Policy>(() => ({
    weights: rules.weights ?? balancedWeights, preference: rules.preference,
    minimumScore: rules.minimumScore ?? 75, minimumQuality: rules.minimumQuality ?? 60,
  }))
  const [message, setMessage] = useState('')
  const [history, setHistory] = useState<{ question: string, reason: string }[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const active = useRef<ReturnType<typeof DraftPolicy> | null>(null)
  const log = useRef<HTMLDivElement>(null)
  useEffect(() => () => {
    const request = active.current
    active.current = null
    if (request) void request.cancel()
  }, [])
  useEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight }, [history])
  const weights = policy.weights ?? presets[0].weights
  const total = weights.reduce((a, b) => a + b, 0)
  const valid = total === 100 && weights.every(percentage) && weights[0] < 100 &&
    percentage(policy.minimumScore) && percentage(policy.minimumQuality)
  const selected = presets.find(p => p.weights.every((w, i) => w === weights[i]))
  const save = useMutation({
    mutationFn: () => ApplyPolicy(policy),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: ['article-ai', 'assessment'] }); close() },
  })
  const busy = loading || save.isPending
  async function generate() {
    const question = message.trim()
    if (!question || !valid || busy || active.current) return
    setLoading(true)
    setError('')
    const request = DraftPolicy(question, policy)
    active.current = request
    try {
      const draft = await request
      if (active.current !== request) return
      setPolicy(draft.policy)
      setHistory(prev => [...prev, { question, reason: draft.reason }])
      setMessage('')
    } catch (cause) {
      if (active.current === request) setError(articleAIErrorMessage(cause))
    } finally {
      if (active.current === request) { active.current = null; setLoading(false) }
    }
  }
  function stop() {
    const request = active.current
    active.current = null
    setLoading(false)
    if (request) void request.cancel()
  }
  return <DialogContent aria-describedby={undefined} className="sm:max-w-xl">
    <DialogHeader><DialogTitle>{uiText('scoreUI_plan')}</DialogTitle></DialogHeader>
    <DialogBody className="space-y-4 text-sm">
      <div className="space-y-2">
        {history.length > 0 && <div ref={log} role="log" aria-label={uiText('scoreUI_conversation')} className="max-h-36 space-y-2 overflow-auto">
          {history.map((turn, i) => <div key={i} className="space-y-2 break-words">
            <p className="ml-auto w-fit max-w-[90%] rounded-lg bg-muted px-3 py-2">{turn.question}</p>
            <p>{turn.reason}</p>
          </div>)}
        </div>}
        <Textarea className="min-h-16" aria-label={uiText('scoreUI_ask')} value={message} disabled={busy}
          placeholder={history.length ? uiText('scoreUI_refineHint') : uiText('scoreUI_askHint')}
          onChange={e => setMessage(e.target.value)}
          onKeyDown={e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); void generate() } }} />
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">{uiText('scoreUI_quota')}</span>
          {loading ? <Button size="sm" variant="outline" onClick={stop}>{uiText('scoreUI_stop')}</Button> :
            <Button size="sm" variant="outline" disabled={!valid || !message.trim() || busy} onClick={() => void generate()}>{history.length ? uiText('scoreUI_refine') : uiText('scoreUI_generate')}</Button>}
        </div>
        {error && <p role="alert" className="text-destructive">{error}</p>}
      </div>
      <div className="space-y-3 border-t pt-4">
        <SearchableSelect label={uiText('scoreUI_preset')} className="w-full" value={selected?.value ?? 'custom'} disabled={busy}
          options={selected ? presets : [...presets, { value: 'custom', label: uiText('common_custom') }]}
          onValueChange={v => { const preset = presets.find(p => p.value === v); if (preset) setPolicy({ ...policy, weights: preset.weights }) }} />
        <label className="grid gap-1.5">{uiText('scoreUI_preferences')}
          <Textarea value={policy.preference} disabled={busy} placeholder={uiText('scoreUI_placeholder')}
            onChange={e => setPolicy({ ...policy, preference: e.target.value })} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          {(['minimumScore', 'minimumQuality'] as const).map(field => <label key={field} className="flex items-center justify-between gap-1">
            {field === 'minimumScore' ? uiText('scoreUI_minimum') : uiText('scoreUI_minimumQuality')}
            <Input className="w-20" type="number" min={0} max={100} disabled={busy} value={display(policy[field])}
              onChange={e => setPolicy({ ...policy, [field]: e.target.valueAsNumber })} />
          </label>)}
        </div>
        {dimensionLabels(uiText).map((name, i) => <div key={name} className="flex items-center gap-2">
          <span className="w-28 shrink-0 [overflow-wrap:anywhere]">{name}</span>
          <Progress aria-label={uiText('scoreUI_weight', { name })} value={weights[i] || 0} />
          <Input type="number" aria-label={name} className="w-20" min={0} max={i ? 100 : 99} disabled={busy} value={display(weights[i])}
            onChange={e => setPolicy({ ...policy, weights: weights.map((x, j) => i === j ? e.target.valueAsNumber : x) })} />%
        </div>)}
        {!valid ? <p role="alert" className="text-destructive">{uiText('scoreUI_invalid', { total: ((display(total) || 0) / 100).toLocaleString(locale, { style: 'percent', maximumFractionDigits: 2 }) })}</p> :
          <p className="text-xs text-muted-foreground">{!policy.preference.trim() && uiText('scoreUI_ignored')}{policy.preference.trim() !== rules.preference ? uiText('scoreUI_changed') : uiText('scoreUI_local')}</p>}
        {save.error && <p role="alert">{articleAIErrorMessage(save.error)}</p>}
      </div>
    </DialogBody>
    <DialogFooter>
      <Button variant="ghost" disabled={busy} onClick={() => setPolicy({ ...policy, weights: presets[0].weights, minimumScore: 75, minimumQuality: 60 })}>{uiText('scoreUI_reset')}</Button>
      <Button variant="outline" disabled={save.isPending} onClick={close}>{uiText('list_cancel')}</Button>
      <Button disabled={!valid || busy} onClick={() => save.mutate()}>{uiText('scoreUI_apply')}</Button>
    </DialogFooter>
  </DialogContent>
}
