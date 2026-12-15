import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { CategoryTabs } from '@/features/categories/CategoryOverview'
import { preferencesFixture } from '@/test/fixtures'
import { useWorkspace } from '@/stores/workspace'
import { Toolbar } from './Toolbar'

vi.mock('@/features/categories/use-navigation', () => ({
  useNavigation: () => ({
    data: {
      feeds: [{ id: 'feed-1', title: 'Anthropic Engineering' }],
      categories: [{ id: 'cat-1', name: '科技' }],
    },
  }),
}))

type ResizeCb = (entries: Array<{ contentRect: { width: number } }>) => void
let resizeCallback: ResizeCb | null = null

beforeEach(() => {
  resizeCallback = null
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(cb: ResizeCb) {
        resizeCallback = cb
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
  useWorkspace.setState({
    preferences: preferencesFixture({
      selected_scope: 'feed',
      selected_scope_id: 'feed-1',
      article_view_mode: 'list',
      reader_open: true,
    }),
    search: '',
    searchOpen: false,
    sort: 'newest',
    readFilter: 'all',
    favoriteFilter: 'all',
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function triggerWidth(width: number) {
  act(() => {
    resizeCallback?.([{ contentRect: { width } }])
  })
}

it('窄栏下自动收敛视图切换与次级操作至菜单并保持核心控件完整', async () => {
  const user = userEvent.setup()
  const patch = vi.fn()
  const onToggleSelectionMode = vi.fn()
  useWorkspace.setState({ patch })

  render(
    <QueryClientProvider client={new QueryClient()}>
      <TooltipProvider>
        <Toolbar
          categoryTabs={<CategoryTabs feed page="articles" />}
          count={15}
          overlay={false}
          hasSelection
          shareDisabled={false}
          onShare={vi.fn()}
          onToggleSelectionMode={onToggleSelectionMode}
        />
      </TooltipProvider>
    </QueryClientProvider>,
  )

  // 宽栏：阅读器打开时不重复展示「收起阅读面板」，批量选择和视图切换外露
  triggerWidth(600)
  expect(screen.getByRole('button', { name: '进入选择' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '刷新所有订阅' })).toBeInTheDocument()
  expect(screen.getByRole('tablist', { name: '文章视图' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: '收起阅读面板' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: '发送列表文章' })).not.toBeInTheDocument()

  // 窄栏（300px）：标题视觉隐藏但可访问，视图切换与批量选择收进菜单，保留刷新/搜索/菜单
  triggerWidth(300)
  expect(screen.getByRole('heading', { name: 'Anthropic Engineering' }).parentElement?.className).toContain('sr-only')
  expect(screen.getByRole('tablist', { name: '订阅视图' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '刷新所有订阅' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '搜索文章' })).toBeInTheDocument()
  expect(screen.queryByRole('tablist', { name: '文章视图' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: '进入选择' })).not.toBeInTheDocument()

  // 极窄栏（250px）：刷新也收进菜单
  triggerWidth(250)
  expect(screen.queryByRole('button', { name: '刷新所有订阅' })).not.toBeInTheDocument()

  // 打开菜单可切换瀑布流、触发刷新和进入选择
  await user.click(screen.getByRole('button', { name: '筛选与更多选项' }))
  expect(await screen.findByRole('menuitem', { name: '刷新所有订阅' })).toBeInTheDocument()
  expect(screen.getByRole('menuitem', { name: '进入选择' })).toBeInTheDocument()
  expect(screen.getByRole('menuitem', { name: '发送列表文章' })).toBeInTheDocument()
  expect(screen.getByRole('menuitem', { name: '收起阅读面板' })).toBeInTheDocument()
  await user.click(screen.getByRole('menuitemradio', { name: '瀑布流视图' }))
  expect(patch).toHaveBeenCalledWith({ article_view_mode: 'masonry' })
})
