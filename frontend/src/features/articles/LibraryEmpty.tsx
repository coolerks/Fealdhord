import { useUI } from '@/i18n'
import { useQuery } from '@tanstack/react-query'
import { FeaturedStatus } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articleai/api'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { CircleAlert, Rss, Search, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'

type Props = {
  scope: string
  searching: boolean
  loading: boolean
  failed: boolean
  canExpandAll?: boolean
  hasActiveFilters?: boolean
  onRetry: () => void
  onClearSearch: () => void
  onExpandAll?: () => void
  onResetFilters?: () => void
  onSettings: (section: 'article-ai' | 'feeds') => void
}

export function LibraryEmpty({ scope, searching, loading, failed, canExpandAll = false, hasActiveFilters = false, onRetry, onClearSearch, onExpandAll, onResetFilters, onSettings }: Props) {
  const uiText = useUI()
  const featured = scope === 'featured'
  const status = useQuery({
    queryKey: ['article-ai', 'featured-status'],
    queryFn: () => FeaturedStatus(),
    enabled: featured && !searching && !loading && !failed,
    retry: false,
    refetchInterval: 15_000,
  })
  let title = uiText('libraryUI_empty')
  if (scope === 'favorites') title = uiText('libraryUI_favorites')
  if (scope === 'unread') title = uiText('libraryUI_unread')
  if (featured) {
    const titles: Record<string, string> = {
      disabled: uiText('libraryUI_disabled'),
      unconfigured: uiText('libraryUI_unconfigured'),
      ready: uiText('libraryUI_ready'),
      pending: uiText('libraryUI_pending'),
      paused: status.data?.code === 'BudgetExceeded' ? uiText('libraryUI_budget') :
        status.data?.code === 'RateLimitError' ? uiText('libraryUI_rate') :
        status.data?.code === 'AuthenticationError' || status.data?.code === 'CredentialError' ? uiText('libraryUI_auth') : uiText('libraryUI_retrying'),
    }
    title = status.isError ? uiText('libraryUI_statusFailed') : titles[status.data?.state ?? ''] ?? uiText('libraryUI_status')
  }
  if (searching) title = uiText('libraryUI_noMatch')
  if (loading) title = uiText('libraryUI_loading')
  if (failed) title = uiText('libraryUI_loadError')
  const Icon = failed ? CircleAlert : searching ? Search : featured ? Sparkles : Rss

  let action = null
  if (failed) action = <Button variant="outline" onClick={onRetry}>{uiText('libraryUI_retry')}</Button>
  else if (!loading && searching) {
    action = (
      <div className="flex flex-wrap items-center justify-center gap-2">
        {canExpandAll && onExpandAll && (
          <Button variant="default" size="sm" onClick={onExpandAll}>{uiText('search_emptyExpandAll')}</Button>
        )}
        {hasActiveFilters && onResetFilters && (
          <Button variant="outline" size="sm" onClick={onResetFilters}>{uiText('search_resetFilters')}</Button>
        )}
        <Button variant="outline" size="sm" onClick={onClearSearch}>{uiText('general_clear')}</Button>
      </div>
    )
  } else if (!loading && (featured || scope === 'all')) {
    action = <Button variant="outline" onClick={() => onSettings(featured ? 'article-ai' : 'feeds')}>{featured ? uiText('libraryUI_ai') : uiText('libraryUI_manage')}</Button>
  }

  return <Empty className="library-empty">
    <EmptyHeader><EmptyMedia variant="icon"><AnimatedGlyph icon={Icon} meaning={failed?"badge-alert":searching?"search":featured?"ai":"radio-tower"}/></EmptyMedia><EmptyTitle>{title}</EmptyTitle></EmptyHeader>
    {action && <EmptyContent>{action}</EmptyContent>}
  </Empty>
}
