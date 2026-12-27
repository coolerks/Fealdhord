import { useUI } from '@/i18n'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, Eraser, MessageSquareText, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { Textarea } from '@/components/ui/textarea'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { Popover } from 'radix-ui'
import { ColorPicker } from '@/components/ui/color-picker'
import { notify } from '@/lib/notifications'
import { useWorkspace } from '@/stores/workspace'
import { sendQuoteToChat } from '@/features/chat/chat-scope'
import type { TranslationDisplayMode } from '@/lib/translation-api'
import {
  computeHighlightLineBoxes,
  DEFAULT_HIGHLIGHT_COLOR,
  locateHighlightRange,
  PRESET_HIGHLIGHT_COLORS,
  safeHighlightColor,
} from './highlight-anchor'
import type { HighlightAnchorInput, HighlightBox } from './highlight-anchor'
import {
  registerReaderHighlightProvider,
  subscribeReaderHighlightAction,
  type AnchorRect,
  type HighlightHitSummary,
} from './highlight-events'
import * as libraryAPI from '../../../bindings/github.com/coolerks/Fealdhord/internal/library/service'
import type { Highlight as HighlightItem } from '../../../bindings/github.com/coolerks/Fealdhord/internal/library/models'

export const articleHighlightsKey = (articleId: string) => ['library', 'highlights', articleId] as const
export const allHighlightsKey = ['library', 'highlights', 'all'] as const

type PopoverState =
  | {
    kind: 'edit'
    items: HighlightItem[]
    activeIndex: number
    anchorRect: AnchorRect
  }
  | {
    kind: 'create'
    draftAnchor: HighlightAnchorInput
    anchorRect: AnchorRect
  }

type HoverNoteState = {
  items: HighlightItem[]
  anchorRect: AnchorRect
}

type CrossSideMarker = {
  blockId: string
  host: HTMLSpanElement
  items: HighlightItem[]
}

const POPOVER_MARGIN = 12
const POPOVER_GAP = 8

function computePopoverPosition(anchor: AnchorRect, width: number, height: number) {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const spaceBelow = vh - anchor.bottom - POPOVER_GAP - POPOVER_MARGIN
  const spaceAbove = anchor.top - POPOVER_GAP - POPOVER_MARGIN
  const placeAbove = spaceBelow < height && spaceAbove > spaceBelow
  const rawTop = placeAbove ? anchor.top - height - POPOVER_GAP : anchor.bottom + POPOVER_GAP
  const top = Math.max(POPOVER_MARGIN, Math.min(rawTop, Math.max(POPOVER_MARGIN, vh - height - POPOVER_MARGIN)))
  const rawLeft = anchor.left
  const left = Math.max(POPOVER_MARGIN, Math.min(rawLeft, Math.max(POPOVER_MARGIN, vw - width - POPOVER_MARGIN)))
  return { left, top }
}

function samePassageKey(item: { target_side: string; block_id: string; start_offset: number; exact: string }): string {
  return `${item.target_side || 'original'}|${item.block_id}|${item.start_offset}|${item.exact}`
}

function anchorPassageKey(anchor: HighlightAnchorInput): string {
  return `${anchor.targetSide}|${anchor.blockId}|${anchor.startOffset}|${anchor.exact}`
}

function rangesOverlap(a: Range, b: Range): boolean {
  try {
    return a.compareBoundaryPoints(Range.END_TO_START, b) < 0 && a.compareBoundaryPoints(Range.START_TO_END, b) > 0
  } catch {
    return false
  }
}

export function ReaderHighlights({
  articleId,
  articleTitle,
  contentVersion,
  targetLang,
  translationMode,
  containerRef,
  htmlKey,
}: {
  articleId: string
  articleTitle: string
  contentVersion: string
  targetLang: string
  translationMode: TranslationDisplayMode
  containerRef: React.RefObject<HTMLElement | null>
  htmlKey: string
}) {
  const t = useUI()
  const client = useQueryClient()
  const customColors = useWorkspace(state => state.preferences?.custom_highlight_colors)
  const highlightHoverEnabled = useWorkspace(state => state.preferences?.highlight_hover_note_enabled ?? true)
  const patch = useWorkspace(state => state.patch)
  const [popover, setPopover] = useState<PopoverState | null>(null)
  const [noteDraft, setNoteDraft] = useState('')
  const [colorDraft, setColorDraft] = useState<string>(DEFAULT_HIGHLIGHT_COLOR)
  const [addingColor, setAddingColor] = useState(false)
  const [newColor, setNewColor] = useState('#fed7aa')
  const [markers, setMarkers] = useState<CrossSideMarker[]>([])
  const [overlayBoxes, setOverlayBoxes] = useState<Array<HighlightBox & { key: string; color: string }>>([])
  const rangeMapRef = useRef<Array<{ item: HighlightItem; range: Range }>>([])
  const popoverRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [popoverPos, setPopoverPos] = useState<{ left: number; top: number } | null>(null)
  const [hoverNote, setHoverNote] = useState<HoverNoteState | null>(null)
  const hoverCardRef = useRef<HTMLDivElement>(null)
  const hoverShowTimer = useRef<number | null>(null)
  const hoverHideTimer = useRef<number | null>(null)
  const hoverCardActive = useRef(false)
  const hoveredKeyRef = useRef<string | null>(null)

  const allColorOptions = useMemo(() => {
    const presetVals = new Set<string>(PRESET_HIGHLIGHT_COLORS.map(c => c.value.toLowerCase()))
    const extras = (customColors ?? []).filter(c => c && !presetVals.has(c.toLowerCase())).map(value => ({ value, label: value }))
    const colors = { '#fde68a': 'note_amber', '#bbf7d0': 'note_mint', '#bfdbfe': 'note_blue', '#fbcfe8': 'note_pink', '#ddd6fe': 'note_purple' } as const
    return [...PRESET_HIGHLIGHT_COLORS.map(({value}) => ({value, label: t(colors[value])})), ...extras]
  }, [customColors, t])

  const query = useQuery({
    queryKey: articleHighlightsKey(articleId),
    queryFn: async () => {
      const res = await libraryAPI.ListHighlights({ article_id: articleId })
      if (!res.ok || !res.data) throw new Error(res.error?.message || t('note_load'))
      return res.data.items ?? []
    },
    enabled: Boolean(articleId),
    retry: false,
  })

  const highlights = useMemo(() => query.data ?? [], [query.data])

  const focusNote = useWorkspace(state => state.overviewNote)
  useEffect(() => {
    if (!focusNote || focusNote.article !== articleId || !query.data) return
    const frame = requestAnimationFrame(() => {
      if (useWorkspace.getState().overviewNote !== focusNote) return
      const range = rangeMapRef.current.find(entry => entry.item.id === focusNote.id)?.range
      const block = highlights.find(item => item.id === focusNote.id)?.block_id
      const target = range?.startContainer.parentElement ?? (block && containerRef.current?.querySelector<HTMLElement>(`[data-tr-block="${CSS.escape(block)}"]`))
      if (target) target.scrollIntoView({block:'center'})
      else void notify(t('note_locate'))
      useWorkspace.setState({ overviewNote: undefined })
    })
    return () => cancelAnimationFrame(frame)
  },[articleId,focusNote,query.data,containerRef,highlights,htmlKey,t])

  const invalidate = useCallback(() => {
    void client.invalidateQueries({ queryKey: articleHighlightsKey(articleId) })
    void client.invalidateQueries({ queryKey: allHighlightsKey })
    void client.invalidateQueries({queryKey:['category-overview']})
  }, [articleId, client])

  const openEditPopover = useCallback((items: HighlightItem[], anchorRect: AnchorRect, initialIndex = 0) => {
    if (items.length === 0) return
    const idx = Math.max(0, Math.min(initialIndex, items.length - 1))
    const current = items[idx]
    hoveredKeyRef.current = null
    setHoverNote(null)
    setNoteDraft(current.note || '')
    setColorDraft(current.color || DEFAULT_HIGHLIGHT_COLOR)
    setAddingColor(false)
    setPopover({ kind: 'edit', items, activeIndex: idx, anchorRect })
  }, [])

  const createMutation = useMutation({
    mutationFn: async (input: { anchor: HighlightAnchorInput; color: string; note: string }) => {
      const res = await libraryAPI.CreateHighlight({
        article_id: articleId,
        content_version: contentVersion,
        target_side: input.anchor.targetSide,
        target_lang: input.anchor.targetSide === 'translation' ? targetLang : '',
        block_id: input.anchor.blockId,
        exact: input.anchor.exact,
        prefix: input.anchor.prefix,
        suffix: input.anchor.suffix,
        start_offset: input.anchor.startOffset,
        color: input.color,
        note: input.note,
      })
      if (!res.ok || !res.data) throw new Error(res.error?.message || t('note_create'))
      return res.data
    },
    onSuccess: () => {
      invalidate()
      setPopover(null)
      window.getSelection()?.removeAllRanges()
    },
    onError: error => {
      void notify(error instanceof Error ? error.message : t('note_create'), undefined, true)
    },
  })

  const updateMutation = useMutation({
    mutationFn: async (input: { id: string; color: string; note: string }) => {
      const res = await libraryAPI.UpdateHighlight(input)
      if (!res.ok || !res.data) throw new Error(res.error?.message || t('note_update'))
      return res.data
    },
    onSuccess: () => {
      invalidate()
      setPopover(null)
    },
    onError: error => {
      void notify(error instanceof Error ? error.message : t('note_update'), undefined, true)
    },
  })

  const deleteManyMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      for (const id of ids) {
        const res = await libraryAPI.DeleteHighlight({ id })
        if (!res.ok) throw new Error(res.error?.message || t('note_delete'))
      }
      return ids
    },
    onSuccess: deletedIds => {
      invalidate()
      hoveredKeyRef.current = null
      setHoverNote(prev => {
        if (!prev) return null
        const remaining = prev.items.filter(item => !deletedIds.includes(item.id))
        return remaining.length > 0 ? { ...prev, items: remaining } : null
      })
      setPopover(prev => {
        if (!prev || prev.kind !== 'edit') return prev
        const remaining = prev.items.filter(item => !deletedIds.includes(item.id))
        if (remaining.length === 0) return null
        const nextIdx = Math.min(prev.activeIndex, remaining.length - 1)
        const nextItem = remaining[nextIdx]
        setNoteDraft(nextItem.note || '')
        setColorDraft(nextItem.color || DEFAULT_HIGHLIGHT_COLOR)
        return { ...prev, items: remaining, activeIndex: nextIdx }
      })
    },
    onError: error => {
      void notify(error instanceof Error ? error.message : t('note_delete'), undefined, true)
    },
  })

  // 命中检测辅助：返回坐标命中的所有高亮（按最新在前排序）
  const hitEntriesAtPoint = useCallback((x: number, y: number): { entries: HighlightItem[]; lineRect: AnchorRect | null } => {
    const matched: HighlightItem[] = []
    const seen = new Set<string>()
    let lineRect: AnchorRect | null = null
    for (const entry of rangeMapRef.current) {
      if (seen.has(entry.item.id)) continue
      const rects = entry.range.getClientRects()
      for (const rect of Array.from(rects)) {
        if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
          seen.add(entry.item.id)
          matched.push(entry.item)
          if (!lineRect) {
            lineRect = { left: x, top: rect.top, right: x, bottom: rect.bottom }
          }
          break
        }
      }
    }
    matched.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
    return { entries: matched, lineRect }
  }, [])

  // 注册命中检测器，供正文右键菜单与划词工具栏提供「编辑批注」「取消高亮」
  useEffect(() => {
    return registerReaderHighlightProvider({
      articleId,
      hitPoint(x, y): HighlightHitSummary[] {
        const { entries, lineRect } = hitEntriesAtPoint(x, y)
        const fallbackRect = lineRect ?? { left: x, top: y, right: x, bottom: y }
        return entries.map(item => ({
          id: item.id,
          hasNote: Boolean(item.note?.trim()),
          anchorRect: fallbackRect,
        }))
      },
      hitRange(range): HighlightHitSummary[] {
        const hits: HighlightHitSummary[] = []
        const seen = new Set<string>()
        for (const entry of rangeMapRef.current) {
          if (seen.has(entry.item.id)) continue
          if (rangesOverlap(range, entry.range)) {
            seen.add(entry.item.id)
            const r = entry.range.getBoundingClientRect()
            hits.push({
              id: entry.item.id,
              hasNote: Boolean(entry.item.note?.trim()),
              anchorRect: { left: r.left, top: r.top, right: r.right, bottom: r.bottom },
            })
          }
        }
        return hits
      },
    })
  }, [articleId, hitEntriesAtPoint])

  // 订阅来自 SelectionToolbar / GlobalContextMenu 的高亮、批注、编辑与取消高亮动作
  useEffect(() => {
    return subscribeReaderHighlightAction(action => {
      if (action.articleId !== articleId) return
      if (action.mode === 'remove') {
        if (action.highlightIds.length > 0) {
          deleteManyMutation.mutate(action.highlightIds)
          window.getSelection()?.removeAllRanges()
        }
        return
      }
      if (action.mode === 'edit') {
        const items = action.highlightIds
          .map(id => highlights.find(item => item.id === id))
          .filter((item): item is HighlightItem => Boolean(item))
        if (items.length > 0) {
          openEditPopover(items, action.anchorRect, 0)
        }
        return
      }

      const key = anchorPassageKey(action.anchor)
      const exactMatches = highlights.filter(item => samePassageKey(item) === key)

      if (action.mode === 'highlight') {
        const desiredColor = colorDraft || DEFAULT_HIGHLIGHT_COLOR
        // 避免对完全相同的段落重复叠加纯高亮
        const existingPlain = exactMatches.find(item => !item.note?.trim())
        if (existingPlain) {
          if ((existingPlain.color || DEFAULT_HIGHLIGHT_COLOR).toLowerCase() === desiredColor.toLowerCase()) {
            void notify(t('note_exists'))
          } else {
            updateMutation.mutate({ id: existingPlain.id, color: desiredColor, note: '' })
          }
          window.getSelection()?.removeAllRanges()
          return
        }
        if (exactMatches.length > 0) {
          void notify(t('note_duplicate'))
          window.getSelection()?.removeAllRanges()
          return
        }
        createMutation.mutate({ anchor: action.anchor, color: desiredColor, note: '' })
        return
      }

      // mode === 'annotate'
      const sel = window.getSelection()
      const domRect = sel && sel.rangeCount > 0 ? sel.getRangeAt(0).getBoundingClientRect() : null
      const anchorRect: AnchorRect = action.anchorRect ?? (domRect && (domRect.width > 0 || domRect.height > 0)
        ? { left: domRect.left, top: domRect.top, right: domRect.right, bottom: domRect.bottom }
        : { left: window.innerWidth / 2 - 160, top: 140, right: window.innerWidth / 2 + 160, bottom: 160 })

      // 若完全重合处已有一条无批注的纯高亮，直接转为编辑该条补充批注，避免产生无意义重复记录
      const existingPlain = exactMatches.find(item => !item.note?.trim())
      if (existingPlain) {
        openEditPopover([existingPlain], anchorRect, 0)
        return
      }

      hoveredKeyRef.current = null
      setHoverNote(null)
      setNoteDraft('')
      setColorDraft(DEFAULT_HIGHLIGHT_COLOR)
      setAddingColor(false)
      setPopover({ kind: 'create', draftAnchor: action.anchor, anchorRect })
    })
  }, [articleId, colorDraft, createMutation, deleteManyMutation, highlights, openEditPopover, updateMutation, t])

  // 计算高亮半透明叠层几何与异侧段落前批注图标（相同位置只绘制一次底色，避免叠成深色）
  useLayoutEffect(() => {
    const container = containerRef.current
    const root = container?.querySelector<HTMLElement>('.reader-html')
    if (!container || !root) {
      let active = true
      queueMicrotask(() => {
        if (active) {
          setOverlayBoxes([])
          setMarkers([])
        }
      })
      return () => { active = false }
    }

    const activeRanges: Array<{ item: HighlightItem; range: Range }> = []
    const crossSideByBlock = new Map<string, HighlightItem[]>()

    const showOriginal = translationMode === 'original' || translationMode === 'bilingual'
    const showTranslation = translationMode === 'translated' || translationMode === 'bilingual'

    for (const item of highlights) {
      const side = item.target_side === 'translation' ? 'translation' : 'original'
      const sideVisible = side === 'original' ? showOriginal : showTranslation
      if (sideVisible) {
        const range = locateHighlightRange(root, item)
        if (range) {
          activeRanges.push({ item, range })
        }
      } else if (item.block_id) {
        const list = crossSideByBlock.get(item.block_id)
        if (list) list.push(item)
        else crossSideByBlock.set(item.block_id, [item])
      }
    }

    rangeMapRef.current = activeRanges

    // 同一段完全相同的锚点只保留最新一条用于视觉铺色，避免重复批注叠加变暗
    const paintByPassage = new Map<string, { item: HighlightItem; range: Range }>()
    for (const entry of activeRanges) {
      const key = samePassageKey(entry.item)
      const prev = paintByPassage.get(key)
      if (!prev || (entry.item.created_at || '') >= (prev.item.created_at || '')) {
        paintByPassage.set(key, entry)
      }
    }

    let active = true
    const measureBoxes = () => {
      if (!active) return
      const nextBoxes: Array<HighlightBox & { key: string; color: string }> = []
      for (const { item, range } of paintByPassage.values()) {
        const color = safeHighlightColor(item.color || DEFAULT_HIGHLIGHT_COLOR)
        const boxes = computeHighlightLineBoxes(range, container)
        for (let i = 0; i < boxes.length; i++) {
          nextBoxes.push({ ...boxes[i], key: `${item.id}-${i}`, color })
        }
      }
      setOverlayBoxes(nextBoxes)
    }

    const createdHosts: CrossSideMarker[] = []
    for (const [blockId, items] of crossSideByBlock.entries()) {
      const targetBlock = root.querySelector<HTMLElement>(`[data-tr-block="${CSS.escape(blockId)}"]`)
      if (!targetBlock) continue
      const host = document.createElement('span')
      host.dataset.highlightMarker = blockId
      host.className = 'inline-flex align-middle mr-1.5'
      targetBlock.prepend(host)
      createdHosts.push({ blockId, host, items })
    }

    let rafId = 0
    const scheduleMeasure = () => {
      if (rafId) cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(() => {
        rafId = 0
        measureBoxes()
      })
    }

    queueMicrotask(() => {
      if (!active) return
      setMarkers(createdHosts)
      measureBoxes()
    })

    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleMeasure) : null
    observer?.observe(container)
    window.addEventListener('resize', scheduleMeasure)

    return () => {
      active = false
      if (rafId) cancelAnimationFrame(rafId)
      observer?.disconnect()
      window.removeEventListener('resize', scheduleMeasure)
      for (const marker of createdHosts) marker.host.remove()
    }
  }, [containerRef, highlights, htmlKey, translationMode])

  // 点击正文已有高亮区域时弹出编辑浮层（支持命中多条重叠高亮时逐条切换）
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const handleClick = (event: MouseEvent) => {
      const sel = window.getSelection()
      if (sel && !sel.isCollapsed && sel.toString().trim()) return
      if (event.target instanceof Element && event.target.closest('a, button, [data-highlight-marker]')) return
      const { entries, lineRect } = hitEntriesAtPoint(event.clientX, event.clientY)
      if (entries.length === 0 || !lineRect) return
      openEditPopover(entries, lineRect, 0)
    }
    container.addEventListener('click', handleClick)
    return () => container.removeEventListener('click', handleClick)
  }, [containerRef, hitEntriesAtPoint, openEditPopover])

  // 鼠标悬停带批注的高亮区域时显示可滚动 HoverCard（统一跟随光标横向位置 + 贴合当前行，展示全部命中批注）
  useEffect(() => {
    const container = containerRef.current
    if (!container || !highlightHoverEnabled || popover) {
      if (hoverShowTimer.current) { window.clearTimeout(hoverShowTimer.current); hoverShowTimer.current = null }
      if (hoverHideTimer.current) { window.clearTimeout(hoverHideTimer.current); hoverHideTimer.current = null }
      hoveredKeyRef.current = null
      return
    }
    const clearTimers = () => {
      if (hoverShowTimer.current) { window.clearTimeout(hoverShowTimer.current); hoverShowTimer.current = null }
      if (hoverHideTimer.current) { window.clearTimeout(hoverHideTimer.current); hoverHideTimer.current = null }
    }
    const scheduleHide = () => {
      if (hoverShowTimer.current) { window.clearTimeout(hoverShowTimer.current); hoverShowTimer.current = null }
      if (hoverHideTimer.current) return
      hoverHideTimer.current = window.setTimeout(() => {
        hoverHideTimer.current = null
        if (!hoverCardActive.current) {
          hoveredKeyRef.current = null
          setHoverNote(null)
        }
      }, 150)
    }
    const handleMouseMove = (event: MouseEvent) => {
      const { entries, lineRect } = hitEntriesAtPoint(event.clientX, event.clientY)
      const annotated = entries.filter(item => Boolean(item.note?.trim()))
      if (annotated.length > 0 && lineRect) {
        if (hoverHideTimer.current) { window.clearTimeout(hoverHideTimer.current); hoverHideTimer.current = null }
        const hitKey = annotated.map(item => item.id).join(',')
        if (hoveredKeyRef.current === hitKey) {
          setHoverNote({ items: annotated, anchorRect: lineRect })
          return
        }
        if (hoverShowTimer.current) window.clearTimeout(hoverShowTimer.current)
        hoverShowTimer.current = window.setTimeout(() => {
          hoverShowTimer.current = null
          hoveredKeyRef.current = hitKey
          setHoverNote({ items: annotated, anchorRect: lineRect })
        }, 120)
        return
      }
      scheduleHide()
    }
    const handleMouseLeave = () => scheduleHide()
    const handleScroll = (event: Event) => {
      // 在 HoverCard 内部列表滚动时不关闭 HoverCard
      if (event.target instanceof Node && hoverCardRef.current?.contains(event.target)) return
      clearTimers()
      hoveredKeyRef.current = null
      setHoverNote(null)
    }
    container.addEventListener('mousemove', handleMouseMove)
    container.addEventListener('mouseleave', handleMouseLeave)
    document.addEventListener('scroll', handleScroll, true)
    return () => {
      clearTimers()
      container.removeEventListener('mousemove', handleMouseMove)
      container.removeEventListener('mouseleave', handleMouseLeave)
      document.removeEventListener('scroll', handleScroll, true)
    }
  }, [containerRef, highlightHoverEnabled, hitEntriesAtPoint, popover])

  const activeEditItem = popover?.kind === 'edit' ? popover.items[popover.activeIndex] : undefined
  const isDirty = Boolean(
    popover && (
      popover.kind === 'edit' && activeEditItem
        ? (noteDraft !== (activeEditItem.note || '') || colorDraft.toLowerCase() !== (activeEditItem.color || DEFAULT_HIGHLIGHT_COLOR).toLowerCase())
        : noteDraft.trim().length > 0
    ),
  )

  useLayoutEffect(() => {
    if (!popover) return
    const updatePosition = () => {
      const el = popoverRef.current
      const width = el?.offsetWidth || 320
      const height = el?.offsetHeight || 220
      setPopoverPos(computePopoverPosition(popover.anchorRect, width, height))
    }
    updatePosition()
    const raf = requestAnimationFrame(() => {
      updatePosition()
      textareaRef.current?.focus({ preventScroll: true })
    })
    window.addEventListener('resize', updatePosition)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', updatePosition)
    }
  }, [popover])

  useEffect(() => {
    if (!popover) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isDirty) {
        event.preventDefault()
        setPopover(null)
      }
    }
    const onMouseDown = (event: MouseEvent) => {
      if (isDirty) return
      const target = event.target instanceof Element ? event.target : null
      if (!target) return
      if (popoverRef.current?.contains(target)) return
      if (target.closest('[data-slot="popover-content"], [data-inline-chat]')) return
      setPopover(null)
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onMouseDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onMouseDown)
    }
  }, [isDirty, popover])

  function switchEditIndex(nextIdx: number) {
    if (!popover || popover.kind !== 'edit') return
    const bounded = (nextIdx + popover.items.length) % popover.items.length
    const target = popover.items[bounded]
    setNoteDraft(target.note || '')
    setColorDraft(target.color || DEFAULT_HIGHLIGHT_COLOR)
    setAddingColor(false)
    setPopover({ ...popover, activeIndex: bounded })
  }

  function addCustomColor(color: string) {
    const trimmed = color.trim()
    if (!trimmed) return
    const next = Array.from(new Set([...(customColors ?? []), trimmed])).slice(-12)
    patch({ custom_highlight_colors: next })
    setColorDraft(trimmed)
    setAddingColor(false)
  }

  function submitPopover() {
    if (!popover || busy) return
    if (popover.kind === 'edit' && activeEditItem) {
      updateMutation.mutate({ id: activeEditItem.id, color: colorDraft, note: noteDraft })
    } else if (popover.kind === 'create') {
      createMutation.mutate({ anchor: popover.draftAnchor, color: colorDraft, note: noteDraft })
    }
  }

  const busy = createMutation.isPending || updateMutation.isPending || deleteManyMutation.isPending
  const resolvedPos = popoverPos ?? (popover ? computePopoverPosition(popover.anchorRect, 320, 220) : { left: 12, top: 12 })
  const distinctHoverExcerpts = hoverNote ? new Set(hoverNote.items.map(i => i.exact)).size > 1 : false

  return (
    <>
      {overlayBoxes.length > 0 && (
        <div className="reader-highlight-layer" aria-hidden="true">
          {overlayBoxes.map(box => (
            <span
              key={box.key}
              style={{
                left: `${box.left}px`,
                top: `${box.top}px`,
                width: `${box.width}px`,
                height: `${box.height}px`,
                ['--hl-color' as string]: box.color,
              }}
            />
          ))}
        </div>
      )}

      {markers.map(marker => createPortal(
        <HoverCard key={marker.blockId} openDelay={150} closeDelay={120}>
          <HoverCardTrigger asChild>
            <button
              type="button"
              aria-label={t('note_show', {total: String(marker.items.length)})}
              className="inline-flex size-5 items-center justify-center rounded-md border border-border/80 bg-amber-500/15 text-amber-700 transition-colors hover:bg-amber-500/25 dark:text-amber-300"
              onClick={event => {
                event.stopPropagation()
                const rect = event.currentTarget.getBoundingClientRect()
                openEditPopover(marker.items, { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom }, 0)
              }}
            >
              <MessageSquareText className="size-3" />
            </button>
          </HoverCardTrigger>
          <HoverCardContent side="top" align="start" className="w-80 p-0 text-xs">
            <div className="max-h-60 divide-y divide-border/60 overflow-y-auto p-3">
              {marker.items.map(item => (
                <div key={item.id} className="space-y-1 py-2 first:pt-0 last:pb-0">
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <span className="inline-block size-2.5 rounded-full" style={{ backgroundColor: item.color || DEFAULT_HIGHLIGHT_COLOR }} />
                    <span>{item.target_side === 'translation' ? t('note_translation') : t('note_original')}</span>
                  </div>
                  <blockquote className="border-l-2 border-border pl-2 text-foreground/90">{item.exact}</blockquote>
                  {item.note && <p className="whitespace-pre-wrap text-foreground">{item.note}</p>}
                </div>
              ))}
            </div>
          </HoverCardContent>
        </HoverCard>,
        marker.host,
      ))}

      {popover && createPortal(
        <div
          ref={popoverRef}
          role="dialog"
          aria-label={popover.kind === 'edit' ? t('note_edit') : t('note_add')}
          style={{ left: resolvedPos.left, top: resolvedPos.top }}
          className="fixed z-50 flex max-h-[min(380px,calc(100dvh-24px))] w-80 flex-col overflow-hidden rounded-xl border border-border bg-popover text-sm text-popover-foreground shadow-lg"
          onMouseDown={event => event.stopPropagation()}
        >
          {popover.kind === 'edit' && popover.items.length > 1 && (
            <div className="flex items-center justify-between gap-2 border-b border-border/60 bg-muted/35 px-3 py-1.5 text-[11px] text-muted-foreground">
              <span>{t('note_position', {total: String(popover.items.length), index: String(popover.activeIndex + 1)})}</span>
              <div className="flex items-center gap-0.5">
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  className="size-5"
                  aria-label={t('note_previous')}
                  onClick={() => switchEditIndex(popover.activeIndex - 1)}
                >
                  <ChevronLeft className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  className="size-5"
                  aria-label={t('note_next')}
                  onClick={() => switchEditIndex(popover.activeIndex + 1)}
                >
                  <ChevronRight className="size-3.5" />
                </Button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 border-b border-border/60 px-3 py-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {allColorOptions.map(item => (
                <SimpleTooltip key={item.value} content={item.label}>
                  <button
                    type="button"
                    aria-label={t('note_color', {color:item.label})}
                    style={{ backgroundColor: item.value }}
                    className={`size-5 rounded-full border transition-transform ${colorDraft.toLowerCase() === item.value.toLowerCase() ? 'scale-110 ring-2 ring-ring ring-offset-1' : 'border-foreground/15 hover:scale-105'}`}
                    onClick={() => setColorDraft(item.value)}
                  />
                </SimpleTooltip>
              ))}
              <Popover.Root open={addingColor} onOpenChange={setAddingColor}>
                <SimpleTooltip content={t('note_custom')}>
                  <Popover.Trigger asChild>
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="outline"
                      className="size-5 rounded-full"
                      aria-label={t('note_custom')}
                    >
                      <Plus className="size-3" />
                    </Button>
                  </Popover.Trigger>
                </SimpleTooltip>
                <Popover.Portal>
                  <Popover.Content
                    data-slot="popover-content"
                    side="top"
                    align="start"
                    sideOffset={8}
                    collisionPadding={12}
                    className="z-[60] w-64 space-y-2.5 rounded-xl border border-border bg-popover p-3 text-popover-foreground shadow-lg outline-none"
                    onMouseDown={event => event.stopPropagation()}
                  >
                    <ColorPicker value={newColor} onChange={setNewColor} />
                    <div className="flex justify-end gap-1.5">
                      <Button type="button" size="xs" variant="ghost" onClick={() => setAddingColor(false)}>{t('list_cancel')}</Button>
                      <Button type="button" size="xs" onClick={() => addCustomColor(newColor)}>{t('note_newColor')}</Button>
                    </div>
                  </Popover.Content>
                </Popover.Portal>
              </Popover.Root>
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
              <SimpleTooltip content={t('note_ask')}>
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  aria-label={t('note_ask')}
                  onClick={() => {
                    const text = activeEditItem?.exact ?? (popover.kind === 'create' ? popover.draftAnchor.exact : '')
                    sendQuoteToChat(text, { target: 'inline', context: { kind: 'article', id: articleId, label: articleTitle } })
                  }}
                >
                  <Sparkles className="size-3.5" />
                </Button>
              </SimpleTooltip>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            <Textarea
              ref={textareaRef}
              rows={3}
              placeholder={t('note_placeholder')}
              value={noteDraft}
              disabled={busy}
              onChange={event => setNoteDraft(event.target.value)}
              onKeyDown={event => {
                if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
                  event.preventDefault()
                  submitPopover()
                }
              }}
              className="resize-none text-xs"
            />
          </div>

          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border/60 px-3 py-2">
            <div className="flex items-center gap-1.5">
              {popover.kind === 'edit' && activeEditItem && (
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  disabled={busy}
                  onClick={() => deleteManyMutation.mutate([activeEditItem.id])}
                >
                  <Eraser className="size-3.5" />{t('note_clear')}
                </Button>
              )}
              {isDirty && <span className="text-[11px] text-muted-foreground">{t('note_dirty')}</span>}
            </div>
            <div className="flex items-center gap-1.5">
              <Button type="button" size="xs" variant="outline" disabled={busy} onClick={() => setPopover(null)}>{t('list_cancel')}</Button>
              <Button type="button" size="xs" disabled={busy} onClick={submitPopover}>{t('note_save')}</Button>
            </div>
          </div>
        </div>,
        document.body,
      )}

      {!popover && highlightHoverEnabled && hoverNote && hoverNote.items.length > 0 && createPortal(
        <div
          ref={hoverCardRef}
          role="dialog"
          aria-label={t('note_preview')}
          style={computePopoverPosition(hoverNote.anchorRect, 304, Math.min(280, 64 + hoverNote.items.length * 72))}
          className="fixed z-40 flex max-h-72 w-[304px] flex-col overflow-hidden rounded-xl border border-border bg-popover text-xs text-popover-foreground shadow-lg"
          onMouseEnter={() => {
            hoverCardActive.current = true
            if (hoverHideTimer.current) { window.clearTimeout(hoverHideTimer.current); hoverHideTimer.current = null }
          }}
          onMouseLeave={() => {
            hoverCardActive.current = false
            hoverHideTimer.current = window.setTimeout(() => {
              hoverHideTimer.current = null
              if (!hoverCardActive.current) {
                hoveredKeyRef.current = null
                setHoverNote(null)
              }
            }, 140)
          }}
        >
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/60 px-3 py-1.5 text-[11px] text-muted-foreground">
            <span>{hoverNote.items.length > 1 ? t('note_total', {total:String(hoverNote.items.length)}) : t('note_note')}</span>
            <span>{t('note_click')}</span>
          </div>
          <div className="min-h-0 flex-1 divide-y divide-border/60 overflow-y-auto">
            {hoverNote.items.map((item, idx) => (
              <div
                key={item.id}
                className="group space-y-1 px-3 py-2 transition-colors hover:bg-muted/35"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className="inline-block size-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color || DEFAULT_HIGHLIGHT_COLOR }} />
                    {distinctHoverExcerpts && (
                      <span className="truncate text-[11px] text-muted-foreground">“{item.exact}”</span>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5 opacity-80 group-hover:opacity-100">
                    <SimpleTooltip content={t('note_modify')}>
                      <Button
                        type="button"
                        size="icon-xs"
                        variant="ghost"
                        className="size-5"
                        aria-label={t('note_modify')}
                        onClick={() => openEditPopover(hoverNote.items, hoverNote.anchorRect, idx)}
                      >
                        <Pencil className="size-3" />
                      </Button>
                    </SimpleTooltip>
                    <SimpleTooltip content={t('note_clear')}>
                      <Button
                        type="button"
                        size="icon-xs"
                        variant="ghost"
                        className="size-5 text-destructive hover:text-destructive"
                        aria-label={t('note_clear')}
                        disabled={busy}
                        onClick={() => deleteManyMutation.mutate([item.id])}
                      >
                        <Trash2 className="size-3" />
                      </Button>
                    </SimpleTooltip>
                  </div>
                </div>
                <p
                  className="cursor-pointer whitespace-pre-wrap leading-relaxed text-foreground"
                  onClick={() => openEditPopover(hoverNote.items, hoverNote.anchorRect, idx)}
                >
                  {item.note}
                </p>
              </div>
            ))}
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
