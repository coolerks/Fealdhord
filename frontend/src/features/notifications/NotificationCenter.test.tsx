import { QueryClient } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { useInboxMonitor } from './NotificationCenter'

const api = vi.hoisted(() => ({
  ListInbox: vi.fn(),
  ResolveInboxByID: vi.fn(),
  PendingActions: vi.fn(),
  PendingQuestions: vi.fn(async () => []),
  PendingPlans: vi.fn(async () => []),
}))
vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/notification/api', () => api)
vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/api', () => api)
vi.mock('@/lib/notifications', () => ({
  emitInboxNotice: vi.fn(),
  isAppBackgrounded: () => false,
  resolveInboxNotice: vi.fn(async () => undefined),
}))

it('启动查询和失效写入失败后继续重试，仅清理已失效审批', async () => {
  vi.useFakeTimers()
  const pending = ['live', 'old'].map(id => ({ id, source: 'ai', dedupe_key: 'ai-approval:' + id }))
  api.ListInbox.mockRejectedValueOnce(new Error('busy')).mockResolvedValue(pending)
  api.PendingActions.mockResolvedValueOnce([{ id: 'live' }]).mockRejectedValueOnce(new Error('busy')).mockResolvedValue([{ id: 'live' }])
  api.ResolveInboxByID.mockRejectedValueOnce(new Error('busy')).mockResolvedValue({})
  const client = new QueryClient()
  const hook = renderHook(() => useInboxMonitor(client))
  try {
    await vi.advanceTimersByTimeAsync(1500)
    expect(api.ResolveInboxByID).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(4500)
    expect(api.ResolveInboxByID.mock.calls).toEqual([['old', 'expired'], ['old', 'expired']])
    expect(api.ListInbox).toHaveBeenCalledTimes(4)
  } finally {
    hook.unmount()
    vi.useRealTimers()
  }
})
