import {
  GetOverviewPreferences,
  SaveOverviewPreferences,
} from '../../../bindings/github.com/coolerks/Fealdhord/internal/settings/service'
import type { OverviewPreferences } from '../../../bindings/github.com/coolerks/Fealdhord/internal/settings/models'
import { isDemoMode } from '@/demo/mode'

const TRACKING_KEY = 'fealdhord.category-tracking.v1'
const MORE_KEY = 'overview.more'
const AUTO_TRANSLATE_KEY = 'overview.autoTranslate'
const RANGE_PREFIX = 'overview.range.'

let saveTimer: ReturnType<typeof setTimeout> | null = null
let hydrated = false

function readLocalOverviewPreferences(): OverviewPreferences {
  const ranges: Record<string, string> = {}
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k && k.startsWith(RANGE_PREFIX)) {
        const val = localStorage.getItem(k)
        if (val) ranges[k.slice(RANGE_PREFIX.length)] = val
      }
    }
  } catch {
    // 忽略异常
  }

  let tracking: unknown = undefined
  try {
    const raw = localStorage.getItem(TRACKING_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      tracking = parsed?.state ?? parsed
    }
  } catch {
    // 忽略异常
  }

  let moreMode = ''
  try {
    moreMode = localStorage.getItem(MORE_KEY) ?? ''
  } catch {
    // 忽略异常
  }

  let autoTranslate: boolean | null = null
  try {
    const raw = localStorage.getItem(AUTO_TRANSLATE_KEY)
    if (raw === 'true') autoTranslate = true
    else if (raw === 'false') autoTranslate = false
  } catch {
    // 忽略异常
  }

  return {
    tracking: tracking as OverviewPreferences['tracking'],
    more_mode: moreMode || undefined,
    auto_translate: autoTranslate,
    ranges: Object.keys(ranges).length > 0 ? ranges : undefined,
  }
}

function hasAnyOverviewPrefs(prefs: OverviewPreferences | null | undefined): boolean {
  if (!prefs) return false
  if (prefs.more_mode) return true
  if (prefs.auto_translate !== null && prefs.auto_translate !== undefined) return true
  if (prefs.ranges && Object.keys(prefs.ranges).length > 0) return true
  if (prefs.tracking && typeof prefs.tracking === 'object' && Object.keys(prefs.tracking as Record<string, unknown>).length > 0) return true
  return false
}

// clearLocalOverviewKeys 清空目标设备残留的 4 类概览 localStorage 键，保证恢复遵循整库替换而非合并。
export function clearLocalOverviewKeys() {
  try {
    localStorage.removeItem(TRACKING_KEY)
    localStorage.removeItem(MORE_KEY)
    localStorage.removeItem(AUTO_TRANSLATE_KEY)
    const keysToRemove: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k && k.startsWith(RANGE_PREFIX)) {
        keysToRemove.push(k)
      }
    }
    for (const k of keysToRemove) {
      localStorage.removeItem(k)
    }
  } catch {
    // 忽略清理异常
  }
}

export function scheduleSaveOverviewPreferences() {
  if (isDemoMode() || typeof window === 'undefined') return
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    saveTimer = null
    const payload = readLocalOverviewPreferences()
    void SaveOverviewPreferences(payload).catch(() => {
      // 忽略单测或离线环境下的绑定调用异常
    })
  }, 300)
}

export async function hydrateOverviewPreferencesFromBackend(
  applyTracking?: (state: Record<string, unknown> | null) => void,
) {
  if (hydrated || isDemoMode() || typeof window === 'undefined') return
  hydrated = true
  try {
    const res = await GetOverviewPreferences()
    if (!res?.ok) return
    const remote = res.data
    if (remote?.has_record || hasAnyOverviewPrefs(remote)) {
      // 后端已存在权威记录（含恢复后的空占位）：先彻底清空目标机旧键，再以 SQLite 内容完整覆写。
      clearLocalOverviewKeys()
      if (remote?.tracking && typeof remote.tracking === 'object') {
        try {
          const wrapped = { state: remote.tracking, version: 0 }
          localStorage.setItem(TRACKING_KEY, JSON.stringify(wrapped))
          applyTracking?.(remote.tracking as Record<string, unknown>)
        } catch {
          // 忽略写入异常
        }
      } else {
        applyTracking?.(null)
      }
      if (remote?.more_mode) {
        try {
          localStorage.setItem(MORE_KEY, remote.more_mode)
        } catch {
          // 忽略
        }
      }
      if (remote?.auto_translate !== null && remote?.auto_translate !== undefined) {
        try {
          localStorage.setItem(AUTO_TRANSLATE_KEY, String(remote.auto_translate))
        } catch {
          // 忽略
        }
      }
      window.dispatchEvent(new Event(AUTO_TRANSLATE_KEY))
      if (remote?.ranges) {
        try {
          for (const [id, range] of Object.entries(remote.ranges)) {
            if (range) localStorage.setItem(RANGE_PREFIX + id, range)
          }
        } catch {
          // 忽略
        }
      }
      return
    }
    // 仅在从未迁移过的老版本升级场景下，将存量 localStorage 一次性迁移入库
    const local = readLocalOverviewPreferences()
    if (hasAnyOverviewPrefs(local)) {
      await SaveOverviewPreferences(local)
    }
  } catch {
    // 非桌面环境或单测环境安全降级
  }
}

export function resetOverviewHydrationForTest() {
  hydrated = false
}
