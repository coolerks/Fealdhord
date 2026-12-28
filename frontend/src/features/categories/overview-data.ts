import { translateUI } from '@/i18n'
import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from '@/components/ui/toast-manager'
import type { CategoryInfo } from '@/lib/navigation-api'
import { Overview } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articlesummary/service'
import type { OverviewResult } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articlesummary/models'
import { effective, newTracking, useTracking, type Tracking } from './tracking'
import { scheduleSaveOverviewPreferences } from './overview-prefs-sync'

export type Topic = Pick<CategoryInfo, 'id' | 'name' | 'description' | 'revision'>
const hour = 3600000
export const defaultOverviewRange = 'smart'
export const overviewCacheSlots = [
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
] as const
const persistentRanges = new Set(['smart', 'unread', 'latest:20', 'latest:40', '1', '3', '7', '30', '90'])
export type Snapshot = OverviewResult & { updated: number; checked: number; context: string; added?: number }
export const overviewKey = (id: string) => ['category-overview', id]
const pending = new Map<string, Promise<Snapshot>>()

export function cacheSlot(range: string) {
  if (range.startsWith('last:')) return 'last'
  if (range.includes('/')) return 'custom'
  return range
}

export function savedOverviewRange(id: string) {
  try {
    const value = localStorage.getItem('overview.range.' + id)
    if (value && persistentRanges.has(value)) return value
  } catch {
    // 忽略存储读取异常并回退默认范围
  }
  return defaultOverviewRange
}

export function saveOverviewRange(id: string, range: string) {
  if (!persistentRanges.has(range)) return
  try {
    localStorage.setItem('overview.range.' + id, range)
    scheduleSaveOverviewPreferences()
  } catch {
    // 忽略存储写入异常
  }
}

export function bounds(range: string, now: number) {
  if (range.startsWith('last:'))
    return { since: new Date(Number(range.slice(5))).toISOString(), until: new Date(now).toISOString() }
  if (range.includes('/')) {
    const [since, until] = range.split('/')
    return { since, until }
  }
  return { since: new Date(now - Number(range) * 24 * hour).toISOString(), until: new Date(now).toISOString() }
}

export function requestRange(range: string, now: number) {
  if (range === 'smart') return { mode: 'smart', limit: 20, ...bounds('7', now) }
  if (range === 'unread') return { mode: 'unread', limit: 40, since: '', until: '' }
  if (range.startsWith('latest:')) {
    const parsed = Number(range.slice(7))
    return {
      mode: 'latest',
      limit: Number.isFinite(parsed) && parsed > 0 ? Math.min(40, Math.floor(parsed)) : 20,
      since: '',
      until: '',
    }
  }
  return { mode: '', ...bounds(range, now) }
}

function stored(key: string): Snapshot | undefined {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') ?? undefined
  } catch {
    return undefined
  }
}

export function loadOverview(category: Topic, config: Tracking, range: string, mode: 'read' | 'auto' | 'manual') {
  const key = 'overview.v1.' + category.id + '.' + cacheSlot(range)
  const previous = stored(key)
  const now = Date.now()
  const request = {
    category: category.id,
    ...requestRange(range, now),
    direction: config.direction.trim() || (category.name + ' ' + category.description).slice(0, 1000),
    goals: config.goals.filter((g) => g.status === 'active').map((g) => g.text),
    previous: mode === 'manual' ? '' : previous?.report ? previous.fingerprint : '',
    generate: mode !== 'read',
  }
  const context = JSON.stringify([range, request.direction, request.goals])
  const token = JSON.stringify([key, context, request.generate])
  const running = pending.get(token)
  if (running) return running
  const work = Overview(request)
    .then((result) => {
      const cached = stored(key)
      const same = cached?.fingerprint === result.fingerprint && cached.context === context
      // 新文章进入时保留原始引用顺序。来源减少或目标变化时禁止复用。
      if (
        !request.generate &&
        !same &&
        cached?.report &&
        cached.context === context &&
        cached.sources?.length &&
        result.sources &&
        result.sources.length > cached.sources.length &&
        cached.sources.every((old) =>
          result.sources?.some((s) => s.id === old.id && s.title === old.title && s.date === old.date),
        )
      ) {
        return {
          ...cached,
          sources: [
            ...cached.sources,
            ...result.sources.filter((item) => !cached.sources?.some((old) => old.id === item.id)),
          ],
          more: result.more,
          reading: result.reading,
          notes: result.notes,
          added: result.sources.length - cached.sources.length,
        }
      }
      const snapshot: Snapshot = {
        context,
        ...result,
        report: result.report ?? (same ? cached?.report : null),
        updated: result.report ? now : same ? (cached?.updated ?? 0) : 0,
        checked: request.generate ? now : (cached?.checked ?? 0),
      }
      if (request.generate && (useTracking.getState().entries[category.id] ?? newTracking) === config) {
        try {
          localStorage.setItem(key, JSON.stringify({ ...snapshot, reading: undefined, notes: undefined }))
        } catch {
          toast.add({ title: translateUI('runtime_cache'), type: 'error' })
        }
        if (
          mode === 'auto' &&
          effective(config, useTracking.getState().global).notify &&
          result.report?.progress?.some(
            (item) =>
              item.text &&
              item.refs?.some((i) => !previous?.sources?.some((s) => s.id === result.sources?.[i - 1]?.id)),
          )
        ) {
          toast.add({ title: translateUI('runtime_progress', { name: category.name }), type: 'info' })
        }
      }
      return snapshot
    })
    .finally(() => pending.delete(token))
  pending.set(token, work)
  return work
}

export function useOverviewTimer(categories: Topic[] | null | undefined) {
  const global = useTracking((s) => s.global)
  const entries = useTracking((s) => s.entries)
  const client = useQueryClient()
  useEffect(() => {
    if (
      !categories?.some((c) => {
        const config = effective(entries[c.id], global, c.id.startsWith('feed:'))
        return config.enabled && config.hours > 0
      })
    )
      return
    let stopped = false
    async function tick() {
      for (const category of categories ?? []) {
        const config = entries[category.id] ?? newTracking
        const resolved = effective(config, global, category.id.startsWith('feed:'))
        if (stopped) break
        if (!resolved.enabled || !resolved.hours) continue
        const range = savedOverviewRange(category.id)
        const key = 'overview.v1.' + category.id + '.' + cacheSlot(range)
        const attempted = Number(sessionStorage.getItem(key)) || 0
        if (Date.now() - Math.max(attempted, stored(key)?.checked ?? 0) < resolved.hours * hour) continue
        sessionStorage.setItem(key, String(Date.now()))
        try {
          await loadOverview(category, config, range, 'auto')
          void client.invalidateQueries({ queryKey: overviewKey(category.id) })
        } catch {
          toast.add({ title: translateUI('runtime_overview', { name: category.name }), type: 'error' })
        }
      }
    }
    void tick()
    const timer = window.setInterval(() => {
      void tick()
    }, 60000)
    return () => {
      stopped = true
      window.clearInterval(timer)
    }
  }, [categories, entries, global, client])
}
