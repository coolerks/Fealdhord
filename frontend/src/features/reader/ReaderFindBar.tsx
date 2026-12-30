import { useUI } from '@/i18n'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { ChevronDown, ChevronUp, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { getScrollBehavior } from '@/lib/motion-tokens'

const HIGHLIGHT_ALL = 'reader-find'
const HIGHLIGHT_ACTIVE = 'reader-find-active'
const PULSE_DELAY_MS = 1000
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

// 以覆盖层自身为原点，滚动偏移已包含在两个 DOMRect 中。
function measurePulseRects(range: Range, layer: HTMLElement): PulseRect[] {
  const origin = layer.getBoundingClientRect()
  const scaleX = layer.offsetWidth ? origin.width / layer.offsetWidth : 1
  const scaleY = layer.offsetHeight ? origin.height / layer.offsetHeight : 1
  return Array.from(range.getClientRects()).filter(r => r.width > 0 && r.height > 0).map(r => ({
    top: (r.top - origin.top) / scaleY - 1,
    left: (r.left - origin.left) / scaleX - 2,
    width: r.width / scaleX + 4,
    height: r.height / scaleY + 2,
  }))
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
  const layerRef = useRef<HTMLDivElement>(null)
  const onDoneRef = useRef(onDone)
  useLayoutEffect(() => {
    onDoneRef.current = onDone
  }, [onDone])

  useEffect(() => {
    if (request?.mode !== 'pulse' || loading) return
    const root = containerRef.current
    const viewport = viewportRef.current
    const layer = layerRef.current
    if (!root || !viewport || !layer) return

    const key = request.nonce ?? 0
    const reduced = document.documentElement.dataset.motion === 'off'
    let frame = 0
    let timer = 0
    let target: Range | undefined
    let jumped = false
    let settled = false
    let delay = 0
    // 兼容没有 scrollend 的 WebView，以及目标已在原位、没有滚动事件的情况。
    function waitForScroll() {
      if (!jumped || settled) return
      window.clearTimeout(delay)
      delay = window.setTimeout(() => {
        settled = true
        update()
      }, PULSE_DELAY_MS)
    }
    const update = () => {
      // 工作区切换时可能仍处于隐藏状态，待 ResizeObserver 通知可见后再消费请求。
      if (!viewport.clientHeight) return
      if (!target || !root.contains(target.startContainer) || target.collapsed) {
        const prose = root.querySelector<HTMLElement>('.reader-prose')
        const visibleMatch = (element: HTMLElement) => findTextRanges(element, request.query)
          .find(range => Array.from(range.getClientRects?.() ?? []).some(rect => rect.width && rect.height))
        target = (prose && visibleMatch(prose)) || visibleMatch(root)
      }
      if (!target) {
        onDoneRef.current()
        return
      }
      const rects = measurePulseRects(target, layer)
      const first = rects[0]
      if (!first) return
      if (!jumped) {
        jumped = true
        viewport.scrollTo({
          top: Math.max(0, first.top + 1 - viewport.clientHeight * 0.35),
          behavior: reduced ? 'instant' : 'smooth',
        })
        waitForScroll()
      }
      if (!settled) return
      setPulseState({ key, rects, reduced })
      if (!timer) timer = window.setTimeout(() => {
        setPulseState(null)
        onDoneRef.current()
      }, reduced ? PULSE_REDUCED_MS : PULSE_TOTAL_MS + 60)
    }
    const schedule = () => {
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(update)
    }
    const observer = new ResizeObserver(schedule)
    observer.observe(root)
    observer.observe(viewport)
    viewport.addEventListener('scroll', waitForScroll, { passive: true })
    root.addEventListener('load', schedule, true)
    root.addEventListener('animationend', schedule, true)
    const animations = root.getAnimations?.() ?? []
    animations.forEach(animation => animation.addEventListener('finish', schedule, { once: true }))
    schedule()
    return () => {
      animations.forEach(animation => animation.removeEventListener('finish', schedule))
      observer.disconnect()
      viewport.removeEventListener('scroll', waitForScroll)
      window.clearTimeout(delay)
      root.removeEventListener('load', schedule, true)
      root.removeEventListener('animationend', schedule, true)
      window.cancelAnimationFrame(frame)
      window.clearTimeout(timer)
    }
  }, [request, loading, contentKey, containerRef, viewportRef])

  if (request?.mode !== 'pulse' || loading) return null
  const active = pulseState?.key === (request.nonce ?? 0) ? pulseState : null
  return (
    <div
      ref={layerRef}
      key={request.nonce}
      className="reader-pulse-layer"
      data-testid="reader-search-pulse"
      data-reduced={active?.reduced || undefined}
      aria-hidden="true"
    >
      {active?.rects.map((rect, index) => (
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
      const hidden = parent.closest('[aria-hidden="true"], [hidden], script, style, .reader-find-bar')
      if (hidden && root.contains(hidden)) {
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
  const behavior = getScrollBehavior()
  if (viewport) {
    const rangeRect = range.getBoundingClientRect()
    const viewRect = viewport.getBoundingClientRect()
    if (rangeRect.height > 0 && viewRect.height > 0) {
      const topOffset = rangeRect.top - viewRect.top + viewport.scrollTop
      const targetTop = Math.max(0, topOffset - viewRect.height * 0.35)
      if (typeof viewport.scrollTo === 'function') {
        viewport.scrollTo({ top: targetTop, behavior })
        return
      }
    }
  }
  if (typeof element.scrollIntoView === 'function') {
    element.scrollIntoView({ block: 'center', behavior })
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
        className="h-7 w-44 border-0 bg-transparent px-2 text-xs shadow-none focus-visible:outline-none focus-visible:ring-0 [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
      />
      {trimmed && (
        <>
          <span
            role="status"
            aria-live="polite"
            className="min-w-12 shrink-0 px-1 text-center text-xs text-muted-foreground tabular-nums"
          >
            {matchCount > 0 ? `${activeIndex + 1} / ${matchCount}` : t('reader_empty')}
          </span>
          <span aria-hidden="true" className="h-4 w-px bg-border/80" />
        </>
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
