import { useUI } from '@/i18n'
import { setOverviewTranslation, useOverviewTranslation } from './overview-translation'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { TabsTrigger } from '@/components/ui/tabs'
import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { ModelBrand } from '@/features/settings/ModelMetadata'
import { ConfirmDialog, SettingCard, SettingEmpty, SettingRow, SettingSection, StatusBadge } from '@/features/settings/settings-primitives'
import { aiConfigurationKey } from '@/lib/ai-configuration'
import { invalidateRSS } from '@/lib/refresh'
import {
  defaultTranslationLanguages,
  localizedProviders,
  translationAPI,
  translationErrorMessage,
  type ProviderConfig,
  type TestResult,
} from '@/lib/translation-api'
import * as aiConfigAPI from '../../../bindings/github.com/coolerks/Fealdhord/internal/aiconfig/api'
import { SetTranslationMethod } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articleai/api'
import { useArticleAISettings, useArticleAISettingsQueue } from './settings-query'
import {
  FreeProviderTestRow,
  isProviderConfigured,
  ProviderConfigDialog,
  providerGuides,
  ProviderTestBanner,
} from './TranslationProviderConfig'

export const translationProviderConfigsKey = ['translation', 'provider-configs'] as const

const autoSaveDelayMs = 500

function parseBatchKiB(raw: string) {
  if (raw === '') return 0
  if (!/^\d+$/.test(raw)) return null
  const value = Number(raw)
  return Number.isSafeInteger(value) && value >= 1 && value <= 1024 ? value : null
}

function providerEditionLabel(id: string, edition?: string) {
  if (!edition) return ''
  return providerGuides[id]?.editions?.find(item => item.value === edition)?.label ?? ''
}

export function TranslationSettings() {
  const uiText = useUI()
  const defaultTranslationProviders = localizedProviders(uiText)
  const byokProviders = defaultTranslationProviders.filter(item => item.group === 'byok')
  const freeProviders = defaultTranslationProviders.filter(item => item.group === 'free')
  const providerLabel = (id: string) => defaultTranslationProviders.find(item => item.id === id)?.label ?? id
  const overviewTranslation = useOverviewTranslation()
  const cache = useQueryClient()
  const settings = useArticleAISettings()
  const { value, currentValue, unmountedRef, saveError, enqueueSave } = useArticleAISettingsQueue(settings.data)
  const providerConfigsQuery = useQuery({
    queryKey: translationProviderConfigsKey,
    queryFn: async () => (await translationAPI.listProviderConfigs()) ?? [],
    retry: false,
  })
  const aiConfig = useQuery({
    queryKey: aiConfigurationKey,
    queryFn: () => aiConfigAPI.List(),
    retry: false,
  })

  const [dialogState, setDialogState] = useState<{ mode: 'add' } | { mode: 'edit'; config: ProviderConfig } | null>(null)
  const [deleting, setDeleting] = useState<ProviderConfig | null>(null)
  const [testingId, setTestingId] = useState<string | null>(null)
  const [testResults, setTestResults] = useState<Record<string, TestResult>>({})
  const [batchDraft, setBatchDraft] = useState<string | undefined>(undefined)
  const [translationPromptDraft, setTranslationPromptDraft] = useState<string | null>(null)
  const [savingPrompt, setSavingPrompt] = useState(false)
  const [savingEngine, setSavingEngine] = useState(false)
  const [assignError, setAssignError] = useState('')
  const batchTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const pendingBatchCommitRef = useRef<(() => void) | undefined>(undefined)
  const latestBatchSave = useRef<symbol | undefined>(undefined)

  useEffect(() => () => {
    if (batchTimerRef.current) {
      clearTimeout(batchTimerRef.current)
      batchTimerRef.current = undefined
    }
    const commit = pendingBatchCommitRef.current
    pendingBatchCommitRef.current = undefined
    commit?.()
  }, [])

  const deleteProvider = useMutation({
    mutationFn: (id: string) => translationAPI.deleteProviderConfig(id),
    onSuccess: (_data, id) => {
      setDeleting(null)
      setTestResults(prev => {
        if (!(id in prev)) return prev
        const next = { ...prev }
        delete next[id]
        return next
      })
      cache.setQueryData<ProviderConfig[]>(translationProviderConfigsKey, prev => (prev ?? []).filter(item => item.id !== id))
      void invalidateRSS(cache)
    },
    onError: cause => { setAssignError(translationErrorMessage(cause)) },
  })

  if (!value) {
    return settings.isError ? (
      <SettingCard divided={false}>
        <SettingEmpty title={uiText('translateUI_loadError')} action={<Button size="sm" variant="outline" onClick={() => void settings.refetch()}>{uiText('translateUI_reload')}</Button>} />
      </SettingCard>
    ) : <p role="status" className="text-[13px] text-muted-foreground">{uiText('translateUI_loading')}</p>
  }

  const configuredProviders = providerConfigsQuery.data ?? []
  const configuredIds = new Set(configuredProviders.map(item => item.id))
  const remainingBYOKIds = byokProviders.map(item => item.id).filter(id => !configuredIds.has(id))

  const aiProviders = aiConfig.data?.providers ?? []
  const aiModels = aiConfig.data?.models ?? []
  const activeAIModels = aiModels.filter(item => item.enabled && aiProviders.some(service => service.id === item.providerId && service.enabled))
  const assignedModelId = aiConfig.data?.assignments?.find(item => item.task === 'translation')?.modelId ?? ''

  const translationEngine = value.translationEngine || 'ai'
  const missingProvider = byokProviders.some(provider => provider.id === translationEngine) &&
    providerConfigsQuery.isSuccess && !configuredIds.has(translationEngine)
  const isAI = translationEngine === 'ai'
  const isFree = translationEngine === 'microsoft_edge' || translationEngine === 'google_free'
  const selectedEngineValue = isAI ? (assignedModelId ? `ai:${assignedModelId}` : '') : translationEngine

  const selectedProviderMeta = defaultTranslationProviders.find(item => item.id === translationEngine) ?? defaultTranslationProviders[0]
  const currentTargetLang = value.translationTargetLang || 'zh-CN'
  const targetLangSupported = !selectedProviderMeta.supportedLanguages || selectedProviderMeta.supportedLanguages.includes(currentTargetLang)

  const engineOptions = [
    ...freeProviders.map(item => ({
      value: item.id,
      label: item.label,
      keywords: [item.id, ...(item.aliases ?? [])],
    })),
    ...configuredProviders.map(cfg => {
      const meta = defaultTranslationProviders.find(item => item.id === cfg.id)
      return {
        value: cfg.id,
        label: meta?.label ?? cfg.id,
        keywords: [cfg.id, ...(meta?.aliases ?? [])],
        disabled: !isProviderConfigured(cfg.id, cfg),
      }
    }),
    ...activeAIModels.map(item => {
      const providerName = aiProviders.find(service => service.id === item.providerId)?.name ?? ''
      return {
        value: `ai:${item.id}`,
        label: providerName ? `${item.displayName} · ${providerName}` : item.displayName,
        keywords: ['ai', '模型', item.name, item.displayName, providerName],
        graphic: <ModelBrand brand={item.metadata?.brand} override={item.metadata?.brandOverride} />,
      }
    }),
  ]

  if (isAI && assignedModelId && !activeAIModels.some(item => item.id === assignedModelId)) {
    const inactiveModel = aiModels.find(item => item.id === assignedModelId)
    engineOptions.unshift({
      value: `ai:${assignedModelId}`,
      label: uiText('modelUI_inactive', { name: inactiveModel?.displayName ?? uiText('translateUI_ai') }),
      keywords: ['ai', inactiveModel?.name ?? ''],
      disabled: true,
    } as typeof engineOptions[number])
  } else if (!isAI && !isFree && !configuredIds.has(translationEngine)) {
    engineOptions.unshift({
      value: translationEngine,
      label: uiText('translateUI_missing', { name: providerLabel(translationEngine) }),
      keywords: [translationEngine],
      disabled: true,
    } as typeof engineOptions[number])
  }

  const targetLangOptions = defaultTranslationLanguages.map(item => ({
    value: item.code,
    label: item.label,
    keywords: [item.code, item.promptName],
  }))

  const translationBatchKiB = value.translationBatchKiB ?? 0
  const batchRaw = batchDraft ?? (translationBatchKiB === 0 ? '' : String(translationBatchKiB))
  const validBatchSize = parseBatchKiB(batchRaw) !== null

  const savedTranslationPrompt = value.translationPrompt ?? ''
  const translationPromptValue = translationPromptDraft ?? savedTranslationPrompt
  const translationPromptDirty = translationPromptDraft !== null && translationPromptDraft !== savedTranslationPrompt

  function clearBatchTimer() {
    if (batchTimerRef.current) {
      clearTimeout(batchTimerRef.current)
      batchTimerRef.current = undefined
    }
    pendingBatchCommitRef.current = undefined
  }

  function commitBatchKiB(raw: string) {
    clearBatchTimer()
    const parsed = parseBatchKiB(raw)
    if (parsed === null) return
    if (!unmountedRef.current) setBatchDraft(undefined)
    const current = currentValue() ?? value!
    if (parsed === (current.translationBatchKiB ?? 0)) return
    const save = Symbol('translationBatchKiB')
    latestBatchSave.current = save
    enqueueSave(item => ({ ...item, translationBatchKiB: parsed }), {
      onError: () => {
        if (!unmountedRef.current && latestBatchSave.current === save) setBatchDraft(current => current ?? raw)
      },
    })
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

  async function runProviderTest(id: string) {
    setTestingId(id)
    try {
      const res = await translationAPI.testProvider(id, null)
      if (!unmountedRef.current) setTestResults(prev => ({ ...prev, [id]: res }))
    } catch (error) {
      if (!unmountedRef.current) {
        setTestResults(prev => ({
          ...prev,
          [id]: { ok: false, latencyMs: 0, errorCode: 'ProviderHTTPError', errorDetail: translationErrorMessage(error) },
        }))
      }
    } finally {
      if (!unmountedRef.current) setTestingId(current => (current === id ? null : current))
    }
  }

  function handleEngineChange(next: string) {
    if (!next || next === selectedEngineValue || savingEngine) return
    const engine = next.startsWith('ai:') ? 'ai' : next
    const modelId = engine === 'ai' ? next.slice(3) : ''
    setSavingEngine(true)
    setAssignError('')
    enqueueSave(current => current, {
      commit: current => SetTranslationMethod(engine, modelId, current.revision),
      failureMessage: uiText('translateUI_switchError'),
      onSuccess: () => {
        if (!unmountedRef.current) setSavingEngine(false)
        if (modelId) {
          cache.setQueryData<typeof aiConfig.data>(aiConfigurationKey, current => current && ({
            ...current, assignments: [...(current.assignments ?? []).filter(item => item.task !== 'translation'), { task: 'translation', modelId }],
          }))
          void cache.invalidateQueries({ queryKey: aiConfigurationKey })
        }
      },
      onError: () => {
        if (!unmountedRef.current) setSavingEngine(false)
      },
    })
  }

  return (
    <div className="space-y-6">
      <SettingSection
        title={uiText('translateUI_providers')}
        actions={
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={remainingBYOKIds.length === 0 || deleteProvider.isPending}
            onClick={() => setDialogState({ mode: 'add' })}
          >
            <AnimatedGlyph meaning="plus" />{uiText('translateUI_add')}
          </Button>
        }
      >
        <SettingCard>
          {providerConfigsQuery.isError ? (
            <SettingEmpty
              title={uiText('translateUI_providerError')}
              action={<Button size="sm" variant="outline" onClick={() => void providerConfigsQuery.refetch()}>{uiText('reader_retry')}</Button>}
            />
          ) : configuredProviders.length === 0 ? (
            <SettingEmpty icon={<AnimatedGlyph meaning="server" />} title={uiText('translateUI_empty')} />
          ) : configuredProviders.map(cfg => {
            const configured = isProviderConfigured(cfg.id, cfg)
            const editionText = providerEditionLabel(cfg.id, cfg.edition)
            const testResult = testResults[cfg.id]
            const isTesting = testingId === cfg.id
            return (
              <SettingRow key={cfg.id}>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-medium">{providerLabel(cfg.id)}</span>
                    <StatusBadge tone={configured ? 'active' : 'muted'}>
                      {configured ? [uiText('translateUI_configured'), cfg.secretMasked].filter(Boolean).join(' · ') : uiText('translateUI_noKey')}
                    </StatusBadge>
                    {editionText && <StatusBadge tone="muted">{editionText}</StatusBadge>}
                  </div>
                  {(cfg.region || cfg.endpoint) && (
                    <p className="truncate text-xs text-muted-foreground">
                      {[cfg.region, cfg.endpoint].filter(Boolean).join(' · ')}
                    </p>
                  )}
                  {testResult && <div className="pt-1"><ProviderTestBanner result={testResult} /></div>}
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={!configured || isTesting || deleteProvider.isPending}
                    onClick={() => void runProviderTest(cfg.id)}
                  >
                    {isTesting ? uiText('backupUI_testing') : uiText('backupUI_test')}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={deleteProvider.isPending}
                    onClick={() => setDialogState({ mode: 'edit', config: cfg })}
                  >
                    {uiText('menu_edit')}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={deleteProvider.isPending}
                    onClick={() => setDeleting(cfg)}
                  >
                    {uiText('common_delete')}
                  </Button>
                </div>
              </SettingRow>
            )
          })}
        </SettingCard>
      </SettingSection>

      <SettingSection title={uiText('reader_settings')}>
        {missingProvider && <FieldError>{uiText('translateUI_gone')}</FieldError>}
        <SettingCard>
          <SettingRow>
            <FieldLabel htmlFor="translation-engine" className="font-normal">{uiText('translateUI_method')}</FieldLabel>
            <SearchableSelect
              id="translation-engine"
              label={uiText('translateUI_method')}
              className="min-w-56 max-w-[65%]"
              placeholder={uiText('translateUI_choose')}
              disabled={savingEngine}
              value={selectedEngineValue}
              options={engineOptions}
              onValueChange={handleEngineChange}
            />
          </SettingRow>
          {isFree && <FreeProviderTestRow engineId={translationEngine} />}
          <SettingRow>
            <FieldLabel htmlFor="automatic-translate" className="font-normal">{uiText('translateUI_automatic')}</FieldLabel>
            <Switch
              id="automatic-translate"
              checked={value.autoTranslate}
              onCheckedChange={autoTranslate => enqueueSave(current => ({ ...current, autoTranslate }))}
            />
          </SettingRow>
          <SettingRow>
            <div className="min-w-0">
              <FieldLabel htmlFor="translation-target-lang" className="font-normal">{uiText('tools_language')}</FieldLabel>
              <p className="text-xs text-muted-foreground">{uiText('translateUI_scopeHint')}</p>
              {!targetLangSupported && (
                <FieldError>{uiText('translateUI_unsupported')}</FieldError>
              )}
            </div>
            <SearchableSelect
              id="translation-target-lang"
              label={uiText('tools_language')}
              className="min-w-44"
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
            <FieldLabel id="auto-translate-scope-label" className="font-normal">{uiText('translateUI_scope')}</FieldLabel>
            <ChoiceTabs
              aria-labelledby="auto-translate-scope-label"
              value={value.autoTranslateScope === 'full' ? 'full' : 'summary'}
              onValueChange={next => {
                if ((next === 'summary' || next === 'full') && next !== (value.autoTranslateScope === 'full' ? 'full' : 'summary')) {
                  enqueueSave(current => ({ ...current, autoTranslateScope: next }))
                }
              }}
            >
              <TabsTrigger value="summary"><AnimatedGlyph meaning="book-text" />{uiText('translateUI_summary')}</TabsTrigger>
              <TabsTrigger value="full"><AnimatedGlyph meaning="scan-text" />{uiText('translateUI_full')}</TabsTrigger>
            </ChoiceTabs>
          </SettingRow>
          <SettingRow>
            <FieldLabel htmlFor="overview-translate" className="font-normal">{uiText('translateUI_overview')}</FieldLabel>
            <Switch id="overview-translate" checked={overviewTranslation} onCheckedChange={setOverviewTranslation} />
          </SettingRow>
          <SettingRow>
            <FieldLabel htmlFor="translate-on-open" className="font-normal">{uiText('translateUI_open')}</FieldLabel>
            <Switch
              id="translate-on-open"
              checked={value.translateOnOpen}
              onCheckedChange={translateOnOpen => enqueueSave(current => ({ ...current, translateOnOpen }))}
            />
          </SettingRow>
          {isAI && (
            <>
              <SettingRow>
                <div>
                  <FieldLabel htmlFor="translation-batch-kib" className="font-normal">{uiText('translateUI_batch')}</FieldLabel>
                  <p id="translation-batch-hint" className="text-xs text-muted-foreground">{uiText('translateUI_batchHint')}</p>
                </div>
                <Input
                  id="translation-batch-kib"
                  type="number"
                  min={1}
                  max={1024}
                  step={1}
                  className="w-28"
                  aria-invalid={!validBatchSize || undefined}
                  aria-describedby="translation-batch-hint"
                  placeholder={uiText('hub_auto')}
                  value={batchRaw}
                  onChange={event => {
                    const next = event.target.value
                    setBatchDraft(next)
                    clearBatchTimer()
                    if (parseBatchKiB(next) !== null) {
                      pendingBatchCommitRef.current = () => commitBatchKiB(next)
                      batchTimerRef.current = setTimeout(() => {
                        batchTimerRef.current = undefined
                        pendingBatchCommitRef.current = undefined
                        commitBatchKiB(next)
                      }, autoSaveDelayMs)
                    }
                  }}
                  onBlur={event => commitBatchKiB(event.target.value)}
                  onKeyDown={event => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      commitBatchKiB(event.currentTarget.value)
                    }
                  }}
                />
              </SettingRow>
              <div className="p-3.5">
                <Field>
                  <FieldLabel htmlFor="translation-prompt">{uiText('translateUI_prompt')}</FieldLabel>
                  <Textarea
                    id="translation-prompt"
                    rows={2}
                    disabled={savingPrompt}
                    placeholder={uiText('translateUI_placeholder')}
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
                        {uiText('translateUI_discard')}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={savingPrompt}
                        onClick={saveTranslationPrompt}
                      >
                        {uiText('note_save')}
                      </Button>
                    </div>
                  )}
                </Field>
              </div>
            </>
          )}
        </SettingCard>
      </SettingSection>

      {(saveError || assignError) && <FieldError>{saveError || assignError}</FieldError>}
      {deleteProvider.isError && <FieldError>{translationErrorMessage(deleteProvider.error)}</FieldError>}

      {dialogState && (
        <ProviderConfigDialog
          mode={dialogState.mode}
          engineId={dialogState.mode === 'edit' ? dialogState.config.id : undefined}
          availableIds={dialogState.mode === 'add' ? remainingBYOKIds : undefined}
          initial={dialogState.mode === 'edit' ? dialogState.config : undefined}
          open={Boolean(dialogState)}
          onOpenChange={open => { if (!open) setDialogState(null) }}
          onSaved={saved => {
            cache.setQueryData<ProviderConfig[]>(translationProviderConfigsKey, prev => {
              const list = prev ?? []
              const idx = list.findIndex(item => item.id === saved.id)
              if (idx >= 0) {
                const next = [...list]
                next[idx] = saved
                return next
              }
              return [...list, saved].sort((a, b) => a.id.localeCompare(b.id))
            })
            setTestResults(prev => {
              if (!(saved.id in prev)) return prev
              const next = { ...prev }
              delete next[saved.id]
              return next
            })
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={open => { if (!open) setDeleting(null) }}
        title={uiText('translateUI_delete')}
        description={deleting
          ? [uiText('translateUI_remove', { name: providerLabel(deleting.id) }),
            deleting.id === translationEngine && uiText('translateUI_pause')].filter(Boolean).join(' ')
          : ''}
        confirmLabel={uiText('common_delete')}
        busy={deleteProvider.isPending}
        onConfirm={() => { if (deleting) deleteProvider.mutate(deleting.id) }}
      />
    </div>
  )
}
