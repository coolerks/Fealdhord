import { useUI } from '@/i18n'
import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { SettingCard, SettingEmpty, SettingRow, SettingSection, StatusBadge } from '@/features/settings/settings-primitives'
import { libraryAPI } from '@/lib/library-api'
import { Evaluate, AssessmentRules } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articleai/api'
import type { Result, Settings } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articleai/models'
import { ScoreDetails } from './AssessmentTools'
import { AssessmentPanel } from './AssessmentPanel'
import { articleAIErrorMessage, useArticleAISettings, useArticleAISettingsQueue } from './settings-query'

const defaultSummary = { onOpen: false, hanLimit: 600, englishLimit: 350 }
const autoSaveDelayMs = 500

type AutoDraftFieldKey = 'hanLimit' | 'englishLimit' | 'requestsPerHour' | 'tokensPerHour' | 'prompt'
type ThresholdKey = 'minimumImportance' | 'minimumRelevance'

const budgetSettings = [
  { key: 'requestsPerHour', label: '每小时请求上限', min: 1, max: 1000, step: 1 },
  { key: 'tokensPerHour', label: '每小时估算输入 token 上限', min: 1000, max: 2000000, step: 1 },
] as const

const thresholdSettings = [
  { key: 'minimumImportance', label: '旧版评分最低重要性' },
  { key: 'minimumRelevance', label: '旧版评分最低相关性' },
] as const

function parseBoundedInt(raw: string, min: number, max: number) {
  if (!/^\d+$/.test(raw)) return null
  const value = Number(raw)
  return Number.isSafeInteger(value) && value >= min && value <= max ? value : null
}

export function ArticleAISettings() {
  const uiText = useUI()
  const settings = useArticleAISettings()
  const { value, currentValue, unmountedRef, saving, saveError, enqueueSave } = useArticleAISettingsQueue(settings.data)
  const [fieldDrafts, setFieldDrafts] = useState<Partial<Record<AutoDraftFieldKey, string>>>({})
  const [sliderDrafts, setSliderDrafts] = useState<Partial<Record<ThresholdKey, number>>>({})
  const [sample, setSample] = useState('')
  const [task, setTask] = useState('classification')
  const [testing, setTesting] = useState(false)
  const [sampleOpen, setSampleOpen] = useState(false)
  const [result, setResult] = useState<Result>()
  const [error, setError] = useState('')
  const active = useRef<ReturnType<typeof Evaluate> | null>(null)
  const timersRef = useRef<Partial<Record<AutoDraftFieldKey, ReturnType<typeof setTimeout>>>>({})
  const pendingCommitsRef = useRef<Partial<Record<AutoDraftFieldKey, () => void>>>({})
  const latestFieldSave = useRef<Partial<Record<AutoDraftFieldKey, symbol>>>({})

  const trialRules = useQuery({
    queryKey: ['article-ai', 'assessment', 'rules'], queryFn: () => AssessmentRules(), enabled: sampleOpen, retry: false,
  })
  const samples = useQuery({
    queryKey: ['article-ai', 'samples'],
    queryFn: ({ signal }) => libraryAPI.list({ scope: { kind: 'all' }, sort: 'published_desc', limit: 20 }, signal),
    enabled: sampleOpen,
    retry: false,
  })

  useEffect(() => () => {
    for (const key of Object.keys(timersRef.current) as AutoDraftFieldKey[]) {
      const timer = timersRef.current[key]
      if (timer) clearTimeout(timer)
      delete timersRef.current[key]
      const commit = pendingCommitsRef.current[key]
      delete pendingCommitsRef.current[key]
      commit?.()
    }
    const request = active.current
    active.current = null
    if (request) void request.cancel()
  }, [])

  function clearFieldTimer(key: AutoDraftFieldKey) {
    const timer = timersRef.current[key]
    if (timer) clearTimeout(timer)
    delete timersRef.current[key]
    delete pendingCommitsRef.current[key]
  }

  function clearFieldDraft(key: AutoDraftFieldKey) {
    if (unmountedRef.current) return
    setFieldDrafts(prev => {
      if (!(key in prev)) return prev
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  function enqueueFieldSave(key: AutoDraftFieldKey, raw: string, apply: (current: Settings) => Settings) {
    const save = Symbol(key)
    latestFieldSave.current[key] = save
    enqueueSave(apply, {
      onError: () => {
        if (!unmountedRef.current && latestFieldSave.current[key] === save) {
          setFieldDrafts(previous => key in previous ? previous : { ...previous, [key]: raw })
        }
      },
    })
  }

  function scheduleFieldCommit(key: AutoDraftFieldKey, commit: () => void) {
    clearFieldTimer(key)
    pendingCommitsRef.current[key] = commit
    timersRef.current[key] = setTimeout(() => {
      delete timersRef.current[key]
      delete pendingCommitsRef.current[key]
      commit()
    }, autoSaveDelayMs)
  }

  function cancel() {
    const request = active.current
    active.current = null
    if (request) void request.cancel()
    setTesting(false)
  }

  async function evaluate(preview: boolean) {
    if (active.current || !sample) return
    const request = Evaluate({ articleId: sample, task, preview })
    active.current = request
    setTesting(true)
    setResult(undefined)
    setError('')
    try {
      const response = await request
      if (active.current === request) setResult(response)
    } catch (cause) {
      if (active.current === request) setError(articleAIErrorMessage(cause))
    } finally {
      if (active.current === request) {
        active.current = null
        setTesting(false)
      }
    }
  }

  if (!value) {
    return settings.isError ? (
      <SettingCard divided={false}>
        <SettingEmpty title="无法读取文章 AI 设置" action={<Button size="sm" variant="outline" onClick={() => void settings.refetch()}>重新读取文章 AI 设置</Button>} />
      </SettingCard>
    ) : <p role="status" className="text-[13px] text-muted-foreground">正在读取文章 AI 设置…</p>
  }

  const busy = saving || testing
  const summary = value.summary ?? defaultSummary
  const enabled = task === 'classification' ? settings.data?.classification : settings.data?.featured
  const showRules = value.classification || value.featured || value.autoTranslate || value.translateOnOpen

  function commitSummaryLimit(key: 'hanLimit' | 'englishLimit', raw: string) {
    clearFieldTimer(key)
    const parsed = parseBoundedInt(raw, 1, Number.MAX_SAFE_INTEGER)
    if (parsed === null) return
    clearFieldDraft(key)
    const current = currentValue() ?? value!
    if (parsed === (current.summary ?? defaultSummary)[key]) return
    enqueueFieldSave(key, raw, item => ({
      ...item,
      summary: { ...(item.summary ?? defaultSummary), [key]: parsed },
    }))
  }

  function commitBudget(key: 'requestsPerHour' | 'tokensPerHour', min: number, max: number, raw: string) {
    clearFieldTimer(key)
    const parsed = parseBoundedInt(raw, min, max)
    if (parsed === null) return
    clearFieldDraft(key)
    const current = currentValue() ?? value!
    if (parsed === current[key]) return
    enqueueFieldSave(key, raw, item => ({ ...item, [key]: parsed }))
  }

  function commitClassificationPrompt(raw: string) {
    clearFieldTimer('prompt')
    clearFieldDraft('prompt')
    const current = currentValue() ?? value!
    if (raw.trim() === current.prompt) return
    enqueueFieldSave('prompt', raw, item => ({ ...item, prompt: raw }))
  }

  return <div className="space-y-6">
    <div className="space-y-6">
      <AssessmentPanel requests={value.requestsPerHour} tokens={value.tokensPerHour} />
      <SettingSection title="自动评估">
        <SettingCard>
          <SettingRow>
            <FieldLabel htmlFor="automatic-classification" className="font-normal">自动分类</FieldLabel>
            <Switch id="automatic-classification" disabled={testing} checked={value.classification}
              onCheckedChange={classification => enqueueSave(current => ({ ...current, classification }))} />
          </SettingRow>
          <SettingRow>
            <FieldLabel htmlFor="automatic-featured" className="font-normal">精选评分</FieldLabel>
            <Switch id="automatic-featured" disabled={testing} checked={value.featured}
              onCheckedChange={featured => enqueueSave(current => ({ ...current, featured }))} />
          </SettingRow>
        </SettingCard>
      </SettingSection>

      <SettingSection title={uiText('reader_articleSummary')}>
        <SettingCard>
          <SettingRow>
            <FieldLabel htmlFor="summary-on-open" className="font-normal">{uiText('preview_summary')}</FieldLabel>
            <Switch id="summary-on-open" disabled={testing} checked={summary.onOpen}
              onCheckedChange={onOpen => enqueueSave(current => ({ ...current, summary: { ...(current.summary ?? defaultSummary), onOpen } }))} />
          </SettingRow>
          {([
            { key: 'hanLimit', label: '中文短文阈值（字）' },
            { key: 'englishLimit', label: '英文短文阈值（词）' },
          ] as const).map(({ key, label }) => {
            const raw = fieldDrafts[key] ?? (summary[key] > 0 ? String(summary[key]) : '')
            const valid = parseBoundedInt(raw, 1, Number.MAX_SAFE_INTEGER) !== null
            return (
              <SettingRow key={key}>
                <FieldLabel htmlFor={`summary-${key}`} className="font-normal">{label}</FieldLabel>
                <Input id={`summary-${key}`} type="number" min={1} max={Number.MAX_SAFE_INTEGER} step={1}
                  className="w-28" disabled={testing} required
                  aria-invalid={!valid || undefined}
                  value={raw}
                  onChange={event => {
                    const next = event.target.value
                    setFieldDrafts(prev => ({ ...prev, [key]: next }))
                    if (parseBoundedInt(next, 1, Number.MAX_SAFE_INTEGER) !== null) {
                      scheduleFieldCommit(key, () => commitSummaryLimit(key, next))
                    } else {
                      clearFieldTimer(key)
                    }
                  }}
                  onBlur={event => commitSummaryLimit(key, event.target.value)}
                  onKeyDown={event => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      commitSummaryLimit(key, event.currentTarget.value)
                    }
                  }} />
              </SettingRow>
            )
          })}
        </SettingCard>
      </SettingSection>

      {showRules && (
        <SettingSection title="规则与预算">
          <SettingCard>
            {value.classification && (
              <div className="p-3.5">
                <Field>
                  <FieldLabel htmlFor="classification-prompt">分类提示词</FieldLabel>
                  <Textarea
                    id="classification-prompt"
                    rows={3}
                    disabled={testing}
                    value={fieldDrafts.prompt ?? value.prompt}
                    maxLength={4096}
                    onChange={event => {
                      const next = event.target.value
                      setFieldDrafts(prev => ({ ...prev, prompt: next }))
                      scheduleFieldCommit('prompt', () => commitClassificationPrompt(next))
                    }}
                    onBlur={event => commitClassificationPrompt(event.target.value)}
                  />
                </Field>
              </div>
            )}
            {value.featured && thresholdSettings.map(({ key, label }) => {
              const current = sliderDrafts[key] ?? (Number.isFinite(value[key]) ? value[key] : 0)
              return (
                <div key={key} className="space-y-2.5 px-3.5 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <FieldLabel id={`article-ai-${key}`} className="font-normal">{label}</FieldLabel>
                    <span className="range-value text-xs">{current.toFixed(2)}</span>
                  </div>
                  <Slider
                    min={0}
                    max={1}
                    step={0.01}
                    disabled={testing}
                    value={[current]}
                    thumbProps={{ 'aria-labelledby': `article-ai-${key}`, 'aria-valuetext': current.toFixed(2) }}
                    onValueChange={([next]) => {
                      if (Number.isFinite(next)) {
                        setSliderDrafts(prev => ({ ...prev, [key]: Math.round(next * 100) / 100 }))
                      }
                    }}
                    onValueCommit={([next]) => {
                      setSliderDrafts(prev => {
                        if (!(key in prev)) return prev
                        const copy = { ...prev }
                        delete copy[key]
                        return copy
                      })
                      if (!Number.isFinite(next)) return
                      const rounded = Math.round(next * 100) / 100
                      if (rounded !== value[key]) {
                        enqueueSave(item => ({ ...item, [key]: rounded }))
                      }
                    }}
                  />
                </div>
              )
            })}
            <div className="grid grid-cols-1 gap-3 p-3.5 sm:grid-cols-2">
              {budgetSettings.map(({ key, label, min, max, step }) => {
                const raw = fieldDrafts[key] ?? (Number.isFinite(value[key]) ? String(value[key]) : '')
                const valid = parseBoundedInt(raw, min, max) !== null
                return (
                  <Field key={key}>
                    <FieldLabel htmlFor={`article-ai-${key}`}>{label}</FieldLabel>
                    <Input
                      id={`article-ai-${key}`}
                      type="number"
                      required
                      min={min}
                      max={max}
                      step={step}
                      disabled={testing}
                      aria-invalid={!valid || undefined}
                      value={raw}
                      onChange={event => {
                        const next = event.target.value
                        setFieldDrafts(prev => ({ ...prev, [key]: next }))
                        if (parseBoundedInt(next, min, max) !== null) {
                          scheduleFieldCommit(key, () => commitBudget(key, min, max, next))
                        } else {
                          clearFieldTimer(key)
                        }
                      }}
                      onBlur={event => commitBudget(key, min, max, event.target.value)}
                      onKeyDown={event => {
                        if (event.key === 'Enter') {
                          event.preventDefault()
                          commitBudget(key, min, max, event.currentTarget.value)
                        }
                      }}
                    />
                  </Field>
                )
              })}
            </div>
            <SettingRow className="bg-muted/25">
              <p className="min-w-0 flex-1 text-xs text-muted-foreground">
                启用后会向已分配模型发送近期文章标题、摘要和部分正文。自动分类还会发送分类名称、描述及自定义提示词。
              </p>
            </SettingRow>
          </SettingCard>
        </SettingSection>
      )}
      {saveError && <FieldError>{saveError}</FieldError>}
    </div>

    <SettingSection title="效果试跑">
      <SettingCard>
        <SettingRow>
          <span className="text-[13px]">选取近期文章测试当前分类或精选规则</span>
          <Button size="sm" variant="outline" onClick={() => setSampleOpen(true)}>
            <AnimatedGlyph meaning="flask" />试跑一篇文章
          </Button>
        </SettingRow>
      </SettingCard>
    </SettingSection>

    <Dialog open={sampleOpen} onOpenChange={open => { if (!open) { cancel(); setSampleOpen(false) } }}>
      {sampleOpen && (
        <DialogContent aria-describedby={undefined} className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>试跑文章 AI</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <FieldGroup>
            <Field>
              <FieldLabel htmlFor="article-ai-sample">近期样本</FieldLabel>
              <SearchableSelect
                id="article-ai-sample"
                label="近期样本"
                className="w-full"
                placeholder={uiText('reader_choose')}
                value={sample}
                onValueChange={next => { setSample(next); setResult(undefined); setError('') }}
                disabled={busy || !samples.data?.items.length}
                options={(samples.data?.items ?? []).map(article => ({ value: article.id, label: article.title || '无标题' }))}
              />
            </Field>
            {samples.isError && <Button size="sm" variant="ghost" onClick={() => void samples.refetch()}>重新读取样本</Button>}
            <Field>
              <FieldLabel htmlFor="article-ai-task">{uiText('common_purpose')}</FieldLabel>
              <SearchableSelect
                id="article-ai-task"
                label={uiText('common_purpose')}
                className="w-full"
                value={task}
                disabled={busy}
                onValueChange={next => { setTask(next); setResult(undefined); setError('') }}
                options={[{ value: 'classification', label: '分类' }, { value: 'featured', label: '精选' }]}
              />
            </Field>
            {error && <FieldError>{error}</FieldError>}
            {result && (
              <div role="status" className="space-y-2 rounded-lg border border-border bg-muted/35 p-3 text-[13px]">
                {result.cached ? (
                  <p>当前文章已评估。</p>
                ) : task === 'featured' ? (
                  <>
                    <ScoreDetails values={result.dimensions} evidence={result.evidence} />
                    {result.scores.reason && <p className="text-xs text-muted-foreground">{result.scores.reason}</p>}
                  </>
                ) : result.matches?.length ? (
                  <ul className="space-y-1.5">
                    {result.matches.map(item => (
                      <li key={item.id} className="flex flex-wrap items-baseline gap-2">
                        <StatusBadge tone="active">{item.name} · {Math.round(item.confidence * 100)}%</StatusBadge>
                        {item.confidence < (trialRules.data?.categories?.find(c => c.id === item.id)?.threshold ?? 0) && <span>未达阈值</span>}
                        {item.reason && <span className="text-xs text-muted-foreground">{item.reason}</span>}
                      </li>
                    ))}
                  </ul>
                ) : <p className="text-muted-foreground">无匹配分类。</p>}
              </div>
            )}
            </FieldGroup>
          </DialogBody>
          <DialogFooter>
            {testing && <Button type="button" size="sm" variant="ghost" onClick={cancel}>取消评估</Button>}
            <Button type="button" size="sm" variant="outline" disabled={busy || !sample} onClick={() => void evaluate(true)}>发送试跑</Button>
            <Button type="button" size="sm" disabled={busy || !sample || !enabled} onClick={() => void evaluate(false)}>评估并应用</Button>
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  </div>
}
