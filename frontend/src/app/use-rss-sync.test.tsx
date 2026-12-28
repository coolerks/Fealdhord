import { choose } from '@/i18n'
import { StrictMode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, afterEach, expect, it, vi } from 'vitest'
import type { Snapshot } from '@/lib/rss-api'
import { useRefresh } from '@/stores/refresh'
import { useWorkspace } from '@/stores/workspace'
import { articleFixtures, preferencesFixture } from '@/test/fixtures'
import { articleQueryKey } from '@/lib/library'
import type { LibraryData } from '@/lib/library-query'
const api=vi.hoisted(()=>({current:vi.fn(),get:vi.fn(),subscribeRefresh:vi.fn(),subscribeLibrary:vi.fn(),subscribeCovers:vi.fn()}))
vi.mock('@/lib/rss-api',()=>({rssAPI:api,feedsQueryKey:['rss','feeds']}))
const { toastFeedback, emitInboxNotice } = vi.hoisted(() => ({ toastFeedback: vi.fn(), emitInboxNotice: vi.fn() }))
vi.mock('@/lib/notifications', () => ({ toastFeedback, emitInboxNotice }))
import { useRSSSync } from './use-rss-sync'
const running:Snapshot={generation:2,sequence:3,status:'running',operation_id:'new',completed:1,total:2,results:[]}
beforeEach(()=>{
  vi.resetAllMocks();useRefresh.setState({snapshot:null,error:null,dismissedGeneration:-1,pending:false})
  useWorkspace.setState({preferences:preferencesFixture({refresh_notifications_enabled:false})})
  api.subscribeRefresh.mockReturnValue(vi.fn());api.subscribeLibrary.mockReturnValue(vi.fn());api.subscribeCovers.mockReturnValue(vi.fn());api.current.mockResolvedValue(running)
})
afterEach(()=>vi.useRealTimers())
function setup(strict=false) {
 const client=new QueryClient(), invalidate=vi.spyOn(client,'invalidateQueries')
 const wrapper=({children}:{children:React.ReactNode})=><QueryClientProvider client={client}>{strict?<StrictMode>{children}</StrictMode>:children}</QueryClientProvider>
 return {...renderHook(useRSSSync,{wrapper}),invalidate,client}
}
it('订阅先于快照请求，早到事件不被旧响应覆盖；卸载清理全部订阅',async()=>{
  api.subscribeRefresh.mockImplementation(listener=>{listener(running);return vi.fn()})
  api.current.mockResolvedValue({...running,generation:1,sequence:100})
  const {unmount}=setup(true)
  await waitFor(()=>expect(useRefresh.getState().snapshot).toEqual(running))
  expect(api.subscribeRefresh.mock.invocationCallOrder[0]).toBeLessThan(api.current.mock.invocationCallOrder[0])
  unmount()
  for(const result of [...api.subscribeRefresh.mock.results,...api.subscribeLibrary.mock.results,...api.subscribeCovers.mock.results]) expect(result.value).toHaveBeenCalledTimes(1)
})
it('合并频繁领域事件为一次 Query 重取，并清理尚未执行的更新',async()=>{
  const {unmount,invalidate}=setup()
  await waitFor(()=>expect(useRefresh.getState().snapshot).not.toBeNull())
  vi.useFakeTimers()
  const changed=api.subscribeLibrary.mock.calls[0][0]
  act(()=>{changed();changed();changed()})
  await act(()=>vi.advanceTimersByTimeAsync(80))
  expect(invalidate.mock.calls.map(([filters]) => filters?.queryKey)).toEqual([
    ['category-overview'], ['today'], ['navigation'], articleQueryKey, ['rss', 'feeds'],
  ])
  act(()=>changed());unmount();await vi.advanceTimersByTimeAsync(100)
  expect(invalidate).toHaveBeenCalledTimes(5)
})
it('丢失结束事件时轮询恢复终态，不持续重复请求',async()=>{
  api.get.mockResolvedValue({...running,sequence:4,status:'completed',completed:2})
  const {unmount}=setup()
  await waitFor(()=>expect(useRefresh.getState().snapshot?.operation_id).toBe('new'))
  vi.useFakeTimers()
  // 用真实计时器创建的旧 effect 先卸载，再在假时钟内挂载。
  unmount();const next=setup()
  await act(()=>vi.advanceTimersByTimeAsync(0))
  await act(()=>vi.advanceTimersByTimeAsync(5000))
  expect(api.get).toHaveBeenCalledWith('new')
  expect(useRefresh.getState().snapshot?.status).toBe('completed')
  await act(()=>vi.advanceTimersByTimeAsync(10000))
  expect(api.get).toHaveBeenCalledTimes(1);next.unmount()
})

it('封面事件局部更新分页，刷新只在结束后重查一次', async () => {
  const { client, invalidate } = setup()
  await waitFor(() => expect(useRefresh.getState().snapshot).toEqual(running))
  const [first, second] = articleFixtures(2)
  const pages = {
    pages: [{ items: [first], hasMore: true, nextCursor: 'next' }, { items: [second], hasMore: false }],
    pageParams: [undefined, 'next'],
  }
  client.setQueryData<LibraryData>(articleQueryKey, pages)
  vi.useFakeTimers()
  const cover = api.subscribeCovers.mock.calls[0][0]
  const refresh = api.subscribeRefresh.mock.calls[0][0]
  act(() => {
    cover({ articleId: second.id, url: '/media/test?v=2', alt: '图', width: 80, height: 48 })
    cover({ articleId: second.id, url: '/media/test?v=1', alt: '旧图', width: 80, height: 48 })
    refresh({ ...running, sequence: 4 })
    refresh({ ...running, sequence: 5 })
  })
  await act(() => vi.advanceTimersByTimeAsync(100))
  const updated = client.getQueryData<LibraryData>(articleQueryKey)
  expect(updated?.pages[0]).toBe(pages.pages[0])
  expect(updated?.pages[1].items[0].cover?.url).toBe('/media/test?v=2')
  expect(updated?.pageParams).toEqual(pages.pageParams)
  expect(invalidate).not.toHaveBeenCalled()
  act(() => {
    refresh({ ...running, sequence: 6, status: 'completed', completed: 2 })
    refresh({ ...running, sequence: 7, status: 'completed', completed: 2 })
  })
  expect(invalidate.mock.calls.filter(([filters]) => filters?.queryKey === articleQueryKey)).toHaveLength(1)
})

it('分页读取完成后重新应用在途封面事件', async () => {
  const { client, invalidate } = setup()
  await waitFor(() => expect(useRefresh.getState().snapshot).toEqual(running))
  const [article] = articleFixtures(1)
  const page = { items: [article], hasMore: false }
  client.setQueryData<LibraryData>(articleQueryKey, { pages: [page], pageParams: [undefined] })
  vi.useFakeTimers()
  let finish = () => {}
  const fetch = client.fetchInfiniteQuery({
    queryKey: articleQueryKey,
    initialPageParam: undefined,
    getNextPageParam: () => undefined,
    queryFn: () => new Promise<typeof page>(resolve => { finish = () => resolve(page) }),
  })
  act(() => api.subscribeCovers.mock.calls[0][0]({ articleId: article.id, url: '/media/test?v=2', alt: '', width: 80, height: 48 }))
  await act(() => vi.advanceTimersByTimeAsync(80))
  const coverURL = () => client.getQueryData<LibraryData>(articleQueryKey)?.pages[0].items[0].cover?.url
  expect(coverURL()).toBe('/media/test?v=2')
  await act(async () => { finish(); await fetch; await vi.advanceTimersByTimeAsync(80) })
  expect(coverURL()).toBe('/media/test?v=2')
  expect(invalidate).not.toHaveBeenCalled()
})

it('默认关闭刷新完成提醒时，全部成功不提示且不写通知中心', async () => {
  setup()
  await waitFor(() => expect(useRefresh.getState().snapshot).toEqual(running))
  const listener = api.subscribeRefresh.mock.calls[0][0]
  act(() => listener({...running, sequence:4, status:'completed', completed:2}))
  expect(toastFeedback).not.toHaveBeenCalled()
  expect(emitInboxNotice).not.toHaveBeenCalled()
})

it('刷新存在失败时始终写入通知中心，同一批次只写一次', async () => {
  useWorkspace.setState({preferences:preferencesFixture({refresh_notifications_enabled:true})})
  setup()
  await waitFor(() => expect(useRefresh.getState().snapshot).toEqual(running))
  const listener = api.subscribeRefresh.mock.calls[0][0]
  const completed = {...running, sequence:4, status:'partial', completed:2, failed_count:2, results_truncated:true}
  act(() => listener(completed))
  expect(emitInboxNotice).toHaveBeenCalledWith(expect.objectContaining({
    source: 'refresh',
    kind: 'refresh_failed',
    severity: 'error',
    silent: false,
    dedupe_key: 'refresh:new',
  }))
  act(() => listener({...completed, sequence:5}))
  expect(emitInboxNotice).toHaveBeenCalledTimes(1)
})

it('按刷新结束时的语言发送通知，切换语言不重发', async () => {
  const { unmount } = setup()
  try {
    await waitFor(() => expect(useRefresh.getState().snapshot).toEqual(running))
    act(() => choose('en'))
    act(() => api.subscribeRefresh.mock.calls[0][0]({
      ...running, sequence: 4, status: 'partial', completed: 2, failed_count: 1,
    }))
    expect(emitInboxNotice).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Some feeds failed to refresh', body: 'Feeds 2/2 · Failed 1',
    }))
    act(() => choose('ja'))
    expect(emitInboxNotice).toHaveBeenCalledTimes(1)
  } finally {
    unmount()
    choose('zh-Hans')
    localStorage.removeItem('fealdhord.ui-language')
  }
})
