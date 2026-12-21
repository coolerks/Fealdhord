import { act, renderHook, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { updaterClient } from '@/lib/updater'
import { useUpdaterMonitor } from './UpdateMonitor'

const emit = vi.hoisted(() => vi.fn())
vi.mock('@/lib/notifications', () => ({ emitInboxNotice: emit }))
vi.mock('@tanstack/react-query', async importOriginal => {
  const actual = await importOriginal<typeof import('@tanstack/react-query')>()
  const client = new actual.QueryClient()
  return { ...actual, useQueryClient: () => client }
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
