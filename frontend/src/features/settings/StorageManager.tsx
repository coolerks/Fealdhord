import { useLocale, useUI } from '@/i18n'
import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Database, Eye, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { FieldError, FieldLabel } from '@/components/ui/field'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { ConfirmDialog, SettingCard, SettingRow, SettingSection, StatusBadge } from './settings-primitives'
import { invalidateRSS } from '@/lib/refresh'
import { notify } from '@/lib/notifications'
import { cn } from '@/lib/utils'
import * as libraryAPI from '../../../bindings/github.com/coolerks/Fealdhord/internal/library/service'
import type { ArticleCleanupPreview } from '../../../bindings/github.com/coolerks/Fealdhord/internal/database/models'
import type { ArticleCleanupRequest } from '../../../bindings/github.com/coolerks/Fealdhord/internal/library/models'

const storageScanKey = ['library', 'storage-scan'] as const

function localizedBytes(bytes: number, locale: string): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  let val = bytes
  let idx = 0
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024
    idx++
  }
  return `${val >= 100 || idx === 0 ? Math.round(val) : val.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ${units[idx]}`
}

const cleanupTimeOptions = (uiText: ReturnType<typeof useUI>) => [
  { value: '365', label: uiText('storageView_year') },
  { value: '180', label: uiText('storageView_older', { n: '180' }) },
  { value: '90', label: uiText('storageView_older', { n: '90' }) },
  { value: '30', label: uiText('storageView_older', { n: '30' }) },
  { value: '0', label: uiText('storageView_any') },
  { value: 'custom', label: uiText('storageView_custom') },
]

function bucketToPreset(key: string): { preset: string; custom?: string } | null {
  switch (key) {
    case 'gt_365d': return { preset: '365' }
    case '90_365d': return { preset: '90' }
    case '30_90d': return { preset: '30' }
    case '7_30d': return { preset: 'custom', custom: '7' }
    case '7d': return { preset: '0' }
    default: return null
  }
}

function isBucketActive(key: string, preset: string, customDays: string): boolean {
  if (key === 'gt_365d') return preset === '365'
  if (key === '90_365d') return preset === '90'
  if (key === '30_90d') return preset === '30'
  if (key === '7_30d') return preset === 'custom' && customDays === '7'
  if (key === '7d') return preset === '0'
  return false
}

type CleanupPreview = { request: ArticleCleanupRequest; result: ArticleCleanupPreview }

export function StorageManager() {
  const uiText = useUI()
  const locale = useLocale()
  const formatBytes = (bytes: number) => localizedBytes(bytes, locale)
  const number = (n: number) => (n ?? 0).toLocaleString(locale)
  const bucketLabels: Record<string, string> = {
    '7d': uiText('storageView_week'),
    '30d': uiText('storageView_rangeDays', { range: '7–30' }),
    '90d': uiText('storageView_rangeDays', { range: '30–90' }),
    '365d': uiText('storageView_rangeYear'),
    older: uiText('storageView_year'),
  }
  const client = useQueryClient()
  const scan = useQuery({
    queryKey: storageScanKey,
    queryFn: async () => {
      const res = await libraryAPI.ScanStorage()
      if (!res.ok || !res.data) throw new Error(res.error?.message || uiText('storageView_scanError'))
      return res.data
    },
    retry: false,
  })

  const [selectedCaches, setSelectedCaches] = useState({
    media: false,
    reader: false,
    translation: false,
    summary: false,
  })
  const [confirmCleanCache, setConfirmCleanCache] = useState(false)

  // 文章清理筛选条件
  const [timePreset, setTimePreset] = useState('365')
  const [customDays, setCustomDays] = useState('60')
  const [keyword, setKeyword] = useState('')
  const [debouncedKeyword, setDebouncedKeyword] = useState('')
  const [protectUnread, setProtectUnread] = useState(true)
  const [protectChat, setProtectChat] = useState(true)
  const [sampleOpen, setSampleOpen] = useState(false)
  const [confirmation, setConfirmation] = useState<CleanupPreview | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedKeyword(keyword.trim()), 300)
    return () => window.clearTimeout(timer)
  }, [keyword])

  const resolvedDays = Number(timePreset === 'custom' ? customDays : timePreset)
  const validTime = Number.isInteger(resolvedDays) && resolvedDays <= 36500 && resolvedDays >= (timePreset === 'custom' ? 1 : 0)
  const cleanupRequest: ArticleCleanupRequest = {
    older_than_days: resolvedDays,
    keyword: debouncedKeyword,
    protect_unread: protectUnread,
    protect_chat_referenced: protectChat,
  }

  const livePreview = useQuery({
    queryKey: ['library', 'cleanup-preview', cleanupRequest],
    queryFn: async () => {
      const res = await libraryAPI.PreviewArticleCleanup(cleanupRequest)
      if (!res.ok || !res.data) throw new Error(res.error?.message || uiText('storageView_previewFailed'))
      return { request: cleanupRequest, result: res.data } satisfies CleanupPreview
    },
    enabled: validTime,
    retry: false,
  })

  const data = scan.data
  const mediaBytes = data?.media_cache_bytes ?? 0
  const readerBytes = data?.reader_cache_bytes ?? 0
  const translationBytes = data?.translation_cache_bytes ?? 0
  const summaryBytes = data?.summary_cache_bytes ?? 0
  const dbBytes = data?.database_bytes ?? 0
  const totalBytes = dbBytes + mediaBytes
  const rebuildableDbBytes = Math.min(dbBytes, readerBytes + translationBytes + summaryBytes)
  const coreDbBytes = Math.max(0, dbBytes - rebuildableDbBytes)

  const segments = [
    { key: 'media', label: uiText('storageView_media'), bytes: mediaBytes, color: 'bg-sky-500' },
    { key: 'db', label: uiText('storageView_db'), bytes: coreDbBytes, color: 'bg-emerald-500' },
    { key: 'rebuildable', label: uiText('storageView_rebuild'), bytes: rebuildableDbBytes, color: 'bg-amber-500' },
  ]

  const cacheRows = [
    {
      key: 'media' as const,
      label: uiText('storageView_media'),
      meta: mediaBytes > 0 ? uiText('storageView_local') : uiText('storageView_empty'),
      bytes: mediaBytes,
    },
    {
      key: 'reader' as const,
      label: uiText('storageView_reader'),
      meta: data ? uiText('storageView_articles', { n: number(data.reader_cache_count) }) : '',
      bytes: readerBytes,
    },
    {
      key: 'translation' as const,
      label: uiText('storageView_translation'),
      meta: data ? uiText('storageView_entries', { n: number(data.translation_cache_count) }) : '',
      bytes: translationBytes,
    },
    {
      key: 'summary' as const,
      label: uiText('storageView_summary'),
      meta: data ? uiText('storageView_entries', { n: number(data.summary_cache_count) }) : '',
      bytes: summaryBytes,
    },
  ]

  const selectedCacheBytes =
    (selectedCaches.media ? mediaBytes : 0) +
    (selectedCaches.reader ? readerBytes : 0) +
    (selectedCaches.translation ? translationBytes : 0) +
    (selectedCaches.summary ? summaryBytes : 0)
  const anyCacheSelected = selectedCaches.media || selectedCaches.reader || selectedCaches.translation || selectedCaches.summary

  const cleanCacheMutation = useMutation({
    mutationFn: async () => {
      const res = await libraryAPI.CleanStorageCaches({
        media_cache: selectedCaches.media,
        reader_cache: selectedCaches.reader,
        translation_cache: selectedCaches.translation,
        summary_cache: selectedCaches.summary,
      })
      if (!res.ok) throw new Error(res.error?.message || uiText('storageView_cacheError'))
      return res.data
    },
    onSuccess: () => {
      setConfirmCleanCache(false)
      setSelectedCaches({ media: false, reader: false, translation: false, summary: false })
      void client.invalidateQueries({ queryKey: storageScanKey })
      void client.invalidateQueries({ queryKey: ['media', 'cache-size'] })
      void notify(uiText('storageView_cacheDone'))
    },
  })

  const compactMutation = useMutation({
    mutationFn: async () => {
      const res = await libraryAPI.CompactDatabase()
      if (!res.ok || !res.data) throw new Error(res.error?.message || uiText('storageView_compactError'))
      return res.data
    },
    onSuccess: res => {
      void client.invalidateQueries({ queryKey: storageScanKey })
      const saved = Math.max(0, res.before_bytes - res.after_bytes)
      const sizes = { before: formatBytes(res.before_bytes), after: formatBytes(res.after_bytes) }
      void notify(saved > 0 ? uiText('storageView_saved', { ...sizes, size: formatBytes(saved) }) : uiText('storageView_compacted', sizes))
    },
    onError: error => {
      void notify(error instanceof Error ? error.message : uiText('storageView_compactError'), undefined, true)
    },
  })

  const executeCleanupMutation = useMutation({
    mutationFn: async ({ request, result }: CleanupPreview) => {
      const res = await libraryAPI.ExecuteArticleCleanup({
        ...request,
        preview_token: result.preview_token,
      })
      if (res.error?.code === 'Conflict') {
        setConfirmation(null)
        void client.invalidateQueries({ queryKey: ['library', 'cleanup-preview'] })
        void notify(res.error.message, undefined, true)
        return
      }
      if (!res.ok || !res.data) throw new Error(res.error?.message || uiText('storageView_articleError'))
      return res.data
    },
    onSuccess: res => {
      if (!res) return
      setConfirmation(null)
      setSampleOpen(false)
      invalidateRSS(client)
      void client.invalidateQueries({ queryKey: storageScanKey })
      void client.invalidateQueries({ queryKey: ['library', 'cleanup-preview'] })
      void client.invalidateQueries({ queryKey: ['chat', 'conversations'] })
      void notify(uiText('storageView_deleted', { n: number(res.deleted) }))
    },
  })

  const currentPreview = validTime && keyword.trim() === debouncedKeyword ? livePreview.data : undefined
  const matchCount = currentPreview?.result.count ?? 0
  const sampleTitles = currentPreview?.result.sample_titles ?? []

  return (
    <>
      <SettingSection
        title={uiText('storageView_title')}
        actions={
          <div className="flex items-center gap-1.5">
            <Button type="button" size="sm" variant="outline" disabled={scan.isFetching} onClick={() => { void scan.refetch() }}>
              <RefreshCw className={cn('size-3.5', scan.isFetching && 'animate-spin')} />{uiText('storageView_rescan')}
            </Button>
            <Button type="button" size="sm" variant="outline" disabled={compactMutation.isPending} onClick={() => compactMutation.mutate()}>
              <Database className="size-3.5" />{compactMutation.isPending ? uiText('storageView_compacting') : uiText('storageView_compact')}
            </Button>
          </div>
        }
      >
        <SettingCard>
          {scan.isPending && <SettingRow><span className="text-[13px] text-muted-foreground" role="status">{uiText('storageView_scanning')}</span></SettingRow>}
          {scan.isError && <SettingRow><FieldError>{uiText('storageView_unavailable')}</FieldError></SettingRow>}
          {data && (
            <div className="space-y-3 px-3.5 py-3">
              <div className="flex items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-2">
                  <span className="text-lg font-semibold tabular-nums">{formatBytes(totalBytes)}</span>
                  <span className="text-xs text-muted-foreground">
                    {uiText('storageView_active', { n: number(data.article_count) })}
                    {data.archived_article_count > 0 && <> · {uiText('storageView_archived', { n: number(data.archived_article_count) })}</>}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {uiText('storageView_index', { size: formatBytes(data.fts_bytes) })}
                </span>
              </div>
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted" role="img" aria-label={uiText('storageView_distribution')}>
                {segments.map(seg => {
                  if (totalBytes <= 0 || seg.bytes <= 0) return null
                  const ratio = (seg.bytes / totalBytes) * 100
                  return (
                    <SimpleTooltip key={seg.key} content={`${seg.label} · ${formatBytes(seg.bytes)}`}>
                      <div
                        className={cn('h-full transition-all first:rounded-l-full last:rounded-r-full', seg.color)}
                        style={{ width: `${ratio}%`, minWidth: '4px' }}
                      />
                    </SimpleTooltip>
                  )
                })}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {segments.map(seg => (
                  <span key={seg.key} className="inline-flex items-center gap-1.5">
                    <span className={cn('size-2 rounded-full', seg.color)} aria-hidden="true" />
                    <span>{seg.label}</span>
                    <span className="font-medium text-foreground tabular-nums">{formatBytes(seg.bytes)}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {data && cacheRows.map(item => {
            const empty = item.bytes <= 0
            return (
              <label
                key={item.key}
                className={cn(
                  'flex items-center justify-between gap-3 px-3.5 py-2.5 text-[13px] transition-colors',
                  empty ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-muted/35',
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Checkbox
                    disabled={empty}
                    checked={!empty && selectedCaches[item.key]}
                    onCheckedChange={checked => setSelectedCaches(prev => ({ ...prev, [item.key]: checked === true }))}
                  />
                  <span>{item.label}</span>
                  {item.meta && <StatusBadge>{item.meta}</StatusBadge>}
                </span>
                <span className="font-medium tabular-nums text-muted-foreground">{formatBytes(item.bytes)}</span>
              </label>
            )
          })}

          {data && (
            <SettingRow className="bg-muted/20">
              <span className="text-xs text-muted-foreground tabular-nums">
                {anyCacheSelected ? uiText('storageView_selected', { size: formatBytes(selectedCacheBytes) }) : uiText('storageView_hint')}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!anyCacheSelected || cleanCacheMutation.isPending}
                onClick={() => setConfirmCleanCache(true)}
              >
                {cleanCacheMutation.isPending ? uiText('storageView_clearing') : uiText('storageView_clear')}
              </Button>
            </SettingRow>
          )}
        </SettingCard>
      </SettingSection>

      <SettingSection title={uiText('storageView_cleanup')}>
        {data && (data.time_buckets ?? []).length > 0 && (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {(data.time_buckets ?? []).map(bucket => {
              const aliases: Record<string, string> = { older: 'gt_365d', '365d': '90_365d', '90d': '30_90d', '30d': '7_30d' }
              const bucketKey = aliases[bucket.key] ?? bucket.key
              const target = bucketToPreset(bucketKey)
              const active = isBucketActive(bucketKey, timePreset, customDays)
              return (
                <button
                  key={bucket.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    if (!target) return
                    setTimePreset(target.preset)
                    if (target.custom) setCustomDays(target.custom)
                  }}
                  className={cn(
                    'rounded-xl border px-3 py-2 text-left text-xs transition-colors',
                    active
                      ? 'border-primary bg-primary/[0.06] ring-1 ring-primary/30'
                      : 'border-border bg-card/50 hover:border-ring/60 hover:bg-muted/30',
                  )}
                >
                  <div className="text-muted-foreground">{bucketLabels[bucket.key] ?? bucket.label}</div>
                  <div className="mt-0.5 text-[13px] font-semibold tabular-nums">{uiText('storageView_articles', { n: number(bucket.count) })}</div>
                  <div className="text-[11px] text-muted-foreground tabular-nums">{formatBytes(bucket.bytes)}</div>
                </button>
              )
            })}
          </div>
        )}

        <SettingCard>
          <SettingRow>
            <FieldLabel htmlFor="cleanup-time-range" className="font-normal">{uiText('storageView_time')}</FieldLabel>
            <div className="flex items-center gap-2">
              <SearchableSelect
                id="cleanup-time-range"
                label={uiText('storageView_time')}
                className="w-40"
                value={timePreset}
                options={cleanupTimeOptions(uiText)}
                onValueChange={setTimePreset}
              />
              {timePreset === 'custom' && (
                <div className="flex items-center gap-1.5">
                  <Input
                    id="cleanup-custom-days"
                    aria-label={uiText('feed_days')}
                    type="number"
                    min={1}
                    max={36500}
                    className="w-20 tabular-nums"
                    value={customDays}
                    onChange={event => setCustomDays(event.target.value)}
                  />
                  <span className="text-xs text-muted-foreground">{uiText('storageView_days')}</span>
                </div>
              )}
            </div>
          </SettingRow>

          <SettingRow>
            <FieldLabel htmlFor="cleanup-keyword" className="font-normal">{uiText('storageView_keyword')}</FieldLabel>
            <Input
              id="cleanup-keyword"
              className="w-56"
              placeholder={uiText('storageView_placeholder')}
              value={keyword}
              onChange={event => setKeyword(event.target.value)}
            />
          </SettingRow>

          <SettingRow>
            <FieldLabel htmlFor="cleanup-protect-unread" className="font-normal">{uiText('storageView_unread')}</FieldLabel>
            <Switch id="cleanup-protect-unread" checked={protectUnread} onCheckedChange={setProtectUnread} />
          </SettingRow>

          <SettingRow>
            <FieldLabel htmlFor="cleanup-protect-chat" className="font-normal">{uiText('storageView_chat')}</FieldLabel>
            <Switch id="cleanup-protect-chat" checked={protectChat} onCheckedChange={setProtectChat} />
          </SettingRow>

          <SettingRow className="bg-muted/20">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {livePreview.isFetching ? (
                <span className="text-muted-foreground" role="status">{uiText('storageView_calculating')}</span>
              ) : livePreview.isError ? (
                <FieldError>{uiText('storageView_checkFilters')}</FieldError>
              ) : (
                <span className="text-muted-foreground" role="status">
                  {uiText('storageView_matches', { n: number(matchCount) })}
                  {matchCount > 0 && uiText('storageView_estimate', { size: formatBytes(currentPreview?.result.estimated_bytes ?? 0) })}
                </span>
              )}
              <StatusBadge tone="active" className="gap-1">
                <ShieldCheck className="size-3" />{uiText('storageView_protected')}
              </StatusBadge>
            </div>
            <div className="flex items-center gap-1.5">
              {matchCount > 0 && sampleTitles.length > 0 && (
                <Button type="button" size="sm" variant="outline" onClick={() => setSampleOpen(true)}>
                  <Eye className="size-3.5" />{uiText('storageView_view')}
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                variant="destructive"
                disabled={!currentPreview || matchCount === 0 || livePreview.isFetching || executeCleanupMutation.isPending}
                onClick={() => {
                  executeCleanupMutation.reset()
                  if (currentPreview) setConfirmation(currentPreview)
                }}
              >
                <Trash2 className="size-3.5" />
                {matchCount > 0 ? uiText('storageView_delete', { n: number(matchCount) }) : uiText('storageView_remove')}
              </Button>
            </div>
          </SettingRow>
        </SettingCard>
      </SettingSection>

      <Dialog open={sampleOpen} onOpenChange={setSampleOpen}>
        <DialogContent aria-describedby={undefined} className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{uiText('storageView_sample', { n: number(matchCount) })}</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <ul className="divide-y divide-border text-xs">
              {sampleTitles.map((title, i) => (
                <li key={i} className="truncate py-2 text-foreground">{title}</li>
              ))}
            </ul>
            {matchCount > sampleTitles.length && (
              <p className="mt-2 text-xs text-muted-foreground">
                {uiText('storageView_sampleInfo', { shown: number(sampleTitles.length), total: number(matchCount) })}
              </p>
            )}
          </DialogBody>
          <DialogFooter>
            <Button type="button" size="sm" variant="outline" onClick={() => setSampleOpen(false)}>{uiText('common_close')}</Button>
            <Button
              type="button"
              size="sm"
              variant="destructive"
              disabled={!currentPreview || !matchCount || livePreview.isFetching}
              onClick={() => {
                setSampleOpen(false)
                executeCleanupMutation.reset()
                if (currentPreview) setConfirmation(currentPreview)
              }}
            >
              <Trash2 className="size-3.5" />{uiText('storageView_delete', { n: number(matchCount) })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmCleanCache}
        title={uiText('storageView_confirmCache')}
        description={uiText('storageView_cacheWarning')}
        confirmLabel={uiText('storageView_confirm')}
        busy={cleanCacheMutation.isPending}
        error={cleanCacheMutation.isError ? (cleanCacheMutation.error instanceof Error ? cleanCacheMutation.error.message : uiText('storageView_failed')) : undefined}
        onOpenChange={open => { if (!open && !cleanCacheMutation.isPending) setConfirmCleanCache(false) }}
        onConfirm={() => cleanCacheMutation.mutate()}
      />

      <ConfirmDialog
        open={Boolean(confirmation)}
        title={uiText('storageView_confirmDelete', { n: number(confirmation?.result.count ?? 0) })}
        description={uiText('storageView_warning')}
        confirmLabel={uiText('shell_confirmDelete')}
        destructive
        busy={executeCleanupMutation.isPending}
        error={executeCleanupMutation.isError ? (executeCleanupMutation.error instanceof Error ? executeCleanupMutation.error.message : uiText('storageView_failed')) : undefined}
        onOpenChange={open => { if (!open && !executeCleanupMutation.isPending) setConfirmation(null) }}
        onConfirm={() => { if (confirmation) executeCleanupMutation.mutate(confirmation) }}
      />
    </>
  )
}
