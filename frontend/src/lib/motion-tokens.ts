import { useSyncExternalStore } from 'react'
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
/** Tab 滑块与选中框：高刚度克制阻尼，干脆落位且几乎无过冲 */
export const SPRING_INDICATOR = { type: 'spring' as const, stiffness: 500, damping: 38, mass: 0.8 }
/** 手风琴、折叠卡片与错误提示条：平滑撑开可中断 */
export const SPRING_COLLAPSE = { type: 'spring' as const, stiffness: 420, damping: 36, mass: 0.9 }
/** 浮动操作条、Toast 与卡片微动：柔和有分量 */
export const SPRING_GENTLE = { type: 'spring' as const, stiffness: 320, damping: 30, mass: 0.9 }

export const SHIFT_SM = 4
export const SHIFT_MD = 8

export function readMotionMode(): MotionMode {
  if (typeof document === 'undefined') return 'full'
  const raw = document.documentElement.dataset.motion
  if (raw === 'off' || raw === 'subtle' || raw === 'full') return raw
  return 'full'
}

export function getScrollBehavior(): ScrollBehavior {
  return readMotionMode() === 'off' ? 'instant' : 'smooth'
}

const motionListeners = new Set<() => void>()
let motionObserver: MutationObserver | null = null

function subscribeMotionMode(listener: () => void): () => void {
  motionListeners.add(listener)
  if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined' && !motionObserver) {
    motionObserver = new MutationObserver(() => {
      motionListeners.forEach(fn => fn())
    })
    motionObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] })
  }
  return () => {
    motionListeners.delete(listener)
    if (motionListeners.size === 0 && motionObserver) {
      motionObserver.disconnect()
      motionObserver = null
    }
  }
}

export function useMotionMode(): MotionMode {
  return useSyncExternalStore(subscribeMotionMode, readMotionMode, () => 'full')
}

export function durationMs(mode: MotionMode, fullMs: number, exit = false): number {
  if (mode === 'off') return 0
  if (mode === 'subtle') return Math.min(DURATION_SUBTLE, exit ? Math.round(DURATION_SUBTLE * EXIT_RATIO) : DURATION_SUBTLE)
  return exit ? Math.round(fullMs * EXIT_RATIO) : fullMs
}

export function durationSec(mode: MotionMode, fullMs: number, exit = false): number {
  return durationMs(mode, fullMs, exit) / 1000
}
