import { canInstallMarketSkill } from './skill-source'
import { useLocale, useUI } from '@/i18n'
import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, Blocks, Download, ExternalLink, Search, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { native } from '@/lib/native'
import { cn } from '@/lib/utils'
import { SettingCard, SettingEmpty, StatusBadge } from '../settings-primitives'
import { SkillInstallDialog, type SkillInstallTarget } from './SkillInstallDialog'
import { MarketTranslationModeSwitch } from './useMarketTranslation'
import * as api from '../../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/api'

const QUICK_TAGS: { query: string; labelKey: Parameters<ReturnType<typeof useUI>>[0] }[] = [
  { query: 'skill', labelKey: 'market_quickAll' },
  { query: 'pdf', labelKey: 'market_quickPdf' },
  { query: 'git', labelKey: 'market_quickGit' },
  { query: 'react', labelKey: 'market_quickReact' },
  { query: 'writing', labelKey: 'market_quickWriting' },
  { query: 'research', labelKey: 'market_quickResearch' },
  { query: 'mcp', labelKey: 'market_quickMcp' },
]

function formatCompact(n: number, locale: string): string {
  try {
    return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(n)
  } catch {
    return String(n)
  }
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
  const [activeTag, setActiveTag] = useState('skill')
  const [debouncedInput, setDebouncedInput] = useState('')
  const [installTarget, setInstallTarget] = useState<SkillInstallTarget | null>(null)

  useEffect(() => {
    const trimmed = inputValue.trim()
    if (trimmed.length > 0 && trimmed.length < 2) return
    const timer = window.setTimeout(() => setDebouncedInput(trimmed), trimmed ? 280 : 0)
    return () => window.clearTimeout(timer)
  }, [inputValue])

  const effectiveQuery = debouncedInput || activeTag

  const searchQuery = useQuery({
    queryKey: ['market-skills-search', effectiveQuery],
    queryFn: () => api.SearchSkillMarket(effectiveQuery, 24),
    retry: false,
    staleTime: 60_000,
  })

  const items = searchQuery.data?.items ?? []

  return (
    <div className="space-y-4">
      {/* 数据来源与免责条 */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-muted/25 px-3 py-2 text-xs">
        <div className="flex min-w-0 items-center gap-2 text-muted-foreground">
          <AlertTriangle className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <span className="truncate">{uiText('market_disclaimer')}</span>
        </div>
        <button
          type="button"
          onClick={() => void native.openURL('https://skills.sh')}
          className="inline-flex shrink-0 items-center gap-1 font-medium text-primary hover:underline"
        >
          <span>{uiText('market_sourceLabel', { source: 'skills.sh' })}</span>
          <ExternalLink className="size-3" />
        </button>
      </div>

      {/* 搜索栏 + 快捷方向标签 */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder={uiText('market_searchSkills')}
            value={inputValue}
            onChange={e => setInputValue(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_TAGS.map(tag => {
              const active = !inputValue.trim() && activeTag === tag.query
              return (
                <button
                  key={tag.query}
                  type="button"
                  onClick={() => {
                    setInputValue('')
                    setDebouncedInput('')
                    setActiveTag(tag.query)
                  }}
                  className={cn(
                    'rounded-full border px-2.5 py-1 text-xs transition-colors',
                    active
                      ? 'border-primary bg-primary/12 font-medium text-primary'
                      : 'border-border/70 bg-card text-muted-foreground hover:border-border hover:text-foreground',
                  )}
                >
                  {uiText(tag.labelKey)}
                </button>
              )
            })}
          </div>
          <MarketTranslationModeSwitch />
        </div>
      </div>

      {/* 结果网格 */}
      {searchQuery.isPending ? (
        <SettingCard divided={false} className="p-8 text-center text-sm text-muted-foreground">
          {uiText('market_loading')}
        </SettingCard>
      ) : searchQuery.isError ? (
        <SettingCard divided={false} className="space-y-3 p-6 text-center">
          <p className="text-sm text-muted-foreground">{uiText('market_loadFailed')}</p>
          <div className="flex justify-center gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => void searchQuery.refetch()}>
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
        <div className="grid gap-3 sm:grid-cols-2">
          {items.map(item => {
            const hasUpdate = Boolean(item.hasUpdate || updatedSourceIds?.has(item.id))
            return (
              <div
                key={item.id}
                className="flex min-w-0 flex-col justify-between gap-3 rounded-xl border border-border/75 bg-card p-3.5 transition-colors hover:border-border"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <h4 className="truncate text-sm font-semibold text-foreground" title={item.name}>
                        {item.name}
                      </h4>
                      <p className="truncate font-mono text-[11px] text-muted-foreground" title={item.source}>
                        {item.source}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {hasUpdate ? (
                        <StatusBadge tone="warning">{uiText('market_hasUpdate')}</StatusBadge>
                      ) : item.installed ? (
                        <StatusBadge tone="active">{uiText('market_installed')}</StatusBadge>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-2.5">
                  <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Download className="size-3" />
                      {uiText('market_installs', { n: formatCompact(item.installs, locale) })}
                    </span>
                    {item.repoUrl && (
                      <button
                        type="button"
                        onClick={() => void native.openURL(item.repoUrl!)}
                        className="inline-flex items-center gap-0.5 text-muted-foreground hover:text-primary"
                        title={uiText('market_openRepo')}
                        aria-label={uiText('market_openRepo')}
                      >
                        <ExternalLink className="size-3" />
                      </button>
                    )}
                  </div>
                  {canInstallMarketSkill(item.source, item.installable) ? (
                    <Button
                      type="button"
                      size="xs"
                      variant={hasUpdate ? 'default' : item.installed ? 'outline' : 'secondary'}
                      onClick={() =>
                        setInstallTarget({
                          source: item.source,
                          skillId: item.skillId,
                          name: item.name,
                          repoUrl: item.repoUrl,
                          marketUrl: item.marketUrl,
                        })
                      }
                    >
                      {hasUpdate ? uiText('market_update') : uiText('market_reviewInstall')}
                    </Button>
                  ) : (
                    <StatusBadge tone="muted">{uiText('market_browseOnly')}</StatusBadge>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <SkillInstallDialog
        target={installTarget}
        onClose={() => setInstallTarget(null)}
        onInstalled={() => void searchQuery.refetch()}
      />
    </div>
  )
}
