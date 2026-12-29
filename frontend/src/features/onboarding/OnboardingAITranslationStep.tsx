import { useLocale, useUI } from '@/i18n'
import { useEffect, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { RefreshCw } from 'lucide-react'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { SemanticButton } from '@/components/semantic-button'
import { Button } from '@/components/ui/button'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { TabsTrigger } from '@/components/ui/tabs'
import { SettingCard, SettingRow, SettingSection, StatusBadge } from '@/features/settings/settings-primitives'
import {
  FreeProviderTestRow,
  isProviderConfigured,
  ProviderConfigDialog,
  providerGuides,
  ProviderTestBanner,
} from '@/features/article-ai/TranslationProviderConfig'
import { useArticleAISettings, useArticleAISettingsQueue } from '@/features/article-ai/settings-query'
import { translationProviderConfigsKey } from '@/features/article-ai/TranslationSettings'
import { aiConfigurationKey } from '@/lib/ai-configuration'
import { invalidateRSS } from '@/lib/refresh'
import {
  localizedProviders,
  translationAPI,
  translationErrorMessage,
  translationLanguageOptions,
  uiLocaleToTranslationLang,
  type ProviderConfig,
  type TestResult,
} from '@/lib/translation-api'
import * as aiAPI from '../../../bindings/github.com/coolerks/Fealdhord/internal/aiconfig/api'
import type { Provider } from '../../../bindings/github.com/coolerks/Fealdhord/internal/aiconfig/models'
import type { CatalogModel } from '../../../bindings/github.com/coolerks/Fealdhord/internal/ai/models'
import { SetTranslationMethod } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articleai/api'

interface AIPreset {
  id: string
  label: string
  protocol: 'chat_completions' | 'responses' | 'messages'
  baseUrl: string
}

const AI_PRESETS: AIPreset[] = [
  { id: 'openai', label: 'OpenAI', protocol: 'responses', baseUrl: 'https://api.openai.com/v1' },
  { id: 'anthropic', label: 'Anthropic', protocol: 'messages', baseUrl: 'https://api.anthropic.com' },
  { id: 'deepseek', label: 'DeepSeek', protocol: 'chat_completions', baseUrl: 'https://api.deepseek.com/v1' },
  { id: 'gemini', label: 'Google Gemini', protocol: 'chat_completions', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai' },
  { id: 'openrouter', label: 'OpenRouter', protocol: 'chat_completions', baseUrl: 'https://openrouter.ai/api/v1' },
  { id: 'ollama', label: 'Ollama (Local)', protocol: 'chat_completions', baseUrl: 'http://127.0.0.1:11434/v1' },
]

function aiErrorKey(error: unknown) {
  const message = error instanceof Error ? error.message : ''
  if (message.includes('CredentialRequired')) return 'modelUI_credentialRequired' as const
  if (message.includes('CredentialError')) return 'modelUI_credentialError' as const
  if (message.includes('AuthenticationError')) return 'chatError_AuthenticationError' as const
  if (message.includes('RateLimitError')) return 'modelUI_rate' as const
  if (message.includes('Timeout')) return 'modelUI_timeout' as const
  if (message.includes('Provider')) return 'modelUI_providerError' as const
  if (message.includes('ValidationError')) return 'modelUI_validation' as const
  return 'modelUI_failed' as const
}

export function OnboardingAITranslationStep({
  isInitialRun = false,
  manualTargetLang = false,
  onManualTargetLang,
  onOpenProxy,
}: {
  isInitialRun?: boolean
  manualTargetLang?: boolean
  onManualTargetLang?: () => void
  onOpenProxy: () => void
}) {
  const uiText = useUI()
  const locale = useLocale()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<'ai' | 'translation'>('ai')

  // AI 服务状态（默认留空，不预填）
  const aiConfig = useQuery({ queryKey: aiConfigurationKey, queryFn: () => aiAPI.List(), retry: false })
  const [presetId, setPresetId] = useState('')
  const [providerName, setProviderName] = useState('')
  const [protocol, setProtocol] = useState<'chat_completions' | 'responses' | 'messages'>('chat_completions')
  const [baseUrl, setBaseUrl] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [modelId, setModelId] = useState('')
  const [modelDisplayName, setModelDisplayName] = useState('')
  const [savedProvider, setSavedProvider] = useState<Provider | null>(null)
  const [catalogModels, setCatalogModels] = useState<CatalogModel[]>([])
  const [catalogLoading, setCatalogLoading] = useState(false)
  const [catalogError, setCatalogError] = useState('')
  const [catalogFetched, setCatalogFetched] = useState(false)
  const [aiBusy, setAiBusy] = useState(false)
  const [aiStatus, setAiStatus] = useState<{ ok: boolean; message: string } | null>(null)

  // 翻译服务状态
  const articleSettings = useArticleAISettings()
  const { value: translationSettings, enqueueSave } = useArticleAISettingsQueue(articleSettings.data)
  const providerConfigsQuery = useQuery({
    queryKey: translationProviderConfigsKey,
    queryFn: async () => (await translationAPI.listProviderConfigs()) ?? [],
    retry: false,
  })
  const [dialogState, setDialogState] = useState<{ mode: 'add' } | { mode: 'edit'; config: ProviderConfig } | null>(null)
  const [testingId, setTestingId] = useState<string | null>(null)
  const [testResults, setTestResults] = useState<Record<string, TestResult>>({})
  const [savingEngine, setSavingEngine] = useState(false)
  const [engineError, setEngineError] = useState('')

  const syncedSuggestedRef = useRef<string | null>(null)
  useEffect(() => {
    if (!isInitialRun || manualTargetLang || !translationSettings) return
    const suggested = uiLocaleToTranslationLang(locale)
    if (syncedSuggestedRef.current === suggested) return
    syncedSuggestedRef.current = suggested
    if (suggested !== translationSettings.translationTargetLang) {
      enqueueSave(current => ({ ...current, translationTargetLang: suggested }))
    }
  }, [enqueueSave, isInitialRun, locale, manualTargetLang, translationSettings])

  const providers = aiConfig.data?.providers ?? []
  const models = aiConfig.data?.models ?? []
  const assignments = aiConfig.data?.assignments ?? []

  function applyPreset(nextId: string) {
    setPresetId(nextId)
    setSavedProvider(null)
    setCatalogModels([])
    setCatalogError('')
    setCatalogFetched(false)
    setAiStatus(null)
    const preset = AI_PRESETS.find(item => item.id === nextId)
    if (preset) {
      setProviderName(preset.label)
      setProtocol(preset.protocol)
      setBaseUrl(preset.baseUrl)
    } else if (nextId === 'custom') {
      setProviderName('')
      setBaseUrl('')
    }
  }

  async function ensureProviderSaved(): Promise<Provider> {
    const saved = await aiAPI.SaveProvider({
      id: savedProvider?.id ?? '',
      revision: savedProvider?.revision ?? 0,
      name: providerName.trim(),
      protocol,
      baseUrl: baseUrl.trim(),
      enabled: true,
      hasCredential: savedProvider?.hasCredential ?? false,
      apiKey: apiKey.trim() || null,
    })
    setSavedProvider(saved)
    await queryClient.invalidateQueries({ queryKey: aiConfigurationKey })
    return saved
  }

  async function fetchModelCatalog() {
    if (catalogLoading || aiBusy || !providerName.trim() || !baseUrl.trim()) return
    setCatalogLoading(true)
    setCatalogError('')
    setAiStatus(null)
    try {
      const provider = await ensureProviderSaved()
      const list = (await aiAPI.FetchModels(provider.id)) ?? []
      setCatalogModels(list)
      setCatalogFetched(true)
    } catch (error) {
      setCatalogError(
        String(error).includes('AuthenticationError') ? uiText('catalogUI_auth') : uiText('catalogUI_failed'),
      )
    } finally {
      setCatalogLoading(false)
    }
  }

  async function saveAndTestAI() {
    if (aiBusy || !providerName.trim() || !baseUrl.trim() || !modelId.trim()) return
    setAiBusy(true)
    setAiStatus(null)
    try {
      const provider = await ensureProviderSaved()
      const savedModel = await aiAPI.SaveModel({
        id: '',
        providerId: provider.id,
        name: modelId.trim(),
        displayName: (modelDisplayName || modelId).trim(),
        enabled: true,
        revision: 0,
        reasoningLevels: null,
      })
      await aiAPI.TestConnection(savedModel.id)

      const assignedTasks = new Set(assignments.map(item => item.task))
      for (const task of ['chat', 'summary', 'overview', 'translation'] as const) {
        if (!assignedTasks.has(task)) {
          await aiAPI.Assign(task, savedModel.id)
        }
      }

      await queryClient.invalidateQueries({ queryKey: aiConfigurationKey })
      invalidateRSS(queryClient)
      setApiKey('')
      setAiStatus({ ok: true, message: uiText('onboarding_aiTestSuccess') })
    } catch (error) {
      await queryClient.invalidateQueries({ queryKey: aiConfigurationKey })
      setAiStatus({ ok: false, message: uiText(aiErrorKey(error)) })
    } finally {
      setAiBusy(false)
    }
  }

  // 翻译引擎选项
  const allProviders = localizedProviders(uiText)
  const byokProviders = allProviders.filter(item => item.group === 'byok')
  const freeProviders = allProviders.filter(item => item.group === 'free')
  const guides = providerGuides(uiText)
  const configuredProviders = providerConfigsQuery.data ?? []
  const configuredIds = new Set(configuredProviders.map(item => item.id))
  const remainingBYOKIds = byokProviders.map(item => item.id).filter(id => !configuredIds.has(id))
  const enabledModels = models.filter(m => m.enabled)
  const assignedTranslationModel = assignments.find(a => a.task === 'translation')?.modelId ?? ''
  const selectedEngineValue =
    translationSettings?.translationEngine === 'ai'
      ? (assignedTranslationModel ? `ai:${assignedTranslationModel}` : '')
      : (translationSettings?.translationEngine || 'google')
  const isFreeSelected = freeProviders.some(p => p.id === selectedEngineValue)

  const engineOptions = [
    ...freeProviders.map(p => ({ value: p.id, label: p.label })),
    ...configuredProviders
      .filter(cfg => isProviderConfigured(guides[cfg.id], cfg))
      .map(cfg => ({ value: cfg.id, label: allProviders.find(p => p.id === cfg.id)?.label ?? cfg.id })),
    ...enabledModels.map(m => ({ value: `ai:${m.id}`, label: `AI · ${m.displayName || m.name}` })),
  ]

  function handleEngineChange(next: string) {
    if (!next || !translationSettings || next === selectedEngineValue || savingEngine) return
    const engine = next.startsWith('ai:') ? 'ai' : next
    const targetModelId = engine === 'ai' ? next.slice(3) : ''
    setSavingEngine(true)
    setEngineError('')
    enqueueSave(current => current, {
      commit: current => SetTranslationMethod(engine, targetModelId, current.revision),
      failureMessage: uiText('translateUI_switchError'),
      onSuccess: () => {
        setSavingEngine(false)
        if (targetModelId) void queryClient.invalidateQueries({ queryKey: aiConfigurationKey })
      },
      onError: () => {
        setSavingEngine(false)
        setEngineError(uiText('translateUI_switchError'))
      },
    })
  }

  async function runProviderTest(id: string) {
    setTestingId(id)
    try {
      const res = await translationAPI.testProvider(id, null)
      setTestResults(prev => ({ ...prev, [id]: res }))
    } catch (error) {
      setTestResults(prev => ({
        ...prev,
        [id]: { ok: false, latencyMs: 0, errorCode: 'ProviderHTTPError', errorDetail: translationErrorMessage(error) },
      }))
    } finally {
      setTestingId(current => (current === id ? null : current))
    }
  }

  const canFetchCatalog = Boolean(providerName.trim() && baseUrl.trim())

  return (
    <div className="space-y-4">
      <ChoiceTabs value={activeTab} onValueChange={v => { if (v === 'ai' || v === 'translation') setActiveTab(v) }}>
        <TabsTrigger value="ai"><AnimatedGlyph meaning="ai" />{uiText('onboarding_aiTab')}</TabsTrigger>
        <TabsTrigger value="translation"><AnimatedGlyph meaning="languages" />{uiText('onboarding_translationTab')}</TabsTrigger>
      </ChoiceTabs>

      {activeTab === 'ai' && (
        <div className="space-y-4">
          {(providers.length > 0 || models.length > 0) && (
            <SettingCard>
              <SettingRow>
                <span className="text-[13px]">
                  {uiText('onboarding_aiConfiguredCount', {
                    providers: providers.length.toLocaleString(locale),
                    models: models.length.toLocaleString(locale),
                  })}
                </span>
                <StatusBadge tone="active">{uiText('modelUI_connected')}</StatusBadge>
              </SettingRow>
            </SettingCard>
          )}

          <SettingCard divided={false} className="p-4 space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="ob-ai-preset">{uiText('onboarding_aiPreset')}</FieldLabel>
                <SearchableSelect
                  id="ob-ai-preset"
                  label={uiText('onboarding_aiPreset')}
                  className="w-full"
                  disabled={aiBusy}
                  value={presetId}
                  placeholder={uiText('choose')}
                  options={[
                    ...AI_PRESETS.map(p => ({ value: p.id, label: p.label })),
                    { value: 'custom', label: uiText('onboarding_aiPresetCustom') },
                  ]}
                  onValueChange={applyPreset}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="ob-ai-name">{uiText('onboarding_aiProviderName')}</FieldLabel>
                <Input id="ob-ai-name" disabled={aiBusy} value={providerName} onChange={e => setProviderName(e.target.value)} />
              </Field>
              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="ob-ai-url">{uiText('onboarding_aiBaseUrl')}</FieldLabel>
                <Input id="ob-ai-url" type="url" disabled={aiBusy} value={baseUrl} placeholder="https://api.openai.com/v1" onChange={e => setBaseUrl(e.target.value)} />
              </Field>
              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="ob-ai-key">{uiText('onboarding_aiApiKey')}</FieldLabel>
                <Input id="ob-ai-key" type="password" disabled={aiBusy} value={apiKey} placeholder="sk-..." onChange={e => setApiKey(e.target.value)} />
              </Field>

              <Field>
                <div className="flex items-center gap-1">
                  <FieldLabel htmlFor="ob-ai-model-catalog">{uiText('catalogUI_models')}</FieldLabel>
                  <SemanticButton
                    icon={RefreshCw}
                    meaning="refresh"
                    label={uiText('catalogUI_refresh')}
                    size="icon-xs"
                    className="model-catalog-refresh"
                    disabled={aiBusy || catalogLoading || !canFetchCatalog}
                    aria-busy={catalogLoading}
                    onClick={() => void fetchModelCatalog()}
                  />
                </div>
                <SearchableSelect
                  id="ob-ai-model-catalog"
                  label={uiText('catalogUI_models')}
                  className="w-full"
                  value={catalogModels.some(item => item.id === modelId) ? modelId : ''}
                  disabled={aiBusy || catalogLoading || catalogModels.length === 0}
                  placeholder={catalogLoading ? uiText('catalogUI_loading') : uiText('catalogUI_select')}
                  options={catalogModels.map(item => ({
                    value: item.id,
                    label: item.displayName && item.displayName !== item.id ? `${item.displayName} · ${item.id}` : item.id,
                  }))}
                  onValueChange={id => {
                    const item = catalogModels.find(entry => entry.id === id)
                    setModelId(id)
                    setModelDisplayName(item?.displayName || id)
                  }}
                />
                {catalogError && (
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <p role="status" className="text-xs text-muted-foreground">{catalogError}</p>
                    <Button type="button" variant="link" size="xs" className="h-auto p-0 text-xs" onClick={onOpenProxy}>
                      {uiText('onboarding_openProxy')}
                    </Button>
                  </div>
                )}
                {catalogFetched && !catalogLoading && !catalogError && catalogModels.length === 0 && (
                  <p role="status" className="text-xs text-muted-foreground">{uiText('catalogUI_empty')}</p>
                )}
              </Field>

              <Field>
                <FieldLabel htmlFor="ob-ai-model">{uiText('onboarding_aiModelId')}</FieldLabel>
                <Input
                  id="ob-ai-model"
                  disabled={aiBusy}
                  value={modelId}
                  onChange={e => {
                    setModelId(e.target.value)
                    setModelDisplayName('')
                  }}
                />
              </Field>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="min-w-0 flex-1">
                {aiStatus && (
                  aiStatus.ok ? (
                    <p role="status" className="text-xs text-emerald-600 dark:text-emerald-400">{aiStatus.message}</p>
                  ) : (
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <FieldError>{aiStatus.message}</FieldError>
                      <Button type="button" variant="link" size="xs" className="h-auto p-0 text-xs" onClick={onOpenProxy}>
                        {uiText('onboarding_openProxy')}
                      </Button>
                    </div>
                  )
                )}
              </div>
              <Button
                type="button"
                size="sm"
                disabled={aiBusy || !providerName.trim() || !baseUrl.trim() || !modelId.trim()}
                onClick={() => void saveAndTestAI()}
              >
                {aiBusy ? uiText('backupUI_testing') : uiText('onboarding_aiSaveTest')}
              </Button>
            </div>
          </SettingCard>
        </div>
      )}

      {activeTab === 'translation' && (
        <div className="space-y-4">
          {translationSettings && (
            <SettingCard>
              <SettingRow>
                <FieldLabel htmlFor="ob-translation-lang" className="font-normal">{uiText('onboarding_translationTarget')}</FieldLabel>
                <SearchableSelect
                  id="ob-translation-lang"
                  label={uiText('onboarding_translationTarget')}
                  className="min-w-44"
                  value={translationSettings.translationTargetLang}
                  options={translationLanguageOptions}
                  onValueChange={translationTargetLang => {
                    onManualTargetLang?.()
                    enqueueSave(current => ({ ...current, translationTargetLang }))
                  }}
                />
              </SettingRow>
              <SettingRow>
                <FieldLabel htmlFor="ob-translation-engine" className="font-normal">{uiText('onboarding_translationEngine')}</FieldLabel>
                <SearchableSelect
                  id="ob-translation-engine"
                  label={uiText('onboarding_translationEngine')}
                  className="min-w-48"
                  disabled={savingEngine}
                  value={selectedEngineValue}
                  options={engineOptions}
                  onValueChange={handleEngineChange}
                />
              </SettingRow>
              {isFreeSelected && (
                <FreeProviderTestRow engineId={selectedEngineValue} disabled={savingEngine} onOpenProxy={onOpenProxy} />
              )}
              {engineError && <div className="px-3.5 py-2"><FieldError>{engineError}</FieldError></div>}
            </SettingCard>
          )}

          <SettingSection
            title={uiText('translateUI_providers')}
            actions={
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={remainingBYOKIds.length === 0}
                onClick={() => setDialogState({ mode: 'add' })}
              >
                <AnimatedGlyph meaning="plus" />{uiText('translateUI_add')}
              </Button>
            }
          >
            <SettingCard>
              {configuredProviders.length === 0 ? (
                <p className="px-3.5 py-3 text-xs text-muted-foreground">{uiText('onboarding_translationNeedAI')}</p>
              ) : configuredProviders.map(cfg => {
                const label = allProviders.find(p => p.id === cfg.id)?.label ?? cfg.id
                const testResult = testResults[cfg.id]
                const isTesting = testingId === cfg.id
                return (
                  <SettingRow key={cfg.id}>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[13px] font-medium">{label}</span>
                        <StatusBadge tone={isProviderConfigured(guides[cfg.id], cfg) ? 'active' : 'muted'}>
                          {isProviderConfigured(guides[cfg.id], cfg) ? uiText('modelUI_connected') : uiText('translateUI_noKey')}
                        </StatusBadge>
                      </div>
                      {testResult && <ProviderTestBanner result={testResult} onOpenProxy={onOpenProxy} />}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button type="button" size="xs" variant="outline" disabled={isTesting} onClick={() => void runProviderTest(cfg.id)}>
                        {isTesting ? uiText('backupUI_testing') : uiText('backupUI_test')}
                      </Button>
                      <Button type="button" size="xs" variant="ghost" onClick={() => setDialogState({ mode: 'edit', config: cfg })}>
                        {uiText('menu_edit')}
                      </Button>
                    </div>
                  </SettingRow>
                )
              })}
            </SettingCard>
          </SettingSection>

          {dialogState && (
            <ProviderConfigDialog
              mode={dialogState.mode}
              engineId={dialogState.mode === 'edit' ? dialogState.config.id : undefined}
              availableIds={dialogState.mode === 'add' ? remainingBYOKIds : undefined}
              initial={dialogState.mode === 'edit' ? dialogState.config : undefined}
              open
              onOpenChange={open => { if (!open) setDialogState(null) }}
              onOpenProxy={onOpenProxy}
              onSaved={saved => {
                queryClient.setQueryData<ProviderConfig[]>(translationProviderConfigsKey, prev => {
                  const list = prev ?? []
                  return list.some(item => item.id === saved.id)
                    ? list.map(item => (item.id === saved.id ? saved : item))
                    : [...list, saved]
                })
                setDialogState(null)
              }}
            />
          )}
        </div>
      )}
    </div>
  )
}
