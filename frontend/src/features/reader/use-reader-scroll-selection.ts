import { useLayoutEffect } from 'react'
import type { RefObject } from 'react'
import type { ArticleView } from './toolbar-actions'

type SelectionPoint = { node: Node; offset: number }

function caretAt(x: number, y: number): SelectionPoint | undefined {
  const caret = document.caretPositionFromPoint?.(x, y)
  if (caret) return { node: caret.offsetNode, offset: caret.offset }
  const range = document.caretRangeFromPoint?.(x, y)
  if (range) return { node: range.startContainer, offset: range.startOffset }
}

export function useReaderScrollSelection(content: RefObject<HTMLDivElement | null>, view: ArticleView) {
  useLayoutEffect(() => {
    if (!content.current) return
    const viewport = content.current
    let dragPoint: { x: number; y: number } | undefined
    let updateTimer: ReturnType<typeof setTimeout> | undefined
    let pendingSelection: {
      anchor: SelectionPoint
      focus: SelectionPoint
      scrolled: boolean
    } | undefined

    function updateSelection() {
      updateTimer = undefined
      const pending = pendingSelection
      const selection = window.getSelection()
      if (!pending || !selection || viewport.closest('[inert]')) return
      const { anchor, focus, scrolled } = pending
      if (!viewport.contains(anchor.node) || !viewport.contains(focus.node)) {
        pendingSelection = undefined
        return
      }
      // WebView 已推进的原生选区优先。保留锚点和方向，兼容向上及向下拖选。
      const unchanged = selection.anchorNode === anchor.node && selection.anchorOffset === anchor.offset &&
        selection.focusNode === focus.node && selection.focusOffset === focus.offset
      if (scrolled) pendingSelection = undefined
      if (!selection.isCollapsed && (!unchanged || !dragPoint || !scrolled)) return

      const caret = dragPoint && scrolled ? caretAt(dragPoint.x, dragPoint.y) : undefined
      const end = caret && viewport.contains(caret.node) ? caret : focus
      if (!selection.isCollapsed && end.node === focus.node && end.offset === focus.offset) return
      if ([anchor, end].some(({ node, offset }) =>
        offset > (node instanceof Text ? node.length : node.childNodes.length))) return
      selection.setBaseAndExtent(anchor.node, anchor.offset, end.node, end.offset)
    }

    function queueUpdate() {
      // 等原生滚动处理完选区，即使 WebView 没有提交绘制帧也能恢复。
      if (pendingSelection && updateTimer === undefined) updateTimer = setTimeout(updateSelection, 0)
    }

    function captureSelection() {
      const selection = window.getSelection()
      if (selection && !selection.isCollapsed && selection.anchorNode && selection.focusNode &&
        viewport.contains(selection.anchorNode) && viewport.contains(selection.focusNode)) {
        return {
          anchor: { node: selection.anchorNode, offset: selection.anchorOffset },
          focus: { node: selection.focusNode, offset: selection.focusOffset },
          scrolled: false,
        }
      }
    }

    function onWheel(event: WheelEvent) {
      if (event.ctrlKey || event.metaKey || (!event.deltaX && !event.deltaY)) return
      if (dragPoint) dragPoint = { x: event.clientX, y: event.clientY }
      if (!pendingSelection?.scrolled) pendingSelection = captureSelection() ?? pendingSelection
      queueUpdate()
    }

    function onScroll() {
      // WKWebView 可能先通知视口滚动，再派发 wheel。
      pendingSelection ??= captureSelection()
      if (pendingSelection) pendingSelection.scrolled = true
      queueUpdate()
    }

    function reset() {
      clearTimeout(updateTimer)
      updateTimer = undefined
      pendingSelection = undefined
      dragPoint = undefined
    }

    function onMouseDown(event: MouseEvent) {
      reset()
      if (event.button === 0 && event.target instanceof Node && viewport.contains(event.target)) {
        dragPoint = { x: event.clientX, y: event.clientY }
      }
    }

    function onMouseMove(event: MouseEvent) {
      if (dragPoint) dragPoint = { x: event.clientX, y: event.clientY }
    }

    function onMouseUp(event: MouseEvent) {
      if (event.button === 0) dragPoint = undefined
    }

    const listeners = new AbortController()
    const { signal } = listeners
    const capture = { signal, capture: true }
    document.addEventListener('mousedown', onMouseDown, capture)
    document.addEventListener('mousemove', onMouseMove, capture)
    document.addEventListener('mouseup', onMouseUp, capture)
    document.addEventListener('keydown', reset, capture)
    document.addEventListener('contextmenu', reset, capture)
    viewport.addEventListener('dragstart', reset, { signal })
    viewport.addEventListener('wheel', onWheel, { ...capture, passive: true })
    viewport.addEventListener('scroll', onScroll, { signal, passive: true })
    window.addEventListener('blur', reset, { signal })
    return () => {
      reset()
      listeners.abort()
    }
  }, [content, view])
}
