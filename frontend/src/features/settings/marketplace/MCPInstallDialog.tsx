import { useLocale, useUI } from '@/i18n'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  BadgeCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  Square,
  Terminal,
  Webhook,
} from 'lucide-react'
import { SemanticButton } from '@/components/semantic-button'
import { Button } from '@/components/ui/button'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { TabsTrigger } from '@/components/ui/tabs'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { credentialStoreNameKey } from '@/lib/environment'
import { native } from '@/lib/native'
import { getScrollBehavior } from '@/lib/motion-tokens'
import { notify } from '@/lib/notifications'
import { cn } from '@/lib/utils'
import { clientConnectionError } from '../AIPlatformSettings'
import { useSettingsOverlay } from '../settings-header-context'
import { StatusBadge } from '../settings-primitives'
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

function MCPDialogIcon({ icon, name, size = 'lg' }: { icon?: string; name: string; size?: 'xs' | 'sm' | 'lg' }) {
  const [failed, setFailed] = useState(false)
  const boxClass = size === 'xs' ? 'size-5 rounded-md' : size === 'sm' ? 'size-9 rounded-xl' : 'size-14 rounded-2xl'
  const iconClass = size === 'xs' ? 'size-3' : size === 'sm' ? 'size-4' : 'size-6'
  if (!icon || failed) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          'flex shrink-0 items-center justify-center border border-border/70 bg-muted/60 text-muted-foreground',
          boxClass,
        )}
      >
        <Webhook className={iconClass} />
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
      className={cn(
        'shrink-0 border border-border/60 bg-background object-contain',
        size === 'xs' ? 'size-5 rounded-md p-0.5' : size === 'sm' ? 'size-9 rounded-xl p-1.5' : 'size-14 rounded-2xl p-2',
      )}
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

function isOAuthOption(opt?: MCPInstallOption): boolean {
  return opt?.auth === 'oauth' || opt?.auth === 'oauth2'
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

function buildOptionPreviewText(opt: MCPInstallOption, values?: Record<string, string>): string {
  if (opt.transport === 'stdio') {
    const cmd = values ? replacePlaceholders(opt.command ?? '', values) : (opt.command ?? '')
    const args = (opt.args ?? []).map(arg => {
      if (!values) return arg
      const hasSecret = (opt.parameters ?? []).some(
        p => p.secret && (arg.includes(`\${${p.key}}`) || arg.includes(`{${p.key}}`)),
      )
      return hasSecret ? arg : replacePlaceholders(arg, values)
    })
    return [cmd, ...args].filter(Boolean).join(' ')
  }
  const raw = opt.endpoint ?? ''
  if (!values) return raw
  const safeValues: Record<string, string> = {}
  for (const p of opt.parameters ?? []) {
    const val = p.secret ? `\${${p.key}}` : (values[p.key] ?? '')
    safeValues[p.key] = val
    safeValues[p.key.toLowerCase()] = val
  }
  return replacePlaceholders(raw, safeValues)
}

/**
 * 聚焦的安装配置与确认弹窗（方案 1）：
 * - 选方式（多方式时）→ 命令/端点实时预览 → 连接名称 & 参数表单 → 折叠高级选项 → 实时安装日志
 * - 校验失败时字段就地红框报错 + 自动滚到视野中央并聚焦第一个漏填框
 * - 运行/连接错误固定展示在 Footer 上方，绝不藏在滚动区底部
 */
function MCPInstallConfigModal({
  open,
  item,
  initialOptionId,
  existingNames,
  onClose,
  onInstalled,
}: {
  open: boolean
  item: MCPMarketItem | undefined
  initialOptionId?: string
  existingNames: Set<string>
  onClose: () => void
  onInstalled?: (name: string, toolCount: number) => void
}) {
  const uiText = useUI()
  const locale = useLocale()
  const cache = useQueryClient()

  const installations = useMemo(() => item?.installations ?? [], [item?.installations])
  const supportedOptions = useMemo(() => installations.filter(o => o.supported), [installations])

  const [selectedOptId, setSelectedOptId] = useState('')
  const [connName, setConnName] = useState('')
  const [params, setParams] = useState<Record<string, string>>({})
  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, boolean>>({})
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [startupTimeout, setStartupTimeout] = useState(300)
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [connecting, setConnecting] = useState(false)
  const [attemptId, setAttemptId] = useState<string | null>(null)
  const [connectError, setConnectError] = useState<string>()

  const fieldRefs = useRef<Record<string, HTMLInputElement | null>>({})
  const logEndRef = useRef<HTMLDivElement>(null)
  const openedAuthURLRef = useRef('')
  const triggerRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!open) return
    const active = document.activeElement
    triggerRef.current = active instanceof HTMLElement ? active : null
  }, [open])

  useEffect(() => {
    if (!open || !item) return
    const preferred =
      (initialOptionId && installations.find(o => o.id === initialOptionId && o.supported)) ||
      supportedOptions[0] ||
      installations[0]
    setSelectedOptId(preferred?.id ?? '')
    setConnName(suggestUniqueName(item.name, existingNames))
    setStartupTimeout(300)
    setAdvancedOpen(false)
    setFieldErrors({})
    setConnectError(undefined)
    setAttemptId(null)
    openedAuthURLRef.current = ''
  }, [open, item?.id, item?.provider, initialOptionId]) // eslint-disable-line react-hooks/exhaustive-deps

  const activeOpt: MCPInstallOption | undefined = useMemo(
    () => installations.find(o => o.id === selectedOptId) ?? supportedOptions[0] ?? installations[0],
    [installations, selectedOptId, supportedOptions],
  )
  const isOAuth = isOAuthOption(activeOpt)

  useEffect(() => {
    if (!open || !activeOpt) return
    const initial: Record<string, string> = {}
    for (const p of activeOpt.parameters ?? []) {
      if (p.default) initial[p.key] = p.default
    }
    setParams(initial)
    setRevealedSecrets({})
    setFieldErrors({})
    setConnectError(undefined)
  }, [open, activeOpt?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const liveLogs = useQuery({
    queryKey: ['mcp-market-install-logs', attemptId],
    queryFn: () => api.MCPClientLogs(attemptId!, true),
    enabled: Boolean(open && attemptId && activeOpt?.transport === 'stdio'),
    refetchInterval: connecting ? 800 : false,
    retry: false,
    gcTime: 0,
  })

  const oauthStatus = useQuery({
    queryKey: ['mcp-market-oauth-status', attemptId],
    queryFn: () => api.MCPOAuthStatus(attemptId!),
    enabled: Boolean(open && attemptId && connecting && isOAuth),
    refetchInterval: connecting ? 500 : false,
    retry: false,
    gcTime: 0,
  })

  useEffect(() => {
    const authUrl = oauthStatus.data?.authUrl
    if (!authUrl || openedAuthURLRef.current === authUrl) return
    openedAuthURLRef.current = authUrl
    void native.openURL(authUrl)
  }, [oauthStatus.data?.authUrl])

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

  const previewText = useMemo(
    () => (activeOpt ? buildOptionPreviewText(activeOpt, mergedParams) : ''),
    [activeOpt, mergedParams],
  )
  const secretStoreName = uiText(credentialStoreNameKey())
  const hasSecretParams = useMemo(
    () => (activeOpt?.parameters ?? []).some(p => p.secret),
    [activeOpt?.parameters],
  )

  function handleStop() {
    if (!attemptId) return
    void api.CancelMCPConnect(attemptId)
  }

  function handleClose() {
    if (connecting) return
    setAttemptId(null)
    setConnectError(undefined)
    setFieldErrors({})
    onClose()
  }

  function focusInvalidField(key: string) {
    const el = fieldRefs.current[key]
    if (!el) return
    el.scrollIntoView({ behavior: getScrollBehavior(), block: 'center' })
    window.setTimeout(() => el.focus({ preventScroll: true }), 80)
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!item || !activeOpt || !activeOpt.supported || connecting) return

    // 字段级全量校验：标红 + 自动滚动居中 + 聚焦第一个漏填输入框
    const errors: Record<string, string> = {}
    let firstInvalidKey: string | null = null

    if (!connName.trim()) {
      errors.__connName = uiText('market_mcpFieldRequired')
      firstInvalidKey = '__connName'
    }
    for (const p of activeOpt.parameters ?? []) {
      const val = (params[p.key] ?? p.default ?? '').trim()
      if (p.required && !val) {
        errors[p.key] = uiText('market_mcpMissingParam', { name: p.name || p.key })
        if (!firstInvalidKey) firstInvalidKey = p.key
      }
    }

    if (firstInvalidKey) {
      setFieldErrors(errors)
      setConnectError(undefined)
      focusInvalidField(firstInvalidKey)
      return
    }

    setFieldErrors({})
    setConnectError(undefined)
    openedAuthURLRef.current = ''

    const nextAttemptId = newClientLogAttempt()
    setAttemptId(nextAttemptId)
    setConnecting(true)

    const config: ClientConfig = {
      name: connName.trim() || sanitizeConnectionName(item.name),
      endpoint: '',
      command: '',
      args: [],
      attemptId: nextAttemptId,
      newConnection: true,
      authMode: isOAuth ? 'oauth' : undefined,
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
        if (isOAuth && k.trim().toLowerCase() === 'authorization') continue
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
      setConnectError(clientConnectionError(code, uiText))
    } finally {
      setConnecting(false)
    }
  }

  return (
    <Dialog open={open && Boolean(item)} onOpenChange={next => { if (!next) handleClose() }}>
      {open && item && (
        <DialogContent
          aria-describedby={undefined}
          className="sm:max-w-xl"
          onCloseAutoFocus={event => {
            const trigger = triggerRef.current
            triggerRef.current = null
            if (trigger && trigger.isConnected && !trigger.closest('[inert]')) {
              event.preventDefault()
              trigger.focus({ preventScroll: true })
            }
          }}
        >
          <DialogHeader>
            <div className="flex items-center gap-3 pr-7">
              <MCPDialogIcon key={item.icon || item.id} icon={item.icon} name={item.name} size="sm" />
              <div className="min-w-0">
                <DialogTitle className="truncate text-base">
                  {uiText('market_confirmDialogTitle', { name: item.name })}
                </DialogTitle>
                {activeOpt && (
                  <p className="truncate font-mono text-[11px] text-muted-foreground">
                    {activeOpt.name} · {activeOpt.transport}
                  </p>
                )}
              </div>
            </div>
          </DialogHeader>

          <form noValidate className="flex min-h-0 flex-1 flex-col gap-3" onSubmit={event => void handleSubmit(event)}>
            <DialogBody className="space-y-4">
              {/* 仅存在多个安装方式时显示切换器 */}
              {installations.length > 1 && (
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
                      </TabsTrigger>
                    ))}
                  </ChoiceTabs>
                </div>
              )}

              {activeOpt && !activeOpt.supported ? (
                <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
                  {unsupportedReasonText(activeOpt.unsupportedReason, uiText)}
                </div>
              ) : activeOpt ? (
                <FieldGroup className="gap-3.5">
                  {/* 实时命令 / 端点预览：仅当命令或端点非空时展示，避免渲染空白占位框 */}
                  {previewText.trim() && (
                    <div className="overflow-hidden rounded-lg border border-border/75 bg-muted/25">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/50 px-3 py-1.5 text-[11px]">
                        <span className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
                          {activeOpt.transport === 'stdio' ? <Terminal className="size-3.5" /> : <Globe className="size-3.5" />}
                          {activeOpt.transport === 'stdio'
                            ? uiText('market_mcpCommandReview')
                            : uiText('market_mcpEndpointReview')}
                        </span>
                        {activeOpt.transport === 'stdio' && activeOpt.runtime && (
                          <span
                            className={cn(
                              'inline-flex items-center gap-1',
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
                      <pre className="select-text overflow-x-auto whitespace-pre-wrap break-all px-3 py-2 font-mono text-xs text-foreground">
                        {activeOpt.transport === 'stdio' ? `$ ${previewText}` : previewText}
                      </pre>
                    </div>
                  )}

                  {/* 连接名称 */}
                  <Field>
                    <FieldLabel htmlFor="market-mcp-modal-name">
                      {uiText('market_mcpConnectionName')}
                      <span className="ml-1 text-destructive">*</span>
                    </FieldLabel>
                    <Input
                      ref={el => { fieldRefs.current.__connName = el }}
                      id="market-mcp-modal-name"
                      aria-invalid={Boolean(fieldErrors.__connName) || undefined}
                      disabled={connecting}
                      value={connName}
                      onChange={e => {
                        setConnName(e.target.value)
                        if (fieldErrors.__connName) {
                          setFieldErrors(prev => {
                            const next = { ...prev }
                            delete next.__connName
                            return next
                          })
                        }
                      }}
                    />
                    {fieldErrors.__connName && <FieldError>{fieldErrors.__connName}</FieldError>}
                  </Field>

                  {/* 动态参数表单 */}
                  {(activeOpt.parameters ?? []).length > 0 && (
                    <div className="space-y-3 rounded-lg border border-border/70 p-3">
                      {hasSecretParams && (
                        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                          <KeyRound className="size-3.5 shrink-0" />
                          <span>{uiText('market_mcpSecretHintStore', { store: secretStoreName })}</span>
                        </div>
                      )}
                      {(activeOpt.parameters ?? []).map(p => {
                        const revealed = Boolean(revealedSecrets[p.key])
                        const errText = fieldErrors[p.key]
                        return (
                          <Field key={p.key}>
                            <FieldLabel htmlFor={`market-modal-param-${p.key}`} className="inline-flex items-center gap-1">
                              <span>{p.name || p.key}</span>
                              {p.required && <span className="text-destructive">*</span>}
                              {p.secret && (
                                <SimpleTooltip content={uiText('market_mcpSecretFieldTooltip', { store: secretStoreName })}>
                                  <span
                                    tabIndex={0}
                                    aria-label={uiText('market_mcpSecretFieldTooltip', { store: secretStoreName })}
                                    className="inline-flex cursor-help items-center text-muted-foreground hover:text-foreground"
                                  >
                                    <Lock className="size-3" />
                                  </span>
                                </SimpleTooltip>
                              )}
                            </FieldLabel>
                            <div className="relative">
                              <Input
                                ref={el => { fieldRefs.current[p.key] = el }}
                                id={`market-modal-param-${p.key}`}
                                type={p.secret && !revealed ? 'password' : 'text'}
                                autoComplete="off"
                                aria-invalid={Boolean(errText) || undefined}
                                disabled={connecting}
                                className={p.secret ? 'no-native-reveal pr-9' : undefined}
                                placeholder={p.placeholder || p.default || p.key}
                                value={params[p.key] ?? ''}
                                onChange={e => {
                                  const nextVal = e.target.value
                                  setParams(prev => ({ ...prev, [p.key]: nextVal }))
                                  if (errText) {
                                    setFieldErrors(prev => {
                                      const next = { ...prev }
                                      delete next[p.key]
                                      return next
                                    })
                                  }
                                }}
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
                            {errText && <FieldError>{errText}</FieldError>}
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

                  {/* 折叠的高级选项（启动超时） */}
                  {activeOpt.transport === 'stdio' && (
                    <div>
                      <button
                        type="button"
                        onClick={() => setAdvancedOpen(v => !v)}
                        className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {advancedOpen ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
                        <span>{uiText('market_advancedOptions')}</span>
                      </button>
                      {advancedOpen && (
                        <div className="mt-2.5 max-w-44">
                          <Field>
                            <FieldLabel htmlFor="market-mcp-modal-timeout">
                              {uiText('market_mcpStartupTimeout')}
                            </FieldLabel>
                            <Input
                              id="market-mcp-modal-timeout"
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
                </FieldGroup>
              ) : null}

              {/* OAuth 2.1 浏览器登录提示与授权等待态 */}
              {isOAuth && (
                <div className="space-y-2 rounded-lg border border-primary/25 bg-primary/5 p-3 text-xs">
                  {connecting && oauthStatus.data?.status === 'waiting' && oauthStatus.data.authUrl ? (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-foreground">
                        <Loader2 className="size-3.5 shrink-0 animate-spin text-primary" />
                        <span>{uiText('market_mcpOAuthWaiting')}</span>
                      </span>
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        onClick={() => void native.openURL(oauthStatus.data!.authUrl!)}
                      >
                        <ExternalLink className="size-3" />
                        {uiText('market_mcpOAuthReopen')}
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-start gap-2 text-foreground/90">
                      <KeyRound className="mt-0.5 size-3.5 shrink-0 text-primary" />
                      <span>{uiText('market_mcpOAuthBrowserHint', { store: secretStoreName })}</span>
                    </div>
                  )}
                </div>
              )}

              {/* 实时安装与连接日志（仅 stdio） */}
              {attemptId && activeOpt?.transport === 'stdio' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-medium text-foreground">
                    <span>{uiText('market_mcpLiveLogs')}</span>
                    {connecting && (
                      <span className="text-[11px] text-muted-foreground">{uiText('market_installing')}</span>
                    )}
                  </div>
                  <div className="max-h-40 min-h-20 overflow-auto rounded-lg border border-border bg-muted/35 p-2.5">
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
            </DialogBody>

            {/* 连接/运行错误固定贴在 Footer 上方，绝不藏在滚动区底部 */}
            {connectError && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/8 px-3 py-2 text-xs text-destructive">
                {connectError}
              </div>
            )}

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
                <Button type="submit" size="sm" disabled={connecting || !activeOpt?.supported}>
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

/**
 * MCP 应用商店详情页（方案 1：纯浏览与审查，零表单噪音）：
 * - 顶部返回按钮通过方案 B 放入设置标题栏
 * - 左侧展示所有支持的接入方式只读卡片（命令/端点预览、运行时检测、所需参数列表、一键用此方式安装）
 * - 右侧精简展示已安装实例（如有）、外链、权限说明与标签
 */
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
  const { overlayHost } = useSettingsOverlay()
  const [showStickyHero, setShowStickyHero] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const heroRef = useRef<HTMLDivElement>(null)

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
  const hasSupportedOption = useMemo(() => installations.some(o => o.supported), [installations])

  const [installModalOptId, setInstallModalOptId] = useState<string | null>(null)
  const [copiedOptId, setCopiedOptId] = useState<string | null>(null)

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

  useMarketAutoTranslate([
    item?.description ?? '',
    ...installations.map(o => o.description ?? ''),
    ...installations.flatMap(o => (o.parameters ?? []).map(p => p.description ?? '')),
  ])

  const handleBack = useCallback(() => {
    onBack?.()
  }, [onBack])

  const useOverlayShell = !inDialog && Boolean(overlayHost)

  useEffect(() => {
    const hero = heroRef.current
    const root = scrollRef.current
    if (!useOverlayShell || !hero || !root || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      entries => {
        const entry = entries[0]
        if (entry) setShowStickyHero(!entry.isIntersecting)
      },
      { root, threshold: 0 },
    )
    observer.observe(hero)
    return () => observer.disconnect()
  }, [useOverlayShell, item?.id])

  function handleCopyOption(opt: MCPInstallOption) {
    const text = buildOptionPreviewText(opt)
    if (!text) return
    void native.copy(text).then(() => {
      setCopiedOptId(opt.id)
      window.setTimeout(() => setCopiedOptId(cur => (cur === opt.id ? null : cur)), 1500)
    })
  }

  const displayName = item?.name || target.serverId
  const secretStoreName = uiText(credentialStoreNameKey())
  const transportsLabel = (item?.transports ?? [])
    .map(t => (t === 'streamable-http' ? 'HTTP' : t))
    .join(' / ')

  const installLabel = existingInstances.length > 0 ? uiText('market_addInstance') : uiText('market_install')

  const mainContent = (
    <div className="space-y-5">
      {/* 独立渲染（无覆盖层宿主且非弹窗）时的后备顶栏 */}
      {!inDialog && !useOverlayShell && (
        <div className="flex items-center justify-between gap-2">
          {onBack ? (
            <SemanticButton
              icon={ChevronLeft}
              meaning="chevron-left"
              label={uiText('market_back')}
              onClick={handleBack}
            />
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
          <div ref={heroRef} className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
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
                    className="pt-0.5 text-xs leading-relaxed text-muted-foreground"
                  />
                )}
              </div>
            </div>

            {/* 右上角主行动区（常规按钮形状） */}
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
              <Button
                type="button"
                size="sm"
                disabled={!hasSupportedOption}
                onClick={() => setInstallModalOptId('__default__')}
              >
                <CheckCircle2 className="size-3.5" />
                {installLabel}
              </Button>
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

          {/* 接入方式一览：仅存在右侧实质内容时启双栏，避免右侧只悬两行免责小字 */}
          {(() => {
            const hasSidebarContent =
              existingInstances.length > 0 ||
              Boolean(item.repoUrl || item.homepage) ||
              (item.tags ?? []).length > 0
            const showPerCardInstallBtn = installations.filter(o => o.supported).length > 1
            return (
              <div className={cn('grid gap-6', hasSidebarContent && 'lg:grid-cols-[minmax(0,1fr)_250px]')}>
                <section className="min-w-0 space-y-3">
                  <h3 className="text-xs font-semibold text-foreground">{uiText('market_mcpMethodsTitle')}</h3>
                  {installations.length === 0 ? (
                    detailQuery.isPending ? (
                      <div className="flex items-center gap-2 rounded-xl border border-border/60 bg-muted/20 p-4 text-xs text-muted-foreground">
                        <Loader2 className="size-3.5 animate-spin" />
                        <span>{uiText('market_loading')}</span>
                      </div>
                    ) : detailQuery.isError ? (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/8 p-4 text-xs text-destructive">
                        <span>{uiText('market_loadFailed')}</span>
                        <Button type="button" size="xs" variant="outline" onClick={() => void detailQuery.refetch()}>
                          {uiText('reader_retry')}
                        </Button>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-border/60 bg-muted/20 p-4 text-xs text-muted-foreground">
                        {uiText('market_mcpInvalidTemplate')}
                      </div>
                    )
                  ) : (
                    <div className="space-y-3">
                      {installations.map(opt => {
                        const preview = buildOptionPreviewText(opt)
                        const optParams = opt.parameters ?? []
                        return (
                          <div
                            key={opt.id}
                            className={cn(
                              'overflow-hidden rounded-xl border border-border/70 bg-card/60',
                              !opt.supported && 'opacity-70',
                            )}
                          >
                            {/* 方式头行 */}
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/50 px-4 py-2.5">
                              <div className="flex min-w-0 items-center gap-2">
                                {opt.transport === 'stdio' ? (
                                  <Terminal className="size-3.5 shrink-0 text-muted-foreground" />
                                ) : (
                                  <Globe className="size-3.5 shrink-0 text-muted-foreground" />
                                )}
                                <span className="truncate text-xs font-semibold text-foreground">{opt.name}</span>
                                <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                                  {opt.transport}
                                </span>
                                {isOAuthOption(opt) && (
                                  <StatusBadge tone="active">{uiText('market_mcpOAuthBadge')}</StatusBadge>
                                )}
                                {opt.recommended && opt.supported && (
                                  <StatusBadge tone="active">{uiText('market_mcpRecommended')}</StatusBadge>
                                )}
                              </div>
                              {opt.supported ? (
                                showPerCardInstallBtn && (
                                  <Button
                                    type="button"
                                    size="xs"
                                    variant="outline"
                                    onClick={() => setInstallModalOptId(opt.id)}
                                  >
                                    {uiText('market_mcpInstallWith')}
                                  </Button>
                                )
                              ) : (
                                <span className="text-[11px] text-muted-foreground">
                                  {unsupportedReasonText(opt.unsupportedReason, uiText)}
                                </span>
                              )}
                            </div>

                            <div className="space-y-2.5 px-4 py-3">
                              {opt.description && (
                                <TranslatedMarketText
                                  text={opt.description}
                                  className="text-xs leading-relaxed text-muted-foreground"
                                />
                              )}

                              {preview && (
                                <div className="flex items-start justify-between gap-2 rounded-lg border border-border/60 bg-muted/25 px-3 py-2">
                                  <pre className="select-text min-w-0 flex-1 overflow-x-auto whitespace-pre-wrap break-all font-mono text-xs text-foreground">
                                    {opt.transport === 'stdio' ? `$ ${preview}` : preview}
                                  </pre>
                                  <SimpleTooltip content={uiText('files_copy')}>
                                    <Button
                                      type="button"
                                      size="icon-xs"
                                      variant="ghost"
                                      aria-label={uiText('files_copy')}
                                      onClick={() => handleCopyOption(opt)}
                                    >
                                      {copiedOptId === opt.id ? (
                                        <Check className="size-3 text-emerald-600" />
                                      ) : (
                                        <Copy className="size-3" />
                                      )}
                                    </Button>
                                  </SimpleTooltip>
                                </div>
                              )}

                              {/* 运行时状态 + 参数清单摘要 */}
                              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {optParams.length === 0 ? (
                                    <span className="text-muted-foreground/80">{uiText('market_mcpNoParams')}</span>
                                  ) : (
                                    <>
                                      <span className="text-muted-foreground">{uiText('market_mcpRequiredParams')}:</span>
                                      {optParams.map(p => {
                                        const pill = (
                                          <span
                                            key={p.key}
                                            className="inline-flex items-center gap-1 rounded-md border border-border/60 bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-foreground/85"
                                          >
                                            {p.secret && <Lock className="size-2.5 text-muted-foreground" />}
                                            {p.name || p.key}
                                            {p.required && <span className="text-destructive">*</span>}
                                          </span>
                                        )
                                        return p.secret ? (
                                          <SimpleTooltip
                                            key={p.key}
                                            content={uiText('market_mcpSecretFieldTooltip', { store: secretStoreName })}
                                          >
                                            {pill}
                                          </SimpleTooltip>
                                        ) : (
                                          pill
                                        )
                                      })}
                                    </>
                                  )}
                                </div>

                                {opt.transport === 'stdio' && opt.runtime && (
                                  <span
                                    className={cn(
                                      'inline-flex items-center gap-1',
                                      opt.runtimeAvailable === false
                                        ? 'text-amber-700 dark:text-amber-300'
                                        : 'text-emerald-700 dark:text-emerald-400',
                                    )}
                                  >
                                    {opt.runtimeAvailable === false ? (
                                      <>
                                        <AlertTriangle className="size-3 shrink-0" />
                                        <span>{uiText('market_mcpRuntimeMissing', { runtime: opt.runtime })}</span>
                                      </>
                                    ) : (
                                      <>
                                        <ShieldCheck className="size-3 shrink-0" />
                                        <span>{uiText('market_mcpRuntimeOk', { runtime: opt.runtime })}</span>
                                      </>
                                    )}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                  {!hasSidebarContent && (
                    <p className="text-[11px] leading-relaxed text-muted-foreground/85">
                      {uiText('market_mcpPermissionNotice')}
                    </p>
                  )}
                </section>

                {/* 右侧精简栏：仅在有已安装实例、外链或标签时展示 */}
                {hasSidebarContent && (
                  <aside className="space-y-4 text-xs">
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

                    {(item.repoUrl || item.homepage) && (
                      <section className="flex flex-col gap-2 rounded-xl border border-border/60 bg-card/60 p-3.5">
                        {item.repoUrl && (
                          <button
                            type="button"
                            onClick={() => void native.openURL(item.repoUrl!)}
                            className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground"
                          >
                            <ExternalLink className="size-3.5" />
                            <span>{uiText('market_openRepo')}</span>
                          </button>
                        )}
                        {item.homepage && (
                          <button
                            type="button"
                            onClick={() => void native.openURL(item.homepage!)}
                            className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground"
                          >
                            <Globe className="size-3.5" />
                            <span>{uiText('market_openHomepage')}</span>
                          </button>
                        )}
                      </section>
                    )}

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
                )}
              </div>
            )
          })()}
        </>
      )}

      {/* 聚焦的安装配置与确认弹窗 */}
      <MCPInstallConfigModal
        open={installModalOptId !== null}
        item={item}
        initialOptionId={installModalOptId && installModalOptId !== '__default__' ? installModalOptId : undefined}
        existingNames={existingNames}
        onClose={() => setInstallModalOptId(null)}
        onInstalled={(name, count) => {
          onInstalled?.(name, count)
          onBack?.()
        }}
      />
    </div>
  )

  if (!useOverlayShell) {
    return mainContent
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header
        data-scrolled={showStickyHero}
        className="workspace-toolbar settings-workspace-heading shrink-0 justify-between border-b border-transparent transition-colors data-[scrolled=true]:border-border/60"
      >
        <div className="toolbar-start flex min-w-0 flex-1 items-center gap-1.5">
          {onBack && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
              aria-label={uiText('market_back')}
              onClick={handleBack}
            >
              <ChevronLeft className="size-3.5" />
              <span>{uiText('market_back')}</span>
            </Button>
          )}
          <span
            className="reader-toolbar-title inline-flex min-w-0 items-center gap-2 text-sm font-semibold text-foreground"
            data-visible={showStickyHero}
            aria-hidden={!showStickyHero || undefined}
          >
            <MCPDialogIcon key={`mini-${item?.icon || item?.id || target.serverId}`} icon={item?.icon} name={displayName} size="xs" />
            <span className="truncate">{displayName}</span>
          </span>
        </div>

        <div className="flex shrink-0 items-center">
          <MarketTranslationModeSwitch />
          <div
            className={cn(
              'overflow-hidden transition-all duration-150',
              showStickyHero ? 'ml-2 max-w-40 translate-y-0 opacity-100' : 'pointer-events-none ml-0 max-w-0 translate-y-1 opacity-0',
            )}
            aria-hidden={!showStickyHero || undefined}
          >
            <Button
              type="button"
              size="xs"
              tabIndex={showStickyHero ? 0 : -1}
              disabled={!hasSupportedOption}
              onClick={() => setInstallModalOptId('__default__')}
            >
              <CheckCircle2 className="size-3" />
              {installLabel}
            </Button>
          </div>
        </div>
      </header>

      <div ref={scrollRef} className="settings-body flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[52rem]">
          {mainContent}
        </div>
      </div>
    </div>
  )
}

/** 聊天页 OpenUI 卡片直接触发的聚焦安装弹窗。 */
export function MCPInstallDialog({
  target,
  onClose,
  onInstalled,
}: {
  target: MCPInstallTarget | null
  onClose: () => void
  onEditExisting?: (clientId: string) => void
  onInstalled?: (name: string, toolCount: number) => void
}) {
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
  const existingNames = useMemo(
    () => new Set((clientsQuery.data ?? []).map(c => c.name.toLowerCase())),
    [clientsQuery.data],
  )
  const item = detailQuery.data ?? target?.item

  if (!target) return null
  if (!item && detailQuery.isPending) {
    return (
      <Dialog open onOpenChange={open => { if (!open) onClose() }}>
        <DialogContent aria-describedby={undefined} className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm">{target.serverId}</DialogTitle>
          </DialogHeader>
          <DialogBody className="py-8 text-center text-sm text-muted-foreground">...</DialogBody>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <MCPInstallConfigModal
      open={Boolean(target)}
      item={item}
      existingNames={existingNames}
      onClose={onClose}
      onInstalled={onInstalled}
    />
  )
}
