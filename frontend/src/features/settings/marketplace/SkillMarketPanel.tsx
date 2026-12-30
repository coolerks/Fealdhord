import { useLocale, useUI } from '@/i18n'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BadgeCheck, Blocks, Check, Download, ExternalLink, Loader2, Search, Upload, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { native } from '@/lib/native'
import { cn } from '@/lib/utils'
import { SettingCard, SettingEmpty, StatusBadge } from '../settings-primitives'
import { SettingsDetailOverlay } from '../settings-header-context'
import { SkillMarketDetailView, type SkillInstallTarget } from './SkillInstallDialog'
import { canInstallMarketSkill } from './skill-source'
import * as api from '../../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/api'
import type { SkillMarketItem } from '../../../../bindings/github.com/coolerks/Fealdhord/internal/marketplace/models'

const BADGE_TONES = [
  'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/20',
  'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  'bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/20',
  'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/20',
  'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/20',
  'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/20',
]

function toneForSource(source: string): string {
  let hash = 0
  for (let i = 0; i < source.length; i++) {
    hash = (hash * 31 + source.charCodeAt(i)) | 0
  }
  return BADGE_TONES[Math.abs(hash) % BADGE_TONES.length]
}

function formatCompact(n: number, locale: string): string {
  try {
    return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(n)
  } catch {
    return String(n)
  }
}

function WeeklySparkline({ values }: { values?: number[] | null }) {
  if (!values || values.length < 2) return null
  const maxVal = Math.max(...values, 1)
  const minVal = Math.min(...values, 0)
  const span = Math.max(maxVal - minVal, 1)
  const width = 44
  const height = 14
  const points = values
    .map((v, idx) => {
      const x = (idx / (values.length - 1)) * width
      const y = height - 1 - ((v - minVal) / span) * (height - 2)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="shrink-0 text-primary/65"
      aria-hidden="true"
    >
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  )
}

export function SkillMarketPanel({
  onFallbackImport,
  updatedSourceIds,
}: {
  onFallbackImport: () => void
  updatedSourceIds?: Set<string>
}) {
  const uiText = useUI()
  const locale = useLocale()
  const [inputValue, setInputValue] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [visibleCount, setVisibleCount] = useState(24)
  const [page, setPage] = useState(0)
  const [extraPages, setExtraPages] = useState<SkillMarketItem[]>([])
  const [installTarget, setInstallTarget] = useState<SkillInstallTarget | null>(null)

  useEffect(() => {
    const trimmed = inputValue.trim()
    if (trimmed.length > 0 && trimmed.length < 2) return
    const timer = window.setTimeout(() => setDebouncedSearch(trimmed), trimmed ? 280 : 0)
    return () => window.clearTimeout(timer)
  }, [inputValue])

  const isSearching = debouncedSearch.length >= 2

  const listQuery = useQuery({
    queryKey: ['market-skills-list', page],
    queryFn: () => api.ListSkillMarket(page),
    enabled: !isSearching,
    retry: false,
    staleTime: 300_000,
  })

  const searchQuery = useQuery({
    queryKey: ['market-skills-search', debouncedSearch],
    queryFn: () => api.SearchSkillMarket(debouncedSearch, 36),
    enabled: isSearching,
    retry: false,
    staleTime: 60_000,
  })

  const allListItems = useMemo(() => {
    const current = listQuery.data?.items ?? []
    return page > 0 ? [...extraPages, ...current] : current
  }, [extraPages, listQuery.data?.items, page])

  const items = isSearching ? (searchQuery.data?.items ?? []) : allListItems.slice(0, visibleCount)
  const activeQuery = isSearching ? searchQuery : listQuery
  const canLoadMore = !isSearching && (visibleCount < allListItems.length || Boolean(listQuery.data?.hasMore))
  const sentinelRef = useRef<HTMLDivElement>(null)

  const loadMore = useCallback(() => {
    if (listQuery.isFetching) return
    if (visibleCount + 24 <= allListItems.length) {
      setVisibleCount(c => c + 24)
      return
    }
    if (listQuery.data?.hasMore) {
      setExtraPages(allListItems)
      setPage(p => p + 1)
      setVisibleCount(c => c + 24)
    } else if (visibleCount < allListItems.length) {
      setVisibleCount(allListItems.length)
    }
  }, [allListItems, listQuery.data?.hasMore, listQuery.isFetching, visibleCount])

  useEffect(() => {
    const el = sentinelRef.current
    if (!el || !canLoadMore || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          loadMore()
        }
      },
      { rootMargin: '240px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [canLoadMore, loadMore])

  return (
    <div className="space-y-4">
      {/* 干净的单行搜索栏 */}
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pr-8 pl-9"
          placeholder={uiText('market_searchSkills')}
          value={inputValue}
          onChange={e => setInputValue(e.target.value)}
        />
        {inputValue && (
          <button
            type="button"
            aria-label={uiText('general_clear')}
            onClick={() => {
              setInputValue('')
              setDebouncedSearch('')
            }}
            className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      {/* 结果网格 */}
      {activeQuery.isPending && items.length === 0 ? (
        <div role="status" aria-label={uiText('market_loading')} className="grid gap-3 @xl:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="space-y-3 rounded-xl border border-border/60 bg-card p-3.5">
              <div className="flex items-center gap-2.5">
                <Skeleton className="size-9 rounded-lg" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-3 w-24" />
                </div>
                <Skeleton className="h-6 w-12 rounded-md" />
              </div>
              <Skeleton className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      ) : activeQuery.isError && items.length === 0 ? (
        <SettingCard divided={false} className="space-y-3 p-6 text-center">
          <p className="text-sm text-muted-foreground">{uiText('market_loadFailed')}</p>
          <div className="flex justify-center gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => void activeQuery.refetch()}>
              {uiText('mcpUI_reload')}
            </Button>
            <Button type="button" size="sm" variant="secondary" onClick={onFallbackImport}>
              <Upload className="size-3.5" />
              {uiText('market_fallbackImport')}
            </Button>
          </div>
        </SettingCard>
      ) : items.length === 0 ? (
        <SettingCard>
          <SettingEmpty icon={<Blocks className="size-5" />} title={uiText('market_empty')} />
        </SettingCard>
      ) : (
        <>
          <div className="grid gap-3 @xl:grid-cols-2">
            {items.map(item => {
              const hasUpdate = Boolean(item.hasUpdate || updatedSourceIds?.has(item.id))
              const installable = canInstallMarketSkill(item.source, item.installable)
              const letter = (item.name.trim()[0] || 'S').toUpperCase()
              const openInstall = () => {
                if (!installable) return
                setInstallTarget({
                  source: item.source,
                  skillId: item.skillId,
                  name: item.name,
                  repoUrl: item.repoUrl,
                  marketUrl: item.marketUrl,
                  installs: item.installs,
                  isOfficial: item.isOfficial,
                })
              }

              return (
                <div
                  key={item.id}
                  role={installable ? 'button' : undefined}
                  tabIndex={installable ? 0 : undefined}
                  onClick={installable ? openInstall : undefined}
                  onKeyDown={
                    installable
                      ? e => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            openInstall()
                          }
                        }
                      : undefined
                  }
                  className={cn(
                    'group flex min-w-0 flex-col justify-between gap-3 rounded-xl border border-border/75 bg-card p-3.5 transition-all',
                    installable && 'cursor-pointer hover:border-primary/40 hover:bg-muted/20 focus-visible:outline-2 focus-visible:outline-ring',
                  )}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <span
                        className={cn(
                          'flex size-9 shrink-0 items-center justify-center rounded-lg border text-xs font-semibold',
                          toneForSource(item.source),
                        )}
                      >
                        {letter}
                      </span>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-1">
                          <h4 className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
                            {item.name}
                          </h4>
                          {item.isOfficial && (
                            <BadgeCheck className="size-3.5 shrink-0 text-sky-500" aria-hidden="true" />
                          )}
                        </div>
                        <p className="truncate font-mono text-[11px] text-muted-foreground">
                          {item.source}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0" onClick={e => e.stopPropagation()}>
                      {installable ? (
                        <Button
                          type="button"
                          size="xs"
                          variant={hasUpdate ? 'default' : item.installed ? 'outline' : 'secondary'}
                          className="gap-1"
                          onClick={openInstall}
                        >
                          {item.installed && !hasUpdate && <Check className="size-3 text-emerald-600" />}
                          <span>
                            {hasUpdate
                              ? uiText('market_update')
                              : item.installed
                                ? uiText('market_installed')
                                : uiText('market_install')}
                          </span>
                        </Button>
                      ) : (
                        <StatusBadge tone="muted">{uiText('market_browseOnly')}</StatusBadge>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-border/45 pt-2 text-[11px] text-muted-foreground">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Download className="size-3" />
                        {uiText('market_installs', { n: formatCompact(item.installs, locale) })}
                      </span>
                      <WeeklySparkline values={item.weeklyInstalls} />
                    </div>
                    {item.repoUrl && (
                      <SimpleTooltip content={uiText('market_openRepo')}>
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation()
                            void native.openURL(item.repoUrl!)
                          }}
                          className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-primary"
                          aria-label={uiText('market_openRepo')}
                        >
                          <ExternalLink className="size-3.5" />
                        </button>
                      </SimpleTooltip>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {canLoadMore && (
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
        detailKey={installTarget ? `${installTarget.source}/${installTarget.skillId}` : ''}
        onClose={() => setInstallTarget(null)}
      >
        {installTarget && (
          <SkillMarketDetailView
            target={installTarget}
            onBack={() => setInstallTarget(null)}
            onInstalled={() => void activeQuery.refetch()}
          />
        )}
      </SettingsDetailOverlay>
    </div>
  )
}
