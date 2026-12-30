import { useLocale, useUI } from '@/i18n'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BookOpen, Clock, ExternalLink, RefreshCw, Repeat2, Sparkles, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AnimatedNumber } from '@/components/animated-number'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { notify } from '@/lib/notifications'
import { libraryAPI } from '@/lib/library-api'
import { cacheArticle } from '@/lib/library-query'
import { cn } from '@/lib/utils'
import { useWorkspace } from '@/stores/workspace'
import * as statsAPI from '../../../bindings/github.com/coolerks/Fealdhord/internal/library/service'
import type { ReadingHeatmapDay } from '../../../bindings/github.com/coolerks/Fealdhord/internal/database/models'
import { SettingCard, SettingSection } from './settings-primitives'

export const readingStatsQueryKey = ['reading-stats'] as const

type RangeKey = '7d' | '30d' | '1y' | 'all'
type HeatmapTab = 'duration' | 'articles_read' | 'articles_added' | 'ai_calls'
type DistributionTab = 'categories' | 'feeds' | 'reread' | 'hourly'
type AITab = 'features' | 'models'

export function formatDuration(seconds: number, locale = 'zh-Hans'): string {
  const s = Math.max(0, Math.round(seconds))
  if (locale !== 'zh-Hans') {
    const unit = (value: number, unit: string) => value.toLocaleString(locale, { style: 'unit', unit })
    if (s > 0 && s < 60) return unit(s, 'second')
    const minutes = Math.floor(s / 60)
    if (minutes < 60) return unit(minutes, 'minute')
    const hours = unit(Math.floor(minutes / 60), 'hour')
    return minutes % 60 ? hours + ' ' + unit(minutes % 60, 'minute') : hours
  }
  if (s === 0) return '0 分钟'
  if (s < 60) return `${s} 秒`
  const totalMinutes = Math.floor(s / 60)
  if (totalMinutes < 60) return `${totalMinutes} 分钟`
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return minutes > 0 ? `${hours} 小时 ${minutes} 分` : `${hours} 小时`
}

export function formatCompactNumber(value: number, locale = 'zh-Hans'): string {
  const n = Math.max(0, Math.round(value))
  if (locale !== 'zh-Hans') return n.toLocaleString(locale, { notation: 'compact', maximumFractionDigits: 2 })
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2).replace(/\.?0+$/, '')}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`
  return String(n)
}

function metricValue(day: ReadingHeatmapDay, tab: HeatmapTab): number {
  switch (tab) {
    case 'duration':
      return day.reading_seconds
    case 'articles_read':
      return day.articles_read
    case 'articles_added':
      return day.articles_added
    case 'ai_calls':
      return day.ai_calls
  }
}

function heatLevel(value: number, max: number): 0 | 1 | 2 | 3 | 4 {
  if (value <= 0 || max <= 0) return 0
  const ratio = value / max
  if (ratio <= 0.25) return 1
  if (ratio <= 0.5) return 2
  if (ratio <= 0.75) return 3
  return 4
}

function heatCellStyle(level: 0 | 1 | 2 | 3 | 4): React.CSSProperties {
  switch (level) {
    case 0:
      return { backgroundColor: 'color-mix(in srgb, var(--muted-foreground) 12%, transparent)' }
    case 1:
      return { backgroundColor: 'color-mix(in srgb, var(--primary) 24%, var(--muted))' }
    case 2:
      return { backgroundColor: 'color-mix(in srgb, var(--primary) 46%, var(--muted))' }
    case 3:
      return { backgroundColor: 'color-mix(in srgb, var(--primary) 70%, var(--muted))' }
    case 4:
      return { backgroundColor: 'var(--primary)' }
  }
}

type HeatmapGridCell = ReadingHeatmapDay & { placeholder?: boolean }

function padHeatmapToFullWeeks(days: ReadingHeatmapDay[], minDays = 364): HeatmapGridCell[] {
  if (days.length === 0 || days.length >= minDays) return days
  const last = new Date(`${days[days.length - 1].day_key}T00:00:00`)
  if (Number.isNaN(last.getTime())) return days
  const byKey = new Map(days.map(d => [d.day_key, d]))
  const out: HeatmapGridCell[] = []
  for (let offset = minDays - 1; offset >= 0; offset--) {
    const dt = new Date(last)
    dt.setDate(last.getDate() - offset)
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
    out.push(byKey.get(key) ?? {
      day_key: key,
      reading_seconds: 0,
      articles_read: 0,
      articles_added: 0,
      ai_calls: 0,
      placeholder: true,
    })
  }
  return out
}

function buildHeatmapColumns(days: ReadingHeatmapDay[], locale: string, padTo52Weeks = false) {
  const months = new Intl.DateTimeFormat(locale, { month: 'short' })
  if (days.length === 0) {
    return {
      columns: [] as Array<Array<HeatmapGridCell | null>>,
      monthLabels: [] as Array<{ col: number; label: string }>,
    }
  }
  const normalizedDays: HeatmapGridCell[] = padTo52Weeks ? padHeatmapToFullWeeks(days) : days
  const first = new Date(`${normalizedDays[0].day_key}T00:00:00`)
  const leadingEmpty = Number.isNaN(first.getTime()) ? 0 : first.getDay()
  const padded: Array<HeatmapGridCell | null> = [
    ...Array.from({ length: leadingEmpty }, () => null),
    ...normalizedDays,
  ]
  const columns: Array<Array<HeatmapGridCell | null>> = []
  for (let i = 0; i < padded.length; i += 7) {
    const col = padded.slice(i, i + 7)
    while (col.length < 7) col.push(null)
    columns.push(col)
  }

  const monthLabels: Array<{ col: number; label: string }> = []
  let lastMonth = -1
  columns.forEach((col, colIndex) => {
    const firstValid = col.find((cell): cell is HeatmapGridCell => cell !== null)
    if (!firstValid) return
    const month = Number(firstValid.day_key.slice(5, 7)) - 1
    if (month !== lastMonth && month >= 0 && month < 12) {
      if (monthLabels.length === 0 || colIndex - monthLabels[monthLabels.length - 1].col >= 3) {
        monthLabels.push({ col: colIndex, label: months.format(new Date(2024, month, 1)) })
      }
      lastMonth = month
    }
  })
  return { columns, monthLabels }
}

export function StatsPanel() {
  const uiText = useUI()
  const locale = useLocale()
  const number = (n: number) => n.toLocaleString(locale)
  const duration = (seconds: number) => formatDuration(seconds, locale)
  const compact = (n: number) => formatCompactNumber(n, locale)
  const calendar = useMemo(() => new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }), [locale])
  const dayLabel = (key: string) => calendar.format(new Date(key + 'T00:00:00'))
  const weekday = (day: number) => new Date(2023, 0, 1 + day).toLocaleDateString(locale, { weekday: 'narrow' })
  const featureLabels: Record<string, string> = {
    chat: uiText('distribution_conversation'), translation: uiText('distribution_translation'),
    summary: uiText('reader_articleSummary'), evaluation: uiText('distribution_evaluation'),
  }
  const calls = (value: number) => uiText('statsPanel_times', { n: number(value), count: value })
  const daySummary = (day: Pick<ReadingHeatmapDay, 'reading_seconds' | 'articles_read' | 'articles_added' | 'ai_calls'>) =>
    uiText('statsPanel_day', {
      time: duration(day.reading_seconds), read: number(day.articles_read),
      added: number(day.articles_added), ai: number(day.ai_calls),
    })
  const client = useQueryClient()
  const closeSettings = useWorkspace(state => state.closeSettings)
  const patch = useWorkspace(state => state.patch)
  const [range, setRange] = useState<RangeKey>('30d')
  const [heatmapYear, setHeatmapYear] = useState<string>('recent')
  const [heatmapTab, setHeatmapTab] = useState<HeatmapTab>('duration')
  const [distTab, setDistTab] = useState<DistributionTab>('categories')
  const [aiTab, setAITab] = useState<AITab>('features')
  const [selectedDay, setSelectedDay] = useState<string>('')
  const [focusedDay, setFocusedDay] = useState<string>('')
  const [confirmResetOpen, setConfirmResetOpen] = useState(false)

  const yearNumber = heatmapYear === 'recent' ? 0 : Number(heatmapYear) || 0

  const statsQuery = useQuery({
    queryKey: [...readingStatsQueryKey, range, yearNumber],
    queryFn: async () => {
      const res = await statsAPI.GetReadingStats({ range, heatmap_year: yearNumber })
      if (!res.ok || !res.data) throw new Error(res.error?.message || uiText('statsPanel_load'))
      const data = res.data
      return {
        ...data,
        categories: data.categories ?? [],
        feeds: data.feeds ?? [],
        reread_articles: data.reread_articles ?? [],
        ai: { ...data.ai, by_feature: data.ai.by_feature ?? [], by_model: data.ai.by_model ?? [] },
      }
    },
    staleTime: 15_000,
    retry: false,
  })

  const dayDetailQuery = useQuery({
    queryKey: [...readingStatsQueryKey, 'day', selectedDay],
    queryFn: async () => {
      const res = await statsAPI.GetReadingDayDetail({ day_key: selectedDay })
      if (!res.ok || !res.data) throw new Error(res.error?.message || uiText('statsPanel_detail'))
      return { ...res.data, articles: res.data.articles ?? [] }
    },
    enabled: Boolean(selectedDay),
    staleTime: 15_000,
    retry: false,
  })

  const resetMutation = useMutation({
    mutationFn: async () => {
      const res = await statsAPI.ResetReadingStats()
      if (!res.ok) throw new Error(res.error?.message || uiText('statsPanel_failed'))
    },
    onSuccess: () => {
      setConfirmResetOpen(false)
      setSelectedDay('')
      void client.invalidateQueries({ queryKey: readingStatsQueryKey })
      void notify(uiText('statsPanel_cleared'))
    },
    onError: error => {
      void notify(error instanceof Error ? error.message : uiText('statsPanel_failed'), undefined, true)
    },
  })

  const openArticle = useMutation({ mutationFn: libraryAPI.article })
  const openReadingArticle = (articleId: string) => {
    openArticle.mutate(articleId, {
      onSuccess: article => {
        cacheArticle(client, article)
        patch({ selected_scope: 'all', selected_scope_id: '', selected_article_id: article.id, reader_open: true })
        closeSettings()
      },
      onError: error => { void notify(error.message || uiText('chatMsg_article'), undefined, true) },
    })
  }

  const heatmapScrollRef = useRef<HTMLDivElement>(null)
  const data = statsQuery.data
  const heatmapDays = useMemo(() => data?.heatmap ?? [], [data?.heatmap])
  const { columns, monthLabels } = useMemo(
    () => buildHeatmapColumns(heatmapDays, locale, heatmapYear === 'recent'),
    [heatmapDays, locale, heatmapYear],
  )
  const focusableDay = heatmapDays.some(day => day.day_key === focusedDay)
    ? focusedDay
    : heatmapDays.at(-1)?.day_key
  const moveHeatmapFocus = (event: KeyboardEvent<HTMLButtonElement>, column: number, row: number) => {
    const isReal = (cell: HeatmapGridCell | null | undefined): cell is HeatmapGridCell =>
      Boolean(cell && !cell.placeholder)
    let target: HeatmapGridCell | null | undefined
    switch (event.key) {
      case 'ArrowLeft': target = isReal(columns[column - 1]?.[row]) ? columns[column - 1]?.[row] : undefined; break
      case 'ArrowRight': target = isReal(columns[column + 1]?.[row]) ? columns[column + 1]?.[row] : undefined; break
      case 'ArrowUp': target = isReal(columns[column]?.[row - 1]) ? columns[column]?.[row - 1] : undefined; break
      case 'ArrowDown': target = isReal(columns[column]?.[row + 1]) ? columns[column]?.[row + 1] : undefined; break
      case 'Home': target = event.ctrlKey ? heatmapDays[0] : columns.find(week => isReal(week[row]))?.[row]; break
      case 'End': target = event.ctrlKey ? heatmapDays.at(-1) : [...columns].reverse().find(week => isReal(week[row]))?.[row]; break
      default: return
    }
    event.preventDefault()
    if (target) {
      event.currentTarget.closest('[role="grid"]')
        ?.querySelector<HTMLButtonElement>(`[data-day="${target.day_key}"]`)?.focus()
    }
  }
  const heatmapMax = useMemo(() => {
    let m = 0
    for (const day of heatmapDays) {
      const v = metricValue(day, heatmapTab)
      if (v > m) m = v
    }
    return m
  }, [heatmapDays, heatmapTab])

  const yearOptions = useMemo(() => {
    const list = [{ value: 'recent', label: uiText('statsPanel_weeks') }]
    for (const y of data?.available_years ?? []) {
      list.push({ value: String(y), label: new Date(y, 0, 1).toLocaleDateString(locale, { year: 'numeric' }) })
    }
    return list
  }, [data?.available_years, locale, uiText])

  const lastHeatmapDayKey = heatmapDays.at(-1)?.day_key ?? ''
  useLayoutEffect(() => {
    if (heatmapYear !== 'recent' || statsQuery.isPending || columns.length === 0) return
    const el = heatmapScrollRef.current
    if (!el) return
    el.scrollLeft = el.scrollWidth
  }, [heatmapYear, statsQuery.isPending, columns.length, lastHeatmapDayKey])

  const totalTokens = (data?.ai.input_tokens ?? 0) + (data?.ai.output_tokens ?? 0)
  const maxCategorySeconds = Math.max(1, ...(data?.categories.map(c => c.reading_seconds) ?? [0]))
  const maxFeedSeconds = Math.max(1, ...(data?.feeds.map(f => f.reading_seconds) ?? [0]))
  const maxHourSeconds = Math.max(1, ...(data?.hourly_distribution ?? [0]))
  const maxFeatureCalls = Math.max(1, ...(data?.ai.by_feature.map(f => f.calls) ?? [0]))
  const maxModelWeight = Math.max(
    1,
    ...(data?.ai.by_model.map(m => (m.input_tokens + m.output_tokens) || m.calls) ?? [0]),
  )

  return (
    <div className="space-y-6">
      {/* 顶部时间范围与操作 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ChoiceTabs
          aria-label={uiText('statsPanel_range')}
          value={range}
          onValueChange={next => { if (next) setRange(next as RangeKey) }}
        >
          <TabsTrigger value="7d">{uiText('statsPanel_week')}</TabsTrigger>
          <TabsTrigger value="30d">{uiText('statsPanel_month')}</TabsTrigger>
          <TabsTrigger value="1y">{uiText('statsPanel_year')}</TabsTrigger>
          <TabsTrigger value="all">{uiText('nav_shortAll')}</TabsTrigger>
        </ChoiceTabs>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="tab-row-action"
            disabled={statsQuery.isFetching}
            onClick={() => { void statsQuery.refetch() }}
          >
            <RefreshCw className={cn('size-3.5', statsQuery.isFetching && 'animate-spin')} />{uiText('common_refresh')}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="tab-row-action text-muted-foreground hover:text-destructive"
            onClick={() => setConfirmResetOpen(true)}
          >
            <Trash2 className="size-3.5" />{uiText('statsPanel_reset')}
          </Button>
        </div>
      </div>

      {statsQuery.isError && (
        <SettingCard>
          <div className="flex items-center justify-between gap-3 px-4 py-3 text-xs text-destructive">
            <span>{uiText('statsPanel_load')}</span>
            <Button type="button" size="xs" variant="outline" onClick={() => { void statsQuery.refetch() }}>{uiText('reader_retry')}</Button>
          </div>
        </SettingCard>
      )}

      {/* 核心指标卡 */}
      <div className="grid grid-cols-2 gap-3 @2xl:grid-cols-4">
        <MetricCard
          icon={<Clock className="size-3.5" />}
          label={uiText('statsPanel_total')}
          loading={statsQuery.isPending}
          value={<AnimatedNumber value={data?.overview.total_reading_seconds ?? 0} format={duration} />}
          sub={uiText('statsPanel_average', { time: duration(data?.overview.daily_average_seconds ?? 0) })}
        />
        <MetricCard
          icon={<BookOpen className="size-3.5" />}
          label={uiText('statsPanel_read')}
          loading={statsQuery.isPending}
          value={<AnimatedNumber value={data?.overview.articles_read ?? 0} format={v => uiText('list_count', { total: number(v) })} />}
          sub={uiText('statsPanel_streak', { current: number(data?.overview.current_streak_days ?? 0), best: number(data?.overview.longest_streak_days ?? 0) })}
        />
        <MetricCard
          icon={<Repeat2 className="size-3.5" />}
          label={uiText('statsPanel_rereads')}
          loading={statsQuery.isPending}
          value={<AnimatedNumber value={data?.overview.reread_count ?? 0} format={v => uiText('statsPanel_times', { n: number(v), count: v })} />}
          sub={uiText('statsPanel_revisited', { n: number(data?.overview.reread_articles ?? 0) })}
        />
        <MetricCard
          icon={<Sparkles className="size-3.5" />}
          label={uiText('statsPanel_usage')}
          loading={statsQuery.isPending}
          value={totalTokens > 0
            ? <AnimatedNumber value={totalTokens} format={v => `${compact(v)} tok`} />
            : <AnimatedNumber value={data?.ai.total_calls ?? 0} format={v => uiText('statsPanel_times', { n: number(v), count: v })} />}
          sub={uiText('statsPanel_calls', { calls: number(data?.ai.total_calls ?? 0), tools: number(data?.ai.tool_calls ?? 0) })}
        />
      </div>

      {/* GitHub 风格活跃热力图 */}
      <SettingSection
        title={uiText('statsPanel_heatmap')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <ChoiceTabs
              aria-label={uiText('statsPanel_metric')}
              value={heatmapTab}
              onValueChange={next => { if (next) setHeatmapTab(next as HeatmapTab) }}
            >
              <TabsTrigger value="duration">{uiText('stream_duration')}</TabsTrigger>
              <TabsTrigger value="articles_read">{uiText('statsPanel_articles')}</TabsTrigger>
              <TabsTrigger value="articles_added">{uiText('statsPanel_added')}</TabsTrigger>
              <TabsTrigger value="ai_calls">{uiText('statsPanel_ai')}</TabsTrigger>
            </ChoiceTabs>
            <div className="w-28">
              <SearchableSelect
                label={uiText('statsPanel_mapYear')}
                value={heatmapYear}
                onValueChange={setHeatmapYear}
                options={yearOptions}
              />
            </div>
          </div>
        }
      >
        <SettingCard>
          <div className="space-y-3 p-4">
            {statsQuery.isPending ? (
              <Skeleton className="h-[126px] w-full rounded-lg" />
            ) : (
              <div ref={heatmapScrollRef} className="overflow-x-auto pb-1">
                <div className="inline-flex flex-col gap-1.5">
                  {/* 月份行 */}
                  <div className="relative ml-7 h-4 text-[10px] text-muted-foreground">
                    {monthLabels.map(m => (
                      <span
                        key={`${m.col}-${m.label}`}
                        className="absolute top-0 whitespace-nowrap"
                        style={{ left: `${m.col * 14}px` }}
                      >
                        {m.label}
                      </span>
                    ))}
                  </div>
                  {/* 星期标签 + 网格 */}
                  <div className="flex gap-1.5">
                    <div className="grid w-5 shrink-0 grid-rows-7 gap-[3px] text-[10px] leading-[11px] text-muted-foreground">
                      <span aria-hidden="true" />
                      <span>{weekday(1)}</span>
                      <span aria-hidden="true" />
                      <span>{weekday(3)}</span>
                      <span aria-hidden="true" />
                      <span>{weekday(5)}</span>
                      <span aria-hidden="true" />
                    </div>
                    <div className="grid gap-[3px]" role="grid" aria-label={uiText('statsPanel_grid')} aria-colcount={columns.length}>
                      {Array.from({ length: 7 }, (_, rowIndex) => (
                        <div key={rowIndex} className="flex gap-[3px]" role="row">
                          {columns.map((column, colIndex) => {
                            const cell = column[rowIndex]
                            if (!cell) {
                              return <span key={colIndex} className="size-[11px]" aria-hidden="true" />
                            }
                            if (cell.placeholder) {
                              return (
                                <span
                                  key={cell.day_key}
                                  className="size-[11px] rounded-[2.5px]"
                                  style={heatCellStyle(0)}
                                  aria-hidden="true"
                                />
                              )
                            }
                            const value = metricValue(cell, heatmapTab)
                            const level = heatLevel(value, heatmapMax)
                            const isSelected = selectedDay === cell.day_key
                            const summaryText = [dayLabel(cell.day_key), daySummary(cell)].join(' · ')
                            return (
                              <div key={cell.day_key} role="gridcell" aria-colindex={colIndex + 1} className="flex size-[11px]">
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon-xs"
                                      aria-label={summaryText}
                                      aria-pressed={isSelected}
                                      tabIndex={focusableDay === cell.day_key ? 0 : -1}
                                      data-day={cell.day_key}
                                      onFocus={() => setFocusedDay(cell.day_key)}
                                      onKeyDown={event => moveHeatmapFocus(event, colIndex, rowIndex)}
                                      onClick={() => setSelectedDay(cur => cur === cell.day_key ? '' : cell.day_key)}
                                      style={heatCellStyle(level)}
                                      className={cn(
                                        'size-[11px] min-w-0 rounded-[2.5px] border-0 p-0 transition-transform duration-(--duration-instant) hover:scale-125',
                                        isSelected && 'ring-2 ring-foreground ring-offset-1 ring-offset-background',
                                      )}
                                    />
                                  </TooltipTrigger>
                                  <TooltipContent side="top" className="text-[11px]">
                                    <div className="font-medium">{dayLabel(cell.day_key)}</div>
                                    <div className="opacity-85">
                                      {daySummary(cell)}
                                    </div>
                                  </TooltipContent>
                                </Tooltip>
                              </div>
                            )
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 图例与口轻提示 */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
              <span>{uiText('statsPanel_hint')}</span>
              <div className="flex items-center gap-1" aria-hidden="true">
                <span>{uiText('statsPanel_less')}</span>
                {([0, 1, 2, 3, 4] as const).map(lv => (
                  <span key={lv} className="size-[10px] rounded-[2px]" style={heatCellStyle(lv)} />
                ))}
                <span>{uiText('statsPanel_more')}</span>
              </div>
            </div>

            {/* 点击日期后的单日明细 */}
            {selectedDay && (
              <div className="mt-2 rounded-lg border border-border bg-background/70 p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="text-xs font-medium text-foreground">
                    {dayLabel(selectedDay)}
                    {dayDetailQuery.data && (
                      <span className="ml-2 font-normal text-muted-foreground">
                        {daySummary(dayDetailQuery.data)}
                      </span>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label={uiText('statsPanel_close')}
                    onClick={() => setSelectedDay('')}
                  >
                    <X className="size-3.5" />
                  </Button>
                </div>
                {dayDetailQuery.isPending ? (
                  <div className="space-y-1.5">
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-6 w-4/5" />
                  </div>
                ) : dayDetailQuery.isError ? (
                  <p role="alert" className="text-sm text-destructive">{uiText('statsPanel_detail')}</p>
                ) : (dayDetailQuery.data?.articles.length ?? 0) === 0 ? (
                  <p className="text-xs text-muted-foreground">{uiText('statsPanel_emptyDay')}</p>
                ) : (
                  <ul className="divide-y divide-border/60">
                    {dayDetailQuery.data?.articles.map(item => (
                      <li key={item.article_id} className="flex items-center justify-between gap-3 py-1.5 text-xs">
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          className="group min-w-0 flex-1 justify-start px-0 text-left hover:text-primary"
                          disabled={openArticle.isPending}
                          onClick={() => openReadingArticle(item.article_id)}
                        >
                          <span className="truncate font-medium">{item.title}</span>
                          {item.has_reread && (
                            <span className="shrink-0 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] text-primary">{uiText('statsPanel_again')}</span>
                          )}
                          <ExternalLink className="size-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-70" />
                        </Button>
                        <span className="shrink-0 text-muted-foreground tabular-nums">
                          {item.feed_title ? `${item.feed_title} · ` : ''}{duration(item.reading_seconds)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </SettingCard>
      </SettingSection>

      {/* 阅读分布 */}
      <Tabs value={distTab} onValueChange={next => setDistTab(next as DistributionTab)} className="block">
        <SettingSection
          title={uiText('distribution_title')}
          actions={
            <TabsList
              aria-label={uiText('distribution_by')}
            >
              <TabsTrigger value="categories">{uiText('distribution_category')}</TabsTrigger>
              <TabsTrigger value="feeds">{uiText('distribution_feed')}</TabsTrigger>
              <TabsTrigger value="reread">{uiText('distribution_frequent')}</TabsTrigger>
              <TabsTrigger value="hourly">{uiText('distribution_hour')}</TabsTrigger>
            </TabsList>
          }
        >
          <TabsContent value={distTab}>
            <SettingCard>
              <div className="p-4">
                {statsQuery.isPending ? (
                  <div className="space-y-2.5">
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-6 w-5/6" />
                    <Skeleton className="h-6 w-2/3" />
                  </div>
                ) : distTab === 'categories' ? (
                  (data?.categories.length ?? 0) === 0 ? (
                    <p className="text-xs text-muted-foreground">{uiText('distribution_none')}</p>
                  ) : (
                    <div className="space-y-2.5">
                      {data?.categories.map(cat => (
                        <BarRow
                          key={cat.category_id || '__uncategorized'}
                          label={cat.category_id ? cat.name : uiText('distribution_uncategorized')}
                          dotColor={cat.color || undefined}
                          ratio={cat.reading_seconds / maxCategorySeconds}
                          meta={`${duration(cat.reading_seconds)} · ${uiText('list_count', { total: number(cat.articles_read) })}`}
                        />
                      ))}
                    </div>
                  )
                ) : distTab === 'feeds' ? (
                  (data?.feeds.length ?? 0) === 0 ? (
                    <p className="text-xs text-muted-foreground">{uiText('distribution_noFeed')}</p>
                  ) : (
                    <div className="space-y-2.5">
                      {data?.feeds.map(feed => (
                        <BarRow
                          key={feed.feed_id}
                          label={feed.title}
                          ratio={feed.reading_seconds / maxFeedSeconds}
                          meta={`${duration(feed.reading_seconds)} · ${uiText('list_count', { total: number(feed.articles_read) })}`}
                        />
                      ))}
                    </div>
                  )
                ) : distTab === 'reread' ? (
                  (data?.reread_articles.length ?? 0) === 0 ? (
                    <p className="text-xs text-muted-foreground">{uiText('distribution_noRepeat')}</p>
                  ) : (
                    <ul className="divide-y divide-border/60">
                      {data?.reread_articles.map(item => (
                        <li key={item.article_id} className="flex items-center justify-between gap-3 py-2 text-xs first:pt-0 last:pb-0">
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            className="group min-w-0 flex-1 justify-start px-0 text-left hover:text-primary"
                            disabled={openArticle.isPending}
                            onClick={() => openReadingArticle(item.article_id)}
                          >
                            <span className="truncate font-medium">{item.title}</span>
                            <ExternalLink className="size-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-70" />
                          </Button>
                          <span className="shrink-0 text-muted-foreground tabular-nums">
                            {item.reread_count > 0 ? uiText('distribution_repeat', { n: number(item.reread_count) }) : uiText('distribution_sessions', { n: number(item.read_sessions) })} · {duration(item.reading_seconds)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )
                ) : (
                  <div className="space-y-2">
                    <div className="flex h-28 items-end gap-1" role="img" aria-label={uiText('distribution_hours')}>
                      {(data?.hourly_distribution ?? Array.from({ length: 24 }, () => 0)).map((sec, hour) => {
                        const pct = sec > 0 ? Math.max(6, Math.round((sec / maxHourSeconds) * 100)) : 2
                        return (
                          <Tooltip key={hour}>
                            <TooltipTrigger asChild>
                              <div className="flex h-full flex-1 flex-col items-center justify-end">
                                <div
                                  className="w-full rounded-t-[3px] transition-all duration-(--duration-normal) ease-(--ease-standard)"
                                  style={{
                                    height: `${pct}%`,
                                    backgroundColor: sec > 0
                                      ? 'color-mix(in srgb, var(--primary) 78%, var(--muted))'
                                      : 'color-mix(in srgb, var(--muted-foreground) 15%, transparent)',
                                  }}
                                />
                              </div>
                            </TooltipTrigger>
                            <TooltipContent side="top" className="text-[11px]">
                              {String(hour).padStart(2, '0')}:00–{String(hour).padStart(2, '0')}:59 · {duration(sec)}
                            </TooltipContent>
                          </Tooltip>
                        )
                      })}
                    </div>
                    <div className="flex justify-between text-[10px] text-muted-foreground tabular-nums">
                      <span>00:00</span>
                      <span>06:00</span>
                      <span>12:00</span>
                      <span>18:00</span>
                      <span>23:00</span>
                    </div>
                  </div>
                )}
              </div>
            </SettingCard>
          </TabsContent>
        </SettingSection>
      </Tabs>

      {/* AI 使用情况 */}
      <Tabs value={aiTab} onValueChange={next => setAITab(next as AITab)} className="block">
        <SettingSection
          title={uiText('distribution_ai')}
          actions={
            <TabsList
              aria-label={uiText('distribution_aiBy')}
            >
              <TabsTrigger value="features">{uiText('distribution_feature')}</TabsTrigger>
              <TabsTrigger value="models">{uiText('distribution_model')}</TabsTrigger>
            </TabsList>
          }
        >
          <TabsContent value={aiTab}>
            <SettingCard>
              <div className="divide-y divide-border">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 text-xs text-muted-foreground tabular-nums">
                  <span>{uiText('distribution_input')} <strong className="font-medium text-foreground">{compact(data?.ai.input_tokens ?? 0)}</strong></span>
                  <span>{uiText('distribution_output')} <strong className="font-medium text-foreground">{compact(data?.ai.output_tokens ?? 0)}</strong></span>
                  <span>{uiText('distribution_chat', { n: number(data?.ai.chat_turns ?? 0) })}</span>
                  <span>{uiText('distribution_tools', { n: number(data?.ai.tool_calls ?? 0) })}</span>
                  <span>{uiText('action_translate')} <strong className="font-medium text-foreground">{uiText('shell_articles', {total: number(data?.ai.translation_count ?? 0)})}</strong></span>
                  <span>{uiText('reader_summaryTitle')} <strong className="font-medium text-foreground">{uiText('shell_articles', {total: number(data?.ai.summary_count ?? 0)})}</strong></span>
                  <span>{uiText('distribution_assess', { n: number(data?.ai.evaluation_count ?? 0) })}</span>
                </div>
                <div className="p-4">
                  {statsQuery.isPending ? (
                    <div className="space-y-2.5">
                      <Skeleton className="h-6 w-full" />
                      <Skeleton className="h-6 w-4/5" />
                    </div>
                  ) : aiTab === 'features' ? (
                    (data?.ai.total_calls ?? 0) === 0 ? (
                      <p className="text-xs text-muted-foreground">{uiText('distribution_noAI')}</p>
                    ) : (
                      <div className="space-y-2.5">
                        {data?.ai.by_feature.map(feat => {
                          const tok = feat.input_tokens + feat.output_tokens
                          return (
                            <BarRow
                              key={feat.feature}
                              label={featureLabels[feat.feature] ?? feat.label}
                              ratio={feat.calls / maxFeatureCalls}
                              meta={tok > 0 ? `${calls(feat.calls)} · ${compact(tok)} tok` : calls(feat.calls)}
                            />
                          )
                        })}
                      </div>
                    )
                  ) : (data?.ai.by_model.length ?? 0) === 0 ? (
                    <p className="text-xs text-muted-foreground">{uiText('distribution_noModel')}</p>
                  ) : (
                    <div className="space-y-2.5">
                      {data?.ai.by_model.map(m => {
                        const tok = m.input_tokens + m.output_tokens
                        const weight = tok > 0 ? tok : m.calls
                        return (
                          <BarRow
                            key={m.model}
                            label={m.model}
                            ratio={weight / maxModelWeight}
                            meta={tok > 0 ? `${compact(tok)} tok · ${calls(m.calls)}` : calls(m.calls)}
                          />
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            </SettingCard>
          </TabsContent>
        </SettingSection>
      </Tabs>

      {/* 重置确认弹窗 */}
      <Dialog open={confirmResetOpen} onOpenChange={setConfirmResetOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{uiText('distribution_reset')}</DialogTitle>
            <DialogDescription>
              {uiText('distribution_warning')}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirmResetOpen(false)}>{uiText('list_cancel')}</Button>
            <Button
              type="button"
              variant="destructive"
              disabled={resetMutation.isPending}
              onClick={() => { resetMutation.mutate() }}
            >
              {resetMutation.isPending ? uiText('distribution_resetting') : uiText('distribution_confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function MetricCard({
  icon,
  label,
  value,
  sub,
  loading,
}: {
  icon: React.ReactNode
  label: string
  value: React.ReactNode
  sub: string
  loading: boolean
}) {
  return (
    <div className="rounded-xl border border-border bg-card/50 px-3.5 py-3">
      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        {icon}
        <span>{label}</span>
      </div>
      {loading ? (
        <div className="mt-2 space-y-1.5">
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-3 w-24" />
        </div>
      ) : (
        <>
          <div className="mt-1.5 text-lg font-semibold tracking-tight text-foreground tabular-nums">{value}</div>
          <div className="mt-0.5 truncate text-[11px] text-muted-foreground tabular-nums" title={sub}>{sub}</div>
        </>
      )}
    </div>
  )
}

function BarRow({
  label,
  dotColor,
  ratio,
  meta,
}: {
  label: string
  dotColor?: string
  ratio: number
  meta: string
}) {
  const pct = Math.max(ratio > 0 ? 4 : 0, Math.min(100, Math.round(ratio * 100)))
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="flex min-w-0 items-center gap-1.5 font-medium text-foreground">
          {dotColor && (
            <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: dotColor }} aria-hidden="true" />
          )}
          <span className="truncate">{label}</span>
        </span>
        <span className="shrink-0 text-muted-foreground tabular-nums">{meta}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary/80 transition-[width] duration-(--duration-normal) ease-(--ease-standard)"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
