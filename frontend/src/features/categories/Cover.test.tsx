import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { expect, it, vi } from 'vitest'
import { EditionLead } from './OverviewEdition'

const article = vi.hoisted(() => vi.fn())
vi.mock('@/lib/library-api', () => ({ libraryAPI: { article } }))

it('只尝试引用的登记首图，缺失、越界或加载失败后使用内置插画', async () => {
  const candidates = ['local', 'empty', 'remote'].map((id) => ({ id, title: id, date: '2026-12-12', feed: '日报' }))
  article.mockImplementation(async (id: string) => ({
    cover: { url: id === 'local' ? '/media/one' : id === 'remote' ? 'https://example.org/test' : '' },
  }))
  const client = new QueryClient()
  const { container } = render(
    <QueryClientProvider client={client}>
      <EditionLead source={candidates[0]} candidates={candidates} open={() => {}} busy={false}>
        简报
      </EditionLead>
    </QueryClientProvider>,
  )
  await waitFor(() => expect(container.querySelector('img')).toHaveAttribute('src', '/media/one'))
  fireEvent.error(container.querySelector('img')!)
  expect(await screen.findByRole('button', { name: '切换插画' })).toBeInTheDocument()
  expect(article).toHaveBeenCalledTimes(3)
})
