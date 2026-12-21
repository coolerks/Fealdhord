import type { Layout } from './BriefLayout'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { scheduleSaveOverviewPreferences } from './overview-prefs-sync'

export type Landing = 'overview' | 'articles'
export type Goal = { text: string; status: 'active' | 'paused' | 'done' }
export type Cover = 'article' | 'builtin'
export type Defaults = {
  layout?: Layout
  enabled: boolean
  hours: number
  notify: boolean
  cover: Cover
  feedLanding: Landing
  feedEnabled: boolean
}
export const defaults: Defaults = {
  enabled: true,
  hours: 0,
  notify: false,
  cover: 'article',
  feedLanding: 'articles',
  feedEnabled: true,
}
export type Tracking = {
  layout?: Layout
  cover?: Cover | 'inherit'
  enabled: boolean | 'inherit'
  landing: Landing | 'inherit'
  direction: string
  hours: number | 'inherit'
  notify: boolean | 'inherit'
  goals: Goal[]
}

export const newTracking: Tracking = {
  enabled: 'inherit',
  landing: 'inherit',
  direction: '',
  hours: 'inherit',
  notify: 'inherit',
  cover: 'inherit',
  goals: [],
}

export function landingFor(config: Tracking | undefined, global: Landing): Landing {
  if (!config?.enabled) return 'articles'
  return config.landing === 'inherit' ? global : config.landing
}

export function effective(config: Tracking = newTracking, global: Defaults = defaults, feed = false) {
  return {
    ...config,
    enabled: config.enabled === 'inherit' ? (feed ? global.feedEnabled : global.enabled) : config.enabled,
    hours: config.hours === 'inherit' ? global.hours : config.hours,
    notify: config.notify === 'inherit' ? global.notify : config.notify,
    cover: !config.cover || config.cover === 'inherit' ? global.cover : config.cover,
  }
}

type TrackingState = {
  global: Defaults
  update: (patch: Partial<Defaults>) => void
  landing: Landing
  entries: Record<string, Tracking>
  setLanding: (value: Landing) => void
  save: (id: string, config?: Tracking) => void
}

export const useTracking = create<TrackingState>()(
  persist(
    (set) => ({
      global: defaults,
      update: (patch) =>
        set((state) => {
          queueMicrotask(scheduleSaveOverviewPreferences)
          return { global: { ...state.global, ...patch } }
        }),
      landing: 'overview',
      entries: {},
      setLanding: (landing) => {
        set({ landing })
        queueMicrotask(scheduleSaveOverviewPreferences)
      },
      save: (id, config) =>
        set((state) => {
          queueMicrotask(scheduleSaveOverviewPreferences)
          const entries = { ...state.entries }
          if (config) entries[id] = config
          else {
            delete entries[id]
            for (const range of [
              'smart',
              'unread',
              'latest:20',
              'latest:40',
              '1',
              '3',
              '7',
              '30',
              '90',
              'last',
              'custom',
            ]) {
              localStorage.removeItem('overview.v1.' + id + '.' + range)
            }
            localStorage.removeItem('overview.visit.' + id)
            localStorage.removeItem('overview.range.' + id)
          }
          if (!config || config.hours !== state.entries[id]?.hours) {
            for (const range of ['smart', 'unread', 'latest:20', 'latest:40', '1', '3', '7', '30', '90']) {
              sessionStorage.removeItem('overview.v1.' + id + '.' + range)
            }
          }
          return { entries }
        }),
    }),
    { name: 'fealdhord.category-tracking.v1' },
  ),
)
