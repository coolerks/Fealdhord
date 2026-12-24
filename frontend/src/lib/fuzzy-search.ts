export type MatchRange = [number, number]

export type FuzzyMatch = {
  score: number
  ranges: MatchRange[]
}

// 按 GB2312 / Intl.Collator('zh-Hans-CN') 拼音首字母分界字（覆盖 A-Z，跳过无声母的 I/U/V）
const PINYIN_BOUNDARIES: ReadonlyArray<readonly [string, string]> = [
  ['a', '阿'],
  ['b', '芭'],
  ['c', '擦'],
  ['d', '搭'],
  ['e', '蛾'],
  ['f', '发'],
  ['g', '噶'],
  ['h', '哈'],
  ['j', '击'],
  ['k', '喀'],
  ['l', '垃'],
  ['m', '妈'],
  ['n', '拿'],
  ['o', '哦'],
  ['p', '啪'],
  ['q', '期'],
  ['r', '然'],
  ['s', '撒'],
  ['t', '塌'],
  ['w', '挖'],
  ['x', '昔'],
  ['y', '压'],
  ['z', '匝'],
]

const zhCollator = typeof Intl !== 'undefined' ? new Intl.Collator('zh-Hans-CN') : null
const charInitialCache = new Map<string, string>()

function isHanChar(code: number): boolean {
  return (code >= 0x4e00 && code <= 0x9fff) || (code >= 0x3400 && code <= 0x4dbf)
}

/** 返回单个汉字的拼音首字母（小写 a-z），非汉字原样返回小写字符。 */
export function charPinyinInitial(ch: string): string {
  if (!ch) return ''
  const cached = charInitialCache.get(ch)
  if (cached !== undefined) return cached

  const code = ch.charCodeAt(0)
  if (!isHanChar(code) || !zhCollator) {
    const lower = ch.toLowerCase()
    charInitialCache.set(ch, lower)
    return lower
  }

  let initial = ''
  if (zhCollator.compare(ch, PINYIN_BOUNDARIES[0][1]) >= 0) {
    let low = 0
    let high = PINYIN_BOUNDARIES.length - 1
    while (low <= high) {
      const mid = (low + high) >> 1
      const cmp = zhCollator.compare(ch, PINYIN_BOUNDARIES[mid][1])
      if (cmp >= 0) {
        initial = PINYIN_BOUNDARIES[mid][0]
        low = mid + 1
      } else {
        high = mid - 1
      }
    }
  }
  const result = initial || ch.toLowerCase()
  charInitialCache.set(ch, result)
  return result
}

function mergeRanges(indices: number[]): MatchRange[] {
  if (indices.length === 0) return []
  const ranges: MatchRange[] = []
  let start = indices[0]
  let end = start + 1
  for (let i = 1; i < indices.length; i++) {
    const idx = indices[i]
    if (idx === end) {
      end = idx + 1
    } else {
      ranges.push([start, end])
      start = idx
      end = idx + 1
    }
  }
  ranges.push([start, end])
  return ranges
}

function isWordBoundary(text: string, index: number): boolean {
  if (index === 0) return true
  const prev = text[index - 1]
  return prev === ' ' || prev === '-' || prev === '_' || prev === '/' || prev === '·' || prev === ':' || prev === '.'
}

function matchSubsequence(source: string, query: string, rawText: string, baseScore: number): FuzzyMatch | null {
  if (!query || !source) return null
  // 1. 连续子串优先
  const exactIndex = source.indexOf(query)
  if (exactIndex !== -1) {
    let score = baseScore + 60
    if (exactIndex === 0) score += 45
    else if (isWordBoundary(rawText, exactIndex)) score += 25
    if (source.length === query.length) score += 30
    // 越短越贴近
    score -= Math.min(20, Math.floor((source.length - query.length) * 0.4))
    return { score, ranges: [[exactIndex, exactIndex + query.length]] }
  }

  // 2. 字符级模糊子序列
  const matched: number[] = []
  let qi = 0
  let consecutive = 0
  let bonus = 0
  for (let si = 0; si < source.length && qi < query.length; si++) {
    if (source[si] === query[qi]) {
      matched.push(si)
      if (matched.length > 1 && matched[matched.length - 2] === si - 1) {
        consecutive += 1
        bonus += 8 * Math.min(consecutive, 4)
      } else {
        consecutive = 0
      }
      if (isWordBoundary(rawText, si)) bonus += 12
      if (si === 0) bonus += 18
      qi += 1
    }
  }
  if (qi < query.length) return null

  const span = matched[matched.length - 1] - matched[0] + 1
  const compactness = Math.max(0, 24 - (span - query.length) * 2)
  const score = Math.max(1, baseScore + bonus + compactness - Math.min(18, Math.floor(source.length * 0.25)))
  return { score, ranges: mergeRanges(matched) }
}

/**
 * 针对单个文本执行模糊 + 中文拼音首字母匹配。
 * 返回最高分与原文本中的高亮区间。
 */
export function fuzzyMatchText(text: string, rawQuery: string): FuzzyMatch | null {
  const query = rawQuery.trim().toLowerCase()
  if (!query) return { score: 0, ranges: [] }
  if (!text) return null

  const lower = text.toLowerCase()
  let best = matchSubsequence(lower, query, text, 100)

  // 纯 ASCII 字母查询时尝试匹配中文拼音首字母（如 "wd" -> "未读文章", "dl" -> "网络代理"）
  if (/^[a-z0-9]+$/.test(query)) {
    let initials = ''
    let hasHan = false
    for (let i = 0; i < text.length; i++) {
      const ch = text[i]
      if (isHanChar(ch.charCodeAt(0))) hasHan = true
      initials += charPinyinInitial(ch)
    }
    if (hasHan) {
      const pyMatch = matchSubsequence(initials, query, text, 72)
      if (pyMatch && (!best || pyMatch.score > best.score)) {
        best = pyMatch
      }
    }
  }

  // 多词空格分词匹配（每个词都必须命中）
  if (!best && query.includes(' ')) {
    const tokens = query.split(/\s+/).filter(Boolean)
    if (tokens.length > 1) {
      let totalScore = 0
      const allIndices = new Set<number>()
      for (const token of tokens) {
        const part = fuzzyMatchText(text, token)
        if (!part) return null
        totalScore += part.score
        for (const [start, end] of part.ranges) {
          for (let i = start; i < end; i++) allIndices.add(i)
        }
      }
      const sorted = Array.from(allIndices).sort((a, b) => a - b)
      return { score: Math.round(totalScore / tokens.length) - 5, ranges: mergeRanges(sorted) }
    }
  }

  return best
}

/**
 * 对多字段对象打分：主标题权重大于副标题和关键词，返回主标题高亮区间。
 */
export function scoreSearchableItem(
  query: string,
  primary: string,
  secondary?: string,
  keywords?: readonly string[],
): FuzzyMatch | null {
  const trimmed = query.trim()
  if (!trimmed) return { score: 0, ranges: [] }

  const primaryMatch = fuzzyMatchText(primary, trimmed)
  let bestScore = primaryMatch ? primaryMatch.score + 100 : -1
  const ranges = primaryMatch ? primaryMatch.ranges : []

  if (secondary) {
    const secMatch = fuzzyMatchText(secondary, trimmed)
    if (secMatch && secMatch.score > bestScore) {
      bestScore = secMatch.score
    }
  }

  if (keywords && keywords.length > 0) {
    for (const kw of keywords) {
      const kwMatch = fuzzyMatchText(kw, trimmed)
      if (kwMatch && kwMatch.score - 25 > bestScore) {
        bestScore = kwMatch.score - 25
      }
    }
  }

  // 支持跨 primary + secondary + keywords 的空格多词组合搜索（例如 "设置 代理"）
  if (bestScore < 0 && trimmed.includes(' ')) {
    const tokens = trimmed.split(/\s+/).filter(Boolean)
    if (tokens.length > 1) {
      let sum = 0
      const primaryIndices = new Set<number>()
      for (const token of tokens) {
        const sub = scoreSearchableItem(token, primary, secondary, keywords)
        if (!sub) return null
        sum += sub.score
        for (const [s, e] of sub.ranges) {
          for (let i = s; i < e; i++) primaryIndices.add(i)
        }
      }
      const merged = mergeRanges(Array.from(primaryIndices).sort((a, b) => a - b))
      return { score: Math.round(sum / tokens.length) - 10, ranges: merged }
    }
  }

  if (bestScore < 0) return null
  return { score: bestScore, ranges }
}

/** 将文本按高亮区间拆分为片段，便于 React 渲染命中高亮。 */
export function splitHighlightSegments(
  text: string,
  ranges: readonly MatchRange[],
): Array<{ text: string; highlighted: boolean }> {
  if (!text) return []
  if (!ranges || ranges.length === 0) return [{ text, highlighted: false }]
  const segments: Array<{ text: string; highlighted: boolean }> = []
  let cursor = 0
  for (const [rawStart, rawEnd] of ranges) {
    const start = Math.max(cursor, Math.min(text.length, rawStart))
    const end = Math.max(start, Math.min(text.length, rawEnd))
    if (start > cursor) {
      segments.push({ text: text.slice(cursor, start), highlighted: false })
    }
    if (end > start) {
      segments.push({ text: text.slice(start, end), highlighted: true })
    }
    cursor = end
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), highlighted: false })
  }
  return segments
}
