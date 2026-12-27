import { useUI } from '@/i18n'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Splitter } from '@/components/splitter'
import { useWorkspace } from '@/stores/workspace'
import { cn } from '@/lib/utils'
import { DURATION_NORMAL, DURATION_NORMAL_EXIT, EASE_EXIT, EASE_STANDARD } from '@/lib/motion-tokens'
import { closeInlineChat, openGlobalConversation, useChatTarget } from './chat-scope'
import { InlineChatSession } from './ChatDialog'

const MIN_WIDTH = 320
const MAX_WIDTH = 760
const MIN_HEIGHT = 360
const MAX_HEIGHT = 960
const DOCK_MIN_CONTAINER_WIDTH = 780

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, Math.round(value)))
}

export function InlineChatPanel({
  containerRef,
  motionMode,
  hidden = false,
}: {
  containerRef: React.RefObject<HTMLElement | null>
  motionMode: 'full' | 'subtle' | 'off'
  hidden?: boolean
}) {
  const uiText = useUI()
  const inlineOpen = useChatTarget(state => state.inlineOpen)
  const inlineContext = useChatTarget(state => state.inlineContext)
  const readerGalleryOpen = useChatTarget(state => state.readerGalleryOpen)
  const preferences = useWorkspace(state => state.preferences)
  const patch = useWorkspace(state => state.patch)

  const [containerSize, setContainerSize] = useState({ width: 1200, height: 800 })
  const [floatingWidthDraft, setFloatingWidthDraft] = useState<number | null>(null)
  const [floatingHeightDraft, setFloatingHeightDraft] = useState<number | null>(null)
  const [dockedWidthDraft, setDockedWidthDraft] = useState<number | null>(null)
  const [measuredWidth, setMeasuredWidth] = useState(420)
  const panelRef = useRef<HTMLElement>(null)

  const visible = Boolean(inlineOpen && inlineContext && !readerGalleryOpen && !hidden)

  useLayoutEffect(() => {
    const el = containerRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const update = () => {
      setContainerSize({ width: el.clientWidth || 1200, height: el.clientHeight || 800 })
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [containerRef])

  useEffect(() => {
    const el = panelRef.current
    if (!visible || !el || typeof ResizeObserver === 'undefined') return
    const update = () => {
      if (el.clientWidth > 0) setMeasuredWidth(el.clientWidth)
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [visible])

  const preferredMode = preferences?.inline_chat_mode === 'docked' ? 'docked' : 'floating'
  const canDock = containerSize.width >= DOCK_MIN_CONTAINER_WIDTH
  const effectiveMode: 'floating' | 'docked' = preferredMode === 'docked' && canDock ? 'docked' : 'floating'

  const savedFloatingWidth = preferences?.inline_chat_floating_width ?? 420
  const savedFloatingHeight = preferences?.inline_chat_floating_height ?? 560
  const savedDockedWidth = preferences?.inline_chat_docked_width ?? 420

  const maxFloatingWidth = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, containerSize.width - 32))
  const maxFloatingHeight = Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, containerSize.height - 64))
  const maxDockedWidth = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, Math.floor(containerSize.width * 0.58)))

  const floatingWidth = clamp(floatingWidthDraft ?? savedFloatingWidth, MIN_WIDTH, maxFloatingWidth)
  const floatingHeight = clamp(floatingHeightDraft ?? savedFloatingHeight, MIN_HEIGHT, maxFloatingHeight)
  const dockedWidth = clamp(dockedWidthDraft ?? savedDockedWidth, MIN_WIDTH, maxDockedWidth)

  const theme = preferences?.chat_code_theme ?? 'app'
  const animatePanel = motionMode !== 'off'
  const isResizingDocked = dockedWidthDraft !== null

  function toggleMode() {
    const next = preferredMode === 'floating' ? 'docked' : 'floating'
    patch({ inline_chat_mode: next })
  }

  function startFloatingResize(axis: 'width' | 'height' | 'both') {
    return (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.button !== 0) return
      event.preventDefault()
      const startX = event.clientX
      const startY = event.clientY
      const initialW = floatingWidth
      const initialH = floatingHeight
      let latestW = initialW
      let latestH = initialH

      const onMove = (moveEvent: PointerEvent) => {
        if (axis === 'width' || axis === 'both') {
          latestW = clamp(initialW + (startX - moveEvent.clientX), MIN_WIDTH, maxFloatingWidth)
          setFloatingWidthDraft(latestW)
        }
        if (axis === 'height' || axis === 'both') {
          latestH = clamp(initialH + (startY - moveEvent.clientY), MIN_HEIGHT, maxFloatingHeight)
          setFloatingHeightDraft(latestH)
        }
      }
      const onUp = () => {
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
        window.removeEventListener('pointercancel', onUp)
        const updates: Record<string, number> = {}
        if (axis === 'width' || axis === 'both') {
          updates.inline_chat_floating_width = latestW
          setFloatingWidthDraft(null)
        }
        if (axis === 'height' || axis === 'both') {
          updates.inline_chat_floating_height = latestH
          setFloatingHeightDraft(null)
        }
        patch(updates)
      }
      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp)
      window.addEventListener('pointercancel', onUp)
    }
  }

  const inlineProps = inlineContext ? {
    kind: inlineContext.kind,
    id: inlineContext.id,
    label: inlineContext.label,
    mode: effectiveMode,
    theme,
    motionMode,
    panelWidth: measuredWidth || (effectiveMode === 'floating' ? floatingWidth : dockedWidth),
    onToggleMode: toggleMode,
    onOpenInWorkspace: (conversationId?: string) => openGlobalConversation(conversationId),
    onClose: closeInlineChat,
  } : null

  if (!animatePanel && (!visible || !inlineProps)) return null

  const dockedNode = visible && inlineProps && effectiveMode === 'docked' ? (
    <motion.div
      key="inline-chat-docked"
      className="inline-chat-docked-shell"
      initial={animatePanel ? { width: 0, opacity: 0 } : false}
      animate={{ width: dockedWidth, opacity: 1, transition: !animatePanel || isResizingDocked ? { duration: 0 } : { duration: DURATION_NORMAL / 1000, ease: EASE_STANDARD } }}
      exit={animatePanel ? { width: 0, opacity: 0, transition: { duration: DURATION_NORMAL_EXIT / 1000, ease: EASE_EXIT } } : undefined}
    >
      <Splitter
        reverse
        label={uiText('inlineChat_width')}
        value={dockedWidth}
        min={MIN_WIDTH}
        max={maxDockedWidth}
        onResize={setDockedWidthDraft}
        onCommit={next => {
          patch({ inline_chat_docked_width: clamp(next, MIN_WIDTH, MAX_WIDTH) })
          setDockedWidthDraft(null)
        }}
        onCollapse={() => {
          setDockedWidthDraft(null)
          closeInlineChat()
        }}
      />
      <aside
        ref={panelRef}
        className="inline-chat-panel inline-chat-docked"
        aria-label={uiText('inlineChat_side')}
        data-inline-chat="docked"
        style={{ '--inline-chat-width': `${dockedWidth}px` } as CSSProperties}
      >
        <InlineChatSession inline={inlineProps} />
      </aside>
    </motion.div>
  ) : null

  const floatingNode = visible && inlineProps && effectiveMode === 'floating' ? (
    <motion.aside
      key="inline-chat-floating"
      ref={panelRef}
      className={cn('inline-chat-panel inline-chat-floating')}
      aria-label={uiText('inlineChat_window')}
      data-inline-chat="floating"
      style={{
        width: `${floatingWidth}px`,
        height: `${floatingHeight}px`,
        transformOrigin: 'bottom right',
      }}
      initial={animatePanel ? { opacity: 0, scale: 0.94, y: 12 } : false}
      animate={{ opacity: 1, scale: 1, y: 0, transition: animatePanel ? { duration: DURATION_NORMAL / 1000, ease: EASE_STANDARD } : { duration: 0 } }}
      exit={animatePanel ? { opacity: 0, scale: 0.95, y: 10, transition: { duration: DURATION_NORMAL_EXIT / 1000, ease: EASE_EXIT } } : undefined}
    >
      <div
        className="inline-chat-resize-left"
        role="separator"
        aria-orientation="vertical"
        aria-label={uiText('inlineChat_resizeX')}
        onPointerDown={startFloatingResize('width')}
      />
      <div
        className="inline-chat-resize-top"
        role="separator"
        aria-orientation="horizontal"
        aria-label={uiText('inlineChat_resizeY')}
        onPointerDown={startFloatingResize('height')}
      />
      <div
        className="inline-chat-resize-corner"
        aria-hidden="true"
        onPointerDown={startFloatingResize('both')}
      />
      <InlineChatSession inline={inlineProps} />
    </motion.aside>
  ) : null

  return (
    <AnimatePresence initial={false}>
      {dockedNode ?? floatingNode}
    </AnimatePresence>
  )
}
