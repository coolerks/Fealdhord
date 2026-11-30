import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'

const mockApi = vi.hoisted(() => ({
  ListTasks: vi.fn(),
  SaveTask: vi.fn(),
  DeleteTask: vi.fn(),
  ListChannels: vi.fn(),
  ListTaskSessionsPage: vi.fn(),
  ListTaskSessionTurns: vi.fn(),
}))

vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/notification/api', () => mockApi)
vi.mock('@/lib/navigation-api', () => ({
  navigationQueryKey: ['navigation'],
  navigationAPI: { list: vi.fn().mockResolvedValue({ categories: [] }) },
}))

import { ScheduledTasks } from './ScheduledTasks'

function wrap(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return (
    <QueryClientProvider client={client}>
      <TooltipProvider>{ui}</TooltipProvider>
    </QueryClientProvider>
  )
}

describe('ScheduledTasks sessions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockApi.ListChannels.mockResolvedValue([])
    mockApi.ListTasks.mockResolvedValue([
      {
        id: 'task-same',
        name: '每日 AI 新闻',
        action: 'summary',
        conversation_mode: 'same',
        lookback_days: 1,
        text: '梳理今天的重要 AI 文章',
        categories: [],
        channels: [],
        enabled: true,
        revision: 1,
        next_at: Date.now() + 3_600_000,
        calendar: { kind: 'daily', timezone: 'Asia/Shanghai', local_time: '08:00' },
      },
      {
        id: 'task-new',
        name: '独立会话提醒',
        action: 'reminder',
        conversation_mode: 'new',
        lookback_days: 1,
        text: '喝水提醒',
        categories: [],
        channels: [],
        enabled: true,
        revision: 1,
        next_at: Date.now() + 7_200_000,
        calendar: { kind: 'daily', timezone: 'Asia/Shanghai', local_time: '10:00' },
      },
    ])
    mockApi.ListTaskSessionTurns.mockResolvedValue({
      session_id: 'task:task-same',
      task_id: 'task-same',
      has_more: false,
      turns: [
        {
          task_id: 'task-same',
          session_id: 'task:task-same',
          occurrence: Date.now() - 60_000,
          state: 'complete',
          input: {
            task_name: '每日 AI 新闻',
            action: 'summary',
            conversation_mode: 'same',
            text: '梳理今天的重要 AI 文章',
            lookback_days: 1,
          },
          output: {
            title: '每日 AI 新闻',
            markdown: '1. **今日暂无重要 AI 新闻**',
          },
        },
      ],
    })
    mockApi.ListTaskSessionsPage.mockResolvedValue({ has_more: false, sessions: [
      {
        session_id: 'run:task-new:1001',
        task_id: 'task-new',
        title: '独立会话提醒',
        mode: 'new',
        latest_occurrence: Date.now() - 120_000,
        run_count: 1,
        latest_state: 'complete',
        preview: '喝水提醒',
      },
    ] })
  })

  it('opens ChatGPT-style timeline for same-session task and reveals input snapshot on click', async () => {
    const user = userEvent.setup()
    render(wrap(<ScheduledTasks collapsed={false} onBack={vi.fn()} />))

    expect(await screen.findByText('每日 AI 新闻')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '查看会话' }))

    expect(await screen.findByText('今日暂无重要 AI 新闻')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /每日 AI 新闻/ }))
    expect(screen.getByText(/梳理今天的重要 AI 文章/)).toBeInTheDocument()
  })

  it('expands per-run session list for new-session task and opens selected session', async () => {
    const user = userEvent.setup()
    render(wrap(<ScheduledTasks collapsed={false} onBack={vi.fn()} />))

    expect(await screen.findByText('独立会话提醒')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '会话记录' }))

    const item = await screen.findByRole('button', { name: /喝水提醒/ })
    await user.click(item)
    expect(mockApi.ListTaskSessionTurns).toHaveBeenCalledWith('task-new', 'run:task-new:1001', 0, 20)
  })
  it('分页失败后可用键盘重试，并进入较早的独立会话', async () => {
    const user = userEvent.setup()
    const summary = {
      task_id: 'task-new', title: '独立会话提醒', mode: 'new', run_count: 1, latest_state: 'complete',
    }
    mockApi.ListTaskSessionsPage
      .mockResolvedValueOnce({
        has_more: true, next_before: 1001, sessions: [
          { ...summary, session_id: 'run:task-new:1001', latest_occurrence: 1001, preview: '较新执行' },
        ],
      })
      .mockRejectedValueOnce(new Error('read failed'))
      .mockResolvedValueOnce({
        has_more: false, sessions: [
          { ...summary, session_id: 'run:task-new:1', latest_occurrence: 1, preview: '最早执行' },
        ],
      })
    render(wrap(<ScheduledTasks collapsed={false} onBack={vi.fn()} />))
    await user.click(await screen.findByRole('button', { name: '会话记录' }))
    expect(await screen.findByRole('button', { name: /较新执行/ })).toBeInTheDocument()
    const next = screen.getByRole('button', { name: '加载更早会话' })
    next.focus()
    await user.keyboard('{Enter}')
    expect(await screen.findByRole('alert')).toHaveTextContent('暂时无法加载更早会话')
    expect(screen.getByRole('button', { name: /较新执行/ })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '重试加载更早会话' }))
    await user.click(await screen.findByRole('button', { name: /最早执行/ }))
    expect(mockApi.ListTaskSessionsPage).toHaveBeenLastCalledWith('task-new', 1001, 30)
    expect(mockApi.ListTaskSessionTurns).toHaveBeenCalledWith('task-new', 'run:task-new:1', 0, 20)
  })

})
