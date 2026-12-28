import { choose, languageOptions, useLanguage, useUI } from '@/i18n'
import { webMode } from '@/lib/access'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { FieldLabel } from '@/components/ui/field'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { SettingCard, SettingRow } from '@/features/settings/settings-primitives'
import appIcon from '../../../../build/appicon.png'

export function OnboardingWelcomeStep({ onOpenRestore }: { onOpenRestore: () => void }) {
  const uiText = useUI()
  const language = useLanguage()

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col justify-center gap-6 py-4">
      <div className="flex flex-col items-center gap-3 text-center">
        <img src={appIcon} alt="" className="size-16 rounded-2xl shadow-sm" />
        <h3 className="text-xl font-semibold tracking-[-0.02em]">{uiText('onboarding_welcomeHeading')}</h3>
      </div>

      <SettingCard>
        <SettingRow>
          <FieldLabel htmlFor="onboarding-language" className="font-normal">{uiText('language')}</FieldLabel>
          <SearchableSelect
            id="onboarding-language"
            label={uiText('language')}
            className="min-w-48"
            value={language}
            options={[{ value: 'system', label: uiText('system'), keywords: ['system', 'auto', '跟随系统'] }, ...languageOptions]}
            onValueChange={choose}
          />
        </SettingRow>
      </SettingCard>

      {!webMode && (
        <SettingCard>
          <SettingRow>
            <div className="flex min-w-0 items-center gap-2.5">
              <AnimatedGlyph meaning="cloud-backup" className="size-4 shrink-0 text-muted-foreground [&_svg]:size-4" />
              <span className="text-[13px]">{uiText('onboarding_restoreTitle')}</span>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={onOpenRestore}>
              {uiText('onboarding_restoreAction')}
            </Button>
          </SettingRow>
        </SettingCard>
      )}
    </div>
  )
}
