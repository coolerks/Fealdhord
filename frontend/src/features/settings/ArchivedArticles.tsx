import { useLocale, useUI } from '@/i18n'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Archive } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FieldError } from '@/components/ui/field'
import { ConfirmDialog, SettingCard, SettingEmpty, SettingRow, SettingSection } from './settings-primitives'
import { invalidateRSS } from '@/lib/refresh'
import { globalConversationsKey } from '@/features/chat/ConversationMenu'
import * as libraryAPI from '../../../bindings/github.com/coolerks/Fealdhord/internal/library/service'
import type { ArchivedArticle } from '../../../bindings/github.com/coolerks/Fealdhord/internal/library/models'

export const archivedArticlesKey = ['library', 'archived-articles'] as const
const pageSize = 50
export function ArchivedArticles() {
  const locale = useLocale()
  const t = useUI()
  const dateFormat = new Intl.DateTimeFormat(locale, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })

  function formatArchivedTime(iso: string) {
    const date = new Date(iso)
    return Number.isNaN(date.getTime()) ? '' : dateFormat.format(date)
  }

  const cache = useQueryClient()
  const [search, setSearch] = useState('')
  const [offset, setOffset] = useState(0)
  const [deleting, setDeleting] = useState<ArchivedArticle | null>(null)

  const archived = useQuery({
    queryKey: [...archivedArticlesKey, search.trim(), offset],
    queryFn: async () => {
      const res = await libraryAPI.ListArchivedArticles({ search: search.trim(), limit: pageSize, offset })
      if (!res.ok || !res.data) throw new Error(res.error?.message || t('archiveList_load'))
      return res.data
    },
    retry: false,
  })

  const items = archived.data?.items ?? []
  const total = archived.data?.total ?? 0
  const hasMore = offset + items.length < total

  const change = useMutation({
    mutationFn: async ({ item, remove }: { item: ArchivedArticle; remove: boolean }) => {
      const res = remove
        ? await libraryAPI.DeleteArticlesPermanently({ article_ids: [item.id] })
        : await libraryAPI.RestoreArticles({ article_ids: [item.id] })
      if (!res.ok) throw new Error(res.error?.message || t('chatError_Unknown'))
      return res.data
    },
    onSuccess: async (_result, { remove }) => {
      if (remove) setDeleting(null)
      if (items.length === 1 && offset > 0 && !hasMore) setOffset(Math.max(0, offset - pageSize))
      invalidateRSS(cache)
      await Promise.all([
        cache.invalidateQueries({ queryKey: archivedArticlesKey }),
        cache.invalidateQueries({ queryKey: globalConversationsKey }),
        cache.invalidateQueries({ queryKey: ['chat', 'conversations'] }),
      ])
    },
  })

  const busy = change.isPending || archived.isFetching
  const error = change.isError ? (change.error instanceof Error ? change.error.message : t('chatError_Unknown')) : undefined

  return (
    <SettingSection
      title={t('archiveList_title')}
      actions={
        <div className="flex items-center gap-2">
          <Input
            aria-label={t('archiveList_search')}
            placeholder={t('archiveList_placeholder')}
            className="h-8 w-48"
            value={search}
            onChange={event => {
              setSearch(event.target.value)
              setOffset(0)
            }}
          />
          {archived.isError && (
            <Button size="sm" variant="outline" onClick={() => void archived.refetch()}>{t('reader_retry')}</Button>
          )}
        </div>
      }
    >
      <SettingCard>
        {archived.isPending && <SettingRow><span role="status">{t('common_loading')}</span></SettingRow>}
        {archived.isError && <SettingRow><FieldError>{t('archiveList_load')}</FieldError></SettingRow>}
        {archived.isSuccess && items.length === 0 && (
          <SettingEmpty icon={<Archive className="size-4" />} title={search.trim() ? t('archiveList_none') : t('archiveList_empty')} />
        )}
        {items.map(item => (
          <SettingRow key={item.id}>
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="truncate font-medium" title={item.title}>{item.title || t('shell_untitled')}</div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="truncate">{item.feed_title}</span>
                {item.archived_at && <span className="shrink-0 tabular-nums">{t('reply_archived', {time:formatArchivedTime(item.archived_at)})}</span>}
              </div>
            </div>
            <div className="flex shrink-0 gap-1">
              <Button size="sm" variant="ghost" aria-label={t('archiveList_restore', { title: item.title || t('shell_untitled') })} disabled={busy}
                onClick={() => change.mutate({ item, remove: false })}>{t('common_restore')}</Button>
              <Button size="sm" variant="ghost" aria-label={t('archiveList_delete', { title: item.title || t('shell_untitled') })} disabled={busy}
                onClick={() => { change.reset(); setDeleting(item) }}>{t('tools_delete')}</Button>
            </div>
          </SettingRow>
        ))}
        {(offset > 0 || hasMore) && (
          <SettingRow>
            <Button size="sm" variant="outline" disabled={busy || offset === 0} onClick={() => setOffset(Math.max(0, offset - pageSize))}>{t('common_prev')}</Button>
            <span className="text-xs text-muted-foreground tabular-nums">{t('archiveList_total', { n: total.toLocaleString(locale) })}</span>
            <Button size="sm" variant="outline" disabled={busy || !hasMore} onClick={() => setOffset(offset + pageSize)}>{t('common_next')}</Button>
          </SettingRow>
        )}
      </SettingCard>
      {error && !deleting && <FieldError>{error}</FieldError>}
      <ConfirmDialog
        open={Boolean(deleting)}
        title={deleting ? t('archiveList_confirm', { title: deleting.title || t('shell_untitled') }) : ''}
        description={t('archiveList_warning')}
        confirmLabel={t('shell_confirmDelete')}
        destructive
        busy={change.isPending}
        error={deleting ? error : undefined}
        onOpenChange={open => { if (!open && !change.isPending) { setDeleting(null); change.reset() } }}
        onConfirm={() => { if (deleting) change.mutate({ item: deleting, remove: true }) }}
      />
    </SettingSection>
  )
}
