import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { EditionLead, PublicationChart, ReadingPick, Sources, publicationBuckets } from './OverviewEdition'
import { Story } from './OverviewStory'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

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

it('单篇来源直接一键打开，多篇同源不显示「等」', async () => {
  const user = userEvent.setup()
  const open = vi.fn()
  render(<>
    <Story text="单篇动态" refs={[sources[0]]} open={open} busy={false}/>
    <Story text="同源动态" refs={[sources[0], sources[2]]} open={open} busy={false}/>
    <Story text="跨源动态" refs={[sources[0], sources[1]]} open={open} busy={false}/>
  </>)
  await user.click(screen.getByRole('button', { name: /日报.*文章0/ }))
  expect(open).toHaveBeenCalledWith('0')
  const sameFeed = screen.getByRole('button', { name: '日报 · 2 篇文章' })
  expect(sameFeed).toHaveAttribute('aria-expanded', 'false')
  await user.click(sameFeed)
  expect(sameFeed).toHaveAttribute('aria-expanded', 'true')
  expect(screen.getByRole('button', { name: '日报 等 · 2 篇文章' })).toBeInTheDocument()
})

it('Tooltip 包裹不覆盖 Button 与 TabsTrigger 的 data-slot，横幅与柱图样式锚点保留', async () => {
  const user = userEvent.setup()
  const open = vi.fn()
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <EditionLead source={sources[0]} open={open} busy={false} />
      <PublicationChart sources={sources} open={open} busy={false} />
      <Tabs value="list">
        <TabsList>
          <SimpleTooltip content="列表视图">
            <TabsTrigger value="list" aria-label="列表视图">列表</TabsTrigger>
          </SimpleTooltip>
        </TabsList>
      </Tabs>
    </QueryClientProvider>,
  )
  const switchBtn = screen.getByRole('button', { name: '切换插画' })
  expect(switchBtn).toHaveAttribute('data-slot', 'button')
  const barBtn = screen.getByRole('button', { name: '12/01 · 2 篇' })
  expect(barBtn).toHaveAttribute('data-slot', 'button')
  const tabTrigger = screen.getByRole('tab', { name: '列表视图' })
  expect(tabTrigger).toHaveAttribute('data-slot', 'tabs-trigger')

  await user.click(switchBtn)
  expect(open).not.toHaveBeenCalled()
  await user.click(screen.getByRole('button', { name: '文章0' }))
  expect(open).toHaveBeenCalledWith('0')
})

it('单订阅模式下隐藏重复的订阅源名称并展示日期', () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const { rerender } = render(
    <QueryClientProvider client={client}>
      <EditionLead source={sources[0]} hideFeed open={() => {}} busy={false} />
      <ReadingPick source={sources[0]} index={0} images={false} hideFeed open={() => {}} busy={false} />
    </QueryClientProvider>,
  )
  expect(screen.queryByText('日报')).toBeNull()
  expect(screen.getAllByText('12/03')).toHaveLength(2)

  rerender(
    <QueryClientProvider client={client}>
      <EditionLead source={sources[0]} hideFeed={false} open={() => {}} busy={false} />
      <ReadingPick source={sources[0]} index={0} images={false} hideFeed={false} open={() => {}} busy={false} />
    </QueryClientProvider>,
  )
  expect(screen.getAllByText('日报')).toHaveLength(2)
})
