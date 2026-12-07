import { act, fireEvent, render, screen } from '@testing-library/react'
import { useRef } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import * as libraryAPI from '../../../bindings/github.com/coolerks/Fealdhord/internal/library/service'
import { useReadingTracker } from './use-reading-tracker'

function ReadingArea({ enabled, covered }: { enabled: boolean; covered: boolean }) {
  const reader = useRef<HTMLElement>(null)
  useReadingTracker('reading', reader, enabled)
  return <>
    <main hidden={covered} inert={covered}>
      <aside ref={reader} className="reader-pane">正文</aside>
    </main>
    <button type="button">设置操作</button>
  </>
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

it('在进入设置时结算活跃秒数，隐藏期间跳过采样，回到阅读区才开启下一会话', () => {
  vi.useFakeTimers()
  vi.spyOn(document, 'hasFocus').mockReturnValue(true)
  const record = vi.spyOn(libraryAPI, 'RecordReadingHeartbeat').mockResolvedValue({ ok: true, request_id: 'test' })
  const view = render(<ReadingArea enabled covered={false} />)
  act(() => { vi.advanceTimersByTime(8_000) })
  view.rerender(<ReadingArea enabled={false} covered />)
  expect(record).toHaveBeenCalledTimes(1)
  const first = record.mock.calls[0][0]
  expect(first.delta_seconds).toBe(8)
  expect(first.observed_at - first.session_started_at).toBe(8_000)

  fireEvent.pointerDown(screen.getByRole('button', { name: '设置操作' }))
  act(() => { vi.advanceTimersByTime(30_000) })
  expect(record).toHaveBeenCalledTimes(1)

  view.rerender(<ReadingArea enabled covered />)
  act(() => { vi.advanceTimersByTime(20_000) })
  expect(record).toHaveBeenCalledTimes(1)
  view.rerender(<ReadingArea enabled covered={false} />)
  act(() => { vi.advanceTimersByTime(15_000) })
  expect(record).toHaveBeenCalledTimes(2)
  const resumed = record.mock.calls[1][0]
  expect(resumed.delta_seconds).toBe(15)
  expect(resumed.session_id).not.toBe(first.session_id)
  expect(resumed.session_started_at).toBeGreaterThan(first.observed_at)
})

it('阅读区之外的操作不会续期空闲计时', () => {
  vi.useFakeTimers()
  vi.spyOn(document, 'hasFocus').mockReturnValue(true)
  const record = vi.spyOn(libraryAPI, 'RecordReadingHeartbeat').mockResolvedValue({ ok: true, request_id: 'test' })
  render(<ReadingArea enabled covered={false} />)
  act(() => { vi.advanceTimersByTime(60_000) })
  expect(record).toHaveBeenCalledTimes(4)
  fireEvent.pointerDown(screen.getByRole('button', { name: '设置操作' }))
  act(() => { vi.advanceTimersByTime(15_000) })
  expect(record).toHaveBeenCalledTimes(4)
})
