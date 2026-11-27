import { useRef, useState } from 'react'
import type { PointerEvent, KeyboardEvent } from 'react'
import { cn } from '@/lib/utils'

export function Splitter({ label, value, min, max, disabled = false, reverse = false, onResize, onCommit, onCollapse }: { label: string; value: number; min: number; max: number; disabled?: boolean; reverse?: boolean; onResize: (value: number | null) => void; onCommit: (value: number) => void; onCollapse?: () => void }) {
  const drag = useRef<{ x: number; width: number; pointerId: number } | null>(null)
  const [dragging, setDragging] = useState(false)
  const clamp = (next: number) => Math.max(min, Math.min(max, Math.round(next)))
  const deltaOf = (clientX: number, startX: number) => (reverse ? startX - clientX : clientX - startX)
  function finish(event: PointerEvent<HTMLDivElement>, commit: boolean) {
    const active = drag.current
    if (!active || active.pointerId !== event.pointerId) return
    drag.current = null
    setDragging(false)
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
    if (!commit || disabled) {
      onResize(null)
      return
    }
    const next = active.width + deltaOf(event.clientX, active.x)
    if (onCollapse && next <= min - 32) {
      onResize(null)
      onCollapse()
    } else {
      onCommit(clamp(next))
    }
  }
  function keyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (disabled) return
    const step = event.shiftKey ? 20 : 8
    let next: number
    switch (event.key) {
      case 'ArrowLeft':
        if (!reverse && value === min && onCollapse) {
          event.preventDefault()
          onCollapse()
          return
        }
        next = reverse ? value + step : value - step
        break
      case 'ArrowRight':
        if (reverse && value === min && onCollapse) {
          event.preventDefault()
          onCollapse()
          return
        }
        next = reverse ? value - step : value + step
        break
      case 'Home': next = min; break
      case 'End': next = max; break
      default: return
    }
    event.preventDefault(); next = clamp(next); onResize(next); onCommit(next)
  }
  return <div role="separator" aria-label={label} aria-orientation="vertical" aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} aria-disabled={disabled || undefined} tabIndex={disabled ? -1 : 0} className={cn('splitter', dragging && 'is-dragging')} onKeyDown={keyboard}
    onPointerDown={event => {
      if (disabled || event.button !== 0 || drag.current) return
      drag.current = { x: event.clientX, width: value, pointerId: event.pointerId }
      setDragging(true)
      event.currentTarget.setPointerCapture?.(event.pointerId)
    }}
    onPointerMove={event => {
      const active = drag.current
      if (!disabled && active && active.pointerId === event.pointerId) onResize(clamp(active.width + deltaOf(event.clientX, active.x)))
    }}
    onPointerUp={event => finish(event, true)}
    onPointerCancel={event => finish(event, false)}
    onLostPointerCapture={event => finish(event, false)} />
}
