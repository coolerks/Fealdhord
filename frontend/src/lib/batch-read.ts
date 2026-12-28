import { translateUI } from '@/i18n'
import type { QueryClient } from '@tanstack/react-query'
import { invalidateRSS } from './refresh'
import { updateCachedArticles } from './library-query'
import { notify, notifyWithUndo } from './notifications'
import * as libraryAPI from '../../bindings/github.com/coolerks/Fealdhord/internal/library/service'
import type { QueryRequest } from '../../bindings/github.com/coolerks/Fealdhord/internal/library/models'

const maxBatchReadIDs = 10_000

async function undoRead(client: QueryClient, ids: string[], isRead: boolean) {
  let restored = 0
  try {
    for (let offset = 0; offset < ids.length; offset += maxBatchReadIDs) {
      const undo = await libraryAPI.BatchSetRead({ article_ids: ids.slice(offset, offset + maxBatchReadIDs), value: isRead })
      if (!undo.ok || !undo.data) throw new Error(undo.error?.message || translateUI('feedback_undo'))
      restored += undo.data.affected
    }
    updateCachedArticles(client, ids, { isRead })
  } finally {
    invalidateRSS(client)
  }
  void notify(translateUI('feedback_restore', { n: String(restored), state: translateUI(isRead ? 'article_read' : 'unread') }))
}

export async function markQueryReadWithUndo(
  client: QueryClient,
  query: QueryRequest,
  options?: { beforeDays?: number; basis?: string; label?: string },
) {
  const res = await libraryAPI.MarkQueryRead({
    query,
    before_days: options?.beforeDays ?? 0,
    basis: options?.basis ?? 'fetched_at',
    dry_run: false,
  })
  if (!res.ok || !res.data) {
    void notify(res.error?.message || translateUI('feedback_markFailed'), undefined, true)
    return 0
  }
  const ids = res.data.article_ids ?? []
  if (ids.length === 0) {
    void notify(translateUI('feedback_none'))
    return 0
  }
  updateCachedArticles(client, ids, { isRead: true })
  invalidateRSS(client)
  const prefix = options?.label ? `${options.label} · ` : ''
  notifyWithUndo(prefix + translateUI('feedback_read', { n: String(ids.length), count: ids.length }), () => undoRead(client, ids, false))
  return ids.length
}

export async function batchSetReadWithUndo(client: QueryClient, articleIDs: string[], isRead: boolean) {
  if (articleIDs.length === 0) return 0
  const res = await libraryAPI.BatchSetRead({ article_ids: articleIDs, value: isRead })
  if (!res.ok || !res.data) {
    void notify(res.error?.message || translateUI('feedback_updateFailed'), undefined, true)
    return 0
  }
  const changed = res.data.article_ids ?? []
  if (changed.length === 0) {
    void notify(isRead ? translateUI('feedback_allRead') : translateUI('feedback_allUnread'))
    return 0
  }
  updateCachedArticles(client, changed, { isRead })
  invalidateRSS(client)
  notifyWithUndo(
    translateUI(isRead ? 'feedback_read' : 'feedback_unread', { n: String(changed.length), count: changed.length }),
    () => undoRead(client, changed, !isRead),
  )
  return changed.length
}
