import { beforeEach, expect, it, vi } from 'vitest'
import { QueryClient } from '@tanstack/react-query'
import { useWorkspace } from '@/stores/workspace'
import { preferencesFixture } from '@/test/fixtures'
import { choose } from '@/i18n'
import en from '@/i18n/locales/en.json'
import { localizedInboxText, notify, presentInboxEvent, shouldSendSystemNotification, toastFeedback } from './notifications'
import type { InboxEvent } from '../../bindings/github.com/coolerks/Fealdhord/internal/notification/models'

const { add, close, send, markRead } = vi.hoisted(() => ({
  add: vi.fn((opts?: { onClose?: () => void; data?: { onDismiss?: () => void } }) => (opts ? 'toast-1' : 'toast-1')),
  close: vi.fn(),
  send: vi.fn(),
  markRead: vi.fn(() => Promise.resolve({ unread_count: 0, pending_count: 0, total_count: 1 })),
}))
vi.mock('@/components/ui/toast-manager', () => ({ toast: { add, close } }))
vi.mock('../../bindings/github.com/coolerks/Fealdhord/internal/desktop/notifier', () => ({ Send: send }))
vi.mock('../../bindings/github.com/coolerks/Fealdhord/internal/notification/api', () => ({
  CreateInboxItem: vi.fn(),
  MarkInboxRead: markRead,
  ResolveInboxByDedupeKey: vi.fn(),
}))

beforeEach(() => {
  vi.resetAllMocks()
  useWorkspace.setState({ preferences: preferencesFixture() })
})

it('临时反馈永远只弹短时 Toast，不发系统通知', async () => {
  toastFeedback('已复制')
  expect(add).toHaveBeenLastCalledWith(expect.objectContaining({ title: '已复制', timeout: 4500 }))
  expect(send).not.toHaveBeenCalled()

  await notify('连接成功')
  expect(add).toHaveBeenLastCalledWith(expect.objectContaining({ title: '连接成功', timeout: 4500 }))
  expect(send).not.toHaveBeenCalled()
})

it('系统通知策略按 off / always / background 生效', () => {
  useWorkspace.setState({ preferences: preferencesFixture({ system_notification_mode: 'off' }) })
  expect(shouldSendSystemNotification()).toBe(false)

  useWorkspace.setState({ preferences: preferencesFixture({ system_notification_mode: 'always' }) })
  expect(shouldSendSystemNotification()).toBe(true)
})

it('AI 正常回复完成短 Toast 仅在用户主动关闭时标为已读，超时消失不误标', () => {
  const client = new QueryClient()
  vi.spyOn(document, 'hasFocus').mockReturnValue(true)
  const event: InboxEvent = {
    item: {
      id: 'inbox-1',
      source: 'ai',
      kind: 'ai_reply_done',
      severity: 'info',
      title: 'AI 助手已完成回复',
      body: '点击查看',
      read_at: 0,
      action_state: 'none',
      sticky: false,
      dedupe_key: 'ai-done:c1:m1',
      occurrence_count: 1,
      target: { conversation_id: 'c1' },
      created_at: Date.now(),
      updated_at: Date.now(),
    },
    stats: { unread_count: 1, pending_count: 0, total_count: 1 },
  }
  presentInboxEvent(event, client)
  expect(add).toHaveBeenCalledWith(expect.objectContaining({ title: 'AI 助手已完成回复', timeout: 5000 }))
  const callArgs = add.mock.calls[0]?.[0]
  callArgs?.onClose?.()
  expect(markRead).not.toHaveBeenCalled()
  callArgs?.data?.onDismiss?.()
  expect(markRead).toHaveBeenCalledWith('inbox-1')
})

it('历史 AI 通知按当前语言显示并保留独立系统模板，未知类型和外部来源保留原文', () => {
  const item = { source: 'ai', kind: 'ai_approval' }
  const messages: Record<string, string> = en
  const text = localizedInboxText(item, key => messages[key] ?? key)
  expect(text?.title).toBe('AI permission required')
  expect(text?.system_title).toBe('AI awaiting confirmation')
  expect(localizedInboxText({ ...item, source: 'delivery' })).toBeUndefined()
  expect(localizedInboxText({ ...item, kind: 'future_kind' })).toBeUndefined()
})

it('备份和投递提醒随语言切换，保留任务结果与名称，未知模板原样回退', () => {
  const task = { source: 'scheduled_task', kind: 'task_failed', title: '定时任务「周报「A」」执行失败', body: '原始结果' }
  const delivery = { source: 'delivery', kind: 'delivery_unknown', title: '研究组 通知结果未知' }
  try {
    choose('en')
    expect(localizedInboxText(task)).toMatchObject({
      title: 'Scheduled task “周报「A」” failed', body: task.body, system_body: '周报「A」',
    })
    expect(localizedInboxText({ ...task, kind: 'task_done' })?.title).toBe(task.title)
    expect(localizedInboxText(delivery)?.system_body).toBe('Delivery status unknown for 研究组')
    expect(localizedInboxText({ ...delivery, title: 'Custom channel text' })).toBeUndefined()
    expect(localizedInboxText({ source: 'backup', kind: 'backup_failed' })?.body).toBe(en.shell_help)
    choose('zh-Hant')
    expect(localizedInboxText(delivery)?.title).toBe('研究组 通知結果未知')
  } finally {
    choose('zh-Hans')
    localStorage.removeItem('fealdhord.ui-language')
  }
})
