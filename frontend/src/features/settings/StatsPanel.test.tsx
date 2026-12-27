import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import * as libraryAPI from '../../../bindings/github.com/coolerks/Fealdhord/internal/library/service'
import { StatsPanel, formatCompactNumber, formatDuration } from './StatsPanel'

function mockStatsResponse() {
  return {
    ok: true,
    request_id: 'req-1',
    data: {
      range: '30d',
      heatmap_year: 0,
      heatmap_start: '2026-12-01',
      heatmap_end: '2026-12-07',
      available_years: [2026],
      overview: {
        total_reading_seconds: 5400,
        daily_average_seconds: 180,
        articles_read: 12,
        total_sessions: 16,
        reread_count: 3,
        reread_articles: 2,
        current_streak_days: 4,
        longest_streak_days: 7,
        active_days: 5,
      },
      heatmap: [
        { day_key: '2026-12-06', reading_seconds: 1200, articles_read: 3, articles_added: 18, ai_calls: 5 },
        { day_key: '2026-12-07', reading_seconds: 4200, articles_read: 9, articles_added: 24, ai_calls: 11 },
      ],
      categories: [
        { category_id: 'cat-1', name: '技术架构', color: '#3b82f6', reading_seconds: 3600, articles_read: 8, sessions: 10 },
      ],
      feeds: [
        { feed_id: 'feed-1', title: 'Go 周刊', reading_seconds: 2400, articles_read: 5, sessions: 7 },
      ],
      reread_articles: [
        { article_id: 'art-1', title: '深入理解 SQLite WAL', feed_title: 'Go 周刊', read_sessions: 3, reread_count: 2, reading_seconds: 1800, last_read_at: 1796600000000 },
      ],
      hourly_distribution: Array.from({ length: 24 }, (_, h) => (h === 21 ? 1800 : 0)),
      ai: {
        total_calls: 16,
        input_tokens: 125000,
        output_tokens: 45000,
        chat_turns: 8,
        tool_calls: 4,
        translation_count: 3,
        summary_count: 4,
        evaluation_count: 1,
        by_feature: [
          { feature: 'chat', label: 'AI 对话', calls: 8, input_tokens: 80000, output_tokens: 30000 },
          { feature: 'translation', label: '正文翻译', calls: 3, input_tokens: 40000, output_tokens: 12000 },
          { feature: 'summary', label: '文章摘要', calls: 4, input_tokens: 0, output_tokens: 0 },
          { feature: 'evaluation', label: '自动评估', calls: 1, input_tokens: 5000, output_tokens: 3000 },
        ],
        by_model: [
          { model: 'claude-sonnet-4', calls: 11, input_tokens: 100000, output_tokens: 35000 },
        ],
      },
    },
  }
}

describe('StatsPanel', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('格式化时长与紧凑数字', () => {
    expect(formatDuration(0)).toBe('0 分钟')
    expect(formatDuration(45)).toBe('45 秒')
    expect(formatDuration(150)).toBe('2 分钟')
    expect(formatDuration(5400)).toBe('1 小时 30 分')
    expect(formatDuration(5400, 'en')).toBe('1 hr 30 min')
    expect(formatCompactNumber(12500, 'en')).toBe('12.5K')
    expect(formatCompactNumber(950)).toBe('950')
    expect(formatCompactNumber(12500)).toBe('12.5K')
    expect(formatCompactNumber(1240000)).toBe('1.24M')
  })

  it('渲染核心指标、4-Tab 热力图、单日明细、分布切换与 AI 统计', async () => {
    const user = userEvent.setup()
    const getStats = vi.spyOn(libraryAPI, 'GetReadingStats').mockResolvedValue(mockStatsResponse() as never)
    const getDay = vi.spyOn(libraryAPI, 'GetReadingDayDetail').mockResolvedValue({
      ok: true,
      request_id: 'req-day',
      data: {
        day_key: '2026-12-07',
        reading_seconds: 4200,
        articles_read: 9,
        articles_added: 24,
        ai_calls: 11,
        articles: [
          { article_id: 'art-1', title: '深入理解 SQLite WAL', feed_title: 'Go 周刊', reading_seconds: 1800, sessions: 2, has_reread: true },
        ],
      },
    } as never)
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    render(
      <QueryClientProvider client={client}>
        <TooltipProvider>
          <StatsPanel />
        </TooltipProvider>
      </QueryClientProvider>,
    )

    expect(await screen.findByText('1 小时 30 分')).toBeInTheDocument()
    expect(screen.getByText('12 篇')).toBeInTheDocument()
    expect(screen.getByText('3 次')).toBeInTheDocument()
    expect(screen.getByText('170K tok')).toBeInTheDocument()
    expect(screen.getByText('技术架构')).toBeInTheDocument()

    // 切换热力图 Tab 并点击某一天查看明细
    fireEvent.mouseDown(screen.getByRole('tab', { name: '新增文章' }))
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'AI 使用' }))
    const grid = screen.getByRole('grid', { name: '每日统计热力图' })
    const dayCell = within(grid).getByRole('button', { name: new RegExp(new Date(2026, 11, 7).toLocaleDateString('zh-Hans', { dateStyle: 'medium' })) })
    const previousDay = within(grid).getByRole('button', { name: new RegExp(new Date(2026, 11, 6).toLocaleDateString('zh-Hans', { dateStyle: 'medium' })) })
    expect(dayCell).toHaveAttribute('tabindex', '0')
    expect(previousDay).toHaveAttribute('tabindex', '-1')
    act(() => dayCell.focus())
    await user.keyboard('{ArrowUp}')
    expect(previousDay).toHaveFocus()
    await user.keyboard('{ArrowDown}')
    expect(dayCell).toHaveFocus()
    await user.keyboard('{Control>}{Home}{/Control}')
    expect(previousDay).toHaveFocus()
    expect(dayCell).toHaveAttribute('tabindex', '-1')
    await user.keyboard('{Control>}{End}{/Control}')
    expect(dayCell).toHaveFocus()
    await user.keyboard('{Enter}')
    await waitFor(() => expect(getDay).toHaveBeenCalledWith({ day_key: '2026-12-07' }))
    expect(await screen.findByRole('button', { name: /深入理解 SQLite WAL/ })).toBeEnabled()

    // 切换阅读分布与 AI 维度
    await user.click(screen.getByRole('tab', { name: '按订阅' }))
    expect(screen.getByRole('tabpanel', { name: '按订阅' })).toHaveTextContent('Go 周刊')
    expect(screen.getByText('Go 周刊')).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: '按模型' }))
    expect(screen.getByRole('tabpanel', { name: '按模型' })).toHaveTextContent('claude-sonnet-4')
    expect(screen.getByText('claude-sonnet-4')).toBeInTheDocument()

    expect(getStats).toHaveBeenCalled()
  })
})
