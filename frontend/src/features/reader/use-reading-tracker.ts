import { useEffect } from 'react'
import type { RefObject } from 'react'
import * as libraryAPI from '../../../bindings/github.com/coolerks/Fealdhord/internal/library/service'

const IDLE_TIMEOUT_MS = 60_000
const FLUSH_INTERVAL_SECONDS = 15
const INTERACTION_EVENTS = ['keydown', 'pointerdown', 'wheel', 'touchstart', 'scroll'] as const

function createSessionID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `rs-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

/** 仅在阅读区可交互且窗口聚焦时采集，失焦或离开阅读区时结算已采集的时间。 */
export function useReadingTracker(
  articleID: string | undefined,
  readerRoot: RefObject<HTMLElement | null>,
  enabled: boolean,
) {
  useEffect(() => {
    if (!articleID || !enabled) return
    const sessionID = createSessionID()
    const startedAt = Date.now()
    let lastInteractionAt = startedAt
    let pendingSeconds = 0
    let observedAt = startedAt

    const visibleReader = () => {
      const reader = readerRoot.current
      if (reader?.isConnected && !reader.closest('[hidden], [inert], [aria-hidden="true"]')) return reader
    }

    const flush = () => {
      if (!pendingSeconds) return
      const delta = pendingSeconds
      pendingSeconds = 0
      void libraryAPI.RecordReadingHeartbeat({
        session_id: sessionID,
        article_id: articleID,
        delta_seconds: delta,
        session_started_at: startedAt,
        observed_at: observedAt,
      }).catch(() => {
        // 记录失败不打断正在进行的阅读。
      })
    }

    const markActive = (event: Event) => {
      if (event.target instanceof Node && visibleReader()?.contains(event.target)) {
        lastInteractionAt = Date.now()
      }
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush()
    }

    window.addEventListener('blur', flush)
    document.addEventListener('visibilitychange', onVisibility)
    for (const event of INTERACTION_EVENTS) {
      window.addEventListener(event, markActive, { passive: true, capture: true })
    }

    const timer = setInterval(() => {
      const now = Date.now()
      if (!document.hasFocus() || document.visibilityState === 'hidden' ||
          !visibleReader() || now - lastInteractionAt > IDLE_TIMEOUT_MS) {
        flush()
        return
      }
      // 不把主线程暂停或休眠造成的空白区间归入下一批。
      if (now - observedAt > 1_500) flush()
      observedAt = now
      pendingSeconds++
      if (pendingSeconds >= FLUSH_INTERVAL_SECONDS) flush()
    }, 1_000)

    return () => {
      clearInterval(timer)
      window.removeEventListener('blur', flush)
      document.removeEventListener('visibilitychange', onVisibility)
      for (const event of INTERACTION_EVENTS) {
        window.removeEventListener(event, markActive, true)
      }
      flush()
    }
  }, [articleID, enabled, readerRoot])
}
