import { useCallback, useSyncExternalStore } from 'react'
import type { Preferences } from './preferences'
import { native } from './native'
import { isDemoMode } from '@/demo/mode'

export function desktopPlatform() {
  if (isDemoMode()) return 'mac'
  return native.isMac() ? 'mac' : native.isWindows() ? 'windows' : native.isLinux() ? 'linux' : 'other'
}

export function revealInFileManagerKey() {
  const platform = desktopPlatform()
  if (platform === 'mac') return 'common_reveal_mac' as const
  if (platform === 'windows') return 'common_reveal_windows' as const
  return 'common_reveal' as const
}

export function revealInFileManagerErrorKey() {
  const platform = desktopPlatform()
  if (platform === 'mac') return 'files_reveal_mac' as const
  if (platform === 'windows') return 'files_reveal_windows' as const
  return 'files_reveal' as const
}

export function revealNamedInFileManagerKey() {
  const platform = desktopPlatform()
  if (platform === 'mac') return 'inlineChat_show_mac' as const
  if (platform === 'windows') return 'inlineChat_show_windows' as const
  return 'inlineChat_show' as const
}

export function credentialStoreNameKey() {
  const platform = desktopPlatform()
  if (platform === 'mac') return 'market_secretStore_mac' as const
  if (platform === 'windows') return 'market_secretStore_windows' as const
  if (platform === 'linux') return 'market_secretStore_linux' as const
  return 'market_secretStore_other' as const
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
