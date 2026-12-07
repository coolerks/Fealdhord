import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { FeaturedStatus } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articleai/api'
import { LibraryEmpty } from './LibraryEmpty'

vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/articleai/api', () => ({ FeaturedStatus: vi.fn() }))

describe('精选空态', () => {
  it.each([
    ['pending', undefined, '等待评估精选文章'],
    ['paused', 'RateLimitError', '精选评估暂时受模型限流'],
    ['paused', 'BudgetExceeded', '精选评估已达到请求预算'],
    ['ready', undefined, '暂无符合条件的精选文章'],
    ['unconfigured', undefined, '精选尚未分配可用模型'],
  ] as const)('状态 %s / %s 有对应提示', async (state, code, title) => {
    vi.mocked(FeaturedStatus).mockResolvedValue({ state, code })
    const client = new QueryClient()
    const noop = () => {}
    render(<QueryClientProvider client={client}><LibraryEmpty scope="featured" searching={false}
      loading={false} failed={false} onRetry={noop} onClearSearch={noop} onSettings={noop}/></QueryClientProvider>)
    expect(await screen.findByText(title)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '文章 AI 设置' })).toBeEnabled()
  })
})
