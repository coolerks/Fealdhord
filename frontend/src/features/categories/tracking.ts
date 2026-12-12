import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Landing = 'overview' | 'articles'
export type Goal = { text: string; status: 'active' | 'paused' | 'done' }
export type Tracking = {
  enabled: boolean
  landing: Landing | 'inherit'
  direction: string
  hours: number
  notify: boolean
  goals: Goal[]
}

export const newTracking: Tracking = {
  enabled: true, landing: 'inherit', direction: '', hours: 0, notify: false, goals: [],
}

export function landingFor(config: Tracking | undefined, global: Landing): Landing {
  if (!config?.enabled) return 'articles'
  return config.landing === 'inherit' ? global : config.landing
}

type TrackingState = {
  landing: Landing
  entries: Record<string, Tracking>
  setLanding: (value: Landing) => void
  save: (id: string, config?: Tracking) => void
}

export const useTracking = create<TrackingState>()(persist(set => ({
  landing: 'overview',
  entries: {},
  setLanding: landing => set({ landing }),
  save: (id, config) => set(state => {
    const entries = { ...state.entries }
    if (config) entries[id] = config
    else {
      delete entries[id]
      for (const range of ['1', '3', '7', '30', 'last', 'custom']) {
        localStorage.removeItem('overview.v1.' + id + '.' + range)
      }
      localStorage.removeItem('overview.visit.' + id)
    }
    if (!config || config.hours !== state.entries[id]?.hours) sessionStorage.removeItem('overview.v1.' + id + '.7')
    return { entries }
  }),
}), { name: 'fealdhord.category-tracking.v1' }))
