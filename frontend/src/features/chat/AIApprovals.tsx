import { BUILTIN_INBOX_CHANNEL_ID } from '@/lib/notifications'
import { useLocale, useUI } from '@/i18n'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ListChannels, PreviewTask } from '../../../bindings/github.com/coolerks/Fealdhord/internal/notification/api'
import type { Task } from '../../../bindings/github.com/coolerks/Fealdhord/internal/notification/models'
import { navigationAPI, navigationQueryKey } from '@/lib/navigation-api'
import { DecideAction, PendingActions } from '../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/api'
import type { PendingAction } from '../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/models'
import { useLayoutEffect } from 'react'
import { create } from 'zustand'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { getToolMeta } from './tool-meta'

export const pendingActionsKey = ['ai-platform', 'pending'] as const
const useApprovalSurface = create<{ id: string }>(() => ({ id: '' }))

export function useInlineApproval(id: string, enabled: boolean) {
  const pending = useQuery({ queryKey: pendingActionsKey, queryFn: () => PendingActions(), enabled: false })
  useLayoutEffect(() => {
    if (!enabled || !id) return
    useApprovalSurface.setState({ id })
    return () => {
      if (useApprovalSurface.getState().id === id) useApprovalSurface.setState({ id: '' })
    }
  }, [id, enabled])
  return enabled && id ? pending.data?.find(action => action.conversationId === id) : undefined
}

function ScheduleApproval({ args }: { args: string }) {
  const uiText = useUI()
  const locale = useLocale()
  let task: Task | undefined
  try {
    const candidate: Task = JSON.parse(args)
    if (typeof candidate?.name === 'string' && typeof candidate.calendar?.timezone === 'string' &&
      typeof candidate.action === 'string' && (candidate.text == null || typeof candidate.text === 'string') &&
      [candidate.channels, candidate.categories].every(items => items == null ||
        (Array.isArray(items) && items.every(item => typeof item === 'string'))) &&
      [candidate.calendar.local_time, candidate.calendar.once_at].every(value => value == null || typeof value === 'string') &&
      (candidate.calendar.weekdays == null || (Array.isArray(candidate.calendar.weekdays) &&
        candidate.calendar.weekdays.every(day => Number.isInteger(day) && day >= 0 && day <= 6)))) {
      task = candidate
    }
  } catch { /* 原始参数由服务端校验。 */ }
  const { data: channels } = useQuery({ queryKey: ['notifications', 'channels'], queryFn: () => ListChannels(), enabled: Boolean(task), retry: false })
  const { data: navigation } = useQuery({ queryKey: navigationQueryKey, queryFn: () => navigationAPI.list(), enabled: Boolean(task?.categories?.length), retry: false })
  const { data: next } = useQuery({ queryKey: ['notifications', 'preview-task', task], queryFn: () => PreviewTask(task!), enabled: Boolean(task), retry: false })
  if (!task) return <pre className="whitespace-pre-wrap break-all text-xs">{args}</pre>
  const list = new Intl.ListFormat(locale, { type: 'unit', style: 'short' })
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' })
  const targets = task.channels?.map(id => id === BUILTIN_INBOX_CHANNEL_ID ? uiText('scheduled_inbox') : channels?.find(channel => channel.id === id)?.name ?? id)
  const categories = task.categories?.map(id => navigation?.categories?.find(category => category.id === id)?.name ?? id)
  return <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 break-words text-sm">
    <dt className="text-muted-foreground">{uiText('approval_task')}</dt><dd>{task.name}</dd>
    <dt className="text-muted-foreground">{uiText('approval_time')}</dt><dd>{task.calendar.once_at || task.calendar.local_time} · {task.calendar.timezone}</dd>
    {task.calendar.kind === 'weekly' && <><dt className="text-muted-foreground">{uiText('taskEdit_days')}</dt><dd>{list.format((task.calendar.weekdays ?? []).map(day => weekday.format(Date.UTC(2023, 0, 1 + day))))}</dd></>}
    {next && <><dt className="text-muted-foreground">{uiText('approval_next')}</dt><dd>{new Date(next).toLocaleString(locale)}</dd></>}
    <dt className="text-muted-foreground">{uiText('delivery_channels')}</dt><dd>{list.format(targets ?? []) || uiText('shared_app')}</dd>
    {task.action !== 'reminder' && <><dt className="text-muted-foreground">{uiText('categories')}</dt><dd>{list.format(categories ?? []) || uiText('shell_categories')}</dd></>}
    {task.text && <><dt className="text-muted-foreground">{uiText('approval_content')}</dt><dd className="max-h-36 overflow-auto whitespace-pre-wrap">{task.text}</dd></>}
  </dl>
}

function ShellApproval({ args }: { args: string }) {
  const uiText = useUI()
  let request: { command?: unknown; workdir?: unknown; shell?: unknown }
  try {
    request = JSON.parse(args)
  } catch {
    request = {}
  }
  return <dl className="space-y-2 text-sm">
    {typeof request?.shell === 'string' && <>
      <dt className="text-muted-foreground">Shell</dt>
      <dd className="break-all font-mono">{request.shell}</dd>
    </>}
    <dt className="text-muted-foreground">{uiText('approval_directory')}</dt>
    <dd className="break-all font-mono">{typeof request?.workdir === 'string' ? request.workdir : ''}</dd>
    <dt className="text-muted-foreground">{uiText('shared_command')}</dt>
    <dd><pre className="max-h-52 overflow-auto whitespace-pre-wrap break-all rounded-md bg-muted p-3 font-mono">
      {typeof request?.command === 'string' ? request.command : args}
    </pre></dd>
  </dl>
}

export function AIApprovals() {
  const inline = useApprovalSurface(state => state.id)
  const pending = useQuery({ queryKey: pendingActionsKey, queryFn: () => PendingActions(), refetchInterval: 1000, retry: false })
  const action = pending.data?.find(item => !inline || item.conversationId !== inline)
  return <Dialog open={Boolean(action)}>
    {action && <DialogContent showCloseButton={false} onEscapeKeyDown={event => event.preventDefault()} onPointerDownOutside={event => event.preventDefault()}>
      <ToolApproval key={action.id} action={action} />
    </DialogContent>}
  </Dialog>
}

export function ToolApproval({ action, inline = false, onStop, stopping }: {
  action: PendingAction; inline?: boolean; onStop?: () => void; stopping?: boolean
}) {
  const uiText = useUI()
  const cache = useQueryClient()
  const decision = useMutation({
    mutationFn: ({ id, allow }: { id: string; allow: boolean }) => Promise.resolve(DecideAction(id, allow)),
    onSettled: () => cache.invalidateQueries({ queryKey: pendingActionsKey }),
    onSuccess: (accepted, { allow, id }) => {
      cache.setQueryData<PendingAction[]>(pendingActionsKey, current => current?.filter(item => item.id !== id))
      if (accepted && allow) window.setTimeout(() => { void cache.invalidateQueries() }, 1000)
    },
  })
  const Footer = inline ? 'div' : DialogFooter
  const meta = getToolMeta(action.tool, uiText)
  const toolSummary = meta.label === action.tool ? action.tool : uiText('approval_summary', { label: meta.label, tool: action.tool })
  return <>
      {inline ? <div className="flex items-start gap-2">
        <AnimatedGlyph meaning={meta.icon} className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        <div className="min-w-0">
          <h3 className="text-sm font-medium">{uiText('approval_ask')}</h3>
          <p className="truncate text-xs text-muted-foreground" title={toolSummary}>{toolSummary}</p>
        </div>
      </div> : <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <AnimatedGlyph meaning={meta.icon} className="size-4 shrink-0 text-muted-foreground" />
          {uiText('approval_ask')}
        </DialogTitle>
        <DialogDescription>{action.principal} · {toolSummary}</DialogDescription>
      </DialogHeader>}
      {inline ? <>
        {action.tool === 'shell' ? <ShellApproval args={action.arguments} /> :
          ['schedule.create', 'schedule.update'].includes(action.tool) ? <ScheduleApproval args={action.arguments} />
          : <pre className="max-h-52 overflow-auto whitespace-pre-wrap break-all rounded-md bg-muted p-3 text-xs">{action.arguments}</pre>}
        {decision.isError && <p role="alert" className="text-sm text-destructive">{uiText('common_failure')}</p>}
      </> : <DialogBody className="space-y-3">
        {action.tool === 'shell' ? <ShellApproval args={action.arguments} /> :
          ['schedule.create', 'schedule.update'].includes(action.tool) ? <ScheduleApproval args={action.arguments} />
          : <pre className="max-h-52 overflow-auto whitespace-pre-wrap break-all rounded-md bg-muted p-3 text-xs">{action.arguments}</pre>}
        {decision.isError && <p role="alert" className="text-sm text-destructive">{uiText('common_failure')}</p>}
      </DialogBody>}
      <Footer className={inline ? 'flex flex-wrap justify-end gap-2' : undefined}>
        {onStop && <Button type="button" variant="ghost" className="sm:mr-auto" disabled={stopping || decision.isPending} onClick={onStop}>{uiText('common_stop')}</Button>}
        <Button type="button" variant="outline" disabled={stopping || decision.isPending} onClick={() => decision.mutate({ id: action.id, allow: false })}>{uiText('approval_deny')}</Button>
        <Button type="button" disabled={stopping || decision.isPending} onClick={() => decision.mutate({ id: action.id, allow: true })}>{uiText('approval_allow')}</Button>
      </Footer>
  </>
}
