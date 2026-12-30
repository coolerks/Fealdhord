import { useLocale, useUI } from '@/i18n'
import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ExternalLink, KeyRound, Loader2, Square } from 'lucide-react'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { native } from '@/lib/native'
import * as api from '../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/api'
import type { ClientConfig, ClientValue } from '../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/models'

export type ClientLogTarget = { id: string; name: string; attempt?: boolean }

export function newClientLogAttempt() {
  return Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)), value => value.toString(16).padStart(2, '0')).join('')
}

function ClientLogPanel({ target }: { target: ClientLogTarget }) {
  const uiText = useUI()
  const locale = useLocale()
  const logs = useQuery({
    queryKey: ['mcp-client-logs', target.id, Boolean(target.attempt)],
    queryFn: () => api.MCPClientLogs(target.id, Boolean(target.attempt)),
    refetchInterval: 1_000, gcTime: 0, retry: false,
  })
  return <div role="region" aria-label={uiText('mcpEdit_logs')}
    className="max-h-[50dvh] min-h-28 overflow-auto rounded-lg border bg-muted/30 p-3" tabIndex={0}>
    {logs.isError ? <FieldError>{uiText('mcpEdit_errorLogs')}</FieldError> : logs.data?.length ? (
      <pre className="select-text break-all whitespace-pre-wrap font-mono text-xs">
        {logs.data.map(entry => [
          new Date(entry.time).toLocaleTimeString(locale), entry.source, entry.level, entry.message,
        ].filter(Boolean).join('  ')).join('\n')}
      </pre>
    ) : <p className="text-xs text-muted-foreground">{logs.isPending ? uiText('mcpEdit_loading') : uiText('mcpEdit_none')}</p>}
  </div>
}

export function MCPClientLogDialog({ target, onClose }: { target: ClientLogTarget | null; onClose: () => void }) {
  const uiText = useUI()
  return <Dialog open={target !== null} onOpenChange={open => { if (!open) onClose() }}>
    {target && <DialogContent aria-describedby={undefined} className="sm:max-w-2xl">
      <DialogHeader><DialogTitle>{target.name} · {uiText('mcpEdit_logs')}</DialogTitle></DialogHeader>
      <ClientLogPanel target={target} />
    </DialogContent>}
  </Dialog>
}

function ClientValues({ label, values = [], onChange, disabled }: {
  label: string
  values?: ClientValue[] | null
  onChange: (values: ClientValue[]) => void
  disabled: boolean
}) {
  const uiText = useUI()
  const rows = values ?? []
  function update(index: number, patch: Partial<ClientValue>) {
    onChange(rows.map((row, position) => position === index ? { ...row, ...patch } : row))
  }
  return <fieldset className="grid gap-2">
    <legend className="mb-2 text-sm font-medium">{label}</legend>
    {rows.map((row, index) => <div key={index} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2">
      <Input aria-label={uiText('mcpEdit_name', { label, n: String(index + 1) })} placeholder={uiText('common_name')} required disabled={disabled}
        value={row.name} onChange={event => update(index, { name: event.target.value, stored: false })} />
      <Input type={row.stored && row.value ? 'text' : 'password'} aria-label={uiText('mcpEdit_value', { label, n: String(index + 1) })} placeholder={row.stored ? uiText('proxy_saved') : uiText('mcpEdit_placeholder', { variable: '${NAME}' })}
        autoComplete="off" disabled={disabled} value={row.value ?? ''}
        onChange={event => update(index, { value: event.target.value, stored: false })} />
      <Button type="button" size="icon-sm" variant="ghost" aria-label={uiText('mcpEdit_remove', { label, n: String(index + 1) })} disabled={disabled}
        onClick={() => onChange(rows.filter((_, position) => position !== index))}><AnimatedGlyph meaning="x" /></Button>
    </div>)}
    <Button type="button" size="sm" variant="outline" className="w-fit" disabled={disabled}
      onClick={() => onChange([...rows, { name: '', value: '' }])}>
      <AnimatedGlyph meaning="plus" />{uiText('mcpEdit_add', { label })}
    </Button>
  </fieldset>
}

const levels = (uiText: ReturnType<typeof useUI>) => [
  { value: 'debug', label: uiText('mcpEdit_debug') }, { value: 'info', label: uiText('mcpEdit_info') },
  { value: 'notice', label: uiText('mcpEdit_notice') }, { value: 'warning', label: uiText('mcpEdit_warning') },
  { value: 'error', label: uiText('mcpEdit_error') }, { value: 'critical', label: uiText('mcpEdit_critical') },
  { value: 'alert', label: uiText('mcpEdit_alert') }, { value: 'emergency', label: uiText('mcpEdit_emergency') },
]

export function MCPClientEditor({ initial, editing, busy, error, onConnect, onClose, onCloseAutoFocus }: {
  initial: ClientConfig
  editing: boolean
  busy: boolean
  error?: string
  onConnect: (config: ClientConfig) => void
  onClose: () => void
  onCloseAutoFocus?: (event: Event) => void
}) {
  const uiText = useUI()
  const [config, setConfig] = useState(initial)
  const [kind, setKind] = useState(initial.command ? 'stdio' : 'http')
  const [args, setArgs] = useState(initial.args?.join('\n') ?? '')
  const [advanced, setAdvanced] = useState(false)
  const [attempt, setAttempt] = useState('')
  const [showLogs, setShowLogs] = useState(false)
  const openedAuthURLRef = useRef('')
  const isStdio = kind === 'stdio'
  const isOAuth = !isStdio && config.authMode === 'oauth'
  const isHTTP = /^http:\/\//iu.test(config.endpoint.trim())

  const oauthStatus = useQuery({
    queryKey: ['mcp-editor-oauth-status', attempt],
    queryFn: () => api.MCPOAuthStatus(attempt),
    enabled: Boolean(busy && isOAuth && attempt),
    refetchInterval: busy ? 500 : false,
    retry: false,
    gcTime: 0,
  })

  useEffect(() => {
    const authUrl = oauthStatus.data?.authUrl
    if (!authUrl || openedAuthURLRef.current === authUrl) return
    openedAuthURLRef.current = authUrl
    void native.openURL(authUrl)
  }, [oauthStatus.data?.authUrl])

  function submitConfig(forceOAuthLogin = false) {
    const attemptId = isStdio || isOAuth ? newClientLogAttempt() : ''
    setAttempt(attemptId)
    setShowLogs(false)
    openedAuthURLRef.current = ''
    onConnect({
      ...config,
      name: config.name.trim(),
      newConnection: !editing,
      command: isStdio ? config.command.trim() : '',
      endpoint: isStdio ? '' : config.endpoint.trim(),
      args: isStdio && args ? args.split(/\r?\n/u) : [],
      headers: isStdio
        ? undefined
        : isOAuth
          ? (config.headers ?? []).filter(row => row.name.trim().toLowerCase() !== 'authorization')
          : config.headers,
      authMode: isStdio ? '' : config.authMode,
      injectProxyEnv: isStdio ? Boolean(config.injectProxyEnv) : false,
      skipTLSVerify: !isStdio && !isHTTP && config.skipTLSVerify,
      attemptId,
      oauthForceLogin: isOAuth && forceOAuthLogin,
    })
  }
  function handleStop() {
    if (!attempt) return
    void api.CancelMCPConnect(attempt)
  }
  function patch(values: Partial<ClientConfig>) {
    setConfig(current => ({ ...current, ...values }))
  }
  function timeout(id: 'startupTimeout' | 'connectionTimeout' | 'toolTimeout' | 'connectionRetries', label: string, fallback: number) {
    const retry = id === 'connectionRetries'
    return <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input id={id} type="number" min={retry ? 0 : 1} max={retry ? 10 : 3600} step={1}
        placeholder={String(fallback)} disabled={busy} value={config[id] ?? ''}
        onChange={event => patch({ [id]: event.target.value === '' ? undefined : Number(event.target.value) })} />
    </Field>
  }
  return <DialogContent aria-describedby={undefined} className="sm:max-w-lg" onCloseAutoFocus={onCloseAutoFocus}>
    <DialogHeader><DialogTitle>{editing ? uiText('mcpEdit_edit') : uiText('mcpEdit_new')}</DialogTitle></DialogHeader>
    <form className="flex min-h-0 flex-1 flex-col gap-4" onSubmit={event => {
      event.preventDefault()
      submitConfig(false)
    }}>
      <DialogBody>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="mcp-client-name">{uiText('mcpEdit_connection')}</FieldLabel>
          <Input id="mcp-client-name" required maxLength={128} disabled={busy}
            value={config.name} onChange={event => patch({ name: event.target.value })} />
        </Field>
        <Field>
          <FieldLabel htmlFor="mcp-client-transport">{uiText('mcpEdit_transport')}</FieldLabel>
          <SearchableSelect id="mcp-client-transport" label={uiText('mcpEdit_transport')} className="w-full" value={kind} disabled={busy}
            onValueChange={value => {
              setKind(value)
              if (value === 'stdio') patch({ authMode: '' })
            }}
            options={[{ value: 'http', label: 'Streamable HTTP' }, { value: 'stdio', label: 'STDIO' }]} />
        </Field>
        {isStdio ? <>
          <Field>
            <FieldLabel htmlFor="mcp-command">{uiText('shared_command')}</FieldLabel>
            <Input id="mcp-command" required disabled={busy} value={config.command}
              onChange={event => patch({ command: event.target.value })} />
          </Field>
          <Field>
            <FieldLabel htmlFor="mcp-args">{uiText('mcpEdit_args')}</FieldLabel>
            <Textarea id="mcp-args" rows={3} className="font-mono text-xs" disabled={busy} value={args}
              onChange={event => setArgs(event.target.value)} />
          </Field>
          <ClientValues label={uiText('mcpEdit_env')} values={config.environment} disabled={busy}
            onChange={environment => patch({ environment })} />
          <Field>
            <FieldLabel htmlFor="mcp-directory">{uiText('approval_directory')}</FieldLabel>
            <Input id="mcp-directory" disabled={busy} value={config.workingDirectory ?? ''}
              onChange={event => patch({ workingDirectory: event.target.value })} />
          </Field>
        </> : <>
          <Field>
            <FieldLabel htmlFor="mcp-endpoint">URL</FieldLabel>
            <Input id="mcp-endpoint" required placeholder={uiText('mcpEdit_endpoint', { url: 'https://example.com/mcp', variable: '${MCP_URL}' })} disabled={busy}
              value={config.endpoint} onChange={event => patch({ endpoint: event.target.value })} />
          </Field>
          <Field>
            <FieldLabel htmlFor="mcp-auth-mode">{uiText('mcpEdit_authMode')}</FieldLabel>
            <SearchableSelect id="mcp-auth-mode" label={uiText('mcpEdit_authMode')} className="w-full"
              value={config.authMode === 'oauth' ? 'oauth' : 'standard'} disabled={busy}
              onValueChange={value => {
                if (value === 'oauth') {
                  patch({
                    authMode: 'oauth',
                    headers: (config.headers ?? []).filter(row => row.name.trim().toLowerCase() !== 'authorization'),
                  })
                } else {
                  patch({ authMode: '' })
                }
              }}
              options={[
                { value: 'standard', label: uiText('mcpEdit_authStandard') },
                { value: 'oauth', label: uiText('mcpEdit_authOAuth') },
              ]} />
          </Field>
          <ClientValues label={uiText('mcpEdit_header')} values={config.headers} disabled={busy} onChange={headers => patch({ headers })} />
        </>}
        <Button type="button" variant="ghost" className="w-fit" aria-controls="mcp-client-advanced" aria-expanded={advanced}
          onClick={() => setAdvanced(value => !value)}>
          <AnimatedGlyph meaning="chevron-right" className={advanced ? 'rotate-90' : undefined} />{uiText('mcpEdit_advanced')}
        </Button>
        <div id="mcp-client-advanced" hidden={!advanced}>
          <FieldGroup>
            {isStdio ? <>
              {timeout('startupTimeout', uiText('mcpEdit_startup'), 15)}
              {timeout('toolTimeout', uiText('mcpEdit_call'), 120)}
              <Field>
                <FieldLabel htmlFor="mcp-log-level">{uiText('mcpEdit_level')}</FieldLabel>
                <SearchableSelect id="mcp-log-level" label={uiText('mcpEdit_level')} className="w-full" disabled={busy}
                  value={config.logLevel ?? 'warning'} options={levels(uiText)} onValueChange={logLevel => patch({ logLevel })} />
              </Field>
              <div className="flex items-center justify-between gap-3">
                <FieldLabel htmlFor="mcp-inject-proxy-env">{uiText('mcpEdit_inject')}</FieldLabel>
                <Switch id="mcp-inject-proxy-env" aria-label={uiText('mcpEdit_inject')}
                  checked={Boolean(config.injectProxyEnv)} disabled={busy}
                  onCheckedChange={checked => patch({ injectProxyEnv: checked })} />
              </div>
            </> : <>
              {timeout('connectionTimeout', uiText('mcpEdit_timeout'), 120)}
              {timeout('toolTimeout', uiText('mcpEdit_call'), 120)}
              <fieldset className="grid gap-3">
                <legend className="mb-2 text-sm font-medium">{uiText('mcpEdit_proxy')}</legend>
                <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-2">
                  <Field>
                    <FieldLabel htmlFor="mcp-proxy-host">{uiText('proxy_host')}</FieldLabel>
                    <Input id="mcp-proxy-host" disabled={busy} value={config.proxyHost ?? ''}
                      placeholder={uiText('mcpEdit_follow')} onChange={event => patch({ proxyHost: event.target.value })} />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="mcp-proxy-port">{uiText('proxy_port')}</FieldLabel>
                    <Input id="mcp-proxy-port" disabled={busy} value={config.proxyPort ?? ''}
                      onChange={event => patch({ proxyPort: event.target.value })} />
                  </Field>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Field>
                    <FieldLabel htmlFor="mcp-proxy-user">{uiText('mcpEdit_username')}</FieldLabel>
                    <Input id="mcp-proxy-user" disabled={busy} value={config.proxyUsername ?? ''}
                      autoComplete="off" onChange={event => patch({ proxyUsername: event.target.value })} />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="mcp-proxy-password">{uiText('access_password')}</FieldLabel>
                    <Input id="mcp-proxy-password" type="password" autoComplete="off" disabled={busy}
                      placeholder={config.proxyPasswordSet ? uiText('proxy_saved') : ''} value={config.proxyPassword ?? ''}
                      onChange={event => patch({ proxyPassword: event.target.value, proxyPasswordSet: false })} />
                    {config.proxyPasswordSet && <Button type="button" size="xs" variant="ghost" disabled={busy}
                      onClick={() => patch({ proxyPasswordSet: false, proxyPassword: '' })}>{uiText('proxy_clear')}</Button>}
                  </Field>
                </div>
              </fieldset>
              {!isHTTP && <div className="flex justify-between gap-3">
                <FieldLabel htmlFor="mcp-tls">{uiText('mcpEdit_tls')}</FieldLabel>
                <Switch id="mcp-tls" aria-label={uiText('mcpEdit_tls')} checked={!config.skipTLSVerify} disabled={busy}
                  onCheckedChange={checked => patch({ skipTLSVerify: !checked })} />
              </div>}
              {timeout('connectionRetries', uiText('mcpEdit_retries'), 3)}
            </>}
          </FieldGroup>
        </div>
        {isOAuth && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-muted/25 px-3 py-2 text-xs">
            <span className="inline-flex items-center gap-1.5 text-foreground/90">
              {busy && oauthStatus.data?.status === 'waiting' ? (
                <>
                  <Loader2 className="size-3.5 animate-spin text-primary" />
                  <span>{uiText('market_mcpOAuthWaiting')}</span>
                </>
              ) : (
                <>
                  <KeyRound className="size-3.5 text-muted-foreground" />
                  <span>{config.oauthAuthorized ? uiText('market_mcpOAuthAuthorized') : editing ? uiText('mcpUI_MCPOAuthRequired') : uiText('market_mcpOAuthBadge')}</span>
                </>
              )}
            </span>
            {busy && oauthStatus.data?.authUrl ? (
              <Button type="button" size="xs" variant="outline" onClick={() => void native.openURL(oauthStatus.data!.authUrl!)}>
                <ExternalLink className="size-3" />
                {uiText('market_mcpOAuthReopen')}
              </Button>
            ) : (
              <Button type="button" size="xs" variant="outline" disabled={busy} onClick={() => submitConfig(true)}>
                {uiText('market_mcpOAuthReauthorize')}
              </Button>
            )}
          </div>
        )}
        {error && <FieldError>{error}</FieldError>}
        {isStdio && attempt && (busy || error) && <>
          <Button type="button" size="sm" variant="outline" className="w-fit" aria-expanded={showLogs}
            onClick={() => setShowLogs(value => !value)}>{uiText('mcpEdit_view')}</Button>
          {showLogs && <ClientLogPanel target={{ id: attempt, name: config.name, attempt: true }} />}
        </>}
      </FieldGroup>
      </DialogBody>
      <DialogFooter>
        {busy && attempt ? (
          <Button type="button" size="sm" variant="destructive" onClick={handleStop}>
            <Square className="size-3 fill-current" />
            {uiText('market_stopInstall')}
          </Button>
        ) : (
          <Button type="button" size="sm" variant="outline" disabled={busy} onClick={onClose}>{uiText('list_cancel')}</Button>
        )}
        <Button type="submit" size="sm" disabled={busy}>{busy ? uiText('mcpEdit_connecting') : uiText('mcpEdit_connect')}</Button>
      </DialogFooter>
    </form>
  </DialogContent>
}

export function MCPToolList({ tools }: { tools: string[] }) {
  const uiText = useUI()
  const [search, setSearch] = useState('')
  const query = search.trim().toLowerCase()
  const filtered = tools.filter(tool => tool.toLowerCase().includes(query))
  return <div className="grid w-full gap-2">
    {tools.length > 16 && <Input aria-label={uiText('mcpEdit_search')} placeholder={uiText('mcpEdit_placeholderTools')} value={search}
      onChange={event => setSearch(event.target.value)} />}
    {filtered.length ? <div className="flex max-h-40 flex-wrap items-center gap-1 overflow-auto">
      {filtered.map(name => <code key={name} className="wrap-anywhere rounded bg-muted px-1.5 py-0.5 text-[11px]">{name}</code>)}
    </div> : <p className="text-muted-foreground">{uiText('mcpEdit_empty')}</p>}
  </div>
}
