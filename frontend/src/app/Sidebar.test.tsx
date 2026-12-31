import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { preferencesFixture } from '@/test/fixtures'
import { useWorkspace } from '@/stores/workspace'

const navAPI = vi.hoisted(() => ({
  list: vi.fn(),
}))

vi.mock('@/lib/navigation-api', () => ({
  navigationQueryKey: ['navigation'],
  navigationAPI: navAPI,
}))

import { Sidebar } from './Sidebar'

function setup() {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <TooltipProvider>
        <Sidebar motionMode="off" />
      </TooltipProvider>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  window.localStorage.clear()
  useWorkspace.setState({ preferences: preferencesFixture() })
  navAPI.list.mockResolvedValue({
    totals: { total: 10, unread: 3, favorites: 1 },
    categories: [
      { id: 'cat-tech', name: '科技', parent_id: '', icon: 'folder', color: '', description: '', sort_position: 0, revision: 1, total: 5, unread: 2 },
      { id: 'cat-ai', name: '人工智能', parent_id: 'cat-tech', icon: 'folder', color: '', description: '', sort_position: 0, revision: 1, total: 3, unread: 1 },
      { id: 'cat-design', name: '设计', parent_id: '', icon: 'folder', color: '', description: '', sort_position: 1, revision: 1, total: 2, unread: 0 },
    ],
    feeds: [
      { id: 'f1', title: 'Cloudflare Blog', icon_data: '', unread: 2, total: 5 },
      { id: 'f2', title: '36氪', icon_data: '', unread: 1, total: 4 },
    ],
  })
})

it('支持收起和展开分类与订阅区块，并记忆收起状态', async () => {
  const user = userEvent.setup()
  const first = setup()

  expect(await screen.findByText('Cloudflare Blog')).toBeInTheDocument()
  const feedToggle = screen.getByRole('button', { name: '订阅' })
  expect(feedToggle).toHaveAttribute('aria-expanded', 'true')

  await user.click(feedToggle)
  expect(feedToggle).toHaveAttribute('aria-expanded', 'false')
  expect(screen.queryByText('Cloudflare Blog')).not.toBeInTheDocument()

  // 重新挂载后仍保持收起状态
  first.unmount()
  setup()
  expect(await screen.findByText('科技')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '订阅' })).toHaveAttribute('aria-expanded', 'false')
  expect(screen.queryByText('Cloudflare Blog')).not.toBeInTheDocument()
})

it('收起状态下点搜索自动展开；搜索分类命中子分类时自动展开父级，Escape 两段退回', async () => {
  const user = userEvent.setup()
  setup()

  expect(await screen.findByText('科技')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: '分类' }))
  expect(screen.queryByText('科技')).not.toBeInTheDocument()

  // 点分类搜索自动展开分类区
  await user.click(screen.getByRole('button', { name: '搜索分类' }))
  expect(screen.getByRole('button', { name: '分类' })).toHaveAttribute('aria-expanded', 'true')

  const input = screen.getByRole('searchbox', { name: '搜索分类' })
  await user.type(input, '人工智能')
  expect(screen.getByText('科技')).toBeInTheDocument()
  expect(screen.getByText('人工智能')).toBeInTheDocument()
  expect(screen.queryByText('设计')).not.toBeInTheDocument()

  // Escape 第一次清空关键词，第二次收起搜索框
  await user.keyboard('{Escape}')
  expect(input).toHaveValue('')
  expect(screen.getByText('设计')).toBeInTheDocument()
  await user.keyboard('{Escape}')
  await waitFor(() => expect(screen.queryByRole('searchbox', { name: '搜索分类' })).not.toBeInTheDocument())
})

it('订阅搜索支持实时过滤与无匹配提示', async () => {
  const user = userEvent.setup()
  setup()

  expect(await screen.findByText('Cloudflare Blog')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: '搜索订阅' }))
  const input = screen.getByRole('searchbox', { name: '搜索订阅' })

  await user.type(input, '36')
  expect(screen.getByText('36氪')).toBeInTheDocument()
  expect(screen.queryByText('Cloudflare Blog')).not.toBeInTheDocument()

  await user.clear(input)
  await user.type(input, '不存在的源')
  expect(screen.getByText('没有匹配的订阅')).toBeInTheDocument()

  // 收起订阅区块时，一并收起并清空搜索框
  await user.click(screen.getByRole('button', { name: '订阅' }))
  expect(screen.getByRole('button', { name: '订阅' })).toHaveAttribute('aria-expanded', 'false')
  await waitFor(() => expect(screen.queryByRole('searchbox', { name: '搜索订阅' })).not.toBeInTheDocument())
})
