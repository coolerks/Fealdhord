import { useUI } from '@/i18n'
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
  const t = useUI()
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
      if (!res.ok || !res.data) throw new Error(res.error?.message || t('notes_load'))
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
      if (!res.ok) throw new Error(res.error?.message || t('notes_removeError'))
      return item
    },
    onSuccess: item => {
      void client.invalidateQueries({ queryKey: allHighlightsKey })
      void client.invalidateQueries({ queryKey: articleHighlightsKey(item.article_id) })
      void notify(t('notes_deleted'))
    },
    onError: error => {
      void notify(error instanceof Error ? error.message : t('notes_removeError'), undefined, true)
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
        title: item.article_title || t('notes_untitled'),
        url: item.article_url,
        feedTitle: item.feed_title,
        items: [item],
      })
    }
    return Array.from(map.values())
  }, [query.data?.pages, t])

  async function copyExportMarkdown(articleId = '') {
    if (exporting) return
    setExporting(true)
    try {
      const res = await libraryAPI.ExportHighlightsMarkdown({ article_id: articleId })
      if (!res.ok || !res.data) {
        void notify(res.error?.message || t('notes_exportError'), undefined, true)
        return
      }
      if (!res.data.markdown) {
        void notify(t('notes_noExport'))
        return
      }
      await native.copy(res.data.markdown)
      void notify(t('notes_copied', { total: String(res.data.count), count: res.data.count }))
    } finally {
      setExporting(false)
    }
  }

  return (
    <section ref={sectionRef} className="flex min-h-0 flex-1 flex-col" aria-label={t('notes_title')}>
      <header className="workspace-toolbar articles-toolbar">
        <div className="articles-heading">
          <h1>{t('nav_notes')}</h1>
          <span>{t('notes_count', {total: String(total)})}</span>
        </div>
        <div className="toolbar-actions flex items-center gap-2">
          <Input
            aria-label={t('notes_search')}
            placeholder={t('notes_placeholder')}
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
            <Copy className="size-3.5" />{t('notes_exportAll')}
          </Button>
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl space-y-4 p-4">
          {query.isPending && <p role="status" className="text-sm text-muted-foreground">{t('notes_pending')}</p>}
          {query.isError && !query.isFetchNextPageError && <p role="alert" className="text-sm text-destructive">{t('notes_failed')}</p>}
          {query.isSuccess && grouped.length === 0 && (
            <Empty className="py-16">
              <EmptyHeader>
                <EmptyMedia variant="icon"><Highlighter /></EmptyMedia>
                <EmptyTitle>{search.trim() ? t('notes_none') : t('notes_empty')}</EmptyTitle>
                <EmptyDescription>{t('notes_hint')}</EmptyDescription>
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
                    <BookOpen className="size-3.5" />{t('action_original')}
                  </Button>
                  <Button type="button" size="xs" variant="ghost" disabled={exporting} onClick={() => { void copyExportMarkdown(group.articleId) }}>
                    <Copy className="size-3.5" />{t('notes_md')}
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
                            <span>{item.target_side === 'translation' ? t('notes_translation') : t('notes_original')}</span>
                            {item.orphaned && <span className="text-amber-600 dark:text-amber-400">{t('notes_orphan')}</span>}
                            {timeLabel && <span className="tabular-nums">{timeLabel}</span>}
                          </div>
                        </div>
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="ghost"
                          aria-label={t('notes_remove')}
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
              {query.isFetchingNextPage ? t('notes_loading') : query.isFetchNextPageError ? t('notes_retry') : t('notes_more')}
            </Button>
          )}
        </div>
      </div>
    </section>
  )
}
