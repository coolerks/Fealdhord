// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { StorageManager } from './StorageManager'

const api = vi.hoisted(() => ({
  ScanStorage: vi.fn(async () => ({ ok: true, data: { time_buckets: [{ key: '365d', label: 'backend', count: 1, bytes: 0 }] } })),
  PreviewArticleCleanup: vi.fn(),
  ExecuteArticleCleanup: vi.fn(async () => ({ ok: true, data: { deleted: 1 } })),
}))
vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/library/service', () => api)
vi.mock('@/lib/notifications', () => ({ notify: vi.fn() }))

it('筛选改变后丢弃迟到预览，只执行已确认预览的参数与令牌', async () => {
  let resolveStale!: (result: unknown) => void
  const stale = new Promise(resolve => { resolveStale = resolve })
  api.PreviewArticleCleanup
    .mockResolvedValueOnce({ ok: true, data: { count: 3, sample_titles: [], preview_token: 'initial' } })
    .mockReturnValueOnce(stale)
    .mockResolvedValueOnce({ ok: true, data: { count: 1, estimated_bytes: 123, sample_titles: ['新范围'], preview_token: 'second-token' } })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><StorageManager /></QueryClientProvider>)
  const keyword = screen.getByRole('textbox', { name: '关键词筛选' })
  const cleanup = await screen.findByRole('button', { name: '清理 3 篇文章' })
  fireEvent.change(keyword, { target: { value: '新范围' } })
  expect(cleanup).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: /90 天–1 年/ }))
  await waitFor(() => expect(api.PreviewArticleCleanup).toHaveBeenCalledWith(expect.objectContaining({
    keyword: '', older_than_days: 90,
  })))
  await screen.findByRole('button', { name: '清理 1 篇文章' })
  await act(async () => {
    resolveStale({ ok: true, data: { count: 20, estimated_bytes: 456, sample_titles: ['旧文章'], preview_token: 'first-token' } })
  })
  fireEvent.click(screen.getByRole('button', { name: '查看名单' }))
  const sample = within(await screen.findByRole('dialog', { name: '待清理文章样本（共匹配 1 篇）' }))
  expect(sample.getByText('新范围')).toBeInTheDocument()
  expect(sample.queryByText('旧文章')).not.toBeInTheDocument()
  fireEvent.click(sample.getByRole('button', { name: '清理 1 篇文章' }))
  const confirm = within(await screen.findByRole('dialog', { name: '确认永久删除 1 篇文章？' }))
  await act(async () => fireEvent.click(confirm.getByRole('button', { name: '确认永久删除' })))
  expect(api.ExecuteArticleCleanup).toHaveBeenCalledExactlyOnceWith({
    keyword: '新范围', older_than_days: 90, protect_unread: true, protect_chat_referenced: true, preview_token: 'second-token',
  })
})
