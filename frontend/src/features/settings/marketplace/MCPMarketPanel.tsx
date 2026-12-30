import { useLocale, useUI } from '@/i18n'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BadgeCheck, Check, Download, ExternalLink, Globe, Languages, Loader2, Search, Star, Terminal, Webhook, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { Skeleton } from '@/components/ui/skeleton'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { native } from '@/lib/native'
import { cn } from '@/lib/utils'
import { SettingCard, SettingEmpty, StatusBadge } from '../settings-primitives'
import { SettingsDetailOverlay } from '../settings-header-context'
import { MCPMarketDetailView, type MCPInstallTarget } from './MCPInstallDialog'
import { TranslatedMarketText, useManualTranslateState, useMarketAutoTranslate } from './useMarketTranslation'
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
        className="size-10 shrink-0 rounded-xl border border-border/60 bg-background object-contain p-1.5"
      />
    )
  }
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border/60 bg-muted/60 text-sm font-semibold text-foreground/80">
      {letter}
    </span>
  )
}

function MCPMarketCard({
  item,
  locale,
  onSelect,
}: {
  item: MCPMarketItem
  locale: string
  onSelect: () => void
}) {
  const uiText = useUI()
  const trans = useManualTranslateState(item.description ?? '')
  const isVerified = Boolean(item.official || item.verified)

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSelect()
        }
      }}
      className="group flex min-w-0 cursor-pointer flex-col justify-between gap-3 rounded-xl border border-border/75 bg-card p-3.5 transition-all hover:border-primary/40 hover:bg-muted/20 focus-visible:outline-2 focus-visible:outline-ring"
    >
      <div className="space-y-2.5">
        {/* 头部：图标 + 标题/认证勾 + 作者/版本 + 右上角操作按钮 */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <MarketServerIcon icon={item.icon} name={item.name} />
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center gap-1">
                <h4 className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
                  {item.name}
                </h4>
                {isVerified && (
                  <SimpleTooltip content={uiText('market_verified')}>
                    <BadgeCheck className="size-3.5 shrink-0 text-sky-500" />
                  </SimpleTooltip>
                )}
                {item.repoArchived && <StatusBadge tone="warning">{uiText('market_archived')}</StatusBadge>}
              </div>
              <div className="flex items-center gap-1.5 truncate text-[11px] text-muted-foreground">
                {item.author && <span className="truncate">{item.author}</span>}
                {item.version && (
                  <span className="shrink-0 font-mono text-[10px] text-muted-foreground/80">v{item.version}</span>
                )}
              </div>
            </div>
          </div>

          <div className="shrink-0" onClick={e => e.stopPropagation()}>
            <Button
              type="button"
              size="xs"
              variant={item.installed ? 'outline' : 'secondary'}
              className="gap-1"
              onClick={onSelect}
            >
              {item.installed && <Check className="size-3 text-emerald-600" />}
              <span>
                {item.installed
                  ? item.installedCount && item.installedCount > 1
                    ? uiText('market_installedCount', { n: String(item.installedCount) })
                    : uiText('market_installed')
                  : uiText('market_install')}
              </span>
            </Button>
          </div>
        </div>

        {/* 中部：简介（双语/译文/原文） */}
        {item.description && (
          <TranslatedMarketText
            text={item.description}
            externalManualOpen={trans.manualOpen}
            className="line-clamp-2 text-xs leading-relaxed text-muted-foreground"
            originalClassName="line-clamp-2"
          />
        )}
      </div>

      {/* 底部单行元信息：协议 + Star/下载量 | 右侧紧凑图标组（翻译/仓库/官网） */}
      <div className="flex items-center justify-between gap-2 border-t border-border/45 pt-2 text-[11px] text-muted-foreground">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {(item.transports ?? []).slice(0, 2).map(t => (
            <span
              key={t}
              className="inline-flex items-center gap-1 rounded bg-muted/80 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
            >
              {t === 'stdio' ? <Terminal className="size-2.5" /> : <Globe className="size-2.5" />}
              {t === 'streamable-http' ? 'HTTP' : t}
            </span>
          ))}
          {item.stars ? (
            <span className="inline-flex items-center gap-0.5 tabular-nums">
              <Star className="size-3" />
              {formatCompact(item.stars, locale)}
            </span>
          ) : null}
          {item.npmDownloads ? (
            <span className="inline-flex items-center gap-0.5 tabular-nums">
              <Download className="size-3" />
              {formatCompact(item.npmDownloads, locale)}
            </span>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-0.5" onClick={e => e.stopPropagation()}>
          {trans.mode === 'off' && item.description && (
            <SimpleTooltip content={trans.manualOpen ? uiText('market_transHide') : uiText('market_transBtn')}>
              <button
                type="button"
                disabled={!trans.targetLang || trans.isPending}
                onClick={() => void trans.toggleManual()}
                aria-label={trans.manualOpen ? uiText('market_transHide') : uiText('market_transBtn')}
                className={cn(
                  'inline-flex size-6 items-center justify-center rounded-md transition-colors hover:bg-muted hover:text-primary disabled:opacity-40',
                  trans.manualOpen ? 'text-primary' : 'text-muted-foreground',
                )}
              >
                {trans.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <Languages className="size-3.5" />}
              </button>
            </SimpleTooltip>
          )}
          {item.repoUrl && (
            <SimpleTooltip content={uiText('market_openRepo')}>
              <button
                type="button"
                onClick={() => void native.openURL(item.repoUrl!)}
                aria-label={uiText('market_openRepo')}
                className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-primary"
              >
                <ExternalLink className="size-3.5" />
              </button>
            </SimpleTooltip>
          )}
          {item.homepage && (
            <SimpleTooltip content={uiText('market_openHomepage')}>
              <button
                type="button"
                onClick={() => void native.openURL(item.homepage!)}
                aria-label={uiText('market_openHomepage')}
                className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-primary"
              >
                <Globe className="size-3.5" />
              </button>
            </SimpleTooltip>
          )}
        </div>
      </div>
    </div>
  )
}

export function MCPMarketPanel({
  provider: controlledProvider,
  refreshSignal = 0,
  onEditExisting,
  onStaleChange,
  onFetchingChange,
}: {
  provider?: 'featured' | 'official'
  refreshSignal?: number
  onEditExisting?: (clientId: string) => void
  onStaleChange?: (stale: boolean) => void
  onFetchingChange?: (fetching: boolean) => void
}) {
  const uiText = useUI()
  const locale = useLocale()

  const provider = controlledProvider ?? 'featured'
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [transport, setTransport] = useState('all')
  const [sort, setSort] = useState('recommended')
  const [cursor, setCursor] = useState('')
  const [extraItems, setExtraItems] = useState<MCPMarketItem[]>([])
  const consumedRefreshRef = useRef(refreshSignal)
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
    queryKey: ['market-mcp-list', provider, debouncedSearch, category, transport, sort, cursor, refreshSignal],
    queryFn: () => {
      const shouldForce = refreshSignal > consumedRefreshRef.current
      if (shouldForce) {
        consumedRefreshRef.current = refreshSignal
      }
      return api.ListMCPMarket({
        provider,
        search: debouncedSearch,
        category: provider === 'featured' && category !== 'all' ? category : undefined,
        transport: transport !== 'all' ? transport : undefined,
        sort: provider === 'featured' ? sort : undefined,
        cursor: shouldForce ? undefined : (cursor || undefined),
        limit: 24,
        forceRefresh: shouldForce,
      })
    },
    retry: false,
    staleTime: 60_000,
  })

  useEffect(() => {
    onStaleChange?.(Boolean(listQuery.data?.stale))
  }, [listQuery.data?.stale, onStaleChange])

  useEffect(() => {
    onFetchingChange?.(listQuery.isFetching)
  }, [listQuery.isFetching, onFetchingChange])

  const items = useMemo(
    () => (cursor ? [...extraItems, ...(listQuery.data?.items ?? [])] : (listQuery.data?.items ?? [])),
    [cursor, extraItems, listQuery.data?.items],
  )
  useMarketAutoTranslate(items.map(i => i.description))
  const categories = listQuery.data?.categories ?? []
  const nextCursor = listQuery.data?.nextCursor ?? ''
  const sentinelRef = useRef<HTMLDivElement>(null)
  const autoEmptyPagesRef = useRef(0)

  const loadNextPage = useCallback(() => {
    if (!nextCursor || listQuery.isFetching) return
    setExtraItems(items)
    setCursor(nextCursor)
  }, [items, listQuery.isFetching, nextCursor])

  // 滚动到底部自动加载下一页
  useEffect(() => {
    const el = sentinelRef.current
    if (!el || !nextCursor || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          loadNextPage()
        }
      },
      { rootMargin: '240px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [loadNextPage, nextCursor])

  // 当前页过滤为空但仍有下一页时，自动静默续查（最多连续 3 页，避免无限拉取）
  useEffect(() => {
    if (items.length > 0) {
      autoEmptyPagesRef.current = 0
      return
    }
    if (!listQuery.isFetching && !listQuery.isError && nextCursor && autoEmptyPagesRef.current < 3) {
      autoEmptyPagesRef.current += 1
      const timer = window.setTimeout(() => loadNextPage(), 0)
      return () => window.clearTimeout(timer)
    }
  }, [items.length, listQuery.isError, listQuery.isFetching, loadNextPage, nextCursor])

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
      {/* 搜索与筛选按容器宽度自适应：窄/中等容器下搜索框独占一行，筛选组整齐排布在下一行 */}
      <div className="grid gap-2 @3xl:grid-cols-[minmax(220px,1fr)_auto]">
        <div className="relative min-w-0">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="w-full pr-8 pl-9"
            placeholder={uiText('market_searchMCP')}
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
          />
          {searchInput && (
            <button
              type="button"
              aria-label={uiText('general_clear')}
              onClick={() => {
                setSearchInput('')
                setDebouncedSearch('')
                resetPagination()
              }}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {provider === 'featured' && (
            <SearchableSelect
              label={uiText('market_categoryAll')}
              className="min-w-36"
              value={category}
              options={categoryOptions}
              onValueChange={v => { setCategory(String(v)); resetPagination() }}
            />
          )}
          <SearchableSelect
            label={uiText('market_transportAll')}
            className="min-w-28"
            value={transport}
            options={transportOptions}
            onValueChange={v => { setTransport(String(v)); resetPagination() }}
          />
          {provider === 'featured' && (
            <SearchableSelect
              label={uiText('market_sortRecommended')}
              className="min-w-28"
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

      {/* 2 列应用卡片网格 */}
      {listQuery.isPending && items.length === 0 ? (
        <div role="status" aria-label={uiText('market_loading')} className="grid gap-3 @xl:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="space-y-3 rounded-xl border border-border/60 bg-card p-3.5">
              <div className="flex items-center gap-2.5">
                <Skeleton className="size-10 rounded-xl" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-32" />
                  <Skeleton className="h-3 w-20" />
                </div>
                <Skeleton className="h-6 w-12 rounded-md" />
              </div>
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          ))}
        </div>
      ) : listQuery.isError && items.length === 0 ? (
        <SettingCard divided={false} className="space-y-3 p-6 text-center">
          <p className="text-sm text-muted-foreground">{uiText('market_loadFailed')}</p>
          <Button type="button" size="sm" variant="outline" onClick={() => void listQuery.refetch()}>
            {uiText('mcpUI_reload')}
          </Button>
        </SettingCard>
      ) : items.length === 0 ? (
        <SettingCard divided={false} className="p-4">
          <SettingEmpty icon={<Webhook className="size-5" />} title={uiText('market_empty')} />
        </SettingCard>
      ) : (
        <>
          <div className="grid gap-3 @xl:grid-cols-2">
            {items.map(item => (
              <MCPMarketCard
                key={`${item.provider}:${item.id}`}
                item={item}
                locale={locale}
                onSelect={() => setInstallTarget({ provider: item.provider, serverId: item.id, item })}
              />
            ))}
          </div>

          {nextCursor && (
            <div ref={sentinelRef} className="flex h-8 items-center justify-center text-xs text-muted-foreground">
              {listQuery.isFetching && (
                <span className="inline-flex items-center gap-1.5">
                  <Loader2 className="size-3.5 animate-spin" />
                  {uiText('market_loading')}
                </span>
              )}
            </div>
          )}
        </>
      )}

      <SettingsDetailOverlay
        open={Boolean(installTarget)}
        detailKey={installTarget ? `${installTarget.provider}:${installTarget.serverId}` : ''}
        onClose={() => setInstallTarget(null)}
      >
        {installTarget && (
          <MCPMarketDetailView
            target={installTarget}
            onBack={() => setInstallTarget(null)}
            onEditExisting={onEditExisting}
            onInstalled={() => void listQuery.refetch()}
          />
        )}
      </SettingsDetailOverlay>
    </div>
  )
}
