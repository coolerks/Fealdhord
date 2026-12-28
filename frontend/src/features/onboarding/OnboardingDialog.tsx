import { useUI } from '@/i18n'
import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { NetworkProxySettings } from '@/features/settings/NetworkProxySettings'
import { useWorkspace } from '@/stores/workspace'
import { OnboardingWelcomeStep } from './OnboardingWelcomeStep'
import { OnboardingRestoreView } from './OnboardingRestoreView'
import { OnboardingAppearanceStep } from './OnboardingAppearanceStep'
import { OnboardingReadingStep } from './OnboardingReadingStep'
import { OnboardingFeedsStep } from './OnboardingFeedsStep'
import { OnboardingAITranslationStep } from './OnboardingAITranslationStep'
import { OnboardingFinishStep } from './OnboardingFinishStep'

const STEP_KEYS = [
  'onboarding_stepWelcome',
  'onboarding_stepAppearance',
  'onboarding_stepReading',
  'onboarding_stepFeeds',
  'onboarding_stepAI',
  'onboarding_stepFinish',
] as const

export function OnboardingDialog() {
  const uiText = useUI()
  const open = useWorkspace(state => state.onboardingOpen)
  const closeOnboarding = useWorkspace(state => state.closeOnboarding)
  const preferences = useWorkspace(state => state.preferences)
  const patch = useWorkspace(state => state.patch)
  const selectScope = useWorkspace(state => state.selectScope)

  const [step, setStep] = useState(0)
  const [restoreMode, setRestoreMode] = useState(false)
  const [proxyOpen, setProxyOpen] = useState(false)

  const totalSteps = STEP_KEYS.length
  const isFirst = step === 0
  const isLast = step === totalSteps - 1
  const isInitialRun = preferences ? !preferences.onboarding_completed : false

  function finishAndClose(applyStartupScope: boolean) {
    if (preferences && !preferences.onboarding_completed) {
      patch({ onboarding_completed: true })
    }
    if (applyStartupScope && preferences?.default_startup_scope) {
      selectScope(preferences.default_startup_scope)
    }
    setStep(0)
    setRestoreMode(false)
    setProxyOpen(false)
    closeOnboarding()
  }

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={nextOpen => {
          if (!nextOpen) finishAndClose(false)
        }}
      >
        <DialogContent className="flex h-[min(86vh,43rem)] w-[min(94vw,48rem)] max-w-3xl flex-col gap-0 overflow-hidden p-0">
          <DialogHeader className="shrink-0 border-b border-border px-6 py-4">
            <div className="flex items-center justify-between gap-3 pr-7">
              <div className="flex items-center gap-2">
                {restoreMode && (
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    onClick={() => setRestoreMode(false)}
                  >
                    <ArrowLeft className="size-3.5" />
                    {uiText('onboarding_backWelcome')}
                  </Button>
                )}
                <DialogTitle className="text-base">
                  {restoreMode ? uiText('onboarding_restoreAction') : uiText('onboarding_title')}
                </DialogTitle>
              </div>
              {!restoreMode && (
                <span className="text-xs text-muted-foreground tabular-nums">
                  {uiText('onboarding_stepProgress', { current: step + 1, total: totalSteps })}
                </span>
              )}
            </div>

            {!restoreMode && (
              <nav aria-label={uiText('onboarding_title')} className="mt-3 flex items-center gap-1.5 overflow-x-auto">
                {STEP_KEYS.map((key, idx) => {
                  const active = idx === step
                  const completed = idx < step
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-current={active ? 'step' : undefined}
                      onClick={() => setStep(idx)}
                      className={`flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs transition-colors ${
                        active
                          ? 'bg-primary/10 font-medium text-primary'
                          : completed
                            ? 'text-foreground/80 hover:bg-muted'
                            : 'text-muted-foreground hover:bg-muted'
                      }`}
                    >
                      <span
                        className={`flex size-4 items-center justify-center rounded-full text-[10px] tabular-nums ${
                          active
                            ? 'bg-primary text-primary-foreground'
                            : completed
                              ? 'bg-foreground/15 text-foreground'
                              : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span>{uiText(key)}</span>
                    </button>
                  )
                })}
              </nav>
            )}
          </DialogHeader>

          <DialogBody className="flex-1 overflow-y-auto px-6 py-5">
            {restoreMode ? (
              <OnboardingRestoreView onOpenProxy={() => setProxyOpen(true)} />
            ) : step === 0 ? (
              <OnboardingWelcomeStep onOpenRestore={() => setRestoreMode(true)} />
            ) : step === 1 ? (
              <OnboardingAppearanceStep />
            ) : step === 2 ? (
              <OnboardingReadingStep />
            ) : step === 3 ? (
              <OnboardingFeedsStep />
            ) : step === 4 ? (
              <OnboardingAITranslationStep onOpenProxy={() => setProxyOpen(true)} />
            ) : (
              <OnboardingFinishStep />
            )}
          </DialogBody>

          <DialogFooter className="shrink-0 flex-row items-center justify-between border-t border-border px-6 py-3.5 sm:justify-between">
            <Button type="button" size="sm" variant="ghost" onClick={() => finishAndClose(false)}>
              {isInitialRun ? uiText('onboarding_skip') : uiText('common_close')}
            </Button>

            {!restoreMode && (
              <div className="flex items-center gap-2">
                {!isFirst && (
                  <Button type="button" size="sm" variant="outline" onClick={() => setStep(s => Math.max(0, s - 1))}>
                    {uiText('onboarding_prev')}
                  </Button>
                )}
                {isLast ? (
                  <Button type="button" size="sm" onClick={() => finishAndClose(true)}>
                    {uiText('onboarding_finish')}
                  </Button>
                ) : (
                  <Button type="button" size="sm" onClick={() => setStep(s => Math.min(totalSteps - 1, s + 1))}>
                    {uiText('onboarding_next')}
                  </Button>
                )}
              </div>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={proxyOpen} onOpenChange={setProxyOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{uiText('onboarding_proxyTitle')}</DialogTitle>
          </DialogHeader>
          <DialogBody className="max-h-[70vh] overflow-y-auto">
            <NetworkProxySettings />
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  )
}
