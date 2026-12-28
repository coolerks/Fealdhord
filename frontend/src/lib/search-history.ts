const STORAGE_KEY = 'fealdhord.article-search-history.v1'
const MAX_HISTORY = 8

export function loadSearchHistory(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .slice(0, MAX_HISTORY)
  } catch {
    return []
  }
}

function saveSearchHistory(items: string[]): string[] {
  const next = items.slice(0, MAX_HISTORY)
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // ignore storage quota errors
    }
  }
  return next
}

export function pushSearchHistory(term: string): string[] {
  const cleaned = term.trim()
  if (!cleaned) return loadSearchHistory()
  const existing = loadSearchHistory().filter(item => item.toLocaleLowerCase() !== cleaned.toLocaleLowerCase())
  return saveSearchHistory([cleaned, ...existing])
}

export function removeSearchHistory(term: string): string[] {
  const target = term.trim().toLocaleLowerCase()
  const existing = loadSearchHistory().filter(item => item.toLocaleLowerCase() !== target)
  return saveSearchHistory(existing)
}

export function clearSearchHistory(): string[] {
  return saveSearchHistory([])
}

/**
 * 从高级搜索语句中提取适合带入阅读器正文查找的主词（去掉 -排除词、field: 前缀和引号）。
 */
export function extractPrimarySearchTerm(query: string): string {
  const trimmed = query.trim()
  if (!trimmed) return ''
  const tokens: string[] = []
  let i = 0
  while (i < trimmed.length) {
    while (i < trimmed.length && /\s/.test(trimmed[i])) i++
    if (i >= trimmed.length) break
    let negated = false
    if (trimmed[i] === '-' && i + 1 < trimmed.length && !/\s/.test(trimmed[i + 1])) {
      negated = true
      i++
    }
    const rest = trimmed.slice(i)
    const fieldMatch = rest.match(/^(?:title|author|summary|feed|source|标题|作者|摘要|订阅|来源)[:：](?=\S)/i)
    if (fieldMatch) {
      i += fieldMatch[0].length
    }
    let value = ''
    if (trimmed[i] === '"') {
      const end = trimmed.indexOf('"', i + 1)
      if (end > i + 1) {
        value = trimmed.slice(i + 1, end).trim()
        i = end + 1
      } else {
        const nextSpace = trimmed.slice(i).search(/\s/)
        const endPos = nextSpace === -1 ? trimmed.length : i + nextSpace
        value = trimmed.slice(i, endPos).replace(/^"+|"+$/g, '').trim()
        i = endPos
      }
    } else {
      const nextSpace = trimmed.slice(i).search(/\s/)
      const endPos = nextSpace === -1 ? trimmed.length : i + nextSpace
      value = trimmed.slice(i, endPos).trim()
      i = endPos
    }
    if (!negated && value) {
      tokens.push(value)
    }
  }
  return tokens[0] ?? ''
}
