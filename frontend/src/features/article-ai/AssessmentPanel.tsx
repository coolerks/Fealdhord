import { useLocale, useUI } from '@/i18n'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'
import { Progress } from '@/components/ui/progress'
import { Slider } from '@/components/ui/slider'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { SettingCard, SettingSection } from '@/features/settings/settings-primitives'
import { AssessmentOverview, AssessmentRules, ControlAssessment, QueueAssessment, QueueAssessments, SaveAssessmentRule } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articleai/api'
import type { Filter, Rule } from '../../../bindings/github.com/coolerks/Fealdhord/internal/assessment/models'
import { ScoringEditor } from './ScoringEditor'
import { Feedback, ScoreDetails, TrialDialog } from './AssessmentTools'
import { articleAIErrorMessage } from './settings-query'

const states: Record<string, string> = {
  missing: '未评估', queued: '排队中', running: '评估中', done: '已完成', stale: '待更新', failed: '失败', paused: '已暂停', cancelled: '已取消',
}
const modes: Record<string, string> = { missing: '补全未评估', stale: '更新过期结果', failed: '重试失败', force: '强制重新评估' }
const options = (values: Record<string, string | undefined>) => Object.entries(values).map(([value, label]) => ({ value, label: label || value }))

const defaults = (task: string): Filter => ({
  task, from: 0, until: 0, feed: '', category: '', reading: '', favorite: false, search: '', batch: '', state: '', offset: 0,
})
const key = ['article-ai', 'assessment']
const emptyRule: Rule = { id: '', name: '', inclusion: '', exclusion: '', threshold: 0.7, strategy: '标准', enabled: true }

function RulesEditor({ rules, preference, close }: { rules: Rule[], preference: string, close: () => void }) {
  const uiText = useUI()
  const client = useQueryClient()
  const [draft, setDraft] = useState({ ...emptyRule, inclusion: preference })
  const save = useMutation({
    mutationFn: () => SaveAssessmentRule(draft),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: key }); close() },
  })
  return <DialogContent aria-describedby={undefined}>
    <DialogHeader><DialogTitle>评估规则</DialogTitle></DialogHeader>
    <DialogBody className="space-y-4 text-sm">
      <SearchableSelect className="w-full" label="选择评估规则" value={draft.id || 'preference'}
        options={[{ value: 'preference', label: '精选 · 阅读偏好' }, ...rules.map(r => ({ value: r.id, label: '分类 · ' + r.name }))]}
        onValueChange={id => setDraft(rules.find(r => r.id === id) ?? { ...emptyRule, inclusion: preference })} />
      {draft.id ? <>
        <label className="flex items-center justify-between">参与自动分类<Switch checked={draft.enabled} onCheckedChange={enabled => setDraft({ ...draft, enabled })} /></label>
        <label className="grid gap-2">包含条件<Textarea value={draft.inclusion} onChange={e => setDraft({ ...draft, inclusion: e.target.value })} /></label>
        <label className="grid gap-2">排除条件<Textarea value={draft.exclusion} onChange={e => setDraft({ ...draft, exclusion: e.target.value })} /></label>
        <SearchableSelect className="w-full" label="匹配策略" value={draft.strategy} options={options({ 严格: '严格 · 核心主题', 标准: '标准 · 实质相关', 宽松: '宽松 · 局部相关' })} onValueChange={strategy => setDraft({ ...draft, strategy })} />
        <div>最低置信度 {Math.round(draft.threshold * 100)}%</div>
        <Slider thumbProps={{ 'aria-label': '最低置信度' }} value={[draft.threshold * 100]} onValueChange={([v]) => setDraft({ ...draft, threshold: v / 100 })} />
      </> : <label className="grid gap-2">阅读偏好<Textarea className="min-h-32" value={draft.inclusion} placeholder="关注 Go 和 Agent 工程实践，优先原创技术文章，减少融资新闻。" onChange={e => setDraft({ ...draft, inclusion: e.target.value })} /></label>}
      <p className="text-xs text-muted-foreground">偏好或分类规则会发送给对应用途的模型。规则改变后，旧结果可在「待更新」中手动重评。仅调整置信度不会调用模型。</p>
      {save.error && <p role="alert">{articleAIErrorMessage(save.error)}</p>}
    </DialogBody>
    <DialogFooter><Button variant="outline" onClick={close}>{uiText('list_cancel')}</Button><Button disabled={save.isPending} onClick={() => save.mutate()}>{uiText('shell_rules')}</Button></DialogFooter>
  </DialogContent>
}

export function AssessmentPanel({ requests, tokens, fixed, feed }: { requests: number, tokens: number, fixed?: string[], feed?: string }) {
  const locale = useLocale()
  const t = useUI()
  const time = (value: number) => new Date(value).toLocaleString(locale, { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  const client = useQueryClient()
  const [filter, setFilter] = useState<Filter>(() => ({ ...defaults('featured'), feed: feed ?? '', ids: fixed, from: fixed ? 0 : Date.now() - 7 * 86400000 }))
  const [period, setPeriod] = useState('7')
  const [mode, setMode] = useState('missing')
  const [dialog, setDialog] = useState('')
  const [details, setDetails] = useState(!!fixed || !!feed)
  const [joint, setJoint] = useState(false)
  const [dates, setDates] = useState({ start: '', end: '' })
  const [ids, setIds] = useState<string[]>([])
  const update = (patch: Partial<Filter>) => {
    setIds([])
    setFilter(prev => ({ ...prev, ...patch, offset: 0 }))
  }
  const overview = useQuery({
    queryKey: [...key, filter], queryFn: () => AssessmentOverview(filter), retry: false,
    refetchInterval: dialog === 'queue' ? false : details ? 3000 : 15000,
  })
  const rules = useQuery({ queryKey: [...key, 'rules'], queryFn: () => AssessmentRules(), enabled: details || !!dialog || filter.task === 'classification', retry: false })
  const data = overview.data
  const subset = useQuery({
    queryKey: [...key, filter, ids], queryFn: () => AssessmentOverview({ ...filter, ids, offset: 0 }),
    enabled: dialog === 'queue' && ids.length > 0, retry: false, gcTime: 0,
  })
  const counts = data?.counts ?? {}
  const total = Object.values(counts).reduce<number>((sum, n) => sum + (n ?? 0), 0)
  const count = (state: string) => counts[state] ?? 0
  const selected = filter.state
  const execution = mode === 'force' ? selected : mode
  const previewCounts = ids.length ? subset.data?.counts : counts
  const eligible = Object.entries(previewCounts ?? {}).reduce((sum, [state, n]) =>
    sum + ((!execution || execution === state) && !['queued', 'running', 'paused'].includes(state) ? n ?? 0 : 0), 0)
  const requestFilter = { ...filter, ids: ids.length ? ids : fixed, state: execution }
  const secondFilter = { ...requestFilter, task: filter.task === 'featured' ? 'classification' : 'featured', target: '' }
  const second = useQuery({
    queryKey: [...key, 'second', secondFilter], queryFn: () => AssessmentOverview(secondFilter),
    enabled: joint && dialog === 'queue', retry: false,
  })
  const secondCount = joint ? Object.entries(second.data?.counts ?? {}).reduce((sum, [state, n]) =>
    sum + ((!execution || execution === state) && !['queued', 'running', 'paused'].includes(state) ? n ?? 0 : 0), 0) : 0
  const visible = filter.state ? count(filter.state) : total
  const task = filter.task === 'featured' ? '精选评分' : '自动分类'
  const invalidDates = !filter.batch && period === 'custom' && (!dates.start || !dates.end || filter.until <= filter.from)
  const action = useMutation({
    mutationFn: async ({ batch, command }: { batch: string, command: string }) => {
      if (command === 'queue') {
        if (!joint) return await QueueAssessment(requestFilter, eligible)
        const plans = [{ filter: requestFilter, expected: eligible }, { filter: secondFilter, expected: secondCount }].filter(p => p.expected > 0)
        await QueueAssessments(plans)
        return 'joint'
      }
      await ControlAssessment(batch, command)
    },
    onSuccess: async batch => {
      if (batch) {
        setIds([])
        if (!fixed && !feed && batch !== 'joint') {
          setPeriod('all')
          setFilter({ ...defaults(filter.task), batch, target: filter.target })
          setMode('failed')
        }
        setDetails(true)
      }
      setDialog('')
      await client.invalidateQueries({ queryKey: key })
    },
  })
  const reset = (batch = '') => {
    setIds([])
    setFilter({ ...defaults(filter.task), batch, feed: feed ?? '', ids: fixed, target: data?.batches?.find(b => b.id === batch)?.target })
    setPeriod('all')
    setMode(batch ? 'failed' : 'missing')
    setDetails(true)
  }
  return <SettingSection title="评估概览" actions={<>
    <Button variant="outline" size="sm" onClick={() => setDialog('weights')}>精选方案</Button>
    <Button variant="outline" size="sm" onClick={() => setDialog('rules')}>评估规则</Button>
  </>}>
    <SettingCard className="text-[13px]">
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ChoiceTabs aria-label={t('common_purpose')} value={filter.task} onValueChange={task => { update({ task, state: '', batch: '', target: '' }); setMode('missing') }}>
            <TabsTrigger value="featured">精选评分</TabsTrigger><TabsTrigger value="classification">自动分类</TabsTrigger>
          </ChoiceTabs>
          {fixed ? <span>{t('shared_selected', { n: String(fixed.length) })}</span> : filter.batch ? <Button variant="outline" size="sm" onClick={() => reset()}>{t('shared_exit')}</Button> :
            <SearchableSelect label="评估时间范围" value={period} options={options({ '1': '最近 24 小时', '7': '最近 7 天', '30': '最近 30 天', all: '全部历史', custom: '自定义日期' })}
              onValueChange={v => { setPeriod(v); setDates({ start: '', end: '' }); update({ from: Number(v) ? Date.now() - Number(v) * 86400000 : 0, until: 0 }) }} />}
        </div>
        {!filter.batch && period === 'custom' && <div className="flex items-center gap-2">
          <Input type="date" aria-label={t('overview_start')} value={dates.start} onChange={e => { const start = e.target.value; setDates({ ...dates, start }); update({ from: start ? new Date(start + 'T00:00:00').getTime() : 0 }) }} />
          {t('common_to')}<Input type="date" aria-label={t('shell_end')} value={dates.end} onChange={e => { const end = e.target.value; setDates({ ...dates, end }); const d = new Date(end + 'T00:00:00'); update({ until: end ? d.setDate(d.getDate() + 1) : 0 }) }} />
        </div>}
        {details && !fixed && !filter.batch && <div className="grid grid-cols-2 gap-2">
          <SearchableSelect label="订阅范围" disabled={!!feed} value={filter.feed || 'all'} options={[{ value: 'all', label: '全部订阅' }, ...options(data?.feeds ?? {})]} onValueChange={v => update({ feed: v === 'all' ? '' : v })} />
          <SearchableSelect label="分类范围" value={filter.category || 'all'} options={[{ value: 'all', label: '全部分类' }, { value: 'none', label: '未分类' }, ...(rules.data?.categories ?? []).map(r => ({ value: r.id, label: r.name }))]} onValueChange={v => update({ category: v === 'all' ? '' : v })} />
          <SearchableSelect label={t('list_state')} value={filter.reading || 'all'} options={options({ all: '全部阅读状态', read: '已读', unread: '未读' })} onValueChange={v => update({ reading: v === 'all' ? '' : v })} />
          <label className="flex items-center gap-2"><Checkbox checked={filter.favorite} onCheckedChange={v => update({ favorite: v === true })} />{t('list_onlyFavorites')}</label>
          <Input className="col-span-2" aria-label="按标题筛选" placeholder="按标题筛选" value={filter.search} onChange={e => update({ search: e.target.value })} />
        </div>}
        {filter.task === 'classification' && !filter.batch && <SearchableSelect label="评估目标分类" className="w-full" value={filter.target || 'all'}
          options={[{ value: 'all', label: '评估所有启用分类' }, ...(rules.data?.categories ?? []).filter(r => r.enabled).map(r => ({ value: r.id, label: '仅评估 · ' + r.name }))]}
          onValueChange={v => { update({ target: v === 'all' ? '' : v, state: '' }); setMode('missing'); setDetails(true) }} />}
        {overview.isError ? <Button variant="outline" onClick={() => void overview.refetch()}>读取失败，重试</Button> : invalidDates ? <p>请选择有效起止日期</p> : <>
          <div className="flex justify-between"><span>{filter.batch ? '当前批次' : '当前范围'}</span><span className="tabular-nums">{count('done')} / {total} 篇已完成</span></div>
          <Progress aria-label="评估完成进度" max={total || 1} value={count('done')} />
          <div className="flex flex-wrap gap-1">
            {Object.entries({ all: '全部', ...states }).map(([id, label]) => {
              const state = id === 'all' ? '' : id
              if (state && !count(state) && !['missing', 'done', 'running', filter.state].includes(state)) return null
              return <Button key={id} size="sm" variant={filter.state === state ? 'secondary' : 'ghost'} aria-pressed={filter.state === state}
                onClick={() => { update({ state }); setDetails(true); setMode(!state ? 'missing' : modes[state] ? state : 'force') }}>{label} {state ? count(state) : total}</Button>
            })}
          </div>
          {data?.blocked && <p className="text-muted-foreground">{articleAIErrorMessage(new Error(data.blocked))} {data.retryAt > 0 && t('reply_retry', {time:time(data.retryAt)})}</p>}
          <div className="text-xs text-muted-foreground">近一小时 · {data?.requests ?? 0} / {requests} 次请求 · {data?.tokens ?? 0} / {tokens} 估算输入 Token</div>
        </>}
        <div className="flex flex-wrap justify-between gap-2">
          {!fixed && !feed && <Button size="sm" variant="outline" onClick={() => { if (details) reset(); setDetails(!details) }}>{details ? '收起明细并清除筛选' : '范围与明细'}</Button>}
          <Button size="sm" variant="outline" disabled={!visible || invalidDates} onClick={() => setDialog('trial')}>批量试跑</Button>
          <Button size="sm" disabled={!data || !!data.blocked || ['queued', 'running', 'paused'].includes(filter.state) || invalidDates || !total || action.isPending} onClick={() => { action.reset(); setJoint(false); if (selected) setMode(modes[selected] ? selected : 'force'); setDialog('queue') }}>{ids.length ? '评估勾选的 ' + ids.length + ' 篇' : '发起评估'}</Button>
        </div>
        {action.error && !dialog && <p role="alert">{articleAIErrorMessage(action.error)}</p>}
      </div>
      {details && !invalidDates && <div className="space-y-2 p-4">
        <div className="flex justify-between font-medium"><span>{states[filter.state] ?? '全部文章'} · {visible} 篇</span><Button size="sm" variant="ghost" onClick={() => reset()}>重置范围</Button></div>
        <div className="max-h-72 divide-y overflow-auto">
          {data?.items?.map(item => <div key={item.id} className="space-y-1 py-2">
            <div className="flex items-start gap-3">
              <Checkbox className="mt-0.5" aria-label={'选择 ' + item.title} checked={ids.includes(item.id)}
                disabled={['queued', 'running', 'paused'].includes(item.state)}
                onCheckedChange={v => setIds(prev => v ? [...prev, item.id] : prev.filter(id => id !== item.id))} />
              <span className="flex-1 break-all">{item.title || '无标题'}</span><span className="shrink-0">{states[item.state]}</span></div>
            {item.evaluated > 0 && <p className="text-xs text-muted-foreground">{item.state !== 'done' && '上次成功 · '}{time(item.evaluated)} · {filter.task === 'featured' ? item.score + ' 分 ' + item.reason : item.categories || '无生效 AI 分类'}</p>}
            {filter.task === 'classification' && item.reason && <p className="whitespace-pre-line text-xs text-muted-foreground">{item.reason}</p>}
            {filter.task === 'featured' && <ScoreDetails values={item.dimensions} evidence={item.evidence} />}
            {(filter.task === 'featured' || filter.target) && <Feedback key={item.id + filter.task + filter.target} item={item} target={filter.target ?? ''} />}
            {item.code && <p className="text-xs text-destructive">{articleAIErrorMessage(new Error(item.code))} ({item.code})</p>}
          </div>)}
        </div>
        {(visible > 30 || filter.offset > 0) && <div className="flex justify-end gap-2">
          <Button size="sm" variant="outline" disabled={!filter.offset} onClick={() => setFilter({ ...filter, offset: filter.offset - 30 })}>{t('common_prev')}</Button>
          <Button size="sm" variant="outline" disabled={filter.offset + 30 >= visible} onClick={() => setFilter({ ...filter, offset: filter.offset + 30 })}>{t('common_next')}</Button>
        </div>}
      </div>}
      {!fixed && !feed && !!data?.batches?.length && <div className="max-h-52 space-y-2 overflow-auto p-4">
        <h3 className="font-medium">手动任务 · {task}</h3>
        {data.batches.map(b => <div key={b.id} className="flex flex-wrap items-center gap-1">
          <Button variant={filter.batch === b.id ? 'secondary' : 'ghost'} size="sm" onClick={() => reset(b.id)}>{b.target && (rules.data?.categories?.find(r => r.id === b.target)?.name ?? "单分类") + " · "}{time(b.created)} · {b.done}/{b.total} {t('channel_done')}</Button>
          <span className="mr-auto text-xs text-muted-foreground">{b.failed > 0 && b.failed + ' 失败 '}{b.running > 0 && '评估中 '}{b.pending > 0 && '排队中 '}{b.paused > 0 && '已暂停 '}{b.total > b.done + b.failed + b.running + b.pending + b.paused && '已取消'}</span>
          {!!(b.pending || b.paused) && Object.entries({ [b.paused ? 'resume' : 'pause']: b.paused ? '恢复' : '暂停', cancel: '取消剩余' }).map(([command, label]) =>
            <Button key={command} size="sm" variant="outline" disabled={action.isPending} onClick={() => action.mutate({ command, batch: b.id })}>{label}</Button>)}
        </div>)}
      </div>}
    </SettingCard>
    <Dialog open={dialog === 'trial' || dialog === 'weights'} onOpenChange={open => { if (!open) setDialog('') }}>
      {!rules.data ? <DialogContent aria-describedby={undefined}><DialogTitle>{rules.isError ? '规则读取失败' : '正在读取规则'}</DialogTitle></DialogContent> :
        dialog === 'trial' ? <TrialDialog filter={{ ...filter, ids: ids.length ? ids : fixed }} rules={rules.data} available={ids.length || visible} /> :
          <ScoringEditor rules={rules.data} close={() => setDialog('')} />}
    </Dialog>
    <Dialog open={dialog === 'rules'} onOpenChange={open => { if (!open) setDialog('') }}>
      {rules.data ? <RulesEditor preference={rules.data.preference} rules={rules.data.categories ?? []} close={() => setDialog('')} /> :
        <DialogContent aria-describedby={undefined}><DialogTitle>{rules.isError ? '规则读取失败' : '正在读取规则'}</DialogTitle></DialogContent>}
    </Dialog>
    <Dialog open={dialog === 'queue'} onOpenChange={open => { if (!open) setDialog('') }}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader><DialogTitle>发起{task}</DialogTitle></DialogHeader>
        <DialogBody className="space-y-3 text-sm">
          <SearchableSelect className="w-full" label="执行方式" options={options(selected ? { [mode]: modes[mode] } : filter.batch ? { failed: modes.failed, force: modes.force } : modes)} value={mode} onValueChange={setMode} />
          {!selected && !filter.batch && <label className="flex items-center gap-2">
            <Checkbox checked={joint} onCheckedChange={v => setJoint(v === true)} />同时执行{filter.task === 'featured' ? '自动分类' : '精选评分'}
          </label>}
          {joint && <p>{second.isError ? '无法计算另一用途的范围' : second.data?.blocked ? articleAIErrorMessage(new Error(second.data.blocked)) :
            (filter.task === 'featured' ? '自动分类' : '精选评分') + ' · ' + secondCount + ' 篇'}</p>}
          {ids.length > 0 && subset.isError ? <p role="alert">无法计算勾选范围，请返回重试。</p> :
            <p>{ids.length ? '已勾选' : filter.batch ? '当前批次' : '当前范围'}{selected ? ' · ' + states[selected] : ''}共 {ids.length || visible} 篇，将对其中 {eligible} 篇调用模型，计入共享预算。</p>}
          {mode === 'force' && <p className="text-destructive">将跳过评分和分类缓存，保留上次成功结果直至新结果生效。</p>}
          {action.error && <p role="alert">{articleAIErrorMessage(action.error)}</p>}
        </DialogBody>
        <DialogFooter><Button variant="outline" onClick={() => setDialog('')}>{t('list_cancel')}</Button><Button disabled={eligible + secondCount <= 0 || action.isPending || (joint && (!second.data || !!second.data.blocked)) || (ids.length > 0 && !subset.data)} onClick={() => action.mutate({ command: 'queue', batch: '' })}>{t('shell_queue', {scope: t(joint ? 'shell_items' : 'shell_articles', {total: String(joint ? eligible + secondCount : eligible)})})}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </SettingSection>
}
