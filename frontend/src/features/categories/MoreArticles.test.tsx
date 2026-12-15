import { TooltipProvider } from '@/components/ui/tooltip'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { expect, it, vi } from 'vitest'
import { MoreArticles } from './MoreArticles'

const translate = vi.hoisted(() => vi.fn())
vi.mock('@/lib/translation-api', () => ({ translationAPI: { translate } }))
vi.mock('@/lib/library-api', () => ({
  libraryAPI: { article: async (id: string) => ({ feedID: id, translatedTitle: '已有标题', summary: '原摘要' }) },
}))
vi.mock('../article-ai/settings-query', () => ({
  useArticleAISettings: () => ({ data: { translationTargetLang: 'ja' } }),
}))

it('更多文章按需翻译标题和摘要，切换 Tab 保留译文且整卡可点击', async () => {
  const user = userEvent.setup()
  const open = vi.fn()
  translate.mockResolvedValue({ translatedTitle: '译文', translatedSummary: '译文摘要' })
  const source = { id: 'one', title: 'original', date: '2026-12-01', feed: '日报' }
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TooltipProvider>
        <MoreArticles images={false} sources={[source]} open={open} busy={false} />
      </TooltipProvider>
    </QueryClientProvider>,
  )
  expect(translate).not.toHaveBeenCalled()
  await user.click(screen.getByRole('button', { name: /翻译标题和摘要/ }))
  expect(await screen.findByText('译文')).toBeInTheDocument()
  expect(translate).toHaveBeenCalledWith({ articleId: 'one', targetLang: 'ja', sourceMode: 'summary', force: false })
  expect(open).not.toHaveBeenCalled()
  await user.click(screen.getByRole('tab', { name: '瀑布流视图' }))
  expect(screen.getByText('译文摘要')).toBeInTheDocument()
  await user.click(screen.getByText('译文摘要'))
  expect(open).toHaveBeenCalledWith('one')
})

vi.mock('@/lib/rss-api', () => ({
  feedsQueryKey: ['rss', 'feeds'],
  rssAPI: {
    list: async () => ({
      items: [
        { id: 'one', auto_translate_mode: 'global' },
        { id: 'two', auto_translate_mode: 'off' },
      ],
    }),
  },
}))
it('开启后仅补译可见卡片，尊重订阅关闭设置', async () => {
  translate.mockClear().mockResolvedValue({ translatedTitle: '译文', translatedSummary: '补译摘要' })
  localStorage.setItem('overview.more', 'cards')
  localStorage.setItem('overview.autoTranslate', 'true')
  const originalIntersectionObserver = globalThis.IntersectionObserver
  globalThis.IntersectionObserver = class {
    cb: (entries: { isIntersecting: boolean }[]) => void
    constructor(cb: (entries: { isIntersecting: boolean }[]) => void) {
      this.cb = cb
    }
    observe() {
      this.cb([{ isIntersecting: true }])
    }
    unobserve() {}
    disconnect() {}
  } as unknown as typeof IntersectionObserver
  try {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <TooltipProvider>
          <MoreArticles
            images={false}
            busy={false}
            open={vi.fn()}
            sources={['one', 'two'].map((id) => ({ id, title: id, date: '2026-12-01', feed: id }))}
          />
        </TooltipProvider>
      </QueryClientProvider>,
    )
    expect(screen.queryByRole('switch')).toBeNull()
    expect(await screen.findByText('补译摘要')).toBeInTheDocument()
    expect(translate).toHaveBeenCalledTimes(1)
    expect(translate).toHaveBeenCalledWith(expect.objectContaining({ articleId: 'one', sourceMode: 'summary' }))
  } finally {
    globalThis.IntersectionObserver = originalIntersectionObserver
    localStorage.removeItem('overview.autoTranslate')
    localStorage.removeItem('overview.more')
  }
})

it('失败后可重试，确认同语种后列表和瀑布流都隐藏翻译控件', async () => {
  const user = userEvent.setup()
  localStorage.removeItem('overview.more')
  translate.mockRejectedValueOnce(new Error()).mockResolvedValueOnce({ status: 'skipped_same_lang' })
  const source = { id: 'one', title: '原文', date: '2026-12-01', feed: '日报' }
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TooltipProvider>
        <MoreArticles images={false} sources={[source]} open={vi.fn()} busy={false} />
      </TooltipProvider>
    </QueryClientProvider>,
  )
  await user.click(screen.getByRole('button', { name: /翻译标题和摘要/ }))
  await user.click(await screen.findByRole('button', { name: /重试翻译/ }))
  await waitFor(() => expect(screen.queryByRole('button', { name: /翻译/ })).toBeNull())
  expect(screen.queryByText('同语种')).toBeNull()
  await user.click(screen.getByRole('tab', { name: '瀑布流视图' }))
  expect(screen.getByText('原文')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /翻译/ })).toBeNull()
  expect(screen.queryByText('同语种')).toBeNull()
  localStorage.removeItem('overview.more')
})

it('切换列表与瀑布流时禁用内部滚动锚定并保持标题视口位置不变', async () => {
  const user = userEvent.setup()
  localStorage.removeItem('overview.more')
  const source = { id: 'one', title: '原文', date: '2026-12-01', feed: '日报' }
  const { container } = render(
    <QueryClientProvider client={new QueryClient()}>
      <TooltipProvider>
        <div data-testid="overview-scroll" style={{ overflowY: 'auto', height: 500 }}>
          <MoreArticles images={false} sources={[source]} open={vi.fn()} busy={false} />
        </div>
      </TooltipProvider>
    </QueryClientProvider>,
  )
  const scroller = screen.getByTestId('overview-scroll')
  scroller.scrollTop = 1560
  const heading = screen.getByRole('heading', { name: '更多文章' })
  const headerRow = heading.parentElement!
  const listBox = headerRow.nextElementSibling!
  expect(listBox.className).toContain('[overflow-anchor:none]')

  // 模拟切换为瀑布流后，浏览器重排/锚定意外把 scrollTop 向上偏移了 440px
  let shifted = false
  vi.spyOn(headerRow, 'getBoundingClientRect').mockImplementation(() => {
    const isCards = headerRow.nextElementSibling?.className.includes('columns-') ?? false
    if (isCards && !shifted) {
      shifted = true
      scroller.scrollTop = 1120
    }
    const top = 72 + (1560 - scroller.scrollTop)
    return new DOMRect(0, top, 500, 32)
  })

  await user.click(screen.getByRole('tab', { name: '瀑布流视图' }))

  expect(scroller.scrollTop).toBe(1560)
  expect(container.querySelector('.columns-\\[220px\\]')?.className).toContain('[overflow-anchor:none]')
  localStorage.removeItem('overview.more')
})
