import { useUI } from '@/i18n'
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

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  let val = bytes
  let idx = 0
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024
    idx++
  }
  return `${val >= 100 || idx === 0 ? Math.round(val) : val.toFixed(1)} ${units[idx]}`
}

const cleanupTimeOptions = [
  { value: '365', label: '早于 1 年' },
  { value: '180', label: '早于 180 天' },
  { value: '90', label: '早于 90 天' },
  { value: '30', label: '早于 30 天' },
  { value: '0', label: '不限时间' },
  { value: 'custom', label: '自定义天数…' },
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
  const client = useQueryClient()
  const scan = useQuery({
    queryKey: storageScanKey,
    queryFn: async () => {
      const res = await libraryAPI.ScanStorage()
      if (!res.ok || !res.data) throw new Error(res.error?.message || '无法扫描存储占用')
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
      if (!res.ok || !res.data) throw new Error(res.error?.message || '预览失败')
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
    { key: 'media', label: '图片缓存', bytes: mediaBytes, color: 'bg-sky-500' },
    { key: 'db', label: '文章数据库', bytes: coreDbBytes, color: 'bg-emerald-500' },
    { key: 'rebuildable', label: '正文与 AI 缓存', bytes: rebuildableDbBytes, color: 'bg-amber-500' },
  ]

  const cacheRows = [
    {
      key: 'media' as const,
      label: '图片缓存',
      meta: mediaBytes > 0 ? '本地图片' : '空',
      bytes: mediaBytes,
    },
    {
      key: 'reader' as const,
      label: 'Reader 正文缓存',
      meta: data ? `${data.reader_cache_count} 篇` : '',
      bytes: readerBytes,
    },
    {
      key: 'translation' as const,
      label: '译文缓存',
      meta: data ? `${data.translation_cache_count} 条` : '',
      bytes: translationBytes,
    },
    {
      key: 'summary' as const,
      label: '摘要缓存',
      meta: data ? `${data.summary_cache_count} 条` : '',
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
      if (!res.ok) throw new Error(res.error?.message || '清理缓存失败')
      return res.data
    },
    onSuccess: () => {
      setConfirmCleanCache(false)
      setSelectedCaches({ media: false, reader: false, translation: false, summary: false })
      void client.invalidateQueries({ queryKey: storageScanKey })
      void client.invalidateQueries({ queryKey: ['media', 'cache-size'] })
      void notify('所选缓存已清理（文章记录未受影响）')
    },
  })

  const compactMutation = useMutation({
    mutationFn: async () => {
      const res = await libraryAPI.CompactDatabase()
      if (!res.ok || !res.data) throw new Error(res.error?.message || '压缩数据库失败')
      return res.data
    },
    onSuccess: res => {
      void client.invalidateQueries({ queryKey: storageScanKey })
      const saved = Math.max(0, res.before_bytes - res.after_bytes)
      void notify(`数据库已压缩（${formatBytes(res.before_bytes)} → ${formatBytes(res.after_bytes)}${saved > 0 ? `，释放 ${formatBytes(saved)}` : ''}）`)
    },
    onError: error => {
      void notify(error instanceof Error ? error.message : '压缩数据库失败', undefined, true)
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
      if (!res.ok || !res.data) throw new Error(res.error?.message || '清理文章失败')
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
      void notify(`已彻底清理 ${res.deleted} 篇文章（已自动创建一致快照）`)
    },
  })

  const currentPreview = livePreview.data
  const matchCount = currentPreview?.result.count ?? 0
  const sampleTitles = currentPreview?.result.sample_titles ?? []

  return (
    <>
      <SettingSection
        title="存储空间管理"
        actions={
          <div className="flex items-center gap-1.5">
            <Button type="button" size="sm" variant="outline" disabled={scan.isFetching} onClick={() => { void scan.refetch() }}>
              <RefreshCw className={cn('size-3.5', scan.isFetching && 'animate-spin')} />重新扫描
            </Button>
            <Button type="button" size="sm" variant="outline" disabled={compactMutation.isPending} onClick={() => compactMutation.mutate()}>
              <Database className="size-3.5" />{compactMutation.isPending ? '压缩中…' : '压缩数据库'}
            </Button>
          </div>
        }
      >
        <SettingCard>
          {scan.isPending && <SettingRow><span className="text-[13px] text-muted-foreground" role="status">正在扫描本地存储…</span></SettingRow>}
          {scan.isError && <SettingRow><FieldError>无法扫描本地存储占用。</FieldError></SettingRow>}
          {data && (
            <div className="space-y-3 px-3.5 py-3">
              <div className="flex items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-2">
                  <span className="text-lg font-semibold tabular-nums">{formatBytes(totalBytes)}</span>
                  <span className="text-xs text-muted-foreground">
                    活跃 {data.article_count} 篇{data.archived_article_count > 0 ? ` · 已归档 ${data.archived_article_count} 篇` : ''}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground tabular-nums">
                  全文索引约 {formatBytes(data.fts_bytes)}
                </span>
              </div>
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted" role="img" aria-label="存储占用分布">
                {segments.map(seg => {
                  if (totalBytes <= 0 || seg.bytes <= 0) return null
                  const ratio = (seg.bytes / totalBytes) * 100
                  return (
                    <SimpleTooltip key={seg.key} content={`${seg.label}：${formatBytes(seg.bytes)}`}>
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
                {anyCacheSelected ? `已选 ${formatBytes(selectedCacheBytes)} 可重建缓存` : '勾选可重建缓存进行清理，不删除文章'}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!anyCacheSelected || cleanCacheMutation.isPending}
                onClick={() => setConfirmCleanCache(true)}
              >
                {cleanCacheMutation.isPending ? '清理中…' : '清理已选缓存'}
              </Button>
            </SettingRow>
          )}
        </SettingCard>
      </SettingSection>

      <SettingSection title="文章清理">
        {data && (data.time_buckets ?? []).length > 0 && (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {(data.time_buckets ?? []).map(bucket => {
              const target = bucketToPreset(bucket.key)
              const active = isBucketActive(bucket.key, timePreset, customDays)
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
                  <div className="text-muted-foreground">{bucket.label}</div>
                  <div className="mt-0.5 text-[13px] font-semibold tabular-nums">{bucket.count} 篇</div>
                  <div className="text-[11px] text-muted-foreground tabular-nums">{formatBytes(bucket.bytes)}</div>
                </button>
              )
            })}
          </div>
        )}

        <SettingCard>
          <SettingRow>
            <FieldLabel htmlFor="cleanup-time-range" className="font-normal">时间范围</FieldLabel>
            <div className="flex items-center gap-2">
              <SearchableSelect
                id="cleanup-time-range"
                label="时间范围"
                className="w-40"
                value={timePreset}
                options={cleanupTimeOptions}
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
                  <span className="text-xs text-muted-foreground">天</span>
                </div>
              )}
            </div>
          </SettingRow>

          <SettingRow>
            <FieldLabel htmlFor="cleanup-keyword" className="font-normal">关键词筛选</FieldLabel>
            <Input
              id="cleanup-keyword"
              className="w-56"
              placeholder="匹配标题、摘要或正文（可选）"
              value={keyword}
              onChange={event => setKeyword(event.target.value)}
            />
          </SettingRow>

          <SettingRow>
            <FieldLabel htmlFor="cleanup-protect-unread" className="font-normal">保护未读文章</FieldLabel>
            <Switch id="cleanup-protect-unread" checked={protectUnread} onCheckedChange={setProtectUnread} />
          </SettingRow>

          <SettingRow>
            <FieldLabel htmlFor="cleanup-protect-chat" className="font-normal">保护被 AI 会话引用的文章</FieldLabel>
            <Switch id="cleanup-protect-chat" checked={protectChat} onCheckedChange={setProtectChat} />
          </SettingRow>

          <SettingRow className="bg-muted/20">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {livePreview.isFetching ? (
                <span className="text-muted-foreground" role="status">正在计算匹配文章…</span>
              ) : livePreview.isError ? (
                <FieldError>预览失败，请检查筛选条件。</FieldError>
              ) : (
                <span className="text-muted-foreground" role="status">
                  匹配 <span className="font-semibold text-foreground tabular-nums">{matchCount}</span> 篇
                  {matchCount > 0 && `（约 ${formatBytes(currentPreview?.result.estimated_bytes ?? 0)}）`}
                </span>
              )}
              <StatusBadge tone="active" className="gap-1">
                <ShieldCheck className="size-3" />已保护收藏与高亮
              </StatusBadge>
            </div>
            <div className="flex items-center gap-1.5">
              {matchCount > 0 && sampleTitles.length > 0 && (
                <Button type="button" size="sm" variant="outline" onClick={() => setSampleOpen(true)}>
                  <Eye className="size-3.5" />查看名单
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
                {matchCount > 0 ? `清理 ${matchCount} 篇文章` : '清理文章'}
              </Button>
            </div>
          </SettingRow>
        </SettingCard>
      </SettingSection>

      <Dialog open={sampleOpen} onOpenChange={setSampleOpen}>
        <DialogContent aria-describedby={undefined} className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>待清理文章样本（共匹配 {matchCount} 篇）</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <ul className="divide-y divide-border text-xs">
              {sampleTitles.map((title, i) => (
                <li key={i} className="truncate py-2 text-foreground">{title}</li>
              ))}
            </ul>
            {matchCount > sampleTitles.length && (
              <p className="mt-2 text-xs text-muted-foreground">
                仅展示前 {sampleTitles.length} 篇样本，共将清理 {matchCount} 篇文章。
              </p>
            )}
          </DialogBody>
          <DialogFooter>
            <Button type="button" size="sm" variant="outline" onClick={() => setSampleOpen(false)}>{uiText('common_close')}</Button>
            <Button
              type="button"
              size="sm"
              variant="destructive"
              onClick={() => {
                setSampleOpen(false)
                executeCleanupMutation.reset()
                if (currentPreview) setConfirmation(currentPreview)
              }}
            >
              <Trash2 className="size-3.5" />清理 {matchCount} 篇文章
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmCleanCache}
        title="确认清理所选缓存？"
        description="仅清理勾选的可重建缓存，不会删除任何文章、收藏或高亮笔记。清理后建议执行一次压缩数据库以回收磁盘空间。"
        confirmLabel="确认清理"
        busy={cleanCacheMutation.isPending}
        error={cleanCacheMutation.isError ? (cleanCacheMutation.error instanceof Error ? cleanCacheMutation.error.message : '清理失败') : undefined}
        onOpenChange={open => { if (!open && !cleanCacheMutation.isPending) setConfirmCleanCache(false) }}
        onConfirm={() => cleanCacheMutation.mutate()}
      />

      <ConfirmDialog
        open={Boolean(confirmation)}
        title={`确认永久删除 ${confirmation?.result.count ?? 0} 篇文章？`}
        description="清理前将自动创建一致数据库快照。删除后的文章无法恢复，订阅刷新时也不会再重新拉取，关联的 AI 会话将变为只读。"
        confirmLabel={uiText('shell_confirmDelete')}
        destructive
        busy={executeCleanupMutation.isPending}
        error={executeCleanupMutation.isError ? (executeCleanupMutation.error instanceof Error ? executeCleanupMutation.error.message : '清理失败') : undefined}
        onOpenChange={open => { if (!open && !executeCleanupMutation.isPending) setConfirmation(null) }}
        onConfirm={() => { if (confirmation) executeCleanupMutation.mutate(confirmation) }}
      />
    </>
  )
}
