import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'

const mockNotifApi = vi.hoisted(() => ({
  ListTasks: vi.fn(),
  SaveTask: vi.fn(),
  DeleteTask: vi.fn(),
  ListChannels: vi.fn(),
  ListTaskSessionsPage: vi.fn(),
}))

const mockChatApi = vi.hoisted(() => ({
  Groups: vi.fn(),
  ListScheduledConversations: vi.fn(),
}))

const mockAIConfigApi = vi.hoisted(() => ({
  List: vi.fn(),
}))

vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/notification/api', () => mockNotifApi)
vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/chat/api', () => mockChatApi)
vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/aiconfig/api', () => mockAIConfigApi)

import { ScheduledTasks } from './ScheduledTasks'

function wrap(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return (
    <QueryClientProvider client={client}>
      <TooltipProvider>{ui}</TooltipProvider>
    </QueryClientProvider>
  )
}

describe('ScheduledTasks real AI conversations', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockNotifApi.ListChannels.mockResolvedValue([])
    mockNotifApi.ListTaskSessionsPage.mockResolvedValue({ sessions: [], has_more: false })
    mockChatApi.Groups.mockResolvedValue([{ id: 'grp-1', name: '文章整理' }])
    mockAIConfigApi.List.mockResolvedValue({
      providers: [{ id: 'p1', name: 'OpenRouter', enabled: true }],
      models: [{
        id: 'm1',
        providerId: 'p1',
        name: 'deepseek/v4',
        displayName: 'DeepSeek V4.1 Flash',
        enabled: true,
        reasoningLevels: [{ label: '中', value: 'medium' }],
      }],
    })
    mockNotifApi.ListTasks.mockResolvedValue([
      {
        id: 'task-same',
        name: '每日 AI 新闻',
        action: 'ai',
        conversation_mode: 'same',
        group_id: 'grp-1',
        model_id: 'm1',
        reasoning_effort: 'medium',
        notify_enabled: true,
        lookback_days: 1,
        text: '查看今天的新文章并汇总',
        categories: [],
        channels: [],
        enabled: true,
        revision: 1,
        next_at: Date.now() + 3_600_000,
        calendar: { kind: 'daily', timezone: 'Asia/Shanghai', local_time: '08:00' },
      },
      {
        id: 'task-new',
        name: '独立会话巡检',
        action: 'ai',
        conversation_mode: 'new',
        notify_enabled: false,
        lookback_days: 1,
        text: '检查今日重要更新',
        categories: [],
        channels: [],
        enabled: true,
        revision: 1,
        next_at: Date.now() + 7_200_000,
        calendar: { kind: 'daily', timezone: 'Asia/Shanghai', local_time: '10:00' },
      },
    ])
    mockChatApi.ListScheduledConversations.mockImplementation((taskId: string) => {
      if (taskId === 'task-same') {
        return Promise.resolve([{ id: 'conv-same-1', title: '每日 AI 新闻', groupId: 'grp-1', updatedAt: Date.now() - 60_000 }])
      }
      return Promise.resolve([
        { id: 'conv-new-2', title: '独立会话巡检 · 12-01 10:00', updatedAt: Date.now() - 60_000 },
        { id: 'conv-new-1', title: '独立会话巡检 · 11-30 10:00', updatedAt: Date.now() - 86_400_000 },
      ])
    })
  })

  it('opens real conversation directly for same-session task', async () => {
    const user = userEvent.setup()
    const onOpenConversation = vi.fn()
    render(wrap(<ScheduledTasks collapsed={false} onBack={vi.fn()} onOpenConversation={onOpenConversation} />))

    expect(await screen.findByText('每日 AI 新闻')).toBeInTheDocument()
    expect(screen.getByText('文章整理')).toBeInTheDocument()
    expect(screen.getByText('DeepSeek V4.1 Flash')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '查看会话' }))
    await waitFor(() => expect(onOpenConversation).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'conv-same-1', title: '每日 AI 新闻' }),
      expect.objectContaining({ id: 'task-same' }),
    ))
  })

  it('打开执行失败的同一会话任务时显示后台具体错误', async () => {
    const user = userEvent.setup()
    const onOpenConversation = vi.fn()
    mockNotifApi.ListTaskSessionsPage.mockResolvedValue({
      has_more: false,
      sessions: [{ latest_state: 'failed', latest_occurrence: Date.now(), preview: 'ConfigurationError' }],
    })
    render(wrap(<ScheduledTasks collapsed={false} onBack={vi.fn()} onOpenConversation={onOpenConversation} />))

    await user.click(await screen.findByRole('button', { name: '查看会话' }))
    expect(await screen.findByText(/最近执行失败/)).toHaveTextContent(/未能获取执行模型.*ConfigurationError/)
    expect(onOpenConversation).not.toHaveBeenCalled()
    await user.click(await screen.findByRole('button', { name: /每日 AI 新闻.*更新于/ }))
    expect(onOpenConversation).toHaveBeenCalledWith(expect.objectContaining({ id: 'conv-same-1' }), expect.anything())
  })

  it('lists separate conversations for new-session task and warns when enabling notify without channels', async () => {
    const user = userEvent.setup()
    const onOpenConversation = vi.fn()
    render(wrap(<ScheduledTasks collapsed={false} onBack={vi.fn()} onOpenConversation={onOpenConversation} />))

    expect(await screen.findByText('独立会话巡检')).toBeInTheDocument()
    const listButtons = screen.getAllByRole('button', { name: '会话列表' })
    await user.click(listButtons[1])

    const convBtn = await screen.findByRole('button', { name: /独立会话巡检 · 12-01 10:00/ })
    await user.click(convBtn)
    expect(onOpenConversation).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'conv-new-2' }),
      expect.objectContaining({ id: 'task-new' }),
    )

    // 打开添加任务弹窗，开启通知开关时提示当前无可用渠道
    await user.click(screen.getByRole('button', { name: '添加任务' }))
    await user.click(await screen.findByRole('switch', { name: '任务完成后发送通知' }))
    expect(await screen.findByText(/当前没有可用的通知渠道/)).toBeInTheDocument()
  })
})
