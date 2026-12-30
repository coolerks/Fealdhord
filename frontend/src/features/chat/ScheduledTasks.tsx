import { effortLabel } from '@/features/settings/effort-label'
import { useLocale, useUI } from '@/i18n'
import { useLayoutEffect, useRef, useState } from 'react'
import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, CalendarClock, ChevronLeft, ChevronRight, Folder, Plus } from 'lucide-react'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { SemanticButton } from '@/components/semantic-button'
import { Button } from '@/components/ui/button'
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { defaultZone, FlagField, Selection, TextField, time, toggle, zones } from '@/features/notifications/notification-fields'
import { ModelBrand } from '@/features/settings/ModelMetadata'
import { aiConfigurationKey } from '@/lib/ai-configuration'
import { BUILTIN_INBOX_CHANNEL_ID, notify } from '@/lib/notifications'
import { useWorkspace } from '@/stores/workspace'
import { List as listAIConfiguration } from '../../../bindings/github.com/coolerks/Fealdhord/internal/aiconfig/api'
import * as chatApi from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/api'
import type { Conversation } from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/models'
import * as api from '../../../bindings/github.com/coolerks/Fealdhord/internal/notification/api'
import type { Task } from '../../../bindings/github.com/coolerks/Fealdhord/internal/notification/models'
import { groupKey } from './ConversationGroups'
import { chatErrorLabel } from './chat-errors'

const tasksKey = ['notifications', 'tasks'] as const
const latestRunOptions = (taskID: string) => queryOptions({
  queryKey: [...tasksKey, 'latest-run', taskID],
  queryFn: async () => (await api.ListTaskSessionsPage(taskID, 0, 1)).sessions?.[0] ?? null,
  retry: false,
})
const blankTask: Task = {
  id: '',
  name: '',
  action: 'ai',
  conversation_mode: 'same',
  group_id: '',
  model_id: '',
  reasoning_effort: '',
  notify_enabled: false,
  lookback_days: 1,
  text: '',
  categories: [],
  channels: [],
  enabled: true,
  revision: 0,
  next_at: 0,
  calendar: { kind: 'daily', timezone: defaultZone, local_time: '20:00' },
}

export function ScheduledTasks({
  collapsed,
  onBack,
  onOpenConversation,
}: {
  collapsed: boolean
  onBack(): void
  onOpenConversation(conversation: Conversation, task: Task): void
}) {
  const uiText = useUI()
  const locale = useLocale()
  const client = useQueryClient()
  const title = useRef<HTMLHeadingElement>(null)
  const dialogTrigger = useRef<HTMLButtonElement>(null)
  const [editor, setEditor] = useState<Task>()
  const [deleting, setDeleting] = useState<Task>()
  const [openedTask, setOpenedTask] = useState('')
  const [actionTarget, setActionTarget] = useState('')
  const tasks = useQuery({ queryKey: tasksKey, queryFn: () => api.ListTasks(), retry: false })
  const groups = useQuery({ queryKey: groupKey, queryFn: () => chatApi.Groups(), retry: false })
  const aiConfig = useQuery({ queryKey: aiConfigurationKey, queryFn: listAIConfiguration, retry: false })
  const mutation = useMutation({
    mutationFn: (work: () => Promise<unknown>) => work(),
    onSettled: () => client.invalidateQueries({ queryKey: tasksKey }),
  })
  useLayoutEffect(() => { title.current?.focus({ preventScroll: true }) }, [])
  const busy = mutation.isPending
  const error = mutation.error?.message

  function edit(task: Task, trigger?: HTMLButtonElement | null) {
    if (trigger) dialogTrigger.current = trigger
    mutation.reset()
    setEditor({
      ...task,
      action: 'ai',
      conversation_mode: task.conversation_mode || 'same',
      group_id: task.group_id ?? '',
      model_id: task.model_id ?? '',
      reasoning_effort: task.reasoning_effort ?? '',
      notify_enabled: Boolean(task.notify_enabled || (task.channels?.length ?? 0) > 0),
    })
  }

  function restoreDialogFocus(event: Event) {
    event.preventDefault()
    const trigger = dialogTrigger.current
    const target = trigger?.isConnected && !trigger.disabled ? trigger : title.current
    target?.focus({ preventScroll: true })
  }

  async function openTaskDirectly(task: Task) {
    try {
      const [list, latest] = await Promise.all([
        chatApi.ListScheduledConversations(task.id),
        client.fetchQuery(latestRunOptions(task.id)).catch(() => null),
      ])
      if (list && list.length > 0 && latest?.latest_state !== 'failed') {
        onOpenConversation(list[0], task)
        return
      }
      setOpenedTask(openedTask === task.id ? '' : task.id)
    } catch {
      void notify(uiText('scheduled_loadChats'), undefined, true)
    }
  }

  const groupNameById = new Map((groups.data ?? []).map(g => [g.id, g.name]))
  const modelNameById = new Map((aiConfig.data?.models ?? []).map(m => [m.id, m.displayName]))

  return <section className="row-span-full flex min-h-0 min-w-0 flex-col" aria-labelledby="scheduled-tasks-title">
    <header className="workspace-toolbar chat-header" data-sidebar-collapsed={collapsed}>
      <SemanticButton icon={ChevronLeft} meaning="chevron-left" label={uiText('history_back')} onClick={onBack} />
      <h1 id="scheduled-tasks-title" ref={title} tabIndex={-1} className="outline-none">{uiText('common_tasks')}</h1>
      <Button size="sm" variant="outline" disabled={busy} onClick={event => edit(blankTask, event.currentTarget)}>
        <AnimatedGlyph icon={Plus} meaning="add" className="size-3.5 [&_svg]:size-3.5" />
        {uiText('scheduled_add')}
      </Button>
    </header>
    <div className="min-h-0 overflow-auto px-[var(--chat-gutter)] py-6">
      <div className="mx-auto w-full max-w-[var(--chat-column)]">
        {tasks.isPending && <p role="status" className="text-sm text-muted-foreground">{uiText('scheduled_loading')}</p>}
        {tasks.isError && <p role="alert" className="text-sm text-destructive">{uiText('scheduled_failed')}</p>}
        {tasks.data?.length === 0 && (
          <Empty className="py-16">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <CalendarClock className="size-5" aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>{uiText('scheduled_empty')}</EmptyTitle>
            </EmptyHeader>
          </Empty>
        )}
        <ul className="divide-y divide-border">
          {tasks.data?.map(task => {
            const finished = task.enabled && task.next_at === 0
            const mode = task.conversation_mode || 'same'
            const groupName = task.group_id ? groupNameById.get(task.group_id) : ''
            const modelName = task.model_id ? modelNameById.get(task.model_id) : ''
            const notifyEnabled = Boolean(task.notify_enabled || (task.channels?.length ?? 0) > 0)
            return <li key={task.id} className="space-y-3 py-4 first:pt-0">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <div className="min-w-0 flex-1">
                  <h2 className="break-words text-sm font-medium">{task.name}</h2>
                  <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
                    <span>{uiText(mode === 'new' ? 'scheduled_new' : 'scheduled_same')}</span>
                    {groupName && (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1"><Folder className="size-3" aria-hidden="true" />{groupName}</span>
                      </>
                    )}
                    {modelName && (
                      <>
                        <span>·</span>
                        <span>{modelName}</span>
                      </>
                    )}
                    {notifyEnabled && (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-0.5"><Bell className="size-3" aria-hidden="true" />
                          {(task.channels?.length ?? 0) > 0 ? uiText('scheduled_channels', { n: task.channels!.length.toLocaleString(locale) }) : uiText('scheduled_app')}
                        </span>
                      </>
                    )}
                    <span>·</span>
                    <span>{finished ? uiText('scheduled_ran') : task.enabled ? uiText('scheduled_next', { time: time(task.next_at, locale) }) : uiText('palette_paused')}</span>
                  </p>
                </div>
                <div className="flex flex-wrap gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (mode === 'same') {
                        void openTaskDirectly(task)
                      } else {
                        setOpenedTask(openedTask === task.id ? '' : task.id)
                      }
                    }}
                  >
                    {mode === 'same' ? uiText('scheduled_view') : uiText('common_conversations')}
                  </Button>
                  {mode === 'same' && (
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-expanded={openedTask === task.id}
                      onClick={() => setOpenedTask(openedTask === task.id ? '' : task.id)}
                    >
                      {uiText('common_conversations')}
                    </Button>
                  )}
                  {!finished && <Button variant="ghost" size="sm" disabled={busy} onClick={() => {
                    setActionTarget(task.id)
                    mutation.mutate(() => api.SaveTask({ ...task, enabled: !task.enabled }))
                  }}>{task.enabled ? uiText('scheduled_pause') : uiText('scheduled_resume')}</Button>}
                  <Button variant="ghost" size="sm" disabled={busy} onClick={event => edit(task, event.currentTarget)}>{uiText('menu_edit')}</Button>
                  <Button variant="ghost" size="sm" disabled={busy} onClick={event => {
                    dialogTrigger.current = event.currentTarget
                    mutation.reset()
                    setDeleting(task)
                  }}>{uiText('common_delete')}</Button>
                </div>
              </div>
              {openedTask === task.id && (
                <TaskConversationList
                  task={task}
                  onOpen={conv => onOpenConversation(conv, task)}
                />
              )}
              {error && !editor && !deleting && actionTarget === task.id && <p role="alert" className="text-sm text-destructive">{error}</p>}
            </li>
          })}
        </ul>
      </div>
    </div>
    <Dialog open={Boolean(editor)} onOpenChange={open => { if (!open && !busy) { setEditor(undefined); mutation.reset() } }}>
      {editor && <DialogContent aria-describedby={undefined} onCloseAutoFocus={restoreDialogFocus} className="sm:max-w-lg">
        <DialogHeader><DialogTitle>{editor.id ? uiText('scheduled_edit') : uiText('scheduled_create')}</DialogTitle></DialogHeader>
        <TaskEditor task={editor} busy={busy} error={error} onChange={setEditor}
          onCancel={() => { setEditor(undefined); mutation.reset() }}
          onSave={() => mutation.mutate(async () => { await api.SaveTask(editor); setEditor(undefined) })} />
      </DialogContent>}
    </Dialog>
    <Dialog open={Boolean(deleting)} onOpenChange={open => { if (!open && !busy) { setDeleting(undefined); mutation.reset() } }}>
      {deleting && <DialogContent onCloseAutoFocus={restoreDialogFocus}>
        <DialogHeader>
          <DialogTitle>{uiText('scheduled_confirm', { name: deleting.name })}</DialogTitle>
          <DialogDescription>{uiText('scheduled_stop')}</DialogDescription>
        </DialogHeader>
        {error && <p role="alert" className="text-destructive">{error}</p>}
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={() => { setDeleting(undefined); mutation.reset() }}>{uiText('list_cancel')}</Button>
          <Button variant="destructive" disabled={busy} onClick={() => mutation.mutate(async () => {
            await api.DeleteTask(deleting.id, deleting.revision)
            if (openedTask === deleting.id) setOpenedTask('')
            setDeleting(undefined)
          })}>{uiText('scheduled_delete')}</Button>
        </DialogFooter>
      </DialogContent>}
    </Dialog>
  </section>
}

function TaskConversationList({
  task,
  onOpen,
}: {
  task: Task
  onOpen: (conv: Conversation) => void
}) {
  const uiText = useUI()
  const locale = useLocale()
  const conversations = useQuery({
    queryKey: [...tasksKey, 'conversations', task.id],
    queryFn: () => chatApi.ListScheduledConversations(task.id),
    retry: false,
  })
  const latest = useQuery(latestRunOptions(task.id))
  const failure = latest.data?.latest_state === 'failed' ? latest.data : null
  const code = failure?.preview ?? ''
  const reason = code === 'ConfigurationError' ? uiText('chatError_Scheduled')
    : chatErrorLabel(code)

  return (
    <div className="space-y-1 rounded-lg border p-2 text-sm">
      {failure && (
        <p role="status" className="select-text wrap-anywhere px-2 py-1.5 text-destructive">
          {uiText('scheduled_lastFailed', { time: time(failure.latest_occurrence, locale) })}{reason && ` ${reason}`}{code && ` ${code}`}
        </p>
      )}
      {latest.isError && <p role="alert" className="px-2 py-1.5 text-muted-foreground">{uiText('scheduled_lastUnavailable')}</p>}
      {conversations.isPending && <p role="status" className="px-2 py-1.5 text-muted-foreground">{uiText('scheduled_loadingChats')}</p>}
      {conversations.isError && <p role="alert" className="px-2 py-1.5 text-destructive">{uiText('scheduled_loadChats')}</p>}
      {!failure && conversations.data && conversations.data.length === 0 && (
        <p className="px-2 py-1.5 text-muted-foreground">{uiText('scheduled_noChats')}</p>
      )}
      {conversations.data?.map(conv => (
        <button
          key={conv.id}
          type="button"
          className="flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left transition-colors hover:bg-muted"
          onClick={() => onOpen(conv)}
        >
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium text-foreground">{conv.title}</div>
            {conv.updatedAt ? (
              <div className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                {uiText('scheduled_updated', { time: time(conv.updatedAt, locale) })}
              </div>
            ) : null}
          </div>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}

function TaskEditor({ task, busy, error, onChange, onCancel, onSave }: {
  task: Task; busy: boolean; error?: string; onChange(task: Task): void; onCancel(): void; onSave(): void
}) {
  const uiText = useUI()
  const locale = useLocale()
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' })
  const weekdays = Array.from({ length: 7 }, (_, index) => ({
    value: String(index),
    label: weekday.format(Date.UTC(2023, 0, 1 + index)),
  }))
  const conversationModes = [
    { value: 'same', label: uiText('taskEdit_same') },
    { value: 'new', label: uiText('taskEdit_new') },
  ]
  const frequencies = [{ value: 'once', label: uiText('taskEdit_once') }, { value: 'daily', label: uiText('track_daily') }, { value: 'weekly', label: uiText('taskEdit_weekly') }]
  const showSettings = useWorkspace(state => state.showSettings)
  const channels = useQuery({ queryKey: ['notifications', 'channels'], queryFn: () => api.ListChannels(), retry: false })
  const groups = useQuery({ queryKey: groupKey, queryFn: () => chatApi.Groups(), retry: false })
  const aiConfig = useQuery({ queryKey: aiConfigurationKey, queryFn: listAIConfiguration, retry: false })

  const availableChannels = (channels.data ?? []).filter(value => (value.enabled && value.verified) || task.channels?.includes(value.id))
  const channelOptions = availableChannels.map(value => ({ label: value.id === BUILTIN_INBOX_CHANNEL_ID ? uiText('scheduled_inbox') : value.name, value: value.id }))
  const providers = aiConfig.data?.providers ?? []
  const enabledModels = (aiConfig.data?.models ?? []).filter(item => {
    const provider = providers.find(p => p.id === item.providerId && p.enabled)
    return item.enabled && Boolean(provider)
  })
  const modelOptions = [
    { value: ':default', label: uiText('taskEdit_global') },
    ...enabledModels.map(item => {
      const provider = providers.find(p => p.id === item.providerId)
      return {
        value: item.id,
        label: provider ? `${item.displayName} · ${provider.name}` : item.displayName,
        keywords: [item.name, provider?.name ?? ''],
        graphic: <ModelBrand brand={item.metadata?.brand} override={item.metadata?.brandOverride} />,
      }
    }),
  ]
  const selectedModel = enabledModels.find(item => item.id === task.model_id)
  const effortLevels = (selectedModel?.reasoningLevels ?? []).map(level => ({ ...level, label: effortLabel(level, uiText) }))
  const effortOptions = [
    { value: ':default', label: uiText('slash_default') },
    ...effortLevels.map(level => ({ value: level.value, label: level.label })),
  ]
  const groupOptions = [
    { value: ':none', label: uiText('taskEdit_noGroup') },
    ...(groups.data ?? []).map(group => ({ value: group.id, label: group.name })),
  ]

  const setCalendar = (fields: Partial<Task['calendar']>) => onChange({ ...task, calendar: { ...task.calendar, ...fields } })

  return <form className="flex min-h-0 flex-1 flex-col gap-4" onSubmit={event => { event.preventDefault(); if (!busy) onSave() }}>
    <DialogBody>
    <FieldGroup>
      <TextField id="notification-task-name" label={uiText('taskEdit_name')} value={task.name} onChange={value => onChange({ ...task, name: value })} />
      <Field>
        <FieldLabel htmlFor="notification-task-text">{uiText('taskEdit_prompt')}</FieldLabel>
        <Textarea
          id="notification-task-text"
          rows={4}
          required
          placeholder={uiText('taskEdit_example')}
          value={task.text}
          onChange={event => onChange({ ...task, text: event.target.value })}
        />
      </Field>
      <Selection
        id="notification-task-conversation-mode"
        label={uiText('taskEdit_mode')}
        value={task.conversation_mode || 'same'}
        options={conversationModes}
        onChange={value => onChange({ ...task, conversation_mode: value })}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Selection id="notification-task-frequency" label={uiText('taskEdit_repeat')} value={task.calendar.kind} options={frequencies} onChange={value => setCalendar({ kind: value })} />
        <Selection id="notification-task-timezone" label={uiText('delivery_zone')} value={task.calendar.timezone} options={zones} onChange={value => setCalendar({ timezone: value })} />
      </div>
      {task.calendar.kind === 'once'
        ? <TextField id="notification-task-once" label={uiText('taskEdit_time')} type="datetime-local" value={task.calendar.once_at?.slice(0, 16) ?? ''} onChange={value => setCalendar({ once_at: value })} />
        : <TextField id="notification-task-at" label={uiText('taskEdit_time')} type="time" value={task.calendar.local_time ?? ''} onChange={value => setCalendar({ local_time: value })} />}
      {task.calendar.kind === 'weekly' && <Selection id="notification-task-days" label={uiText('taskEdit_days')} value={(task.calendar.weekdays ?? []).map(String)} options={weekdays} onChange={value => setCalendar({ weekdays: toggle(task.calendar.weekdays, Number(value)) })} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="notification-task-model">{uiText('taskEdit_model')}</FieldLabel>
          <SearchableSelect
            id="notification-task-model"
            label={uiText('taskEdit_model')}
            className="w-full"
            options={modelOptions}
            value={task.model_id || ':default'}
            onValueChange={value => onChange({
              ...task,
              model_id: value === ':default' ? '' : value,
              reasoning_effort: '',
            })}
          />
        </Field>
        {effortLevels.length > 0 && (
          <Field>
            <FieldLabel htmlFor="notification-task-effort">{uiText('common_effort')}</FieldLabel>
            <SearchableSelect
              id="notification-task-effort"
              label={uiText('common_effort')}
              className="w-full"
              options={effortOptions}
              value={task.reasoning_effort || ':default'}
              onValueChange={value => onChange({
                ...task,
                reasoning_effort: value === ':default' ? '' : value,
              })}
            />
          </Field>
        )}
      </div>

      <Field>
        <FieldLabel htmlFor="notification-task-group">{uiText('taskEdit_optional')}</FieldLabel>
        <SearchableSelect
          id="notification-task-group"
          label={uiText('taskEdit_group')}
          className="w-full"
          options={groupOptions}
          value={task.group_id || ':none'}
          onValueChange={value => onChange({ ...task, group_id: value === ':none' ? '' : value })}
        />
      </Field>

      <div className="space-y-3 rounded-lg border border-border/80 p-3">
        <div className="flex items-center justify-between gap-3">
          <FieldLabel htmlFor="notification-task-notify-enabled" className="font-normal">{uiText('taskEdit_notify')}</FieldLabel>
          <Switch
            id="notification-task-notify-enabled"
            checked={Boolean(task.notify_enabled)}
            onCheckedChange={checked => onChange({
              ...task,
              notify_enabled: checked,
              channels: checked ? (task.channels?.length ? task.channels : [BUILTIN_INBOX_CHANNEL_ID]) : [],
            })}
          />
        </div>
        {task.notify_enabled && (
          channelOptions.length > 0 ? (
            <Selection
              id="notification-task-channels"
              label={uiText('taskEdit_channels')}
              value={task.channels ?? []}
              options={channelOptions}
              onChange={value => onChange({ ...task, channels: toggle(task.channels, value) })}
            />
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
              <span>{uiText('taskEdit_none')}</span>
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() => {
                  onCancel()
                  showSettings('notifications')
                }}
              >
                {uiText('taskEdit_configure')}
              </Button>
            </div>
          )
        )}
      </div>

      <FlagField id="notification-task-enabled" label={uiText('taskEdit_enabled')} value={task.enabled} onChange={enabled => onChange({ ...task, enabled })} />
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </FieldGroup>
    </DialogBody>
    <DialogFooter>
      <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>{uiText('list_cancel')}</Button>
      <Button type="submit" disabled={busy}>{task.id ? uiText('taskEdit_save') : uiText('taskEdit_create')}</Button>
    </DialogFooter>
  </form>
}
