import { useUI } from '@/i18n'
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

export const dimensionLabels = ['个人相关性', '内容质量', '实用与启发', '重要程度', '信息增量']

const presets = [
  { value: 'balanced', label: '均衡精选', weights: [15, 30, 20, 10, 25], description: '兼顾内容质量与新信息' },
  { value: 'deep', label: '深度阅读', weights: [10, 35, 20, 5, 30], description: '优先原创研究、证据和独立分析' },
  { value: 'practical', label: '实用优先', weights: [20, 25, 35, 5, 15], description: '优先可复用的经验与方法' },
  { value: 'interest', label: '兴趣优先', weights: [40, 20, 15, 10, 15], description: '优先匹配个人阅读偏好' },
]

export function trialScore(values: number[], rules: Rules, evidence?: Evidence | null) {
  const weights = rules.weights ?? presets[0].weights
  const personal = !!rules.preference.trim()
  const points = values.reduce((sum, value, i) => sum + (i === 0 && !personal ? 0 : value * weights[i]), 0)
  return Math.round(Math.min(evidence?.ceiling ?? 100, points * 100 / (personal ? 100 : 100 - weights[0])))
}

const percentage = (n: number) => Number.isInteger(n) && n >= 0 && n <= 100
const display = (n: number) => Number.isFinite(n) ? n : ''

export function ScoringEditor({ rules, close }: { rules: Rules, close: () => void }) {
  const uiText = useUI()
  const client = useQueryClient()
  const [policy, setPolicy] = useState<Policy>(() => ({
    weights: rules.weights ?? presets[0].weights, preference: rules.preference,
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
    <DialogHeader><DialogTitle>精选方案</DialogTitle></DialogHeader>
    <DialogBody className="space-y-4 text-sm">
      <div className="space-y-2">
        {history.length > 0 && <div ref={log} role="log" aria-label="方案对话" className="max-h-36 space-y-2 overflow-auto">
          {history.map((turn, i) => <div key={i} className="space-y-2 break-words">
            <p className="ml-auto w-fit max-w-[90%] rounded-lg bg-muted px-3 py-2">{turn.question}</p>
            <p>{turn.reason}</p>
          </div>)}
        </div>}
        <Textarea className="min-h-16" aria-label="告诉 AI 你的阅读需求" value={message} disabled={busy}
          placeholder={history.length ? '继续修改，例如再减少产品宣传' : '告诉 AI 你想读什么，例如多推荐工程复盘，少看融资快讯'}
          onChange={e => setMessage(e.target.value)}
          onKeyDown={e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); void generate() } }} />
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">将要求和当前方案发送给精选模型，消耗共享额度。</span>
          {loading ? <Button size="sm" variant="outline" onClick={stop}>停止生成</Button> :
            <Button size="sm" variant="outline" disabled={!valid || !message.trim() || busy} onClick={() => void generate()}>{history.length ? '继续修改' : 'AI 生成方案'}</Button>}
        </div>
        {error && <p role="alert" className="text-destructive">{error}</p>}
      </div>
      <div className="space-y-3 border-t pt-4">
        <SearchableSelect label="评分预设" className="w-full" value={selected?.value ?? 'custom'} disabled={busy}
          options={selected ? presets : [...presets, { value: 'custom', label: '自定义' }]}
          onValueChange={v => { const preset = presets.find(p => p.value === v); if (preset) setPolicy({ ...policy, weights: preset.weights }) }} />
        <label className="grid gap-1.5">阅读偏好
          <Textarea value={policy.preference} disabled={busy} placeholder="留空时忽略个人相关性，其余权重按比例换算"
            onChange={e => setPolicy({ ...policy, preference: e.target.value })} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          {(['minimumScore', 'minimumQuality'] as const).map(field => <label key={field} className="flex items-center justify-between gap-1">
            {field === 'minimumScore' ? '最低综合分' : '最低质量分'}
            <Input className="w-20" type="number" min={0} max={100} disabled={busy} value={display(policy[field])}
              onChange={e => setPolicy({ ...policy, [field]: e.target.valueAsNumber })} />
          </label>)}
        </div>
        {dimensionLabels.map((name, i) => <div key={name} className="flex items-center gap-2">
          <span className="w-24 shrink-0">{name}</span>
          <Progress aria-label={name + '占比'} value={weights[i] || 0} />
          <Input type="number" aria-label={name} className="w-20" min={0} max={i ? 100 : 99} disabled={busy} value={display(weights[i])}
            onChange={e => setPolicy({ ...policy, weights: weights.map((x, j) => i === j ? e.target.valueAsNumber : x) })} />%
        </div>)}
        {!valid ? <p role="alert" className="text-destructive">权重合计 {display(total) || 0}%。请填写 0 至 100 的整数，合计 100%，个人相关性最高 99%。</p> :
          <p className="text-xs text-muted-foreground">{!policy.preference.trim() && '未填偏好，个人相关性不参与计分。'}{policy.preference.trim() !== rules.preference ? '偏好已修改，旧结果将待更新，需手动重评。' : '权重与门槛在本地生效，旧版记录重评后升级。'}</p>}
        {save.error && <p role="alert">{articleAIErrorMessage(save.error)}</p>}
      </div>
    </DialogBody>
    <DialogFooter>
      <Button variant="ghost" disabled={busy} onClick={() => setPolicy({ ...policy, weights: presets[0].weights, minimumScore: 75, minimumQuality: 60 })}>恢复默认权重与门槛</Button>
      <Button variant="outline" disabled={save.isPending} onClick={close}>{uiText('list_cancel')}</Button>
      <Button disabled={!valid || busy} onClick={() => save.mutate()}>应用方案</Button>
    </DialogFooter>
  </DialogContent>
}
