import { useUI } from '@/i18n'
import { webMode } from '@/lib/access'
import { useContext, useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { Events } from '@wailsio/runtime'
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  Bot,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Info,
  Newspaper,
  Trash2,
  X,
} from 'lucide-react'
import { FealdhordChatUpdate, FealdhordInboxNotice } from '../../../bindings/events'
import * as notificationAPI from '../../../bindings/github.com/coolerks/Fealdhord/internal/notification/api'
import type { InboxEvent, InboxItem, InboxStats } from '../../../bindings/github.com/coolerks/Fealdhord/internal/notification/models'
import * as chatAPI from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/api'
import type { UpdateEvent } from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/models'
import { PendingActions, PendingPlans, PendingQuestions } from '../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/api'
import { AnimatedGlyph, IconMotionContext } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useWorkspace } from '@/stores/workspace'
import { useChatTarget } from '@/features/chat/chat-scope'
import {
  emitInboxNotice,
  isAppBackgrounded,
  navigateInboxTarget,
  presentInboxEvent,
  resolveInboxNotice,
} from '@/lib/notifications'
import { isDemoMode } from '@/demo/mode'
import { cn } from '@/lib/utils'

export const inboxStatsKey = ['notifications', 'inbox', 'stats'] as const
export const inboxListKey = (filter: InboxFilter) => ['notifications', 'inbox', 'list', filter] as const

type InboxFilter = 'all' | 'unread' | 'pending'

const bellRingListeners = new Set<() => void>()
function triggerBellRing() {
  for (const listener of bellRingListeners) listener()
}

function isViewingConversation(conversationId?: string): boolean {
  if (!conversationId || isAppBackgrounded()) return false
  const ws = useWorkspace.getState()
  if (ws.settingsOpen) return false
  const chat = useChatTarget.getState()
  if (chat.activeGlobalConversationId === conversationId) return true
  if (chat.inlineOpen && chat.activeInlineConversationId === conversationId) return true
  return false
}

function formatRelativeTime(timestampMs: number): string {
  if (!timestampMs) return ''
  const diff = Math.max(0, Date.now() - timestampMs)
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes} 分钟前`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} 小时前`
  const d = new Date(timestampMs)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function ItemIcon({ item }: { item: InboxItem }) {
  if (item.severity === 'error') {
    return <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
  }
  if (item.severity === 'warning' || item.action_state === 'pending') {
    return <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-500" />
  }
  if (item.severity === 'success') {
    return <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" />
  }
  if (item.source === 'article_rule') {
    return <Newspaper className="mt-0.5 size-4 shrink-0 text-primary" />
  }
  if (item.source === 'ai') {
    return <Bot className="mt-0.5 size-4 shrink-0 text-primary" />
  }
  if (item.source === 'scheduled_task') {
    return <Clock className="mt-0.5 size-4 shrink-0 text-primary" />
  }
  return <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
}

export function useInboxMonitor(queryClient: QueryClient) {
  useEffect(() => {
    if (isDemoMode()) return
    const offInbox = Events.On(FealdhordInboxNotice, (raw: { data?: InboxEvent | InboxEvent[] }) => {
      const event = Array.isArray(raw?.data) ? raw.data[0] : raw?.data
      if (!event?.item) return
      queryClient.setQueryData<InboxStats>(inboxStatsKey, event.stats)
      void queryClient.invalidateQueries({ queryKey: ['notifications', 'inbox', 'list'] })
      if (!event.silent) {
        triggerBellRing()
      }
      const suppress =
        event.item.source === 'ai' &&
        Boolean(event.item.target?.conversation_id) &&
        isViewingConversation(event.item.target.conversation_id)
      presentInboxEvent(event, queryClient, { suppressForegroundToast: suppress })
    })

    // 监听 AI 回复终态（正常完成 / 异常终止），定时任务轮次交由定时任务通知逻辑处理
    const handledMessages = new Set<string>()
    const offChat = Events.On(FealdhordChatUpdate, (raw: { data?: UpdateEvent | UpdateEvent[] }) => {
      const payload = Array.isArray(raw?.data) ? raw.data[0] : raw?.data
      if (!payload?.done || payload.scheduled || !payload.conversationId || !payload.messageId) return
      const key = `${payload.conversationId}:${payload.messageId}`
      if (handledMessages.has(key)) return
      handledMessages.add(key)
      if (handledMessages.size > 200) {
        const first = handledMessages.values().next().value
        if (first) handledMessages.delete(first)
      }
      const backgrounded = isAppBackgrounded()
      const viewing = isViewingConversation(payload.conversationId)
      if (viewing) return

      void chatAPI.Messages(payload.conversationId).then((messages) => {
        const msg = messages?.find((m) => m.id === payload.messageId) ?? messages?.[messages.length - 1]
        if (!msg || msg.role !== 'assistant') return
        // 用户主动停止不视为异常
        if (msg.status === 'cancelled') return
        if (msg.status === 'failed' || msg.status === 'interrupted') {
          void emitInboxNotice({
            source: 'ai',
            kind: 'ai_error',
            severity: 'error',
            title: 'AI 会话异常终止',
            body: '生成过程中发生错误，请进入会话查看详情。',
            action_state: 'none',
            sticky: true,
            dedupe_key: `ai-error:${payload.conversationId}:${payload.messageId}`,
            merge_window_ms: 0,
            reopen_unread: false,
            silent: false,
            system_title: 'AI 会话异常终止',
            system_body: '请返回折栈查看详情',
            target: { conversation_id: payload.conversationId },
          })
          return
        }
        if (msg.status === 'complete') {
          const prefs = useWorkspace.getState().preferences
          if (!prefs?.ai_completion_notifications_enabled) return
          if (!backgrounded && viewing) return
          void emitInboxNotice({
            source: 'ai',
            kind: 'ai_reply_done',
            severity: 'info',
            title: 'AI 助手已完成回复',
            body: '点击查看本次回复内容。',
            action_state: 'none',
            sticky: false,
            dedupe_key: `ai-done:${payload.conversationId}:${payload.messageId}`,
            merge_window_ms: 0,
            reopen_unread: false,
            silent: false,
            system_title: 'AI 助手已完成回复',
            system_body: '点击返回折栈查看回复',
            target: { conversation_id: payload.conversationId },
          })
        }
      }).catch(() => undefined)
    })

    // 同步 AI 待处理事项（权限审批 / 主动提问 / 计划确认）
    const activeApprovals = new Set<string>()
    const activeQuestions = new Set<string>()
    const activePlans = new Set<string>()
    let reconciledStartup = false
    let syncing = false
    let cancelled = false

    const syncPendingAI = async () => {
      if (webMode || syncing) return
      syncing = true
      let expiredAny = false
      try {
        // 先取历史快照，避免把查询活跃请求期间新写入的通知误判为失效。
        const persisted = reconciledStartup
          ? null
          : await notificationAPI.ListInbox('pending', 200).catch(() => null)
        const [actions, questions, plans] = await Promise.all([
          PendingActions().catch(() => null),
          PendingQuestions().catch(() => null),
          PendingPlans().catch(() => null),
        ])
        if (cancelled) return

        if (actions !== null) {
          const nextApprovals = new Set(actions.map((a) => a.id))
          for (const action of actions) {
            if (!activeApprovals.has(action.id)) {
              activeApprovals.add(action.id)
              const viewing = isViewingConversation(action.conversationId)
              void emitInboxNotice({
                source: 'ai',
                kind: 'ai_approval',
                severity: 'warning',
                title: 'AI 助手等待权限确认',
                body: '有一项工具操作需要你的批准。',
                action_state: 'pending',
                sticky: true,
                dedupe_key: `ai-approval:${action.id}`,
                merge_window_ms: 0,
                reopen_unread: false,
                silent: viewing,
                system_title: 'AI 助手等待确认',
                system_body: '有一项操作需要你的批准',
                target: { conversation_id: action.conversationId, request_id: action.id },
              })
            }
          }
          for (const id of [...activeApprovals]) {
            if (!nextApprovals.has(id)) {
              activeApprovals.delete(id)
              void resolveInboxNotice(`ai-approval:${id}`, 'resolved').then(() => {
                void queryClient.invalidateQueries({ queryKey: ['notifications', 'inbox'] })
              })
            }
          }
        }

        if (questions !== null) {
          const nextQuestions = new Set(questions.map((q) => q.id))
          for (const q of questions) {
            if (!activeQuestions.has(q.id)) {
              activeQuestions.add(q.id)
              const viewing = isViewingConversation(q.conversationId)
              void emitInboxNotice({
                source: 'ai',
                kind: 'ai_question',
                severity: 'warning',
                title: 'AI 助手需要你补充信息',
                body: '请返回会话回答 AI 的提问以继续执行。',
                action_state: 'pending',
                sticky: true,
                dedupe_key: `ai-question:${q.id}`,
                merge_window_ms: 0,
                reopen_unread: false,
                silent: viewing,
                system_title: 'AI 助手需要你补充信息',
                system_body: '点击返回折栈查看提问',
                target: { conversation_id: q.conversationId, request_id: q.id },
              })
            }
          }
          for (const id of [...activeQuestions]) {
            if (!nextQuestions.has(id)) {
              activeQuestions.delete(id)
              void resolveInboxNotice(`ai-question:${id}`, 'resolved').then(() => {
                void queryClient.invalidateQueries({ queryKey: ['notifications', 'inbox'] })
              })
            }
          }
        }

        if (plans !== null) {
          const nextPlans = new Set(plans.map((p) => p.id))
          for (const p of plans) {
            if (!activePlans.has(p.id)) {
              activePlans.add(p.id)
              const viewing = isViewingConversation(p.conversationId)
              void emitInboxNotice({
                source: 'ai',
                kind: 'ai_plan',
                severity: 'warning',
                title: 'AI 计划等待确认',
                body: '请确认执行计划或提出修改意见。',
                action_state: 'pending',
                sticky: true,
                dedupe_key: `ai-plan:${p.id}`,
                merge_window_ms: 0,
                reopen_unread: false,
                silent: viewing,
                system_title: 'AI 计划等待确认',
                system_body: '点击返回折栈查看计划',
                target: { conversation_id: p.conversationId, request_id: p.id },
              })
            }
          }
          for (const id of [...activePlans]) {
            if (!nextPlans.has(id)) {
              activePlans.delete(id)
              void resolveInboxNotice(`ai-plan:${id}`, 'resolved').then(() => {
                void queryClient.invalidateQueries({ queryKey: ['notifications', 'inbox'] })
              })
            }
          }
        }

        // 启动后首次三项均成功查询时，核对并清理上次进程残留的失效待处理项
        if (persisted && actions !== null && questions !== null && plans !== null) {
          const liveKeys = new Set<string>([
            ...actions.map((a) => `ai-approval:${a.id}`),
            ...questions.map((q) => `ai-question:${q.id}`),
            ...plans.map((p) => `ai-plan:${p.id}`),
          ])
          for (const item of persisted) {
            if (cancelled) return
            if (item.source === 'ai' && item.dedupe_key && !liveKeys.has(item.dedupe_key)) {
              await notificationAPI.ResolveInboxByID(item.id, 'expired')
              expiredAny = true
            }
          }
          // 清理后再读满页之外的旧记录，失败时保留下一轮重试机会。
          reconciledStartup = persisted.length < 200 || !expiredAny
        }
      } catch {
        // 下一次轮询重试未完成的核对。
      } finally {
        syncing = false
        if (expiredAny && !cancelled) {
          void queryClient.invalidateQueries({ queryKey: ['notifications', 'inbox'] })
        }
      }
    }

    void syncPendingAI()
    const timer = window.setInterval(() => { void syncPendingAI() }, 1500)

    return () => {
      cancelled = true
      window.clearInterval(timer)
      if (typeof offInbox === 'function') offInbox()
      if (typeof offChat === 'function') offChat()
    }
  }, [queryClient])
}

function InboxRow({
  item,
  onSelect,
  onSelectArticle,
  onMarkRead,
  onDelete,
}: {
  item: InboxItem
  onSelect: (item: InboxItem) => void
  onSelectArticle: (item: InboxItem, articleId: string) => void
  onMarkRead: (id: string) => void
  onDelete: (id: string) => void
}) {
  const uiText = useUI()
  const [expanded, setExpanded] = useState(false)
  const articles = item.target?.articles ?? []
  const unread = item.read_at === 0
  const pending = item.action_state === 'pending'
  const visibleArticles = expanded ? articles : articles.slice(0, 3)

  return (
    <div
      className={cn(
        'group relative rounded-lg border border-transparent px-3 py-2.5 transition-colors hover:bg-accent/60',
        pending && 'border-amber-500/25 bg-amber-500/5 hover:bg-amber-500/10',
        !pending && unread && 'bg-accent/30',
      )}
    >
      <div
        role="button"
        tabIndex={0}
        className="flex cursor-pointer items-start gap-2.5 text-left outline-none"
        onClick={() => onSelect(item)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onSelect(item)
          }
        }}
      >
        <div className="relative mt-0.5 shrink-0">
          <ItemIcon item={item} />
          {unread && !pending && (
            <span
              aria-hidden="true"
              className="absolute -top-0.5 -left-1.5 size-1.5 rounded-full bg-primary"
            />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className={cn('truncate text-sm', unread || pending ? 'font-medium text-foreground' : 'text-foreground/85')}>
              {item.title}
            </span>
            <span
              className={cn(
                'shrink-0 text-[11px] text-muted-foreground transition-opacity',
                !pending && 'group-hover:opacity-0 group-focus-within:opacity-0',
              )}
            >
              {formatRelativeTime(item.updated_at || item.created_at)}
            </span>
          </div>
          {item.body && articles.length <= 1 && (
            <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{item.body}</p>
          )}
          {item.source === 'delivery' && item.occurrence_count > 1 && (
            <p className="mt-1 text-[11px] text-muted-foreground">
              最近发生 {item.occurrence_count} 次
            </p>
          )}
          {pending && (
            <span className="mt-1 inline-flex items-center rounded bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-medium text-amber-600 dark:text-amber-400">
              待处理 · 点击前往
            </span>
          )}
        </div>
      </div>

      {articles.length > 1 && (
        <div className="mt-1.5 ml-6.5 space-y-1">
          {visibleArticles.map((art) => (
            <button
              key={art.id}
              type="button"
              className="block w-full truncate rounded px-1.5 py-0.5 text-left text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              onClick={(e) => {
                e.stopPropagation()
                onSelectArticle(item, art.id)
              }}
            >
              · {art.title}
            </button>
          ))}
          {articles.length > 3 && (
            <button
              type="button"
              className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] text-primary hover:underline"
              onClick={(e) => {
                e.stopPropagation()
                setExpanded((v) => !v)
              }}
            >
              {expanded ? (
                <>收起 <ChevronUp className="size-3" /></>
              ) : (
                <>查看其余 {articles.length - 3} 篇 <ChevronDown className="size-3" /></>
              )}
            </button>
          )}
        </div>
      )}

      {!pending && (
        <div className="pointer-events-none absolute top-2 right-2 flex items-center gap-0.5 opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100">
          {unread && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label={uiText('list_mark')}
              title={uiText('list_mark')}
              onClick={(e) => {
                e.stopPropagation()
                onMarkRead(item.id)
              }}
            >
              <CheckCheck className="size-3.5" />
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="删除通知"
            title="删除通知"
            onClick={(e) => {
              e.stopPropagation()
              onDelete(item.id)
            }}
          >
            <X className="size-3.5" />
          </Button>
        </div>
      )}
    </div>
  )
}

export function NotificationBell() {
  const uiText = useUI()
  const queryClient = useQueryClient()
  const motionMode = useContext(IconMotionContext)
  const open = useWorkspace((s) => s.notificationsOpen)
  const setOpen = useWorkspace((s) => s.setNotificationsOpen)
  const badgeMode = useWorkspace((s) => s.preferences?.bell_badge_mode ?? 'count')
  const [filter, setFilter] = useState<InboxFilter>('all')
  const [ringing, setRinging] = useState(false)
  const ringTimer = useRef<number | undefined>(undefined)

  useEffect(() => {
    const onRing = () => {
      if (motionMode === 'off') return
      setRinging(true)
      window.clearTimeout(ringTimer.current)
      ringTimer.current = window.setTimeout(() => setRinging(false), 650)
    }
    bellRingListeners.add(onRing)
    return () => {
      bellRingListeners.delete(onRing)
      window.clearTimeout(ringTimer.current)
    }
  }, [motionMode])

  const statsQuery = useQuery({
    queryKey: inboxStatsKey,
    queryFn: () => (isDemoMode() ? Promise.resolve({ unread_count: 0, pending_count: 0, total_count: 0 }) : notificationAPI.GetInboxStats()),
    staleTime: 30_000,
    retry: false,
  })

  const listQuery = useQuery<InboxItem[]>({
    queryKey: inboxListKey(filter),
    queryFn: async (): Promise<InboxItem[]> =>
      isDemoMode() ? [] : ((await notificationAPI.ListInbox(filter, 100)) ?? []),
    enabled: open,
    retry: false,
  })

  const markRead = useMutation({
    mutationFn: (id: string) => notificationAPI.MarkInboxRead(id),
    onSuccess: (stats) => {
      queryClient.setQueryData(inboxStatsKey, stats)
      void queryClient.invalidateQueries({ queryKey: ['notifications', 'inbox', 'list'] })
    },
  })

  const markAllRead = useMutation({
    mutationFn: () => notificationAPI.MarkAllInboxRead(),
    onSuccess: (stats) => {
      queryClient.setQueryData(inboxStatsKey, stats)
      void queryClient.invalidateQueries({ queryKey: ['notifications', 'inbox', 'list'] })
    },
  })

  const deleteItem = useMutation({
    mutationFn: (id: string) => notificationAPI.DeleteInboxItem(id),
    onSuccess: (stats) => {
      queryClient.setQueryData(inboxStatsKey, stats)
      void queryClient.invalidateQueries({ queryKey: ['notifications', 'inbox', 'list'] })
    },
  })

  const clearRead = useMutation({
    mutationFn: () => notificationAPI.ClearReadInbox(),
    onSuccess: (stats) => {
      queryClient.setQueryData(inboxStatsKey, stats)
      void queryClient.invalidateQueries({ queryKey: ['notifications', 'inbox', 'list'] })
    },
  })

  const stats = statsQuery.data ?? { unread_count: 0, pending_count: 0, total_count: 0 }
  const items = listQuery.data ?? []
  const unreadCount = stats.unread_count ?? 0
  const pendingCount = stats.pending_count ?? 0
  const hasIndicator = unreadCount > 0 || pendingCount > 0
  const badgeText = unreadCount > 99 ? '99+' : String(unreadCount)

  const handleSelect = (item: InboxItem, overrideArticleId?: string) => {
    if (item.action_state !== 'pending' && item.read_at === 0) {
      markRead.mutate(item.id)
    }
    setOpen(false)
    void navigateInboxTarget(item, queryClient, overrideArticleId)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="icon-hit-area relative">
            <PopoverTrigger asChild>
              <Button
                id="open-notifications"
                type="button"
                variant="ghost"
                size="icon"
                data-active={open || undefined}
                aria-label={unreadCount > 0 ? `通知中心（${unreadCount} 条未读）` : '通知中心'}
                className="semantic-button meaning-bell"
              >
                <span className={cn('inline-flex items-center justify-center', ringing && 'animate-[wiggle_0.5s_ease-in-out]')}>
                  <AnimatedGlyph icon={Bell} meaning="bell" />
                </span>
              </Button>
            </PopoverTrigger>
            {badgeMode !== 'none' && hasIndicator && (
              badgeMode === 'count' && unreadCount > 0 ? (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0.5 right-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-red-500 px-1 text-[9.5px] leading-none font-semibold text-white shadow-xs"
                >
                  {badgeText}
                </span>
              ) : (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1.5 right-1.5 size-1.5 rounded-full bg-red-500"
                />
              )
            )}
          </span>
        </TooltipTrigger>
        <TooltipContent side="top">
          {unreadCount > 0 ? `通知中心（${unreadCount} 条未读）` : '通知中心'}
        </TooltipContent>
      </Tooltip>

      <PopoverContent side="top" align="start" sideOffset={8} className="w-[380px] max-w-[calc(100vw-1.5rem)] p-0">
        <div className="flex items-center justify-between border-b px-3.5 py-2.5">
          <span className="text-sm font-medium">通知中心</span>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="xs"
              disabled={unreadCount === 0 || markAllRead.isPending}
              onClick={() => markAllRead.mutate()}
            >
              <CheckCheck className="mr-1 size-3.5" />
              全部已读
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              disabled={stats.total_count === 0 || clearRead.isPending}
              onClick={() => clearRead.mutate()}
            >
              <Trash2 className="mr-1 size-3.5" />
              清空已读
            </Button>
          </div>
        </div>

        <div className="border-b px-3 py-2">
          <Tabs value={filter} onValueChange={(v) => setFilter(v as InboxFilter)}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="all">
                {uiText('nav_shortAll')}{stats.total_count > 0 ? ` ${stats.total_count}` : ''}
              </TabsTrigger>
              <TabsTrigger value="unread">
                {uiText('unread')}{unreadCount > 0 ? ` ${unreadCount}` : ''}
              </TabsTrigger>
              <TabsTrigger value="pending">
                待处理{pendingCount > 0 ? ` ${pendingCount}` : ''}
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <div className="max-h-[400px] overflow-y-auto">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-xs text-muted-foreground">
              <Bell className="size-5 opacity-40" />
              <span>
                {filter === 'pending'
                  ? '没有待处理的事项'
                  : filter === 'unread'
                    ? '没有未读通知'
                    : '暂无通知'}
              </span>
            </div>
          ) : (
            <div className="space-y-1 p-2">
              {items.map((item) => (
                <InboxRow
                  key={item.id}
                  item={item}
                  onSelect={(it) => handleSelect(it)}
                  onSelectArticle={(it, articleId) => handleSelect(it, articleId)}
                  onMarkRead={(id) => markRead.mutate(id)}
                  onDelete={(id) => deleteItem.mutate(id)}
                />
              ))}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
