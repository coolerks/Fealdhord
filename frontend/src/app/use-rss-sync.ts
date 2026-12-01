import { useEffect, useRef } from 'react'
import { notify } from '@/lib/notifications'
import { useQueryClient } from '@tanstack/react-query'
import { rssAPI } from '@/lib/rss-api'
import { invalidateRSS } from '@/lib/refresh'
import { articleQueryKey } from '@/lib/library'
import { coverGeneration, updateCachedCovers } from '@/lib/library-query'
import type { ArticleCover } from '@/lib/library-query'
import { useRefresh, isRefreshing } from '@/stores/refresh'
import { useWorkspace } from '@/stores/workspace'
export function useRSSSync() {
  const client = useQueryClient()
  const snapshot = useRefresh(state=>state.snapshot)
  const error = useRefresh(state => state.error)
  useEffect(() => {
    if (error) void notify(error, undefined, true)
  }, [error])
  const handledGeneration = useRef(-1)
  useEffect(() => {
    if (!snapshot?.operation_id || isRefreshing(snapshot) || snapshot.generation <= handledGeneration.current) return
    handledGeneration.current = snapshot.generation
    invalidateRSS(client)
    if (!useWorkspace.getState().preferences?.refresh_notifications_enabled) return
    const failed = snapshot.failed_count ?? snapshot.results?.filter(result => result.status === 'failed').length ?? 0
    const skipped = snapshot.skipped_count ?? 0
    const cancelled = snapshot.cancelled_count ?? 0
    const title = snapshot.status === 'cancelled' ? '刷新已取消' : failed || skipped ? '刷新结束' : '刷新完成'
    const detail = [`${snapshot.completed}/${snapshot.total} 个订阅`, failed && `${failed} 个失败`, skipped && `${skipped} 个跳过`, cancelled && `${cancelled} 个取消`].filter(Boolean).join(' · ')
    void notify(title, detail, failed > 0, 'subscription-refresh')
  }, [client, snapshot])
  const operationID = isRefreshing(snapshot) ? snapshot?.operation_id : undefined
  useEffect(() => {
    if(!operationID) return
    let alive=true, pending=false
    const timer=setInterval(() => {
      if(pending) return
      pending=true
      void rssAPI.get(operationID).then(next=>{if(alive) useRefresh.getState().accept(next)}).catch(()=>{
        if(alive) useRefresh.setState({error:'刷新状态同步失败，正在重试。'})
      }).finally(()=>{pending=false})
    },5000)
    return ()=>{alive=false;clearInterval(timer)}
  },[operationID])
  useEffect(() => {
    let alive = true
    let timer:ReturnType<typeof setTimeout>|undefined
    const changed = () => { if(timer===undefined) timer=setTimeout(() => { timer=undefined; if(alive) invalidateRSS(client) },80) }
    let coverTimer: ReturnType<typeof setTimeout> | undefined
    const covers = new Map<string, ArticleCover>()
    const flushCovers = () => {
      coverTimer = undefined
      if (!alive || useWorkspace.getState().preferences?.remote_images === 'never') {
        covers.clear()
        return
      }
      const changes = new Map(covers)
      if (!client.isFetching({ queryKey: articleQueryKey })) covers.clear()
      updateCachedCovers(client, changes)
    }
    const stopCovers = rssAPI.subscribeCovers(({ articleId, ...cover }) => {
      const pending = covers.get(articleId)
      if (pending && coverGeneration(pending.url) > coverGeneration(cover.url)) return
      covers.set(articleId, cover)
      coverTimer ??= setTimeout(flushCovers, 80)
    })
    const stopQueries = client.getQueryCache().subscribe(event => {
      if (covers.size && event.type === 'updated' &&
          ((event.action.type === 'success' && !event.action.manual) || event.action.type === 'error' ||
            (event.action.type === 'setState' && event.action.state.fetchStatus === 'idle')) &&
          event.query.queryKey[0] === articleQueryKey[0] && event.query.queryKey[1] === articleQueryKey[1] &&
          event.query.state.fetchStatus === 'idle') {
        coverTimer ??= setTimeout(flushCovers, 80)
      }
    })
    const stopRefresh = rssAPI.subscribeRefresh(snapshot => { if(alive) useRefresh.getState().accept(snapshot) })
    const stopLibrary = rssAPI.subscribeLibrary(changed)
    void rssAPI.current().then(snapshot => { if(alive) useRefresh.getState().accept(snapshot) }).catch(() => { if(alive) useRefresh.setState({error:'刷新状态读取失败，可重新刷新。'}) })
    return () => {
      alive = false
      stopRefresh()
      stopLibrary()
      stopCovers()
      stopQueries()
      clearTimeout(timer)
      clearTimeout(coverTimer)
    }
  },[client])
}
