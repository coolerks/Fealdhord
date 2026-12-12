import { TooltipProvider } from '@/components/ui/tooltip'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { expect, it, vi } from 'vitest'
import { MoreArticles } from './MoreArticles'

const translate = vi.hoisted(() => vi.fn())
vi.mock('@/lib/translation-api', () => ({ translationAPI: { translate } }))
vi.mock('@/lib/library-api', () => ({ libraryAPI: { article: async () => ({ summary: '原摘要' }) } }))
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
      <TooltipProvider><MoreArticles images={false} sources={[source]} open={open} busy={false} />
    </TooltipProvider></QueryClientProvider>,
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
