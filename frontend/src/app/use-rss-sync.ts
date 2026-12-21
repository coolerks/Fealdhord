import { useEffect, useRef } from 'react'
import { emitInboxNotice, toastFeedback } from '@/lib/notifications'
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
    if (error) toastFeedback(error, undefined, 'error')
  }, [error])
  const handledGeneration = useRef(-1)
  useEffect(() => {
    if (!snapshot?.operation_id || isRefreshing(snapshot) || snapshot.generation <= handledGeneration.current) return
    handledGeneration.current = snapshot.generation
    invalidateRSS(client)
    const prefs = useWorkspace.getState().preferences
    const failed = snapshot.failed_count ?? snapshot.results?.filter(result => result.status === 'failed').length ?? 0
    const skipped = snapshot.skipped_count ?? 0
    const cancelled = snapshot.cancelled_count ?? 0
    const detail = [`${snapshot.completed}/${snapshot.total} 个订阅`, failed && `${failed} 个失败`, skipped && `${skipped} 个跳过`, cancelled && `${cancelled} 个取消`].filter(Boolean).join(' · ')
    if (failed > 0 && snapshot.status !== 'cancelled') {
      // 有失败时始终写入通知中心留存；未开启「刷新完成提醒」时静默写入不主动打扰
      void emitInboxNotice({
        source: 'refresh',
        kind: 'refresh_failed',
        severity: 'error',
        title: failed >= snapshot.total ? '订阅刷新失败' : '部分订阅刷新失败',
        body: detail,
        action_state: 'none',
        sticky: failed >= snapshot.total || !prefs?.refresh_toast_auto_dismiss,
        dedupe_key: `refresh:${snapshot.operation_id}`,
        merge_window_ms: 0,
        reopen_unread: false,
        silent: !prefs?.refresh_notifications_enabled,
        system_title: '订阅刷新存在失败',
        system_body: detail,
        target: { settings_section: 'feeds' },
      })
      return
    }
    // 刷新全部成功或手动取消：仅作临时反馈，不进通知中心
    if (!prefs?.refresh_notifications_enabled) return
    const title = snapshot.status === 'cancelled' ? '刷新已取消' : skipped ? '刷新结束' : '刷新完成'
    toastFeedback(title, detail, 'info', 'subscription-refresh')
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
