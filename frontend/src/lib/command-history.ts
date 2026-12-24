export type RecentItemKind = 'command' | 'article' | 'feed' | 'category' | 'conversation' | 'task' | 'skill' | 'setting'

export type RecentPaletteEntry = {
  key: string
  kind: RecentItemKind
  id: string
  title: string
  subtitle?: string
  count: number
  lastUsedAt: number
}

const STORAGE_KEY = 'fealdhord.command-palette.recent.v1'
const MAX_RECENT = 30

let memoryCache: RecentPaletteEntry[] | null = null

function loadEntries(): RecentPaletteEntry[] {
  if (memoryCache) return memoryCache
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      memoryCache = []
      return memoryCache
    }
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      memoryCache = []
      return memoryCache
    }
    memoryCache = parsed.filter(
      (item): item is RecentPaletteEntry =>
        Boolean(item) &&
        typeof item.key === 'string' &&
        typeof item.kind === 'string' &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        typeof item.count === 'number' &&
        typeof item.lastUsedAt === 'number',
    )
    return memoryCache
  } catch {
    memoryCache = []
    return memoryCache
  }
}

function saveEntries(entries: RecentPaletteEntry[]) {
  memoryCache = entries
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
  } catch {
    // 忽略隐私模式或配额异常
  }
}

export function recordPaletteUsage(entry: Omit<RecentPaletteEntry, 'count' | 'lastUsedAt'>) {
  const now = Date.now()
  const existing = loadEntries()
  const found = existing.find(item => item.key === entry.key)
  const updated: RecentPaletteEntry = {
    ...entry,
    count: (found?.count ?? 0) + 1,
    lastUsedAt: now,
  }
  const next = [updated, ...existing.filter(item => item.key !== entry.key)].slice(0, MAX_RECENT)
  saveEntries(next)
}

export function getRecentPaletteEntries(limit = 8): RecentPaletteEntry[] {
  return loadEntries()
    .slice()
    .sort((a, b) => b.lastUsedAt - a.lastUsedAt)
    .slice(0, limit)
}

/** 计算 Frecency 加分（0 ~ 35），越近期、使用越频繁得分越高。 */
export function getFrecencyBoost(key: string): number {
  const entry = loadEntries().find(item => item.key === key)
  if (!entry) return 0
  const ageHours = Math.max(0, (Date.now() - entry.lastUsedAt) / 3_600_000)
  const recency = ageHours < 1 ? 20 : ageHours < 24 ? 14 : ageHours < 168 ? 8 : 3
  const frequency = Math.min(15, entry.count * 2)
  return recency + frequency
}

export function removePaletteEntry(key: string) {
  const existing = loadEntries()
  const next = existing.filter(item => item.key !== key)
  if (next.length !== existing.length) {
    saveEntries(next)
  }
}

export function clearRecentPaletteEntries() {
  saveEntries([])
}
