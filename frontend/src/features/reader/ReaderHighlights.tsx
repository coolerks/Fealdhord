import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { MessageSquareText, Plus, Sparkles, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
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
import { subscribeReaderHighlightAction, type AnchorRect } from './highlight-events'
import * as libraryAPI from '../../../bindings/github.com/coolerks/Fealdhord/internal/library/service'
import type { Highlight as HighlightItem } from '../../../bindings/github.com/coolerks/Fealdhord/internal/library/models'

export const articleHighlightsKey = (articleId: string) => ['library', 'highlights', articleId] as const
export const allHighlightsKey = ['library', 'highlights', 'all'] as const

type PopoverState = {
  highlight?: HighlightItem
  draftAnchor?: HighlightAnchorInput
  anchorRect: AnchorRect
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

type CrossSideMarker = {
  blockId: string
  host: HTMLSpanElement
  items: HighlightItem[]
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
  const [hoverNote, setHoverNote] = useState<{ item: HighlightItem; anchorRect: AnchorRect } | null>(null)
  const hoverCardRef = useRef<HTMLDivElement>(null)
  const hoverShowTimer = useRef<number | null>(null)
  const hoverHideTimer = useRef<number | null>(null)
  const hoverCardActive = useRef(false)
  const hoveredItemIdRef = useRef<string | null>(null)

  const allColorOptions = useMemo(() => {
    const presetVals = new Set<string>(PRESET_HIGHLIGHT_COLORS.map(c => c.value.toLowerCase()))
    const extras = (customColors ?? []).filter(c => c && !presetVals.has(c.toLowerCase())).map(value => ({ value, label: value }))
    return [...PRESET_HIGHLIGHT_COLORS, ...extras]
  }, [customColors])

  const query = useQuery({
    queryKey: articleHighlightsKey(articleId),
    queryFn: async () => {
      const res = await libraryAPI.ListHighlights({ article_id: articleId })
      if (!res.ok || !res.data) throw new Error(res.error?.message || '无法加载高亮')
      return res.data.items ?? []
    },
    enabled: Boolean(articleId),
    retry: false,
  })

  const highlights = useMemo(() => query.data ?? [], [query.data])

  const invalidate = useCallback(() => {
    void client.invalidateQueries({ queryKey: articleHighlightsKey(articleId) })
    void client.invalidateQueries({ queryKey: allHighlightsKey })
  }, [articleId, client])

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
      if (!res.ok || !res.data) throw new Error(res.error?.message || '创建高亮失败')
      return res.data
    },
    onSuccess: () => {
      invalidate()
      setPopover(null)
      window.getSelection()?.removeAllRanges()
    },
    onError: error => {
      void notify(error instanceof Error ? error.message : '创建高亮失败', undefined, true)
    },
  })

  const updateMutation = useMutation({
    mutationFn: async (input: { id: string; color: string; note: string }) => {
      const res = await libraryAPI.UpdateHighlight(input)
      if (!res.ok || !res.data) throw new Error(res.error?.message || '更新高亮失败')
      return res.data
    },
    onSuccess: () => {
      invalidate()
      setPopover(null)
    },
    onError: error => {
      void notify(error instanceof Error ? error.message : '更新高亮失败', undefined, true)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await libraryAPI.DeleteHighlight({ id })
      if (!res.ok) throw new Error(res.error?.message || '删除高亮失败')
    },
    onSuccess: () => {
      invalidate()
      setPopover(null)
    },
    onError: error => {
      void notify(error instanceof Error ? error.message : '删除高亮失败', undefined, true)
    },
  })

  // 订阅来自 SelectionToolbar 的高亮/批注动作
  useEffect(() => {
    return subscribeReaderHighlightAction(action => {
      if (action.articleId !== articleId) return
      if (action.mode === 'highlight') {
        createMutation.mutate({ anchor: action.anchor, color: colorDraft || DEFAULT_HIGHLIGHT_COLOR, note: '' })
        return
      }
      const sel = window.getSelection()
      const domRect = sel && sel.rangeCount > 0 ? sel.getRangeAt(0).getBoundingClientRect() : null
      const anchorRect: AnchorRect = action.anchorRect ?? (domRect && (domRect.width > 0 || domRect.height > 0)
        ? { left: domRect.left, top: domRect.top, right: domRect.right, bottom: domRect.bottom }
        : { left: window.innerWidth / 2 - 160, top: 140, right: window.innerWidth / 2 + 160, bottom: 160 })
      setNoteDraft('')
      setColorDraft(DEFAULT_HIGHLIGHT_COLOR)
      setAddingColor(false)
      setPopover({ draftAnchor: action.anchor, anchorRect })
    })
  }, [articleId, colorDraft, createMutation])

  // 计算高亮半透明叠层几何与异侧段落前批注图标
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

    let active = true
    const measureBoxes = () => {
      if (!active) return
      const nextBoxes: Array<HighlightBox & { key: string; color: string }> = []
      for (const { item, range } of activeRanges) {
        const color = safeHighlightColor(item.color || DEFAULT_HIGHLIGHT_COLOR)
        const boxes = computeHighlightLineBoxes(range, container)
        for (let i = 0; i < boxes.length; i++) {
          nextBoxes.push({ ...boxes[i], key: `${item.id}-${i}`, color })
        }
      }
      setOverlayBoxes(nextBoxes)
    }

    // 清理旧的异侧图标宿主并挂载新的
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

  // 点击正文已有高亮区域时弹出编辑浮层
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const handleClick = (event: MouseEvent) => {
      const sel = window.getSelection()
      if (sel && !sel.isCollapsed && sel.toString().trim()) return
      if (event.target instanceof Element && event.target.closest('a, button, [data-highlight-marker]')) return
      const x = event.clientX
      const y = event.clientY
      for (const entry of rangeMapRef.current) {
        const rects = entry.range.getClientRects()
        for (const rect of Array.from(rects)) {
          if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
            setHoverNote(null)
            setNoteDraft(entry.item.note || '')
            setColorDraft(entry.item.color || DEFAULT_HIGHLIGHT_COLOR)
            setAddingColor(false)
            setPopover({
              highlight: entry.item,
              anchorRect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom },
            })
            return
          }
        }
      }
    }
    container.addEventListener('click', handleClick)
    return () => container.removeEventListener('click', handleClick)
  }, [containerRef])

  // 鼠标悬停带批注的高亮区域时显示 HoverCard
  useEffect(() => {
    const container = containerRef.current
    if (!container || !highlightHoverEnabled || popover) {
      if (hoverShowTimer.current) { window.clearTimeout(hoverShowTimer.current); hoverShowTimer.current = null }
      if (hoverHideTimer.current) { window.clearTimeout(hoverHideTimer.current); hoverHideTimer.current = null }
      hoveredItemIdRef.current = null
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
          hoveredItemIdRef.current = null
          setHoverNote(null)
        }
      }, 150)
    }
    const handleMouseMove = (event: MouseEvent) => {
      const x = event.clientX
      const y = event.clientY
      for (const entry of rangeMapRef.current) {
        if (!entry.item.note?.trim()) continue
        const rects = entry.range.getClientRects()
        for (const rect of Array.from(rects)) {
          if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
            if (hoverHideTimer.current) { window.clearTimeout(hoverHideTimer.current); hoverHideTimer.current = null }
            // 仍在同一条高亮内移动时保持 HoverCard 固定不动，避免抖动或跟随鼠标
            if (hoveredItemIdRef.current === entry.item.id) return
            const box = entry.range.getBoundingClientRect()
            const anchorRect = { left: box.left, top: box.top, right: box.right, bottom: box.bottom }
            if (hoverShowTimer.current) window.clearTimeout(hoverShowTimer.current)
            hoverShowTimer.current = window.setTimeout(() => {
              hoverShowTimer.current = null
              hoveredItemIdRef.current = entry.item.id
              setHoverNote({ item: entry.item, anchorRect })
            }, 140)
            return
          }
        }
      }
      scheduleHide()
    }
    const handleMouseLeave = () => scheduleHide()
    const handleScroll = () => {
      clearTimers()
      hoveredItemIdRef.current = null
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
  }, [containerRef, highlightHoverEnabled, popover])

  const isDirty = Boolean(
    popover && (
      popover.highlight
        ? (noteDraft !== (popover.highlight.note || '') || colorDraft.toLowerCase() !== (popover.highlight.color || DEFAULT_HIGHLIGHT_COLOR).toLowerCase())
        : noteDraft.trim().length > 0
    ),
  )

  // 根据浮层实测尺寸动态计算防遮挡坐标，并支持 Esc 关闭与外部点击关闭（有未保存草稿时防止误关）
  useLayoutEffect(() => {
    if (!popover) return
    const updatePosition = () => {
      const el = popoverRef.current
      const width = el?.offsetWidth || 320
      const height = el?.offsetHeight || 200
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
    if (popover.highlight) {
      updateMutation.mutate({ id: popover.highlight.id, color: colorDraft, note: noteDraft })
    } else if (popover.draftAnchor) {
      createMutation.mutate({ anchor: popover.draftAnchor, color: colorDraft, note: noteDraft })
    }
  }

  const busy = createMutation.isPending || updateMutation.isPending || deleteMutation.isPending
  const resolvedPos = popoverPos ?? (popover ? computePopoverPosition(popover.anchorRect, 320, 200) : { left: 12, top: 12 })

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
              aria-label={`查看本段 ${marker.items.length} 条批注`}
              className="inline-flex size-5 items-center justify-center rounded-md border border-border/80 bg-amber-500/15 text-amber-700 transition-colors hover:bg-amber-500/25 dark:text-amber-300"
              onClick={event => {
                event.stopPropagation()
                const first = marker.items[0]
                if (!first) return
                const rect = event.currentTarget.getBoundingClientRect()
                setNoteDraft(first.note || '')
                setColorDraft(first.color || DEFAULT_HIGHLIGHT_COLOR)
                setAddingColor(false)
                setPopover({
                  highlight: first,
                  anchorRect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom },
                })
              }}
            >
              <MessageSquareText className="size-3" />
            </button>
          </HoverCardTrigger>
          <HoverCardContent side="top" align="start" className="w-80 space-y-2.5 text-xs">
            {marker.items.map(item => (
              <div key={item.id} className="space-y-1 border-b border-border/60 pb-2 last:border-b-0 last:pb-0">
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span className="inline-block size-2.5 rounded-full" style={{ backgroundColor: item.color || DEFAULT_HIGHLIGHT_COLOR }} />
                  <span>{item.target_side === 'translation' ? '译文摘录' : '原文摘录'}</span>
                </div>
                <blockquote className="border-l-2 border-border pl-2 text-foreground/90">{item.exact}</blockquote>
                {item.note && <p className="whitespace-pre-wrap text-foreground">{item.note}</p>}
              </div>
            ))}
          </HoverCardContent>
        </HoverCard>,
        marker.host,
      ))}

      {popover && createPortal(
        <div
          ref={popoverRef}
          role="dialog"
          aria-label={popover.highlight ? '编辑高亮与批注' : '添加批注'}
          style={{ left: resolvedPos.left, top: resolvedPos.top }}
          className="fixed z-50 flex max-h-[min(360px,calc(100dvh-24px))] w-80 flex-col overflow-hidden rounded-xl border border-border bg-popover text-sm text-popover-foreground shadow-lg"
          onMouseDown={event => event.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-2 border-b border-border/60 px-3 py-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {allColorOptions.map(item => (
                <button
                  key={item.value}
                  type="button"
                  aria-label={`选择颜色 ${item.label}`}
                  title={item.label}
                  style={{ backgroundColor: item.value }}
                  className={`size-5 rounded-full border transition-transform ${colorDraft.toLowerCase() === item.value.toLowerCase() ? 'scale-110 ring-2 ring-ring ring-offset-1' : 'border-foreground/15 hover:scale-105'}`}
                  onClick={() => setColorDraft(item.value)}
                />
              ))}
              <Popover.Root open={addingColor} onOpenChange={setAddingColor}>
                <Popover.Trigger asChild>
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="outline"
                    className="size-5 rounded-full"
                    aria-label="添加自定义颜色"
                    title="添加自定义颜色"
                  >
                    <Plus className="size-3" />
                  </Button>
                </Popover.Trigger>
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
                      <Button type="button" size="xs" variant="ghost" onClick={() => setAddingColor(false)}>取消</Button>
                      <Button type="button" size="xs" onClick={() => addCustomColor(newColor)}>添加颜色</Button>
                    </div>
                  </Popover.Content>
                </Popover.Portal>
              </Popover.Root>
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                aria-label="询问 AI"
                title="询问 AI"
                onClick={() => {
                  const text = popover.highlight?.exact ?? popover.draftAnchor?.exact ?? ''
                  sendQuoteToChat(text, { target: 'inline', context: { kind: 'article', id: articleId, label: articleTitle } })
                }}
              >
                <Sparkles className="size-3.5" />
              </Button>
              {popover.highlight && (
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  aria-label="删除高亮"
                  title="删除高亮"
                  disabled={busy}
                  onClick={() => deleteMutation.mutate(popover.highlight!.id)}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              )}
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            <Textarea
              ref={textareaRef}
              rows={3}
              placeholder="写下你的批注或想法…"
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
            <span className="text-[11px] text-muted-foreground">{isDirty ? '有未保存批注' : ''}</span>
            <div className="flex items-center gap-1.5">
              <Button type="button" size="xs" variant="outline" disabled={busy} onClick={() => setPopover(null)}>取消</Button>
              <Button type="button" size="xs" disabled={busy} onClick={submitPopover}>保存</Button>
            </div>
          </div>
        </div>,
        document.body,
      )}

      {!popover && highlightHoverEnabled && hoverNote && createPortal(
        <div
          ref={hoverCardRef}
          role="tooltip"
          style={computePopoverPosition(hoverNote.anchorRect, 288, 120)}
          className="fixed z-40 w-72 cursor-pointer rounded-xl border border-border bg-popover p-3 text-xs text-popover-foreground shadow-md"
          onMouseEnter={() => {
            hoverCardActive.current = true
            if (hoverHideTimer.current) { window.clearTimeout(hoverHideTimer.current); hoverHideTimer.current = null }
          }}
          onMouseLeave={() => {
            hoverCardActive.current = false
            hoverHideTimer.current = window.setTimeout(() => {
              hoverHideTimer.current = null
              if (!hoverCardActive.current) {
                hoveredItemIdRef.current = null
                setHoverNote(null)
              }
            }, 120)
          }}
          onClick={() => {
            const target = hoverNote
            hoveredItemIdRef.current = null
            setHoverNote(null)
            setNoteDraft(target.item.note || '')
            setColorDraft(target.item.color || DEFAULT_HIGHLIGHT_COLOR)
            setAddingColor(false)
            setPopover({ highlight: target.item, anchorRect: target.anchorRect })
          }}
        >
          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <span className="inline-block size-2.5 shrink-0 rounded-full" style={{ backgroundColor: hoverNote.item.color || DEFAULT_HIGHLIGHT_COLOR }} />
            <span>批注</span>
            <span className="ml-auto opacity-70">点击编辑</span>
          </div>
          <p className="max-h-40 overflow-y-auto whitespace-pre-wrap leading-relaxed text-foreground">{hoverNote.item.note}</p>
        </div>,
        document.body,
      )}
    </>
  )
}
