import { useLocale, useUI } from '@/i18n'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { SettingCard, SettingSection, StatusBadge } from '@/features/settings/settings-primitives'
import { TransferPanel } from '@/features/transfer/TransferPanel'
import { invalidateRSS } from '@/lib/refresh'
import { feedsQueryKey, rssAPI } from '@/lib/rss-api'
import type { Candidate } from '@/lib/rss-api'

export function OnboardingFeedsStep() {
  const uiText = useUI()
  const locale = useLocale()
  const queryClient = useQueryClient()
  const feedsQuery = useQuery({ queryKey: feedsQueryKey, queryFn: rssAPI.list, retry: false })
  const [url, setUrl] = useState('')
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [error, setError] = useState('')
  const [recentAdded, setRecentAdded] = useState<string[]>([])

  const activeFeeds = (feedsQuery.data?.items ?? []).filter(feed => !feed.archived && !feed.system_kind)

  const addMutation = useMutation({
    mutationFn: async (target: { url: string; title?: string }) => {
      const feed = await rssAPI.add({
        url: target.url,
        title: target.title || '',
        category_ids: [],
        reader_open_mode: 'global',
        auto_translate_mode: 'global',
        icon: '',
      })
      return feed
    },
    onSuccess: feed => {
      setUrl('')
      setCandidates([])
      setError('')
      setRecentAdded(prev => [feed.title || feed.url, ...prev.slice(0, 4)])
      invalidateRSS(queryClient)
    },
    onError: err => {
      setError(err instanceof Error ? err.message : String(err))
    },
  })

  const discoverMutation = useMutation({
    mutationFn: async (raw: string) => {
      const trimmed = raw.trim()
      const discovered = await rssAPI.discover(trimmed)
      if (discovered.length <= 1) {
        const chosen = discovered[0]
        const feed = await rssAPI.add({
          url: chosen?.url || trimmed,
          title: chosen?.title || '',
          category_ids: [],
          reader_open_mode: 'global',
          auto_translate_mode: 'global',
          icon: '',
        })
        return { kind: 'added' as const, feed }
      }
      return { kind: 'candidates' as const, candidates: discovered }
    },
    onSuccess: result => {
      setError('')
      if (result.kind === 'added') {
        setUrl('')
        setCandidates([])
        setRecentAdded(prev => [result.feed.title || result.feed.url, ...prev.slice(0, 4)])
        invalidateRSS(queryClient)
      } else {
        setCandidates(result.candidates)
      }
    },
    onError: err => {
      setError(err instanceof Error ? err.message : String(err))
    },
  })

  const busy = discoverMutation.isPending || addMutation.isPending

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!url.trim() || busy) return
    setCandidates([])
    discoverMutation.mutate(url)
  }

  return (
    <div className="space-y-5">
      <SettingSection
        title={uiText('onboarding_feedAdd')}
        actions={
          <StatusBadge tone={activeFeeds.length > 0 ? 'active' : 'muted'}>
            {uiText('onboarding_feedAddedCount', { n: activeFeeds.length.toLocaleString(locale) })}
          </StatusBadge>
        }
      >
        <SettingCard divided={false} className="p-3.5 space-y-3">
          <form className="flex flex-wrap items-center gap-2" onSubmit={handleSubmit}>
            <Input
              type="url"
              className="flex-1 min-w-52"
              disabled={busy}
              value={url}
              placeholder={uiText('onboarding_feedUrlPlaceholder')}
              aria-label={uiText('onboarding_feedUrlPlaceholder')}
              onChange={event => setUrl(event.target.value)}
            />
            <Button type="submit" size="sm" disabled={busy || !url.trim()}>
              <AnimatedGlyph meaning="plus" />{uiText('onboarding_feedAdd')}
            </Button>
          </form>

          {error && <FieldError>{error}</FieldError>}

          {candidates.length > 0 && (
            <div className="space-y-2 rounded-md border border-border bg-muted/25 p-2.5">
              <p className="text-xs text-muted-foreground">{uiText('onboarding_feedCandidates')}</p>
              <div className="space-y-1.5">
                {candidates.map(candidate => (
                  <div key={candidate.url} className="flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{candidate.title || candidate.url}</p>
                      <p className="truncate text-muted-foreground">{candidate.url}</p>
                    </div>
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      disabled={busy}
                      onClick={() => addMutation.mutate({ url: candidate.url, title: candidate.title })}
                    >
                      {uiText('onboarding_feedAdd')}
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {recentAdded.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {recentAdded.map((name, idx) => (
                <StatusBadge key={`${name}-${idx}`} tone="active">{name}</StatusBadge>
              ))}
            </div>
          )}
        </SettingCard>
      </SettingSection>

      <TransferPanel mode="import-only" />
    </div>
  )
}
