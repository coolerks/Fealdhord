import { useLocale, useUI } from '@/i18n'
import { webMode } from '@/lib/access'
import { Input } from '@/components/ui/input'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FieldError } from '@/components/ui/field'
import { SettingCard, SettingRow, SettingSection, StatusBadge } from '@/features/settings/settings-primitives'
import { notify } from '@/lib/notifications'
import { invalidateRSS } from '@/lib/refresh'
import { transferAPI, previewUpload } from '@/lib/transfer-api'
import type { PreviewData } from '@/lib/transfer-api'
import { useWorkspace } from '@/stores/workspace'
import { selectOutline } from './selection'

const pageSize = 200
let mountedHostCount = 0

function useOPMLTransfer({ consumeGlobalIntent, toastErrors = false }: { consumeGlobalIntent: boolean; toastErrors?: boolean }) {
  const uiText = useUI()
  const locale = useLocale()
  const fileInput = useRef<HTMLInputElement>(null)
  const client = useQueryClient()
  const intent = useWorkspace(state => state.transferIntent)
  const [preview, setPreview] = useState<PreviewData | null>(null)
  const [selected, setSelected] = useState(new Set<string>())
  const [page, setPage] = useState(0)
  const [applyExisting, setApplyExisting] = useState(true)
  const [refresh, setRefresh] = useState(true)
  const [busy, setBusy] = useState<'' | 'opmlUI_previewing' | 'backupUI_exporting' | 'opmlUI_saving'>('')
  const [parsingFile, setParsingFile] = useState(false)
  const [error, setError] = useState('')
  const [dialogError, setDialogError] = useState('')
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

  const choose = useCallback(async (kind: 'import' | 'export', file?: File) => {
    if (webMode && kind === 'import' && !file) {
      fileInput.current?.click()
      return
    }
    if (active.current) return
    const operation = { controller: new AbortController(), token: '', previewID: '', kind }
    active.current = operation
    setBusy(kind === 'import' ? 'opmlUI_previewing' : 'backupUI_exporting')
    setError('')
    setDialogError('')
    clearPreview()
    const current = () => alive.current && active.current === operation && !operation.controller.signal.aborted
    try {
      const grant = webMode ? { token: '', cancelled: false } : await transferAPI.choose(kind)
      operation.token = grant.token
      if (!current()) {
        void transferAPI.discard(grant.token).catch(() => {})
        return
      }
      if (grant.cancelled) return
      if (kind === 'import') {
        setParsingFile(true)
        const result = file
          ? await previewUpload(file, operation.controller.signal)
          : await transferAPI.preview(grant.token, operation.controller.signal)
        if (!current()) {
          void transferAPI.discard(grant.token, result.preview_id).catch(() => {})
          return
        }
        operation.previewID = result.preview_id
        previewID.current = result.preview_id
        setPreview(result)
        setSelected(new Set(result.items.filter(item => item.status !== 'invalid').map(item => item.key)))
      } else {
        const result = await transferAPI.export(grant.token, operation.controller.signal)
        if (current()) {
          void notify(uiText('opmlUI_exported'), uiText('opmlUI_file', { name: result.name, n: result.bytes.toLocaleString(locale) }))
        }
      }
    } catch (cause) {
      if (current()) {
        const message = cause instanceof Error ? cause.message : uiText('opmlUI_fileError')
        setError(message)
        if (toastErrors) {
          void notify(kind === 'import' ? uiText('menu_import') : uiText('menu_export'), message, true)
        }
      }
    } finally {
      if (!operation.previewID) void transferAPI.discard(operation.token).catch(() => {})
      if (active.current === operation) {
        active.current = null
        if (alive.current) {
          setBusy('')
          setParsingFile(false)
        }
      }
    }
  }, [clearPreview, locale, toastErrors, uiText])

  const confirm = useCallback(async () => {
    if (active.current || !preview || selected.size === 0) return
    const operation = { controller: new AbortController(), token: '', previewID: preview.preview_id, kind: 'confirm' }
    active.current = operation
    setBusy('opmlUI_saving')
    setError('')
    setDialogError('')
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
        const message = cause instanceof Error ? cause.message : uiText('opmlUI_failure')
        setError(message)
        setDialogError(message)
        if (toastErrors) {
          void notify(uiText('menu_import'), message, true)
        }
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
  }, [applyExisting, clearPreview, client, locale, preview, refresh, selected, toastErrors, uiText])

  const cancel = useCallback(() => {
    const operation = active.current
    operation?.controller.abort()
    active.current = null
    void transferAPI.discard(operation?.token, previewID.current || operation?.previewID).catch(() => {})
    clearPreview()
    setBusy('')
    setParsingFile(false)
    setDialogError('')
    if (operation?.kind === 'confirm') {
      invalidateRSS(client)
      void notify(uiText('opmlUI_cancelImport'), uiText('opmlUI_checkFeeds'))
    } else if (operation?.kind === 'export') {
      void notify(uiText('opmlUI_cancelExport'), uiText('opmlUI_checkFile'))
    }
  }, [clearPreview, client, uiText])

  useEffect(() => {
    if (!consumeGlobalIntent) return
    let current = true
    queueMicrotask(() => {
      if (!current || !intent || useWorkspace.getState().transferIntent !== intent) return
      useWorkspace.setState({ transferIntent: null })
      void choose(intent)
    })
    return () => { current = false }
  }, [consumeGlobalIntent, intent, choose])

  const dialogOpen = Boolean(preview || parsingFile)

  const setFileInput = useCallback((node: HTMLInputElement | null) => {
    fileInput.current = node
  }, [])

  return {
    setFileInput,
    preview,
    selected,
    setSelected,
    page,
    setPage,
    applyExisting,
    setApplyExisting,
    refresh,
    setRefresh,
    busy,
    parsingFile,
    error,
    dialogError,
    dialogOpen,
    choose,
    confirm,
    cancel,
  }
}

function OPMLImportDialog({ transfer }: { transfer: Omit<ReturnType<typeof useOPMLTransfer>, 'setFileInput'> }) {
  const uiText = useUI()
  const locale = useLocale()
  const statuses: Record<string, { label: string; tone: 'active' | 'muted' | 'warning' | 'error' }> = {
    new: { label: uiText('opmlUI_new'), tone: 'active' },
    existing: { label: uiText('opmlUI_existing'), tone: 'muted' },
    duplicate: { label: uiText('opmlUI_duplicate'), tone: 'warning' },
    restore: { label: uiText('common_restore'), tone: 'active' },
    invalid: { label: uiText('opmlUI_invalid'), tone: 'error' },
  }
  const { preview, selected, setSelected, page, setPage, applyExisting, setApplyExisting, refresh, setRefresh, busy, parsingFile, dialogOpen, confirm, cancel } = transfer
  const total = preview?.items.length ?? 0
  const pages = Math.max(1, Math.ceil(total / pageSize))

  return (
    <Dialog open={dialogOpen} onOpenChange={open => { if (!open && busy !== 'opmlUI_saving') cancel() }}>
      {dialogOpen && (
        <DialogContent aria-describedby={undefined} className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{uiText('opmlUI_preview')}</DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-3">
            {parsingFile && !preview && (
              <div role="status" className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                <span>{uiText('opmlUI_previewing')}</span>
              </div>
            )}
            {preview && (
              <section aria-label={uiText('opmlUI_preview')}>
                <SettingCard>
                  <SettingRow className="bg-muted/25">
                    <div className="flex min-w-0 items-center gap-2">
                      <h3 className="truncate text-[13px] font-medium">{preview.name}</h3>
                      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                        {uiText('opmlUI_selected', { n: selected.size.toLocaleString(locale) })}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button size="xs" variant="ghost" disabled={!!busy}
                        onClick={() => setSelected(new Set(preview.items.filter(item => item.status !== 'invalid').map(item => item.key)))}>
                        {uiText('menu_selectAll')}
                      </Button>
                      <Button size="xs" variant="ghost" disabled={!!busy} onClick={() => setSelected(new Set())}>
                        {uiText('opmlUI_none')}
                      </Button>
                    </div>
                  </SettingRow>
                  <ul className="max-h-[46vh] divide-y divide-border overflow-y-auto">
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
                      <span className="tabular-nums">
                        {(page * pageSize + 1).toLocaleString(locale)}–{Math.min(total, (page + 1) * pageSize).toLocaleString(locale)} / {total.toLocaleString(locale)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Button size="xs" variant="outline" disabled={page === 0} onClick={() => setPage(value => value - 1)}>
                          {uiText('common_prev')}
                        </Button>
                        <Button size="xs" variant="outline" disabled={page + 1 >= pages} onClick={() => setPage(value => value + 1)}>
                          {uiText('common_next')}
                        </Button>
                      </div>
                    </SettingRow>
                  )}
                </SettingCard>
                <div className="mt-3 flex flex-wrap items-center gap-4 px-0.5">
                  <label className="flex cursor-pointer items-center gap-2 text-xs">
                    <Checkbox disabled={!!busy} checked={applyExisting} onCheckedChange={value => setApplyExisting(value === true)} />
                    {uiText('opmlUI_apply')}
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-xs">
                    <Checkbox disabled={!!busy} checked={refresh} onCheckedChange={value => setRefresh(value === true)} />
                    {uiText('opmlUI_refresh')}
                  </label>
                </div>
              </section>
            )}
          </DialogBody>
          <DialogFooter>
            {busy === 'opmlUI_saving' && (
              <span role="status" className="mr-auto inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" />
                {uiText('opmlUI_saving')}
              </span>
            )}
            <Button type="button" size="sm" variant="outline" onClick={cancel}>
              {uiText('list_cancel')}
            </Button>
            {preview && (
              <Button type="button" size="sm" disabled={!!busy || selected.size === 0} onClick={() => { void confirm() }}>
                {uiText('opmlUI_confirm')}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  )
}

/**
 * 全局 OPML 导入/导出宿主，挂载在 Shell 顶层：
 * 菜单与命令面板触发「导入/导出 OPML」时无需强行打开设置页，导入选完文件后直接在当前界面弹出预览弹窗，导出直接完成并提示通知。
 */
export function OPMLTransferHost() {
  const uiText = useUI()
  useEffect(() => {
    mountedHostCount += 1
    return () => { mountedHostCount = Math.max(0, mountedHostCount - 1) }
  }, [])
  const { setFileInput, ...dialogTransfer } = useOPMLTransfer({ consumeGlobalIntent: true, toastErrors: true })

  return (
    <>
      {webMode && (
        <Input
          type="file"
          hidden
          className="hidden"
          aria-label={uiText('opmlUI_choose')}
          ref={setFileInput}
          accept=".xml,.opml"
          onChange={e => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) void dialogTransfer.choose('import', file)
          }}
        />
      )}
      <OPMLImportDialog transfer={dialogTransfer} />
    </>
  )
}

export function TransferPanel({ mode = 'full' }: { mode?: 'full' | 'import-only' } = {}) {
  const uiText = useUI()
  const { setFileInput, ...dialogTransfer } = useOPMLTransfer({ consumeGlobalIntent: mountedHostCount === 0 })
  const { busy, error, preview, choose, cancel } = dialogTransfer

  return (
    <SettingSection settingId="data:opml" title={uiText('opmlUI_title')}>
      {webMode && (
        <Input
          type="file"
          hidden
          className="hidden"
          aria-label={uiText('opmlUI_choose')}
          ref={setFileInput}
          accept=".xml,.opml"
          onChange={e => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) void choose('import', file)
          }}
        />
      )}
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
      <OPMLImportDialog transfer={dialogTransfer} />
    </SettingSection>
  )
}
