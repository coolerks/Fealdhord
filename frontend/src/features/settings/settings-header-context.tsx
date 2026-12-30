import { createContext, useContext, useLayoutEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useIsPresent } from 'motion/react'
import { clearSelectionWithin } from '@/app/TextSelection'
import { EASE_EXIT, EASE_STANDARD, EXIT_RATIO, useMotionMode } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

interface SettingsOverlayContextValue {
  overlayHost: HTMLDivElement | null
  fullscreen: boolean
}

export const SettingsOverlayContext = createContext<SettingsOverlayContextValue>({
  overlayHost: null,
  fullscreen: false,
})

export function useSettingsOverlay() {
  return useContext(SettingsOverlayContext)
}

function SlideOverlayLayer({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  const mode = useMotionMode()
  const present = useIsPresent()
  const layer = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const element = layer.current
    if (!element) return
    if (!present) clearSelectionWithin(element)
    return () => clearSelectionWithin(element)
  }, [present])

  const outside = mode === 'full' ? { x: '100%', opacity: 1 } : { x: '0%', opacity: 0 }
  const inside = { x: '0%', opacity: 1 }
  const withTiming = (target: typeof inside, exiting = false) => {
    if (mode !== 'full') return target
    const width = layer.current?.offsetWidth ?? 0
    const baseMs = 220 + Math.max(0, width - 400) * 0.15
    const duration = (exiting ? baseMs * EXIT_RATIO : baseMs) / 1000
    return { ...target, transition: { duration, ease: exiting ? EASE_EXIT : EASE_STANDARD } }
  }

  return (
    <motion.div
      ref={layer}
      className={cn(
        'pointer-events-auto absolute inset-0 flex flex-col overflow-hidden bg-background shadow-[-1px_0_0_var(--border)]',
        className,
      )}
      inert={!present}
      aria-hidden={!present || undefined}
      variants={{ enterDetail: () => withTiming(inside, false), exitDetail: () => withTiming(outside, true) }}
      initial={mode === 'off' ? false : outside}
      animate="enterDetail"
      exit={mode === 'off' ? undefined : 'exitDetail'}
    >
      {children}
    </motion.div>
  )
}

/**
 * 与文章列表 ↔ 文章阅读器（ReaderTransition）完全一致的右侧推入 / 推出覆盖层。
 * 底层市场列表保持挂载，返回时无缝恢复滚动位置与筛选状态。
 */
export function SettingsDetailOverlay({
  open,
  detailKey,
  children,
}: {
  open: boolean
  detailKey: string
  children: ReactNode
}) {
  const { overlayHost } = useSettingsOverlay()
  if (!overlayHost) {
    return open ? <>{children}</> : null
  }
  return createPortal(
    <AnimatePresence initial={false}>
      {open && (
        <SlideOverlayLayer key={detailKey}>
          {children}
        </SlideOverlayLayer>
      )}
    </AnimatePresence>,
    overlayHost,
  )
}
