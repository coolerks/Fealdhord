import { act, render, renderHook, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { updaterClient, type ProgressEvent, type StatusSnapshot } from '@/lib/updater'
import { UpdateReadyDialog, useUpdaterMonitor, type UpdaterMonitorState } from './UpdateMonitor'

const emit = vi.hoisted(() => vi.fn())
vi.mock('@/lib/notifications', () => ({ emitInboxNotice: emit }))
vi.mock('@tanstack/react-query', async importOriginal => {
  const actual = await importOriginal<typeof import('@tanstack/react-query')>()
  const client = new actual.QueryClient()
  return { ...actual, useQueryClient: () => client }
})

beforeEach(() => {
  emit.mockClear()
})

it('关闭自动下载时同一版本只提醒一次，通知可跳转关于页', async () => {
  const status = {
    config: { auto_download: false },
    last_check: { has_update: true, latest_version: '1.2.3' },
    progress: { phase: 'available', downloaded_bytes: 0, total_bytes: 0, percent: 0, can_self_replace: false },
  }
  const client = { ...updaterClient, getStatus: vi.fn(async () => ({ ...status } as Awaited<ReturnType<typeof updaterClient.getStatus>>)), onProgress: vi.fn<typeof updaterClient.onProgress>(() => () => {}) }
  const hook = renderHook(() => useUpdaterMonitor(client))
  await waitFor(() => expect(emit).toHaveBeenCalledWith(expect.objectContaining({
    kind: 'update_available', dedupe_key: 'update:1.2.3', sticky: true,
    target: { settings_section: 'about', version: '1.2.3' },
  })))
  await act(async () => client.onProgress.mock.calls[0][0](status.progress))
  expect(client.getStatus).toHaveBeenCalledTimes(2)
  expect(emit).toHaveBeenCalledTimes(1)
  hook.unmount()
})

it('重启复用已下载缓存命中 ready 时等待最新状态同步并保留更新日志', async () => {
  let listener: ((event: ProgressEvent) => void) | null = null
  let resolveReadyStatus: ((snapshot: StatusSnapshot) => void) | null = null

  const initialStatus = {
    config: { auto_download: true, ignored_version: '' },
    last_check: null,
    progress: { phase: 'idle', downloaded_bytes: 0, total_bytes: 0, percent: 0, can_self_replace: true },
  } as unknown as StatusSnapshot

  const readyStatus = {
    config: { auto_download: true, ignored_version: '' },
    last_check: {
      has_update: true,
      latest_version: '0.1.0-alpha.72',
      tag: 'v0.1.0-alpha.72',
      notes: '- fix: 修复重启后更新日志丢失',
      can_self_replace: true,
      ignored: false,
    },
    progress: {
      phase: 'ready',
      version: '0.1.0-alpha.72',
      downloaded_bytes: 1024,
      total_bytes: 1024,
      percent: 100,
      can_self_replace: true,
    },
  } as unknown as StatusSnapshot

  const getStatus = vi
    .fn<typeof updaterClient.getStatus>()
    .mockResolvedValueOnce(initialStatus)
    .mockImplementationOnce(() => new Promise<StatusSnapshot>((resolve) => {
      resolveReadyStatus = resolve
    }))

  const client = {
    ...updaterClient,
    getStatus,
    onProgress: vi.fn<typeof updaterClient.onProgress>((cb) => {
      listener = cb
      return () => {}
    }),
  }

  const hook = renderHook(() => useUpdaterMonitor(client))
  await waitFor(() => expect(getStatus).toHaveBeenCalledTimes(1))

  // 模拟重启后后台检查命中本地缓存，跳过 available 直接发出 ready 事件
  await act(async () => {
    listener?.({
      phase: 'ready',
      version: '0.1.0-alpha.72',
      downloaded_bytes: 1024,
      total_bytes: 1024,
      percent: 100,
      can_self_replace: true,
    })
  })

  // 在 refreshStatus 返回带 last_check 的快照之前，不应提前弹出空更新日志对话框
  expect(getStatus).toHaveBeenCalledTimes(2)
  expect(hook.result.current.readyPrompt).toBeNull()

  await act(async () => {
    resolveReadyStatus?.(readyStatus)
  })

  await waitFor(() => {
    expect(hook.result.current.readyPrompt).toEqual({
      version: '0.1.0-alpha.72',
      tag: 'v0.1.0-alpha.72',
      notes: '- fix: 修复重启后更新日志丢失',
      canSelfReplace: true,
    })
  })

  hook.unmount()
})

it('点击遮罩空白区域不会关闭更新提示弹窗，点击暂不更新才关闭', async () => {
  const user = userEvent.setup()
  const dismissReadyPrompt = vi.fn()
  const monitor: UpdaterMonitorState = {
    downloading: false,
    downloadTooltip: null,
    hasBadge: true,
    badgeTooltip: null,
    readyPrompt: {
      version: '0.1.0-alpha.72',
      tag: 'v0.1.0-alpha.72',
      notes: '- fix: 保留更新日志',
      canSelfReplace: true,
    },
    applying: false,
    applyNow: vi.fn(async () => {}),
    dismissReadyPrompt,
    ignorePromptVersion: vi.fn(async () => {}),
  }

  render(<UpdateReadyDialog monitor={monitor} />)

  expect(await screen.findByText('保留更新日志', { exact: false })).toBeInTheDocument()
  const overlay = document.querySelector('[data-slot="dialog-overlay"]')
  expect(overlay).not.toBeNull()
  await user.click(overlay!)

  expect(dismissReadyPrompt).not.toHaveBeenCalled()
  expect(screen.getByText('保留更新日志', { exact: false })).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: '暂不更新' }))
  expect(dismissReadyPrompt).toHaveBeenCalledTimes(1)
})
