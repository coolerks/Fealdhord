import { useLayoutEffect, useRef } from 'react'
import { DURATION_FAST, EASE_STANDARD_CSS, readMotionMode } from '@/lib/motion-tokens'

export function AnimatedNumber({
  value,
  className,
}: {
  value: number
  className?: string
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const prevRef = useRef(value)

  useLayoutEffect(() => {
    const prev = prevRef.current
    prevRef.current = value
    if (prev === value) return
    const el = ref.current
    const motionMode = readMotionMode()
    if (!el?.animate || motionMode === 'off') return
    const dir = value > prev ? 1 : -1
    const offset = motionMode === 'full' ? dir * 4 : 0
    const anim = el.animate(
      [
        { opacity: 0.25, ...(offset ? { translate: `0 ${offset}px` } : {}) },
        { opacity: 1, ...(offset ? { translate: '0 0' } : {}) },
      ],
      { duration: motionMode === 'subtle' ? 90 : DURATION_FAST, easing: EASE_STANDARD_CSS },
    )
    return () => anim.cancel()
  }, [value])

  return (
    <span ref={ref} className={className}>
      {value}
    </span>
  )
}
