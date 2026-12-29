import { afterEach, expect, it, vi } from 'vitest'
import type { BriefingData, SnapshotResult } from '../../bindings/github.com/coolerks/Fealdhord/internal/today/models'
import { formatDateKey } from '../features/today/today-types'
import { BINDING_ID_MAP } from './binding-map.generated'

async function call(method: string, date?: string) {
  const { dispatchDemoCall } = await import('./demo-runtime')
  const id = Object.keys(BINDING_ID_MAP).find((key) => BINDING_ID_MAP[Number(key)] === 'today/service.' + method)
  expect(id).toBeDefined()
  return dispatchDemoCall(Number(id), { date })
}

afterEach(() => {
  vi.useRealTimers()
  vi.resetModules()
})

it('历史快照和重新生成的简报保留所选本地日', async () => {
  vi.useFakeTimers({ toFake: ['Date'] }).setSystemTime(new Date(2027, 0, 1, 13, 30))
  const date = '2026-12-29'
  const snapshot = await call('Snapshot', date) as SnapshotResult
  expect(snapshot).toMatchObject({ date_key: date, display_date: date, weekday: '星期二', is_today: false, window_mode: 'date' })
  expect(snapshot.active_dates).toContainEqual(expect.objectContaining({ date_key: date, article_count: 6 }))
  expect(new Date(snapshot.articles![0].sort_at)).toEqual(new Date(2026, 11, 29, 13))
  expect(formatDateKey(new Date(snapshot.today_notes![0].updated_at))).toBe(date)
  const briefing = await call('GenerateBriefing', date) as BriefingData
  expect(briefing).toEqual(snapshot.briefing)
  expect(briefing.date_key).toBe(date)
  expect(briefing.sources![0].date).toBe(date)
})

it('跨年凌晨使用本地日期键，文章、笔记与简报使用毫秒', async () => {
  vi.useFakeTimers({ toFake: ['Date'] }).setSystemTime(new Date(2027, 0, 1, 1, 30))
  const snapshot = await call('Snapshot') as SnapshotResult
  expect(snapshot).toMatchObject({ date_key: '2027-01-01', is_today: true })
  expect(snapshot.active_dates?.map((d) => d.date_key).slice(-2)).toEqual(['2026-12-31', '2027-01-01'])
  expect(snapshot.articles![0].published_at).toBe(new Date(2027, 0, 1, 1).getTime())
  expect(snapshot.articles![2].sort_at).toBe(new Date(2026, 11, 31, 22, 56, 40).getTime())
  expect(snapshot.today_notes![0].updated_at).toBe(new Date(2027, 0, 1, 1, 10).getTime())
  expect(snapshot.briefing?.generated_at).toBe(new Date(2027, 0, 1, 1, 20).getTime())
})
