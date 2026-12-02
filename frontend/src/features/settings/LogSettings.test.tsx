import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useWorkspace } from '@/stores/workspace'
import { LogSettings } from './LogSettings'

const api = vi.hoisted(() => ({
  defaultDir: vi.fn(),
  pickDir: vi.fn(),
  openDir: vi.fn(),
  storageStatus: vi.fn(),
  recent: vi.fn(),
  availableDates: vi.fn(),
  queryRange: vi.fn(),
  exportRange: vi.fn(),
  listeners: new Map<string, (event: { data: unknown }) => void>(),
}))

vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/applog/api', () => ({
  DefaultDir: api.defaultDir,
  PickDir: api.pickDir,
  OpenDir: api.openDir,
  StorageStatus: api.storageStatus,
  Recent: api.recent,
  AvailableDates: api.availableDates,
  QueryRange: api.queryRange,
  ExportRange: api.exportRange,
}))

vi.mock('@wailsio/runtime', async importOriginal => {
  const actual = await importOriginal<typeof import('@wailsio/runtime')>()
  return {
    ...actual,
    Events: {
      ...actual.Events,
      On: vi.fn((name: string, cb: (event: { data: unknown }) => void) => {
        api.listeners.set(name, cb)
        return () => { api.listeners.delete(name) }
      }),
    },
  }
})

vi.mock('@/lib/notifications', () => ({
  notify: vi.fn(),
}))

const patchMock = vi.fn()

beforeEach(() => {
  vi.clearAllMocks()
  api.listeners.clear()
  api.defaultDir.mockResolvedValue('/Users/demo/Library/Application Support/Fealdhord/logs')
  api.pickDir.mockResolvedValue('/tmp/custom-logs')
  api.openDir.mockResolvedValue(undefined)
  api.storageStatus.mockResolvedValue({ sequence: 1, state: 'ready', hasGap: false })
  api.recent.mockResolvedValue([
    { id: 1, time: '2026-11-30T10:00:00+08:00', timestamp: Date.parse('2026-11-30T10:00:00+08:00'), level: 'INFO', message: '应用启动完成' },
    { id: 2, time: '2026-11-30T10:01:00+08:00', timestamp: Date.parse('2026-11-30T10:01:00+08:00'), level: 'WARN', message: '请求重试', attrs: { code: 'Timeout' } },
  ])
  api.availableDates.mockResolvedValue([
    { date: '2026-11-30', hasLog: true, size: 2048 },
    { date: '2026-11-29', hasLog: true, size: 1024 },
    { date: '2026-11-28', hasLog: false, size: 0 },
  ])
  api.queryRange.mockResolvedValue({
    entries: [
      { id: 10, time: '2026-11-29T14:20:00+08:00', timestamp: Date.parse('2026-11-29T14:20:00+08:00'), level: 'ERROR', message: '历史错误记录' },
    ],
    total: 1,
    truncated: false,
  })
  api.exportRange.mockResolvedValue({ path: '/tmp/exported.log', count: 1, cancelled: false })

  useWorkspace.setState({
    preferences: {
      log_retention_days: 7,
      log_dir: '',
    } as NonNullable<ReturnType<typeof useWorkspace.getState>['preferences']>,
    patch: patchMock,
  })
})

function renderLogs() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <TooltipProvider>
        <LogSettings />
      </TooltipProvider>
    </QueryClientProvider>,
  )
}

it('默认实时模式并默认选中所有日志级别，支持接收实时推送和按级别筛选', async () => {
  const user = userEvent.setup()
  renderLogs()

  expect(await screen.findByText('应用启动完成')).toBeInTheDocument()
  expect(screen.getByText('请求重试')).toBeInTheDocument()

  const levelSelect = screen.getByLabelText('日志级别')
  expect(levelSelect).toHaveTextContent('所有')

  // 推送一条实时 ERROR 日志
  act(() => {
    api.listeners.get('applog:entry')?.({
      data: {
        id: 3,
        time: '2026-11-30T10:02:00+08:00',
        timestamp: Date.parse('2026-11-30T10:02:00+08:00'),
        level: 'ERROR',
        message: '实时异常日志',
      },
    })
  })
  expect(await screen.findByText('实时异常日志')).toBeInTheDocument()

  // 切换到 ERROR 级别后仅显示 ERROR 日志
  await user.click(levelSelect)
  await user.click(screen.getByRole('option', { name: 'ERROR' }))
  expect(screen.getByText('实时异常日志')).toBeInTheDocument()
  expect(screen.queryByText('应用启动完成')).toBeNull()
  expect(screen.queryByText('请求重试')).toBeNull()
})

it('实时和历史日志支持选中带分隔符的原文，实时更新不抢走选区', async () => {
  const user = userEvent.setup()
  renderLogs()
  const startup = await screen.findByText('应用启动完成')
  const retry = screen.getByText('code=Timeout')
  const log = screen.getByRole('log')
  expect(log).toHaveClass('select-text')
  log.scrollTop = 10
  const selection = window.getSelection()!
  const range = document.createRange()
  range.setStart(startup.firstChild!, 0)
  range.setEnd(retry.firstChild!, retry.textContent!.length)
  selection.removeAllRanges()
  selection.addRange(range)

  try {
    expect(selection.toString()).toMatch(/应用启动完成\n\d\d:\d\d:\d\d\.\d{3} WARN 请求重试 code=Timeout/)
    expect((await user.copy())?.getData('text/plain')).toBe(selection.toString())
    act(() => {
      api.listeners.get('applog:entry')?.({
        data: { id: 3, timestamp: 1764468120000, level: 'INFO', message: '新日志' },
      })
    })
    expect(await screen.findByText('新日志')).toBeInTheDocument()
    expect(log.scrollTop).toBe(10)
    expect(selection.toString()).toContain('code=Timeout')
  } finally {
    selection.removeAllRanges()
  }

  await user.click(screen.getByRole('radio', { name: '历史' }))
  const history = await screen.findByText('历史错误记录')
  expect(history.closest('[role="log"]')).toHaveClass('select-text')
  expect(history.closest('li')?.textContent).toContain(' ERROR 历史错误记录')
})

it('支持修改日志保留天数与选择日志文件夹', async () => {
  const user = userEvent.setup()
  renderLogs()

  const daysInput = await screen.findByRole('spinbutton', { name: '日志保留天数' })
  await user.clear(daysInput)
  await user.type(daysInput, '14')
  await user.tab()
  expect(patchMock).toHaveBeenCalledWith({ log_retention_days: 14 })

  await user.click(screen.getByRole('button', { name: '选择目录' }))
  await waitFor(() => expect(patchMock).toHaveBeenCalledWith({ log_dir: '/tmp/custom-logs' }))
})

it('提示日志落盘失败及恢复后的历史缺口', async () => {
  api.storageStatus.mockResolvedValue({ sequence: 2, state: 'failed', hasGap: true })
  renderLogs()
  expect(await screen.findByRole('alert')).toHaveTextContent('日志无法写入文件夹')

  act(() => {
    api.listeners.get('applog:storage')?.({ data: { sequence: 3, state: 'ready', hasGap: true } })
    api.listeners.get('applog:storage')?.({ data: { sequence: 2, state: 'failed', hasGap: true } })
  })
  expect(await screen.findByText(/日志已恢复写入/)).toBeInTheDocument()
  expect(screen.queryByRole('alert')).toBeNull()
})

it('支持在历史模式按日期与时间范围查询并单独导出该范围日志', async () => {
  const user = userEvent.setup()
  renderLogs()

  await screen.findByText('应用启动完成')
  await user.click(screen.getByRole('radio', { name: '历史' }))

  expect(await screen.findByText('历史错误记录')).toBeInTheDocument()
  expect(api.queryRange).toHaveBeenCalledWith(expect.objectContaining({
    date: '2026-11-30',
    startTime: '00:00',
    endTime: '23:59',
    level: 'all',
  }))

  await user.click(screen.getByLabelText('日志日期'))
  await user.click(screen.getByRole('option', { name: /2026-11-29/ }))
  await waitFor(() => expect(api.queryRange).toHaveBeenLastCalledWith(expect.objectContaining({
    date: '2026-11-29',
  })))

  await user.click(screen.getByRole('button', { name: '导出日志' }))
  await waitFor(() => expect(api.exportRange).toHaveBeenCalledWith({
    date: '2026-11-29',
    startTime: '00:00',
    endTime: '23:59',
    level: 'all',
    limit: 0,
  }))
})
