import { useCallback, useSyncExternalStore } from 'react'
import type { Preferences } from './preferences'
import { native } from './native'
import { isDemoMode } from '@/demo/mode'

export function desktopPlatform() {
  if (isDemoMode()) return 'mac'
  return native.isMac() ? 'mac' : native.isWindows() ? 'windows' : native.isLinux() ? 'linux' : 'other'
}

export function effectiveMotion(preferences: Preferences, systemReduced: boolean): 'full' | 'subtle' | 'off' {
  if (preferences.animation === 'off') return 'off'
  if (preferences.animation === 'subtle' || (preferences.follow_system_reduce_motion && systemReduced)) return 'subtle'
  return 'full'
}

export function useMediaQuery(query: string) {
  const subscribe = useCallback((notify: () => void) => {
    const media = window.matchMedia?.(query)
    media?.addEventListener('change', notify)
    return () => media?.removeEventListener('change', notify)
  }, [query])
  const snapshot = useCallback(() => window.matchMedia?.(query).matches ?? false, [query])
  return useSyncExternalStore(subscribe, snapshot, () => false)
}
