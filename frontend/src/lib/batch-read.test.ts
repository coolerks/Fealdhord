import { QueryClient } from '@tanstack/react-query'
import { expect, it, vi } from 'vitest'
import { markQueryReadWithUndo } from './batch-read'

const { markQueryRead, batchSetRead, notifyWithUndo, invalidateRSS } = vi.hoisted(() => ({
  markQueryRead: vi.fn(),
  batchSetRead: vi.fn(),
  notifyWithUndo: vi.fn<(title: string, undo: () => Promise<void>) => void>(),
  invalidateRSS: vi.fn(),
}))
vi.mock('../../bindings/github.com/coolerks/Fealdhord/internal/library/service', () => ({
  MarkQueryRead: markQueryRead, BatchSetRead: batchSetRead,
}))
vi.mock('./notifications', () => ({ notify: vi.fn(), notifyWithUndo }))
vi.mock('./refresh', () => ({ invalidateRSS }))

it('撤销超过单次接口上限的批量已读时，按接口上限分批恢复', async () => {
  const ids = Array.from({ length: 10_001 }, (_, index) => String(index))
  markQueryRead.mockResolvedValue({ ok: true, data: { article_ids: ids } })
  batchSetRead.mockImplementation(async (request: { article_ids: string[] }) => ({
    ok: true, data: { affected: request.article_ids.length },
  }))
  const client = new QueryClient()
  expect(await markQueryReadWithUndo(client, { scope: { kind: 'all', id: '' }, sort: 'published_desc' })).toBe(ids.length)
  await notifyWithUndo.mock.calls[0][1]()
  expect(batchSetRead.mock.calls).toEqual([
    [{ article_ids: ids.slice(0, 10_000), value: false }],
    [{ article_ids: ['10000'], value: false }],
  ])
  expect(invalidateRSS).toHaveBeenCalledTimes(2)
})
