import { useLocale, useUI } from '@/i18n'
import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, Download, ExternalLink, Globe, RefreshCw, Search, Star, Terminal, Webhook } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { Input } from '@/components/ui/input'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { TabsTrigger } from '@/components/ui/tabs'
import { native } from '@/lib/native'
import { SettingCard, SettingEmpty, StatusBadge } from '../settings-primitives'
import { MCPInstallDialog, type MCPInstallTarget } from './MCPInstallDialog'
import { MarketTranslationModeSwitch, TranslatedMarketText, useMarketAutoTranslate } from './useMarketTranslation'
import * as api from '../../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/api'
import type { MCPMarketItem } from '../../../../bindings/github.com/coolerks/Fealdhord/internal/marketplace/models'

function formatCompact(n: number, locale: string): string {
  try {
    return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(n)
  } catch {
    return String(n)
  }
}

function MarketServerIcon({ icon, name }: { icon?: string; name: string }) {
  const [failed, setFailed] = useState(false)
  const letter = (name.trim()[0] || 'M').toUpperCase()
  if (icon && !failed) {
    return (
      <img
        src={icon}
        alt=""
        loading="lazy"
        onError={() => setFailed(true)}
        className="size-9 shrink-0 rounded-lg border border-border/60 bg-background object-contain p-1"
      />
    )
  }
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/60 text-xs font-semibold text-foreground/80">
      {letter}
    </span>
  )
}

export function MCPMarketPanel({
  onEditExisting,
}: {
  onEditExisting?: (clientId: string) => void
}) {
  const uiText = useUI()
  const locale = useLocale()

  const [provider, setProvider] = useState<'featured' | 'official'>('featured')
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [transport, setTransport] = useState('all')
  const [sort, setSort] = useState('recommended')
  const [cursor, setCursor] = useState('')
  const [extraItems, setExtraItems] = useState<MCPMarketItem[]>([])
  const [forceToken, setForceToken] = useState(0)
  const forceRefreshNextRef = useRef(false)
  const [installTarget, setInstallTarget] = useState<MCPInstallTarget | null>(null)

  function resetPagination() {
    setCursor('')
    setExtraItems([])
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
      setCursor('')
      setExtraItems([])
    }, 280)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const listQuery = useQuery({
    queryKey: ['market-mcp-list', provider, debouncedSearch, category, transport, sort, cursor, forceToken],
    queryFn: () => {
      const shouldForce = forceRefreshNextRef.current && cursor === ''
      forceRefreshNextRef.current = false
      return api.ListMCPMarket({
        provider,
        search: debouncedSearch,
        category: provider === 'featured' && category !== 'all' ? category : undefined,
        transport: transport !== 'all' ? transport : undefined,
        sort: provider === 'featured' ? sort : undefined,
        cursor: cursor || undefined,
        limit: 24,
        forceRefresh: shouldForce,
      })
    },
    retry: false,
    staleTime: 60_000,
  })

  const items = cursor ? [...extraItems, ...(listQuery.data?.items ?? [])] : (listQuery.data?.items ?? [])
  useMarketAutoTranslate(items.map(i => i.description))
  const categories = listQuery.data?.categories ?? []
  const sourceName = provider === 'featured' ? 'ravitemer/mcp-registry' : 'Official MCP Registry'
  const sourceURL =
    provider === 'featured'
      ? 'https://github.com/ravitemer/mcp-registry'
      : 'https://registry.modelcontextprotocol.io'

  const categoryOptions = [
    { value: 'all', label: uiText('market_categoryAll') },
    ...categories.map(cat => ({
      value: cat.id,
      label: `${cat.label} (${cat.count})`,
      description: cat.description,
    })),
  ]

  const transportOptions = [
    { value: 'all', label: uiText('market_transportAll') },
    { value: 'streamable-http', label: uiText('market_transportHttp') },
    { value: 'stdio', label: uiText('market_transportStdio') },
  ]

  const sortOptions = [
    { value: 'recommended', label: uiText('market_sortRecommended') },
    { value: 'stars', label: uiText('market_sortStars') },
    { value: 'downloads', label: uiText('market_sortDownloads') },
    { value: 'updated', label: uiText('market_sortUpdated') },
  ]

  return (
    <div className="space-y-4">
      {/* 子 Tab（精选 | 官方目录） + 翻译模式 + 刷新 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ChoiceTabs value={provider} onValueChange={v => { setProvider(v as 'featured' | 'official'); resetPagination() }}>
          <TabsTrigger value="featured">{uiText('market_featuredTab')}</TabsTrigger>
          <TabsTrigger value="official">{uiText('market_officialTab')}</TabsTrigger>
        </ChoiceTabs>
        <div className="flex flex-wrap items-center gap-2">
          <MarketTranslationModeSwitch />
          {provider === 'featured' && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={listQuery.isFetching}
              onClick={() => {
                forceRefreshNextRef.current = true
                resetPagination()
                setForceToken(v => v + 1)
              }}
            >
              <RefreshCw className={listQuery.isFetching ? 'size-3.5 animate-spin' : 'size-3.5'} />
              {uiText('market_refresh')}
            </Button>
          )}
        </div>
      </div>

      {/* 数据来源与免责条 */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-muted/25 px-3 py-2 text-xs">
        <div className="flex min-w-0 items-center gap-2 text-muted-foreground">
          <AlertTriangle className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <span className="truncate">
            {listQuery.data?.stale ? uiText('market_staleCache') : uiText('market_disclaimer')}
          </span>
        </div>
        <button
          type="button"
          onClick={() => void native.openURL(sourceURL)}
          className="inline-flex shrink-0 items-center gap-1 font-medium text-primary hover:underline"
        >
          <span>{uiText('market_sourceLabel', { source: sourceName })}</span>
          <ExternalLink className="size-3" />
        </button>
      </div>

      {/* 搜索与多维筛选栏 */}
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder={uiText('market_searchMCP')}
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {provider === 'featured' && (
            <SearchableSelect
              label={uiText('market_categoryAll')}
              className="min-w-40"
              value={category}
              options={categoryOptions}
              onValueChange={v => { setCategory(String(v)); resetPagination() }}
            />
          )}
          <SearchableSelect
            label={uiText('market_transportAll')}
            className="min-w-32"
            value={transport}
            options={transportOptions}
            onValueChange={v => { setTransport(String(v)); resetPagination() }}
          />
          {provider === 'featured' && (
            <SearchableSelect
              label={uiText('market_sortRecommended')}
              className="min-w-32"
              value={sort}
              options={sortOptions}
              onValueChange={v => { setSort(String(v)); resetPagination() }}
            />
          )}
        </div>
      </div>

      {provider === 'official' && searchInput.trim().length > 0 && searchInput.trim().length < 3 && (
        <p className="text-[11px] text-muted-foreground">{uiText('market_searchOfficialHint')}</p>
      )}

      {/* 2 列卡片网格 */}
      {listQuery.isPending && items.length === 0 ? (
        <SettingCard divided={false} className="p-8 text-center text-sm text-muted-foreground">
          {uiText('market_loading')}
        </SettingCard>
      ) : listQuery.isError && items.length === 0 ? (
        <SettingCard divided={false} className="space-y-3 p-6 text-center">
          <p className="text-sm text-muted-foreground">{uiText('market_loadFailed')}</p>
          <Button type="button" size="sm" variant="outline" onClick={() => void listQuery.refetch()}>
            {uiText('mcpUI_reload')}
          </Button>
        </SettingCard>
      ) : items.length === 0 ? (
        <SettingCard divided={false} className="space-y-3 p-4">
          <SettingEmpty icon={<Webhook className="size-5" />} title={uiText('market_empty')} />
          {listQuery.data?.nextCursor && (
            <div className="flex justify-center">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={listQuery.isFetching}
                onClick={() => {
                  setExtraItems(items)
                  setCursor(listQuery.data!.nextCursor!)
                }}
              >
                {listQuery.isFetching ? uiText('market_loading') : uiText('market_loadMore')}
              </Button>
            </div>
          )}
        </SettingCard>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {items.map(item => (
              <div
                key={`${item.provider}:${item.id}`}
                className="flex min-w-0 flex-col justify-between gap-3 rounded-xl border border-border/75 bg-card p-3.5 transition-colors hover:border-border"
              >
                <div className="space-y-2">
                  <div className="flex items-start gap-2.5">
                    <MarketServerIcon icon={item.icon} name={item.name} />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h4 className="truncate text-sm font-semibold text-foreground" title={item.name}>
                          {item.name}
                        </h4>
                        {item.version && (
                          <span className="font-mono text-[10px] text-muted-foreground">v{item.version}</span>
                        )}
                      </div>
                      {item.author && (
                        <p className="truncate text-[11px] text-muted-foreground">{item.author}</p>
                      )}
                    </div>
                    {item.installed && (
                      <StatusBadge tone="active">
                        {item.installedCount && item.installedCount > 1
                          ? uiText('market_installedCount', { n: String(item.installedCount) })
                          : uiText('market_installed')}
                      </StatusBadge>
                    )}
                  </div>

                  {item.description && (
                    <TranslatedMarketText
                      text={item.description}
                      allowManual
                      className="line-clamp-2 text-xs leading-relaxed text-muted-foreground"
                      originalClassName="line-clamp-2"
                    />
                  )}

                  {/* 徽章与协议 */}
                  <div className="flex flex-wrap items-center gap-1">
                    {item.official && <StatusBadge tone="active">{uiText('market_official')}</StatusBadge>}
                    {item.verified && <StatusBadge tone="active">{uiText('market_verified')}</StatusBadge>}
                    {item.featured && <StatusBadge tone="muted">{uiText('market_featured')}</StatusBadge>}
                    {item.repoArchived && <StatusBadge tone="warning">{uiText('market_archived')}</StatusBadge>}
                    {(item.transports ?? []).map(t => (
                      <span
                        key={t}
                        className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
                      >
                        {t === 'stdio' ? <Terminal className="size-2.5" /> : <Globe className="size-2.5" />}
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                {/* 底部指标、外链与安装按钮 */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-2.5">
                  <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-muted-foreground">
                    {item.stars ? (
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Star className="size-3" />
                        {formatCompact(item.stars, locale)}
                      </span>
                    ) : null}
                    {item.npmDownloads ? (
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Download className="size-3" />
                        {formatCompact(item.npmDownloads, locale)}
                      </span>
                    ) : null}
                    {item.repoUrl && (
                      <button
                        type="button"
                        onClick={() => void native.openURL(item.repoUrl!)}
                        className="inline-flex items-center gap-0.5 hover:text-primary"
                        title={uiText('market_openRepo')}
                        aria-label={uiText('market_openRepo')}
                      >
                        <ExternalLink className="size-3" />
                      </button>
                    )}
                    {item.homepage && (
                      <button
                        type="button"
                        onClick={() => void native.openURL(item.homepage!)}
                        className="inline-flex items-center gap-0.5 hover:text-primary"
                        title={uiText('market_openHomepage')}
                        aria-label={uiText('market_openHomepage')}
                      >
                        <Globe className="size-3" />
                      </button>
                    )}
                  </div>
                  <Button
                    type="button"
                    size="xs"
                    variant={item.installed ? 'outline' : 'secondary'}
                    onClick={() => setInstallTarget({ provider: item.provider, serverId: item.id, item })}
                  >
                    {item.installed ? uiText('market_addInstance') : uiText('market_install')}
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {listQuery.data?.nextCursor && (
            <div className="flex justify-center pt-1">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={listQuery.isFetching}
                onClick={() => {
                  setExtraItems(items)
                  setCursor(listQuery.data!.nextCursor!)
                }}
              >
                {listQuery.isFetching ? uiText('market_loading') : uiText('market_loadMore')}
              </Button>
            </div>
          )}
        </>
      )}

      <MCPInstallDialog
        target={installTarget}
        onClose={() => setInstallTarget(null)}
        onEditExisting={onEditExisting}
        onInstalled={() => void listQuery.refetch()}
      />
    </div>
  )
}
