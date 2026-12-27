import { useUI } from '@/i18n'
import { useState } from 'react'
import { Check, CornerDownRight, Paperclip, Pencil, Trash2, X } from 'lucide-react'
import { AnimatedNumber } from '@/components/animated-number'
import { AnimatedCollapse } from '@/components/ui/animated-collapse'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { QueuedChatMessage } from './chat-queue'

export function ChatQueueBar({ items, busySteer, onSteer, onEdit, onDelete, pendingID, failedID, error, retryDisabled, onRetry }: {
  items: QueuedChatMessage[]
  busySteer: boolean
  onSteer: (item: QueuedChatMessage) => void
  onEdit: (id: string, text: string) => void
  onDelete: (id: string) => void
  pendingID?: string
  failedID?: string
  error?: string
  retryDisabled?: boolean
  onRetry?: (item: QueuedChatMessage) => void
}) {
  const uiText = useUI()
  const [beforeCount, afterCount] = uiText(failedID ? 'queue_paused' : 'queue_active', { n: '\uFFFC' }).split('\uFFFC')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState('')

  function startEdit(item: QueuedChatMessage) {
    setEditingId(item.id)
    setDraft(item.text)
  }

  function saveEdit(id: string) {
    const trimmed = draft.trim()
    const target = items.find(item => item.id === id)
    if (!target || (!trimmed && !target.selection && target.attachments.length === 0)) return
    onEdit(id, trimmed)
    setEditingId(null)
    setDraft('')
  }

  return (
    <AnimatedCollapse open={items.length > 0}>
      <section className="chat-queue-bar" aria-label={uiText('queue_title')}>
        <div className="flex items-center justify-between px-1 text-[11px] text-muted-foreground">
          <span>
            {beforeCount}<AnimatedNumber value={items.length} />{afterCount}
          </span>
        </div>
        <AnimatedCollapse open={Boolean(error)}>
          {error && <p role="alert" className="px-1 text-xs text-destructive">{error}</p>}
        </AnimatedCollapse>
    {items.map(item => (
      <div key={item.id} className="chat-queue-item">
        {editingId === item.id ? (
          <form className="flex min-w-0 flex-1 items-center gap-1" onSubmit={event => {
            event.preventDefault()
            saveEdit(item.id)
          }}>
            <Input
              aria-label={uiText('queue_edit')}
              className="h-7 text-xs"
              value={draft}
              maxLength={2700}
              disabled={item.id === pendingID}
              onChange={event => setDraft(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Escape') {
                  event.preventDefault()
                  setEditingId(null)
                }
              }}
              autoFocus
            />
            <Button type="submit" size="icon-xs" variant="ghost" aria-label={uiText('queue_save')} disabled={item.id === pendingID}>
              <Check className="size-3.5" />
            </Button>
            <Button type="button" size="icon-xs" variant="ghost" aria-label={uiText('queue_cancel')} onClick={() => setEditingId(null)}>
              <X className="size-3.5" />
            </Button>
          </form>
        ) : (
          <>
            <span className="min-w-0 flex-1 truncate text-foreground" title={[item.text, item.selection].filter(Boolean).join('\n') || uiText('queue_only')}>
              {item.text || item.selection || uiText('queue_only')}
            </span>
            {item.attachments.length > 0 && (
              <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] text-muted-foreground">
                <Paperclip className="size-3" aria-hidden="true" />
                {item.attachments.length}
              </span>
            )}
            <div className="flex shrink-0 items-center gap-0.5">
              {item.id === failedID && onRetry && <Button type="button" size="xs" variant="ghost"
                disabled={retryDisabled || Boolean(pendingID)} onClick={() => onRetry(item)}>{uiText('queue_retry')}</Button>}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button type="button" size="xs" variant="ghost" className="h-6 gap-1 px-1.5 text-[11px]"
                    aria-label={uiText('queue_switch')} disabled={busySteer || Boolean(pendingID)} onClick={() => onSteer(item)}>
                    <CornerDownRight className="size-3" />
                    <span>{uiText('queue_steer')}</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{uiText('queue_hint')}</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button type="button" size="icon-xs" variant="ghost" aria-label={uiText('queue_edit')} disabled={item.id === pendingID} onClick={() => startEdit(item)}>
                    <Pencil className="size-3" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{uiText('menu_edit')}</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button type="button" size="icon-xs" variant="ghost" aria-label={uiText('queue_delete')} disabled={item.id === pendingID} onClick={() => onDelete(item.id)}>
                    <Trash2 className="size-3" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{uiText('common_delete')}</TooltipContent>
              </Tooltip>
            </div>
          </>
        )}
      </div>
    ))}
      </section>
    </AnimatedCollapse>
  )
}
