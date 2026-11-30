import { useEffect, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroupItem } from '@/components/ui/toggle-group'
import { SettingCard, SettingEmpty, SettingRow, SettingSection, StatusBadge } from '@/features/settings/settings-primitives'
import { libraryAPI } from '@/lib/library-api'
import { invalidateRSS } from '@/lib/refresh'
import { defaultTranslationLanguages, defaultTranslationProviders } from '@/lib/translation-api'
import { Evaluate, Save } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articleai/api'
import type { Result, Settings } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articleai/models'
import { articleAISettingsKey, useArticleAISettings } from './settings-query'
import { TranslationProviderRow } from './TranslationProviderConfig'

const defaultSummary = { onOpen: false, hanLimit: 600, englishLimit: 350 }
const autoSaveDelayMs = 500

type AutoDraftFieldKey = 'hanLimit' | 'englishLimit' | 'translationBatchKiB' | 'requestsPerHour' | 'tokensPerHour' | 'prompt'
type ThresholdKey = 'minimumImportance' | 'minimumRelevance'

type QueuedUpdate = {
  apply: (current: Settings) => Settings
  onSuccess?: (saved: Settings) => void
  onError?: () => void
}

const messages: Record<string, string> = {
  Busy: '文章 AI 正在运行，请稍后重试。',
  BudgetExceeded: '已达到一小时的请求预算。',
  ConfigurationError: '请先在用途分配中选择启用的模型。',
  Conflict: '配置或文章已变化，请重新载入后再试。',
  Disabled: '请先启用并保存对应功能。',
  InvalidModelOutput: '模型返回的内容格式无效。',
  NoCategories: '请先创建至少一个分类。',
  NotFound: '文章已删除或所属订阅已归档。',
  RateLimitError: '模型服务已限流，请稍后再试。',
  Timeout: '模型服务响应超时。',
  TooManyCategories: '自动分类目前最多支持 128 个分类。',
  ValidationError: '请检查预算、评分阈值和提示词长度。',
}

const budgetSettings = [
  { key: 'requestsPerHour', label: '每小时请求上限', min: 1, max: 1000, step: 1 },
  { key: 'tokensPerHour', label: '每小时估算输入 token 上限', min: 1000, max: 2000000, step: 1 },
] as const

const thresholdSettings = [
  { key: 'minimumImportance', label: '精选最低重要性' },
  { key: 'minimumRelevance', label: '精选最低相关性' },
] as const

function message(error: unknown) {
  const raw = error instanceof Error ? error.message : ''
  return Object.entries(messages).find(([code]) => raw.includes(code))?.[1] ?? '文章 AI 请求失败，请检查设置后重试。'
}

function parseBoundedInt(raw: string, min: number, max: number) {
  if (!/^\d+$/.test(raw)) return null
  const value = Number(raw)
  return Number.isSafeInteger(value) && value >= min && value <= max ? value : null
}

function parseBatchKiB(raw: string) {
  if (raw === '') return 0
  return parseBoundedInt(raw, 1, 1024)
}

export function ArticleAISettings() {
  const cache = useQueryClient()
  const settings = useArticleAISettings()
  const [optimistic, setOptimistic] = useState<Settings>()
  const [fieldDrafts, setFieldDrafts] = useState<Partial<Record<AutoDraftFieldKey, string>>>({})
  const [sliderDrafts, setSliderDrafts] = useState<Partial<Record<ThresholdKey, number>>>({})
  const [translationPromptDraft, setTranslationPromptDraft] = useState<string | null>(null)
  const [savingCount, setSavingCount] = useState(0)
  const [savingPrompt, setSavingPrompt] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [sample, setSample] = useState('')
  const [task, setTask] = useState('classification')
  const [testing, setTesting] = useState(false)
  const [sampleOpen, setSampleOpen] = useState(false)
  const [result, setResult] = useState<Result>()
  const [error, setError] = useState('')
  const active = useRef<ReturnType<typeof Evaluate> | null>(null)
  const latestRef = useRef<Settings | undefined>(undefined)
  const inFlightRef = useRef(false)
  const queueRef = useRef<QueuedUpdate[]>([])
  const timersRef = useRef<Partial<Record<AutoDraftFieldKey, ReturnType<typeof setTimeout>>>>({})
  const pendingCommitsRef = useRef<Partial<Record<AutoDraftFieldKey, () => void>>>({})
  const unmountedRef = useRef(false)

  if (!inFlightRef.current && settings.data) {
    latestRef.current = settings.data
  }

  const samples = useQuery({
    queryKey: ['article-ai', 'samples'],
    queryFn: ({ signal }) => libraryAPI.list({ scope: { kind: 'all' }, sort: 'published_desc', limit: 20 }, signal),
    enabled: sampleOpen,
    retry: false,
  })

  useEffect(() => () => {
    unmountedRef.current = true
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

  async function flushQueue() {
    if (inFlightRef.current) return
    const base = latestRef.current ?? settings.data
    if (!base || queueRef.current.length === 0) return
    const batch = queueRef.current.splice(0, queueRef.current.length)
    const next = batch.reduce((current, item) => item.apply(current), base)
    inFlightRef.current = true
    if (!unmountedRef.current) {
      setOptimistic(next)
      setSavingCount(count => count + 1)
      setSaveError('')
    }
    try {
      const saved = await Save(next)
      latestRef.current = saved
      cache.setQueryData(articleAISettingsKey, saved)
      for (const item of batch) item.onSuccess?.(saved)
      inFlightRef.current = false
      if (queueRef.current.length > 0) {
        void flushQueue()
      } else {
        if (!unmountedRef.current) setOptimistic(undefined)
        void invalidateRSS(cache)
      }
    } catch (cause) {
      inFlightRef.current = false
      const remaining = queueRef.current.splice(0, queueRef.current.length)
      for (const item of batch) item.onError?.()
      for (const item of remaining) item.onError?.()
      if (!unmountedRef.current) {
        setOptimistic(undefined)
        setSaveError(message(cause))
      }
    } finally {
      if (!unmountedRef.current) setSavingCount(count => Math.max(0, count - 1))
    }
  }

  function enqueueSave(apply: (current: Settings) => Settings, callbacks?: { onSuccess?: (saved: Settings) => void; onError?: () => void }) {
    queueRef.current.push({ apply, ...callbacks })
    if (inFlightRef.current && !unmountedRef.current) {
      setOptimistic(prev => {
        const base = prev ?? latestRef.current ?? settings.data
        return base ? apply(base) : prev
      })
    }
    void flushQueue()
  }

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
      if (active.current === request) setError(message(cause))
    } finally {
      if (active.current === request) {
        active.current = null
        setTesting(false)
      }
    }
  }

  const value = optimistic ?? settings.data
  if (!value) {
    return settings.isError ? (
      <SettingCard divided={false}>
        <SettingEmpty title="无法读取文章 AI 设置" action={<Button size="sm" variant="outline" onClick={() => void settings.refetch()}>重新读取文章 AI 设置</Button>} />
      </SettingCard>
    ) : <p role="status" className="text-[13px] text-muted-foreground">正在读取文章 AI 设置…</p>
  }

  const saving = savingCount > 0
  const busy = saving || testing
  const summary = value.summary ?? defaultSummary
  const translationBatchKiB = value.translationBatchKiB ?? 0
  const translationEngine = value.translationEngine || 'ai'
  const selectedProvider = defaultTranslationProviders.find(item => item.id === translationEngine) ?? defaultTranslationProviders[0]
  const currentTargetLang = value.translationTargetLang || 'zh-CN'
  const targetLangSupported = !selectedProvider.supportedLanguages || selectedProvider.supportedLanguages.includes(currentTargetLang)
  const providerOptions = defaultTranslationProviders.map(item => ({
    value: item.id,
    label: item.label,
    keywords: [item.id, ...(item.aliases ?? [])],
  }))
  const enabled = task === 'classification' ? settings.data?.classification : settings.data?.featured
  const showRules = value.classification || value.featured || value.autoTranslate || value.translateOnOpen
  const targetLangOptions = defaultTranslationLanguages.map(item => ({
    value: item.code,
    label: item.label,
    keywords: [item.code, item.promptName],
  }))

  const savedTranslationPrompt = value.translationPrompt ?? ''
  const translationPromptValue = translationPromptDraft ?? savedTranslationPrompt
  const translationPromptDirty = translationPromptDraft !== null && translationPromptDraft !== savedTranslationPrompt

  function commitSummaryLimit(key: 'hanLimit' | 'englishLimit', raw: string) {
    clearFieldTimer(key)
    const parsed = parseBoundedInt(raw, 1, Number.MAX_SAFE_INTEGER)
    if (parsed === null) return
    clearFieldDraft(key)
    const current = latestRef.current ?? value!
    if (parsed === (current.summary ?? defaultSummary)[key]) return
    enqueueSave(item => ({
      ...item,
      summary: { ...(item.summary ?? defaultSummary), [key]: parsed },
    }))
  }

  function commitBatchKiB(raw: string) {
    clearFieldTimer('translationBatchKiB')
    const parsed = parseBatchKiB(raw)
    if (parsed === null) return
    clearFieldDraft('translationBatchKiB')
    const current = latestRef.current ?? value!
    if (parsed === (current.translationBatchKiB ?? 0)) return
    enqueueSave(item => ({ ...item, translationBatchKiB: parsed }))
  }

  function commitBudget(key: 'requestsPerHour' | 'tokensPerHour', min: number, max: number, raw: string) {
    clearFieldTimer(key)
    const parsed = parseBoundedInt(raw, min, max)
    if (parsed === null) return
    clearFieldDraft(key)
    const current = latestRef.current ?? value!
    if (parsed === current[key]) return
    enqueueSave(item => ({ ...item, [key]: parsed }))
  }

  function commitClassificationPrompt(raw: string) {
    clearFieldTimer('prompt')
    clearFieldDraft('prompt')
    const current = latestRef.current ?? value!
    if (raw.trim() === current.prompt) return
    enqueueSave(item => ({ ...item, prompt: raw }))
  }

  function saveTranslationPrompt() {
    if (savingPrompt || translationPromptDraft === null) return
    const nextPrompt = translationPromptDraft
    setSavingPrompt(true)
    enqueueSave(
      current => ({ ...current, translationPrompt: nextPrompt }),
      {
        onSuccess: () => {
          if (!unmountedRef.current) {
            setTranslationPromptDraft(null)
            setSavingPrompt(false)
          }
        },
        onError: () => {
          if (!unmountedRef.current) setSavingPrompt(false)
        },
      },
    )
  }

  const batchRaw = fieldDrafts.translationBatchKiB ?? (translationBatchKiB === 0 ? '' : String(translationBatchKiB))
  const validBatchSize = parseBatchKiB(batchRaw) !== null

  return <div className="space-y-6">
    <div className="space-y-6">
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

      <SettingSection title="文章摘要">
        <SettingCard>
          <SettingRow>
            <FieldLabel htmlFor="summary-on-open" className="font-normal">打开文章时自动生成摘要</FieldLabel>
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

      <SettingSection title="文章翻译">
        <SettingCard>
          <SettingRow>
            <FieldLabel htmlFor="translation-engine" className="font-normal">翻译方式</FieldLabel>
            <SearchableSelect
              id="translation-engine"
              label="翻译方式"
              className="min-w-52"
              disabled={testing}
              value={translationEngine}
              options={providerOptions}
              onValueChange={next => {
                if (next !== translationEngine) enqueueSave(current => ({ ...current, translationEngine: next }))
              }}
            />
          </SettingRow>
          {translationEngine !== 'ai' && (
            <TranslationProviderRow engineId={translationEngine} disabled={testing} />
          )}
          <SettingRow>
            <FieldLabel htmlFor="automatic-translate" className="font-normal">新文章自动翻译</FieldLabel>
            <Switch id="automatic-translate" disabled={testing} checked={value.autoTranslate}
              onCheckedChange={autoTranslate => enqueueSave(current => ({ ...current, autoTranslate }))} />
          </SettingRow>
          <SettingRow>
            <div className="min-w-0">
              <FieldLabel htmlFor="translation-target-lang" className="font-normal">目标语言</FieldLabel>
              <p className="text-xs text-muted-foreground">同时用于文章摘要和翻译。</p>
              {!targetLangSupported && (
                <FieldError>当前翻译方式暂不支持译为该目标语言，请切换语言或翻译方式。</FieldError>
              )}
            </div>
            <SearchableSelect
              id="translation-target-lang"
              label="目标语言"
              className="min-w-44"
              disabled={testing}
              value={currentTargetLang}
              options={targetLangOptions}
              onValueChange={translationTargetLang => {
                if (translationTargetLang !== currentTargetLang) {
                  enqueueSave(current => ({ ...current, translationTargetLang }))
                }
              }}
            />
          </SettingRow>
          <SettingRow>
            <FieldLabel id="auto-translate-scope-label" className="font-normal">后台自动翻译范围</FieldLabel>
            <SegmentedControl
              size="sm"
              aria-labelledby="auto-translate-scope-label"
              disabled={testing}
              value={value.autoTranslateScope === 'full' ? 'full' : 'summary'}
              onValueChange={next => {
                if ((next === 'summary' || next === 'full') && next !== (value.autoTranslateScope === 'full' ? 'full' : 'summary')) {
                  enqueueSave(current => ({ ...current, autoTranslateScope: next }))
                }
              }}
            >
              <ToggleGroupItem value="summary"><AnimatedGlyph meaning="book-text" />标题与摘要</ToggleGroupItem>
              <ToggleGroupItem value="full"><AnimatedGlyph meaning="scan-text" />含全文</ToggleGroupItem>
            </SegmentedControl>
          </SettingRow>
          <SettingRow>
            <FieldLabel htmlFor="translate-on-open" className="font-normal">打开文章时自动翻译正文</FieldLabel>
            <Switch id="translate-on-open" disabled={testing} checked={value.translateOnOpen}
              onCheckedChange={translateOnOpen => enqueueSave(current => ({ ...current, translateOnOpen }))} />
          </SettingRow>
          {translationEngine === 'ai' && (
            <>
              <SettingRow>
                <div>
                  <FieldLabel htmlFor="translation-batch-kib" className="font-normal">单批正文上限（KiB）</FieldLabel>
                  <p id="translation-batch-hint" className="text-xs text-muted-foreground">留空使用自动上限 50 KiB，实际大小随模型预算调整。</p>
                </div>
                <Input id="translation-batch-kib" type="number" min={1} max={1024} step={1} className="w-28"
                  disabled={testing} aria-invalid={!validBatchSize || undefined} aria-describedby="translation-batch-hint"
                  placeholder="自动" value={batchRaw}
                  onChange={event => {
                    const next = event.target.value
                    setFieldDrafts(prev => ({ ...prev, translationBatchKiB: next }))
                    if (parseBatchKiB(next) !== null) {
                      scheduleFieldCommit('translationBatchKiB', () => commitBatchKiB(next))
                    } else {
                      clearFieldTimer('translationBatchKiB')
                    }
                  }}
                  onBlur={event => commitBatchKiB(event.target.value)}
                  onKeyDown={event => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      commitBatchKiB(event.currentTarget.value)
                    }
                  }} />
              </SettingRow>
              <div className="p-3.5">
                <Field>
                  <FieldLabel htmlFor="translation-prompt">翻译提示词</FieldLabel>
                  <Textarea
                    id="translation-prompt"
                    rows={2}
                    disabled={testing || savingPrompt}
                    placeholder="可选：术语表、语气或专有名词保留要求"
                    value={translationPromptValue}
                    maxLength={4096}
                    onChange={event => setTranslationPromptDraft(event.target.value)}
                  />
                  {translationPromptDirty && (
                    <div className="mt-2 flex items-center justify-end gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={savingPrompt}
                        onClick={() => setTranslationPromptDraft(null)}
                      >
                        放弃更改
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={savingPrompt}
                        onClick={saveTranslationPrompt}
                      >
                        保存
                      </Button>
                    </div>
                  )}
                </Field>
              </div>
            </>
          )}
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
        <DialogContent aria-describedby={undefined} className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>试跑文章 AI</DialogTitle>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="article-ai-sample">近期样本</FieldLabel>
              <SearchableSelect
                id="article-ai-sample"
                label="近期样本"
                className="w-full"
                placeholder="选择文章"
                value={sample}
                onValueChange={next => { setSample(next); setResult(undefined); setError('') }}
                disabled={busy || !samples.data?.items.length}
                options={(samples.data?.items ?? []).map(article => ({ value: article.id, label: article.title || '无标题' }))}
              />
            </Field>
            {samples.isError && <Button size="sm" variant="ghost" onClick={() => void samples.refetch()}>重新读取样本</Button>}
            <Field>
              <FieldLabel htmlFor="article-ai-task">评估用途</FieldLabel>
              <SearchableSelect
                id="article-ai-task"
                label="评估用途"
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
                    <div className="flex flex-wrap gap-2">
                      <StatusBadge tone="active">重要性 {result.scores.importance.toFixed(2)}</StatusBadge>
                      <StatusBadge tone="active">相关性 {result.scores.relevance.toFixed(2)}</StatusBadge>
                    </div>
                    {result.scores.reason && <p className="text-xs text-muted-foreground">{result.scores.reason}</p>}
                  </>
                ) : result.matches?.length ? (
                  <ul className="space-y-1.5">
                    {result.matches.map(item => (
                      <li key={item.id} className="flex flex-wrap items-baseline gap-2">
                        <StatusBadge tone="active">{item.name} · {Math.round(item.confidence * 100)}%</StatusBadge>
                        {item.reason && <span className="text-xs text-muted-foreground">{item.reason}</span>}
                      </li>
                    ))}
                  </ul>
                ) : <p className="text-muted-foreground">无匹配分类。</p>}
              </div>
            )}
            <DialogFooter>
              {testing && <Button type="button" size="sm" variant="ghost" onClick={cancel}>取消评估</Button>}
              <Button type="button" size="sm" variant="outline" disabled={busy || !sample} onClick={() => void evaluate(true)}>发送试跑</Button>
              <Button type="button" size="sm" disabled={busy || !sample || !enabled} onClick={() => void evaluate(false)}>评估并应用</Button>
            </DialogFooter>
          </FieldGroup>
        </DialogContent>
      )}
    </Dialog>
  </div>
}
