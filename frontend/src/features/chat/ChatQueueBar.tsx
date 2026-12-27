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
      <section className="chat-queue-bar" aria-label="待发送队列">
        <div className="flex items-center justify-between px-1 text-[11px] text-muted-foreground">
          <span>
            {failedID ? (
              <>排队暂停（<AnimatedNumber value={items.length} />）</>
            ) : (
              <>排队中（<AnimatedNumber value={items.length} />）· 当前回复完成后自动发送</>
            )}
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
              aria-label="编辑排队消息"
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
            <Button type="submit" size="icon-xs" variant="ghost" aria-label="保存编辑" disabled={item.id === pendingID}>
              <Check className="size-3.5" />
            </Button>
            <Button type="button" size="icon-xs" variant="ghost" aria-label="取消编辑" onClick={() => setEditingId(null)}>
              <X className="size-3.5" />
            </Button>
          </form>
        ) : (
          <>
            <span className="min-w-0 flex-1 truncate text-foreground" title={[item.text, item.selection].filter(Boolean).join('\n') || '（仅附件）'}>
              {item.text || item.selection || '（仅附件）'}
            </span>
            {item.attachments.length > 0 && (
              <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] text-muted-foreground">
                <Paperclip className="size-3" aria-hidden="true" />
                {item.attachments.length}
              </span>
            )}
            <div className="flex shrink-0 items-center gap-0.5">
              {item.id === failedID && onRetry && <Button type="button" size="xs" variant="ghost"
                disabled={retryDisabled || Boolean(pendingID)} onClick={() => onRetry(item)}>重试发送</Button>}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button type="button" size="xs" variant="ghost" className="h-6 gap-1 px-1.5 text-[11px]"
                    aria-label="切换到引导" disabled={busySteer || Boolean(pendingID)} onClick={() => onSteer(item)}>
                    <CornerDownRight className="size-3" />
                    <span>引导</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>切换到引导，在 AI 下一轮次立即接收</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button type="button" size="icon-xs" variant="ghost" aria-label="编辑排队消息" disabled={item.id === pendingID} onClick={() => startEdit(item)}>
                    <Pencil className="size-3" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{uiText('menu_edit')}</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button type="button" size="icon-xs" variant="ghost" aria-label="删除排队消息" disabled={item.id === pendingID} onClick={() => onDelete(item.id)}>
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
