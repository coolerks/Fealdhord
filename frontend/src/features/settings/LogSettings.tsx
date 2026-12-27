import { useUI } from '@/i18n'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Events } from '@wailsio/runtime'
import { Download, FolderOpen, Pause, Play, RotateCcw, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { notify } from '@/lib/notifications'
import { useWorkspace } from '@/stores/workspace'
import * as logAPI from '../../../bindings/github.com/coolerks/Fealdhord/internal/applog/api'
import type { Entry, StorageStatus } from '../../../bindings/github.com/coolerks/Fealdhord/internal/applog/models'
import { SettingCard, SettingRow, SettingSection } from './settings-primitives'

const logEntryEvent = 'applog:entry'
const logStorageEvent = 'applog:storage'
const defaultLogDirKey = ['app-log', 'default-dir'] as const
const availableDatesKey = ['app-log', 'available-dates'] as const
const maxLiveEntries = 500
const retentionSaveDelayMs = 500

const levelOptions = [
  { value: 'all', label: '所有', keywords: ['all', '全部', '所有'] },
  { value: 'DEBUG', label: 'DEBUG', keywords: ['debug', '调试'] },
  { value: 'INFO', label: 'INFO', keywords: ['info', '信息'] },
  { value: 'WARN', label: 'WARN', keywords: ['warn', 'warning', '警告'] },
  { value: 'ERROR', label: 'ERROR', keywords: ['error', '错误'] },
]

const levelStyles: Record<string, string> = {
  DEBUG: 'bg-muted text-muted-foreground',
  INFO: 'bg-sky-500/12 text-sky-700 dark:text-sky-300',
  WARN: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  ERROR: 'bg-destructive/15 text-destructive',
}

function parseRetentionDays(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null
  const value = Number(raw)
  return Number.isSafeInteger(value) && value >= 1 && value <= 90 ? value : null
}

function formatEntryClock(timestamp: number): string {
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number, len = 2) => String(n).padStart(len, '0')
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${pad(date.getMilliseconds(), 3)}`
}

function formatFileSize(bytes: number): string {
  if (bytes <= 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function formatAttrs(attrs?: Record<string, unknown> | null): string {
  if (!attrs) return ''
  const keys = Object.keys(attrs).sort()
  if (keys.length === 0) return ''
  return keys.map(key => `${key}=${String(attrs[key] ?? '')}`).join(' ')
}

function matchesLevel(entryLevel: string, filter: string): boolean {
  return filter === 'all' || entryLevel.toUpperCase() === filter.toUpperCase()
}

export function LogSettings() {
  const uiText = useUI()
  const client = useQueryClient()
  const preferences = useWorkspace(state => state.preferences)!
  const patch = useWorkspace(state => state.patch)

  const retentionDays = preferences.log_retention_days || 7
  const customDir = preferences.log_dir?.trim() ?? ''

  const [retentionDraft, setRetentionDraft] = useState<string | undefined>(undefined)
  const retentionTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const [mode, setMode] = useState<'live' | 'history'>('live')
  const [level, setLevel] = useState<string>('all')
  const [paused, setPaused] = useState(false)
  const [liveEntries, setLiveEntries] = useState<Entry[]>([])
  const [liveStorage, setLiveStorage] = useState<StorageStatus>()
  const [selectedDate, setSelectedDate] = useState('')
  const [startTime, setStartTime] = useState('00:00')
  const [endTime, setEndTime] = useState('23:59')
  const viewportRef = useRef<HTMLDivElement>(null)

  const defaultDirQuery = useQuery({
    queryKey: defaultLogDirKey,
    queryFn: () => logAPI.DefaultDir(),
    retry: false,
  })
  const storageQuery = useQuery({
    queryKey: ['app-log', 'storage'],
    queryFn: () => logAPI.StorageStatus(),
    retry: false,
  })
  const storage = liveStorage && liveStorage.sequence >= (storageQuery.data?.sequence ?? 0)
    ? liveStorage : storageQuery.data

  const datesQuery = useQuery({
    queryKey: [...availableDatesKey, retentionDays, customDir],
    queryFn: async () => (await logAPI.AvailableDates()) ?? [],
    retry: false,
  })

  const availableDates = useMemo(() => datesQuery.data ?? [], [datesQuery.data])
  const effectiveDate = useMemo(() => {
    if (selectedDate && availableDates.some(item => item.date === selectedDate)) return selectedDate
    return availableDates[0]?.date ?? ''
  }, [availableDates, selectedDate])

  const invalidTimeRange = Boolean(startTime && endTime && endTime < startTime)

  const historyQuery = useQuery({
    queryKey: ['app-log', 'history', effectiveDate, startTime, endTime, level, customDir],
    queryFn: () => logAPI.QueryRange({
      date: effectiveDate,
      startTime,
      endTime,
      level,
      limit: 1000,
    }),
    enabled: mode === 'history' && Boolean(effectiveDate) && !invalidTimeRange,
    retry: false,
  })

  const pickDir = useMutation({
    mutationFn: () => logAPI.PickDir(),
    onSuccess: selected => {
      if (selected) {
        patch({ log_dir: selected })
        void client.invalidateQueries({ queryKey: availableDatesKey })
      }
    },
    onError: cause => {
      void notify('无法使用日志文件夹', cause instanceof Error ? cause.message : undefined, true)
    },
  })

  const openDir = useMutation({
    mutationFn: () => logAPI.OpenDir(),
    onError: () => { void notify('无法打开日志文件夹', undefined, true) },
  })

  const exportRange = useMutation({
    mutationFn: () => logAPI.ExportRange({
      date: effectiveDate,
      startTime,
      endTime,
      level,
      limit: 0,
    }),
    onSuccess: result => {
      if (result.cancelled) return
      void notify(`已导出 ${result.count} 条日志`, result.path)
    },
    onError: cause => {
      const detail = cause instanceof Error ? cause.message : '请重试。'
      void notify('导出日志失败', detail, true)
    },
  })

  useEffect(() => {
    let active = true
    void logAPI.Recent('all').then(items => {
      if (!active || !items) return
      setLiveEntries(current => {
        const byID = new Map([...items, ...current].map(item => [item.id, item]))
        return [...byID.values()].sort((first, second) => first.id - second.id).slice(-maxLiveEntries)
      })
    }).catch(() => {})

    if (typeof Events?.On !== 'function') return () => { active = false }
    let unsubscribe: (() => void) | undefined
    let unsubscribeStorage: (() => void) | undefined
    try {
      unsubscribe = Events.On(logEntryEvent, (event: { data?: Entry | [Entry] }) => {
        if (!active) return
        const payload = Array.isArray(event?.data) ? event.data[0] : event?.data
        if (!payload || typeof payload.id !== 'number') return
        setLiveEntries(prev => {
          if (prev.some(item => item.id === payload.id)) return prev
          const next = [...prev, payload]
          if (payload.id < (prev.at(-1)?.id ?? 0)) next.sort((first, second) => first.id - second.id)
          return next.length > maxLiveEntries ? next.slice(next.length - maxLiveEntries) : next
        })
      })
      unsubscribeStorage = Events.On(logStorageEvent, (event: { data?: StorageStatus | [StorageStatus] }) => {
        const status = Array.isArray(event.data) ? event.data[0] : event.data
        if (!active || !status) return
        setLiveStorage(current => !current || status.sequence > current.sequence ? status : current)
        if (status.state === 'ready') {
          void client.invalidateQueries({ queryKey: availableDatesKey })
          void client.invalidateQueries({ queryKey: ['app-log', 'history'] })
        }
      })
    } catch {
      // 浏览器预览没有桌面事件，仍可使用查询结果。
    }
    return () => {
      active = false
      unsubscribe?.()
      unsubscribeStorage?.()
    }
  }, [client])

  useEffect(() => () => {
    if (retentionTimerRef.current) clearTimeout(retentionTimerRef.current)
  }, [])

  const visibleLiveEntries = useMemo(
    () => liveEntries.filter(item => matchesLevel(item.level, level)),
    [liveEntries, level],
  )

  const displayedEntries = mode === 'live' ? visibleLiveEntries : (historyQuery.data?.entries ?? [])

  useEffect(() => {
    if (mode !== 'live' || paused) return
    const el = viewportRef.current
    if (!el) return
    const selection = window.getSelection()
    if (selection?.rangeCount && !selection.isCollapsed && selection.getRangeAt(0).intersectsNode(el)) return
    el.scrollTop = el.scrollHeight
  }, [mode, paused, visibleLiveEntries])

  function clearRetentionTimer() {
    if (retentionTimerRef.current) {
      clearTimeout(retentionTimerRef.current)
      retentionTimerRef.current = undefined
    }
  }

  function commitRetentionDays(raw: string) {
    clearRetentionTimer()
    const parsed = parseRetentionDays(raw)
    if (parsed === null) return
    setRetentionDraft(undefined)
    if (parsed !== retentionDays) {
      patch({ log_retention_days: parsed })
      void client.invalidateQueries({ queryKey: availableDatesKey })
    }
  }

  const retentionRaw = retentionDraft ?? String(retentionDays)
  const validRetention = parseRetentionDays(retentionRaw) !== null
  const displayedDir = customDir || defaultDirQuery.data || ''

  const dateOptions = useMemo(() => availableDates.map((item, index) => {
    const suffix = index === 0 ? '（今天）' : index === 1 ? '（昨天）' : ''
    const sizeText = item.hasLog ? formatFileSize(item.size) : '无日志'
    return {
      value: item.date,
      label: `${item.date}${suffix}`,
      description: sizeText,
      keywords: [item.date, suffix],
    }
  }), [availableDates])

  return (
    <div className="space-y-6">
      <SettingSection title="日志存储">
        {storage && storage.state !== 'ready' && (
          <p role="alert" className="text-sm text-destructive">
            {storage.state === 'pending' ? '日志存储设置尚未加载。' : '日志无法写入文件夹，请检查目录权限和磁盘空间。'}
            新日志仅在实时视图中暂存。
          </p>
        )}
        {storage?.state === 'ready' && storage.hasGap && (
          <p role="status" className="text-sm text-muted-foreground">日志已恢复写入，本次运行期间的历史记录可能不完整。</p>
        )}
        <SettingCard>
          <SettingRow>
            <FieldLabel htmlFor="log-retention-days" className="font-normal">日志保留天数</FieldLabel>
            <div className="flex items-center gap-2">
              <Input
                id="log-retention-days"
                type="number"
                min={1}
                max={90}
                step={1}
                className="w-24"
                aria-invalid={!validRetention || undefined}
                value={retentionRaw}
                onChange={event => {
                  const next = event.target.value
                  setRetentionDraft(next)
                  clearRetentionTimer()
                  if (parseRetentionDays(next) !== null) {
                    retentionTimerRef.current = setTimeout(() => commitRetentionDays(next), retentionSaveDelayMs)
                  }
                }}
                onBlur={event => commitRetentionDays(event.target.value)}
                onKeyDown={event => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    commitRetentionDays(event.currentTarget.value)
                  }
                }}
              />
              <span className="text-xs text-muted-foreground">天（1–90）</span>
            </div>
          </SettingRow>
          <SettingRow className="flex-wrap gap-3">
            <div className="min-w-0 flex-1">
              <div className="text-sm">日志文件夹</div>
              <div className="mt-0.5 truncate text-xs text-muted-foreground" title={displayedDir}>
                {displayedDir || '正在读取…'}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={pickDir.isPending}
                onClick={() => pickDir.mutate()}
              >
                选择目录
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={openDir.isPending}
                onClick={() => openDir.mutate()}
                aria-label="打开日志文件夹"
              >
                <FolderOpen className="size-3.5" aria-hidden="true" />
                打开
              </Button>
              {customDir && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    patch({ log_dir: '' })
                    void client.invalidateQueries({ queryKey: availableDatesKey })
                  }}
                  aria-label="恢复默认日志文件夹"
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  {uiText('look_reset')}
                </Button>
              )}
            </div>
          </SettingRow>
        </SettingCard>
        {pickDir.isError && <FieldError>无法选择日志文件夹，请重试。</FieldError>}
      </SettingSection>

      <Tabs value={mode} onValueChange={next => { if (next === 'live' || next === 'history') setMode(next) }} className="block">
        <SettingSection
          title="运行日志"
          actions={
            <TabsList
              aria-label="日志查看模式"
            >
              <TabsTrigger value="live">实时</TabsTrigger>
              <TabsTrigger value="history">{uiText('menu_history')}</TabsTrigger>
            </TabsList>
          }
        >
          <TabsContent value={mode}>
            <SettingCard>
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <SearchableSelect
                    id="log-level-filter"
                    label="日志级别"
                    className="min-w-28"
                    value={level}
                    options={levelOptions}
                    onValueChange={setLevel}
                  />
                  {mode === 'history' && (
                    <>
                      <SearchableSelect
                        id="log-date-filter"
                        label="日志日期"
                        className="min-w-44"
                        placeholder={uiText('day_choose')}
                        disabled={dateOptions.length === 0}
                        value={effectiveDate}
                        options={dateOptions}
                        onValueChange={setSelectedDate}
                      />
                      <div className="flex items-center gap-1.5">
                        <Input
                          aria-label="开始时间"
                          type="time"
                          className="w-28"
                          value={startTime}
                          aria-invalid={invalidTimeRange || undefined}
                          onChange={event => setStartTime(event.target.value)}
                        />
                        <span className="text-xs text-muted-foreground">{uiText('common_to')}</span>
                        <Input
                          aria-label="结束时间"
                          type="time"
                          className="w-28"
                          value={endTime}
                          aria-invalid={invalidTimeRange || undefined}
                          onChange={event => setEndTime(event.target.value)}
                        />
                      </div>
                    </>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {mode === 'live' ? (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setPaused(prev => !prev)}
                      >
                        {paused ? <Play className="size-3.5" aria-hidden="true" /> : <Pause className="size-3.5" aria-hidden="true" />}
                        {paused ? '继续滚动' : '暂停滚动'}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={liveEntries.length === 0}
                        onClick={() => setLiveEntries([])}
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                        清空视图
                      </Button>
                    </>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={!effectiveDate || invalidTimeRange || exportRange.isPending}
                      onClick={() => exportRange.mutate()}
                    >
                      <Download className="size-3.5" aria-hidden="true" />
                      {exportRange.isPending ? '导出中…' : '导出日志'}
                    </Button>
                  )}
                </div>
              </div>

              {invalidTimeRange && (
                <div className="px-3.5 py-2">
                  <FieldError>结束时间不能早于开始时间。</FieldError>
                </div>
              )}

              {mode === 'history' && historyQuery.isError && (
                <div className="px-3.5 py-2">
                  <FieldError>{historyQuery.error instanceof Error ? historyQuery.error.message : '读取历史日志失败。'}</FieldError>
                </div>
              )}

              <div
                ref={viewportRef}
                role="log"
                aria-label="后端运行日志"
                aria-live={mode === 'live' && !paused ? 'polite' : 'off'}
                className="h-96 select-text overflow-y-auto bg-muted/20 p-3 font-mono text-xs leading-relaxed"
              >
                {mode === 'history' && historyQuery.isFetching ? (
                  <p className="py-12 text-center font-sans text-[13px] text-muted-foreground">正在加载日志…</p>
                ) : displayedEntries.length === 0 ? (
                  <p className="py-12 text-center font-sans text-[13px] text-muted-foreground">
                    {mode === 'live' ? '暂无运行日志' : '该时间范围内没有匹配的日志'}
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {displayedEntries.map(entry => {
                      const attrsText = formatAttrs(entry.attrs)
                      return (
                        <li key={`${entry.id}-${entry.timestamp}`} className="rounded px-1.5 py-0.5 text-foreground [overflow-wrap:anywhere] hover:bg-muted/50">
                          <span className="tabular-nums text-muted-foreground">{formatEntryClock(entry.timestamp)}</span>{' '}
                          <span className={`inline-block rounded px-1.5 py-0.25 align-baseline text-[10px] font-semibold ${levelStyles[entry.level] ?? levelStyles.INFO}`}>
                            {entry.level}
                          </span>{' '}
                          <span>{entry.message}</span>
                          {attrsText && <> <span className="text-muted-foreground">{attrsText}</span></>}
                          {'\n'}
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>

              {mode === 'history' && historyQuery.data?.truncated && (
                <div className="border-t border-border px-3.5 py-2 text-xs text-muted-foreground">
                  仅展示前 {displayedEntries.length} 条（共 {historyQuery.data.total} 条），点击「导出日志」可导出全部匹配记录。
                </div>
              )}
            </SettingCard>
          </TabsContent>
        </SettingSection>
      </Tabs>
    </div>
  )
}
