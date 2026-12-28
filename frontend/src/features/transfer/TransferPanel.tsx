import { useLocale, useUI } from '@/i18n'
import { webMode } from '@/lib/access'
import { Input } from '@/components/ui/input'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { FieldError } from '@/components/ui/field'
import { SettingCard, SettingRow, SettingSection, StatusBadge } from '@/features/settings/settings-primitives'
import { notify } from '@/lib/notifications'
import { invalidateRSS } from '@/lib/refresh'
import { transferAPI, previewUpload } from '@/lib/transfer-api'
import type { PreviewData } from '@/lib/transfer-api'
import { useWorkspace } from '@/stores/workspace'
import { selectOutline } from './selection'

const pageSize = 200
export function TransferPanel({ mode = 'full' }: { mode?: 'full' | 'import-only' } = {}) {
  const uiText = useUI()
  const locale = useLocale()
  const statuses: Record<string, { label: string; tone: 'active' | 'muted' | 'warning' | 'error' }> = {
    new: { label: uiText('opmlUI_new'), tone: 'active' },
    existing: { label: uiText('opmlUI_existing'), tone: 'muted' },
    duplicate: { label: uiText('opmlUI_duplicate'), tone: 'warning' },
    restore: { label: uiText('common_restore'), tone: 'active' },
    invalid: { label: uiText('opmlUI_invalid'), tone: 'error' },
  }
  const fileInput = useRef<HTMLInputElement>(null)
  const client = useQueryClient()
  const intent = useWorkspace(state => state.transferIntent)
  const [preview, setPreview] = useState<PreviewData | null>(null)
  const [selected, setSelected] = useState(new Set<string>())
  const [page, setPage] = useState(0)
  const [applyExisting, setApplyExisting] = useState(true)
  const [refresh, setRefresh] = useState(true)
  const [busy, setBusy] = useState<'' | 'opmlUI_previewing' | 'backupUI_exporting' | 'opmlUI_saving'>('')
  const [error, setError] = useState('')
  const active = useRef<{ controller: AbortController; token: string; previewID: string; kind: string } | null>(null)
  const alive = useRef(false)
  const previewID = useRef('')

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      active.current?.controller.abort()
      void transferAPI.discard(active.current?.token, previewID.current || active.current?.previewID).catch(() => {})
      active.current = null
    }
  }, [])

  const clearPreview = useCallback(() => {
    if (previewID.current) void transferAPI.discard('', previewID.current).catch(() => {})
    previewID.current = ''
    setPreview(null)
    setSelected(new Set())
    setPage(0)
  }, [])

  const choose = useCallback(async (kind: 'import' | 'export', file?:File) => {
    if(webMode && kind==='import' && !file){fileInput.current?.click();return}
    if (active.current) return
    const operation = { controller: new AbortController(), token: '', previewID: '', kind }
    active.current = operation
    setBusy(kind === 'import' ? 'opmlUI_previewing' : 'backupUI_exporting')
    setError('')
    clearPreview()
    const current = () => alive.current && active.current === operation && !operation.controller.signal.aborted
    try {
      const grant = webMode ? {token:'',cancelled:false} : await transferAPI.choose(kind)
      operation.token = grant.token
      if (!current()) { void transferAPI.discard(grant.token).catch(() => {}); return }
      if (grant.cancelled) return
      if (kind === 'import') {
        const result = file ? await previewUpload(file,operation.controller.signal) : await transferAPI.preview(grant.token, operation.controller.signal)
        if (!current()) { void transferAPI.discard(grant.token, result.preview_id).catch(() => {}); return }
        operation.previewID = result.preview_id
        previewID.current = result.preview_id
        setPreview(result)
        setSelected(new Set(result.items.filter(item => item.status !== 'invalid').map(item => item.key)))
      } else {
        const result = await transferAPI.export(grant.token, operation.controller.signal)
        if (current()) void notify(uiText('opmlUI_exported'), uiText('opmlUI_file', { name: result.name, n: result.bytes.toLocaleString(locale) }))
      }
    } catch (cause) {
      if (current()) setError(cause instanceof Error ? cause.message : uiText('opmlUI_fileError'))
    } finally {
      if (!operation.previewID) void transferAPI.discard(operation.token).catch(() => {})
      if (active.current === operation) {
        active.current = null
        if (alive.current) setBusy('')
      }
    }
  }, [clearPreview, locale, uiText])

  async function confirm() {
    if (active.current || !preview || selected.size === 0) return
    const operation = { controller: new AbortController(), token: '', previewID: preview.preview_id, kind: 'confirm' }
    active.current = operation
    setBusy('opmlUI_saving')
    setError('')
    try {
      const result = await transferAPI.import({
        preview_id: preview.preview_id,
        selected: [...selected],
        apply_existing: applyExisting,
        refresh,
      }, operation.controller.signal)
      invalidateRSS(client)
      if (alive.current && active.current === operation) {
        const report = result.report
        void notify(
          uiText('opmlUI_imported'),
          [
            uiText('opmlUI_report', {
              added: report.feeds_added.toLocaleString(locale),
              reused: report.feeds_reused.toLocaleString(locale),
              restored: report.feeds_restored.toLocaleString(locale),
              categories: report.categories_added.toLocaleString(locale),
              links: report.associations_added.toLocaleString(locale),
            }),
            result.refresh_queued && uiText('opmlUI_queued'),
            result.refresh_error,
          ].filter(Boolean).join(' '),
          Boolean(result.refresh_error),
        )
      }
    } catch (cause) {
      invalidateRSS(client)
      if (alive.current && active.current === operation) {
        setError(cause instanceof Error ? cause.message : uiText('opmlUI_failure'))
      }
    } finally {
      void transferAPI.discard('', operation.previewID).catch(() => {})
      if (active.current === operation) {
        active.current = null
        if (alive.current) {
          setBusy('')
          clearPreview()
        }
      }
    }
  }

  function cancel() {
    const operation = active.current
    operation?.controller.abort()
    active.current = null
    void transferAPI.discard(operation?.token, previewID.current || operation?.previewID).catch(() => {})
    clearPreview()
    setBusy('')
    if (operation?.kind === 'confirm') {
      invalidateRSS(client)
      void notify(uiText('opmlUI_cancelImport'), uiText('opmlUI_checkFeeds'))
    } else if (operation?.kind === 'export') {
      void notify(uiText('opmlUI_cancelExport'), uiText('opmlUI_checkFile'))
    }
  }

  useEffect(() => {
    let current = true
    queueMicrotask(() => {
      if (!current || !intent || useWorkspace.getState().transferIntent !== intent) return
      useWorkspace.setState({ transferIntent: null })
      void choose(intent)
    })
    return () => { current = false }
  }, [intent, choose])

  const total = preview?.items.length ?? 0
  const pages = Math.max(1, Math.ceil(total / pageSize))

  return <SettingSection title={uiText('opmlUI_title')}>
    {webMode && <Input type="file" hidden className="hidden" aria-label={uiText('opmlUI_choose')} ref={fileInput} accept=".xml,.opml" onChange={e=>{
      const file=e.target.files?.[0]
      e.target.value=''
      if(file)void choose('import',file)
    }} />}
    <SettingCard>
      <SettingRow>
        <span className="text-[13px]">{uiText('opmlUI_description')}</span>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" disabled={!!busy} onClick={() => { void choose('import') }}>
            <AnimatedGlyph meaning="upload" />{uiText('menu_import')}
          </Button>
          {mode === 'full' && (
            <Button size="sm" variant="outline" disabled={!!busy} onClick={() => { void choose('export') }}>
              <AnimatedGlyph meaning="download" />{uiText('menu_export')}
            </Button>
          )}
          {(busy || preview) && <Button size="sm" variant="ghost" onClick={cancel}>{uiText('list_cancel')}</Button>}
        </div>
      </SettingRow>
      {busy && <p role="status" className="px-3.5 py-2.5 text-xs text-muted-foreground">{uiText(busy)}</p>}
      {error && <div className="px-3.5 py-2.5"><FieldError>{error}</FieldError></div>}
    </SettingCard>

    {preview && (
      <section aria-label={uiText('opmlUI_preview')} className="mt-3">
        <SettingCard>
          <SettingRow className="bg-muted/25">
            <div className="flex min-w-0 items-center gap-2">
              <h3 className="truncate text-[13px] font-medium">{preview.name}</h3>
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{uiText('opmlUI_selected', { n: selected.size.toLocaleString(locale) })}</span>
            </div>
            <div className="flex items-center gap-1">
              <Button size="xs" variant="ghost" disabled={!!busy}
                onClick={() => setSelected(new Set(preview.items.filter(item => item.status !== 'invalid').map(item => item.key)))}>
                {uiText('menu_selectAll')}
              </Button>
              <Button size="xs" variant="ghost" disabled={!!busy} onClick={() => setSelected(new Set())}>{uiText('opmlUI_none')}</Button>
            </div>
          </SettingRow>
          <ul className="max-h-[42vh] divide-y divide-border overflow-y-auto">
            {preview.items.slice(page * pageSize, (page + 1) * pageSize).map(item => {
              const badge = statuses[item.status] ?? { label: item.status, tone: 'muted' as const }
              return (
                <li key={item.key} className="px-3.5 py-2" style={{ paddingInlineStart: `${14 + Math.min(item.depth, 5) * 14}px` }}>
                  <label className="flex items-center gap-2.5 text-[13px]" data-animated-trigger aria-disabled={!!busy || item.status === 'invalid'}>
                    <Checkbox
                      disabled={!!busy || item.status === 'invalid'}
                      checked={selected.has(item.key)}
                      onCheckedChange={value => setSelected(previous => selectOutline(preview.items, previous, item.key, value === true))}
                    />
                    <AnimatedGlyph meaning={item.kind === 'folder' ? 'folder' : 'radio-tower'} className="size-4 text-muted-foreground [&_svg]:size-4" />
                    <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{item.title || uiText('shell_untitled')}</span>
                    <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
                  </label>
                  {item.reason && <p className="mt-1 pl-6 text-xs text-muted-foreground">{item.reason}</p>}
                </li>
              )
            })}
          </ul>
          {pages > 1 && (
            <SettingRow className="py-2 text-xs text-muted-foreground">
              <span className="tabular-nums">{(page * pageSize + 1).toLocaleString(locale)}–{Math.min(total, (page + 1) * pageSize).toLocaleString(locale)} / {total.toLocaleString(locale)}</span>
              <div className="flex items-center gap-1.5">
                <Button size="xs" variant="outline" disabled={page === 0} onClick={() => setPage(value => value - 1)}>{uiText('common_prev')}</Button>
                <Button size="xs" variant="outline" disabled={page + 1 >= pages} onClick={() => setPage(value => value + 1)}>{uiText('common_next')}</Button>
              </div>
            </SettingRow>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-muted/25 px-3.5 py-3">
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 text-xs">
                <Checkbox disabled={!!busy} checked={applyExisting} onCheckedChange={value => setApplyExisting(value === true)} />
                {uiText('opmlUI_apply')}
              </label>
              <label className="flex items-center gap-2 text-xs">
                <Checkbox disabled={!!busy} checked={refresh} onCheckedChange={value => setRefresh(value === true)} />
                {uiText('opmlUI_refresh')}
              </label>
            </div>
            <Button size="sm" disabled={!!busy || selected.size === 0} onClick={() => { void confirm() }}>{uiText('opmlUI_confirm')}</Button>
          </div>
        </SettingCard>
      </section>
    )}
  </SettingSection>
}
