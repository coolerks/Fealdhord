import { createContext, useContext, type ReactNode } from 'react'

export interface SettingsHeaderOverride {
  leading?: ReactNode
  trailing?: ReactNode
}

interface SettingsHeaderContextValue {
  hasToolbar: boolean
  setHeader: (override: SettingsHeaderOverride | null) => void
}

export const SettingsHeaderContext = createContext<SettingsHeaderContextValue>({
  hasToolbar: false,
  setHeader: () => {},
})

export function useSettingsHeader() {
  return useContext(SettingsHeaderContext)
}
