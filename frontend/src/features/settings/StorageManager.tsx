import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Database, HardDrive, RefreshCw, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Progress } from '@/components/ui/progress'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { ConfirmDialog, SettingCard, SettingRow, SettingSection } from './settings-primitives'
import { invalidateRSS } from '@/lib/refresh'
import { notify } from '@/lib/notifications'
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
  { value: '30', label: '早于 30 天' },
  { value: '90', label: '早于 90 天' },
  { value: '180', label: '早于 180 天' },
  { value: '365', label: '早于 1 年' },
  { value: '0', label: '不限时间（配合关键词）' },
  { value: 'custom', label: '自定义天数…' },
]

type CleanupPreview = { request: ArticleCleanupRequest; result: ArticleCleanupPreview }

export function StorageManager() {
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

  // 文章清理状态
  const [timePreset, setTimePreset] = useState('90')
  const [customDays, setCustomDays] = useState('60')
  const [keyword, setKeyword] = useState('')
  const [protectUnread, setProtectUnread] = useState(true)
  const [protectChat, setProtectChat] = useState(true)
  const [preview, setPreview] = useState<CleanupPreview | null>(null)
  const [confirmation, setConfirmation] = useState<CleanupPreview | null>(null)

  const resolvedDays = Number(timePreset === 'custom' ? customDays : timePreset)
  const validTime = Number.isInteger(resolvedDays) && resolvedDays <= 36500 && resolvedDays >= (timePreset === 'custom' ? 1 : 0)
  const cleanupRequest: ArticleCleanupRequest = {
    older_than_days: resolvedDays,
    keyword: keyword.trim(),
    protect_unread: protectUnread,
    protect_chat_referenced: protectChat,
  }
  const currentPreview = validTime && preview && JSON.stringify(preview.request) === JSON.stringify(cleanupRequest) ? preview : null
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
    onSuccess: data => {
      void client.invalidateQueries({ queryKey: storageScanKey })
      const saved = Math.max(0, data.before_bytes - data.after_bytes)
      void notify(`数据库已压缩（${formatBytes(data.before_bytes)} → ${formatBytes(data.after_bytes)}${saved > 0 ? `，释放 ${formatBytes(saved)}` : ''}）`)
    },
    onError: error => {
      void notify(error instanceof Error ? error.message : '压缩数据库失败', undefined, true)
    },
  })

  const previewCleanupMutation = useMutation({
    mutationFn: async (request: ArticleCleanupRequest) => {
      const res = await libraryAPI.PreviewArticleCleanup(request)
      if (!res.ok || !res.data) throw new Error(res.error?.message || '预览失败')
      return { request, result: res.data }
    },
    onSuccess: data => setPreview(data),
  })

  const executeCleanupMutation = useMutation({
    mutationFn: async ({ request, result }: CleanupPreview) => {
      const res = await libraryAPI.ExecuteArticleCleanup({
        ...request,
        preview_token: result.preview_token,
      })
      if (res.error?.code === 'Conflict') {
        setConfirmation(null)
        setPreview(null)
        void notify(res.error.message, undefined, true)
        return
      }
      if (!res.ok || !res.data) throw new Error(res.error?.message || '清理文章失败')
      return res.data
    },
    onSuccess: data => {
      if (!data) return
      setConfirmation(null)
      setPreview(null)
      invalidateRSS(client)
      void client.invalidateQueries({ queryKey: storageScanKey })
      void client.invalidateQueries({ queryKey: ['chat', 'conversations'] })
      void notify(`已彻底清理 ${data.deleted} 篇文章（已自动创建一致快照）`)
    },
  })

  const data = scan.data
  const totalBytes = (data?.database_bytes ?? 0) + (data?.media_cache_bytes ?? 0)
  const pct = (part: number) => (totalBytes > 0 ? Math.min(100, Math.round((part / totalBytes) * 100)) : 0)

  return (
    <>
      <SettingSection
        title="存储空间管理"
        actions={
          <div className="flex items-center gap-1.5">
            <Button type="button" size="sm" variant="outline" disabled={scan.isFetching} onClick={() => { void scan.refetch() }}>
              <RefreshCw className={`size-3.5 ${scan.isFetching ? 'animate-spin' : ''}`} />重新扫描
            </Button>
            <Button type="button" size="sm" variant="outline" disabled={compactMutation.isPending} onClick={() => compactMutation.mutate()}>
              <Database className="size-3.5" />{compactMutation.isPending ? '压缩中…' : '压缩数据库'}
            </Button>
          </div>
        }
      >
        <SettingCard>
          {scan.isPending && <SettingRow><span role="status">正在扫描本地存储…</span></SettingRow>}
          {scan.isError && <SettingRow><FieldError>无法扫描本地存储占用。</FieldError></SettingRow>}
          {data && (
            <>
              <SettingRow>
                <div className="flex items-center gap-2 font-medium">
                  <HardDrive className="size-4 text-muted-foreground" />
                  <span>总计占用（数据库 + 图片缓存）</span>
                </div>
                <span className="font-semibold tabular-nums">{formatBytes(totalBytes)}</span>
              </SettingRow>
              <div className="space-y-2.5 px-4 py-3 text-xs">
                {[
                  { label: '数据库文件（含 WAL）', bytes: data.database_bytes },
                  { label: '全文索引与正文文本估算', bytes: data.fts_bytes },
                  { label: `Reader 正文缓存（${data.reader_cache_count} 篇）`, bytes: data.reader_cache_bytes },
                  { label: `译文缓存（${data.translation_cache_count} 条）`, bytes: data.translation_cache_bytes },
                  { label: `摘要缓存（${data.summary_cache_count} 条）`, bytes: data.summary_cache_bytes },
                  { label: '图片缓存', bytes: data.media_cache_bytes },
                ].map(item => (
                  <div key={item.label} className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">{item.label}</span>
                      <span className="tabular-nums font-medium">{formatBytes(item.bytes)}</span>
                    </div>
                    <Progress value={pct(item.bytes)} className="h-1.5" />
                  </div>
                ))}
              </div>
              {(data.time_buckets ?? []).length > 0 && (
                <div className="border-t border-border/70 px-4 py-3">
                  <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
                    <span>文章时间分布（活跃 {data.article_count} 篇 · 已归档 {data.archived_article_count} 篇）</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                    {(data.time_buckets ?? []).map(bucket => (
                      <div key={bucket.key} className="rounded-lg border border-border/70 bg-muted/25 px-2.5 py-2 text-xs">
                        <div className="text-muted-foreground">{bucket.label}</div>
                        <div className="mt-0.5 font-medium tabular-nums">{bucket.count} 篇</div>
                        <div className="text-[11px] text-muted-foreground tabular-nums">{formatBytes(bucket.bytes)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </SettingCard>

        <SettingCard>
          <div className="space-y-2.5 px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium">清理可重建缓存（不删除文章）</span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!anyCacheSelected || cleanCacheMutation.isPending}
                onClick={() => setConfirmCleanCache(true)}
              >
                立即清理
              </Button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {[
                { key: 'media' as const, label: `图片缓存（${formatBytes(data?.media_cache_bytes ?? 0)}）` },
                { key: 'reader' as const, label: `Reader 正文缓存（${formatBytes(data?.reader_cache_bytes ?? 0)}）` },
                { key: 'translation' as const, label: `译文缓存（${formatBytes(data?.translation_cache_bytes ?? 0)}）` },
                { key: 'summary' as const, label: `摘要缓存（${formatBytes(data?.summary_cache_bytes ?? 0)}）` },
              ].map(item => (
                <label key={item.key} className="flex items-center gap-2 text-xs">
                  <Checkbox
                    checked={selectedCaches[item.key]}
                    onCheckedChange={checked => setSelectedCaches(prev => ({ ...prev, [item.key]: checked === true }))}
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </div>
        </SettingCard>
      </SettingSection>

      <SettingSection title="文章清理">
        <SettingCard>
          <div className="space-y-3 px-4 py-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="cleanup-time-range">时间范围</FieldLabel>
                <SearchableSelect
                  id="cleanup-time-range"
                  label="时间范围"
                  className="w-full"
                  value={timePreset}
                  options={cleanupTimeOptions}
                  onValueChange={val => { setTimePreset(val); setPreview(null) }}
                />
              </Field>
              {timePreset === 'custom' ? (
                <Field>
                  <FieldLabel htmlFor="cleanup-custom-days">早于天数</FieldLabel>
                  <Input
                    id="cleanup-custom-days"
                    type="number"
                    min={1}
                    max={36500}
                    value={customDays}
                    onChange={event => { setCustomDays(event.target.value); setPreview(null) }}
                  />
                </Field>
              ) : (
                <Field>
                  <FieldLabel htmlFor="cleanup-keyword">关键词筛选（可选）</FieldLabel>
                  <Input
                    id="cleanup-keyword"
                    placeholder="匹配标题、摘要或正文…"
                    value={keyword}
                    onChange={event => { setKeyword(event.target.value); setPreview(null) }}
                  />
                </Field>
              )}
            </div>
            {timePreset === 'custom' && (
              <Field>
                <FieldLabel htmlFor="cleanup-keyword-custom">关键词筛选（可选）</FieldLabel>
                <Input
                  id="cleanup-keyword-custom"
                  placeholder="匹配标题、摘要或正文…"
                  value={keyword}
                  onChange={event => { setKeyword(event.target.value); setPreview(null) }}
                />
              </Field>
            )}
            <div className="space-y-2 rounded-lg border border-border/70 bg-muted/25 p-3 text-xs">
              <div className="font-medium text-foreground">永不清理保护</div>
              <p className="text-muted-foreground">已收藏的文章、包含高亮或批注的文章始终受到保护，不会被删除。</p>
              <div className="flex items-center justify-between gap-2 pt-1">
                <FieldLabel htmlFor="cleanup-protect-unread" className="font-normal">保护未读文章</FieldLabel>
                <Switch id="cleanup-protect-unread" checked={protectUnread} onCheckedChange={v => { setProtectUnread(v); setPreview(null) }} />
              </div>
              <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor="cleanup-protect-chat" className="font-normal">保护被 AI 会话引用的文章</FieldLabel>
                <Switch id="cleanup-protect-chat" checked={protectChat} onCheckedChange={v => { setProtectChat(v); setPreview(null) }} />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!validTime || previewCleanupMutation.isPending}
                onClick={() => {
                  setPreview(null)
                  previewCleanupMutation.mutate(cleanupRequest)
                }}
              >
                {previewCleanupMutation.isPending ? '扫描中…' : '预览受影响文章'}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="destructive"
                disabled={!currentPreview?.result.count || previewCleanupMutation.isPending || executeCleanupMutation.isPending}
                onClick={() => {
                  executeCleanupMutation.reset()
                  setConfirmation(currentPreview)
                }}
              >
                <Trash2 className="size-3.5" />清理匹配文章
              </Button>
            </div>
            {previewCleanupMutation.isError && <FieldError>预览失败，请检查筛选条件。</FieldError>}
            {currentPreview && (
              <div role="status" className="space-y-1.5 rounded-lg border border-border bg-muted/35 p-3 text-xs">
                <div className="font-medium">
                  预计永久删除 <span className="tabular-nums text-destructive">{currentPreview.result.count}</span> 篇文章（正文约 {formatBytes(currentPreview.result.estimated_bytes)}）
                </div>
                {(currentPreview.result.sample_titles ?? []).length > 0 && (
                  <ul className="list-disc space-y-0.5 pl-4 text-muted-foreground">
                    {(currentPreview.result.sample_titles ?? []).map((title, i) => <li key={i} className="truncate">{title}</li>)}
                  </ul>
                )}
              </div>
            )}
          </div>
        </SettingCard>
      </SettingSection>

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
        confirmLabel="确认永久删除"
        destructive
        busy={executeCleanupMutation.isPending}
        error={executeCleanupMutation.isError ? (executeCleanupMutation.error instanceof Error ? executeCleanupMutation.error.message : '清理失败') : undefined}
        onOpenChange={open => { if (!open && !executeCleanupMutation.isPending) setConfirmation(null) }}
        onConfirm={() => { if (confirmation) executeCleanupMutation.mutate(confirmation) }}
      />
    </>
  )
}
