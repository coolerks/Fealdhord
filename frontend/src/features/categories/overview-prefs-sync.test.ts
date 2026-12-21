import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  hydrateOverviewPreferencesFromBackend,
  resetOverviewHydrationForTest,
} from './overview-prefs-sync'

const getMock = vi.fn()
const saveMock = vi.fn()

vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/settings/service', () => ({
  GetOverviewPreferences: () => getMock(),
  SaveOverviewPreferences: (payload: unknown) => saveMock(payload),
}))

describe('overview-prefs-sync', () => {
  beforeEach(() => {
    localStorage.clear()
    resetOverviewHydrationForTest()
    getMock.mockReset()
    saveMock.mockReset()
  })

  it('恢复后若后端存在空记录标记，清空目标设备旧 localStorage 且不反向写回', async () => {
    localStorage.setItem('overview.autoTranslate', 'true')
    localStorage.setItem('overview.more', 'cards')
    localStorage.setItem('overview.range.cat-old', '30')
    localStorage.setItem('fealdhord.category-tracking.v1', JSON.stringify({ state: { landing: 'articles' }, version: 0 }))

    getMock.mockResolvedValue({ ok: true, data: { has_record: true } })
    const applyTracking = vi.fn()

    await hydrateOverviewPreferencesFromBackend(applyTracking)

    expect(localStorage.getItem('overview.autoTranslate')).toBeNull()
    expect(localStorage.getItem('overview.more')).toBeNull()
    expect(localStorage.getItem('overview.range.cat-old')).toBeNull()
    expect(localStorage.getItem('fealdhord.category-tracking.v1')).toBeNull()
    expect(applyTracking).toHaveBeenCalledWith(null)
    expect(saveMock).not.toHaveBeenCalled()
  })
})
