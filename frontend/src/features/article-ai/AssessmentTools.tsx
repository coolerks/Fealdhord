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
  if (values?.length !== 5) return null
  const dimensions = evidence ? dimensionLabels : ['个人相关性', '内容质量', '实用价值', '重要程度', '长期价值']
  return <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs tabular-nums text-muted-foreground">
    {evidence ? <span>{evidence.kind} · 内容{evidence.sufficiency}{evidence.flag !== '无' && ' · ' + evidence.flag + (evidence.ceiling ? '（最高 ' + evidence.ceiling + ' 分）' : '（排除）')}</span> : <span>旧版</span>}
    {dimensions.map((name, i) => <span key={name}>{name} {Math.round(values[i] * 100)}</span>)}
  </div>
}

export function Feedback({ item, target }: { item: Item, target: string }) {
  const client = useQueryClient()
  const [open, setOpen] = useState(false)
  const vote = useMutation({
    mutationFn: (v: number) => SaveFeedback(item.id, target, v),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: key }); setOpen(false) },
  })
  const labels = target ? ['符合分类', '不符合分类'] : ['值得推荐', '不感兴趣']
  return <div className="space-y-1">
    <Button variant="ghost" size="xs" aria-expanded={open} onClick={() => setOpen(!open)}>{item.feedback ? labels[item.feedback > 0 ? 0 : 1] : '反馈'}</Button>
    {open && <>
      <p className="text-xs text-muted-foreground">提交后，后续同用途评估会将最近 6 个反馈标题和判断作为示例发送给模型。反馈不改变人工分类。</p>
      <div className="flex gap-1">{[1, -1, 0].map((v, i) => <Button key={v} size="xs" variant="outline" disabled={vote.isPending || (item.feedback ?? 0) === v} onClick={() => vote.mutate(v)}>{labels[i] ?? '撤回'}</Button>)}</div>
      {vote.error && <p role="alert">{articleAIErrorMessage(vote.error)}</p>}
    </>}
  </div>
}

type Comparison = { evidence?: Evidence | null, title: string, before: string, after: string, reason?: string, dimensions?: number[] | null }

export function TrialDialog({ filter, rules, available }: { filter: Filter, rules: Rules, available: number }) {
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
        const before = item.evaluated ? (featured ? item.score + ' 分' : item.categories || '无生效分类') : '未评估'
        const request = TrialAssessment(item.id, filter.task, filter.target ?? '')
        const cancel = () => { void request.cancel() }
        signal.addEventListener('abort', cancel)
        try {
          const result = await request
          if (signal.aborted) break
          const score = trialScore(result.dimensions ?? [], rules, result.evidence)
          const matches = result.matches ?? []
          const categories = matches.filter(m => m.confidence >= (rules.categories?.find(r => r.id === m.id)?.threshold ?? 0.7))
          const after = featured ? Math.round(score ?? 0) + ' 分' : categories.map(m => m.name).join('、') || '无达标候选'
          const reason = featured ? result.scores.reason : matches.map(m => m.name + ' ' + Math.round(m.confidence * 100) + '% ' + m.reason).join(' · ')
          setRows(prev => [...prev, { title: item.title, before, after, reason, evidence: result.evidence, dimensions: result.dimensions }])
        } finally { signal.removeEventListener('abort', cancel) }
      }
    } catch (cause) {
      if (!signal.aborted) setError(articleAIErrorMessage(cause))
    } finally { setRunning(false) }
  }
  return <DialogContent aria-describedby={undefined} className="sm:max-w-xl">
    <DialogHeader><DialogTitle>批量试跑 · {featured ? '精选评分' : '自动分类'}</DialogTitle></DialogHeader>
    <DialogBody className="space-y-3 text-sm">
      <SearchableSelect label="试跑样本数" value={size} disabled={running} options={['5', '10', '20', '50'].map(value => ({ value, label: '前 ' + value + ' 篇' }))} onValueChange={setSize} />
      <p className="text-xs text-muted-foreground">按当前明细顺序试跑，使用已保存的规则并消耗模型额度。仅对比结果，分类候选按阈值计算，不写入正式数据。</p>
      {rows.map((row, i) => <div key={i} className="space-y-1 border-t pt-2">
        <p>{row.title}</p><p className="font-medium">{row.before} → {row.after}</p>
        <ScoreDetails values={row.dimensions} evidence={row.evidence} /><p className="text-xs text-muted-foreground">{row.reason}</p>
      </div>)}
      {error && <p role="alert">{error}</p>}
    </DialogBody>
    <DialogFooter>{running ? <Button variant="outline" onClick={() => active.current?.abort()}>停止试跑 · {rows.length}/{count}</Button> :
      <Button disabled={!count} onClick={() => void run()}>试跑 {count} 篇</Button>}</DialogFooter>
  </DialogContent>
}
