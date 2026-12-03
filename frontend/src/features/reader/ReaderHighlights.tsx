import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Highlighter, MessageSquareText, Plus, Sparkles, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { ColorPicker } from '@/components/ui/color-picker'
import { notify } from '@/lib/notifications'
import { useWorkspace } from '@/stores/workspace'
import { sendQuoteToChat } from '@/features/chat/chat-scope'
import type { TranslationDisplayMode } from '@/lib/translation-api'
import {
  clearCustomHighlights,
  DEFAULT_HIGHLIGHT_COLOR,
  locateHighlightRange,
  PRESET_HIGHLIGHT_COLORS,
  syncCustomHighlightStyles,
} from './highlight-anchor'
import type { HighlightAnchorInput } from './highlight-anchor'
import { subscribeReaderHighlightAction } from './highlight-events'
import * as libraryAPI from '../../../bindings/github.com/coolerks/Fealdhord/internal/library/service'
import type { Highlight as HighlightItem } from '../../../bindings/github.com/coolerks/Fealdhord/internal/library/models'

export const articleHighlightsKey = (articleId: string) => ['library', 'highlights', articleId] as const
export const allHighlightsKey = ['library', 'highlights', 'all'] as const

type PopoverState = {
  highlight?: HighlightItem
  draftAnchor?: HighlightAnchorInput
  x: number
  y: number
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
  const patch = useWorkspace(state => state.patch)
  const [popover, setPopover] = useState<PopoverState | null>(null)
  const [noteDraft, setNoteDraft] = useState('')
  const [colorDraft, setColorDraft] = useState<string>(DEFAULT_HIGHLIGHT_COLOR)
  const [addingColor, setAddingColor] = useState(false)
  const [newColor, setNewColor] = useState('#fed7aa')
  const [markers, setMarkers] = useState<CrossSideMarker[]>([])
  const rangeMapRef = useRef<Array<{ item: HighlightItem; range: Range }>>([])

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
      const rect = sel && sel.rangeCount > 0 ? sel.getRangeAt(0).getBoundingClientRect() : null
      setNoteDraft('')
      setColorDraft(DEFAULT_HIGHLIGHT_COLOR)
      setAddingColor(false)
      setPopover({
        draftAnchor: action.anchor,
        x: Math.min(window.innerWidth - 320, Math.max(16, (rect?.left ?? window.innerWidth / 2))),
        y: Math.min(window.innerHeight - 260, Math.max(16, (rect?.bottom ?? 160) + 10)),
      })
    })
  }, [articleId, colorDraft, createMutation])

  // 应用 Custom Highlight API + 异侧段落前批注图标
  useLayoutEffect(() => {
    const root = containerRef.current?.querySelector<HTMLElement>('.reader-html')
    if (!root) {
      clearCustomHighlights()
      return
    }
    const rangesByColor = new Map<string, Range[]>()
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
          const color = item.color || DEFAULT_HIGHLIGHT_COLOR
          const list = rangesByColor.get(color)
          if (list) list.push(range)
          else rangesByColor.set(color, [range])
        }
      } else if (item.block_id) {
        const list = crossSideByBlock.get(item.block_id)
        if (list) list.push(item)
        else crossSideByBlock.set(item.block_id, [item])
      }
    }

    rangeMapRef.current = activeRanges
    syncCustomHighlightStyles(rangesByColor)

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
    let active = true
    queueMicrotask(() => {
      if (active) setMarkers(createdHosts)
    })

    return () => {
      active = false
      clearCustomHighlights()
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
            setNoteDraft(entry.item.note || '')
            setColorDraft(entry.item.color || DEFAULT_HIGHLIGHT_COLOR)
            setAddingColor(false)
            setPopover({
              highlight: entry.item,
              x: Math.min(window.innerWidth - 320, Math.max(16, x - 40)),
              y: Math.min(window.innerHeight - 280, Math.max(16, rect.bottom + 8)),
            })
            return
          }
        }
      }
    }
    container.addEventListener('click', handleClick)
    return () => container.removeEventListener('click', handleClick)
  }, [containerRef])

  function addCustomColor(color: string) {
    const trimmed = color.trim()
    if (!trimmed) return
    const next = Array.from(new Set([...(customColors ?? []), trimmed])).slice(-12)
    patch({ custom_highlight_colors: next })
    setColorDraft(trimmed)
    setAddingColor(false)
  }

  const busy = createMutation.isPending || updateMutation.isPending || deleteMutation.isPending

  return (
    <>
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
                setNoteDraft(first.note || '')
                setColorDraft(first.color || DEFAULT_HIGHLIGHT_COLOR)
                setAddingColor(false)
                setPopover({
                  highlight: first,
                  x: Math.min(window.innerWidth - 320, Math.max(16, event.clientX)),
                  y: Math.min(window.innerHeight - 280, Math.max(16, event.clientY + 10)),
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
          role="dialog"
          aria-label={popover.highlight ? '编辑高亮与批注' : '添加批注'}
          style={{ left: popover.x, top: popover.y }}
          className="fixed z-50 w-80 rounded-xl border border-border bg-popover p-3 text-sm text-popover-foreground shadow-lg"
          onMouseDown={event => event.stopPropagation()}
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Highlighter className="size-3.5" />
              {popover.highlight ? '编辑高亮与批注' : '添加批注'}
            </span>
            <Button type="button" size="icon-xs" variant="ghost" aria-label="关闭" onClick={() => setPopover(null)}>
              <X className="size-3.5" />
            </Button>
          </div>
          <blockquote className="mb-2.5 line-clamp-3 border-l-2 border-border pl-2 text-xs text-muted-foreground">
            {popover.highlight?.exact ?? popover.draftAnchor?.exact}
          </blockquote>
          <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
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
            <Button
              type="button"
              size="icon-xs"
              variant="outline"
              className="size-5 rounded-full"
              aria-label="添加自定义颜色"
              title="添加自定义颜色"
              onClick={() => setAddingColor(v => !v)}
            >
              <Plus className="size-3" />
            </Button>
          </div>
          {addingColor && (
            <div className="mb-2.5 space-y-2 rounded-lg border border-border bg-muted/30 p-2">
              <ColorPicker value={newColor} onChange={setNewColor} />
              <div className="flex justify-end gap-1.5">
                <Button type="button" size="xs" variant="ghost" onClick={() => setAddingColor(false)}>取消</Button>
                <Button type="button" size="xs" onClick={() => addCustomColor(newColor)}>添加颜色</Button>
              </div>
            </div>
          )}
          <Textarea
            rows={3}
            placeholder="写下你的批注或想法…"
            value={noteDraft}
            disabled={busy}
            onChange={event => setNoteDraft(event.target.value)}
            className="mb-2.5 text-xs"
          />
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1">
              {popover.highlight && (
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  disabled={busy}
                  onClick={() => deleteMutation.mutate(popover.highlight!.id)}
                >
                  <Trash2 className="size-3.5" />删除
                </Button>
              )}
              <Button
                type="button"
                size="xs"
                variant="ghost"
                onClick={() => {
                  const text = popover.highlight?.exact ?? popover.draftAnchor?.exact ?? ''
                  setPopover(null)
                  sendQuoteToChat(text, { target: 'inline', context: { kind: 'article', id: articleId, label: articleTitle } })
                }}
              >
                <Sparkles className="size-3.5" />问 AI
              </Button>
            </div>
            <div className="flex items-center gap-1.5">
              <Button type="button" size="xs" variant="outline" disabled={busy} onClick={() => setPopover(null)}>取消</Button>
              <Button
                type="button"
                size="xs"
                disabled={busy}
                onClick={() => {
                  if (popover.highlight) {
                    updateMutation.mutate({ id: popover.highlight.id, color: colorDraft, note: noteDraft })
                  } else if (popover.draftAnchor) {
                    createMutation.mutate({ anchor: popover.draftAnchor, color: colorDraft, note: noteDraft })
                  }
                }}
              >
                保存
              </Button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
