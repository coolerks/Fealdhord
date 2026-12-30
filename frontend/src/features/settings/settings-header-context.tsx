import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useIsPresent } from 'motion/react'
import { clearSelectionWithin } from '@/app/TextSelection'
import { EASE_EXIT, EASE_STANDARD, EXIT_RATIO, useMotionMode } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

interface OverlayEntry {
  id: number
  onClose?: () => void
}

interface SettingsOverlayContextValue {
  overlayHost: HTMLDivElement | null
  fullscreen: boolean
  hasOverlay: boolean
  registerOverlay: (onClose?: () => void) => () => void
  closeTopOverlay: () => boolean
}

const activeOverlayClosers: Array<() => boolean> = []

/**
 * 尝试关闭当前处于激活状态的设置详情覆盖层。
 * 返回 true 表示已消费本次关闭动作（例如按 Esc 优先退出详情页，而非退出整个设置）。
 */
export function closeActiveSettingsOverlay(): boolean {
  for (let i = activeOverlayClosers.length - 1; i >= 0; i--) {
    if (activeOverlayClosers[i]?.()) return true
  }
  return false
}

export function registerGlobalOverlayCloser(closer: () => boolean): () => void {
  activeOverlayClosers.push(closer)
  return () => {
    const idx = activeOverlayClosers.lastIndexOf(closer)
    if (idx >= 0) activeOverlayClosers.splice(idx, 1)
  }
}

export const SettingsOverlayContext = createContext<SettingsOverlayContextValue>({
  overlayHost: null,
  fullscreen: false,
  hasOverlay: false,
  registerOverlay: () => () => {},
  closeTopOverlay: () => false,
})

export function useSettingsOverlay() {
  return useContext(SettingsOverlayContext)
}

export function createOverlayStackManager(onCountChange: (count: number) => void) {
  let nextId = 1
  const entries: OverlayEntry[] = []
  const registerOverlay = (onClose?: () => void) => {
    const id = nextId++
    entries.push({ id, onClose })
    onCountChange(entries.length)
    return () => {
      const idx = entries.findIndex(item => item.id === id)
      if (idx >= 0) {
        entries.splice(idx, 1)
        onCountChange(entries.length)
      }
    }
  }
  const closeTopOverlay = () => {
    const top = entries[entries.length - 1]
    if (!top?.onClose) return false
    top.onClose()
    return true
  }
  return { registerOverlay, closeTopOverlay }
}

function SlideOverlayLayer({
  className,
  onCaptureTrigger,
  children,
}: {
  className?: string
  onCaptureTrigger?: (active: Element | null) => void
  children: ReactNode
}) {
  const mode = useMotionMode()
  const present = useIsPresent()
  const layer = useRef<HTMLDivElement>(null)
  const onCaptureTriggerRef = useRef(onCaptureTrigger)

  useEffect(() => {
    onCaptureTriggerRef.current = onCaptureTrigger
  }, [onCaptureTrigger])

  useLayoutEffect(() => {
    const element = layer.current
    if (!element) return
    if (!present) {
      clearSelectionWithin(element)
      return
    }
    const active = document.activeElement
    if (!active || !element.contains(active)) {
      // 在抢占焦点前先将原触发元素上报给父覆盖层，避免父子 useLayoutEffect 执行顺序导致竞态
      onCaptureTriggerRef.current?.(active)
      const firstFocusable = element.querySelector<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )
      ;(firstFocusable ?? element).focus({ preventScroll: true })
    }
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
      tabIndex={-1}
      className={cn(
        'pointer-events-auto absolute inset-0 flex flex-col overflow-hidden bg-background shadow-[-1px_0_0_var(--border)] outline-none',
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
 * 底层市场列表保持挂载，覆盖期间自动退出交互和可访问树，返回时无缝恢复焦点、滚动位置与筛选状态。
 */
export function SettingsDetailOverlay({
  open,
  detailKey,
  onClose,
  children,
}: {
  open: boolean
  detailKey: string
  onClose?: () => void
  children: ReactNode
}) {
  const { overlayHost, hasOverlay, registerOverlay } = useSettingsOverlay()
  const onCloseRef = useRef(onClose)
  const triggerRef = useRef<HTMLElement | null>(null)
  const pendingRestoreRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  const captureTrigger = useCallback((active: Element | null) => {
    if (triggerRef.current) return
    if (
      active instanceof HTMLElement &&
      active !== document.body &&
      active !== document.documentElement &&
      (!overlayHost || !overlayHost.contains(active))
    ) {
      triggerRef.current = active
    }
  }, [overlayHost])

  useLayoutEffect(() => {
    if (!open) return
    pendingRestoreRef.current = null
    const unregister = registerOverlay(() => onCloseRef.current?.())
    return () => {
      pendingRestoreRef.current = triggerRef.current
      triggerRef.current = null
      unregister()
    }
  }, [open, registerOverlay])

  // 等底层解除 inert（hasOverlay 变为 false）后，若用户未主动聚焦到侧栏等新目标，精准还焦至原触发元素
  useEffect(() => {
    if (open || hasOverlay) return
    const restore = pendingRestoreRef.current
    if (!restore) return
    pendingRestoreRef.current = null
    const applyFocus = () => {
      if (!restore.isConnected || restore.closest('[inert]')) return
      const active = document.activeElement
      const shouldRestore =
        !active ||
        active === document.body ||
        active === document.documentElement ||
        (overlayHost !== null && overlayHost.contains(active)) ||
        Boolean(active.closest('[role=dialog]'))
      if (shouldRestore) {
        restore.focus({ preventScroll: true })
      }
    }
    applyFocus()
    const raf = requestAnimationFrame(applyFocus)
    return () => cancelAnimationFrame(raf)
  }, [open, hasOverlay, overlayHost])

  if (!overlayHost) {
    return open ? <>{children}</> : null
  }
  return createPortal(
    <AnimatePresence initial={false}>
      {open && (
        <SlideOverlayLayer key={detailKey} onCaptureTrigger={captureTrigger}>
          {children}
        </SlideOverlayLayer>
      )}
    </AnimatePresence>,
    overlayHost,
  )
}
