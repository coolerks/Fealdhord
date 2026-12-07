import { DURATION_NORMAL, EASE_STANDARD_CSS, durationMs, type MotionMode } from './motion-tokens'

export function animateWorkspaceEntry(
  surfaces: (Element | null | undefined)[],
  mode: MotionMode,
  offset: number,
) {
  if (mode === 'off') return

  const animations = surfaces.map(surface => surface?.animate?.([
    { opacity: 0, ...(mode === 'full' && { translate: `0 ${offset}px` }) },
    { opacity: 1, ...(mode === 'full' && { translate: '0 0' }) },
  ], { duration: durationMs(mode, DURATION_NORMAL), easing: EASE_STANDARD_CSS }))

  return () => animations.forEach(animation => animation?.cancel())
}
