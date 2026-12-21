import { useSyncExternalStore } from 'react'
import { scheduleSaveOverviewPreferences } from '@/features/categories/overview-prefs-sync'

const key = 'overview.autoTranslate'
function subscribe(update: () => void) {
  window.addEventListener(key, update)
  window.addEventListener('storage', update)
  return () => {
    window.removeEventListener(key, update)
    window.removeEventListener('storage', update)
  }
}

export function useOverviewTranslation() {
  return useSyncExternalStore(subscribe, () => localStorage.getItem(key) === 'true')
}

export function setOverviewTranslation(enabled: boolean) {
  localStorage.setItem(key, String(enabled))
  window.dispatchEvent(new Event(key))
  scheduleSaveOverviewPreferences()
}
