import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { createRef, StrictMode } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { ReaderSearchPulseOverlay } from './ReaderFindBar'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

it('tracks the body match through dialog dismissal, scrolling and image reflow', () => {
  vi.useFakeTimers()
  const viewport = createRef<HTMLDivElement>()
  const article = createRef<HTMLElement>()
  const done = vi.fn()
  const { container } = render(
    <StrictMode>
      <div aria-hidden="true">
        <div ref={viewport}>
          <ReaderSearchPulseOverlay request={{ query: 'match', mode: 'pulse', nonce: 1 }}
            loading={false} containerRef={article} viewportRef={viewport} contentKey="a" onDone={done} />
          <article ref={article}>
            <h1>match</h1>
            <div className="reader-prose"><img alt="" /><p>match</p></div>
          </article>
        </div>
      </div>
    </StrictMode>,
  )
  const layer = container.querySelector<HTMLElement>('.reader-pulse-layer')!
  const view = viewport.current!
  Object.defineProperty(view, 'scrollTo', { value: vi.fn() })
  Object.defineProperty(view, 'clientHeight', { value: 400 })
  Object.defineProperty(view, 'scrollHeight', { value: 1400 })
  let offset = 50
  let y = 600
  vi.spyOn(layer, 'getBoundingClientRect').mockImplementation(() => new DOMRect(20, offset, 500, 400))
  const createRange = document.createRange.bind(document)
  vi.spyOn(document, 'createRange').mockImplementation(() => {
    const range = createRange()
    return Object.assign(range, { getClientRects: () => [
      new DOMRect(90, offset + (range.startContainer.parentElement?.tagName === 'P' ? y : 10), 45, 18),
    ] })
  })
  act(() => vi.advanceTimersByTime(40))
  expect(view.scrollTo).toHaveBeenCalledWith({ top: 460, behavior: 'smooth' })
  act(() => vi.advanceTimersByTime(400))
  offset -= 460
  fireEvent.scroll(view)
  act(() => vi.advanceTimersByTime(999))
  expect(layer.querySelector('.reader-pulse-mark')).toBeNull()
  act(() => vi.advanceTimersByTime(1))
  const mark = layer.querySelector('.reader-pulse-mark')
  expect(mark).toHaveStyle({ top: '599px', left: '68px' })
  y += 100
  fireEvent.load(container.querySelector('img')!)
  act(() => vi.advanceTimersByTime(40))
  expect(mark).toHaveStyle({ top: '699px' })
  expect(view.scrollTo).toHaveBeenCalledTimes(1)
  act(() => vi.advanceTimersByTime(1900))
  expect(done).toHaveBeenCalledTimes(1)
  expect(mark).not.toBeInTheDocument()
})
