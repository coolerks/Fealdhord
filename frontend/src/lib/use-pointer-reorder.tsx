import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { GripVertical } from 'lucide-react'

export interface PointerDropTarget<P extends string> {
  id: string
  position: P
}

export interface PointerDragGhost {
  label: string
  x: number
  y: number
}

interface PendingDrag {
  id: string
  label: string
  pointerId: number
  startX: number
  startY: number
  active: boolean
}

const INTERACTIVE_SELECTOR = 'button, a, input, textarea, select, [role="button"], [role="switch"], [contenteditable="true"]'
const DRAG_THRESHOLD_PX = 5
const EDGE_SCROLL_ZONE_PX = 48
const EDGE_SCROLL_MAX_STEP = 12

function findScrollContainer(element: HTMLElement | null): HTMLElement | null {
  let node = element?.parentElement ?? null
  while (node) {
    const style = window.getComputedStyle(node)
    if ((style.overflowY === 'auto' || style.overflowY === 'scroll') && node.scrollHeight > node.clientHeight) {
      return node
    }
    node = node.parentElement
  }
  return null
}

/**
 * 基于 Pointer Events 的列表拖拽排序 Hook，绕开 HTML5 原生 Drag & Drop 在 Windows WebView2
 * Composition Hosting 模式下的失效问题，同时支持边缘自动滚动、Escape 取消与任意落点模式。
 */
export function usePointerReorder<P extends string>({
  enabled,
  resolvePosition,
  onCommit,
}: {
  enabled: boolean
  resolvePosition: (dragId: string, targetId: string, ratio: number) => P | null
  onCommit: (dragId: string, targetId: string, position: P) => void
}) {
  const listRef = useRef<HTMLUListElement | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const [dropTarget, setDropTarget] = useState<PointerDropTarget<P> | null>(null)
  const [ghost, setGhost] = useState<PointerDragGhost | null>(null)

  const pendingRef = useRef<PendingDrag | null>(null)
  const dropTargetRef = useRef<PointerDropTarget<P> | null>(null)
  const lastClientRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 })
  const scrollRafRef = useRef<number | null>(null)
  const prevBodyStyleRef = useRef<{ userSelect: string; cursor: string } | null>(null)
  const resolveRef = useRef(resolvePosition)
  const commitRef = useRef(onCommit)

  useEffect(() => {
    resolveRef.current = resolvePosition
    commitRef.current = onCommit
  }, [resolvePosition, onCommit])

  const updateDropTarget = useCallback((clientY: number) => {
    const pending = pendingRef.current
    const list = listRef.current
    if (!pending?.active || !list) return

    const items = Array.from(list.querySelectorAll<HTMLElement>('[data-reorder-id]'))
    if (items.length === 0) return

    let matched: HTMLElement | null = null
    let matchedRect: DOMRect | null = null
    for (const item of items) {
      const rect = item.getBoundingClientRect()
      if (clientY >= rect.top && clientY <= rect.bottom) {
        matched = item
        matchedRect = rect
        break
      }
    }
    if (!matched) {
      const firstRect = items[0].getBoundingClientRect()
      const lastRect = items[items.length - 1].getBoundingClientRect()
      if (clientY < firstRect.top) {
        matched = items[0]
        matchedRect = firstRect
      } else if (clientY > lastRect.bottom) {
        matched = items[items.length - 1]
        matchedRect = lastRect
      }
    }
    if (!matched || !matchedRect) {
      dropTargetRef.current = null
      setDropTarget(null)
      return
    }

    const targetId = matched.dataset.reorderId
    if (!targetId || targetId === pending.id) {
      dropTargetRef.current = null
      setDropTarget(null)
      return
    }
    const rawRatio = matchedRect.height > 0 ? (clientY - matchedRect.top) / matchedRect.height : 0.5
    const ratio = Math.max(0, Math.min(1, rawRatio))
    const position = resolveRef.current(pending.id, targetId, ratio)
    if (!position) {
      dropTargetRef.current = null
      setDropTarget(null)
      return
    }
    const next: PointerDropTarget<P> = { id: targetId, position }
    const prev = dropTargetRef.current
    if (!prev || prev.id !== next.id || prev.position !== next.position) {
      dropTargetRef.current = next
      setDropTarget(next)
    }
  }, [])

  const stopAutoScroll = useCallback(() => {
    if (scrollRafRef.current !== null) {
      window.cancelAnimationFrame(scrollRafRef.current)
      scrollRafRef.current = null
    }
  }, [])

  const resetImperative = useCallback(() => {
    stopAutoScroll()
    pendingRef.current = null
    dropTargetRef.current = null
    if (prevBodyStyleRef.current) {
      document.body.style.userSelect = prevBodyStyleRef.current.userSelect
      document.body.style.cursor = prevBodyStyleRef.current.cursor
      prevBodyStyleRef.current = null
    }
  }, [stopAutoScroll])

  const cleanup = useCallback(() => {
    resetImperative()
    setDragId(null)
    setDropTarget(null)
    setGhost(null)
  }, [resetImperative])

  const cleanupListenersRef = useRef<(() => void) | null>(null)

  const detachListeners = useCallback(() => {
    cleanupListenersRef.current?.()
    cleanupListenersRef.current = null
  }, [])

  useEffect(() => {
    if (!enabled && pendingRef.current) {
      detachListeners()
      resetImperative()
    }
  }, [enabled, detachListeners, resetImperative])

  useEffect(() => {
    return () => {
      detachListeners()
      resetImperative()
    }
  }, [detachListeners, resetImperative])

  const onItemPointerDown = useCallback((id: string, label: string) => {
    return (event: ReactPointerEvent<HTMLElement>) => {
      if (!enabled) return
      if (event.pointerType === 'mouse' && event.button !== 0) return
      const target = event.target as HTMLElement | null
      if (target?.closest(INTERACTIVE_SELECTOR)) return

      detachListeners()
      pendingRef.current = {
        id,
        label,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        active: false,
      }
      lastClientRef.current = { x: event.clientX, y: event.clientY }

      const startAutoScrollLoop = () => {
        if (scrollRafRef.current !== null) return
        const tick = () => {
          const pending = pendingRef.current
          if (!pending?.active) {
            scrollRafRef.current = null
            return
          }
          const scroller = findScrollContainer(listRef.current)
          if (!scroller) {
            scrollRafRef.current = null
            return
          }
          const rect = scroller.getBoundingClientRect()
          const y = lastClientRef.current.y
          let delta = 0
          if (y < rect.top + EDGE_SCROLL_ZONE_PX) {
            const strength = Math.max(0.15, (rect.top + EDGE_SCROLL_ZONE_PX - y) / EDGE_SCROLL_ZONE_PX)
            delta = -Math.ceil(EDGE_SCROLL_MAX_STEP * Math.min(1, strength))
          } else if (y > rect.bottom - EDGE_SCROLL_ZONE_PX) {
            const strength = Math.max(0.15, (y - (rect.bottom - EDGE_SCROLL_ZONE_PX)) / EDGE_SCROLL_ZONE_PX)
            delta = Math.ceil(EDGE_SCROLL_MAX_STEP * Math.min(1, strength))
          }
          if (delta !== 0) {
            scroller.scrollTop += delta
            updateDropTarget(y)
            scrollRafRef.current = window.requestAnimationFrame(tick)
          } else {
            scrollRafRef.current = null
          }
        }
        scrollRafRef.current = window.requestAnimationFrame(tick)
      }

      const handlePointerMove = (moveEvent: PointerEvent) => {
        const pending = pendingRef.current
        if (!pending || moveEvent.pointerId !== pending.pointerId) return
        lastClientRef.current = { x: moveEvent.clientX, y: moveEvent.clientY }

        if (!pending.active) {
          const distance = Math.hypot(moveEvent.clientX - pending.startX, moveEvent.clientY - pending.startY)
          if (distance < DRAG_THRESHOLD_PX) return
          pending.active = true
          prevBodyStyleRef.current = {
            userSelect: document.body.style.userSelect,
            cursor: document.body.style.cursor,
          }
          document.body.style.userSelect = 'none'
          document.body.style.cursor = 'grabbing'
          setDragId(pending.id)
        }

        moveEvent.preventDefault()
        setGhost({ label: pending.label, x: moveEvent.clientX, y: moveEvent.clientY })
        updateDropTarget(moveEvent.clientY)
        startAutoScrollLoop()
      }

      const finish = (commit: boolean) => {
        const pending = pendingRef.current
        const drop = dropTargetRef.current
        const wasActive = Boolean(pending?.active)
        detachListeners()
        cleanup()
        if (wasActive) {
          const suppressClick = (clickEvent: MouseEvent) => {
            clickEvent.preventDefault()
            clickEvent.stopPropagation()
          }
          window.addEventListener('click', suppressClick, { capture: true, once: true })
          window.setTimeout(() => window.removeEventListener('click', suppressClick, { capture: true }), 120)
        }
        if (commit && wasActive && pending && drop) {
          commitRef.current(pending.id, drop.id, drop.position)
        }
      }

      const handlePointerUp = (upEvent: PointerEvent) => {
        const pending = pendingRef.current
        if (!pending || upEvent.pointerId !== pending.pointerId) return
        finish(true)
      }

      const handlePointerCancel = (cancelEvent: PointerEvent) => {
        const pending = pendingRef.current
        if (!pending || cancelEvent.pointerId !== pending.pointerId) return
        finish(false)
      }

      const handleKeyDown = (keyEvent: KeyboardEvent) => {
        if (keyEvent.key === 'Escape') {
          keyEvent.preventDefault()
          finish(false)
        }
      }

      window.addEventListener('pointermove', handlePointerMove, { passive: false })
      window.addEventListener('pointerup', handlePointerUp)
      window.addEventListener('pointercancel', handlePointerCancel)
      window.addEventListener('keydown', handleKeyDown, { capture: true })

      cleanupListenersRef.current = () => {
        window.removeEventListener('pointermove', handlePointerMove)
        window.removeEventListener('pointerup', handlePointerUp)
        window.removeEventListener('pointercancel', handlePointerCancel)
        window.removeEventListener('keydown', handleKeyDown, { capture: true })
      }
    }
  }, [enabled, detachListeners, cleanup, updateDropTarget])

  const setListElement = useCallback((node: HTMLUListElement | null) => {
    listRef.current = node
  }, [])

  return {
    setListElement,
    dragId: enabled ? dragId : null,
    dropTarget: enabled ? dropTarget : null,
    ghost: enabled ? ghost : null,
    onItemPointerDown,
  }
}

export function ReorderGhost({ ghost }: { ghost: PointerDragGhost | null }) {
  if (!ghost || typeof document === 'undefined') return null
  return createPortal(
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-50 flex max-w-64 items-center gap-1.5 rounded-lg border border-border bg-popover/95 px-2.5 py-1.5 text-xs font-medium text-popover-foreground shadow-lg backdrop-blur-sm"
      style={{ transform: `translate3d(${Math.round(ghost.x + 12)}px, ${Math.round(ghost.y + 12)}px, 0)` }}
    >
      <GripVertical className="size-3.5 shrink-0 text-muted-foreground" />
      <span className="truncate">{ghost.label}</span>
    </div>,
    document.body,
  )
}
