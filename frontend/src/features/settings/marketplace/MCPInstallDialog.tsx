import { useLocale, useUI } from '@/i18n'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  ShieldCheck,
  Square,
  Terminal,
  Webhook,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { TabsTrigger } from '@/components/ui/tabs'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { native } from '@/lib/native'
import { notify } from '@/lib/notifications'
import { cn } from '@/lib/utils'
import { ConfirmDialog, StatusBadge } from '../settings-primitives'
import { newClientLogAttempt } from '../MCPClientEditor'
import { MarketTranslationModeSwitch, TranslatedMarketText, useMarketAutoTranslate } from './useMarketTranslation'
import * as api from '../../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/api'
import type { ClientConfig, ClientValue } from '../../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/models'
import type { MCPInstallOption, MCPMarketItem } from '../../../../bindings/github.com/coolerks/Fealdhord/internal/marketplace/models'

export interface MCPInstallTarget {
  provider: string
  serverId: string
  item?: MCPMarketItem
}

function formatCompact(n: number, locale: string): string {
  try {
    return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(n)
  } catch {
    return String(n)
  }
}

function MCPDialogIcon({ icon, name }: { icon?: string; name: string }) {
  const [failed, setFailed] = useState(false)
  if (!icon || failed) {
    return (
      <span
        aria-hidden="true"
        className="flex size-14 shrink-0 items-center justify-center rounded-2xl border border-border/70 bg-muted/60 text-muted-foreground"
      >
        <Webhook className="size-6" />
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
      className="size-14 shrink-0 rounded-2xl border border-border/60 bg-background object-contain p-2"
    />
  )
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

export function MCPMarketDetailView({
  target,
  onBack,
  onEditExisting,
  onInstalled,
  inDialog = false,
}: {
  target: MCPInstallTarget
  onBack?: () => void
  onEditExisting?: (clientId: string) => void
  onInstalled?: (name: string, toolCount: number) => void
  inDialog?: boolean
}) {
  const uiText = useUI()
  const locale = useLocale()
  const cache = useQueryClient()

  const clientsQuery = useQuery({
    queryKey: ['ai-platform', 'clients'],
    queryFn: () => api.MCPClients(),
    retry: false,
  })

  const detailQuery = useQuery({
    queryKey: ['market-mcp-detail', target.provider, target.serverId],
    queryFn: () => api.GetMCPMarketServer(target.provider, target.serverId),
    enabled: Boolean(!target.item || !target.item.installations?.length),
    retry: false,
  })

  const item: MCPMarketItem | undefined = detailQuery.data ?? target.item
  const installations = useMemo(() => item?.installations ?? [], [item?.installations])

  const [selectedOptId, setSelectedOptId] = useState('')
  const [connName, setConnName] = useState('')
  const [params, setParams] = useState<Record<string, string>>({})
  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, boolean>>({})
  const [startupTimeout, setStartupTimeout] = useState(300)
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [connecting, setConnecting] = useState(false)
  const [attemptId, setAttemptId] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string>()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [copiedCmd, setCopiedCmd] = useState(false)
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

  useEffect(() => {
    if (!activeOpt) return
    const initial: Record<string, string> = {}
    for (const p of activeOpt.parameters ?? []) {
      if (p.default) initial[p.key] = p.default
    }
    setParams(initial)
    setRevealedSecrets({})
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

  function handleBack() {
    if (connecting) return
    setAttemptId(null)
    setErrorMsg(undefined)
    onBack?.()
  }

  function handleRequestInstall() {
    if (!item || !activeOpt || !activeOpt.supported || connecting) return
    for (const p of activeOpt.parameters ?? []) {
      const val = (params[p.key] ?? p.default ?? '').trim()
      if (p.required && !val) {
        setErrorMsg(uiText('market_mcpMissingParam', { name: p.name || p.key }))
        return
      }
    }
    setErrorMsg(undefined)
    setConfirmOpen(true)
  }

  async function executeInstall() {
    if (!item || !activeOpt || !activeOpt.supported) return
    setConfirmOpen(false)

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
      onBack?.()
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

  function handleCopyPreview() {
    const text = activeOpt?.transport === 'stdio' ? commandPreview : endpointPreview
    if (!text) return
    void native.copy(text).then(() => {
      setCopiedCmd(true)
      window.setTimeout(() => setCopiedCmd(false), 1500)
    })
  }

  const displayName = item?.name || target.serverId
  const transportsLabel = (item?.transports ?? [])
    .map(t => (t === 'streamable-http' ? 'HTTP' : t))
    .join(' / ')

  return (
    <div className="space-y-5">
      {/* 顶部极简导航栏：仅图标返回按钮 + 翻译切换 */}
      {!inDialog && (
        <div className="flex items-center justify-between gap-2">
          {onBack ? (
            <SimpleTooltip content={uiText('market_back')}>
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                aria-label={uiText('market_back')}
                disabled={connecting}
                onClick={handleBack}
              >
                <ArrowLeft className="size-4" />
              </Button>
            </SimpleTooltip>
          ) : (
            <span />
          )}
          <MarketTranslationModeSwitch />
        </div>
      )}

      {detailQuery.isPending && !item ? (
        <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
          {uiText('market_loading')}
        </div>
      ) : !item ? (
        <FieldError>{uiText('market_loadFailed')}</FieldError>
      ) : (
        <>
          {/* App Store 风格 Hero 头区 */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 flex-1 items-start gap-4">
              <MCPDialogIcon key={item.icon || item.id} icon={item.icon} name={item.name} />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-xl font-semibold tracking-tight text-foreground">{displayName}</h2>
                  {(item.official || item.verified) && (
                    <SimpleTooltip content={uiText('market_verified')}>
                      <BadgeCheck className="size-4.5 shrink-0 text-sky-500" />
                    </SimpleTooltip>
                  )}
                  {item.repoArchived && <StatusBadge tone="warning">{uiText('market_archived')}</StatusBadge>}
                </div>
                {item.author && <p className="text-xs text-muted-foreground">{item.author}</p>}
                {item.description && (
                  <TranslatedMarketText
                    text={item.description}
                    allowManual
                    className="line-clamp-2 pt-0.5 text-xs leading-relaxed text-muted-foreground"
                    originalClassName="line-clamp-2"
                  />
                )}
              </div>
            </div>

            {/* 右上角主行动区 */}
            <div className="flex shrink-0 items-center gap-2 sm:pt-0.5">
              {item.repoUrl && (
                <SimpleTooltip content={uiText('market_openRepo')}>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="outline"
                    aria-label={uiText('market_openRepo')}
                    onClick={() => void native.openURL(item.repoUrl!)}
                  >
                    <ExternalLink className="size-3.5" />
                  </Button>
                </SimpleTooltip>
              )}
              {connecting ? (
                <Button type="button" size="sm" variant="destructive" className="min-w-24 rounded-full px-4" onClick={handleStop}>
                  <Square className="size-3 fill-current" />
                  {uiText('market_stopInstall')}
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  className="min-w-24 rounded-full px-4"
                  disabled={!activeOpt?.supported}
                  onClick={handleRequestInstall}
                >
                  <CheckCircle2 className="size-3.5" />
                  {existingInstances.length > 0 ? uiText('market_addInstance') : uiText('market_install')}
                </Button>
              )}
            </div>
          </div>

          {/* App Store 式横向指标条 */}
          <div className="flex flex-wrap items-center divide-x divide-border/70 border-y border-border/60 py-2.5 text-xs">
            {item.stars ? (
              <div className="flex flex-col gap-0.5 pr-5">
                <span className="text-[10px] text-muted-foreground">{uiText('market_metricStars')}</span>
                <span className="font-semibold text-foreground tabular-nums">{formatCompact(item.stars, locale)}</span>
              </div>
            ) : null}
            {item.npmDownloads ? (
              <div className={cn('flex flex-col gap-0.5', item.stars ? 'px-5' : 'pr-5')}>
                <span className="text-[10px] text-muted-foreground">{uiText('market_metricDownloads')}</span>
                <span className="font-semibold text-foreground tabular-nums">
                  {formatCompact(item.npmDownloads, locale)}
                </span>
              </div>
            ) : null}
            {transportsLabel && (
              <div className={cn('flex flex-col gap-0.5', item.stars || item.npmDownloads ? 'px-5' : 'pr-5')}>
                <span className="text-[10px] text-muted-foreground">{uiText('market_metricTransport')}</span>
                <span className="font-mono text-xs font-semibold text-foreground">{transportsLabel}</span>
              </div>
            )}
            {item.license && (
              <div className="flex flex-col gap-0.5 px-5">
                <span className="text-[10px] text-muted-foreground">{uiText('market_metricLicense')}</span>
                <span className="font-semibold text-foreground">{item.license}</span>
              </div>
            )}
            {item.version && (
              <div className="flex flex-col gap-0.5 pl-5">
                <span className="text-[10px] text-muted-foreground">{uiText('market_metricVersion')}</span>
                <span className="font-mono text-xs font-semibold text-foreground">v{item.version}</span>
              </div>
            )}
          </div>

          {/* VS Code / IDEA 风格左右双栏 */}
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_270px]">
            {/* 左侧主区：配置与实时日志 */}
            <form
              className="min-w-0 space-y-4"
              onSubmit={event => {
                event.preventDefault()
                handleRequestInstall()
              }}
            >
              {/* 多种安装方式时才显示分段切换 */}
              {installations.length > 1 && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-foreground">{uiText('market_mcpInstallMethod')}</span>
                    <ChoiceTabs value={activeOpt?.id ?? ''} onValueChange={setSelectedOptId} disabled={connecting}>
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
                <div className="rounded-xl border border-border bg-muted/30 p-4 text-xs text-muted-foreground">
                  {unsupportedReasonText(activeOpt.unsupportedReason, uiText)}
                </div>
              ) : activeOpt ? (
                <FieldGroup className="gap-4">
                  {/* 紧凑终端 / 端点审查条 */}
                  <div className="overflow-hidden rounded-xl border border-border/75 bg-muted/25">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/50 px-3.5 py-2">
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
                      <div className="flex items-center gap-2">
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
                        <SimpleTooltip content={uiText('files_copy')}>
                          <Button
                            type="button"
                            size="icon-xs"
                            variant="ghost"
                            aria-label={uiText('files_copy')}
                            onClick={handleCopyPreview}
                          >
                            {copiedCmd ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3" />}
                          </Button>
                        </SimpleTooltip>
                      </div>
                    </div>
                    <pre className="select-text overflow-x-auto whitespace-pre-wrap break-all px-3.5 py-3 font-mono text-xs text-foreground">
                      {activeOpt.transport === 'stdio' ? `$ ${commandPreview}` : endpointPreview}
                    </pre>
                  </div>

                  {/* 动态参数表单 */}
                  {(activeOpt.parameters ?? []).length > 0 && (
                    <div className="space-y-3 rounded-xl border border-border/70 bg-card/60 p-4">
                      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        <KeyRound className="size-3.5" />
                        <span>{uiText('market_mcpSecretHint')}</span>
                      </div>
                      {(activeOpt.parameters ?? []).map(p => {
                        const revealed = Boolean(revealedSecrets[p.key])
                        return (
                          <Field key={p.key}>
                            <FieldLabel htmlFor={`market-param-${p.key}`}>
                              {p.name || p.key}
                              {p.required && <span className="ml-1 text-destructive">*</span>}
                            </FieldLabel>
                            <div className="relative">
                              <Input
                                id={`market-param-${p.key}`}
                                type={p.secret && !revealed ? 'password' : 'text'}
                                autoComplete="off"
                                required={p.required}
                                disabled={connecting}
                                className={p.secret ? 'pr-9' : undefined}
                                placeholder={p.placeholder || p.default || p.key}
                                value={params[p.key] ?? ''}
                                onChange={e => setParams(prev => ({ ...prev, [p.key]: e.target.value }))}
                              />
                              {p.secret && (
                                <button
                                  type="button"
                                  tabIndex={-1}
                                  aria-label={revealed ? uiText('market_transHide') : p.name || p.key}
                                  onClick={() =>
                                    setRevealedSecrets(prev => ({ ...prev, [p.key]: !prev[p.key] }))
                                  }
                                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                >
                                  {revealed ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                                </button>
                              )}
                            </div>
                            {p.description && (
                              <FieldDescription>
                                <TranslatedMarketText text={p.description} className="text-xs text-muted-foreground" />
                              </FieldDescription>
                            )}
                          </Field>
                        )
                      })}
                    </div>
                  )}

                  {/* 连接名与折叠的高级选项 */}
                  <div className="space-y-3 rounded-xl border border-border/70 bg-card/60 p-4">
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
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => setAdvancedOpen(v => !v)}
                          className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                        >
                          {advancedOpen ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
                          <span>{uiText('market_advancedOptions')}</span>
                        </button>
                        {advancedOpen && (
                          <div className="mt-3 max-w-44">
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
                          </div>
                        )}
                      </div>
                    )}
                  </div>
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
                  <div className="max-h-48 min-h-24 overflow-auto rounded-xl border border-border bg-muted/35 p-3">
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
            </form>

            {/* 右侧元信息侧栏 */}
            <aside className="space-y-5 text-xs">
              {existingInstances.length > 0 && (
                <section className="space-y-2 rounded-xl border border-primary/25 bg-primary/5 p-3.5">
                  <p className="leading-relaxed text-foreground/90">
                    {uiText('market_mcpExistingNotice', { n: String(existingInstances.length) })}
                  </p>
                  {onEditExisting && (
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      disabled={connecting}
                      onClick={() => {
                        const firstId = existingInstances[0].id
                        handleBack()
                        onEditExisting(firstId)
                      }}
                    >
                      {uiText('market_mcpEditExisting')}
                    </Button>
                  )}
                </section>
              )}

              <section className="space-y-2 rounded-xl border border-border/60 bg-card/60 p-3.5">
                <h3 className="font-semibold text-foreground">{uiText('market_infoSection')}</h3>
                <dl className="space-y-2 text-[11px]">
                  {item.author && (
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-muted-foreground">{uiText('market_metricSource')}</dt>
                      <dd className="truncate text-foreground">{item.author}</dd>
                    </div>
                  )}
                  {item.version && (
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-muted-foreground">{uiText('market_metricVersion')}</dt>
                      <dd className="font-mono text-foreground">v{item.version}</dd>
                    </div>
                  )}
                  {item.license && (
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-muted-foreground">{uiText('market_metricLicense')}</dt>
                      <dd className="text-foreground">{item.license}</dd>
                    </div>
                  )}
                </dl>
                {(item.repoUrl || item.homepage) && (
                  <div className="flex flex-col gap-1.5 border-t border-border/50 pt-2">
                    {item.repoUrl && (
                      <button
                        type="button"
                        onClick={() => void native.openURL(item.repoUrl!)}
                        className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
                      >
                        <ExternalLink className="size-3" />
                        <span>{uiText('market_openRepo')}</span>
                      </button>
                    )}
                    {item.homepage && (
                      <button
                        type="button"
                        onClick={() => void native.openURL(item.homepage!)}
                        className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
                      >
                        <Globe className="size-3" />
                        <span>{uiText('market_openHomepage')}</span>
                      </button>
                    )}
                  </div>
                )}
              </section>

              <p className="text-[11px] leading-relaxed text-muted-foreground/85">
                {uiText('market_mcpPermissionNotice')}
              </p>

              {(item.tags ?? []).length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {(item.tags ?? []).slice(0, 8).map(tag => (
                    <span
                      key={tag}
                      className="rounded-full bg-muted/70 px-2 py-0.5 text-[10px] text-muted-foreground"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </aside>
          </div>
        </>
      )}

      {/* 点击「安装」后的极简二次确认小弹窗 */}
      <ConfirmDialog
        open={confirmOpen}
        title={uiText('market_confirmDialogTitle', { name: connName.trim() || displayName })}
        description={uiText('market_disclaimer')}
        confirmLabel={uiText('market_confirmInstall')}
        destructive={false}
        busy={connecting}
        onOpenChange={setConfirmOpen}
        onConfirm={() => void executeInstall()}
      />
    </div>
  )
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
  return (
    <Dialog open={Boolean(target)} onOpenChange={open => { if (!open) onClose() }}>
      {target && (
        <DialogContent aria-describedby={undefined} className="sm:max-w-4xl">
          <DialogHeader>
            <div className="flex items-center justify-between gap-2 pr-7">
              <DialogTitle className="text-sm font-medium text-muted-foreground">
                {uiText('market_mcpTab')}
              </DialogTitle>
              <MarketTranslationModeSwitch />
            </div>
          </DialogHeader>
          <DialogBody>
            <MCPMarketDetailView
              target={target}
              onBack={onClose}
              onEditExisting={onEditExisting}
              onInstalled={onInstalled}
              inDialog
            />
          </DialogBody>
        </DialogContent>
      )}
    </Dialog>
  )
}
