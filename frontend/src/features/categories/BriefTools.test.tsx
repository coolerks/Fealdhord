import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { QueryClientProvider, QueryClient } from '@tanstack/react-query'
import { ReadingStatus } from './BriefTools'
const mark = vi.hoisted(() => vi.fn())
vi.mock('@/lib/batch-read', () => ({ batchSetReadWithUndo: mark }))
it('进度按整期计算，筛选后只标记命中且未读的文章', async () => {
  const client = new QueryClient()
  const sources = ['a', 'b', 'c'].map((id) => ({ id, title: id, feed: '日报', date: '2026-12-12' }))
  const reading = Object.fromEntries(sources.map((s) => [s.id, { read: s.id === 'a', favorite: false }]))
  render(
    <QueryClientProvider client={client}>
      <ReadingStatus
        sources={sources}
        visible={sources.slice(0, 2)}
        reading={reading}
        filters={{ topic: { label: '主题', ids: ['a', 'b'] } }}
        select={() => {}}
      />
    </QueryClientProvider>,
  )
  expect(screen.getByText('已读 1 / 3')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: '将筛选结果标为已读' }))
  await waitFor(() => expect(mark).toHaveBeenCalledWith(client, ['b'], true))
})
