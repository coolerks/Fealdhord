import { translateUI, useUI } from '@/i18n'
import { useState } from 'react'
import type { ReactElement } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { create } from 'zustand'
import { Archive, ChevronRight, Folder, FolderOpen, Pencil, Trash2, X } from 'lucide-react'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { CustomIcon, hexColorRegex } from '@/components/custom-icon'
import { IconAppearanceFields } from '@/components/icon-appearance-fields'
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from '@/components/ui/context-menu'
import { webMode } from '@/lib/access'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { cn } from '@/lib/utils'
import { GroupDetails, PickGroupFolders, SaveGroup } from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/api'
import type { Group } from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/models'

export const groupKey = ['chat', 'groups'] as const
export const archivedGroupsKey = ['chat', 'archived-groups'] as const
export const groupHistoryKey = ['chat', 'group-conversations'] as const

export const useConversationFolds = create<{
  closed: Record<string, boolean>
  toggle: (key: string) => void
}>(set => ({
  closed: {},
  toggle: key => set(state => ({ closed: { ...state.closed, [key]: !state.closed[key] } })),
}))

export function GroupDisclosure({ label, open, controls, onToggle, group }: {
  label: string
  open: boolean
  controls: string
  onToggle: () => void
  group?: Group
}) {
  return <Button type="button" variant="ghost" size={group ? undefined : 'sm'} data-navigation={controls}
    className={group ? 'nav-item min-w-0 flex-1' : 'min-w-0 flex-1 justify-start px-2.5'}
    aria-expanded={open} aria-controls={controls} onClick={onToggle}>
    {group && <GroupIcon group={group} />}
    <span className={group ? 'nav-node-label' : 'truncate'} title={label}>{label}</span>
    {!group && <ChevronRight className={cn('size-3 shrink-0', open && 'rotate-90')} aria-hidden="true" />}
  </Button>
}

export function GroupIcon({ group }: { group: Group }) {
  const color = group.color && hexColorRegex.test(group.color) ? group.color : undefined
  return <span className={cn('inline-flex size-4 shrink-0 items-center justify-center [&_svg]:size-4', color && 'category-glyph')} style={{ color }}>
    <CustomIcon value={group.icon} fallback="folder" />
  </span>
}

export type GroupAction = 'edit' | 'archive' | 'remove' | 'open-folder'

export function GroupMenu({ children, onAction, disabled }: { children: ReactElement; onAction: (action: GroupAction) => void; disabled: boolean }) {
  const uiText = useUI()
  return <ContextMenu>
    <ContextMenuTrigger asChild disabled={disabled} data-conversation-menu onKeyDown={event => {
      if (disabled || (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10'))) return
      event.preventDefault()
      event.stopPropagation()
      const { left, bottom } = (document.activeElement ?? event.currentTarget).getBoundingClientRect()
      event.currentTarget.dispatchEvent(new MouseEvent('contextmenu', {
        bubbles: true, cancelable: true, clientX: left, clientY: bottom,
      }))
    }}>{children}</ContextMenuTrigger>
    <ContextMenuContent aria-label={uiText('group_actions')} className="action-menu">
      {!webMode && <ContextMenuItem disabled={disabled} onSelect={() => onAction('open-folder')}><AnimatedGlyph icon={FolderOpen} meaning="folder-output" />{uiText('conversation_folder')}</ContextMenuItem>}
      <ContextMenuItem disabled={disabled} onSelect={() => onAction('edit')}><AnimatedGlyph icon={Pencil} meaning="square-pen" />{uiText('group_edit')}</ContextMenuItem>
      <ContextMenuSeparator />
      <ContextMenuItem disabled={disabled} onSelect={() => onAction('archive')}><AnimatedGlyph icon={Archive} meaning="archive" />{uiText('group_archive')}</ContextMenuItem>
      <ContextMenuItem disabled={disabled} variant="destructive" onSelect={() => onAction('remove')}><AnimatedGlyph icon={Trash2} meaning="delete" />{uiText('group_remove')}</ContextMenuItem>
    </ContextMenuContent>
  </ContextMenu>
}

export function groupActionError(error: unknown) {
  const code = error instanceof Error ? error.message : ''
  if (code.includes('ChatFolderUnavailable')) return translateUI('group_folderGone')
  if (code.includes('ChatGroupUnavailable')) return translateUI('group_gone')
  if (code.includes('Conflict')) return translateUI('group_busy')
  if (code.includes('ValidationError')) return translateUI('group_invalid')
  return translateUI('group_failed')
}

export function ConversationGroupDialog({ groupID, onClose, onSaved }: {
  groupID?: string
  onClose: () => void
  onSaved: (group: Group) => void
}) {
  const uiText = useUI()
  const details = useQuery({
    queryKey: [...groupKey, groupID], queryFn: () => GroupDetails(groupID ?? ''), enabled: Boolean(groupID), retry: false,
  })
  if (groupID && (!details.data || details.isFetching)) {
    return <Dialog open onOpenChange={open => { if (!open) onClose() }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{uiText('group_editTitle')}</DialogTitle></DialogHeader>
        {details.isError ? <><FieldError>{groupActionError(details.error)}</FieldError>
          <Button variant="outline" onClick={() => void details.refetch()}>{uiText('reader_retry')}</Button></> :
          <p role="status">{uiText('group_loading')}</p>}
      </DialogContent>
    </Dialog>
  }
  return <GroupForm group={details.data} onClose={onClose} onSaved={onSaved} />
}

function GroupForm({ group, onClose, onSaved }: { group?: Group; onClose: () => void; onSaved: (group: Group) => void }) {
  const uiText = useUI()
  const [name, setName] = useState(group?.name ?? '')
  const [folders, setFolders] = useState(group?.folders ?? [])
  const [icon, setIcon] = useState(group?.icon ?? '')
  const [color, setColor] = useState(group?.color ?? '')
  const picker = useMutation({
    mutationFn: () => PickGroupFolders(),
    onSuccess: selected => setFolders(current => [...new Set([...current, ...(selected ?? [])])]),
  })
  const save = useMutation({
    mutationFn: () => SaveGroup({ id: group?.id, name: name.trim(), folders, icon, color }),
    onSuccess: onSaved,
  })
  const busy = picker.isPending || save.isPending
  return <Dialog open onOpenChange={open => { if (!open && !busy) onClose() }}>
    <DialogContent aria-describedby={undefined}>
      <DialogHeader><DialogTitle>{group ? uiText('group_editTitle') : uiText('group_newTitle')}</DialogTitle></DialogHeader>
      <form className="flex min-h-0 flex-1 flex-col gap-4" onSubmit={event => {
        event.preventDefault()
        if (!busy && name.trim()) save.mutate()
      }}>
        <DialogBody className="flex flex-col gap-4">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="new-chat-group-name">{uiText('group_name')}</FieldLabel>
              <Input id="new-chat-group-name" value={name} required maxLength={160} disabled={busy}
                onChange={event => setName(event.target.value)} />
            </Field>
            <IconAppearanceFields icon={icon} color={color} fallback="folder" disabled={busy}
              onIconChange={setIcon} onColorChange={setColor} />
          </FieldGroup>
          <Button type="button" variant="outline" size="sm" className="self-start" disabled={busy || folders.length >= 32}
            onClick={() => picker.mutate()}><Folder />{uiText('group_add')}</Button>
          {folders.length > 0 && <ul className="flex flex-col gap-1">
            {folders.map(folder => <li key={folder} className="flex items-center justify-between gap-2">
              <span className="min-w-0 truncate text-sm" title={folder}>{folder}</span>
              <Button type="button" variant="ghost" size="icon-sm" aria-label={uiText('group_drop', { folder })} disabled={busy}
                onClick={() => setFolders(current => current.filter(value => value !== folder))}><X aria-hidden="true" /></Button>
            </li>)}
          </ul>}
          {picker.isError && <FieldError>{uiText('group_pick')}</FieldError>}
          {save.isError && <FieldError>{groupActionError(save.error)}</FieldError>}
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="outline" disabled={busy} onClick={onClose}>{uiText('list_cancel')}</Button>
          <Button type="submit" disabled={busy || !name.trim()}>{group ? uiText('note_save') : uiText('group_create')}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
}
