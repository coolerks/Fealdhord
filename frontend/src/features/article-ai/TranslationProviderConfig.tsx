import { useLocale, useUI } from '@/i18n'
import { useEffect, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { StatusBadge } from '@/features/settings/settings-primitives'
import { native } from '@/lib/native'
import {
  localizedProviders,
  translationAPI,
  translationErrorMessage,
  type ProviderConfig,
  type SaveProviderInput,
  type TestResult,
} from '@/lib/translation-api'

export interface ProviderGuide {
  title: string
  docsURL: string
  steps: string
  appIDLabel?: string
  appIDPlaceholder?: string
  secretLabel: string
  secretPlaceholder?: string
  regionLabel?: string
  regionPlaceholder?: string
  regionHint?: string
  endpointHint?: string
  editions?: { value: string; label: string }[]
  editionLabel?: string
}

export const providerGuides = (uiText: ReturnType<typeof useUI>): Record<string, ProviderGuide> => ({
  google_byok: {
    title: 'Google Cloud Translation (v2 Basic)',
    docsURL: 'https://cloud.google.com/translate/docs/setup',
    steps: uiText('providerUI_google', { url: 'https://console.cloud.google.com/apis/library/translate.googleapis.com' }),
    secretLabel: 'API Key',
    secretPlaceholder: 'AIzaSy...',
    endpointHint: uiText('providerUI_googleHint'),
  },
  microsoft_azure: {
    title: 'Microsoft Azure AI Translator',
    docsURL: 'https://learn.microsoft.com/azure/ai-services/translator/create-translator-resource',
    steps: uiText('providerUI_azure', { url: 'https://portal.azure.com/#create/Microsoft.CognitiveServicesTextTranslation' }),
    secretLabel: uiText('providerUI_subscription'),
    secretPlaceholder: uiText('providerUI_key32'),
    regionLabel: uiText('providerUI_region'),
    regionPlaceholder: uiText('providerUI_regionExample'),
    regionHint: uiText('providerUI_regionHint'),
    endpointHint: uiText('providerUI_azureHint'),
    editionLabel: uiText('providerUI_tier'),
    editions: [
      { value: 'f0', label: uiText('providerUI_freeTier') },
      { value: 's1', label: uiText('providerUI_paidTier') },
    ],
  },
  alibaba: {
    title: uiText('providerUI_aliTitle'),
    docsURL: 'https://help.aliyun.com/zh/machine-translation/developer-reference/api-alimt-2018-10-12-getbatchtranslate',
    steps: uiText('providerUI_ali', { url: 'https://translate.console.aliyun.com/', ram: 'https://ram.console.aliyun.com/users' }),
    appIDLabel: 'AccessKey ID',
    appIDPlaceholder: 'LTAI5t...',
    secretLabel: 'AccessKey Secret',
    secretPlaceholder: 'AccessKey Secret',
    endpointHint: uiText('providerUI_aliHint'),
  },
  caiyun: {
    title: uiText('translateUI_caiyun'),
    docsURL: 'https://docs.caiyunapp.com/lingocloud-api/',
    steps: uiText('providerUI_caiyun', { url: 'https://platform.caiyunapp.com/' }),
    secretLabel: 'API Token',
    secretPlaceholder: uiText('providerUI_token'),
  },
  baidu: {
    title: uiText('providerUI_baiduTitle'),
    docsURL: 'https://fanyi-api.baidu.com/doc/21',
    steps: uiText('providerUI_baidu', { url: 'https://fanyi-api.baidu.com/manage/developer' }),
    appIDLabel: 'APP ID',
    appIDPlaceholder: uiText('providerUI_example'),
    secretLabel: uiText('providerUI_secret'),
    secretPlaceholder: uiText('providerUI_developer'),
    editionLabel: uiText('providerUI_account'),
    editions: [
      { value: 'standard', label: uiText('providerUI_standard') },
      { value: 'senior', label: uiText('providerUI_senior') },
      { value: 'premium', label: uiText('providerUI_premium') },
    ],
  },
  youdao: {
    title: uiText('translateUI_youdao'),
    docsURL: 'https://ai.youdao.com/DOCSIRMA/html/trans/api/plwbfy/index.html',
    steps: uiText('providerUI_youdao', { url: 'https://ai.youdao.com/console/' }),
    appIDLabel: uiText('providerUI_appKey'),
    appIDPlaceholder: uiText('providerUI_id'),
    secretLabel: uiText('providerUI_appSecret'),
    secretPlaceholder: uiText('providerUI_key'),
    editionLabel: uiText('providerUI_mode'),
    editions: [
      { value: 'text', label: uiText('providerUI_text') },
      { value: 'html', label: uiText('providerUI_html') },
    ],
  },
})

function renderHighlightedSteps(text: string) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https:\/\/[^)]+\))/gu).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index} className="font-semibold text-blue-600 dark:text-blue-400">{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={index} className="rounded bg-muted px-1 py-0.5 font-mono text-xs text-foreground">{part.slice(1, -1)}</code>
    }
    const link = /^\[([^\]]+)\]\((https:\/\/[^)]+)\)$/u.exec(part)
    if (link) {
      const [, label, url] = link
      return (
        <a
          key={index}
          href={url}
          className="font-medium text-foreground underline decoration-muted-foreground/70 underline-offset-4 transition-colors hover:text-blue-600 hover:decoration-blue-600 dark:hover:text-blue-400 dark:hover:decoration-blue-400"
          onClick={event => {
            event.preventDefault()
            void native.openURL(url)
          }}
        >
          {label}
        </a>
      )
    }
    return part
  })
}

function defaultEdition(id: string) {
  if (id === 'microsoft_azure') return 'f0'
  if (id === 'baidu') return 'standard'
  if (id === 'youdao') return 'text'
  return ''
}

export function isProviderConfigured(guide: ProviderGuide | undefined, config?: ProviderConfig) {
  if (!guide || !config) return false
  return Boolean(config.hasSecret && (!guide.appIDLabel || config.appId))
}

export function FreeProviderTestRow({ engineId, disabled, onOpenProxy }: { engineId: string; disabled?: boolean; onOpenProxy?: () => void }) {
  const uiText = useUI()
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<TestResult | null>(null)

  useEffect(() => {
    setTestResult(null)
  }, [engineId])

  async function runQuickTest() {
    setTesting(true)
    setTestResult(null)
    try {
      const res = await translationAPI.testProvider(engineId, null)
      setTestResult(res)
    } catch (error) {
      setTestResult({ ok: false, latencyMs: 0, errorCode: 'ProviderHTTPError', errorDetail: translationErrorMessage(error) })
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className="space-y-2 px-3.5 py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[13px]">{uiText('providerUI_free')}</span>
            <StatusBadge tone="warning">{uiText('providerUI_unofficial')}</StatusBadge>
          </div>
          <p className="text-xs text-muted-foreground">{uiText('providerUI_freeHint')}</p>
        </div>
        <Button type="button" size="sm" variant="outline" disabled={disabled || testing} onClick={() => void runQuickTest()}>
          {testing ? uiText('backupUI_testing') : uiText('backupUI_test')}
        </Button>
      </div>
      {testResult && <ProviderTestBanner result={testResult} onOpenProxy={onOpenProxy} />}
    </div>
  )
}

export function ProviderTestBanner({ result, onOpenProxy }: { result: TestResult; onOpenProxy?: () => void }) {
  const uiText = useUI()
  const locale = useLocale()
  if (result.ok) {
    return (
      <p role="status" className="text-xs text-emerald-600 dark:text-emerald-400">
        {uiText('providerUI_success', { ms: result.latencyMs.toLocaleString(locale), sample: result.sampleOut ?? '' })}
      </p>
    )
  }
  const msg = result.errorCode ? translationErrorMessage(new Error(result.errorCode)) : uiText('modelUI_testFailed')
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <FieldError>{msg}</FieldError>
      {onOpenProxy && (
        <Button type="button" variant="link" size="xs" className="h-auto p-0 text-xs" onClick={onOpenProxy}>
          {uiText('onboarding_openProxy')}
        </Button>
      )}
    </div>
  )
}

export function ProviderConfigDialog({
  mode,
  engineId: initialEngineId,
  availableIds,
  initial,
  open,
  onOpenChange,
  onSaved,
  onOpenProxy,
}: {
  mode: 'add' | 'edit'
  engineId?: string
  availableIds?: string[]
  initial?: ProviderConfig
  open: boolean
  onOpenChange(open: boolean): void
  onSaved(saved: ProviderConfig): void
  onOpenProxy?: () => void
}) {
  const uiText = useUI()
  const defaultSelected = initialEngineId || availableIds?.[0] || ''
  const [selectedId, setSelectedId] = useState(defaultSelected)
  const engineId = mode === 'edit' ? (initialEngineId ?? '') : selectedId
  const guide = providerGuides(uiText)[engineId]
  const [appId, setAppId] = useState(initial?.appId ?? '')
  const [secret, setSecret] = useState('')
  const [clearSecret, setClearSecret] = useState(false)
  const [region, setRegion] = useState(initial?.region ?? '')
  const [endpoint, setEndpoint] = useState(initial?.endpoint ?? '')
  const [edition, setEdition] = useState(initial?.edition || defaultEdition(engineId))
  const [testResult, setTestResult] = useState<TestResult | null>(null)
  const [testing, setTesting] = useState(false)

  useEffect(() => {
    if (!open) return
    const nextId = mode === 'edit' ? (initialEngineId ?? '') : (initialEngineId || availableIds?.[0] || '')
    setSelectedId(nextId)
    setAppId(mode === 'edit' ? (initial?.appId ?? '') : '')
    setSecret('')
    setClearSecret(false)
    setRegion(mode === 'edit' ? (initial?.region ?? '') : '')
    setEndpoint(mode === 'edit' ? (initial?.endpoint ?? '') : '')
    setEdition(mode === 'edit' ? (initial?.edition || defaultEdition(nextId)) : defaultEdition(nextId))
    setTestResult(null)
  }, [open, mode, initial, initialEngineId, availableIds])

  const selectableProviders = localizedProviders(uiText)
    .filter(item => item.group === 'byok' && (!availableIds || availableIds.includes(item.id)))
    .map(item => ({
      value: item.id,
      label: item.label,
      keywords: [item.id, ...(item.aliases ?? [])],
    }))

  const draftInput: SaveProviderInput = {
    id: engineId,
    appId: appId.trim(),
    secret: secret.trim(),
    clearSecret,
    region: region.trim(),
    endpoint: endpoint.trim(),
    edition,
  }

  const save = useMutation({
    mutationFn: () => translationAPI.saveProviderConfig(draftInput),
    onSuccess: saved => {
      onSaved(saved)
      onOpenChange(false)
    },
  })

  async function handleTest() {
    if (!engineId) return
    setTesting(true)
    setTestResult(null)
    try {
      const res = await translationAPI.testProvider(engineId, draftInput)
      setTestResult(res)
    } catch (error) {
      setTestResult({ ok: false, latencyMs: 0, errorCode: 'ProviderHTTPError', errorDetail: translationErrorMessage(error) })
    } finally {
      setTesting(false)
    }
  }

  const busy = save.isPending || testing
  const guideActions = guide ? (
    <div className="flex items-center gap-1">
      <Dialog>
        <DialogTrigger asChild>
          <Button type="button" variant="ghost" size="xs" className="text-muted-foreground">{uiText('channel_help')}</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{uiText('providerUI_help', { title: guide.title })}</DialogTitle>
            <DialogDescription className="leading-relaxed">
              {renderHighlightedSteps(guide.steps)}
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
      <Button asChild variant="ghost" size="xs" className="text-muted-foreground">
        <a
          href={guide.docsURL}
          onClick={event => {
            event.preventDefault()
            void native.openURL(guide.docsURL)
          }}
        >
          {uiText('channel_docs')}
        </a>
      </Button>
    </div>
  ) : null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined} className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{mode === 'add' ? uiText('providerUI_add') : uiText('providerUI_config', { name: guide?.title ?? engineId })}</DialogTitle>
        </DialogHeader>

        <DialogBody>
        <FieldGroup>
          {mode === 'add' && (
            <Field>
              <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor="tp-provider">{uiText('common_provider')}</FieldLabel>
                {guideActions}
              </div>
              <SearchableSelect
                id="tp-provider"
                label={uiText('common_provider')}
                className="w-full"
                disabled={busy}
                value={selectedId}
                options={selectableProviders}
                onValueChange={next => {
                  setSelectedId(next)
                  setAppId('')
                  setSecret('')
                  setClearSecret(false)
                  setRegion('')
                  setEndpoint('')
                  setEdition(defaultEdition(next))
                  setTestResult(null)
                  save.reset()
                }}
              />
            </Field>
          )}

          {guide && (
            <>
              {mode === 'edit' && guideActions && (
                <div className="flex items-center justify-end">{guideActions}</div>
              )}
              <div className="rounded-lg border border-border/70 bg-muted/30 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
                {renderHighlightedSteps(guide.steps)}
              </div>

              {guide.appIDLabel && (
                <Field>
                  <FieldLabel htmlFor="tp-appid">{guide.appIDLabel}</FieldLabel>
                  <Input
                    id="tp-appid"
                    disabled={busy}
                    value={appId}
                    placeholder={guide.appIDPlaceholder}
                    onChange={event => setAppId(event.target.value)}
                  />
                </Field>
              )}

              <Field>
                <div className="flex items-center justify-between gap-2">
                  <FieldLabel htmlFor="tp-secret">{guide.secretLabel}</FieldLabel>
                  {mode === 'edit' && initial?.hasSecret && !clearSecret && (
                    <Button
                      type="button"
                      size="xs"
                      variant="ghost"
                      className="text-muted-foreground"
                      disabled={busy}
                      onClick={() => { setClearSecret(true); setSecret('') }}
                    >
                      {uiText('providerUI_clear')}
                    </Button>
                  )}
                </div>
                <Input
                  id="tp-secret"
                  type="password"
                  autoComplete="off"
                  disabled={busy}
                  value={secret}
                  placeholder={
                    mode === 'edit' && initial?.hasSecret && !clearSecret
                      ? uiText('providerUI_saved', { mask: initial.secretMasked || '****' })
                      : guide.secretPlaceholder
                  }
                  onChange={event => {
                    setSecret(event.target.value)
                    if (event.target.value) setClearSecret(false)
                  }}
                />
              </Field>

              {guide.regionLabel && (
                <Field>
                  <FieldLabel htmlFor="tp-region">{guide.regionLabel}</FieldLabel>
                  <Input
                    id="tp-region"
                    disabled={busy}
                    value={region}
                    placeholder={guide.regionPlaceholder}
                    onChange={event => setRegion(event.target.value)}
                  />
                  {guide.regionHint && <p className="text-xs text-muted-foreground">{guide.regionHint}</p>}
                </Field>
              )}

              {guide.editions && guide.editionLabel && (
                <Field>
                  <FieldLabel htmlFor="tp-edition">{guide.editionLabel}</FieldLabel>
                  <SearchableSelect
                    id="tp-edition"
                    label={guide.editionLabel}
                    className="w-full"
                    disabled={busy}
                    value={edition}
                    options={guide.editions}
                    onValueChange={setEdition}
                  />
                </Field>
              )}

              {guide.endpointHint && (
                <Field>
                  <FieldLabel htmlFor="tp-endpoint">{uiText('providerUI_endpoint')}</FieldLabel>
                  <Input
                    id="tp-endpoint"
                    type="url"
                    disabled={busy}
                    value={endpoint}
                    placeholder={uiText('providerUI_default')}
                    onChange={event => setEndpoint(event.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">{guide.endpointHint} {uiText('providerUI_https')}</p>
                </Field>
              )}
            </>
          )}

          {testResult && <ProviderTestBanner result={testResult} onOpenProxy={onOpenProxy} />}
          {save.isError && <FieldError>{translationErrorMessage(save.error)}</FieldError>}
        </FieldGroup>
        </DialogBody>

        <DialogFooter>
          <Button type="button" size="sm" variant="outline" disabled={busy || !engineId} onClick={() => void handleTest()}>
            {testing ? uiText('backupUI_testing') : uiText('backupUI_test')}
          </Button>
          <Button type="button" size="sm" disabled={busy || !engineId} onClick={() => save.mutate()}>
            {save.isPending ? uiText('providerUI_saving') : (mode === 'add' ? uiText('translateUI_add') : uiText('providerUI_save'))}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
