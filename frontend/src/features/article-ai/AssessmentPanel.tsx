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

const options = (values: Record<string, string | undefined>) => Object.entries(values).map(([value, label]) => ({ value, label: label || value }))

const defaults = (task: string): Filter => ({
  task, from: 0, until: 0, feed: '', category: '', reading: '', favorite: false, search: '', batch: '', state: '', offset: 0,
})
const key = ['article-ai', 'assessment']
const emptyRule: Rule = { id: '', name: '', inclusion: '', exclusion: '', threshold: 0.7, strategy: '标准', enabled: true }

function RulesEditor({ rules, preference, close }: { rules: Rule[], preference: string, close: () => void }) {
  const uiText = useUI()
  const locale = useLocale()
  const client = useQueryClient()
  const [draft, setDraft] = useState({ ...emptyRule, inclusion: preference })
  const save = useMutation({
    mutationFn: () => SaveAssessmentRule(draft),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: key }); close() },
  })
  return <DialogContent aria-describedby={undefined}>
    <DialogHeader><DialogTitle>{uiText('assessUI_rules')}</DialogTitle></DialogHeader>
    <DialogBody className="space-y-4 text-sm">
      <SearchableSelect className="w-full" label={uiText('assessUI_choose')} value={draft.id || 'preference'}
        options={[{ value: 'preference', label: uiText('assessUI_preferences') }, ...rules.map(r => ({ value: r.id, label: uiText('mcpUI_category', { name: r.name }) }))]}
        onValueChange={id => setDraft(rules.find(r => r.id === id) ?? { ...emptyRule, inclusion: preference })} />
      {draft.id ? <>
        <label className="flex items-center justify-between">{uiText('assessUI_participate')}<Switch checked={draft.enabled} onCheckedChange={enabled => setDraft({ ...draft, enabled })} /></label>
        <label className="grid gap-2">{uiText('assessUI_include')}<Textarea value={draft.inclusion} onChange={e => setDraft({ ...draft, inclusion: e.target.value })} /></label>
        <label className="grid gap-2">{uiText('assessUI_exclude')}<Textarea value={draft.exclusion} onChange={e => setDraft({ ...draft, exclusion: e.target.value })} /></label>
        <SearchableSelect className="w-full" label={uiText('assessUI_strategy')} value={draft.strategy} options={options({ 严格: uiText('assessUI_strict'), 标准: uiText('assessUI_standard'), 宽松: uiText('assessUI_loose') })} onValueChange={strategy => setDraft({ ...draft, strategy })} />
        <div>{uiText('assessUI_confidence')} {draft.threshold.toLocaleString(locale, { style: 'percent' })}</div>
        <Slider thumbProps={{ 'aria-label': uiText('assessUI_confidence') }} value={[draft.threshold * 100]} onValueChange={([v]) => setDraft({ ...draft, threshold: v / 100 })} />
      </> : <label className="grid gap-2">{uiText('scoreUI_preferences')}<Textarea className="min-h-32" value={draft.inclusion} placeholder={uiText('assessUI_example')} onChange={e => setDraft({ ...draft, inclusion: e.target.value })} /></label>}
      <p className="text-xs text-muted-foreground">{uiText('assessUI_hint')}</p>
      {save.error && <p role="alert">{articleAIErrorMessage(save.error)}</p>}
    </DialogBody>
    <DialogFooter><Button variant="outline" onClick={close}>{uiText('list_cancel')}</Button><Button disabled={save.isPending} onClick={() => save.mutate()}>{uiText('shell_rules')}</Button></DialogFooter>
  </DialogContent>
}

export function AssessmentPanel({ requests, tokens, fixed, feed }: { requests: number, tokens: number, fixed?: string[], feed?: string }) {
  const locale = useLocale()
  const uiText = useUI()
  const num = (value: number | undefined | null) => (Number.isFinite(value) ? Number(value) : 0).toLocaleString(locale)
  const states: Record<string, string> = {
    missing: uiText('trialUI_unevaluated'), queued: uiText('assessUI_queued'), running: uiText('assessUI_running'), done: uiText('brief_done'), stale: uiText('assessUI_stale'), failed: uiText('delivery_failed'), paused: uiText('palette_paused'), cancelled: uiText('delivery_cancelled'),
  }
  const modes: Record<string, string> = { missing: uiText('assessUI_fill'), stale: uiText('assessUI_update'), failed: uiText('assessUI_retry'), force: uiText('assessUI_force') }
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
  const task = filter.task === 'featured' ? uiText('articleConfig_featured') : uiText('articleConfig_classification')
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
  return <SettingSection title={uiText('assessUI_overview')} actions={<>
    <Button variant="outline" size="sm" onClick={() => setDialog('weights')}>{uiText('scoreUI_plan')}</Button>
    <Button variant="outline" size="sm" onClick={() => setDialog('rules')}>{uiText('assessUI_rules')}</Button>
  </>}>
    <SettingCard className="text-[13px]">
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ChoiceTabs aria-label={uiText('common_purpose')} value={filter.task} onValueChange={task => { update({ task, state: '', batch: '', target: '' }); setMode('missing') }}>
            <TabsTrigger value="featured">{uiText('articleConfig_featured')}</TabsTrigger><TabsTrigger value="classification">{uiText('articleConfig_classification')}</TabsTrigger>
          </ChoiceTabs>
          {fixed ? <span>{uiText('shared_selected', { n: String(fixed.length) })}</span> : filter.batch ? <Button variant="outline" size="sm" onClick={() => reset()}>{uiText('shared_exit')}</Button> :
            <SearchableSelect label={uiText('assessUI_period')} value={period} options={options({ '1': uiText('overview_hours'), '7': uiText('overview_days', { n: '7' }), '30': uiText('overview_days', { n: '30' }), all: uiText('assessUI_history'), custom: uiText('overview_custom') })}
              onValueChange={v => { setPeriod(v); setDates({ start: '', end: '' }); update({ from: Number(v) ? Date.now() - Number(v) * 86400000 : 0, until: 0 }) }} />}
        </div>
        {!filter.batch && period === 'custom' && <div className="flex items-center gap-2">
          <Input type="date" aria-label={uiText('overview_start')} value={dates.start} onChange={e => { const start = e.target.value; setDates({ ...dates, start }); update({ from: start ? new Date(start + 'T00:00:00').getTime() : 0 }) }} />
          {uiText('common_to')}<Input type="date" aria-label={uiText('shell_end')} value={dates.end} onChange={e => { const end = e.target.value; setDates({ ...dates, end }); const d = new Date(end + 'T00:00:00'); update({ until: end ? d.setDate(d.getDate() + 1) : 0 }) }} />
        </div>}
        {details && !fixed && !filter.batch && <div className="grid grid-cols-2 gap-2">
          <SearchableSelect label={uiText('assessUI_feeds')} disabled={!!feed} value={filter.feed || 'all'} options={[{ value: 'all', label: uiText('assessUI_allFeeds') }, ...options(data?.feeds ?? {})]} onValueChange={v => update({ feed: v === 'all' ? '' : v })} />
          <SearchableSelect label={uiText('assessUI_categories')} value={filter.category || 'all'} options={[{ value: 'all', label: uiText('shell_categories') }, { value: 'none', label: uiText('distribution_uncategorized') }, ...(rules.data?.categories ?? []).map(r => ({ value: r.id, label: r.name }))]} onValueChange={v => update({ category: v === 'all' ? '' : v })} />
          <SearchableSelect label={uiText('list_state')} value={filter.reading || 'all'} options={options({ all: uiText('assessUI_reading'), read: uiText('article_read'), unread: uiText('unread') })} onValueChange={v => update({ reading: v === 'all' ? '' : v })} />
          <label className="flex items-center gap-2"><Checkbox checked={filter.favorite} onCheckedChange={v => update({ favorite: v === true })} />{uiText('list_onlyFavorites')}</label>
          <Input className="col-span-2" aria-label={uiText('assessUI_search')} placeholder={uiText('assessUI_search')} value={filter.search} onChange={e => update({ search: e.target.value })} />
        </div>}
        {filter.task === 'classification' && !filter.batch && <SearchableSelect label={uiText('assessUI_target')} className="w-full" value={filter.target || 'all'}
          options={[{ value: 'all', label: uiText('assessUI_allEnabled') }, ...(rules.data?.categories ?? []).filter(r => r.enabled).map(r => ({ value: r.id, label: uiText('assessUI_only', { name: r.name }) }))]}
          onValueChange={v => { update({ target: v === 'all' ? '' : v, state: '' }); setMode('missing'); setDetails(true) }} />}
        {overview.isError ? <Button variant="outline" onClick={() => void overview.refetch()}>{uiText('assessUI_retryLoad')}</Button> : invalidDates ? <p>{uiText('assessUI_dates')}</p> : <>
          <div className="flex justify-between"><span>{filter.batch ? uiText('assessUI_batch') : uiText('assessUI_scope')}</span><span className="tabular-nums">{uiText('assessUI_completed', { done: num(count('done')), total: num(total) })}</span></div>
          <Progress aria-label={uiText('assessUI_progress')} max={total || 1} value={count('done')} />
          <div className="flex flex-wrap gap-1">
            {Object.entries({ all: uiText('nav_shortAll'), ...states }).map(([id, label]) => {
              const state = id === 'all' ? '' : id
              if (state && !count(state) && !['missing', 'done', 'running', filter.state].includes(state)) return null
              return <Button key={id} size="sm" variant={filter.state === state ? 'secondary' : 'ghost'} aria-pressed={filter.state === state}
                onClick={() => { update({ state }); setDetails(true); setMode(!state ? 'missing' : modes[state] ? state : 'force') }}>{label} {state ? count(state) : total}</Button>
            })}
          </div>
          {data?.blocked && <p className="text-muted-foreground">{articleAIErrorMessage(new Error(data.blocked))} {data.retryAt > 0 && uiText('reply_retry', {time:time(data.retryAt)})}</p>}
          <div className="text-xs text-muted-foreground">{uiText('assessUI_budget', { used: num(data?.requests ?? 0), requests: num(requests), input: num(data?.tokens ?? 0), tokens: num(tokens) })}</div>
        </>}
        <div className="flex flex-wrap items-center gap-2">
          {!fixed && !feed && <Button size="sm" variant="outline" onClick={() => { if (details) reset(); setDetails(!details) }}>{details ? uiText('assessUI_collapse') : uiText('assessUI_details')}</Button>}
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" disabled={!visible || invalidDates} onClick={() => setDialog('trial')}>{uiText('trialUI_batch')}</Button>
            <Button size="sm" disabled={!data || !!data.blocked || ['queued', 'running', 'paused'].includes(filter.state) || invalidDates || !total || action.isPending} onClick={() => { action.reset(); setJoint(false); if (selected) setMode(modes[selected] ? selected : 'force'); setDialog('queue') }}>{ids.length ? uiText('assessUI_selected', { n: num(ids.length) }) : uiText('assessUI_start')}</Button>
          </div>
        </div>
        {action.error && !dialog && <p role="alert">{articleAIErrorMessage(action.error)}</p>}
      </div>
      {details && !invalidDates && <div className="space-y-2 p-4">
        <div className="flex justify-between font-medium"><span>{states[filter.state] ?? uiText('cmd_all')} · {uiText('storageView_articles', { n: num(visible) })}</span><Button size="sm" variant="ghost" onClick={() => reset()}>{uiText('assessUI_reset')}</Button></div>
        <div className="max-h-72 divide-y overflow-auto">
          {data?.items?.map(item => <div key={item.id} className="space-y-1 py-2">
            <div className="flex items-start gap-3">
              <Checkbox className="mt-0.5" aria-label={uiText('assessUI_select', { title: item.title })} checked={ids.includes(item.id)}
                disabled={['queued', 'running', 'paused'].includes(item.state)}
                onCheckedChange={v => setIds(prev => v ? [...prev, item.id] : prev.filter(id => id !== item.id))} />
              <span className="flex-1 break-all">{item.title || uiText('shell_untitled')}</span><span className="shrink-0">{states[item.state]}</span></div>
            {item.evaluated > 0 && <p className="text-xs text-muted-foreground">{item.state !== 'done' && uiText('assessUI_last') + ' · '}{time(item.evaluated)} · {filter.task === 'featured' ? uiText('trialUI_points', { n: num(item.score) }) + ' ' + item.reason : item.categories || uiText('assessUI_noCategory')}</p>}
            {filter.task === 'classification' && item.reason && <p className="whitespace-pre-line text-xs text-muted-foreground">{item.reason}</p>}
            {filter.task === 'featured' && <ScoreDetails values={item.dimensions} evidence={item.evidence} />}
            {(filter.task === 'featured' || filter.target) && <Feedback key={item.id + filter.task + filter.target} item={item} target={filter.target ?? ''} />}
            {item.code && <p className="text-xs text-destructive">{articleAIErrorMessage(new Error(item.code))} ({item.code})</p>}
          </div>)}
        </div>
        {(visible > 30 || filter.offset > 0) && <div className="flex justify-end gap-2">
          <Button size="sm" variant="outline" disabled={!filter.offset} onClick={() => setFilter({ ...filter, offset: filter.offset - 30 })}>{uiText('common_prev')}</Button>
          <Button size="sm" variant="outline" disabled={filter.offset + 30 >= visible} onClick={() => setFilter({ ...filter, offset: filter.offset + 30 })}>{uiText('common_next')}</Button>
        </div>}
      </div>}
      {!fixed && !feed && !!data?.batches?.length && <div className="max-h-52 space-y-2 overflow-auto p-4">
        <h3 className="font-medium">{uiText('assessUI_manual', { task })}</h3>
        {data.batches.map(b => <div key={b.id} className="flex flex-wrap items-center gap-1">
          <Button variant={filter.batch === b.id ? 'secondary' : 'ghost'} size="sm" onClick={() => reset(b.id)}>{b.target && (rules.data?.categories?.find(r => r.id === b.target)?.name ?? uiText('assessUI_single')) + " · "}{time(b.created)} · {num(b.done)}/{num(b.total)} {uiText('channel_done')}</Button>
          <span className="mr-auto text-xs text-muted-foreground">{b.failed > 0 && uiText('assessUI_failed', { n: num(b.failed) }) + ' '}{b.running > 0 && states.running + ' '}{b.pending > 0 && states.queued + ' '}{b.paused > 0 && states.paused + ' '}{b.total > b.done + b.failed + b.running + b.pending + b.paused && uiText('delivery_cancelled')}</span>
          {!!(b.pending || b.paused) && Object.entries({ [b.paused ? 'resume' : 'pause']: b.paused ? uiText('common_restore') : uiText('scheduled_pause'), cancel: uiText('assessUI_cancel') }).map(([command, label]) =>
            <Button key={command} size="sm" variant="outline" disabled={action.isPending} onClick={() => action.mutate({ command, batch: b.id })}>{label}</Button>)}
        </div>)}
      </div>}
    </SettingCard>
    <Dialog open={dialog === 'trial' || dialog === 'weights'} onOpenChange={open => { if (!open) setDialog('') }}>
      {!rules.data ? <DialogContent aria-describedby={undefined}><DialogTitle>{rules.isError ? uiText('assessUI_ruleError') : uiText('assessUI_ruleLoading')}</DialogTitle></DialogContent> :
        dialog === 'trial' ? <TrialDialog filter={{ ...filter, ids: ids.length ? ids : fixed }} rules={rules.data} available={ids.length || visible} /> :
          <ScoringEditor rules={rules.data} close={() => setDialog('')} />}
    </Dialog>
    <Dialog open={dialog === 'rules'} onOpenChange={open => { if (!open) setDialog('') }}>
      {rules.data ? <RulesEditor preference={rules.data.preference} rules={rules.data.categories ?? []} close={() => setDialog('')} /> :
        <DialogContent aria-describedby={undefined}><DialogTitle>{rules.isError ? uiText('assessUI_ruleError') : uiText('assessUI_ruleLoading')}</DialogTitle></DialogContent>}
    </Dialog>
    <Dialog open={dialog === 'queue'} onOpenChange={open => { if (!open) setDialog('') }}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader><DialogTitle>{uiText('assessUI_launch', { task })}</DialogTitle></DialogHeader>
        <DialogBody className="space-y-3 text-sm">
          <SearchableSelect className="w-full" label={uiText('assessUI_mode')} options={options(selected ? { [mode]: modes[mode] } : filter.batch ? { failed: modes.failed, force: modes.force } : modes)} value={mode} onValueChange={setMode} />
          {!selected && !filter.batch && <label className="flex items-center gap-2">
            <Checkbox checked={joint} onCheckedChange={v => setJoint(v === true)} />{uiText('assessUI_joint', { task: filter.task === 'featured' ? uiText('articleConfig_classification') : uiText('articleConfig_featured') })}
          </label>}
          {joint && <p>{second.isError ? uiText('assessUI_otherError') : second.data?.blocked ? articleAIErrorMessage(new Error(second.data.blocked)) :
            (filter.task === 'featured' ? uiText('articleConfig_classification') : uiText('articleConfig_featured')) + ' · ' + uiText('storageView_articles', { n: num(secondCount) })}</p>}
          {ids.length > 0 && subset.isError ? <p role="alert">{uiText('assessUI_selectionError')}</p> :
            <p>{uiText('assessUI_cost', {
              scope: [ids.length ? uiText('assessUI_checked') : filter.batch ? uiText('assessUI_batch') : uiText('assessUI_scope'), selected && states[selected]].filter(Boolean).join(' · '),
              total: num(ids.length || visible), eligible: num(eligible),
            })}</p>}
          {mode === 'force' && <p className="text-destructive">{uiText('assessUI_warning')}</p>}
          {action.error && <p role="alert">{articleAIErrorMessage(action.error)}</p>}
        </DialogBody>
        <DialogFooter><Button variant="outline" onClick={() => setDialog('')}>{uiText('list_cancel')}</Button><Button disabled={eligible + secondCount <= 0 || action.isPending || (joint && (!second.data || !!second.data.blocked)) || (ids.length > 0 && !subset.data)} onClick={() => action.mutate({ command: 'queue', batch: '' })}>{uiText('shell_queue', {scope: uiText(joint ? 'shell_items' : 'shell_articles', {total: String(joint ? eligible + secondCount : eligible)})})}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </SettingSection>
}
