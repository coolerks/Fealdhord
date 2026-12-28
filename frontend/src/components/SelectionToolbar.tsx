import { translateUI, useUI } from '@/i18n'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Copy, Eraser, Highlighter, MessageSquarePlus, Search, Sparkles } from 'lucide-react'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { notify } from '@/lib/notifications'
import { requestReaderFind } from '@/lib/reader-find'
import { captureSelectionAnchor } from '@/features/reader/highlight-anchor'
import { findOverlappingReaderHighlights, requestReaderHighlightAction } from '@/features/reader/highlight-events'
import { copyWithFormat, normalizeCopyFormat } from '@/lib/copy-export'
import { useWorkspace } from '@/stores/workspace'
import { requestChatFind, sendQuoteToChat, useChatTarget } from '@/features/chat/chat-scope'

type SelectionPopupState = {
  text: string
  left: number
  top: number
  placement: 'above' | 'below'
  overlappingHighlightIds: string[]
  source:
    | { kind: 'reader'; articleId: string; articleTitle: string }
    | { kind: 'chat'; target: 'global' | 'inline' }
}

function resolveSelectionContext(node: Node | null): SelectionPopupState['source'] | null {
  const el = node instanceof Element ? node : node?.parentElement
  if (!el) return null
  if (el.closest('input, textarea, select, [contenteditable="true"], [role="dialog"], [role="menu"], [data-selection-toolbar], .reader-find-bar')) {
    return null
  }
  const readerContent = el.closest('.reader-content')
  if (readerContent) {
    const readerPane = readerContent.closest<HTMLElement>('.reader-pane[data-article-id]')
    const articleId = readerPane?.dataset.articleId
    if (!articleId) return null
    const heading = readerPane.querySelector('h1')?.textContent?.trim() || translateUI('shell_current')
    return { kind: 'reader', articleId, articleTitle: heading }
  }
  const chatTimeline = el.closest('.chat-timeline')
  if (chatTimeline) {
    const inInline = Boolean(chatTimeline.closest('[data-inline-chat]'))
    return { kind: 'chat', target: inInline ? 'inline' : 'global' }
  }
  return null
}

export function SelectionToolbar() {
  const uiText = useUI()
  const enabled = useWorkspace(state => state.preferences?.selection_toolbar_enabled ?? true)
  const [popup, setPopup] = useState<SelectionPopupState | null>(null)
  const toolbarRef = useRef<HTMLDivElement>(null)

  const hide = useCallback(() => setPopup(null), [])

  const inspectSelection = useCallback(() => {
    if (!enabled) {
      setPopup(null)
      return
    }
    const sel = window.getSelection()
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
      setPopup(null)
      return
    }
    const text = sel.toString().trim()
    if (!text) {
      setPopup(null)
      return
    }
    const anchorSource = resolveSelectionContext(sel.anchorNode)
    const focusSource = resolveSelectionContext(sel.focusNode)
    if (!anchorSource || !focusSource || anchorSource.kind !== focusSource.kind) {
      setPopup(null)
      return
    }
    const range = sel.getRangeAt(0)
    const rect = range.getBoundingClientRect()
    if (rect.width === 0 && rect.height === 0) {
      setPopup(null)
      return
    }
    const rects = range.getClientRects()
    const anchorRect = rects.length > 0 ? rects[rects.length - 1] : rect
    const toolbarHalfWidth = 86
    const centerX = anchorRect.left + anchorRect.width / 2
    const left = Math.max(toolbarHalfWidth + 8, Math.min(window.innerWidth - toolbarHalfWidth - 8, centerX))
    const preferBelow = anchorRect.bottom + 42 < window.innerHeight
    const placement: 'above' | 'below' = preferBelow ? 'below' : 'above'
    const top = placement === 'below' ? anchorRect.bottom + 8 : Math.max(8, anchorRect.top - 8)
    const overlappingHighlightIds = anchorSource.kind === 'reader'
      ? findOverlappingReaderHighlights(anchorSource.articleId, range).map(item => item.id)
      : []
    setPopup({ text, left, top, placement, overlappingHighlightIds, source: anchorSource })
  }, [enabled])

  useEffect(() => {
    if (!enabled) return
    const onMouseUp = (event: MouseEvent) => {
      if (event.button !== 0) return
      if (event.target instanceof Element && event.target.closest('[data-selection-toolbar]')) return
      requestAnimationFrame(inspectSelection)
    }
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPopup(null)
        return
      }
      if (event.shiftKey && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) {
        requestAnimationFrame(inspectSelection)
      }
    }
    const onMouseDown = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest('[data-selection-toolbar]')) return
      setPopup(null)
    }
    const onContextMenu = () => setPopup(null)
    const onScroll = () => setPopup(null)
    const onSelectionChange = () => {
      const sel = window.getSelection()
      if (!sel || sel.isCollapsed || !sel.toString().trim()) {
        setPopup(null)
      }
    }
    document.addEventListener('mouseup', onMouseUp)
    document.addEventListener('keyup', onKeyUp)
    document.addEventListener('mousedown', onMouseDown)
    document.addEventListener('contextmenu', onContextMenu, true)
    document.addEventListener('scroll', onScroll, true)
    document.addEventListener('selectionchange', onSelectionChange)
    window.addEventListener('blur', hide)
    return () => {
      document.removeEventListener('mouseup', onMouseUp)
      document.removeEventListener('keyup', onKeyUp)
      document.removeEventListener('mousedown', onMouseDown)
      document.removeEventListener('contextmenu', onContextMenu, true)
      document.removeEventListener('scroll', onScroll, true)
      document.removeEventListener('selectionchange', onSelectionChange)
      window.removeEventListener('blur', hide)
    }
  }, [enabled, inspectSelection, hide])

  if (!enabled || !popup) return null

  function handleAskAI() {
    if (!popup) return
    const { text, source } = popup
    setPopup(null)
    if (source.kind === 'reader') {
      sendQuoteToChat(text, {
        target: 'inline',
        context: { kind: 'article', id: source.articleId, label: source.articleTitle },
      })
      return
    }
    if (source.target === 'inline') {
      const currentInline = useChatTarget.getState().inlineContext
      if (currentInline) {
        sendQuoteToChat(text, { target: 'inline', context: currentInline })
        return
      }
    }
    sendQuoteToChat(text, { target: 'global' })
  }

  function handleCopy() {
    if (!popup) return
    const text = popup.text
    const sourceKind = popup.source.kind
    const sel = window.getSelection()
    const range = sel && sel.rangeCount > 0 ? sel.getRangeAt(0).cloneRange() : null
    const prefs = useWorkspace.getState().preferences
    const format = normalizeCopyFormat(sourceKind === 'reader' ? prefs?.article_copy_format : prefs?.chat_copy_format)
    setPopup(null)
    void copyWithFormat(format, range, text).then(() => notify(uiText('sharedUI_copySelection'))).catch(() => notify(uiText('openui_failed'), undefined, true))
  }

  function handleFind() {
    if (!popup) return
    const { text, source } = popup
    setPopup(null)
    if (source.kind === 'reader') {
      requestReaderFind(source.articleId, text)
    } else {
      requestChatFind(source.target, text)
    }
  }

  function handleHighlight(mode: 'highlight' | 'annotate') {
    if (!popup || popup.source.kind !== 'reader') return
    const sel = window.getSelection()
    if (!sel || sel.rangeCount === 0) return
    const range = sel.getRangeAt(0)
    const startEl = range.startContainer instanceof Element ? range.startContainer : range.startContainer.parentElement
    const readerHtml = startEl?.closest<HTMLElement>('.reader-html')
    if (!readerHtml) return
    const anchor = captureSelectionAnchor(range, readerHtml)
    if (!anchor) return
    const articleId = popup.source.articleId
    setPopup(null)
    requestReaderHighlightAction({ articleId, mode, anchor })
  }

  function handleRemoveHighlight() {
    if (!popup || popup.source.kind !== 'reader' || popup.overlappingHighlightIds.length === 0) return
    const articleId = popup.source.articleId
    const highlightIds = popup.overlappingHighlightIds
    setPopup(null)
    requestReaderHighlightAction({ articleId, mode: 'remove', highlightIds })
  }

  return createPortal(
    <div
      ref={toolbarRef}
      data-selection-toolbar=""
      role="toolbar"
      aria-label={uiText('sharedUI_actions')}
      className="selection-toolbar"
      data-placement={popup.placement}
      style={{ left: `${popup.left}px`, top: `${popup.top}px` }}
      onMouseDown={event => event.preventDefault()}
    >
      <button type="button" className="selection-toolbar-btn selection-toolbar-ai" onClick={handleAskAI}>
        <Sparkles className="size-3 shrink-0" aria-hidden="true" />
        <span>{uiText('note_ask')}</span>
      </button>
      {popup.source.kind === 'reader' && (
        <>
          <span className="selection-toolbar-sep" aria-hidden="true" />
          <SimpleTooltip content={uiText('common_highlight')}>
            <button type="button" className="selection-toolbar-btn selection-toolbar-icon" aria-label={uiText('common_highlight')} onClick={() => handleHighlight('highlight')}>
              <Highlighter className="size-3 shrink-0" aria-hidden="true" />
            </button>
          </SimpleTooltip>
          <SimpleTooltip content={uiText('note_note')}>
            <button type="button" className="selection-toolbar-btn selection-toolbar-icon" aria-label={uiText('note_note')} onClick={() => handleHighlight('annotate')}>
              <MessageSquarePlus className="size-3 shrink-0" aria-hidden="true" />
            </button>
          </SimpleTooltip>
          {popup.overlappingHighlightIds.length > 0 && (
            <SimpleTooltip content={uiText('note_clear')}>
              <button type="button" className="selection-toolbar-btn selection-toolbar-icon text-destructive" aria-label={uiText('note_clear')} onClick={handleRemoveHighlight}>
                <Eraser className="size-3 shrink-0" aria-hidden="true" />
              </button>
            </SimpleTooltip>
          )}
        </>
      )}
      <span className="selection-toolbar-sep" aria-hidden="true" />
      <SimpleTooltip content={uiText('menu_copy')}>
        <button type="button" className="selection-toolbar-btn selection-toolbar-icon" aria-label={uiText('menu_copy')} onClick={handleCopy}>
          <Copy className="size-3 shrink-0" aria-hidden="true" />
        </button>
      </SimpleTooltip>
      <SimpleTooltip content={uiText('menu_find')}>
        <button type="button" className="selection-toolbar-btn selection-toolbar-icon" aria-label={uiText('menu_find')} onClick={handleFind}>
          <Search className="size-3 shrink-0" aria-hidden="true" />
        </button>
      </SimpleTooltip>
    </div>,
    document.body,
  )
}
