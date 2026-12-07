import type { effectiveMotion } from './environment'

export type MotionMode = ReturnType<typeof effectiveMotion>

export const DURATION_INSTANT = 90
export const DURATION_FAST = 150
export const DURATION_NORMAL = 220
export const DURATION_PANEL = 280
export const DURATION_SUBTLE = 100
export const EXIT_RATIO = 0.65

export const DURATION_FAST_EXIT = 100
export const DURATION_NORMAL_EXIT = 140
export const DURATION_PANEL_EXIT = 180

export const EASE_STANDARD = [0.22, 1, 0.36, 1] as const
export const EASE_EXIT = [0.4, 0, 1, 1] as const
export const EASE_MOVE = [0.65, 0, 0.35, 1] as const

export const EASE_STANDARD_CSS = 'cubic-bezier(.22,1,.36,1)'
export const EASE_EXIT_CSS = 'cubic-bezier(.4,0,1,1)'
export const EASE_MOVE_CSS = 'cubic-bezier(.65,0,.35,1)'

export const SPRING_SNAPPY = { type: 'spring' as const, stiffness: 420, damping: 35 }
export const SPRING_POP = { type: 'spring' as const, stiffness: 460, damping: 28 }

export const SHIFT_SM = 4
export const SHIFT_MD = 8

export function readMotionMode(): MotionMode {
  if (typeof document === 'undefined') return 'full'
  const raw = document.documentElement.dataset.motion
  if (raw === 'off' || raw === 'subtle' || raw === 'full') return raw
  return 'full'
}

export function durationMs(mode: MotionMode, fullMs: number, exit = false): number {
  if (mode === 'off') return 0
  if (mode === 'subtle') return Math.min(DURATION_SUBTLE, exit ? Math.round(DURATION_SUBTLE * EXIT_RATIO) : DURATION_SUBTLE)
  return exit ? Math.round(fullMs * EXIT_RATIO) : fullMs
}

export function durationSec(mode: MotionMode, fullMs: number, exit = false): number {
  return durationMs(mode, fullMs, exit) / 1000
}
