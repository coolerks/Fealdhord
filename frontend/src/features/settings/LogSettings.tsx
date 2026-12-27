import { useLocale, useUI } from '@/i18n'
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

const levelOptions = (uiText: ReturnType<typeof useUI>) => [
  { value: 'all', label: uiText('logView_all'), keywords: ['all', '全部'] },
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

function formatFileSize(bytes: number, locale: string): string {
  if (bytes <= 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} KB`
  return `${(bytes / (1024 * 1024)).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MB`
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
  const locale = useLocale()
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
      void notify(uiText('logView_unusable'), cause instanceof Error ? cause.message : undefined, true)
    },
  })

  const openDir = useMutation({
    mutationFn: () => logAPI.OpenDir(),
    onError: () => { void notify(uiText('logView_openError'), undefined, true) },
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
      void notify(uiText('logView_exported', { n: result.count.toLocaleString(locale) }), result.path)
    },
    onError: cause => {
      const detail = cause instanceof Error ? cause.message : uiText('logView_retry')
      void notify(uiText('logView_exportError'), detail, true)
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
    const parsed = new Date(item.date + 'T00:00:00')
    const date = locale === 'zh-Hans' || Number.isNaN(parsed.getTime()) ? item.date : parsed.toLocaleDateString(locale)
    const label = index === 0 ? uiText('logView_today', { date }) : index === 1 ? uiText('logView_yesterday', { date }) : date
    const sizeText = item.hasLog ? formatFileSize(item.size, locale) : uiText('logView_none')
    return {
      value: item.date,
      label,
      description: sizeText,
      keywords: [item.date, label],
    }
  }), [availableDates, locale, uiText])

  return (
    <div className="space-y-6">
      <SettingSection title={uiText('logView_storage')}>
        {storage && storage.state !== 'ready' && (
          <p role="alert" className="text-sm text-destructive">
            {storage.state === 'pending' ? uiText('logView_pending') : uiText('logView_writeError')}
            {uiText('logView_temporary')}
          </p>
        )}
        {storage?.state === 'ready' && storage.hasGap && (
          <p role="status" className="text-sm text-muted-foreground">{uiText('logView_recovered')}</p>
        )}
        <SettingCard>
          <SettingRow>
            <FieldLabel htmlFor="log-retention-days" className="font-normal">{uiText('logView_retention')}</FieldLabel>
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
              <span className="text-xs text-muted-foreground">{uiText('logView_days')}</span>
            </div>
          </SettingRow>
          <SettingRow className="flex-wrap gap-3">
            <div className="min-w-0 flex-1">
              <div className="text-sm">{uiText('logView_folder')}</div>
              <div className="mt-0.5 truncate text-xs text-muted-foreground" title={displayedDir}>
                {displayedDir || uiText('common_loading')}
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
                {uiText('logView_choose')}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={openDir.isPending}
                onClick={() => openDir.mutate()}
                aria-label={uiText('logView_openFolder')}
              >
                <FolderOpen className="size-3.5" aria-hidden="true" />
                {uiText('logView_open')}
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
                  aria-label={uiText('logView_reset')}
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  {uiText('look_reset')}
                </Button>
              )}
            </div>
          </SettingRow>
        </SettingCard>
        {pickDir.isError && <FieldError>{uiText('logView_pickError')}</FieldError>}
      </SettingSection>

      <Tabs value={mode} onValueChange={next => { if (next === 'live' || next === 'history') setMode(next) }} className="block">
        <SettingSection
          title={uiText('logView_title')}
          actions={
            <TabsList
              aria-label={uiText('logView_mode')}
            >
              <TabsTrigger value="live">{uiText('logView_live')}</TabsTrigger>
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
                    label={uiText('logView_level')}
                    className="min-w-28"
                    value={level}
                    options={levelOptions(uiText)}
                    onValueChange={setLevel}
                  />
                  {mode === 'history' && (
                    <>
                      <SearchableSelect
                        id="log-date-filter"
                        label={uiText('logView_date')}
                        className="min-w-44"
                        placeholder={uiText('day_choose')}
                        disabled={dateOptions.length === 0}
                        value={effectiveDate}
                        options={dateOptions}
                        onValueChange={setSelectedDate}
                      />
                      <div className="flex items-center gap-1.5">
                        <Input
                          aria-label={uiText('logView_start')}
                          type="time"
                          className="w-28"
                          value={startTime}
                          aria-invalid={invalidTimeRange || undefined}
                          onChange={event => setStartTime(event.target.value)}
                        />
                        <span className="text-xs text-muted-foreground">{uiText('common_to')}</span>
                        <Input
                          aria-label={uiText('logView_end')}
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
                        {paused ? uiText('logView_resume') : uiText('logView_pause')}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={liveEntries.length === 0}
                        onClick={() => setLiveEntries([])}
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                        {uiText('logView_clear')}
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
                      {exportRange.isPending ? uiText('logView_exporting') : uiText('logView_export')}
                    </Button>
                  )}
                </div>
              </div>

              {invalidTimeRange && (
                <div className="px-3.5 py-2">
                  <FieldError>{uiText('logView_range')}</FieldError>
                </div>
              )}

              {mode === 'history' && historyQuery.isError && (
                <div className="px-3.5 py-2">
                  <FieldError>{historyQuery.error instanceof Error ? historyQuery.error.message : uiText('logView_historyError')}</FieldError>
                </div>
              )}

              <div
                ref={viewportRef}
                role="log"
                aria-label={uiText('logView_backend')}
                aria-live={mode === 'live' && !paused ? 'polite' : 'off'}
                className="h-96 select-text overflow-y-auto bg-muted/20 p-3 font-mono text-xs leading-relaxed"
              >
                {mode === 'history' && historyQuery.isFetching ? (
                  <p className="py-12 text-center font-sans text-[13px] text-muted-foreground">{uiText('logView_loading')}</p>
                ) : displayedEntries.length === 0 ? (
                  <p className="py-12 text-center font-sans text-[13px] text-muted-foreground">
                    {mode === 'live' ? uiText('logView_empty') : uiText('logView_noMatch')}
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
                  {uiText('logView_limit', { shown: displayedEntries.length.toLocaleString(locale), total: historyQuery.data.total.toLocaleString(locale) })}
                </div>
              )}
            </SettingCard>
          </TabsContent>
        </SettingSection>
      </Tabs>
    </div>
  )
}
