import { translateUI, useUI } from '@/i18n'
import type { ReactElement } from 'react'
import { Archive, FolderOpen, GitBranch, Pencil, Pin, PinOff, Trash2 } from 'lucide-react'
import { ContextMenu, ContextMenuContent, ContextMenuGroup, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from '@/components/ui/context-menu'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { ConfirmDialog } from '@/features/settings/settings-primitives'
import { webMode } from '@/lib/access'
import type { Conversation } from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/models'

export type ConversationAction = 'rename' | 'pin' | 'branch' | 'archive' | 'delete' | 'open-folder'
export const archivedConversationsKey = ['chat', 'archived-conversations'] as const
export const globalConversationsKey = ['chat', 'conversations', 'global', ''] as const

export function conversationActionError(error: unknown) {
  const code = error instanceof Error ? error.message : ''
  if (code.includes('Conflict')) return translateUI('conversation_busy')
  if (code.includes('ChatBranchUnavailable')) return translateUI('conversation_branch')
  if (code.includes('ValidationError')) return translateUI('conversation_invalid')
  if (code.includes('ChatConversationReadOnly')) return translateUI('conversation_readonly')
  if (code.includes('ChatConversationUnavailable')) return translateUI('conversation_refresh')
  return translateUI('conversation_failed')
}

export function ConversationMenu({ item, active, busy, onAction, children }: {
  item: Conversation
  active: boolean
  busy: boolean
  onAction: (action: ConversationAction, item: Conversation) => void
  children: ReactElement
}) {
  const uiText = useUI()
  return <ContextMenu>
    <ContextMenuTrigger asChild disabled={busy} data-conversation-menu onKeyDown={event => {
      if (busy || (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10'))) return
      event.preventDefault()
      event.stopPropagation()
      const { left, bottom } = event.currentTarget.getBoundingClientRect()
      event.currentTarget.dispatchEvent(new MouseEvent('contextmenu', {
        bubbles: true, cancelable: true, clientX: left, clientY: bottom,
      }))
    }}>{children}</ContextMenuTrigger>
    <ContextMenuContent aria-label={uiText('conversation_actions')} className="action-menu">
      <ContextMenuGroup>
        {!webMode && <ContextMenuItem onSelect={() => onAction('open-folder', item)}><FolderOpen />{uiText('conversation_folder')}</ContextMenuItem>}
        <ContextMenuItem onSelect={() => onAction('rename', item)}><Pencil />{uiText('conversation_rename')}</ContextMenuItem>
        <ContextMenuItem onSelect={() => onAction('pin', item)}>
          {item.pinned ? <><PinOff />{uiText('conversation_unpin')}</> : <><Pin />{uiText('conversation_pin')}</>}
        </ContextMenuItem>
        <ContextMenuItem disabled={active || Boolean(item.readOnly)} onSelect={() => onAction('branch', item)}><GitBranch />{uiText('reply_branch')}</ContextMenuItem>
      </ContextMenuGroup>
      <ContextMenuSeparator />
      <ContextMenuGroup>
        <ContextMenuItem disabled={active} onSelect={() => onAction('archive', item)}><Archive />{uiText('common_archive')}</ContextMenuItem>
        <ContextMenuItem disabled={active} variant="destructive" onSelect={() => onAction('delete', item)}><Trash2 />{uiText('common_delete')}</ContextMenuItem>
      </ContextMenuGroup>
    </ContextMenuContent>
  </ContextMenu>
}

export function ConversationConfirmation({ action, item, busy, error, onClose, onConfirm }: {
  action: 'archive' | 'delete'
  item: Conversation | null
  busy: boolean
  error?: string
  onClose: () => void
  onConfirm: () => void
}) {
  const uiText = useUI()
  const archive = action === 'archive'
  return <ConfirmDialog open={Boolean(item)} title={item ? uiText(archive ? 'conversation_archive' : 'conversation_delete', { name: item.title }) : ''}
    description={archive ? uiText('conversation_restore') : uiText('conversation_permanent')}
    confirmLabel={archive ? uiText('shell_confirmArchive') : uiText('theme_confirm')} destructive={!archive} busy={busy} error={error}
    onOpenChange={open => { if (!open) onClose() }} onConfirm={onConfirm} />
}

export function RenameConversationDialog({ item, title, busy, error, onChange, onClose, onConfirm }: {
  item: Conversation | null
  title: string
  busy: boolean
  error?: string
  onChange: (title: string) => void
  onClose: () => void
  onConfirm: () => void
}) {
  const uiText = useUI()
  const valid = new TextEncoder().encode(title.trim()).length <= 320 && Boolean(title.trim())
  return <Dialog open={Boolean(item)} onOpenChange={open => { if (!open && !busy) onClose() }}>
    {item && <DialogContent aria-describedby={undefined}>
      <DialogHeader><DialogTitle>{uiText('chatPref_rename')}</DialogTitle></DialogHeader>
      <form className="flex flex-col gap-4" onSubmit={event => {
        event.preventDefault()
        if (valid && !busy) onConfirm()
      }}>
        <Field>
          <FieldLabel htmlFor="conversation-name">{uiText('conversation_name')}</FieldLabel>
          <Input id="conversation-name" value={title} disabled={busy} onChange={event => onChange(event.target.value)} />
        </Field>
        {error && <FieldError>{error}</FieldError>}
        <DialogFooter>
          <Button type="button" variant="outline" disabled={busy} onClick={onClose}>{uiText('list_cancel')}</Button>
          <Button type="submit" disabled={busy || !valid}>{uiText('note_save')}</Button>
        </DialogFooter>
      </form>
    </DialogContent>}
  </Dialog>
}
