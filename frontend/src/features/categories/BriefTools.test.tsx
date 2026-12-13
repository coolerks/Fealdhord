import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { QueryClientProvider, QueryClient } from '@tanstack/react-query'
import { Questions, ReadingStatus } from './BriefTools'
const mark = vi.hoisted(() => vi.fn())
const askOverviewAI = vi.hoisted(() => vi.fn())
vi.mock('@/lib/batch-read', () => ({ batchSetReadWithUndo: mark }))
vi.mock('../chat/chat-scope', () => ({ askOverviewAI }))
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

it('深入了解追问直接发送问题并附带来源与文章 ID，不限制调用工具', () => {
  askOverviewAI.mockClear()
  const source = { id: 'art-42', title: 'Scaling Managed Agents', feed: 'Anthropic Engineering', date: '2026-04-08' }
  render(
    <Questions
      id="feed:anthropic"
      name="Anthropic Engineering"
      summary="本期聚焦长任务 agent 架构"
      goals={['关注 harness 设计']}
      reading={{ 'art-42': { read: true, favorite: false, excerpt: 'A common thread...' } }}
      items={[{ text: '托管 agent 为何要把「大脑」与「手」解耦？', refs: [1] }]}
      refs={() => [source]}
      visible={[source]}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: '托管 agent 为何要把「大脑」与「手」解耦？' }))
  expect(askOverviewAI).toHaveBeenCalledTimes(1)
  const [context, prompt, evidence] = askOverviewAI.mock.calls[0]
  expect(context).toEqual({ kind: 'article', id: 'art-42', label: 'Scaling Managed Agents' })
  expect(prompt).toBe('托管 agent 为何要把「大脑」与「手」解耦？')
  expect(prompt).not.toContain('不调用工具')
  expect(evidence).toContain('订阅源：Anthropic Engineering')
  expect(evidence).toContain('article_id: art-42')
})
