import { useUI } from '@/i18n'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { SearchableSelect } from '@/components/ui/searchable-select'
import * as api from '../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/api'
import { SettingCard, SettingRow } from './settings-primitives'

const shellSettingsKey = ['ai-platform', 'shell-settings'] as const
const selectId = 'default-shell'

function saveErrorMessage(uiText: ReturnType<typeof useUI>, error: Error, custom: boolean) {
  const message = String(error)
  if (message.includes('InvalidShellPath')) return uiText('terminal_absolute')
  if (message.includes('ShellUnavailable')) {
    return custom ? uiText('terminal_invalid') : uiText('terminal_gone')
  }
  return uiText('terminal_failed')
}

export function DefaultShellSetting() {
  const uiText = useUI()
  const cache = useQueryClient()
  const settings = useQuery({ queryKey: shellSettingsKey, queryFn: () => api.ShellSettings(), retry: false })
  const [draft, setDraft] = useState<string | null>(null)
  const save = useMutation({
    mutationFn: (selection: { id: string } | { path: string }) =>
      'path' in selection ? api.SaveCustomShell(selection.path) : api.SaveDefaultShell(selection.id),
    onSuccess: async data => {
      await cache.cancelQueries({ queryKey: shellSettingsKey })
      cache.setQueryData(shellSettingsKey, data)
      setDraft(null)
    },
    onError: () => { void settings.refetch() },
  })
  const selected = settings.data?.defaultShell
  const customPath = settings.data?.customPath
  const error = save.error && saveErrorMessage(uiText, save.error, draft !== null)
  const options = (settings.data?.options ?? []).map(option => {
    const isDefault = option.id === 'auto'
    const label = isDefault ? uiText('terminal_auto', { name: option.label }) : option.label
    return {
      value: option.id,
      label: option.path ? label : uiText('terminal_unavailable', { name: label }),
      keywords: [option.label, option.path ?? ''],
      description: option.path,
      disabled: !isDefault && !option.path,
    }
  })
  options.push({
    value: 'custom',
    label: selected === 'custom' && !settings.data?.customAvailable ? uiText('terminal_unavailable', { name: uiText('terminal_custom') }) : uiText('terminal_custom'),
    keywords: [uiText('common_custom'), customPath ?? ''],
    description: customPath,
    disabled: false,
  })

  function closeEditor() {
    if (save.isPending) return
    save.reset()
    setDraft(null)
  }

  return (
    <SettingCard>
      <SettingRow>
        <div className="min-w-0">
          <label htmlFor={selectId} className="text-sm font-medium">{uiText('terminal_title')}</label>
          <p className="text-xs text-muted-foreground">{uiText('terminal_hint')}</p>
          {selected === 'custom' && customPath && <p className="mt-1 break-all font-mono text-xs text-muted-foreground">{customPath}</p>}
        </div>
        {settings.isError ? (
          <Button size="sm" variant="outline" onClick={() => void settings.refetch()}>{uiText('terminal_reload')}</Button>
        ) : (
          <SearchableSelect id={selectId} label={uiText('terminal_title')} className="min-w-40"
            options={options} value={selected ?? ''}
            placeholder={uiText('common_loading')} disabled={!settings.data || save.isPending} alwaysShowSearch announceSelection
            onValueChange={id => {
              if (id === 'custom') {
                save.reset()
                setDraft(customPath ?? '')
              } else if (id !== selected) {
                save.mutate({ id })
              }
            }} />
        )}
      </SettingRow>
      {settings.isError && <SettingRow><FieldError>{uiText('terminal_load')}</FieldError></SettingRow>}
      {error && draft === null && <SettingRow><FieldError>{error}</FieldError></SettingRow>}
      <Dialog open={draft !== null} onOpenChange={open => { if (!open) closeEditor() }}>
        {draft !== null && (
          <DialogContent className="sm:max-w-md" showCloseButton={!save.isPending} onCloseAutoFocus={event => {
            const select = document.getElementById(selectId)
            if (select) {
              event.preventDefault()
              select.focus()
            }
          }}>
            <DialogHeader>
              <DialogTitle>{uiText('terminal_edit')}</DialogTitle>
              <DialogDescription>{uiText('terminal_home')}</DialogDescription>
            </DialogHeader>
            <form className="grid gap-4" onSubmit={event => {
              event.preventDefault()
              if (draft.trim() && !save.isPending) save.mutate({ path: draft })
            }}>
              <Field data-invalid={Boolean(error)}>
                <FieldLabel htmlFor="custom-shell-path">{uiText('terminal_path')}</FieldLabel>
                <Input id="custom-shell-path" value={draft} disabled={save.isPending} aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'custom-shell-error' : undefined} spellCheck={false} autoComplete="off"
                  onChange={event => {
                    setDraft(event.target.value)
                    if (save.isError) save.reset()
                  }} />
                {error && <FieldError id="custom-shell-error">{error}</FieldError>}
              </Field>
              <DialogFooter>
                <Button type="button" variant="outline" disabled={save.isPending} onClick={closeEditor}>{uiText('list_cancel')}</Button>
                <Button type="submit" disabled={!draft.trim() || save.isPending}>{save.isPending ? uiText('proxy_saving') : uiText('note_save')}</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </SettingCard>
  )
}
