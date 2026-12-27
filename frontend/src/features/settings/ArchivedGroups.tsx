import { useUI } from '@/i18n'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'
import { archivedGroupsKey, GroupIcon, groupActionError, groupHistoryKey, groupKey } from '@/features/chat/ConversationGroups'
import { globalConversationsKey } from '@/features/chat/ConversationMenu'
import { ConfirmDialog, SettingCard, SettingRow, SettingSection } from './settings-primitives'
import * as api from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/api'
import type { Group } from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/models'

export function ArchivedGroups() {
  const uiText = useUI()
  const cache = useQueryClient()
  const [deleting, setDeleting] = useState<Group | null>(null)
  const archived = useQuery({ queryKey: archivedGroupsKey, queryFn: () => api.ArchivedGroups(), retry: false })
  const change = useMutation({
    mutationFn: ({ id, remove }: { id: string; remove: boolean }) =>
      remove ? api.DeleteGroup(id, true) : api.SetGroupArchived(id, false),
    onSuccess: async () => {
      setDeleting(null)
      await Promise.all([
        cache.invalidateQueries({ queryKey: archivedGroupsKey }),
        cache.invalidateQueries({ queryKey: groupKey }),
        cache.invalidateQueries({ queryKey: groupHistoryKey }),
        cache.invalidateQueries({ queryKey: globalConversationsKey }),
      ])
    },
  })
  const items = archived.data ?? []
  const busy = change.isPending || archived.isFetching
  const error = change.isError ? groupActionError(change.error) : undefined

  return <SettingSection title={uiText('archiveTab_groups')} actions={archived.isError && <Button size="sm" variant="outline"
    onClick={() => void archived.refetch()}>{uiText('reader_retry')}</Button>}>
    <SettingCard>
      {archived.isPending && <SettingRow><span role="status">{uiText('common_loading')}</span></SettingRow>}
      {archived.isError && <SettingRow><FieldError>{uiText('archiveTab_groupsFailed')}</FieldError></SettingRow>}
      {archived.isSuccess && items.length === 0 && <SettingRow><span className="text-muted-foreground">{uiText('archiveTab_noGroups')}</span></SettingRow>}
      {items.map(item => <SettingRow key={item.id}>
        <GroupIcon group={item} />
        <span className="min-w-0 flex-1 truncate" title={item.name}>{item.name}</span>
        <div className="flex gap-1">
          <Button size="sm" variant="ghost" aria-label={uiText('archiveTab_restoreGroup', { name: item.name })} disabled={busy}
            onClick={() => change.mutate({ id: item.id, remove: false })}>{uiText('common_restore')}</Button>
          <Button size="sm" variant="ghost" aria-label={uiText('archiveTab_deleteGroup', { name: item.name })} disabled={busy}
            onClick={() => { change.reset(); setDeleting(item) }}>{uiText('common_delete')}</Button>
        </div>
      </SettingRow>)}
    </SettingCard>
    {error && !deleting && <FieldError>{error}</FieldError>}
    {deleting && <ConfirmDialog open title={uiText('conversation_delete', { name: deleting.name })}
      description={uiText('group_keep')}
      confirmLabel={uiText('archiveTab_delete')} busy={change.isPending} error={error}
      onOpenChange={open => { if (!open) setDeleting(null) }}
      onConfirm={() => change.mutate({ id: deleting.id, remove: true })} />}
  </SettingSection>
}
