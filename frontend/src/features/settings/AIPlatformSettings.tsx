import { useLocale, useUI } from '@/i18n'
import { IconAppearanceFields } from '@/components/icon-appearance-fields'
import { SkillIcon } from '@/components/skill-mark'
import { Eye, FolderOpen, Pencil, RefreshCw, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { revealInFileManagerErrorKey, revealInFileManagerKey } from '@/lib/environment'
import { native } from '@/lib/native'
import { navigationAPI, navigationQueryKey } from '@/lib/navigation-api'
import { notify } from '@/lib/notifications'
import { cn } from '@/lib/utils'
import { ConfirmDialog, SettingCard, SettingEmpty, SettingRow, SettingSection, StatusBadge } from './settings-primitives'
import { getToolMeta } from '@/features/chat/tool-meta'
import { MCPClientEditor, MCPClientLogDialog, MCPToolList, newClientLogAttempt } from './MCPClientEditor'
import type { ClientLogTarget } from './MCPClientEditor'
import { MCPMarketPanel } from './marketplace/MCPMarketPanel'
import { MarketSourceHelp } from './marketplace/MarketSourceHelp'
import { SkillFileTreeViewer } from './marketplace/SkillFileTreeViewer'
import { SkillInstallDialog, type SkillInstallTarget } from './marketplace/SkillInstallDialog'
import { SkillMarketPanel } from './marketplace/SkillMarketPanel'
import { MarketTranslationModeSwitch } from './marketplace/useMarketTranslation'
import * as api from '../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/api'
import type { ClientConfig, MCPGrant, ServerConfig, Skill, SkillUpdateStatus, Tool } from '../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/models'

const platformKey = ['ai-platform']
export const skillsKey = [...platformKey, 'skills']

const scopedArticleTools = new Set([
  'article.list', 'article.search', 'article.get', 'article.get_metadata', 'article.extract',
  'article.mark_read', 'article.mark_query_read', 'article.mark_unread', 'article.favorite', 'article.unfavorite', 'highlight.list', 'highlight.create',
])

const newClient: ClientConfig = { name: '', endpoint: '', command: '', args: [] }
function newSkillDraft(skills: Skill[]): Pick<Skill, 'name' | 'markdown' | 'enabled' | 'resources' | 'importId' | 'revision' | 'icon' | 'color'> {
  const names = new Set(skills.map(skill => skill.name))
  let name = 'my-skill'
  for (let suffix = 2; names.has(name); suffix++) name = `my-skill-${suffix}`
  return {
    name: '',
    markdown: `---\nname: ${name}\ndescription: 从用户提供的材料中提炼要点\n---\n\n用简洁的中文列出主要观点。材料不足时，指出缺少的信息。\n`,
    enabled: true,
  }
}

const formatAuditTime = (value: string, locale: string) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short' }).format(date)
}

function toolOption(t: ReturnType<typeof useUI>, locale: string, name: string, tool?: Tool) {
  const description = tool?.description
  const meta = getToolMeta(name, t)
  return {
    value: name,
    label: meta.label,
    graphic: <AnimatedGlyph meaning={meta.icon} />,
    keywords: description ? [description, meta.summary] : [meta.summary],
    description: [
      meta.builtin && description && locale !== 'zh-Hans' && /\p{Script=Han}/u.test(description) ? meta.summary : description,
      tool?.requiresApproval && t('mcpUI_approval'),
    ].filter(Boolean).join('\n'),
  }
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const uiText = useUI()
  const [copied, setCopied] = useState(false)
  return (
    <SimpleTooltip content={copied ? uiText('reader_copied') : label}>
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        aria-label={label}
        onClick={() => {
          void native.copy(value).then(() => {
            setCopied(true)
            void notify(uiText('openui_clipboard'))
            window.setTimeout(() => setCopied(false), 1600)
          }).catch(() => {
            void notify(uiText('openui_failed'), undefined, true)
          })
        }}
      >
        <AnimatedGlyph meaning={copied ? 'check' : 'copy'} />
      </Button>
    </SimpleTooltip>
  )
}

type GrantDraft = { name: string; tools: string[]; scope: string; editing: boolean }
type ClientDraft = { config: ClientConfig; editing: boolean }

const connectionErrors: Partial<Record<string, Parameters<ReturnType<typeof useUI>>[0]>> = {
  InvalidClientSettings: 'mcpUI_InvalidClientSettings',
  InvalidEndpoint: 'mcpUI_InvalidEndpoint',
  InvalidMCPProxy: 'mcpUI_InvalidMCPProxy',
  HTTPSRequiredForCredential: 'mcpUI_HTTPSRequiredForCredential',
  MCPClientConflict: 'mcpUI_MCPClientConflict',
  MCPClientNameExists: 'mcpUI_MCPClientNameExists',
  MCPClientNotFound: 'mcpUI_MCPClientNotFound',
  MCPConnectionFailed: 'mcpUI_MCPConnectionFailed',
  MCPConnectionTimeout: 'mcpUI_MCPConnectionTimeout',
  MCPDiscoveryFailed: 'mcpUI_MCPDiscoveryFailed',
  MCPInvalidToolCatalog: 'mcpUI_MCPInvalidToolCatalog',
  MCPToolCatalogLimit: 'mcpUI_MCPToolCatalogLimit',
  ClientCredentialUnavailable: 'mcpUI_ClientCredentialUnavailable',
  CredentialError: 'mcpUI_CredentialError',
  Cancelled: 'market_installCancelled',
  MCPOAuthTimeout: 'mcpUI_MCPOAuthTimeout',
  MCPOAuthRequired: 'mcpUI_MCPOAuthRequired',
  MCPOAuthFailed: 'mcpUI_MCPOAuthFailed',
  MCPOAuthCallbackListenFailed: 'mcpUI_MCPOAuthCallbackListenFailed',
}

export function clientConnectionError(code: string, uiText: ReturnType<typeof useUI>) {
  const missing = /^MissingEnvironmentVariable: ([A-Za-z_][A-Za-z0-9_]*)$/u.exec(code)
  return missing ? uiText('mcpUI_missing', { name: missing[1] })
    : uiText(connectionErrors[code] ?? 'mcpUI_saveError')
}

export function MCPSettings({ initialTab = 'market' }: { initialTab?: 'market' | 'connections' | 'server' } = {}) {
  const uiText = useUI()
  const locale = useLocale()
  const [activeTab, setActiveTab] = useState<'market' | 'connections' | 'server'>(initialTab)
  const [marketProvider, setMarketProvider] = useState<'featured' | 'official'>('featured')
  const [marketRefreshSignal, setMarketRefreshSignal] = useState(0)
  const [marketStale, setMarketStale] = useState(false)
  const [marketFetching, setMarketFetching] = useState(false)
  const auditStatuses: Record<string, { label: string; tone: 'active' | 'muted' | 'warning' | 'error' }> = {
    complete: { label: uiText('mcpUI_complete'), tone: 'active' },
    failed: { label: uiText('delivery_failed'), tone: 'error' },
    cancelled: { label: uiText('delivery_cancelled'), tone: 'muted' },
    expired: { label: uiText('mcpUI_expired'), tone: 'warning' },
    denied: { label: uiText('mcpUI_denied'), tone: 'warning' },
    unknown: { label: uiText('delivery_unknown'), tone: 'muted' },
  }
  const cache = useQueryClient()
  const server = useQuery({ queryKey: [...platformKey, 'server'], queryFn: () => api.MCPServer(), retry: false })
  const audit = useQuery({ queryKey: [...platformKey, 'audit'], queryFn: () => api.RecentAudit(), enabled: false, retry: false })
  const tools = useQuery({ queryKey: [...platformKey, 'tools'], queryFn: () => api.ToolList(), retry: false })
  const grants = useQuery({ queryKey: [...platformKey, 'grants'], queryFn: () => api.Grants(), retry: false })
  const clients = useQuery({ queryKey: [...platformKey, 'clients'], queryFn: () => api.MCPClients(), retry: false })
  const navigation = useQuery({ queryKey: navigationQueryKey, queryFn: () => navigationAPI.list() })

  const [draft, setDraft] = useState<ServerConfig>()
  const [token, setToken] = useState('')
  const [grantToken, setGrantToken] = useState<{ name: string; value: string } | null>(null)
  const [grantEditor, setGrantEditor] = useState<GrantDraft | null>(null)
  const [revokingGrant, setRevokingGrant] = useState<MCPGrant | null>(null)
  const [rotatingGrant, setRotatingGrant] = useState<MCPGrant | null>(null)
  const [clientEditor, setClientEditor] = useState<ClientDraft | null>(null)
  const clientEditorTrigger = useRef<HTMLElement | null>(null)
  const [connecting, setConnecting] = useState(false)
  const [connectError, setConnectError] = useState<string>()
  const [forgettingClient, setForgettingClient] = useState<{ id: string; name: string } | null>(null)
  const [clientLog, setClientLog] = useState<ClientLogTarget | null>(null)
  const [expandedClients, setExpandedClients] = useState<Set<string>>(() => new Set())

  const scopeOptions = [
    { value: 'all', label: uiText('mcpUI_all') },
    ...(navigation.data?.feeds ?? []).map(feed => ({ value: `feed:${feed.id}`, label: uiText('mcpUI_feed', { name: feed.title }) })),
    ...(navigation.data?.categories ?? []).map(category => ({ value: `category:${category.id}`, label: uiText('mcpUI_category', { name: category.name }) })),
  ]

  const mutation = useMutation({
    mutationFn: async (save: () => Promise<unknown>) => { await save() },
    onSuccess: () => cache.invalidateQueries({ queryKey: platformKey }),
  })

  const config = draft ?? server.data?.config
  const busy = mutation.isPending || connecting
  const errorCode = mutation.error?.message
  const mutationError = errorCode === 'ClientGrantExists' ? uiText('mcpUI_exists')
    : errorCode === 'ClientGrantNotFound' ? uiText('mcpUI_gone')
    : mutation.isError ? uiText('mcpUI_failed', { reason: errorCode ?? uiText('mcpUI_check') })
    : undefined

  const [scopeKind, scopeId = ''] = (grantEditor?.scope ?? 'all').split(':')
  const allowedGrantTools = (server.data?.config.tools ?? []).filter(name =>
    scopeKind === 'all' || scopedArticleTools.has(name) || name === `${scopeKind}.get`,
  )
  const selectedGrantTools = grantEditor?.tools.filter(name => allowedGrantTools.includes(name)) ?? []

  function scopeLabel(grant: MCPGrant) {
    if (!grant.scope.kind) return uiText('mcpUI_all')
    const key = `${grant.scope.kind}:${grant.scope.id}`
    return scopeOptions.find(item => item.value === key)?.label ?? key
  }

  function toggleClientDetails(name: string) {
    setExpandedClients(current => {
      const next = new Set(current)
      if (next.has(name)) next.delete(name)
      else next.add(name)
      return next
    })
  }

  function closeClientEditor() {
    setClientEditor(null)
    setConnectError(undefined)
  }

  async function connectClient(next: ClientConfig) {
    setConnecting(true)
    setConnectError(undefined)
    try {
      await api.ConnectMCP(next)
      closeClientEditor()
      await cache.invalidateQueries({ queryKey: platformKey })
    } catch (error) {
      setConnectError(error instanceof Error ? error.message : '')
    } finally {
      setConnecting(false)
    }
  }

  return <div className="space-y-4">
    <div className="space-y-3">
      {/* 一级页签与来源提示独立顶行，与 Skills 页保持一致的层级结构 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <ChoiceTabs value={activeTab} onValueChange={v => setActiveTab(v as 'market' | 'connections' | 'server')}>
            <TabsTrigger value="market">{uiText('market_mcpTab')}</TabsTrigger>
            <TabsTrigger value="connections">
              {uiText('market_mcpConnectionsTab')}
              {(clients.data?.length ?? 0) > 0 && (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-foreground/[0.08] px-1 text-[11px] font-medium leading-none tabular-nums">
                  {clients.data!.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="server">{uiText('market_mcpServerTab')}</TabsTrigger>
          </ChoiceTabs>
          {activeTab === 'market' && (
            <MarketSourceHelp
              staleMessage={marketStale ? uiText('market_staleCache') : undefined}
              sources={
                marketProvider === 'featured'
                  ? [{ label: 'ravitemer/mcp-registry', url: 'https://github.com/ravitemer/mcp-registry' }]
                  : [{ label: 'registry.modelcontextprotocol.io', url: 'https://registry.modelcontextprotocol.io' }]
              }
            />
          )}
        </div>
      </div>

      {/* 市场内次级工具栏：使用 Radix Tabs 保持左右方向键切换，同时与一级页签视觉分层 */}
      {activeTab === 'market' && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2.5">
          <Tabs
            value={marketProvider}
            onValueChange={v => setMarketProvider(v as 'featured' | 'official')}
            className="gap-0"
          >
            <TabsList
              aria-label={uiText('market_mcpTab')}
              className="h-auto gap-1 rounded-none bg-transparent p-0"
            >
              <TabsTrigger
                value="featured"
                className="h-7 rounded-md border-0 px-2.5 py-1 text-xs font-medium text-muted-foreground shadow-none hover:bg-muted/70 hover:text-foreground data-[state=active]:bg-primary/10 data-[state=active]:text-foreground data-[state=active]:shadow-none"
              >
                {uiText('market_featuredTab')}
              </TabsTrigger>
              <TabsTrigger
                value="official"
                className="h-7 rounded-md border-0 px-2.5 py-1 text-xs font-medium text-muted-foreground shadow-none hover:bg-muted/70 hover:text-foreground data-[state=active]:bg-primary/10 data-[state=active]:text-foreground data-[state=active]:shadow-none"
              >
                {uiText('market_officialTab')}
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="flex flex-wrap items-center gap-1.5">
            <MarketTranslationModeSwitch />
            {marketProvider === 'featured' && (
              <SimpleTooltip content={uiText('market_refresh')}>
                <Button
                  type="button"
                  size="icon-sm"
                  variant="outline"
                  aria-label={uiText('market_refresh')}
                  disabled={marketFetching}
                  onClick={() => setMarketRefreshSignal(v => v + 1)}
                >
                  <RefreshCw className={marketFetching ? 'size-3.5 animate-spin' : 'size-3.5'} />
                </Button>
              </SimpleTooltip>
            )}
          </div>
        </div>
      )}
    </div>

    {activeTab === 'market' && (
      <MCPMarketPanel
        key={marketProvider}
        provider={marketProvider}
        refreshSignal={marketRefreshSignal}
        onStaleChange={setMarketStale}
        onFetchingChange={setMarketFetching}
        onEditExisting={clientId => {
          setActiveTab('connections')
          const found = (clients.data ?? []).find(c => c.id === clientId)
          if (found) {
            mutation.reset()
            setClientEditor({ config: found.config, editing: true })
          }
        }}
      />
    )}

    {activeTab === 'server' && (
      <div className="space-y-6">
    <SettingSection
      title={uiText('mcpUI_server')}
      actions={server.isError && <Button size="sm" variant="outline" onClick={() => void server.refetch()}>{uiText('mcpUI_reload')}</Button>}
    >
      {config && (
        <form onSubmit={event => {
          event.preventDefault()
          mutation.mutate(async () => { await api.SaveMCPServer(config); setDraft(undefined) })
        }}>
          <SettingCard>
            <SettingRow>
              <div className="flex items-center gap-2">
                <FieldLabel htmlFor="mcp-serve" className="font-normal">{uiText('mcpUI_enable')}</FieldLabel>
                <StatusBadge tone={server.data?.config.enabled ? 'active' : 'muted'}>
                  {server.data?.config.enabled ? uiText('hub_active') : uiText('common_disabled')}
                </StatusBadge>
              </div>
              <Switch id="mcp-serve" checked={config.enabled} onCheckedChange={enabled => setDraft({ ...config, enabled })} />
            </SettingRow>
            {server.data?.url && (
              <SettingRow>
                <span className="text-xs text-muted-foreground">{uiText('mcpUI_address')}</span>
                <div className="flex min-w-0 items-center gap-1">
                  <output className="select-text truncate font-mono text-xs">{server.data.url}</output>
                  <CopyButton value={server.data.url} label={uiText('mcpUI_copyAddress')} />
                </div>
              </SettingRow>
            )}
            <SettingRow>
              <FieldLabel htmlFor="mcp-port" className="font-normal">{uiText('mcpUI_port')}</FieldLabel>
              <Input
                id="mcp-port"
                type="number"
                className="w-28"
                min={1024}
                max={65535}
                required
                value={config.port || ''}
                onChange={event => setDraft({ ...config, port: Number(event.target.value) })}
              />
            </SettingRow>
            <SettingRow>
              <FieldLabel htmlFor="mcp-tools" className="font-normal">{uiText('mcpUI_public')}</FieldLabel>
              <SearchableSelect
                id="mcp-tools"
                label={uiText('mcpUI_public')}
                className="min-w-48"
                value={config.tools ?? []}
                multipleDisplay="placeholder"
                placeholder={config.tools?.length ? uiText('mcpUI_selected', { n: config.tools.length.toLocaleString(locale) }) : uiText('mcpUI_choose')}
                options={(tools.data ?? []).map(tool => toolOption(uiText, locale, tool.name, tool))}
                onValueChange={name => {
                  const selected = config.tools ?? []
                  setDraft({ ...config, tools: selected.includes(name) ? selected.filter(item => item !== name) : [...selected, name] })
                }}
              />
            </SettingRow>
            <SettingRow>
              <FieldLabel htmlFor="mcp-external" className="font-normal">{uiText('mcpUI_external')}</FieldLabel>
              <Switch id="mcp-external" checked={config.external} onCheckedChange={external => setDraft({ ...config, external })} />
            </SettingRow>
            {config.external && (
              <div className="px-3.5 py-2.5">
                <Field>
                  <FieldLabel htmlFor="mcp-address">{uiText('mcpUI_ip')}</FieldLabel>
                  <Input id="mcp-address" value={config.address} onChange={event => setDraft({ ...config, address: event.target.value })} />
                </Field>
              </div>
            )}
            <SettingRow>
              <FieldLabel htmlFor="mcp-tls" className="font-normal">{uiText('mcpUI_https')}</FieldLabel>
              <Switch id="mcp-tls" checked={config.tls} onCheckedChange={tls => setDraft({ ...config, tls })} />
            </SettingRow>
            {config.tls && (
              <div className="grid gap-3 px-3.5 py-2.5 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="mcp-cert">{uiText('mcpUI_cert')}</FieldLabel>
                  <Input id="mcp-cert" required value={config.certificate} onChange={event => setDraft({ ...config, certificate: event.target.value })} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="mcp-key">{uiText('mcpUI_privateKey')}</FieldLabel>
                  <Input id="mcp-key" required value={config.privateKey} onChange={event => setDraft({ ...config, privateKey: event.target.value })} />
                </Field>
              </div>
            )}
            <SettingRow className="bg-muted/25">
              <Button size="sm" type="button" variant="outline" disabled={busy}
                onClick={() => mutation.mutate(async () => setToken(await api.RotateMCPToken()))}>
                {uiText('mcpUI_generate')}
              </Button>
              <Button size="sm" type="submit" disabled={busy || !draft}>{uiText('mcpUI_saveServer')}</Button>
            </SettingRow>
          </SettingCard>
        </form>
      )}
      {token && (
        <SettingCard divided={false} className="space-y-2 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <FieldLabel htmlFor="mcp-token">{uiText('mcpUI_token')}</FieldLabel>
            <StatusBadge tone="warning">{uiText('mcpUI_once')}</StatusBadge>
          </div>
          <div className="flex items-center gap-1.5">
            <Input id="mcp-token" readOnly value={token} autoComplete="off" className="font-mono text-xs" />
            <CopyButton value={token} label={uiText('mcpUI_copyToken')} />
          </div>
        </SettingCard>
      )}
    </SettingSection>

    <SettingSection
      title={uiText('mcpUI_grants')}
      actions={
        <Button size="sm" variant="outline" disabled={busy} onClick={() => {
          mutation.reset()
          setGrantEditor({ name: '', tools: [], scope: 'all', editing: false })
        }}>
          <AnimatedGlyph meaning="plus" />{uiText('mcpUI_createGrant')}
        </Button>
      }
    >
      <SettingCard>
        {(grants.data ?? []).length === 0 ? (
          <SettingEmpty icon={<AnimatedGlyph meaning="key" />} title={uiText('mcpUI_noGrants')} />
        ) : (grants.data ?? []).map(grant => (
          <div key={grant.name}>
            <SettingRow>
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate font-medium">{grant.name}</span>
                  <StatusBadge tone="muted">{uiText('mcpUI_tools', { n: (grant.tools?.length ?? 0).toLocaleString(locale) })}</StatusBadge>
                </div>
                <p className="truncate text-xs text-muted-foreground">{scopeLabel(grant)}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button size="sm" variant="ghost" disabled={busy} onClick={() => {
                  mutation.reset()
                  setGrantEditor({
                    name: grant.name,
                    tools: grant.tools ?? [],
                    scope: grant.scope.kind ? `${grant.scope.kind}:${grant.scope.id}` : 'all',
                    editing: true,
                  })
                }}>{uiText('menu_edit')}</Button>
                <Button size="sm" variant="ghost" disabled={busy} onClick={() => { mutation.reset(); setRotatingGrant(grant) }}>{uiText('mcpUI_rotate')}</Button>
                <Button size="sm" variant="ghost" disabled={busy} onClick={() => { mutation.reset(); setRevokingGrant(grant) }}>{uiText('mcpUI_revokeAction')}</Button>
              </div>
            </SettingRow>
            {grantToken?.name === grant.name && (
              <div className="space-y-2 px-3.5 pb-3">
                <div className="flex items-center justify-between gap-2">
                  <FieldLabel htmlFor="mcp-client-token">{uiText('mcpUI_clientToken', { name: grant.name })}</FieldLabel>
                  <StatusBadge tone="warning">{uiText('mcpUI_once')}</StatusBadge>
                </div>
                <div className="flex items-center gap-1.5">
                  <Input id="mcp-client-token" readOnly value={grantToken.value} autoComplete="off" className="font-mono text-xs" />
                  <CopyButton value={grantToken.value} label={uiText('mcpUI_copyClient')} />
                </div>
              </div>
            )}
          </div>
        ))}
      </SettingCard>
    </SettingSection>
      </div>
    )}

    {activeTab === 'connections' && (
      <div className="space-y-6">
    <SettingSection
      title={uiText('mcpUI_connections')}
      actions={
        <Button size="sm" variant="outline" disabled={busy} onClick={event => {
          clientEditorTrigger.current = event.currentTarget
          mutation.reset()
          setClientEditor({ config: newClient, editing: false })
        }}>
          <AnimatedGlyph meaning="plus" />{uiText('mcpUI_add')}
        </Button>
      }
    >
      <SettingCard>
        {(clients.data ?? []).length === 0 ? (
          <SettingEmpty icon={<AnimatedGlyph meaning="webhook" />} title={uiText('mcpUI_empty')} />
        ) : (clients.data ?? []).map(item => {
          const toolCount = item.tools?.length ?? 0
          const resourceCount = item.resources?.length ?? 0
          const promptCount = item.prompts?.length ?? 0
          const hasDetails = toolCount > 0 || resourceCount > 0 || promptCount > 0
          const expanded = expandedClients.has(item.id)
          const summaryParts = [
            toolCount > 0 ? uiText('mcpUI_tools', { n: toolCount.toLocaleString(locale) }) : '',
            resourceCount > 0 ? uiText('mcpUI_resourceCount', { n: resourceCount.toLocaleString(locale) }) : '',
            promptCount > 0 ? uiText('mcpUI_promptCount', { n: promptCount.toLocaleString(locale) }) : '',
          ].filter(Boolean)
          return (
            <div key={item.id} className="space-y-2 px-3.5 py-2.5">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-medium">{item.name}</span>
                    <StatusBadge tone={item.connected ? 'active' : 'muted'}>
                      {item.connected ? uiText('hub_connected') : item.config.paused ? uiText('mcpUI_paused') : uiText('permission_offline')}
                    </StatusBadge>
                    {hasDetails && (
                      <Button
                        type="button"
                        size="xs"
                        variant="ghost"
                        aria-expanded={expanded}
                        onClick={() => toggleClientDetails(item.id)}
                      >
                        <span className="inline-flex" style={{ rotate: expanded ? '90deg' : undefined }}>
                          <AnimatedGlyph meaning="chevron-right" />
                        </span>
                        {summaryParts.join(' · ')}
                      </Button>
                    )}
                  </div>
                  <p className="truncate font-mono text-xs text-muted-foreground">
                    {item.config.command || item.config.endpoint}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  {item.config.command && <Button size="sm" variant="ghost"
                    onClick={() => setClientLog({ id: item.id, name: item.name })}>{uiText('mcpUI_logs')}</Button>}
                  {item.connected
                    ? <Button size="sm" variant="ghost" disabled={busy} onClick={() => mutation.mutate(() => api.DisconnectMCP(item.id))}>{uiText('mcpUI_disconnect')}</Button>
                    : <Button size="sm" variant="ghost" disabled={busy} onClick={() => mutation.mutate(async () => {
                      const attemptId = item.config.command ? newClientLogAttempt() : ''
                      try {
                        await api.ConnectMCP({ ...item.config, attemptId })
                      } catch (error) {
                        if (attemptId) setClientLog({ id: attemptId, name: item.name, attempt: true })
                        throw error
                      }
                    })}>{uiText('mcpUI_reconnect')}</Button>}
                  <Button size="sm" variant="ghost" disabled={busy} onClick={event => {
                    clientEditorTrigger.current = event.currentTarget
                    mutation.reset()
                    setClientEditor({
                      config: item.config,
                      editing: true,
                    })
                  }}>{uiText('menu_edit')}</Button>
                  <Button size="sm" variant="ghost" disabled={busy} onClick={() => { mutation.reset(); setForgettingClient({ id: item.id, name: item.name }) }}>{uiText('context_remove')}</Button>
                </div>
              </div>
              {expanded && hasDetails && (
                <div className="space-y-1.5 rounded-lg border border-border bg-muted/30 p-2.5 text-xs">
                  {toolCount > 0 && (
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="mr-1 text-muted-foreground">{uiText('hub_tools')}</span>
                      <MCPToolList tools={item.tools ?? []} />
                    </div>
                  )}
                  {resourceCount > 0 && (
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="mr-1 text-muted-foreground">{uiText('mcpUI_resources')}</span>
                      {item.resources!.map(name => <code key={name} className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]">{name}</code>)}
                    </div>
                  )}
                  {promptCount > 0 && (
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="mr-1 text-muted-foreground">{uiText('mcpUI_prompts')}</span>
                      {item.prompts!.map(name => <code key={name} className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]">{name}</code>)}
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </SettingCard>
    </SettingSection>

    <SettingSection
      title={uiText('mcpUI_audit')}
      actions={
        <Button size="sm" variant="outline" disabled={audit.isFetching} onClick={() => void audit.refetch()}>
          <AnimatedGlyph meaning="history" />{audit.data ? uiText('mcpUI_refresh') : uiText('mcpUI_recent')}
        </Button>
      }
    >
      {audit.data && (
        <SettingCard>
          {audit.data.length === 0 ? (
            <SettingEmpty icon={<AnimatedGlyph meaning="history" />} title={uiText('mcpUI_noAudit')} />
          ) : audit.data.map(entry => {
            const badge = auditStatuses[entry.status] ?? { label: entry.status, tone: 'muted' as const }
            const when = formatAuditTime(entry.startedAt, locale)
            return (
              <SettingRow key={`${entry.startedAt}${entry.tool}`}>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="font-mono text-xs font-medium">{entry.tool}</code>
                    <span className="text-xs text-muted-foreground">{entry.principal}</span>
                  </div>
                  {when && <p className="text-[11px] text-muted-foreground tabular-nums">{when}</p>}
                </div>
                <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
              </SettingRow>
            )
          })}
        </SettingCard>
      )}
    </SettingSection>
      </div>
    )}

    {mutationError && !grantEditor && !clientEditor && !revokingGrant && !rotatingGrant && !forgettingClient && <FieldError>{mutationError}</FieldError>}

    <Dialog open={Boolean(grantEditor)} onOpenChange={open => { if (!open && !busy) { setGrantEditor(null); mutation.reset() } }}>
      {grantEditor && (
        <DialogContent aria-describedby={undefined} className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{grantEditor.editing ? uiText('mcpUI_editGrant') : uiText('mcpUI_newGrant')}</DialogTitle>
          </DialogHeader>
          <form className="flex min-h-0 flex-1 flex-col gap-4" onSubmit={event => {
            event.preventDefault()
            mutation.mutate(async () => {
              const grant = {
                name: grantEditor.name,
                tools: selectedGrantTools,
                scope: { kind: scopeKind === 'all' ? '' : scopeKind, id: scopeId },
              }
              if (grantEditor.editing) await api.UpdateGrant(grant)
              else setGrantToken({ name: grant.name, value: await api.SaveGrant(grant, false) })
              setGrantEditor(null)
            })
          }}>
            <DialogBody>
              <FieldGroup>
              <Field>
                <FieldLabel htmlFor="mcp-grant-name">{uiText('mcpUI_name')}</FieldLabel>
                <Input
                  id="mcp-grant-name"
                  required
                  maxLength={32}
                  disabled={busy || grantEditor.editing}
                  value={grantEditor.name}
                  onChange={event => setGrantEditor({ ...grantEditor, name: event.target.value })}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="mcp-grant-scope">{uiText('mcpUI_scope')}</FieldLabel>
                <SearchableSelect
                  id="mcp-grant-scope"
                  label={uiText('mcpUI_scope')}
                  className="w-full"
                  value={grantEditor.scope}
                  disabled={busy}
                  options={scopeOptions}
                  onValueChange={scope => setGrantEditor({ ...grantEditor, scope, tools: [] })}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="mcp-grant-tools">{uiText('mcpUI_allowed')}</FieldLabel>
                <SearchableSelect
                  id="mcp-grant-tools"
                  label={uiText('mcpUI_allowed')}
                  className="w-full"
                  placeholder={selectedGrantTools.length ? uiText('mcpUI_selected', { n: selectedGrantTools.length.toLocaleString(locale) }) : uiText('mcpUI_choose')}
                  multipleDisplay="placeholder"
                  value={selectedGrantTools}
                  disabled={busy}
                  options={allowedGrantTools.map(name => toolOption(uiText, locale, name, tools.data?.find(tool => tool.name === name)))}
                  onValueChange={name => setGrantEditor({
                    ...grantEditor,
                    tools: grantEditor.tools.includes(name)
                      ? grantEditor.tools.filter(item => item !== name)
                      : [...grantEditor.tools, name],
                  })}
                />
              </Field>
              {mutationError && <FieldError>{mutationError}</FieldError>}
              </FieldGroup>
            </DialogBody>
            <DialogFooter>
              <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => { setGrantEditor(null); mutation.reset() }}>{uiText('list_cancel')}</Button>
              <Button type="submit" size="sm" disabled={busy || selectedGrantTools.length === 0}>
                {grantEditor.editing ? uiText('mcpUI_saveGrant') : uiText('mcpUI_generateClient')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      )}
    </Dialog>

    <Dialog open={Boolean(clientEditor)} onOpenChange={open => {
      if (!open && !busy) closeClientEditor()
    }}>
      {clientEditor && <MCPClientEditor initial={clientEditor.config} editing={clientEditor.editing}
        busy={busy} error={connectError === undefined ? undefined : clientConnectionError(connectError, uiText)} onClose={closeClientEditor}
        onCloseAutoFocus={event => {
          const trigger = clientEditorTrigger.current
          clientEditorTrigger.current = null
          if (trigger && trigger.isConnected && !trigger.closest('[inert]')) {
            event.preventDefault()
            trigger.focus({ preventScroll: true })
          }
        }}
        onConnect={config => { void connectClient(config) }} />}
    </Dialog>

    <MCPClientLogDialog target={clientLog} onClose={() => setClientLog(null)} />

    <ConfirmDialog
      open={Boolean(revokingGrant)}
      title={revokingGrant ? uiText('mcpUI_revoke', { name: revokingGrant.name }) : ''}
      description={uiText('mcpUI_revokeWarning')}
      confirmLabel={uiText('mcpUI_confirmRevoke')}
      busy={busy}
      error={revokingGrant ? mutationError : undefined}
      onOpenChange={open => { if (!open) { setRevokingGrant(null); mutation.reset() } }}
      onConfirm={() => {
        if (!revokingGrant) return
        mutation.mutate(async () => {
          await api.SaveGrant(revokingGrant, true)
          setGrantToken(current => current?.name === revokingGrant.name ? null : current)
          setRevokingGrant(null)
        })
      }}
    />

    <ConfirmDialog
      open={Boolean(rotatingGrant)}
      title={rotatingGrant ? uiText('mcpUI_change', { name: rotatingGrant.name }) : ''}
      description={uiText('mcpUI_changeWarning')}
      confirmLabel={uiText('mcpUI_confirmChange')}
      busy={busy}
      error={rotatingGrant ? mutationError : undefined}
      onOpenChange={open => { if (!open) { setRotatingGrant(null); mutation.reset() } }}
      onConfirm={() => {
        if (!rotatingGrant) return
        mutation.mutate(async () => {
          const name = rotatingGrant.name
          setGrantToken({ name, value: await api.RotateGrantToken(name) })
          setRotatingGrant(null)
        })
      }}
    />

    <ConfirmDialog
      open={Boolean(forgettingClient)}
      title={forgettingClient ? uiText('mcpUI_remove', { name: forgettingClient.name }) : ''}
      description={uiText('mcpUI_removeWarning')}
      confirmLabel={uiText('mcpUI_confirmRemove')}
      busy={busy}
      error={forgettingClient ? mutationError : undefined}
      onOpenChange={open => { if (!open) { setForgettingClient(null); mutation.reset() } }}
      onConfirm={() => {
        if (!forgettingClient) return
        mutation.mutate(async () => {
          await api.ForgetMCP(forgettingClient.id)
          setForgettingClient(null)
        })
      }}
    />
  </div>
}

const skillErrorMessages: Partial<Record<string, Parameters<ReturnType<typeof useUI>>[0]>> = {
  SkillFileUnreadable: 'skillUI_SkillFileUnreadable',
  InvalidSkillPackage: 'skillUI_InvalidSkillPackage',
  SkillArchiveTooLarge: 'skillUI_SkillArchiveTooLarge',
  SkillArchiveExpandedTooLarge: 'skillUI_SkillArchiveExpandedTooLarge',
  SkillArchiveFileTooLarge: 'skillUI_SkillArchiveFileTooLarge',
  SkillArchiveEntriesExceeded: 'skillUI_SkillArchiveEntriesExceeded',
  SkillImportExpired: 'skillUI_SkillImportExpired',
  SkillImportLimit: 'skillUI_SkillImportLimit',
  SkillChanged: 'skillUI_SkillChanged',
  SkillTextTooLarge: 'skillUI_SkillTextTooLarge',
  SkillResourcesTooLarge: 'skillUI_SkillResourcesTooLarge',
  SkillEncodingInvalid: 'skillUI_SkillEncodingInvalid',
  SkillFrontMatterInvalid: 'skillUI_SkillFrontMatterInvalid',
  SkillNameInvalid: 'skillUI_SkillNameInvalid',
  SkillDescriptionInvalid: 'skillUI_SkillDescriptionInvalid',
  InvalidSkillAppearance: 'skillUI_InvalidSkillAppearance',
  SkillBodyRequired: 'skillUI_SkillBodyRequired',
}

export function SkillsSettings({ initialTab = 'market' }: { initialTab?: 'market' | 'installed' } = {}) {
  const uiText = useUI()
  const cache = useQueryClient()
  const [activeTab, setActiveTab] = useState<'market' | 'installed'>(initialTab)
  const skills = useQuery({ queryKey: skillsKey, queryFn: () => api.Skills(), retry: false })
  type EditableSkill = Pick<Skill, 'name' | 'markdown' | 'enabled' | 'resources' | 'importId' | 'revision' | 'icon' | 'color' | 'builtin'>
  const [skill, setSkill] = useState<EditableSkill | null>(null)
  const [skillInitial, setSkillInitial] = useState<{ markdown: string; icon: string; color: string } | null>(null)
  const [confirmDiscardSkill, setConfirmDiscardSkill] = useState(false)
  const skillEditorTrigger = useRef<HTMLElement | null>(null)
  const pendingSkillFocus = useRef<HTMLElement | null>(null)
  const skillFormRef = useRef<HTMLFormElement | null>(null)
  const editorSession = useRef(0)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [checkingUpdates, setCheckingUpdates] = useState(false)
  const [updatesByName, setUpdatesByName] = useState<Record<string, SkillUpdateStatus>>({})
  const [marketUpdateTarget, setMarketUpdateTarget] = useState<SkillInstallTarget | null>(null)

  const mutation = useMutation({
    mutationFn: async (save: () => Promise<unknown>) => { await save() },
    onSuccess: () => cache.invalidateQueries({ queryKey: platformKey }),
  })

  async function handleCheckUpdates() {
    setCheckingUpdates(true)
    try {
      const list = (await api.CheckSkillUpdates()) ?? []
      const failedCount = list.filter(entry => entry.error).length
      const updateCount = list.filter(entry => !entry.error && entry.hasUpdate).length
      setUpdatesByName(prev => {
        const next: Record<string, SkillUpdateStatus> = {}
        for (const entry of list) {
          if (entry.error) {
            if (prev[entry.name]) next[entry.name] = prev[entry.name]
            continue
          }
          if (entry.hasUpdate) {
            next[entry.name] = entry
          }
        }
        return next
      })
      if (failedCount > 0 && failedCount === list.length) {
        void notify(uiText('market_updatesFailed'), undefined, true)
      } else if (failedCount > 0 && updateCount > 0) {
        void notify(uiText('market_updatesPartialFailed', { n: String(updateCount), failed: String(failedCount) }), undefined, true)
      } else if (failedCount > 0) {
        void notify(uiText('market_updatesOnlyFailed', { failed: String(failedCount) }), undefined, true)
      } else {
        void notify(updateCount > 0 ? uiText('market_updatesFound', { n: String(updateCount) }) : uiText('market_noUpdates'))
      }
    } catch {
      void notify(uiText('market_updatesFailed'), undefined, true)
    } finally {
      setCheckingUpdates(false)
    }
  }

  const updatedSourceIds = new Set(Object.values(updatesByName).map(u => u.sourceId))
  const hasMarketSkills = (skills.data ?? []).some(item => Boolean(item.source?.id))

  const busy = mutation.isPending
  const skillError = mutation.error instanceof Error ? mutation.error.message : ''
  const errorKey = skillErrorMessages[skillError]
  const mutationError = mutation.isError && skillError !== 'Cancelled'
    ? errorKey ? uiText(errorKey) : uiText('skillUI_error', { reason: skillError || uiText('skillUI_check') })
    : undefined

  useEffect(() => {
    if (busy || skill) return
    const target = pendingSkillFocus.current
    if (!target) return
    pendingSkillFocus.current = null
    const active = document.activeElement
    if (active && active !== document.body && active !== document.documentElement && !active.matches('[role=dialog]')) return
    if (target.isConnected && !target.closest('[inert]')) {
      target.focus({ preventScroll: true })
    }
  }, [busy, skill])

  function openSkillEditor(next: EditableSkill, trigger?: HTMLElement | null) {
    editorSession.current++
    pendingSkillFocus.current = null
    if (trigger) {
      skillEditorTrigger.current = trigger
    } else if (document.activeElement instanceof HTMLElement) {
      skillEditorTrigger.current = document.activeElement
    }
    setConfirmDiscardSkill(false)
    setSkill(next)
    setSkillInitial({
      markdown: next.markdown,
      icon: next.icon ?? '',
      color: next.color ?? '',
    })
  }

  const isSkillDirty = Boolean(
    skill &&
    !skill.builtin &&
    skillInitial &&
    (skill.markdown !== skillInitial.markdown ||
      (skill.icon ?? '') !== skillInitial.icon ||
      (skill.color ?? '') !== skillInitial.color ||
      Boolean(skill.importId)),
  )

  function closeEditor() {
    if (busy) return
    editorSession.current++
    if (skill?.importId) void api.CancelSkillImport(skill.importId)
    setConfirmDiscardSkill(false)
    setSkill(null)
    setSkillInitial(null)
    mutation.reset()
  }

  function requestCloseEditor() {
    if (busy) return
    if (isSkillDirty) {
      setConfirmDiscardSkill(true)
      return
    }
    closeEditor()
  }

  return <div className="space-y-4">
    <div className="flex items-center gap-1.5">
      <ChoiceTabs value={activeTab} onValueChange={v => setActiveTab(v as 'market' | 'installed')}>
        <TabsTrigger value="market">{uiText('market_skillTab')}</TabsTrigger>
        <TabsTrigger value="installed">
          {uiText('market_installedTab')}
          {(skills.data?.length ?? 0) > 0 && (
            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-foreground/[0.08] px-1 text-[11px] font-medium leading-none tabular-nums">
              {skills.data!.length}
            </span>
          )}
        </TabsTrigger>
      </ChoiceTabs>
      {activeTab === 'market' && (
        <MarketSourceHelp sources={[{ label: 'skills.sh', url: 'https://skills.sh' }]} />
      )}
    </div>

    {activeTab === 'market' && (
      <SkillMarketPanel
        updatedSourceIds={updatedSourceIds}
        onFallbackImport={() => {
          setActiveTab('installed')
          mutation.mutate(async () => { openSkillEditor(await api.ImportSkill()) })
        }}
      />
    )}

    {activeTab === 'installed' && (
    <SettingSection
      title="Skills"
      actions={
        <>
          {hasMarketSkills && (
            <Button size="sm" variant="outline" disabled={busy || checkingUpdates} onClick={() => void handleCheckUpdates()}>
              <RefreshCw className={checkingUpdates ? 'size-3.5 animate-spin' : 'size-3.5'} />
              {checkingUpdates ? uiText('market_checkingUpdates') : uiText('market_checkUpdates')}
            </Button>
          )}
          <Button size="sm" variant="outline" disabled={busy} onClick={event => {
            const trigger = event.currentTarget
            mutation.mutate(async () => { openSkillEditor(await api.ImportSkill(), trigger) })
          }}>
            <AnimatedGlyph meaning="upload" />{uiText('skillUI_import')}
          </Button>
          <Button size="sm" variant="outline" disabled={busy || skills.isPending}
            onClick={event => { mutation.reset(); openSkillEditor(newSkillDraft(skills.data ?? []), event.currentTarget) }}>
            <AnimatedGlyph meaning="plus" />{uiText('skillUI_add')}
          </Button>
        </>
      }
    >
      <SettingCard>
        {(skills.data ?? []).length === 0 ? (
          <SettingEmpty icon={<AnimatedGlyph meaning="blocks" />} title={uiText('skillUI_none')} />
        ) : (skills.data ?? []).map(item => (
          <SettingRow key={item.name} className="py-3">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <span
                className={cn(
                  'flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/50 transition-opacity',
                  !item.enabled && 'opacity-50',
                )}
              >
                <SkillIcon icon={item.icon} color={item.color} className="size-[18px]" />
              </span>
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={cn('truncate text-sm font-medium', !item.enabled && 'text-muted-foreground')}>
                    {item.name}
                  </span>
                  {item.builtin && <StatusBadge tone="muted">{uiText('common_builtin')}</StatusBadge>}
                  {!item.enabled && <StatusBadge tone="muted">{uiText('common_disabled')}</StatusBadge>}
                  {item.source?.repo && <StatusBadge tone="muted">{item.source.repo}</StatusBadge>}
                  {updatesByName[item.name]?.hasUpdate && (
                    <StatusBadge tone="warning">{uiText('market_hasUpdate')}</StatusBadge>
                  )}
                </div>
                {item.description && (
                  <p className="truncate text-xs text-muted-foreground" title={item.description}>
                    {item.description}
                  </p>
                )}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {updatesByName[item.name]?.hasUpdate && (
                <Button
                  type="button"
                  size="xs"
                  variant="default"
                  disabled={busy}
                  onClick={() => {
                    const u = updatesByName[item.name]
                    setMarketUpdateTarget({ source: u.repo, skillId: u.skillId, name: item.name })
                  }}
                >
                  {uiText('market_update')}
                </Button>
              )}
              {!item.builtin && (
                <SimpleTooltip content={uiText(revealInFileManagerKey())}>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    disabled={busy}
                    aria-label={uiText(revealInFileManagerKey())}
                    onClick={() => {
                      void api.OpenSkillDir(item.name).catch(() => {
                        void notify(uiText(revealInFileManagerErrorKey()), undefined, true)
                      })
                    }}
                  >
                    <FolderOpen className="size-3.5" />
                  </Button>
                </SimpleTooltip>
              )}
              <SimpleTooltip content={item.builtin ? uiText('feedback_view') : uiText('menu_edit')}>
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  disabled={busy}
                  aria-label={item.builtin ? uiText('feedback_view') : uiText('menu_edit')}
                  onClick={event => {
                    const trigger = event.currentTarget
                    mutation.mutate(async () => openSkillEditor(await api.SkillDetails(item.name), trigger))
                  }}
                >
                  {item.builtin ? <Eye className="size-3.5" /> : <Pencil className="size-3.5" />}
                </Button>
              </SimpleTooltip>
              {!item.builtin && (
                <SimpleTooltip content={uiText('common_delete')}>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    className="text-muted-foreground hover:text-destructive"
                    disabled={busy}
                    aria-label={uiText('common_delete')}
                    onClick={() => { mutation.reset(); setDeleting(item.name) }}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </SimpleTooltip>
              )}
              <span aria-hidden="true" className="mx-1 h-4 w-px bg-border" />
              <Switch
                aria-label={uiText('skillUI_enable', { name: item.name })}
                checked={item.enabled}
                disabled={busy}
                onCheckedChange={enabled => mutation.mutate(() => api.SetSkillEnabled(item.name, enabled))}
              />
            </div>
          </SettingRow>
        ))}
      </SettingCard>
      {mutationError && !skill && !deleting && <FieldError>{mutationError}</FieldError>}
    </SettingSection>
    )}

    <SkillInstallDialog
      target={marketUpdateTarget}
      onClose={() => setMarketUpdateTarget(null)}
      onInstalled={name => {
        setUpdatesByName(prev => {
          const next = { ...prev }
          delete next[name]
          return next
        })
      }}
    />

    <Dialog open={Boolean(skill)} onOpenChange={open => { if (!open && !busy) requestCloseEditor() }}>
      {skill && (
        <DialogContent
          aria-describedby={undefined}
          className={skill.resources?.length ? 'sm:max-w-4xl' : 'sm:max-w-2xl'}
          onCloseAutoFocus={event => {
            const trigger = skillEditorTrigger.current
            skillEditorTrigger.current = null
            if (!trigger || !trigger.isConnected || trigger.closest('[inert]')) return
            event.preventDefault()
            if ((trigger as HTMLButtonElement).disabled || busy) {
              pendingSkillFocus.current = trigger
            } else {
              trigger.focus({ preventScroll: true })
            }
          }}
          showCloseButton={!busy}
          onPointerDownOutside={event => { if (busy) event.preventDefault() }}
          onEscapeKeyDown={event => { if (busy) event.preventDefault() }}
        >
          <DialogHeader>
            <DialogTitle>{skill.builtin ? uiText('skillUI_builtin') : uiText('skillUI_edit')}</DialogTitle>
          </DialogHeader>
          <form ref={skillFormRef} className="flex min-h-0 flex-1 flex-col gap-4" onSubmit={event => {
            event.preventDefault()
            if (busy || confirmDiscardSkill) return
            if (skill.builtin) {
              closeEditor()
              return
            }
            const session = editorSession.current
            mutation.mutate(async () => {
              const { markdown, enabled, importId, revision, icon, color } = skill
              await api.SaveSkillPackage({ name: '', description: '', tools: [], markdown, enabled, importId, revision, icon, color })
              if (session !== editorSession.current) return
              setConfirmDiscardSkill(false)
              setSkill(null)
              setSkillInitial(null)
            })
          }}>
            <DialogBody>
              <FieldGroup>
              {!skill.builtin && (
                <IconAppearanceFields icon={skill.icon ?? ''} color={skill.color ?? ''} fallback="blocks" disabled={busy}
                  onIconChange={icon => setSkill({ ...skill, icon })} onColorChange={color => setSkill({ ...skill, color })} />
              )}
              {skill.resources?.length ? (
                <SkillFileTreeViewer
                  key={`${skill.name || ''}:${skill.importId || ''}:${skill.revision || ''}`}
                  files={[
                    { path: 'SKILL.md', size: skill.markdown.length },
                    ...skill.resources.map(r => ({ path: r.path, size: r.size })),
                  ]}
                  markdown={skill.markdown}
                  editable={!skill.builtin && !busy}
                  onMarkdownChange={markdown => { if (!skill.builtin && !busy) setSkill({ ...skill, markdown }) }}
                  loadFile={
                    skill.importId
                      ? path => api.ReadSkillImportFile(skill.importId!, path)
                      : skill.name
                        ? path => api.ReadSkillFile(skill.name, path)
                        : undefined
                  }
                  heightClass="h-[360px]"
                />
              ) : (
                <Field>
                  <FieldLabel htmlFor="ai-skill-markdown">SKILL.md</FieldLabel>
                  <Textarea
                    id="ai-skill-markdown"
                    className="min-h-[260px] max-h-[55vh] field-sizing-fixed font-mono text-xs leading-relaxed"
                    rows={12}
                    value={skill.markdown}
                    readOnly={skill.builtin || busy}
                    disabled={busy}
                    required
                    onChange={event => { if (!skill.builtin && !busy) setSkill({ ...skill, markdown: event.target.value }) }}
                  />
                </Field>
              )}
              {mutationError && <FieldError>{mutationError}</FieldError>}
              </FieldGroup>
            </DialogBody>
            <DialogFooter>
              <Button type="button" size="sm" variant="outline" disabled={busy} onClick={requestCloseEditor}>{skill.builtin ? uiText('common_close') : uiText('list_cancel')}</Button>
              {!skill.builtin && <Button type="submit" size="sm" disabled={busy}>{uiText('skillUI_save')}</Button>}
            </DialogFooter>
          </form>
        </DialogContent>
      )}
    </Dialog>

    <ConfirmDialog
      open={confirmDiscardSkill}
      busy={busy}
      title={uiText('font_unsaved')}
      description={uiText('skillUI_discardDesc')}
      confirmLabel={uiText('translateUI_discard')}
      onOpenChange={setConfirmDiscardSkill}
      onCloseAutoFocus={event => {
        if (!skill) return
        const form = skillFormRef.current
        const target = form?.querySelector<HTMLElement>('#ai-skill-markdown') ??
          form?.querySelector<HTMLElement>('[aria-current="true"]')
        if (target && target.isConnected) {
          event.preventDefault()
          target.focus({ preventScroll: true })
        }
      }}
      onConfirm={closeEditor}
    />

    <ConfirmDialog
      open={Boolean(deleting)}
      title={deleting ? uiText('skillUI_delete', { name: deleting }) : ''}
      description={uiText('skillUI_warning')}
      confirmLabel={uiText('theme_confirm')}
      busy={busy}
      error={deleting ? mutationError : undefined}
      onOpenChange={open => { if (!open) { setDeleting(null); mutation.reset() } }}
      onConfirm={() => {
        if (!deleting) return
        mutation.mutate(async () => {
          await api.DeleteSkill(deleting)
          setDeleting(null)
        })
      }}
    />
  </div>
}
