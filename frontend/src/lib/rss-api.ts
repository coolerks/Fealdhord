import { Events } from '@wailsio/runtime'
import '../../bindings/events'
import * as FeedService from '../../bindings/github.com/coolerks/Fealdhord/internal/feed/service'
import * as RefreshService from '../../bindings/github.com/coolerks/Fealdhord/internal/refresh/api'
import * as MediaService from '../../bindings/github.com/coolerks/Fealdhord/internal/media/api'
import { unwrap, APIError } from './api'
import type { AppError } from '../../bindings/github.com/coolerks/Fealdhord/internal/app/models'
import type { AddRequest, UpdateRequest, RevisionRequest } from '../../bindings/github.com/coolerks/Fealdhord/internal/feed/models'
import type { Snapshot } from '../../bindings/github.com/coolerks/Fealdhord/internal/refresh/models'
export type { Feed, Candidate, Page, UpdateRequest } from '../../bindings/github.com/coolerks/Fealdhord/internal/feed/models'
export type { Snapshot } from '../../bindings/github.com/coolerks/Fealdhord/internal/refresh/models'
export const feedsQueryKey = ['rss', 'feeds'] as const
export type ConfirmRestrictedFeed = (target: string, recurring: boolean) => Promise<boolean>

async function withConfirmation<T>(
  run: (approved: string[]) => Promise<{ ok: boolean; data?: T | null; error?: AppError | null; confirmation_target?: string }>,
  confirm: ConfirmRestrictedFeed,
  recurring: boolean,
  signal?: AbortSignal,
) {
  const approved: string[] = []
  for (;;) {
    signal?.throwIfAborted()
    const result = await run(approved)
    const target = result.confirmation_target
    if (!target || approved.includes(target) || approved.length >= 12) return unwrap(result)
    if (!await confirm(target, recurring)) throw new Error('已取消访问受限订阅地址。')
    approved.push(target)
  }
}

export const rssAPI = {
  async list() { return unwrap(await FeedService.List({include_archived:true})) },
  async discover(url: string, confirm?: ConfirmRestrictedFeed) {
    const data = confirm
      ? await withConfirmation(approved => FeedService.DiscoverWithConfirmation({ url }, approved), confirm, false)
      : unwrap(await FeedService.Discover({ url }))
    return data.candidates ?? []
  },
  async previewIcon(url:string, signal:AbortSignal) {
    const call = FeedService.PreviewIcon({url})
    const cancel = () => call.cancel()
    if (signal.aborted) cancel()
    signal.addEventListener('abort', cancel, {once:true})
    try { return await call } finally { signal.removeEventListener('abort', cancel) }
  },
  async add(request: AddRequest, confirm?: ConfirmRestrictedFeed) {
    if (!confirm) return unwrap(await FeedService.Add(request))
    return withConfirmation(approved => FeedService.AddWithConfirmation(request, approved), confirm, true)
  },
  async update(request: UpdateRequest, signal?: AbortSignal, confirm?: ConfirmRestrictedFeed) {
    async function run(approved?: string[]) {
      const call = approved ? FeedService.UpdateWithConfirmation(request, approved) : FeedService.Update(request)
      const cancel = () => call.cancel()
      if (signal?.aborted) cancel()
      signal?.addEventListener('abort', cancel, { once: true })
      try { return await call } finally { signal?.removeEventListener('abort', cancel) }
    }
    try {
      return confirm ? await withConfirmation(run, confirm, true, signal) : unwrap(await run())
    } catch (error) {
      if (signal?.aborted) throw new Error('保存请求已取消，请重新载入确认结果。')
      throw error
    }
  },
  async archive(request:RevisionRequest) { return unwrap(await FeedService.Remove(request)) },
  async restore(request:RevisionRequest) { return unwrap(await FeedService.Restore(request)) },
  async reorder(ids:string[]) {
    const result = await FeedService.Reorder({ids})
    if (!result.ok) throw new APIError(result.error ?? {code:'DatabaseError',message:'调整订阅顺序失败。',retryable:true})
  },
  async start(feed_ids:string[] = []) { return unwrap(await RefreshService.Start({feed_ids})) },
  async get(operation_id:string) { return unwrap(await RefreshService.Get({operation_id})) },
  async current() { return unwrap(await RefreshService.Current()) },
  async cancel(operation_id:string) { return unwrap(await RefreshService.Cancel({operation_id})) },
  async cacheSize() {
    return unwrap(await MediaService.CacheSize()).bytes
  },
  async clearCache() {
    const result = await MediaService.ClearCache()
    if (!result.ok) throw new APIError(result.error ?? {code:'IOError',message:'清理缓存失败。',retryable:true})
  },
  subscribeRefresh(listener:(snapshot:Snapshot)=>void) {
    return Events.On('fealdhord:refresh', event => { if(event.data.schema_version===1) listener(event.data.payload) })
  },
  subscribeLibrary(listener:()=>void) { return Events.On('fealdhord:library-changed', listener) },
  subscribeCovers(listener: (value: CoverChanged) => void) {
    return Events.On('fealdhord:cover-changed', (event: { data: unknown }) => {
      const value = Array.isArray(event.data) ? event.data[0] : event.data
      if (!value || typeof value !== 'object') return
      const { articleId, url, alt, width, height } = value as Partial<CoverChanged>
      if (typeof articleId === 'string' && typeof url === 'string' && url.startsWith('/media/') &&
        typeof alt === 'string' && typeof width === 'number' && typeof height === 'number') {
        listener({ articleId, url, alt, width, height })
      }
    })
  },
}

type CoverChanged = { articleId: string; url: string; alt: string; width: number; height: number }
