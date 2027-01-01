import { translateUI } from '@/i18n'
import { Events } from '@wailsio/runtime'
import '../../bindings/events'
import * as FeedService from '../../bindings/github.com/coolerks/Fealdhord/internal/feed/service'
import * as RefreshService from '../../bindings/github.com/coolerks/Fealdhord/internal/refresh/api'
import * as MediaService from '../../bindings/github.com/coolerks/Fealdhord/internal/media/api'
import { unwrap, APIError } from './api'
import type { AddRequest, UpdateRequest, RevisionRequest } from '../../bindings/github.com/coolerks/Fealdhord/internal/feed/models'
import type { Snapshot } from '../../bindings/github.com/coolerks/Fealdhord/internal/refresh/models'
export type { Feed, Candidate, Page, UpdateRequest } from '../../bindings/github.com/coolerks/Fealdhord/internal/feed/models'
export type { Snapshot } from '../../bindings/github.com/coolerks/Fealdhord/internal/refresh/models'
export type IconRefreshAction = 'start' | 'start:all' | 'start:missing' | 'start:all_keep_custom' | 'cancel' | 'status'
export const feedsQueryKey = ['rss', 'feeds'] as const
export const rssAPI = {
  refreshIcons: (action: IconRefreshAction) => FeedService.RefreshIcons(action),
  async list() { return unwrap(await FeedService.List({include_archived:true})) },
  async discover(url:string) { return unwrap(await FeedService.Discover({url})).candidates ?? [] },
  async previewIcon(url:string, signal:AbortSignal) {
    const call = FeedService.PreviewIcon({url})
    const cancel = () => call.cancel()
    if (signal.aborted) cancel()
    signal.addEventListener('abort', cancel, {once:true})
    try { return await call } finally { signal.removeEventListener('abort', cancel) }
  },
  async add(request:AddRequest) { return unwrap(await FeedService.Add(request)) },
  async update(request:UpdateRequest,signal?:AbortSignal) {
    const call=FeedService.Update(request),cancel=()=>call.cancel()
    if(signal?.aborted) call.cancel()
    signal?.addEventListener('abort',cancel,{once:true})
    try {
      return unwrap(await call)
    } catch (error) {
      if (signal?.aborted) throw new Error(translateUI('runtime_save'))
      if (request.refresh_site_icon && error instanceof APIError && error.code === 'IconLoadError') {
        error.message = translateUI('feed_refetchIconEmpty')
      }
      throw error
    } finally {
      signal?.removeEventListener('abort', cancel)
    }
  },
  async archive(request:RevisionRequest) { return unwrap(await FeedService.Remove(request)) },
  async restore(request:RevisionRequest) { return unwrap(await FeedService.Restore(request)) },
  async reorder(ids:string[]) {
    const result = await FeedService.Reorder({ids})
    if (!result.ok) throw new APIError(result.error ?? {code:'DatabaseError',message:translateUI('runtime_order'),retryable:true})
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
    if (!result.ok) throw new APIError(result.error ?? {code:'IOError',message:translateUI('storageView_cacheError'),retryable:true})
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
