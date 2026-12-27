import { useLocale } from '@/i18n'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { BookOpen, Copy, Highlighter, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { notify } from '@/lib/notifications'
import { native } from '@/lib/native'
import { animateWorkspaceEntry } from '@/lib/workspace-motion'
import { readMotionMode } from '@/lib/motion-tokens'
import { allHighlightsKey, articleHighlightsKey } from '@/features/reader/ReaderHighlights'
import { DEFAULT_HIGHLIGHT_COLOR } from '@/features/reader/highlight-anchor'
import * as libraryAPI from '../../../bindings/github.com/coolerks/Fealdhord/internal/library/service'
import type { Highlight } from '../../../bindings/github.com/coolerks/Fealdhord/internal/library/models'


const pageSize = 100

export function NotesView({ onOpenArticle }: { onOpenArticle: (articleId: string) => void }) {
  const locale = useLocale()
  const dateFormat = useMemo(() => new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }), [locale])
  const client = useQueryClient()
  const sectionRef = useRef<HTMLElement>(null)
  const [search, setSearch] = useState('')
  const [exporting, setExporting] = useState(false)
  useLayoutEffect(() => animateWorkspaceEntry([sectionRef.current], readMotionMode(), 6), [])

  const query = useInfiniteQuery({
    queryKey: [...allHighlightsKey, search.trim()],
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const res = await libraryAPI.ListHighlights({ search: search.trim(), limit: pageSize, offset: pageParam })
      if (!res.ok || !res.data) throw new Error(res.error?.message || '无法加载笔记')
      return res.data
    },
    getNextPageParam: (page, _pages, offset) => {
      const count = page.items?.length ?? 0
      const next = offset + count
      return count > 0 && next < page.total ? next : undefined
    },
    retry: false,
  })
  const total = query.data?.pages.at(-1)?.total ?? 0

  const deleteMutation = useMutation({
    mutationFn: async (item: Highlight) => {
      const res = await libraryAPI.DeleteHighlight({ id: item.id })
      if (!res.ok) throw new Error(res.error?.message || '删除失败')
      return item
    },
    onSuccess: item => {
      void client.invalidateQueries({ queryKey: allHighlightsKey })
      void client.invalidateQueries({ queryKey: articleHighlightsKey(item.article_id) })
      void notify('已删除高亮笔记')
    },
    onError: error => {
      void notify(error instanceof Error ? error.message : '删除失败', undefined, true)
    },
  })

  const grouped = useMemo(() => {
    const items = query.data?.pages.flatMap(page => page.items ?? []) ?? []
    const seen = new Set<string>()
    const map = new Map<string, { articleId: string; title: string; url: string; feedTitle: string; items: Highlight[] }>()
    for (const item of items) {
      if (seen.has(item.id)) continue
      seen.add(item.id)
      const existing = map.get(item.article_id)
      if (existing) existing.items.push(item)
      else map.set(item.article_id, {
        articleId: item.article_id,
        title: item.article_title || '无标题文章',
        url: item.article_url,
        feedTitle: item.feed_title,
        items: [item],
      })
    }
    return Array.from(map.values())
  }, [query.data?.pages])

  async function copyExportMarkdown(articleId = '') {
    if (exporting) return
    setExporting(true)
    try {
      const res = await libraryAPI.ExportHighlightsMarkdown({ article_id: articleId })
      if (!res.ok || !res.data) {
        void notify(res.error?.message || '导出失败', undefined, true)
        return
      }
      if (!res.data.markdown) {
        void notify('没有可导出的高亮笔记')
        return
      }
      await native.copy(res.data.markdown)
      void notify(`已复制 ${res.data.count} 条高亮的 Markdown，可直接粘贴至 Obsidian / Logseq`)
    } finally {
      setExporting(false)
    }
  }

  return (
    <section ref={sectionRef} className="flex min-h-0 flex-1 flex-col" aria-label="高亮与笔记">
      <header className="workspace-toolbar articles-toolbar">
        <div className="articles-heading">
          <h1>笔记</h1>
          <span>{total} 条</span>
        </div>
        <div className="toolbar-actions flex items-center gap-2">
          <Input
            aria-label="搜索高亮与批注"
            placeholder="搜索摘录、批注或文章…"
            className="h-8 w-52"
            value={search}
            onChange={event => setSearch(event.target.value)}
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={exporting || total === 0}
            onClick={() => { void copyExportMarkdown('') }}
          >
            <Copy className="size-3.5" />导出全部 Markdown
          </Button>
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl space-y-4 p-4">
          {query.isPending && <p role="status" className="text-sm text-muted-foreground">正在加载笔记…</p>}
          {query.isError && !query.isFetchNextPageError && <p role="alert" className="text-sm text-destructive">无法读取笔记，请重试。</p>}
          {query.isSuccess && grouped.length === 0 && (
            <Empty className="py-16">
              <EmptyHeader>
                <EmptyMedia variant="icon"><Highlighter /></EmptyMedia>
                <EmptyTitle>{search.trim() ? '没有匹配的笔记' : '还没有高亮与批注'}</EmptyTitle>
                <EmptyDescription>在阅读文章时划选文字即可创建高亮或批注。</EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
          {grouped.map(group => (
            <article key={group.articleId} className="rounded-xl border border-border bg-card p-4 shadow-xs">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <button
                    type="button"
                    className="text-left text-sm font-semibold text-foreground hover:underline"
                    onClick={() => onOpenArticle(group.articleId)}
                  >
                    {group.title}
                  </button>
                  <p className="mt-0.5 text-xs text-muted-foreground">{group.feedTitle}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button type="button" size="xs" variant="ghost" onClick={() => onOpenArticle(group.articleId)}>
                    <BookOpen className="size-3.5" />打开原文
                  </Button>
                  <Button type="button" size="xs" variant="ghost" disabled={exporting} onClick={() => { void copyExportMarkdown(group.articleId) }}>
                    <Copy className="size-3.5" />导出 MD
                  </Button>
                </div>
              </div>
              <ul className="space-y-2.5">
                {group.items.map(item => {
                  const dt = new Date(item.updated_at)
                  const timeLabel = Number.isNaN(dt.getTime()) ? '' : dateFormat.format(dt)
                  return (
                    <li key={item.id} className="rounded-lg border border-border/70 bg-muted/25 p-3 text-sm">
                      <div className="flex items-start gap-2.5">
                        <span
                          className="mt-1.5 inline-block size-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: item.color || DEFAULT_HIGHLIGHT_COLOR }}
                        />
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <blockquote className="whitespace-pre-wrap text-[13px] leading-relaxed text-foreground/90">
                            {item.exact}
                          </blockquote>
                          {item.note && (
                            <p className="whitespace-pre-wrap rounded-md bg-background/70 px-2.5 py-1.5 text-xs text-foreground">
                              {item.note}
                            </p>
                          )}
                          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                            <span>{item.target_side === 'translation' ? '译文' : '原文'}</span>
                            {item.orphaned && <span className="text-amber-600 dark:text-amber-400">失效高亮</span>}
                            {timeLabel && <span className="tabular-nums">{timeLabel}</span>}
                          </div>
                        </div>
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="ghost"
                          aria-label="删除高亮"
                          disabled={deleteMutation.isPending}
                          onClick={() => deleteMutation.mutate(item)}
                        >
                          <Trash2 className="size-3.5 text-muted-foreground hover:text-destructive" />
                        </Button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </article>
          ))}
          {query.hasNextPage && (
            <Button type="button" size="sm" variant="outline" disabled={query.isFetching}
              onClick={() => { void query.fetchNextPage() }}>
              {query.isFetchingNextPage ? '正在加载…' : query.isFetchNextPageError ? '重新加载更多笔记' : '加载更多笔记'}
            </Button>
          )}
        </div>
      </div>
    </section>
  )
}
