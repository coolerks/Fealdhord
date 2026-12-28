import { choose, languageOptions, useLanguage, useLocale, useUI } from '@/i18n'
import { webMode } from '@/lib/access'
import { Check } from 'lucide-react'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { FieldLabel } from '@/components/ui/field'
import { Switch } from '@/components/ui/switch'
import { SettingCard, SettingRow } from '@/features/settings/settings-primitives'
import appIcon from '../../../../build/appicon.png'

export function OnboardingWelcomeStep({ onOpenRestore }: { onOpenRestore: () => void }) {
  const uiText = useUI()
  const language = useLanguage()
  const locale = useLocale()
  const isSystem = language === 'system'

  return (
    <div className="mx-auto flex min-h-full max-w-xl flex-col justify-center gap-5 py-2">
      <div className="flex flex-col items-center gap-2.5 text-center">
        <img src={appIcon} alt="" className="size-14 rounded-2xl shadow-sm" />
        <h3 className="text-xl font-semibold tracking-[-0.02em]">{uiText('onboarding_welcomeHeading')}</h3>
      </div>

      <SettingCard>
        <SettingRow className="py-2.5">
          <div className="flex items-center gap-2">
            <AnimatedGlyph meaning="languages" className="size-4 shrink-0 text-muted-foreground [&_svg]:size-4" />
            <span className="text-[13px] font-medium">{uiText('language')}</span>
          </div>
          <div className="flex items-center gap-2">
            <FieldLabel htmlFor="ob-lang-system" className="text-xs font-normal text-muted-foreground">
              {uiText('system')}
            </FieldLabel>
            <Switch
              id="ob-lang-system"
              checked={isSystem}
              onCheckedChange={checked => choose(checked ? 'system' : locale)}
            />
          </div>
        </SettingRow>

        <div
          role="group"
          aria-label={uiText('language')}
          className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-5"
        >
          {languageOptions.map(option => {
            const active = isSystem ? option.value === locale : language === option.value
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => choose(option.value)}
                className={`flex items-center justify-center gap-1 rounded-lg border px-2 py-2 text-xs transition-colors ${
                  active
                    ? 'border-foreground/20 bg-accent font-medium text-foreground shadow-2xs'
                    : 'border-border/75 bg-background/60 text-muted-foreground hover:border-foreground/25 hover:bg-muted/50 hover:text-foreground'
                }`}
              >
                {active && <Check className="size-3 shrink-0" />}
                <span className="truncate">{option.label}</span>
              </button>
            )
          })}
        </div>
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
