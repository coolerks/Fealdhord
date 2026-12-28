import { useUI } from '@/i18n'
import { useQuery } from '@tanstack/react-query'
import { Check } from 'lucide-react'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { FieldLabel } from '@/components/ui/field'
import { TabsTrigger } from '@/components/ui/tabs'
import { SettingCard, SettingRow, SettingSection } from '@/features/settings/settings-primitives'
import { THEME_LIST_QUERY_KEY } from '@/features/themes/ThemeRuntime'
import { MiniThemeSwatch } from '@/features/themes/ThemeSettingsSection'
import { useMediaQuery } from '@/lib/environment'
import { themesAPI, type ThemeSummary } from '@/lib/themes'
import { useWorkspace } from '@/stores/workspace'

export function OnboardingAppearanceStep() {
  const uiText = useUI()
  const preferences = useWorkspace(state => state.preferences)
  const patch = useWorkspace(state => state.patch)
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)')
  const themesQuery = useQuery({ queryKey: THEME_LIST_QUERY_KEY, queryFn: themesAPI.list, staleTime: 60_000 })

  if (!preferences) return null

  const appearance = preferences.theme
  const resolvedDark = appearance === 'dark' || (appearance === 'system' && systemDark)
  const activeThemeId = resolvedDark ? (preferences.dark_theme_id || 'default') : (preferences.light_theme_id || 'default')
  const themes: ThemeSummary[] = themesQuery.data ?? []

  function selectTheme(item: ThemeSummary) {
    const id = item.manifest.id
    if (item.hasLight && !item.hasDark) {
      patch({ light_theme_id: id, ...(appearance === 'dark' ? { theme: 'light' } : {}) })
    } else if (item.hasDark && !item.hasLight) {
      patch({ dark_theme_id: id, ...(appearance === 'light' ? { theme: 'dark' } : {}) })
    } else {
      patch({ light_theme_id: id, dark_theme_id: id })
    }
  }

  return (
    <div className="space-y-5">
      <SettingCard>
        <SettingRow>
          <FieldLabel id="onboarding-appearance-mode" className="font-normal">{uiText('onboarding_appearanceMode')}</FieldLabel>
          <ChoiceTabs
            aria-labelledby="onboarding-appearance-mode"
            value={appearance}
            onValueChange={value => patch({ theme: value })}
          >
            <TabsTrigger value="system"><AnimatedGlyph meaning="settings" />{uiText('system')}</TabsTrigger>
            <TabsTrigger value="light"><AnimatedGlyph meaning="sun" />{uiText('look_light')}</TabsTrigger>
            <TabsTrigger value="dark"><AnimatedGlyph meaning="moon" />{uiText('look_dark')}</TabsTrigger>
          </ChoiceTabs>
        </SettingRow>
      </SettingCard>

      <SettingSection title={uiText('onboarding_appearanceTheme')}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {themes.map(item => {
            const palette = resolvedDark
              ? (item.manifest.preview?.dark ?? item.manifest.preview?.light)
              : (item.manifest.preview?.light ?? item.manifest.preview?.dark)
            const selected = item.manifest.id === activeThemeId
            return (
              <button
                key={item.manifest.id}
                type="button"
                aria-pressed={selected}
                onClick={() => selectTheme(item)}
                className={`group flex flex-col overflow-hidden rounded-lg border text-left transition-colors ${selected ? 'border-primary ring-2 ring-primary/25' : 'border-border hover:border-foreground/30'}`}
              >
                <div className="relative h-20 w-full">
                  {palette && <MiniThemeSwatch palette={palette} />}
                  {selected && (
                    <span className="absolute right-1.5 top-1.5 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xs">
                      <Check className="size-3" />
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between gap-1 bg-card px-2.5 py-1.5">
                  <span className="truncate text-xs font-medium">{item.manifest.name}</span>
                </div>
              </button>
            )
          })}
        </div>
      </SettingSection>
    </div>
  )
}
