import type { ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { DURATION_NORMAL_EXIT, DURATION_SUBTLE, EASE_EXIT, SPRING_COLLAPSE, useMotionMode } from '@/lib/motion-tokens'

type AnimatedCollapseProps = {
  open: boolean
  children: ReactNode
  className?: string
  contentClassName?: string
  /** 是否在初始挂载时跳过入场动画（默认 true，避免首屏闪烁） */
  skipInitial?: boolean
}

/**
 * 平滑展开/折叠容器：
 * - full 模式：height 0 -> auto 弹簧撑开 + 柔和位移淡入，退出采用更快加速曲线，支持连续点击中断
 * - subtle 模式：纯淡入淡出，无高度与位移补间
 * - off 模式：即时挂载/卸载
 */
export function AnimatedCollapse({
  open,
  children,
  className,
  contentClassName,
  skipInitial = true,
}: AnimatedCollapseProps) {
  const motionMode = useMotionMode()

  if (motionMode === 'off') {
    if (!open) return null
    return <div className={className}>{contentClassName ? <div className={contentClassName}>{children}</div> : children}</div>
  }

  if (motionMode === 'subtle') {
    return (
      <AnimatePresence initial={!skipInitial}>
        {open && (
          <motion.div
            key="collapse-subtle"
            initial={{ opacity: 0.01 }}
            animate={{ opacity: 1, transition: { duration: DURATION_SUBTLE / 1000 } }}
            exit={{ opacity: 0, transition: { duration: (DURATION_SUBTLE * 0.65) / 1000 } }}
            className={className}
          >
            {contentClassName ? <div className={contentClassName}>{children}</div> : children}
          </motion.div>
        )}
      </AnimatePresence>
    )
  }

  return (
    <AnimatePresence initial={!skipInitial}>
      {open && (
        <motion.div
          key="collapse-full"
          initial={{ height: 0, opacity: 0.01, overflow: 'hidden' }}
          animate={{
            height: 'auto',
            opacity: 1,
            transition: {
              height: SPRING_COLLAPSE,
              opacity: { duration: 0.18, ease: [0.22, 1, 0.36, 1] },
            },
            transitionEnd: { overflow: 'visible' },
          }}
          exit={{
            height: 0,
            opacity: 0,
            overflow: 'hidden',
            transition: {
              height: { duration: DURATION_NORMAL_EXIT / 1000, ease: EASE_EXIT },
              opacity: { duration: 0.1, ease: EASE_EXIT },
            },
          }}
          className={className}
        >
          <motion.div
            initial={{ y: -4 }}
            animate={{ y: 0, transition: SPRING_COLLAPSE }}
            exit={{ y: -3, transition: { duration: DURATION_NORMAL_EXIT / 1000, ease: EASE_EXIT } }}
            className={contentClassName}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
