import { useUI } from '@/i18n'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { SettingCard } from '@/features/settings/settings-primitives'
import { desktopPlatform } from '@/lib/environment'

export function OnboardingFinishStep() {
  const uiText = useUI()
  const shortcut = desktopPlatform() === 'mac' ? '⌘K' : 'Ctrl+K'

  const highlights = [
    {
      icon: 'sparkles' as const,
      title: uiText('onboarding_finishTodayTitle'),
      description: uiText('onboarding_finishTodayDesc'),
    },
    {
      icon: 'search' as const,
      title: uiText('onboarding_finishPaletteTitle'),
      description: uiText('onboarding_finishPaletteDesc', { shortcut }),
    },
    {
      icon: 'book-text' as const,
      title: uiText('onboarding_finishReaderTitle'),
      description: uiText('onboarding_finishReaderDesc'),
    },
  ]

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col justify-center gap-5 py-4">
      <div className="text-center">
        <h3 className="text-xl font-semibold tracking-[-0.02em]">{uiText('onboarding_finishHeading')}</h3>
      </div>

      <div className="space-y-2.5">
        {highlights.map(item => (
          <SettingCard key={item.title} divided={false} className="flex items-start gap-3 px-4 py-3.5">
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
              <AnimatedGlyph meaning={item.icon} className="size-4 [&_svg]:size-4" />
            </span>
            <div className="min-w-0 space-y-0.5">
              <p className="text-[13px] font-medium">{item.title}</p>
              <p className="text-xs leading-relaxed text-muted-foreground">{item.description}</p>
            </div>
          </SettingCard>
        ))}
      </div>
    </div>
  )
}
