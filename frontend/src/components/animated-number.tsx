import { useLayoutEffect, useRef, useState } from 'react'
import { DURATION_FAST, DURATION_SUBTLE, EASE_STANDARD_CSS, useMotionMode, type MotionMode } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

function DigitSlot({ char, dir, motionMode }: { char: string; dir: 1 | -1; motionMode: MotionMode }) {
  const ref = useRef<HTMLSpanElement>(null)
  const prevCharRef = useRef(char)

  useLayoutEffect(() => {
    const prev = prevCharRef.current
    prevCharRef.current = char
    if (prev === char || motionMode === 'off') return
    const el = ref.current
    if (!el?.animate) return
    const isFull = motionMode === 'full'
    const anim = el.animate(
      isFull
        ? [
            { transform: `translateY(${dir * 75}%)`, opacity: 0.15, filter: 'blur(1px)' },
            { transform: 'translateY(0%)', opacity: 1, filter: 'blur(0px)' },
          ]
        : [{ opacity: 0.25 }, { opacity: 1 }],
      {
        duration: isFull ? DURATION_FAST + 30 : DURATION_SUBTLE,
        easing: EASE_STANDARD_CSS,
      },
    )
    return () => anim.cancel()
  }, [char, dir, motionMode])

  return (
    <span className="relative inline-block overflow-hidden align-baseline" style={{ lineHeight: 'inherit' }}>
      <span ref={ref} className="inline-block will-change-transform">
        {char}
      </span>
    </span>
  )
}

type AnimatedNumberProps = {
  value: number
  /** 可选格式化函数（例如千分位、带单位等），默认直接转为字符串 */
  format?: (value: number) => string
  className?: string
}

/**
 * 按位独立滚动数字（Per-digit Rolling Number）：
 * - 使用 tabular-nums 保证数字等宽零跳动
 * - 仅对发生变化的数位按增减方向上下滚入，未变化数位保持静止
 * - 不残留退出节点，确保 textContent 始终与展示值一致
 */
export function AnimatedNumber({ value, format, className }: AnimatedNumberProps) {
  const motionMode = useMotionMode()
  const [track, setTrack] = useState<{ prev: number; dir: 1 | -1 }>({ prev: value, dir: 1 })

  let dir = track.dir
  if (track.prev !== value) {
    dir = value > track.prev ? 1 : -1
    setTrack({ prev: value, dir })
  }

  const formatted = format ? format(value) : String(value)

  if (motionMode === 'off') {
    return <span className={cn('tabular-nums', className)}>{formatted}</span>
  }

  const chars = Array.from(formatted)

  return (
    <span className={cn('inline-flex items-baseline tabular-nums', className)} aria-label={formatted}>
      {chars.map((char, index) => {
        // 从右向左编号，确保 9 -> 10 时个位对齐、高位自然出现
        const slotKey = `pos-${chars.length - 1 - index}`
        const isDigit = char >= '0' && char <= '9'
        if (!isDigit) {
          return (
            <span key={`${slotKey}-sep-${char}`} className="inline-block">
              {char}
            </span>
          )
        }
        return <DigitSlot key={slotKey} char={char} dir={dir} motionMode={motionMode} />
      })}
    </span>
  )
}
