import { useEffect, useRef, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { DURATION_FAST, DURATION_SUBTLE, EASE_STANDARD, useMotionMode } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

type MorphingContentProps = {
  /** 用于触发形变过渡的状态键（如 'copy' | 'copied'、'idle' | 'loading' | 'done'） */
  stateKey: string | number
  children: ReactNode
  className?: string
}

/**
 * 按钮内图标或文案的丝滑形变切换：
 * - full 模式：scale(0.86) + blur(2px) + opacity 150ms 交叉过渡
 * - subtle 模式：纯 opacity 交叉淡化
 * - off 模式：即时切换
 */
export function MorphingContent({ stateKey, children, className }: MorphingContentProps) {
  const motionMode = useMotionMode()

  if (motionMode === 'off') {
    return <span className={cn('inline-flex items-center justify-center gap-1.5', className)}>{children}</span>
  }

  const isSubtle = motionMode === 'subtle'
  const duration = (isSubtle ? DURATION_SUBTLE : DURATION_FAST) / 1000

  return (
    <span className={cn('relative inline-flex items-center justify-center', className)}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={stateKey}
          initial={isSubtle ? { opacity: 0 } : { opacity: 0, scale: 0.86, filter: 'blur(2px)' }}
          animate={isSubtle ? { opacity: 1 } : { opacity: 1, scale: 1, filter: 'blur(0px)' }}
          exit={isSubtle ? { opacity: 0 } : { opacity: 0, scale: 0.86, filter: 'blur(2px)' }}
          transition={{ duration, ease: EASE_STANDARD }}
          className="inline-flex items-center justify-center gap-1.5"
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

type ShakeContainerProps = {
  /** 每次变化（非 0 / 非空）时触发一次轻幅横向抖动 */
  trigger: number | string | null | undefined
  children: ReactNode
  className?: string
}

/**
 * 校验失败横向轻抖动容器（对应参考视频 00:04 错误反馈）
 */
export function ShakeContainer({ trigger, children, className }: ShakeContainerProps) {
  const ref = useRef<HTMLDivElement>(null)
  const prevRef = useRef(trigger)
  const motionMode = useMotionMode()

  useEffect(() => {
    const prev = prevRef.current
    prevRef.current = trigger
    if (!trigger || trigger === prev || motionMode !== 'full') return
    const el = ref.current
    if (!el?.animate) return
    const anim = el.animate(
      [
        { transform: 'translateX(0)' },
        { transform: 'translateX(-5px)' },
        { transform: 'translateX(4px)' },
        { transform: 'translateX(-3px)' },
        { transform: 'translateX(1.5px)' },
        { transform: 'translateX(0)' },
      ],
      { duration: 280, easing: 'cubic-bezier(0.36, 0.07, 0.19, 0.97)' },
    )
    return () => anim.cancel()
  }, [trigger, motionMode])

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}
