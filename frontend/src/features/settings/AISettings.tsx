import { defaultReasoningLevels, effortLabel } from './effort-label'
import { useUI } from '@/i18n'
import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { Input } from '@/components/ui/input'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { Switch } from '@/components/ui/switch'
import { aiConfigurationKey as queryKey } from '@/lib/ai-configuration'
import { notify } from '@/lib/notifications'
import { invalidateRSS } from '@/lib/refresh'
import { ModelCatalogField } from './ModelCatalogField'
import { ModelBrand, ModelCapabilities, ModelDetails } from './ModelMetadata'
import { ConfirmDialog, SettingCard, SettingEmpty, SettingRow, SettingSection, StatusBadge } from './settings-primitives'
import * as api from '../../../bindings/github.com/coolerks/Fealdhord/internal/aiconfig/api'
import type { Model, Provider } from '../../../bindings/github.com/coolerks/Fealdhord/internal/aiconfig/models'

const protocols = [
  ['chat_completions', 'Chat Completions'],
  ['responses', 'Responses'],
  ['messages', 'Messages'],
] as const

const protocolLabels = Object.fromEntries(protocols)

const newProvider: Provider = { id: '', revision: 0, name: '', protocol: 'chat_completions', baseUrl: '', enabled: true, hasCredential: false }
const maxReasoningLevels = 16
const commonBrands = ['anthropic', 'openai', 'google', 'deepseek', 'openrouter', 'nvidia', 'meta', 'mistral', 'alibaba', 'moonshotai', 'xai', 'zai']

function configErrorKey(error: unknown) {
  const message = error instanceof Error ? error.message : ''
  if (message.includes('CredentialRequired')) return 'modelUI_credentialRequired' as const
  if (message.includes('CredentialError')) return 'modelUI_credentialError' as const
  if (message.includes('AuthenticationError')) return 'chatError_AuthenticationError' as const
  if (message.includes('RateLimitError')) return 'modelUI_rate' as const
  if (message.includes('Timeout')) return 'modelUI_timeout' as const
  if (message.includes('Provider')) return 'modelUI_providerError' as const
  if (message.includes('Conflict')) return 'modelUI_conflict' as const
  if (message.includes('ConfigurationError')) return 'modelUI_configuration' as const
  if (message.includes('InvalidReasoningLevels')) return 'modelUI_invalidLevels' as const
  if (message.includes('ValidationError')) return 'modelUI_validation' as const
  return 'modelUI_failed' as const
}

export function AISettings() {
  const uiText = useUI()
  const tasks = [
    ['chat', uiText('modelUI_chat')], ['classification', uiText('categories')], ['summary', uiText('reader_summaryTitle')], ['overview', uiText('track_overview')],
    ['translation', uiText('translation')], ['featured', uiText('nav_featured')],
  ] as const
  const cache = useQueryClient()
  const configuration = useQuery({ queryKey, queryFn: () => api.List() })
  const mutation = useMutation({
    mutationFn: async (save: () => Promise<unknown>) => { await save() },
    onSettled: async () => { await cache.invalidateQueries({ queryKey }) },
    onSuccess: () => invalidateRSS(cache),
  })
  const [provider, setProvider] = useState<Provider | null>(null)
  const [model, setModel] = useState<Model | null>(null)
  const [key, setKey] = useState('')
  const [clearKey, setClearKey] = useState(false)
  const [deletingProvider, setDeletingProvider] = useState<Provider | null>(null)
  const [deletingModel, setDeletingModel] = useState<Model | null>(null)
  const [savingProvider, setSavingProvider] = useState(false)
  const [providerError, setProviderError] = useState<ReturnType<typeof configErrorKey> | ''>('')
  const [testingModel, setTestingModel] = useState<Model | null>(null)
  const [testRunning, setTestRunning] = useState(false)
  const testRequest = useRef<ReturnType<typeof api.TestConnection> | null>(null)
  const editorTrigger = useRef<HTMLButtonElement | null>(null)
  const pendingEditorFocus = useRef<HTMLButtonElement | null>(null)
  const busy = mutation.isPending || savingProvider || testRunning

  useEffect(() => {
    if (!busy && pendingEditorFocus.current) {
      pendingEditorFocus.current.focus()
      pendingEditorFocus.current = null
    }
  }, [busy])

  useEffect(() => () => {
    const pending = testRequest.current
    testRequest.current = null
    if (pending) void pending.cancel()
  }, [])

  async function runTest(id: string) {
    const pending = api.TestConnection(id)
    testRequest.current = pending
    setTestRunning(true)
    try {
      await pending
      if (testRequest.current === pending) void notify(uiText('modelUI_connected'))
    } catch (error) {
      if (testRequest.current === pending) void notify(uiText('modelUI_testFailed'), uiText(configErrorKey(error)), true)
    } finally {
      if (testRequest.current === pending) {
        testRequest.current = null
        setTestingModel(null)
        setTestRunning(false)
      }
    }
  }

  function closeTestDialog() {
    const pending = testRequest.current
    testRequest.current = null
    if (pending) void pending.cancel()
    setTestingModel(null)
    setTestRunning(false)
  }

  function editProvider(next: Provider | null) {
    setProviderError('')
    setProvider(next)
    setKey('')
    setClearKey(false)
  }

  function openNewModel(providerId: string, trigger: HTMLButtonElement) {
    editorTrigger.current = trigger
    mutation.reset()
    setModel({ id: '', revision: 0, providerId, name: '', displayName: '', enabled: true, reasoningLevels: defaultReasoningLevels })
  }

  const providers = configuration.data?.providers ?? []
  const models = configuration.data?.models ?? []
  const brands = useQuery({ queryKey: ['ai-model-brands'], queryFn: () => api.Brands(), enabled: Boolean(model), retry: false, staleTime: 60 * 60 * 1000 })
  const modelProvider = providers.find(item => item.id === model?.providerId)
  const reasoningLevels = model?.reasoningLevels ?? []
  const activeModels = models.filter(item => item.enabled && providers.some(service => service.id === item.providerId && service.enabled))

  if (configuration.isPending) return <p role="status" className="text-[13px] text-muted-foreground">{uiText('modelUI_loading')}</p>
  if (configuration.isError) return (
    <SettingCard divided={false}>
      <SettingEmpty title={uiText('modelUI_loadError')} action={<Button size="sm" variant="outline" onClick={() => void configuration.refetch()}>{uiText('modelUI_reload')}</Button>} />
    </SettingCard>
  )

  function restoreEditorFocus(event: Event) {
    event.preventDefault()
    const trigger = editorTrigger.current
    editorTrigger.current = null
    if (!trigger?.isConnected) return
    if (trigger.disabled) pendingEditorFocus.current = trigger
    else trigger.focus()
  }
  const groupedModels = providers.map(service => ({
    provider: service,
    items: models.filter(item => item.providerId === service.id),
  })).filter(group => group.items.length > 0)
  const orphanModels = models.filter(item => !providers.some(service => service.id === item.providerId))

  return <div className="space-y-6">
    <SettingSection
      title={uiText('modelUI_providers')}
      actions={<Button size="sm" variant="outline" disabled={busy} onClick={event => { editorTrigger.current = event.currentTarget; editProvider(newProvider) }}><AnimatedGlyph meaning="plus" />{uiText('modelUI_addProvider')}</Button>}
    >
      <SettingCard>
        {providers.length === 0 ? (
          <SettingEmpty icon={<AnimatedGlyph meaning="server" />} title={uiText('modelUI_noProviders')} />
        ) : providers.map(item => (
          <SettingRow key={item.id}>
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="truncate font-medium">{item.name}</span>
                <StatusBadge tone="muted">{protocolLabels[item.protocol] ?? item.protocol}</StatusBadge>
                {!item.enabled && <StatusBadge tone="muted">{uiText('common_disabled')}</StatusBadge>}
              </div>
              {item.baseUrl && <p className="truncate text-xs text-muted-foreground">{item.baseUrl}</p>}
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-1">
              {!models.some(m => m.providerId === item.id) && (
                <Button size="sm" variant="ghost" disabled={busy} onClick={event => openNewModel(item.id, event.currentTarget)}>{uiText('modelUI_addModel')}</Button>
              )}
              <Button size="sm" variant="ghost" disabled={busy} onClick={event => { editorTrigger.current = event.currentTarget; editProvider(item) }}>{uiText('menu_edit')}</Button>
              <Button size="sm" variant="ghost" className="text-muted-foreground hover:text-destructive" disabled={busy} onClick={() => { mutation.reset(); setDeletingProvider(item) }}>{uiText('common_delete')}</Button>
            </div>
          </SettingRow>
        ))}
      </SettingCard>
    </SettingSection>

    <SettingSection title={uiText('reply_model')}>
      {models.length === 0 ? (
        <SettingCard divided={false}>
          <SettingEmpty icon={<AnimatedGlyph meaning="box" />} title={providers.length ? uiText('modelUI_noModels') : uiText('modelUI_first')} />
        </SettingCard>
      ) : (
        <div className="space-y-3">
          {groupedModels.map(({ provider: service, items }) => (
            <SettingCard key={service.id}>
              <div className="flex items-center justify-between gap-2 bg-muted/35 px-3.5 py-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="truncate text-xs font-medium text-muted-foreground">{service.name}</span>
                  {!service.enabled && <StatusBadge tone="muted">{uiText('modelUI_disabled')}</StatusBadge>}
                </div>
                <Button size="xs" variant="ghost" disabled={busy} onClick={event => openNewModel(service.id, event.currentTarget)}>
                  <AnimatedGlyph meaning="plus" />{uiText('modelUI_addModel')}
                </Button>
              </div>
              <ul className="divide-y divide-border">
                {items.map(item => renderModelRow(item, service.name))}
              </ul>
            </SettingCard>
          ))}
          {orphanModels.length > 0 && (
            <SettingCard>
              <ul className="divide-y divide-border">
                {orphanModels.map(item => renderModelRow(item, ''))}
              </ul>
            </SettingCard>
          )}
        </div>
      )}
    </SettingSection>

    <SettingSection title={uiText('modelUI_assign')}>
      <SettingCard>
        {tasks.map(([task, label]) => {
          const selected = configuration.data.assignments?.find(item => item.task === task)?.modelId ?? ''
          const inactive = selected && !activeModels.some(item => item.id === selected)
          return (
            <SettingRow key={task}>
              <FieldLabel htmlFor={`ai-task-${task}`} className="font-normal">{label}</FieldLabel>
              <SearchableSelect
                id={`ai-task-${task}`}
                label={label}
                className="w-56"
                disabled={busy}
                value={selected || 'unassigned'}
                onValueChange={value => {
                  mutation.mutate(() => api.Assign(task, value === 'unassigned' ? '' : value))
                }}
                options={[
                  { value: 'unassigned', label: task === 'overview' ? uiText('modelUI_follow') : uiText('modelUI_none') },
                  ...(inactive ? [{ value: selected, label: uiText('modelUI_inactive', { name: models.find(item => item.id === selected)?.displayName ?? uiText('reply_model') }), disabled: true }] : []),
                  ...activeModels.map(item => ({
                    value: item.id,
                    label: `${item.displayName} · ${providers.find(service => service.id === item.providerId)?.name ?? ''}`,
                    keywords: [item.name, item.id],
                    graphic: <ModelBrand brand={item.metadata?.brand} override={item.metadata?.brandOverride} />,
                  })),
                ]}
              />
            </SettingRow>
          )
        })}
      </SettingCard>
    </SettingSection>

    {mutation.isError && !model && !deletingProvider && !deletingModel && (
      <FieldError>{uiText(configErrorKey(mutation.error))}</FieldError>
    )}

    <Dialog open={Boolean(provider)} onOpenChange={open => { if (!open && !savingProvider) editProvider(null) }}>
      {provider && (
        <DialogContent aria-describedby={undefined} className="sm:max-w-md" onCloseAutoFocus={restoreEditorFocus}>
          <DialogHeader>
            <DialogTitle>{provider.id ? uiText('modelUI_editProvider') : uiText('modelUI_addProvider')}</DialogTitle>
          </DialogHeader>
          <form className="flex min-h-0 flex-1 flex-col gap-4" onSubmit={event => {
            event.preventDefault()
            if (busy) return
            setSavingProvider(true)
            setProviderError('')
            void api.SaveProvider({ ...provider, apiKey: clearKey ? '' : key || null }).then(async () => {
              editProvider(null)
              invalidateRSS(cache)
              await cache.invalidateQueries({ queryKey })
            }).catch(error => setProviderError(configErrorKey(error))).finally(() => setSavingProvider(false))
          }}>
            <DialogBody>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="ai-provider-name">{uiText('modelUI_name')}</FieldLabel>
                  <Input id="ai-provider-name" required value={provider.name} onChange={event => setProvider({ ...provider, name: event.target.value })} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="ai-protocol">{uiText('modelUI_protocol')}</FieldLabel>
                  <SearchableSelect id="ai-protocol" label={uiText('modelUI_protocol')} className="w-full" value={provider.protocol} disabled={busy}
                    onValueChange={protocol => setProvider({ ...provider, protocol })}
                    options={protocols.map(([value, label]) => ({ value, label }))} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="ai-base-url">Base URL</FieldLabel>
                  <Input id="ai-base-url" type="url" required placeholder="https://api.example.com/v1" value={provider.baseUrl}
                    onChange={event => setProvider({ ...provider, baseUrl: event.target.value })} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="ai-key">{uiText('modelUI_key')}</FieldLabel>
                  <Input id="ai-key" type="password" autoComplete="off" disabled={clearKey}
                    placeholder={provider.hasCredential ? uiText('proxy_saved') : undefined}
                    value={key} onChange={event => setKey(event.target.value)} />
                </Field>
                {provider.hasCredential && (
                  <Field orientation="horizontal">
                    <Checkbox id="ai-clear-key" checked={clearKey} disabled={busy} onCheckedChange={value => setClearKey(value === true)} />
                    <FieldLabel htmlFor="ai-clear-key" className="font-normal">{uiText('modelUI_clear')}</FieldLabel>
                  </Field>
                )}
                <Field orientation="horizontal">
                  <FieldLabel htmlFor="ai-provider-enabled" className="font-normal">{uiText('modelUI_enableProvider')}</FieldLabel>
                  <Switch id="ai-provider-enabled" checked={provider.enabled} disabled={busy}
                    onCheckedChange={enabled => setProvider({ ...provider, enabled })} />
                </Field>
                {providerError && <FieldError>{uiText(providerError)}</FieldError>}
              </FieldGroup>
            </DialogBody>
            <DialogFooter>
              <Button size="sm" type="button" variant="outline" disabled={busy} onClick={() => editProvider(null)}>{uiText('list_cancel')}</Button>
              <Button size="sm" type="submit" disabled={busy}>{uiText('modelUI_saveProvider')}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      )}
    </Dialog>

    <Dialog open={Boolean(model)} onOpenChange={open => { if (!open && !busy) { setModel(null); mutation.reset() } }}>
      {model && (
        <DialogContent aria-describedby={undefined} className="sm:max-w-lg" onCloseAutoFocus={restoreEditorFocus}>
          <DialogHeader>
            <DialogTitle>{model.id ? uiText('modelUI_editModel') : uiText('modelUI_addModel')}</DialogTitle>
          </DialogHeader>
          <form className="flex min-h-0 flex-1 flex-col gap-4" onSubmit={event => {
            event.preventDefault()
            if (busy) return
            mutation.mutate(async () => {
              await api.SaveModel(model)
              setModel(null)
            })
          }}>
            <DialogBody>
              <FieldGroup>
              {modelProvider && (
                <ModelCatalogField
                  provider={modelProvider}
                  value={model.name}
                  disabled={busy}
                  excluded={models.filter(item => item.providerId === model.providerId && item.id !== model.id).map(item => item.name)}
                  onSelect={(name, displayName, metadata) => setModel({ ...model, name, displayName, metadata })}
                />
              )}
              <Field>
                <FieldLabel htmlFor="ai-model-id">{uiText('modelUI_modelId')}</FieldLabel>
                <Input id="ai-model-id" required value={model.name} onChange={event => setModel({ ...model, name: event.target.value, metadata: undefined })} />
              </Field>
              <Field>
                <FieldLabel htmlFor="ai-model-display">{uiText('modelUI_display')}</FieldLabel>
                <Input id="ai-model-display" value={model.displayName} onChange={event => setModel({ ...model, displayName: event.target.value })} />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                {(['context', 'outputLimit'] as const).map((field, index) => (
                  <Field key={field}>
                    <FieldLabel htmlFor={`ai-model-${field}`}>{index === 0 ? uiText('modelUI_context') : uiText('modelUI_output')}</FieldLabel>
                    <Input
                      id={`ai-model-${field}`}
                      type="number"
                      min={1}
                      max={10_000_000}
                      placeholder={uiText('modelUI_auto')}
                      value={model.metadata?.[field] ?? ''}
                      onChange={event => setModel({
                        ...model,
                        metadata: {
                          ...model.metadata,
                          [field]: event.target.value ? Number(event.target.value) : undefined,
                          source: '手动',
                        },
                      })}
                    />
                  </Field>
                ))}
              </div>
              <Field>
                <FieldLabel htmlFor="ai-model-brand">{uiText('modelUI_icon')}</FieldLabel>
                <SearchableSelect
                  id="ai-model-brand"
                  label={uiText('modelUI_icon')}
                  className="w-full"
                  value={model.metadata?.brandOverride || 'auto'}
                  options={[
                    { value: 'auto', label: uiText('modelUI_match') },
                    { value: 'none', label: uiText('modelUI_generic') },
                    ...Array.from(new Set([...commonBrands, ...(brands.data ?? []), ...(model.metadata?.brand ? [model.metadata.brand] : [])])).map(brand => ({
                      value: brand,
                      label: brand,
                      graphic: <ModelBrand brand={brand} />,
                    })),
                  ]}
                  onValueChange={brand => setModel({ ...model, metadata: { ...model.metadata, brandOverride: brand === 'auto' ? undefined : brand } })}
                />
              </Field>
              {(model.metadata || model.providerId) && (
                <div className="rounded-lg border border-border bg-muted/35 p-3">
                  <ModelDetails
                    metadata={model.metadata}
                    providerName={providers.find(p => p.id === model.providerId)?.name}
                  />
                </div>
              )}
              <fieldset className="space-y-2.5 rounded-lg border border-border p-3" disabled={busy}>
                <legend className="px-1 text-xs font-medium text-muted-foreground">{uiText('common_effort')}</legend>
                {reasoningLevels.map((level, index) => (
                  <div key={index} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-2">
                    <Field>
                      <FieldLabel htmlFor={`ai-effort-label-${index}`}>{uiText('modelUI_display')}</FieldLabel>
                      <Input id={`ai-effort-label-${index}`} required maxLength={32} value={effortLabel(level, uiText)}
                        onChange={event => setModel({ ...model, reasoningLevels: reasoningLevels.map((entry, i) => i === index ? { ...entry, label: event.target.value } : entry) })} />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor={`ai-effort-value-${index}`}>{uiText('modelUI_param')}</FieldLabel>
                      <Input id={`ai-effort-value-${index}`} required maxLength={64} value={level.value}
                        onChange={event => setModel({ ...model, reasoningLevels: reasoningLevels.map((entry, i) => i === index ? { ...entry, label: effortLabel(entry, uiText), value: event.target.value } : entry) })} />
                    </Field>
                    <Button type="button" size="icon" variant="ghost" aria-label={uiText('modelUI_deleteLevel', { level: effortLabel(level, uiText) || String(index + 1) })}
                      onClick={() => setModel({ ...model, reasoningLevels: reasoningLevels.filter((_, i) => i !== index) })}>
                      <AnimatedGlyph meaning="delete" />
                    </Button>
                  </div>
                ))}
                <Button type="button" size="sm" variant="outline" disabled={reasoningLevels.length >= maxReasoningLevels}
                  onClick={() => setModel({ ...model, reasoningLevels: [...reasoningLevels, { label: '', value: '' }] })}>
                  <AnimatedGlyph meaning="plus" />{uiText('modelUI_addLevel')}
                </Button>
              </fieldset>
              <Field orientation="horizontal">
                <FieldLabel htmlFor="ai-model-vision" className="font-normal">{uiText('modelUI_image')}</FieldLabel>
                <Switch id="ai-model-vision" checked={Boolean(model.metadata?.modalities?.includes('image'))} disabled={busy}
                  onCheckedChange={checked => {
                    const current = model.metadata?.modalities ?? ['text']
                    const next = checked
                      ? Array.from(new Set([...current, 'text', 'image']))
                      : current.filter(item => item !== 'image')
                    setModel({
                      ...model,
                      metadata: { ...model.metadata, modalities: next, source: model.metadata?.source || '手动' },
                    })
                  }} />
              </Field>
              <Field orientation="horizontal">
                <FieldLabel htmlFor="ai-model-structured-output" className="font-normal">{uiText('modelUI_structured')}</FieldLabel>
                <Switch id="ai-model-structured-output" checked={model.metadata?.structuredOutput ?? false} disabled={busy}
                  onCheckedChange={checked => setModel({ ...model, metadata: { ...model.metadata, structuredOutput: checked } })} />
              </Field>
              <Field orientation="horizontal">
                <FieldLabel htmlFor="ai-model-enabled" className="font-normal">{uiText('modelUI_enabled')}</FieldLabel>
                <Switch id="ai-model-enabled" checked={model.enabled} disabled={busy} onCheckedChange={enabled => setModel({ ...model, enabled })} />
              </Field>
              {mutation.isError && <FieldError>{uiText(configErrorKey(mutation.error))}</FieldError>}
              </FieldGroup>
            </DialogBody>
            <DialogFooter>
              <Button size="sm" type="button" variant="outline" disabled={busy} onClick={() => { setModel(null); mutation.reset() }}>{uiText('list_cancel')}</Button>
              <Button size="sm" type="submit" disabled={busy}>{uiText('modelUI_save')}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      )}
    </Dialog>

    <ConfirmDialog
      open={Boolean(deletingProvider)}
      title={deletingProvider ? uiText('modelUI_deleteProvider', { name: deletingProvider.name }) : ''}
      description={uiText('modelUI_providerWarning')}
      confirmLabel={uiText('theme_confirm')}
      busy={busy}
      error={mutation.isError && deletingProvider ? uiText(configErrorKey(mutation.error)) : undefined}
      onOpenChange={open => { if (!open) { setDeletingProvider(null); mutation.reset() } }}
      onConfirm={() => {
        if (!deletingProvider) return
        mutation.mutate(async () => {
          await api.DeleteProvider(deletingProvider.id, deletingProvider.revision)
          setDeletingProvider(null)
          editProvider(null)
          setModel(null)
        })
      }}
    />

    <ConfirmDialog
      open={Boolean(deletingModel)}
      title={deletingModel ? uiText('modelUI_deleteModel', { name: deletingModel.displayName }) : ''}
      description={uiText('modelUI_modelWarning')}
      confirmLabel={uiText('theme_confirm')}
      busy={busy}
      error={mutation.isError && deletingModel ? uiText(configErrorKey(mutation.error)) : undefined}
      onOpenChange={open => { if (!open) { setDeletingModel(null); mutation.reset() } }}
      onConfirm={() => {
        if (!deletingModel) return
        mutation.mutate(async () => {
          await api.DeleteModel(deletingModel.id, deletingModel.revision)
          setDeletingModel(null)
          setModel(null)
        })
      }}
    />

    <ConfirmDialog
      open={Boolean(testingModel)}
      title={testingModel ? uiText('modelUI_test', { name: testingModel.displayName }) : ''}
      description={uiText('modelUI_testWarning')}
      confirmLabel={testRunning ? uiText('modelUI_testing') : uiText('modelUI_start')}
      destructive={false}
      busy={testRunning}
      onOpenChange={open => { if (!open) closeTestDialog() }}
      onConfirm={() => { if (testingModel) void runTest(testingModel.id) }}
    />
  </div>

  function renderModelRow(item: Model, providerName: string) {
    return (
      <li key={item.id} className="px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <HoverCard openDelay={250}>
            <HoverCardTrigger asChild>
              <div className="flex min-w-0 flex-[1_1_12rem] items-start gap-2.5">
                <span className="mt-0.5 shrink-0">
                  <ModelBrand brand={item.metadata?.brand} override={item.metadata?.brandOverride} />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate font-medium">{item.displayName}</span>
                    {!item.enabled && <StatusBadge tone="muted">{uiText('common_disabled')}</StatusBadge>}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                    {providerName && <span>{providerName}</span>}
                    <ModelCapabilities metadata={item.metadata} />
                  </div>
                </div>
              </div>
            </HoverCardTrigger>
            <HoverCardContent align="start" side="top">
              <div className="flex flex-col gap-2">
                <p className="wrap-anywhere font-medium">{item.displayName}</p>
                <ModelDetails metadata={item.metadata} providerName={providerName} />
              </div>
            </HoverCardContent>
          </HoverCard>
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <Button size="sm" variant="ghost" disabled={busy || !activeModels.includes(item)} onClick={() => setTestingModel(item)}>{uiText('backupUI_test')}</Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={event => { editorTrigger.current = event.currentTarget; mutation.reset(); setModel(item) }}>{uiText('menu_edit')}</Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => { mutation.reset(); setDeletingModel(item) }}>{uiText('common_delete')}</Button>
          </div>
        </div>
      </li>
    )
  }
}
