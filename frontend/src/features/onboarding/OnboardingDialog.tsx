import { useUI } from '@/i18n'
import { useState } from 'react'
import { ArrowLeft, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ConfirmDialog } from '@/features/settings/settings-primitives'
import { NetworkProxySettings } from '@/features/settings/NetworkProxySettings'
import { useWorkspace } from '@/stores/workspace'
import appIcon from '../../../../build/appicon.png'
import { OnboardingWelcomeStep } from './OnboardingWelcomeStep'
import { OnboardingRestoreView } from './OnboardingRestoreView'
import { OnboardingAppearanceStep } from './OnboardingAppearanceStep'
import { OnboardingReadingStep } from './OnboardingReadingStep'
import { OnboardingFeedsStep } from './OnboardingFeedsStep'
import { OnboardingAITranslationStep } from './OnboardingAITranslationStep'
import { OnboardingFinishStep } from './OnboardingFinishStep'
import { launchOnboardingCelebration } from './confetti'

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
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false)
  const [manualTranslationLang, setManualTranslationLang] = useState(false)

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
    setConfirmCloseOpen(false)
    setManualTranslationLang(false)
    closeOnboarding()
    if (applyStartupScope) {
      launchOnboardingCelebration({
        title: uiText('onboarding_welcomeHeading'),
        iconSrc: appIcon,
      })
    }
  }

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={nextOpen => {
          if (!nextOpen) setConfirmCloseOpen(true)
        }}
      >
        <DialogContent
          className="flex h-[min(84dvh,38rem)] max-h-[84dvh] w-[min(94vw,52rem)] max-w-[min(94vw,52rem)] sm:max-w-[52rem] flex-row gap-0 overflow-hidden p-0 shadow-2xl"
          onPointerDownOutside={event => event.preventDefault()}
          onInteractOutside={event => event.preventDefault()}
        >
          {/* 左侧步骤导航栏 */}
          <aside className="hidden w-54 shrink-0 flex-col border-r border-border/70 bg-muted/35 sm:flex">
            <div className="flex items-center gap-2.5 px-5 pt-5 pb-4">
              <img src={appIcon} alt="" className="size-7 rounded-lg shadow-xs" />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold leading-tight">{uiText('onboarding_title')}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                  {uiText('onboarding_stepProgress', { current: step + 1, total: totalSteps })}
                </p>
              </div>
            </div>

            <nav aria-label={uiText('onboarding_title')} className="flex-1 space-y-1 px-3 py-1">
              {STEP_KEYS.map((key, idx) => {
                const active = !restoreMode && idx === step
                const completed = !restoreMode && idx < step
                return (
                  <button
                    key={key}
                    type="button"
                    aria-current={active ? 'step' : undefined}
                    onClick={() => {
                      setRestoreMode(false)
                      setStep(idx)
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors ${
                      active
                        ? 'bg-background font-medium text-foreground shadow-xs ring-1 ring-border/70'
                        : completed
                          ? 'text-foreground/80 hover:bg-muted/70'
                          : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground'
                    }`}
                  >
                    <span
                      className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-medium tabular-nums transition-colors ${
                        active
                          ? 'bg-primary text-primary-foreground'
                          : completed
                            ? 'bg-primary/15 text-primary'
                            : 'bg-muted-foreground/15 text-muted-foreground'
                      }`}
                    >
                      {completed ? <Check className="size-3" /> : idx + 1}
                    </span>
                    <span className="truncate">{uiText(key)}</span>
                  </button>
                )
              })}
            </nav>
          </aside>

          {/* 右侧主画布 */}
          <div className="flex min-w-0 flex-1 flex-col bg-popover">
            <DialogHeader className="shrink-0 border-b border-border/70 px-7 py-4 pr-12">
              <div className="flex items-center gap-2">
                {restoreMode && (
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    className="-ml-2 size-7"
                    aria-label={uiText('onboarding_backWelcome')}
                    title={uiText('onboarding_backWelcome')}
                    onClick={() => setRestoreMode(false)}
                  >
                    <ArrowLeft className="size-4" />
                  </Button>
                )}
                <DialogTitle className="text-[15px] font-semibold tracking-[-0.01em]">
                  {restoreMode ? uiText('onboarding_restoreAction') : uiText(STEP_KEYS[step])}
                </DialogTitle>
              </div>
            </DialogHeader>

            <div className="min-h-0 flex-1 overflow-y-auto px-7 py-6">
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
                <OnboardingAITranslationStep
                  isInitialRun={isInitialRun}
                  manualTargetLang={manualTranslationLang}
                  onManualTargetLang={() => setManualTranslationLang(true)}
                  onOpenProxy={() => setProxyOpen(true)}
                />
              ) : (
                <OnboardingFinishStep />
              )}
            </div>

            <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border/70 bg-muted/20 px-7 py-3.5">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="text-muted-foreground hover:text-foreground"
                onClick={() => setConfirmCloseOpen(true)}
              >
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
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={proxyOpen} onOpenChange={setProxyOpen}>
        <DialogContent className="w-[min(92vw,36rem)] sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{uiText('onboarding_proxyTitle')}</DialogTitle>
          </DialogHeader>
          <DialogBody className="max-h-[70vh] overflow-y-auto">
            <NetworkProxySettings />
          </DialogBody>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmCloseOpen}
        title={uiText('onboarding_closeConfirmTitle')}
        description={uiText('onboarding_closeConfirmDesc')}
        confirmLabel={uiText('onboarding_closeConfirmAction')}
        onOpenChange={setConfirmCloseOpen}
        onConfirm={() => finishAndClose(false)}
      />
    </>
  )
}
