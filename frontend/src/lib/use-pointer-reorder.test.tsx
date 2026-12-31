import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ReorderGhost, usePointerReorder } from './use-pointer-reorder'

type Mode = 'before' | 'inside' | 'after'

function TestList({
  allowInside = false,
  onCommit,
}: {
  allowInside?: boolean
  onCommit: (dragId: string, targetId: string, position: Mode) => void
}) {
  const { setListElement, ghost, onItemPointerDown } = usePointerReorder<Mode>({
    enabled: true,
    resolvePosition: (_dragId, _targetId, ratio) => {
      if (!allowInside) return ratio < 0.5 ? 'before' : 'after'
      return ratio < 0.28 ? 'before' : ratio > 0.72 ? 'after' : 'inside'
    },
    onCommit,
  })
  return (
    <>
      <ul ref={setListElement}>
        {['alpha', 'beta'].map(id => (
          <li
            key={id}
            data-testid={`item-${id}`}
            data-reorder-id={id}
            onPointerDown={onItemPointerDown(id, id)}
          >
            <span>{id}</span>
            <button type="button">{`action-${id}`}</button>
          </li>
        ))}
      </ul>
      <ReorderGhost ghost={ghost} />
    </>
  )
}

function mockRowRects() {
  const alpha = screen.getByTestId('item-alpha')
  const beta = screen.getByTestId('item-beta')
  vi.spyOn(alpha, 'getBoundingClientRect').mockReturnValue({
    top: 0, bottom: 40, left: 0, right: 200, width: 200, height: 40, x: 0, y: 0, toJSON: () => ({}),
  })
  vi.spyOn(beta, 'getBoundingClientRect').mockReturnValue({
    top: 40, bottom: 80, left: 0, right: 200, width: 200, height: 40, x: 0, y: 40, toJSON: () => ({}),
  })
  return { alpha, beta }
}

describe('usePointerReorder', () => {
  it('支持平级排序拖拽并在释放时提交目标位置', () => {
    const onCommit = vi.fn()
    render(<TestList onCommit={onCommit} />)
    const { alpha } = mockRowRects()

    fireEvent.pointerDown(alpha, { button: 0, pointerId: 1, pointerType: 'mouse', clientX: 20, clientY: 15 })
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 20, clientY: 72 })
    fireEvent.pointerUp(window, { pointerId: 1, clientX: 20, clientY: 72 })

    expect(onCommit).toHaveBeenCalledWith('alpha', 'beta', 'after')
  })

  it('分类模式下拖到目标中间区域提交 inside 成为子分类', () => {
    const onCommit = vi.fn()
    render(<TestList allowInside onCommit={onCommit} />)
    const { alpha } = mockRowRects()

    fireEvent.pointerDown(alpha, { button: 0, pointerId: 1, pointerType: 'mouse', clientX: 20, clientY: 15 })
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 20, clientY: 60 })
    fireEvent.pointerUp(window, { pointerId: 1, clientX: 20, clientY: 60 })

    expect(onCommit).toHaveBeenCalledWith('alpha', 'beta', 'inside')
  })

  it('按 Escape 取消拖拽且不提交', () => {
    const onCommit = vi.fn()
    render(<TestList onCommit={onCommit} />)
    const { alpha } = mockRowRects()

    fireEvent.pointerDown(alpha, { button: 0, pointerId: 1, pointerType: 'mouse', clientX: 20, clientY: 15 })
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 20, clientY: 72 })
    fireEvent.keyDown(window, { key: 'Escape' })
    fireEvent.pointerUp(window, { pointerId: 1, clientX: 20, clientY: 72 })

    expect(onCommit).not.toHaveBeenCalled()
  })

  it('点击行内按钮时不触发拖拽排序', () => {
    const onCommit = vi.fn()
    render(<TestList onCommit={onCommit} />)
    mockRowRects()

    const btn = screen.getByRole('button', { name: 'action-alpha' })
    fireEvent.pointerDown(btn, { button: 0, pointerId: 1, pointerType: 'mouse', clientX: 150, clientY: 15 })
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 150, clientY: 72 })
    fireEvent.pointerUp(window, { pointerId: 1, clientX: 150, clientY: 72 })

    expect(onCommit).not.toHaveBeenCalled()
  })
})
