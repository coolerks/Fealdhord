import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { PublicationChart, Sources, publicationBuckets } from './OverviewEdition'

const sources = ['2026-12-03', '2026-12-01', '2026-12-01'].map((date, i) => ({
  id: String(i), feed: i === 1 ? '周刊' : '日报', title: '文章' + i, date,
}))

it('发文分布保留间隔日期，跨月合并后文章不重不漏', () => {
  expect(publicationBuckets(sources).map(row => row.items.length)).toEqual([2, 0, 1])
  const data = [...sources, { ...sources[0], id: 'old', date: '2026-01-01' }]
  const rows = publicationBuckets(data)
  expect(rows.length).toBeLessThanOrEqual(14)
  expect(rows.flatMap(row => row.items.map(i => i.id)).sort()).toEqual(['0', '1', '2', 'old'])
})

it('点击日期和来源只展开匹配的原文，空日期禁用', async () => {
  const user = userEvent.setup()
  const open = vi.fn()
  render(<><PublicationChart sources={sources} open={open} busy={false}/><Sources sources={sources} open={open} busy={false}/></>)
  expect(screen.getByRole('button', { name: '12/02 · 0 篇' })).toBeDisabled()
  await user.click(screen.getByRole('button', { name: '12/01 · 2 篇' }))
  expect(screen.queryByText('文章0')).toBeNull()
  await user.click(screen.getByText('文章1'))
  expect(open).toHaveBeenCalledWith('1')
  await user.click(screen.getByRole('button', { name: '日报 · 2 篇' }))
  await user.click(screen.getByText('文章0'))
  expect(open).toHaveBeenCalledWith('0')
})
