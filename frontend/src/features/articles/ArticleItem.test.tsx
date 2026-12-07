import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { articleFixtures } from '@/test/fixtures'
import { ArticleItem } from './ArticleItem'

it.each(['list', 'masonry'])('在 %s 用键盘查看精选理由并恢复焦点', async (mode) => {
  const user = userEvent.setup()
  const article = {
    ...articleFixtures(1)[0],
    featured: { importance: 0.91, relevance: 0.84, reason: '总结了可以复用的数据库迁移实践。', evaluated_at: 1 },
  }
  const onOpen = vi.fn()
  render(<TooltipProvider><ArticleItem article={article} mode={mode} selected={false} width={320} imageMode="crop"
    onOpen={onOpen} onRead={vi.fn()} onFavorite={vi.fn()} /></TooltipProvider>)
  const trigger = screen.getByRole('button', { name: `查看精选理由：${article.title}` })
  trigger.focus()
  await user.keyboard('{Enter}')
  const dialog = await screen.findByRole('dialog', { name: '精选理由' })
  expect(within(dialog).getByText('重要性 0.91')).toBeInTheDocument()
  expect(within(dialog).getByText(article.featured.reason)).toBeInTheDocument()
  await user.keyboard('{Escape}')
  expect(trigger).toHaveFocus()
  expect(onOpen).not.toHaveBeenCalled()
})
