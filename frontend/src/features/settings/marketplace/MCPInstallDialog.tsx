import { useLocale, useUI } from '@/i18n'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, BadgeCheck, CheckCircle2, ExternalLink, Globe, KeyRound, ShieldCheck, Square, Terminal, Webhook } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { TabsTrigger } from '@/components/ui/tabs'
import { native } from '@/lib/native'
import { notify } from '@/lib/notifications'
import { cn } from '@/lib/utils'
import { StatusBadge } from '../settings-primitives'
import { newClientLogAttempt } from '../MCPClientEditor'
import { MarketTranslationModeSwitch, TranslatedMarketText, useMarketAutoTranslate } from './useMarketTranslation'
import * as api from '../../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/api'
import type { ClientConfig, ClientValue } from '../../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/models'
import type { MCPInstallOption, MCPMarketItem } from '../../../../bindings/github.com/coolerks/Fealdhord/internal/marketplace/models'

function MCPDialogIcon({ icon, name }: { icon?: string; name: string }) {
  const [failed, setFailed] = useState(false)
  if (!icon || failed) {
    return (
      <span
        aria-hidden="true"
        className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border/70 bg-muted/60 text-muted-foreground"
      >
        <Webhook className="size-4.5" />
      </span>
    )
  }
  return (
    <img
      src={icon}
      alt={name}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="size-10 shrink-0 rounded-xl border border-border/60 bg-background object-contain p-1.5"
    />
  )
}

export interface MCPInstallTarget {
  provider: string
  serverId: string
  item?: MCPMarketItem
}

function replacePlaceholders(template: string, values: Record<string, string>): string {
  return template.replace(/\$\{([A-Za-z0-9_.-]+)\}|\{([A-Za-z0-9_.-]+)\}/g, (_, k1?: string, k2?: string) => {
    const key = k1 || k2 || ''
    return values[key] ?? values[key.toLowerCase()] ?? ''
  })
}

function sanitizeConnectionName(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/[^\p{L}\p{N}\s_.\-·]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return (cleaned || 'MCP Server').slice(0, 48)
}

function suggestUniqueName(base: string, existingNames: Set<string>): string {
  const root = sanitizeConnectionName(base)
  if (!existingNames.has(root.toLowerCase())) return root
  for (let i = 2; i < 99; i++) {
    const candidate = `${root} ${i}`
    if (!existingNames.has(candidate.toLowerCase())) return candidate
  }
  return `${root} ${Date.now() % 1000}`
}

function unsupportedReasonText(reason: string | undefined, uiText: ReturnType<typeof useUI>): string {
  switch (reason) {
    case 'unsupported_oauth':
      return uiText('market_mcpUnsupportedOAuth')
    case 'unsupported_package':
      return uiText('market_mcpUnsupportedPackage')
    case 'unsupported_secret_location':
      return uiText('market_mcpUnsupportedSecretLocation')
    case 'invalid_template':
      return uiText('market_mcpInvalidTemplate')
    default:
      return uiText('market_mcpUnsupportedTransport')
  }
}

export function MCPInstallDialog({
  target,
  onClose,
  onEditExisting,
  onInstalled,
}: {
  target: MCPInstallTarget | null
  onClose: () => void
  onEditExisting?: (clientId: string) => void
  onInstalled?: (name: string, toolCount: number) => void
}) {
  const uiText = useUI()
  const locale = useLocale()
  const cache = useQueryClient()

  const clientsQuery = useQuery({
    queryKey: ['ai-platform', 'clients'],
    queryFn: () => api.MCPClients(),
    enabled: Boolean(target),
    retry: false,
  })

  const detailQuery = useQuery({
    queryKey: ['market-mcp-detail', target?.provider, target?.serverId],
    queryFn: () => api.GetMCPMarketServer(target!.provider, target!.serverId),
    enabled: Boolean(target && (!target.item || !target.item.installations?.length)),
    retry: false,
  })

  const item: MCPMarketItem | undefined = detailQuery.data ?? target?.item
  const installations = useMemo(() => item?.installations ?? [], [item?.installations])

  const [selectedOptId, setSelectedOptId] = useState('')
  const [connName, setConnName] = useState('')
  const [params, setParams] = useState<Record<string, string>>({})
  const [startupTimeout, setStartupTimeout] = useState(300)
  const [connecting, setConnecting] = useState(false)
  const [attemptId, setAttemptId] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string>()
  const logEndRef = useRef<HTMLDivElement>(null)

  const existingNames = useMemo(
    () => new Set((clientsQuery.data ?? []).map(c => c.name.toLowerCase())),
    [clientsQuery.data],
  )

  const existingInstances = useMemo(() => {
    if (!item) return []
    const ids = new Set(item.installedIds ?? [])
    return (clientsQuery.data ?? []).filter(
      c =>
        ids.has(c.id) ||
        (c.config.source?.canonicalId && c.config.source.canonicalId === item.canonicalId) ||
        (c.config.source?.provider === item.provider && c.config.source?.serverId === item.id),
    )
  }, [clientsQuery.data, item])

  useEffect(() => {
    if (!item) return
    const firstSupported = installations.find(o => o.supported) ?? installations[0]
    setSelectedOptId(firstSupported?.id ?? '')
    setConnName(suggestUniqueName(item.name, existingNames))
    setStartupTimeout(300)
    setErrorMsg(undefined)
    setAttemptId(null)
  }, [item?.id, item?.provider, installations.length]) // eslint-disable-line react-hooks/exhaustive-deps

  const activeOpt: MCPInstallOption | undefined = useMemo(
    () => installations.find(o => o.id === selectedOptId) ?? installations[0],
    [installations, selectedOptId],
  )

  useMarketAutoTranslate([
    item?.description ?? '',
    ...installations.map(o => o.description ?? ''),
    ...(activeOpt?.parameters ?? []).map(p => p.description ?? ''),
  ])

  // 切换安装方式时初始化默认参数
  useEffect(() => {
    if (!activeOpt) return
    const initial: Record<string, string> = {}
    for (const p of activeOpt.parameters ?? []) {
      if (p.default) initial[p.key] = p.default
    }
    setParams(initial)
    setErrorMsg(undefined)
  }, [activeOpt?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const liveLogs = useQuery({
    queryKey: ['mcp-market-install-logs', attemptId],
    queryFn: () => api.MCPClientLogs(attemptId!, true),
    enabled: Boolean(attemptId),
    refetchInterval: connecting ? 800 : false,
    retry: false,
    gcTime: 0,
  })

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ block: 'end' })
  }, [liveLogs.data?.length])

  const mergedParams = useMemo(() => {
    const out: Record<string, string> = {}
    for (const p of activeOpt?.parameters ?? []) {
      const val = (params[p.key] ?? p.default ?? '').trim()
      out[p.key] = val
      out[p.key.toLowerCase()] = val
    }
    return out
  }, [activeOpt, params])

  const commandPreview = useMemo(() => {
    if (!activeOpt || activeOpt.transport !== 'stdio') return ''
    const cmd = replacePlaceholders(activeOpt.command ?? '', mergedParams)
    const args = (activeOpt.args ?? []).map(arg => {
      // 对包含密钥的参数在预览中掩码
      const hasSecret = (activeOpt.parameters ?? []).some(
        p => p.secret && (arg.includes(`\${${p.key}}`) || arg.includes(`{${p.key}}`)),
      )
      if (hasSecret) return arg
      return replacePlaceholders(arg, mergedParams)
    })
    return [cmd, ...args].filter(Boolean).join(' ')
  }, [activeOpt, mergedParams])

  const endpointPreview = useMemo(() => {
    if (!activeOpt || activeOpt.transport !== 'streamable-http') return ''
    const raw = activeOpt.endpoint ?? ''
    const safeValues: Record<string, string> = {}
    for (const p of activeOpt.parameters ?? []) {
      const val = p.secret ? `\${${p.key}}` : (mergedParams[p.key] ?? '')
      safeValues[p.key] = val
      safeValues[p.key.toLowerCase()] = val
    }
    return replacePlaceholders(raw, safeValues)
  }, [activeOpt, mergedParams])

  function handleStop() {
    if (!attemptId) return
    void api.CancelMCPConnect(attemptId)
  }

  function handleClose() {
    if (connecting) return
    setAttemptId(null)
    setErrorMsg(undefined)
    onClose()
  }

  async function handleConfirmInstall(event: React.FormEvent) {
    event.preventDefault()
    if (!item || !activeOpt || !activeOpt.supported) return

    for (const p of activeOpt.parameters ?? []) {
      const val = (params[p.key] ?? p.default ?? '').trim()
      if (p.required && !val) {
        setErrorMsg(uiText('market_mcpMissingParam', { name: p.name || p.key }))
        return
      }
    }

    const nextAttemptId = newClientLogAttempt()
    setAttemptId(nextAttemptId)
    setConnecting(true)
    setErrorMsg(undefined)

    const config: ClientConfig = {
      name: connName.trim() || sanitizeConnectionName(item.name),
      endpoint: '',
      command: '',
      args: [],
      attemptId: nextAttemptId,
      newConnection: true,
      source: {
        provider: item.provider,
        serverId: item.id,
        canonicalId: item.canonicalId,
        version: item.version,
        installMethod: activeOpt.name,
        homepage: item.homepage,
        repository: item.repoUrl,
      },
    }

    if (activeOpt.transport === 'stdio') {
      config.command = replacePlaceholders(activeOpt.command ?? '', mergedParams)
      config.args = (activeOpt.args ?? [])
        .map(arg => replacePlaceholders(arg, mergedParams))
        .filter((v, i) => v !== '' || !(activeOpt.args?.[i] ?? '').includes('${'))
      config.startupTimeout = Math.max(15, Math.min(3600, Number(startupTimeout) || 300))
      config.injectProxyEnv = true
      const envEntries: ClientValue[] = []
      for (const [k, tmpl] of Object.entries(activeOpt.envTemplate ?? {})) {
        const val = replacePlaceholders(tmpl ?? '', mergedParams)
        if (val) envEntries.push({ name: k, value: val })
      }
      if (envEntries.length > 0) config.environment = envEntries
    } else {
      config.endpoint = replacePlaceholders(activeOpt.endpoint ?? '', mergedParams)
      const headerEntries: ClientValue[] = []
      for (const [k, tmpl] of Object.entries(activeOpt.headersTemplate ?? {})) {
        const val = replacePlaceholders(tmpl ?? '', mergedParams).trim()
        if (val && val.toLowerCase() !== 'bearer') {
          headerEntries.push({ name: k, value: val })
        }
      }
      if (headerEntries.length > 0) config.headers = headerEntries
    }

    try {
      const status = await api.ConnectMCP(config)
      void cache.invalidateQueries({ queryKey: ['ai-platform'] })
      void cache.invalidateQueries({ queryKey: ['market-mcp-list'] })
      const toolCount = status.tools?.length ?? 0
      void notify(uiText('market_mcpInstalled', { name: status.name, tools: String(toolCount) }))
      onInstalled?.(status.name, toolCount)
      onClose()
    } catch (err) {
      const code = err instanceof Error ? err.message : ''
      if (code === 'Cancelled') {
        setErrorMsg(uiText('market_installCancelled'))
      } else {
        setErrorMsg(code || uiText('mcpUI_saveError'))
      }
    } finally {
      setConnecting(false)
    }
  }

  return (
    <Dialog open={Boolean(target)} onOpenChange={open => { if (!open) handleClose() }}>
      {target && (
        <DialogContent aria-describedby={undefined} className="sm:max-w-2xl">
          <DialogHeader className="space-y-2 pb-1">
            <div className="flex items-start justify-between gap-3 pr-7">
              <div className="flex min-w-0 items-center gap-3">
                <MCPDialogIcon key={item?.icon || item?.id || target.serverId} icon={item?.icon} name={item?.name || target.serverId} />
                <div className="min-w-0 space-y-0.5">
                  <DialogTitle className="flex flex-wrap items-center gap-1.5 text-base">
                    <span className="truncate">{item?.name || uiText('market_mcpPreviewTitle')}</span>
                    {(item?.official || item?.verified) && (
                      <BadgeCheck className="size-4 shrink-0 text-sky-500" aria-hidden="true" />
                    )}
                    {item?.version && (
                      <span className="font-mono text-[11px] font-normal text-muted-foreground">v{item.version}</span>
                    )}
                    {item?.license && <StatusBadge tone="muted">{item.license}</StatusBadge>}
                    {item?.repoArchived && <StatusBadge tone="warning">{uiText('market_archived')}</StatusBadge>}
                  </DialogTitle>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-muted-foreground">
                    {item?.author && <span>{item.author}</span>}
                    {item?.repoUrl && (
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
                        onClick={() => void native.openURL(item.repoUrl!)}
                      >
                        <ExternalLink className="size-3" />
                        <span>{uiText('market_openRepo')}</span>
                      </button>
                    )}
                    {item?.homepage && (
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
                        onClick={() => void native.openURL(item.homepage!)}
                      >
                        <Globe className="size-3" />
                        <span>{uiText('market_openHomepage')}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <MarketTranslationModeSwitch />
            </div>

            {item?.description && (
              <TranslatedMarketText
                text={item.description}
                allowManual
                className="line-clamp-3 text-xs leading-relaxed text-muted-foreground"
                originalClassName="line-clamp-3"
              />
            )}
          </DialogHeader>

          <form className="flex min-h-0 flex-1 flex-col gap-3" onSubmit={event => void handleConfirmInstall(event)}>
            <DialogBody className="space-y-4">
              {detailQuery.isPending && !item ? (
                <div className="py-10 text-center text-sm text-muted-foreground">{uiText('market_loading')}</div>
              ) : !item ? (
                <FieldError>{uiText('market_loadFailed')}</FieldError>
              ) : (
                <>
                  {/* 已安装多实例提示 */}
                  {existingInstances.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/25 bg-primary/6 px-3 py-2 text-xs">
                      <span className="text-foreground/90">
                        {uiText('market_mcpExistingNotice', { n: String(existingInstances.length) })}
                      </span>
                      {onEditExisting && (
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          disabled={connecting}
                          onClick={() => {
                            const firstId = existingInstances[0].id
                            handleClose()
                            onEditExisting(firstId)
                          }}
                        >
                          {uiText('market_mcpEditExisting')}
                        </Button>
                      )}
                    </div>
                  )}

                  {/* 仅多种安装方式时展示紧凑分段切换，单一方式不再占半宽空框 */}
                  {installations.length > 1 && (
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-medium text-foreground">{uiText('market_mcpInstallMethod')}</span>
                        <ChoiceTabs
                          value={activeOpt?.id ?? ''}
                          onValueChange={setSelectedOptId}
                          disabled={connecting}
                        >
                          {installations.map(opt => (
                            <TabsTrigger
                              key={opt.id}
                              value={opt.id}
                              className={cn('px-2.5 text-xs', !opt.supported && 'opacity-60')}
                            >
                              {opt.transport === 'stdio' ? <Terminal className="size-3.5" /> : <Globe className="size-3.5" />}
                              <span>{opt.name}</span>
                              {opt.recommended && opt.supported && (
                                <span className="rounded bg-primary/12 px-1 py-0.5 text-[10px] font-medium leading-none text-primary">
                                  {uiText('market_mcpRecommended')}
                                </span>
                              )}
                            </TabsTrigger>
                          ))}
                        </ChoiceTabs>
                      </div>
                      {activeOpt?.description && (
                        <TranslatedMarketText
                          text={activeOpt.description}
                          className="text-xs leading-relaxed text-muted-foreground"
                        />
                      )}
                    </div>
                  )}

                  {activeOpt && !activeOpt.supported ? (
                    <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
                      {unsupportedReasonText(activeOpt.unsupportedReason, uiText)}
                    </div>
                  ) : activeOpt ? (
                    <FieldGroup className="gap-3.5">
                      {/* 紧凑终端 / 端点审查条 */}
                      <div className="overflow-hidden rounded-lg border border-border/75 bg-muted/25">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/50 px-3 py-1.5">
                          <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                            {activeOpt.transport === 'stdio' ? (
                              <Terminal className="size-3.5" />
                            ) : (
                              <Globe className="size-3.5" />
                            )}
                            <span>
                              {activeOpt.transport === 'stdio'
                                ? uiText('market_mcpCommandReview')
                                : uiText('market_mcpEndpointReview')}
                            </span>
                            {installations.length === 1 && (
                              <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-foreground/80">
                                {activeOpt.name} · {activeOpt.transport}
                              </span>
                            )}
                          </div>
                          {activeOpt.transport === 'stdio' && activeOpt.runtime && (
                            <span
                              className={cn(
                                'inline-flex items-center gap-1 text-[11px]',
                                activeOpt.runtimeAvailable === false
                                  ? 'text-amber-700 dark:text-amber-300'
                                  : 'text-emerald-700 dark:text-emerald-400',
                              )}
                            >
                              {activeOpt.runtimeAvailable === false ? (
                                <>
                                  <AlertTriangle className="size-3 shrink-0" />
                                  <span>{uiText('market_mcpRuntimeMissing', { runtime: activeOpt.runtime })}</span>
                                </>
                              ) : (
                                <>
                                  <ShieldCheck className="size-3 shrink-0" />
                                  <span>{uiText('market_mcpRuntimeOk', { runtime: activeOpt.runtime })}</span>
                                </>
                              )}
                            </span>
                          )}
                        </div>
                        <pre className="select-text overflow-x-auto whitespace-pre-wrap break-all px-3 py-2.5 font-mono text-xs text-foreground">
                          {activeOpt.transport === 'stdio' ? `$ ${commandPreview}` : endpointPreview}
                        </pre>
                      </div>

                      {/* 连接名与启动超时 */}
                      <div className={cn('grid gap-3', activeOpt.transport === 'stdio' && 'sm:grid-cols-[minmax(0,1fr)_128px]')}>
                        <Field>
                          <FieldLabel htmlFor="market-mcp-name">{uiText('market_mcpConnectionName')}</FieldLabel>
                          <Input
                            id="market-mcp-name"
                            required
                            disabled={connecting}
                            value={connName}
                            onChange={e => setConnName(e.target.value)}
                          />
                        </Field>
                        {activeOpt.transport === 'stdio' && (
                          <Field>
                            <FieldLabel htmlFor="market-mcp-timeout">{uiText('market_mcpStartupTimeout')}</FieldLabel>
                            <Input
                              id="market-mcp-timeout"
                              type="number"
                              min={15}
                              max={3600}
                              disabled={connecting}
                              value={startupTimeout}
                              onChange={e => setStartupTimeout(Number(e.target.value))}
                            />
                          </Field>
                        )}
                      </div>

                      {/* 动态参数表单 */}
                      {(activeOpt.parameters ?? []).length > 0 && (
                        <div className="space-y-3 rounded-lg border border-border/70 p-3">
                          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <KeyRound className="size-3.5" />
                            <span>{uiText('market_mcpSecretHint')}</span>
                          </div>
                          {(activeOpt.parameters ?? []).map(p => (
                            <Field key={p.key}>
                              <FieldLabel htmlFor={`market-param-${p.key}`}>
                                {p.name || p.key}
                                {p.required && <span className="ml-1 text-destructive">*</span>}
                              </FieldLabel>
                              <Input
                                id={`market-param-${p.key}`}
                                type={p.secret ? 'password' : 'text'}
                                autoComplete="off"
                                required={p.required}
                                disabled={connecting}
                                placeholder={p.placeholder || p.default || p.key}
                                value={params[p.key] ?? ''}
                                onChange={e => setParams(prev => ({ ...prev, [p.key]: e.target.value }))}
                              />
                              {p.description && (
                                <FieldDescription>
                                  <TranslatedMarketText text={p.description} className="text-xs text-muted-foreground" />
                                </FieldDescription>
                              )}
                            </Field>
                          ))}
                        </div>
                      )}
                    </FieldGroup>
                  ) : null}

                  {/* 实时安装与连接日志 */}
                  {attemptId && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-medium text-foreground">
                        <span>{uiText('market_mcpLiveLogs')}</span>
                        {connecting && (
                          <span className="text-[11px] text-muted-foreground">{uiText('market_installing')}</span>
                        )}
                      </div>
                      <div className="max-h-44 min-h-24 overflow-auto rounded-lg border border-border bg-muted/35 p-2.5">
                        {liveLogs.data?.length ? (
                          <pre className="select-text whitespace-pre-wrap break-all font-mono text-[11px] leading-relaxed text-foreground/90">
                            {liveLogs.data
                              .map(entry =>
                                [new Date(entry.time).toLocaleTimeString(locale), entry.source, entry.level, entry.message]
                                  .filter(Boolean)
                                  .join('  '),
                              )
                              .join('\n')}
                          </pre>
                        ) : (
                          <p className="text-xs text-muted-foreground">
                            {connecting ? uiText('mcpEdit_loading') : uiText('mcpEdit_none')}
                          </p>
                        )}
                        <div ref={logEndRef} />
                      </div>
                    </div>
                  )}

                  {errorMsg && <FieldError>{errorMsg}</FieldError>}
                </>
              )}
            </DialogBody>

            <DialogFooter className="sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground">
                <AlertTriangle className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                <span className="truncate">{uiText('market_disclaimer')}</span>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {connecting ? (
                  <Button type="button" size="sm" variant="destructive" onClick={handleStop}>
                    <Square className="size-3 fill-current" />
                    {uiText('market_stopInstall')}
                  </Button>
                ) : (
                  <Button type="button" size="sm" variant="outline" onClick={handleClose}>
                    {uiText('list_cancel')}
                  </Button>
                )}
                <Button
                  type="submit"
                  size="sm"
                  disabled={connecting || !item || !activeOpt?.supported}
                >
                  <CheckCircle2 className="size-3.5" />
                  {connecting ? uiText('market_installing') : uiText('market_confirmInstall')}
                </Button>
              </div>
            </DialogFooter>
          </form>
        </DialogContent>
      )}
    </Dialog>
  )
}
