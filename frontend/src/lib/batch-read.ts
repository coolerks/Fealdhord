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
      if (!undo.ok || !undo.data) throw new Error(undo.error?.message || '撤销失败')
      restored += undo.data.affected
    }
    updateCachedArticles(client, ids, { isRead })
  } finally {
    invalidateRSS(client)
  }
  void notify(`已恢复 ${restored} 篇文章为${isRead ? '已读' : '未读'}`)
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
    void notify(res.error?.message || '批量标为已读失败', undefined, true)
    return 0
  }
  const ids = res.data.article_ids ?? []
  if (ids.length === 0) {
    void notify('没有需要标为已读的未读文章')
    return 0
  }
  updateCachedArticles(client, ids, { isRead: true })
  invalidateRSS(client)
  const prefix = options?.label ? `${options.label}：` : ''
  notifyWithUndo(`${prefix}已将 ${ids.length} 篇文章标为已读`, () => undoRead(client, ids, false))
  return ids.length
}

export async function batchSetReadWithUndo(client: QueryClient, articleIDs: string[], isRead: boolean) {
  if (articleIDs.length === 0) return 0
  const res = await libraryAPI.BatchSetRead({ article_ids: articleIDs, value: isRead })
  if (!res.ok || !res.data) {
    void notify(res.error?.message || '批量更新已读状态失败', undefined, true)
    return 0
  }
  const changed = res.data.article_ids ?? []
  if (changed.length === 0) {
    void notify(isRead ? '所选文章均已读' : '所选文章均未读')
    return 0
  }
  updateCachedArticles(client, changed, { isRead })
  invalidateRSS(client)
  notifyWithUndo(
    isRead ? `已将 ${changed.length} 篇文章标为已读` : `已将 ${changed.length} 篇文章标为未读`,
    () => undoRead(client, changed, !isRead),
  )
  return changed.length
}
