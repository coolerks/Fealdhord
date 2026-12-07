import { useEffect } from 'react'
import type { RefObject } from 'react'
import * as libraryAPI from '../../../bindings/github.com/coolerks/Fealdhord/internal/library/service'

const IDLE_TIMEOUT_MS = 60_000
const FLUSH_INTERVAL_SECONDS = 15

function createSessionID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `rs-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

/**
 * 仅在阅读器打开、窗口处于前台活跃且 60 秒内有真实交互时累计阅读秒数，
 * 每 15 秒及切文章/失焦/卸载时上报一次心跳给后端落库。
 */
export function useReadingTracker(
  articleID: string | undefined,
  scrollContainerRef: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    if (!articleID) return
    const sessionID = createSessionID()
    let lastInteractionAt = Date.now()
    let windowFocused = typeof document === 'undefined'
      ? true
      : document.visibilityState !== 'hidden' && (typeof document.hasFocus !== 'function' || document.hasFocus())
    let pendingSeconds = 0

    const flush = () => {
      if (pendingSeconds <= 0) return
      const delta = pendingSeconds
      pendingSeconds = 0
      void libraryAPI.RecordReadingHeartbeat({
        session_id: sessionID,
        article_id: articleID,
        delta_seconds: delta,
      }).catch(() => {
        // 心跳上报失败不影响正常阅读
      })
    }

    const markActive = () => {
      lastInteractionAt = Date.now()
    }
    const handleFocus = () => {
      windowFocused = true
      lastInteractionAt = Date.now()
    }
    const handleBlur = () => {
      windowFocused = false
      flush()
    }
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        windowFocused = false
        flush()
      } else {
        windowFocused = true
        lastInteractionAt = Date.now()
      }
    }

    const scroller = scrollContainerRef.current
    window.addEventListener('focus', handleFocus)
    window.addEventListener('blur', handleBlur)
    window.addEventListener('keydown', markActive, { passive: true })
    window.addEventListener('pointerdown', markActive, { passive: true })
    window.addEventListener('wheel', markActive, { passive: true })
    window.addEventListener('touchstart', markActive, { passive: true })
    document.addEventListener('visibilitychange', handleVisibility)
    scroller?.addEventListener('scroll', markActive, { passive: true })

    const timer = setInterval(() => {
      if (!windowFocused) return
      if (document.visibilityState === 'hidden') return
      if (Date.now() - lastInteractionAt > IDLE_TIMEOUT_MS) return
      pendingSeconds += 1
      if (pendingSeconds >= FLUSH_INTERVAL_SECONDS) {
        flush()
      }
    }, 1000)

    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', handleFocus)
      window.removeEventListener('blur', handleBlur)
      window.removeEventListener('keydown', markActive)
      window.removeEventListener('pointerdown', markActive)
      window.removeEventListener('wheel', markActive)
      window.removeEventListener('touchstart', markActive)
      document.removeEventListener('visibilitychange', handleVisibility)
      scroller?.removeEventListener('scroll', markActive)
      flush()
    }
  }, [articleID, scrollContainerRef])
}
