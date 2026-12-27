import { useLocale, useUI } from '@/i18n'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { TabsTrigger } from '@/components/ui/tabs'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { FieldError, FieldLabel } from '@/components/ui/field'
import { Switch } from '@/components/ui/switch'
import { notify } from '@/lib/notifications'
import { rssAPI } from '@/lib/rss-api'
import { useWorkspace } from '@/stores/workspace'
import { SettingCard, SettingRow, SettingSection } from './settings-primitives'

const cacheSizeQueryKey = ['media', 'cache-size'] as const

function formatCacheSize(bytes: number, locale: string): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit++
  }
  return unit === 0 ? `${Math.round(value)} B` : `${value.toLocaleString(locale, { minimumFractionDigits: value >= 100 ? 0 : 1, maximumFractionDigits: value >= 100 ? 0 : 1 })} ${units[unit]}`
}

export function MediaPreferences() {
  const uiText = useUI()
  const locale = useLocale()
  const client = useQueryClient()
  const preferences = useWorkspace(state => state.preferences)!
  const patch = useWorkspace(state => state.patch)
  const cacheSize = useQuery({
    queryKey: cacheSizeQueryKey,
    queryFn: rssAPI.cacheSize,
    staleTime: 0,
    refetchOnMount: 'always',
    retry: false,
  })
  const clearCache = useMutation({
    mutationFn: async () => {
      await rssAPI.clearCache()
      void notify(uiText('feedPrefs_cleared'))
    },
    onSuccess: () => {
      client.setQueryData(cacheSizeQueryKey, 0)
      void client.invalidateQueries({ queryKey: cacheSizeQueryKey })
    },
  })

  return (
    <SettingSection title={uiText('feedPrefs_media')}>
      <SettingCard>
        <SettingRow>
          <FieldLabel id="remote-images-label" className="font-normal">{uiText('feedPrefs_remote')}</FieldLabel>
          <ChoiceTabs
            aria-labelledby="remote-images-label"
            value={preferences.remote_images}
            onValueChange={value => { if (value) patch({ remote_images: value }) }}
          >
            {([['always', uiText('feedPrefs_always'), 'check'], ['subscriptions', uiText('feedPrefs_active'), 'radio-tower'], ['never', uiText('feedPrefs_never'), 'x']] as const).map(([value, label, icon]) => (
              <TabsTrigger key={value} value={value}>
                <AnimatedGlyph meaning={icon} />{label}
              </TabsTrigger>
            ))}
          </ChoiceTabs>
        </SettingRow>
        <SettingRow>
          <FieldLabel htmlFor="web-image-fallback" className="font-normal">{uiText('feedPrefs_cover')}</FieldLabel>
          <Switch
            id="web-image-fallback"
            checked={preferences.web_image_fallback}
            onCheckedChange={value => patch({ web_image_fallback: value })}
          />
        </SettingRow>
        <SettingRow>
          <FieldLabel htmlFor="media-cache" className="font-normal">{uiText('feedPrefs_disk')}</FieldLabel>
          <Switch
            id="media-cache"
            checked={preferences.media_cache_enabled}
            onCheckedChange={value => {
              patch({ media_cache_enabled: value })
              if (!value) {
                client.setQueryData(cacheSizeQueryKey, 0)
                void client.invalidateQueries({ queryKey: cacheSizeQueryKey })
              }
            }}
          />
        </SettingRow>
        <SettingRow>
          <div className="flex items-baseline gap-2">
            <span className="text-sm">{uiText('feedPrefs_cached')}</span>
            <span className="text-xs tabular-nums text-muted-foreground" role="status" aria-live="polite">
              {cacheSize.isFetching ? uiText('feedPrefs_calculating') : cacheSize.isError ? uiText('feedPrefs_failed') : formatCacheSize(cacheSize.data ?? 0, locale)}
            </span>
          </div>
          <Button
            size="sm"
            variant="outline"
            disabled={clearCache.isPending}
            onClick={() => clearCache.mutate()}
          >
            {clearCache.isPending ? uiText('feedPrefs_clearing') : uiText('feedPrefs_clear')}
          </Button>
        </SettingRow>
      </SettingCard>
      {clearCache.error && <FieldError>{clearCache.error instanceof Error ? clearCache.error.message : uiText('feedPrefs_clearError')}</FieldError>}
    </SettingSection>
  )
}
