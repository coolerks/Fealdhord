import { useUI } from '@/i18n'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { ChevronDown, ChevronUp, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

const HIGHLIGHT_ALL = 'reader-find'
const HIGHLIGHT_ACTIVE = 'reader-find-active'
const PULSE_CYCLE_MS = 900
const PULSE_CYCLES = 2
const PULSE_TOTAL_MS = PULSE_CYCLE_MS * PULSE_CYCLES
const PULSE_REDUCED_MS = 1000

type PulseRect = {
  top: number
  left: number
  width: number
  height: number
}

type HighlightRegistryLike = {
  set: (name: string, highlight: unknown) => void
  delete: (name: string) => void
}

function getHighlightRegistry(): HighlightRegistryLike | null {
  if (typeof CSS === 'undefined' || !('highlights' in CSS)) return null
  return (CSS as unknown as { highlights: HighlightRegistryLike }).highlights
}

function clearHighlights() {
  const registry = getHighlightRegistry()
  if (!registry) return
  registry.delete(HIGHLIGHT_ALL)
  registry.delete(HIGHLIGHT_ACTIVE)
}

function measurePulseRects(ranges: Range[], viewport: HTMLElement): PulseRect[] {
  const viewRect = viewport.getBoundingClientRect()
  const scrollTop = viewport.scrollTop
  const scrollLeft = viewport.scrollLeft
  const rects: PulseRect[] = []
  for (const range of ranges) {
    const clientRects = typeof range.getClientRects === 'function' ? Array.from(range.getClientRects()) : []
    for (const r of clientRects) {
      if (r.width <= 0 || r.height <= 0) continue
      rects.push({
        top: r.top - viewRect.top + scrollTop - 1,
        left: r.left - viewRect.left + scrollLeft - 2,
        width: r.width + 4,
        height: r.height + 2,
      })
      if (rects.length >= 200) return rects
    }
  }
  return rects
}

export function ReaderSearchPulseOverlay({
  request,
  loading,
  containerRef,
  viewportRef,
  contentKey,
  onDone,
}: {
  request: { query: string; mode?: 'bar' | 'pulse'; nonce?: number } | null
  loading: boolean
  containerRef: RefObject<HTMLElement | null>
  viewportRef: RefObject<HTMLElement | null>
  contentKey: string
  onDone: () => void
}) {
  const [pulseState, setPulseState] = useState<{ key: number; rects: PulseRect[]; reduced: boolean } | null>(null)
  const startedNonceRef = useRef<number | null>(null)
  const cleanupTimerRef = useRef<number>(0)
  const onDoneRef = useRef(onDone)
  useLayoutEffect(() => {
    onDoneRef.current = onDone
  }, [onDone])

  useEffect(() => () => {
    window.clearTimeout(cleanupTimerRef.current)
  }, [])

  useEffect(() => {
    if (!request || request.mode !== 'pulse') {
      startedNonceRef.current = null
      window.clearTimeout(cleanupTimerRef.current)
      return
    }
    if (loading) return
    const reqKey = request.nonce ?? 0
    if (startedNonceRef.current === reqKey) return
    const trimmed = request.query.trim()
    if (!trimmed) {
      onDoneRef.current()
      return
    }
    let cancelled = false
    let raf1 = 0
    let raf2 = 0

    // 等待两帧，确保正文排版与 scroll_anchors 恢复完成，避免滚动被覆盖
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        if (cancelled) return
        const root = containerRef.current
        const viewport = viewportRef.current
        if (!root || !viewport) return

        const ranges = findTextRanges(root, trimmed)
        if (ranges.length === 0) return

        startedNonceRef.current = reqKey
        const rects = measurePulseRects(ranges, viewport)
        scrollRangeIntoView(ranges[0], viewport)

        const reduced = document.documentElement.dataset.motion === 'off'
        const duration = reduced ? PULSE_REDUCED_MS : PULSE_TOTAL_MS + 60
        setPulseState({ key: reqKey || Date.now(), rects, reduced })

        window.clearTimeout(cleanupTimerRef.current)
        cleanupTimerRef.current = window.setTimeout(() => {
          setPulseState(null)
          onDoneRef.current()
        }, duration)
      })
    })

    return () => {
      cancelled = true
      window.cancelAnimationFrame(raf1)
      window.cancelAnimationFrame(raf2)
    }
  }, [request, loading, contentKey, containerRef, viewportRef])

  if (!request || request.mode !== 'pulse' || !pulseState || pulseState.key !== (request.nonce ?? 0) || pulseState.rects.length === 0) return null

  return (
    <div
      key={pulseState.key}
      className="reader-pulse-layer"
      data-testid="reader-search-pulse"
      data-reduced={pulseState.reduced || undefined}
      aria-hidden="true"
    >
      {pulseState.rects.map((rect, index) => (
        <span
          key={index}
          className="reader-pulse-mark"
          style={{
            top: `${rect.top}px`,
            left: `${rect.left}px`,
            width: `${rect.width}px`,
            height: `${rect.height}px`,
          }}
        />
      ))}
    </div>
  )
}

function findTextRanges(root: HTMLElement, query: string): Range[] {
  const needle = query.trim()
  if (!needle) return []
  const pattern = new RegExp(needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'giu')
  const ranges: Range[] = []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement
      if (!parent) return NodeFilter.FILTER_REJECT
      if (parent.closest('[aria-hidden="true"], [hidden], script, style, .reader-find-bar')) {
        return NodeFilter.FILTER_REJECT
      }
      return node.nodeValue ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
    },
  })
  let current: Node | null
  while ((current = walker.nextNode())) {
    const text = current.nodeValue
    if (!text) continue
    // Match against the original text so the offsets are valid DOM Range offsets.
    for (const match of text.matchAll(pattern)) {
      const range = document.createRange()
      range.setStart(current, match.index)
      range.setEnd(current, match.index + match[0].length)
      ranges.push(range)
      if (ranges.length >= 2000) return ranges
    }
  }
  return ranges
}

function scrollRangeIntoView(range: Range, viewport: HTMLElement | null) {
  const element = range.startContainer.parentElement
  if (!element) return
  if (viewport) {
    const rangeRect = range.getBoundingClientRect()
    const viewRect = viewport.getBoundingClientRect()
    if (rangeRect.height > 0 && viewRect.height > 0) {
      const topOffset = rangeRect.top - viewRect.top + viewport.scrollTop
      const targetTop = Math.max(0, topOffset - viewRect.height * 0.35)
      if (typeof viewport.scrollTo === 'function') {
        viewport.scrollTo({ top: targetTop, behavior: 'smooth' })
        return
      }
    }
  }
  if (typeof element.scrollIntoView === 'function') {
    element.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }
}

export function ReaderFindBar({
  open,
  request,
  containerRef,
  viewportRef,
  contentKey,
  onClose,
}: {
  open: boolean
  request: { query: string } | null
  containerRef: RefObject<HTMLElement | null>
  viewportRef: RefObject<HTMLElement | null>
  contentKey: string
  onClose: () => void
}) {
  const t = useUI()
  const inputRef = useRef<HTMLInputElement>(null)
  const rangesRef = useRef<Range[]>([])
  const [query, setQuery] = useState('')
  const [previousRequest, setPreviousRequest] = useState(request)
  if (request !== previousRequest) {
    setPreviousRequest(request)
    if (request?.query) setQuery(request.query)
  }
  const [matchCount, setMatchCount] = useState(0)
  const [activeIndex, setActiveIndex] = useState(0)

  const paintHighlights = useCallback((ranges: Range[], index: number) => {
    const registry = getHighlightRegistry()
    const HighlightCtor = (globalThis as unknown as { Highlight?: new (...ranges: Range[]) => unknown }).Highlight
    if (!registry || !HighlightCtor) return
    if (ranges.length === 0) {
      registry.delete(HIGHLIGHT_ALL)
      registry.delete(HIGHLIGHT_ACTIVE)
      return
    }
    const clamped = Math.max(0, Math.min(index, ranges.length - 1))
    registry.set(HIGHLIGHT_ALL, new HighlightCtor(...ranges))
    registry.set(HIGHLIGHT_ACTIVE, new HighlightCtor(ranges[clamped]))
  }, [])

  useLayoutEffect(() => {
    if (!open) {
      rangesRef.current = []
      clearHighlights()
      return
    }
    const input = inputRef.current
    if (input) {
      input.focus({ preventScroll: true })
      input.select()
    }
  }, [open, request])

  useEffect(() => {
    if (!open) return
    let active = true
    queueMicrotask(() => {
      if (!active) return
      const root = containerRef.current
      const trimmed = query.trim()
      if (!root || !trimmed) {
        rangesRef.current = []
        setMatchCount(0)
        setActiveIndex(0)
        clearHighlights()
        return
      }
      const ranges = findTextRanges(root, trimmed)
      rangesRef.current = ranges
      setMatchCount(ranges.length)
      setActiveIndex(0)
      paintHighlights(ranges, 0)
      if (ranges.length > 0) scrollRangeIntoView(ranges[0], viewportRef.current)
    })
    return () => { active = false }
  }, [open, query, contentKey, containerRef, viewportRef, paintHighlights])

  useEffect(() => () => clearHighlights(), [])

  const step = useCallback((delta: 1 | -1) => {
    const ranges = rangesRef.current
    if (ranges.length === 0) return
    setActiveIndex(current => {
      const next = (current + delta + ranges.length) % ranges.length
      paintHighlights(ranges, next)
      scrollRangeIntoView(ranges[next], viewportRef.current)
      return next
    })
  }, [paintHighlights, viewportRef])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (event.target instanceof Element && event.target.closest('[role=menu], [role=dialog]')) return
        event.preventDefault()
        event.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [open, onClose])

  if (!open) return null

  const trimmed = query.trim()

  return (
    <div
      role="search"
      aria-label={t('reader_find')}
      className="reader-find-bar absolute top-2 right-4 z-20 flex items-center gap-1 rounded-xl border border-border bg-popover/95 p-1.5 shadow-md backdrop-blur-sm"
    >
      <Input
        ref={inputRef}
        id="reader-find-input"
        type="search"
        aria-label={t('reader_findText')}
        placeholder={t('reader_placeholder')}
        value={query}
        onChange={event => setQuery(event.target.value)}
        onKeyDown={event => {
          if (event.nativeEvent.isComposing) return
          if (event.key === 'Enter') {
            event.preventDefault()
            step(event.shiftKey ? -1 : 1)
          } else if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            onClose()
          }
        }}
        className="h-7 w-48 border-0 bg-transparent px-2 text-xs shadow-none focus-visible:outline-none focus-visible:ring-0"
      />
      {trimmed && (
        <span
          role="status"
          aria-live="polite"
          className="min-w-12 shrink-0 px-1 text-center text-xs text-muted-foreground tabular-nums"
        >
          {matchCount > 0 ? `${activeIndex + 1} / ${matchCount}` : t('reader_empty')}
        </span>
      )}
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label={t('reader_prev')}
        disabled={matchCount === 0}
        onClick={() => step(-1)}
      >
        <ChevronUp className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label={t('reader_next')}
        disabled={matchCount === 0}
        onClick={() => step(1)}
      >
        <ChevronDown className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label={t('reader_close')}
        onClick={onClose}
      >
        <X className="size-3.5" />
      </Button>
    </div>
  )
}
