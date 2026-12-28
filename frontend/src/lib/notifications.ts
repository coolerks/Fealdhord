import { translateUI } from '@/i18n'
import type { QueryClient } from '@tanstack/react-query'
import { Send } from '../../bindings/github.com/coolerks/Fealdhord/internal/desktop/notifier'
import {
  CreateInboxItem,
  MarkInboxRead,
  ResolveInboxByDedupeKey,
} from '../../bindings/github.com/coolerks/Fealdhord/internal/notification/api'
import type {
  InboxCreateInput,
  InboxEvent,
  InboxItem,
} from '../../bindings/github.com/coolerks/Fealdhord/internal/notification/models'
import { useWorkspace, type SettingsTabTarget } from '@/stores/workspace'
import { toast } from '@/components/ui/toast-manager'
import { openChat } from '@/features/chat/chat-scope'
import { libraryAPI } from './library-api'
import { cacheArticle } from './library-query'
import { isDemoMode } from '@/demo/mode'

let sequence = 0
const activeStickyToasts = new Map<string, string>()

export const BUILTIN_INBOX_CHANNEL_ID = 'builtin:inbox'

export function isAppBackgrounded(): boolean {
  if (typeof document === 'undefined') return false
  return document.hidden || !document.hasFocus()
}

export function shouldSendSystemNotification(): boolean {
  const mode = useWorkspace.getState().preferences?.system_notification_mode ?? 'background'
  if (mode === 'off') return false
  if (mode === 'always') return true
  return isAppBackgrounded()
}

export async function sendSystemNotification(title: string, body = ''): Promise<boolean> {
  if (isDemoMode()) return false
  try {
    await Send(`fealdhord-${Date.now()}-${++sequence}`, title, body)
    return true
  } catch {
    return false
  }
}

/**
 * 临时通知（瞬时反馈）：复制、收藏、标已读、保存、表单提示、刷新全部成功等。
 * 仅弹短时自动关闭 Toast，不写入通知中心，不发送系统原生通知。
 */
export function toastFeedback(
  title: string,
  description?: string,
  type: 'info' | 'success' | 'warning' | 'error' = 'info',
  id?: string,
) {
  return toast.add({
    title,
    description,
    type,
    id,
    timeout: 4500,
  })
}

/**
 * 兼容旧调用的瞬时反馈入口。
 */
export async function notify(
  title: string,
  description?: string,
  error = false,
  kind?: 'subscription-refresh',
) {
  const preferences = useWorkspace.getState().preferences
  toast.add({
    title,
    description,
    type: error ? 'error' : 'info',
    id: kind,
    timeout: kind === 'subscription-refresh' && !preferences?.refresh_toast_auto_dismiss ? 0 : 4500,
  })
}

export function notifyWithUndo(title: string, onUndo: () => Promise<void> | void, description?: string) {
  let undone = false
  const id = toast.add({
    title,
    description,
    type: 'info',
    timeout: 8000,
    actionProps: {
      children: translateUI('menu_undo'),
      onClick: () => {
        if (undone) return
        undone = true
        toast.close(id)
        void Promise.resolve(onUndo()).catch(() => {
          toastFeedback(translateUI('feedback_undoRetry'), undefined, 'error')
        })
      },
    },
  })
}

const aiNoticeKeys = {
  ai_error: ['error', 'errorBody', 'error', 'details'],
  ai_reply_done: ['done', 'doneBody', 'done', 'reply'],
  ai_approval: ['approval', 'approvalBody', 'confirm', 'permission'],
  ai_question: ['question', 'questionBody', 'question', 'ask'],
  ai_plan: ['plan', 'planBody', 'plan', 'review'],
} as const

// 历史通知按类型重建界面文案，系统通知使用独立的简短模板。
export function aiNoticeText(kind: keyof typeof aiNoticeKeys, t = translateUI) {
  const [title, body, systemTitle, systemBody] = aiNoticeKeys[kind]
  return {
    title: t(`inbox_${title}`),
    body: t(`inbox_${body}`),
    system_title: t(`inbox_${systemTitle}`),
    system_body: t(`inbox_${systemBody}`),
  }
}

export function localizedInboxText(item: Pick<InboxItem, 'source' | 'kind'> & Partial<Pick<InboxItem, 'title' | 'body'>>, t = translateUI) {
  if (item.source === 'backup' && item.kind === 'backup_failed') {
    return { title: t('shell_backup'), body: t('shell_help'), system_title: t('shell_backup'), system_body: t('shell_help') }
  }
  // 旧记录仅保存完整标题。只解析已知类型的固定外层模板，保留名称与任务结果原文。
  if (item.source === 'scheduled_task' && item.title) {
    if (item.kind === 'task_done') {
      return { title: item.title, body: item.body, system_title: t('notice_taskDone'), system_body: item.title }
    }
    if (item.kind === 'task_failed') {
      const name = /^定时任务「(.+)」执行失败$/su.exec(item.title)?.[1]
      if (!name) return
      return { title: t('notice_taskName', { name }), body: item.body, system_title: t('notice_taskFailed'), system_body: name }
    }
  }
  if (item.source === 'delivery' && item.title && (item.kind === 'delivery_failed' || item.kind === 'delivery_unknown')) {
    const unknown = item.kind === 'delivery_unknown'
    const suffix = unknown ? ' 通知结果未知' : ' 通知发送失败'
    if (!item.title.endsWith(suffix)) return
    const name = item.title.slice(0, -suffix.length)
    const title = t(unknown ? 'notice_unknown' : 'notice_failure', { name })
    return { title, body: t(unknown ? 'notice_verify' : 'notice_check'), system_title: t('notice_delivery'), system_body: title }
  }
  if (item.source !== 'ai' || !Object.hasOwn(aiNoticeKeys, item.kind)) return
  return aiNoticeText(item.kind as keyof typeof aiNoticeKeys, t)
}

/**
 * 正式通知：持久化写入应用内通知中心，并通过统一事件管线决定前台 Toast 与后台系统通知。
 */
export async function emitInboxNotice(input: InboxCreateInput): Promise<InboxItem | null> {
  if (isDemoMode()) return null
  try {
    return await CreateInboxItem(input)
  } catch {
    // 降级：后端不可用时至少在前台展示一条 Toast
    if (!input.silent) {
      toast.add({
        title: input.title,
        description: input.body || undefined,
        type: (input.severity as 'info' | 'success' | 'warning' | 'error') || 'info',
        timeout: input.sticky ? 0 : 5000,
      })
    }
    return null
  }
}

export async function resolveInboxNotice(dedupeKey: string, state: 'resolved' | 'expired' = 'resolved') {
  if (!dedupeKey || isDemoMode()) return
  const existingToastId = activeStickyToasts.get(dedupeKey)
  if (existingToastId) {
    toast.close(existingToastId)
    activeStickyToasts.delete(dedupeKey)
  }
  try {
    await ResolveInboxByDedupeKey(dedupeKey, state)
  } catch {
    // 忽略关闭阶段偶发错误
  }
}

function mapSettingsSection(section?: string): SettingsTabTarget | null {
  switch (section) {
    case 'backup-restore':
    case 'backup':
      return 'backup'
    case 'notifications':
      return 'notifications'
    case 'about':
      return 'about'
    case 'feeds':
      return 'feeds'
    case 'ai':
      return 'ai'
    case 'chat':
      return 'chat'
    case 'logs':
      return 'logs'
    case 'general':
      return 'general'
    default:
      return null
  }
}

export async function navigateInboxTarget(
  item: InboxItem,
  queryClient: QueryClient,
  overrideArticleId?: string,
) {
  const ws = useWorkspace.getState()
  const target = item.target
  const articleId = overrideArticleId || target?.article_id || target?.articles?.[0]?.id
  if (articleId) {
    if (ws.settingsOpen) ws.closeSettings()
    try {
      const article = await libraryAPI.article(articleId)
      if (!article) {
        toastFeedback(translateUI('feedback_gone'), undefined, 'info')
        return
      }
      cacheArticle(queryClient, article)
      ws.patch({ selected_article_id: article.id, reader_open: true })
    } catch {
      toastFeedback(translateUI('feedback_unavailable'), undefined, 'info')
    }
    return
  }
  if (target?.conversation_id) {
    if (ws.settingsOpen) ws.closeSettings()
    openChat({ kind: 'global', id: '', label: translateUI('chat'), conversationId: target.conversation_id })
    return
  }
  if (target?.task_id) {
    if (ws.settingsOpen) ws.closeSettings()
    openChat({ kind: 'global', id: '', label: translateUI('chat') })
    return
  }
  const settingsTab = mapSettingsSection(target?.settings_section)
  if (settingsTab) {
    ws.showSettings(settingsTab)
  }
}

export function presentInboxEvent(
  event: InboxEvent,
  queryClient: QueryClient,
  options?: { suppressForegroundToast?: boolean },
) {
  if (event.silent) return
  const item = event.item
  if (!item) return

  const localized = localizedInboxText(item)
  if (shouldSendSystemNotification()) {
    const sysTitle = localized?.system_title ?? (event.system_title || item.title)
    const sysBody = localized?.system_body ?? (event.system_body || '')
    void sendSystemNotification(sysTitle, sysBody)
  }

  // 窗口在后台时不堆叠前台 Toast；仅前台可见时按规则弹 Toast
  if (isAppBackgrounded() || options?.suppressForegroundToast) return

  const toastType: 'info' | 'success' | 'warning' | 'error' =
    item.severity === 'error' || item.severity === 'warning' || item.severity === 'success'
      ? item.severity
      : 'info'

  const hasNavTarget = Boolean(
    item.target?.article_id ||
      item.target?.articles?.length ||
      item.target?.conversation_id ||
      item.target?.task_id ||
      item.target?.settings_section,
  )

  const toastId = toast.add({
    id: item.dedupe_key ? `inbox:${item.dedupe_key}` : undefined,
    title: localized?.title ?? item.title,
    description: localized?.body ?? (item.body || undefined),
    type: toastType,
    timeout: item.sticky ? 0 : 5000,
    onClose: () => {
      if (item.dedupe_key && activeStickyToasts.get(item.dedupe_key) === toastId) {
        activeStickyToasts.delete(item.dedupe_key)
      }
    },
    data:
      item.kind === 'ai_reply_done' && item.read_at === 0
        ? {
            onDismiss: () => {
              // 仅在用户主动关闭前台 AI 回复完成短 Toast 时标为已读（超时自动消失不误标）
              void MarkInboxRead(item.id).then(() => {
                void queryClient.invalidateQueries({ queryKey: ['notifications', 'inbox'] })
              })
            },
          }
        : undefined,
    ...(hasNavTarget
      ? {
          actionProps: {
            children: item.action_state === 'pending' ? translateUI('feedback_handle') : translateUI('feedback_view'),
            onClick: () => {
              toast.close(toastId)
              if (item.action_state !== 'pending' && item.read_at === 0) {
                void MarkInboxRead(item.id).then(() => {
                  void queryClient.invalidateQueries({ queryKey: ['notifications', 'inbox'] })
                })
              }
              void navigateInboxTarget(item, queryClient)
            },
          },
        }
      : {}),
  })

  if (item.sticky && item.dedupe_key) {
    activeStickyToasts.set(item.dedupe_key, toastId)
  }
}
