export type HighlightTargetSide = 'original' | 'translation'

export interface HighlightAnchorInput {
  targetSide: HighlightTargetSide
  blockId: string
  exact: string
  prefix: string
  suffix: string
  startOffset: number
}

export interface HighlightAnchorRecord {
  id: string
  target_side: string
  block_id: string
  exact: string
  prefix: string
  suffix: string
  start_offset: number
  color: string
  note: string
}

export const PRESET_HIGHLIGHT_COLORS = [
  { value: '#fde68a', label: '琥珀黄' },
  { value: '#bbf7d0', label: '薄荷绿' },
  { value: '#bfdbfe', label: '晴空蓝' },
  { value: '#fbcfe8', label: '樱花粉' },
  { value: '#ddd6fe', label: '紫雾色' },
] as const

export const DEFAULT_HIGHLIGHT_COLOR = PRESET_HIGHLIGHT_COLORS[0].value

function isHiddenNode(node: Node, root: HTMLElement): boolean {
  let cur: Node | null = node.parentNode
  while (cur && cur !== root) {
    if (cur instanceof HTMLElement && cur.hidden) return true
    cur = cur.parentNode
  }
  return false
}

function collectTextNodes(root: HTMLElement, side: HighlightTargetSide): Text[] {
  const nodes: Text[] = []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  let current = walker.nextNode()
  while (current) {
    if (current instanceof Text && current.data.length > 0 && !isHiddenNode(current, root)) {
      const parent = current.parentElement
      const inTranslation = Boolean(parent?.closest('.reader-tr-block'))
      const inCodeToolbar = Boolean(parent?.closest('.reader-code-toolbar, [data-highlight-marker]'))
      if (!inCodeToolbar && ((side === 'translation') === inTranslation)) {
        nodes.push(current)
      }
    }
    current = walker.nextNode()
  }
  return nodes
}

function escapeAttr(value: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') return CSS.escape(value)
  return value.replace(/["\\]/g, '\\$&')
}

function resolveScopeElement(container: HTMLElement, side: HighlightTargetSide, blockId: string): HTMLElement {
  if (blockId) {
    const selector = side === 'translation'
      ? `[data-tr-for="${escapeAttr(blockId)}"]`
      : `[data-tr-block="${escapeAttr(blockId)}"]`
    const found = container.querySelector<HTMLElement>(selector)
    if (found) return found
  }
  return container
}

function textOffsetOfPoint(nodes: Text[], targetNode: Node, targetOffset: number): number {
  let total = 0
  for (const node of nodes) {
    if (node === targetNode) return total + targetOffset
    total += node.data.length
  }
  return total
}

function rangeFromOffsets(nodes: Text[], start: number, end: number): Range | null {
  if (end <= start) return null
  let pos = 0
  let startNode: Text | null = null
  let startOff = 0
  let endNode: Text | null = null
  let endOff = 0
  for (const node of nodes) {
    const len = node.data.length
    if (!startNode && pos + len >= start) {
      startNode = node
      startOff = Math.max(0, start - pos)
    }
    if (pos + len >= end) {
      endNode = node
      endOff = Math.max(0, end - pos)
      break
    }
    pos += len
  }
  if (!startNode || !endNode) return null
  const range = document.createRange()
  range.setStart(startNode, Math.min(startOff, startNode.data.length))
  range.setEnd(endNode, Math.min(endOff, endNode.data.length))
  return range
}

export function captureSelectionAnchor(range: Range, container: HTMLElement): HighlightAnchorInput | null {
  const exact = range.toString().trim()
  if (!exact) return null
  const startEl = range.startContainer instanceof Element ? range.startContainer : range.startContainer.parentElement
  const trBlock = startEl?.closest<HTMLElement>('.reader-tr-block')
  const targetSide: HighlightTargetSide = trBlock ? 'translation' : 'original'
  const blockEl = trBlock ?? startEl?.closest<HTMLElement>('[data-tr-block]')
  const blockId = trBlock?.dataset.trFor ?? blockEl?.dataset.trBlock ?? ''

  const scope = resolveScopeElement(container, targetSide, blockId)
  const nodes = collectTextNodes(scope, targetSide)
  const fullText = nodes.map(n => n.data).join('')

  let startOffset = 0
  if (range.startContainer instanceof Text) {
    startOffset = textOffsetOfPoint(nodes, range.startContainer, range.startOffset)
  } else {
    const idx = fullText.indexOf(exact)
    startOffset = idx >= 0 ? idx : 0
  }
  // 微调以对齐 trim 后的 exact 起点
  const rawSlice = fullText.slice(startOffset, startOffset + range.toString().length)
  const leadTrim = rawSlice.length - rawSlice.trimStart().length
  startOffset = Math.max(0, startOffset + leadTrim)

  const prefix = fullText.slice(Math.max(0, startOffset - 32), startOffset)
  const suffix = fullText.slice(startOffset + exact.length, startOffset + exact.length + 32)
  return { targetSide, blockId, exact, prefix, suffix, startOffset }
}

/**
 * 双锚定位：先按 TextPosition (start_offset) 校验，失败时按 TextQuote (prefix + exact + suffix) 模糊匹配。
 */
export function locateHighlightRange(container: HTMLElement, record: HighlightAnchorRecord): Range | null {
  const side: HighlightTargetSide = record.target_side === 'translation' ? 'translation' : 'original'
  const exact = record.exact
  if (!exact) return null

  const candidates = record.block_id
    ? [resolveScopeElement(container, side, record.block_id), container]
    : [container]

  for (const scope of candidates) {
    const nodes = collectTextNodes(scope, side)
    if (nodes.length === 0) continue
    const fullText = nodes.map(n => n.data).join('')

    // 1. TextPosition 优先
    if (record.start_offset >= 0 && record.start_offset + exact.length <= fullText.length) {
      if (fullText.slice(record.start_offset, record.start_offset + exact.length) === exact) {
        const range = rangeFromOffsets(nodes, record.start_offset, record.start_offset + exact.length)
        if (range) return range
      }
    }

    // 2. TextQuote 上下文打分匹配
    let bestIndex = -1
    let bestScore = -1
    let searchFrom = 0
    while (searchFrom <= fullText.length - exact.length) {
      const idx = fullText.indexOf(exact, searchFrom)
      if (idx === -1) break
      let score = 0
      if (record.prefix) {
        const actualPrefix = fullText.slice(Math.max(0, idx - record.prefix.length), idx)
        if (actualPrefix === record.prefix) score += 10
        else if (actualPrefix.endsWith(record.prefix.slice(-8))) score += 4
      }
      if (record.suffix) {
        const actualSuffix = fullText.slice(idx + exact.length, idx + exact.length + record.suffix.length)
        if (actualSuffix === record.suffix) score += 10
        else if (actualSuffix.startsWith(record.suffix.slice(0, 8))) score += 4
      }
      if (score > bestScore) {
        bestScore = score
        bestIndex = idx
      }
      searchFrom = idx + 1
    }
    if (bestIndex >= 0) {
      const range = rangeFromOffsets(nodes, bestIndex, bestIndex + exact.length)
      if (range) return range
    }
  }
  return null
}

export function safeHighlightColor(color: string): string {
  return /^#[0-9a-fA-F]{3,8}$/.test(color) || /^rgba?\([^)]+\)$/.test(color) ? color : DEFAULT_HIGHLIGHT_COLOR
}

export type HighlightBox = {
  left: number
  top: number
  width: number
  height: number
}

type Bounds = { left: number; top: number; right: number; bottom: number }

export function mergeLineBounds(rects: Bounds[], lineHeight = 0): HighlightBox[] {
  if (rects.length === 0) return []
  const sorted = [...rects].sort((a, b) => (a.top + a.bottom) - (b.top + b.bottom))
  const lines: Bounds[] = []
  for (const rect of sorted) {
    const line = lines.at(-1)
    const overlap = line ? Math.min(line.bottom, rect.bottom) - Math.max(line.top, rect.top) : 0
    const minH = line ? Math.min(line.bottom - line.top, rect.bottom - rect.top) : 0
    if (!line || overlap < minH * 0.45) {
      lines.push({ ...rect })
      continue
    }
    line.top = Math.min(line.top, rect.top)
    line.bottom = Math.max(line.bottom, rect.bottom)
    line.left = Math.min(line.left, rect.left)
    line.right = Math.max(line.right, rect.right)
  }

  for (let i = 1; i < lines.length; i++) {
    const prev = lines[i - 1]
    const next = lines[i]
    const gap = next.top - prev.bottom
    const maxGap = Math.max(lineHeight, Math.min(prev.bottom - prev.top, next.bottom - next.top)) * 0.55
    if (gap > 0 && gap <= maxGap) {
      const mid = (prev.bottom + next.top) / 2
      prev.bottom = mid
      next.top = mid
    }
  }

  return lines
    .filter(l => l.right > l.left && l.bottom > l.top)
    .map(l => ({ left: l.left, top: l.top, width: l.right - l.left, height: l.bottom - l.top }))
}

export function computeHighlightLineBoxes(range: Range, relativeTo: HTMLElement): HighlightBox[] {
  const origin = relativeTo.getBoundingClientRect()
  const rawRects = Array.from(range.getClientRects()).filter(r => r.width > 0.5 && r.height > 0.5)
  if (rawRects.length === 0) return []

  const bounds: Bounds[] = rawRects.map(r => ({
    left: r.left - origin.left,
    top: r.top - origin.top,
    right: r.right - origin.left,
    bottom: r.bottom - origin.top,
  }))
  const computed = getComputedStyle(relativeTo)
  const lineHeight = parseFloat(computed.lineHeight) || parseFloat(computed.fontSize) * 1.5 || 24
  return mergeLineBounds(bounds, lineHeight)
}
