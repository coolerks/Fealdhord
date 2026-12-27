import { useUI } from '@/i18n'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { useMemo, useState } from 'react'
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

const MONTH_LABELS = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds))
  if (s === 0) return '0 分钟'
  if (s < 60) return `${s} 秒`
  const totalMinutes = Math.floor(s / 60)
  if (totalMinutes < 60) return `${totalMinutes} 分钟`
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return minutes > 0 ? `${hours} 小时 ${minutes} 分` : `${hours} 小时`
}

export function formatCompactNumber(value: number): string {
  const n = Math.max(0, Math.round(value))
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

function buildHeatmapColumns(days: ReadingHeatmapDay[]) {
  if (days.length === 0) return { columns: [] as Array<Array<ReadingHeatmapDay | null>>, monthLabels: [] as Array<{ col: number; label: string }> }
  const first = new Date(`${days[0].day_key}T00:00:00`)
  const leadingEmpty = Number.isNaN(first.getTime()) ? 0 : first.getDay()
  const padded: Array<ReadingHeatmapDay | null> = [
    ...Array.from({ length: leadingEmpty }, () => null),
    ...days,
  ]
  const columns: Array<Array<ReadingHeatmapDay | null>> = []
  for (let i = 0; i < padded.length; i += 7) {
    const col = padded.slice(i, i + 7)
    while (col.length < 7) col.push(null)
    columns.push(col)
  }

  const monthLabels: Array<{ col: number; label: string }> = []
  let lastMonth = -1
  columns.forEach((col, colIndex) => {
    const firstValid = col.find((cell): cell is ReadingHeatmapDay => cell !== null)
    if (!firstValid) return
    const month = Number(firstValid.day_key.slice(5, 7)) - 1
    if (month !== lastMonth && month >= 0 && month < 12) {
      if (monthLabels.length === 0 || colIndex - monthLabels[monthLabels.length - 1].col >= 3) {
        monthLabels.push({ col: colIndex, label: MONTH_LABELS[month] })
      }
      lastMonth = month
    }
  })
  return { columns, monthLabels }
}

export function StatsPanel() {
  const uiText = useUI()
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
      if (!res.ok || !res.data) throw new Error(res.error?.message || '无法加载统计数据')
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
      if (!res.ok || !res.data) throw new Error(res.error?.message || '无法加载单日明细')
      return { ...res.data, articles: res.data.articles ?? [] }
    },
    enabled: Boolean(selectedDay),
    staleTime: 15_000,
    retry: false,
  })

  const resetMutation = useMutation({
    mutationFn: async () => {
      const res = await statsAPI.ResetReadingStats()
      if (!res.ok) throw new Error(res.error?.message || '重置失败')
    },
    onSuccess: () => {
      setConfirmResetOpen(false)
      setSelectedDay('')
      void client.invalidateQueries({ queryKey: readingStatsQueryKey })
      void notify('已清空阅读时长与重读统计')
    },
    onError: error => {
      void notify(error instanceof Error ? error.message : '重置失败', undefined, true)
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
      onError: error => { void notify(error.message || '无法打开文章', undefined, true) },
    })
  }

  const data = statsQuery.data
  const heatmapDays = useMemo(() => data?.heatmap ?? [], [data?.heatmap])
  const { columns, monthLabels } = useMemo(() => buildHeatmapColumns(heatmapDays), [heatmapDays])
  const focusableDay = heatmapDays.some(day => day.day_key === focusedDay)
    ? focusedDay
    : heatmapDays.at(-1)?.day_key
  const moveHeatmapFocus = (event: KeyboardEvent<HTMLButtonElement>, column: number, row: number) => {
    let target: ReadingHeatmapDay | null | undefined
    switch (event.key) {
      case 'ArrowLeft': target = columns[column - 1]?.[row]; break
      case 'ArrowRight': target = columns[column + 1]?.[row]; break
      case 'ArrowUp': target = columns[column]?.[row - 1]; break
      case 'ArrowDown': target = columns[column]?.[row + 1]; break
      case 'Home': target = event.ctrlKey ? heatmapDays[0] : columns.find(week => week[row])?.[row]; break
      case 'End': target = event.ctrlKey ? heatmapDays.at(-1) : [...columns].reverse().find(week => week[row])?.[row]; break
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
    const list = [{ value: 'recent', label: '近 52 周' }]
    for (const y of data?.available_years ?? []) {
      list.push({ value: String(y), label: `${y} 年` })
    }
    return list
  }, [data?.available_years])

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
          aria-label="统计时间范围"
          value={range}
          onValueChange={next => { if (next) setRange(next as RangeKey) }}
        >
          <TabsTrigger value="7d">近 7 天</TabsTrigger>
          <TabsTrigger value="30d">近 30 天</TabsTrigger>
          <TabsTrigger value="1y">近一年</TabsTrigger>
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
            <Trash2 className="size-3.5" />重置
          </Button>
        </div>
      </div>

      {statsQuery.isError && (
        <SettingCard>
          <div className="flex items-center justify-between gap-3 px-4 py-3 text-xs text-destructive">
            <span>{statsQuery.error instanceof Error ? statsQuery.error.message : '无法加载统计数据'}</span>
            <Button type="button" size="xs" variant="outline" onClick={() => { void statsQuery.refetch() }}>{uiText('reader_retry')}</Button>
          </div>
        </SettingCard>
      )}

      {/* 核心指标卡 */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <MetricCard
          icon={<Clock className="size-3.5" />}
          label="总阅读时长"
          loading={statsQuery.isPending}
          value={<AnimatedNumber value={data?.overview.total_reading_seconds ?? 0} format={formatDuration} />}
          sub={`日均 ${formatDuration(data?.overview.daily_average_seconds ?? 0)}`}
        />
        <MetricCard
          icon={<BookOpen className="size-3.5" />}
          label="有效阅读文章"
          loading={statsQuery.isPending}
          value={<AnimatedNumber value={data?.overview.articles_read ?? 0} format={v => `${v} 篇`} />}
          sub={`连续 ${data?.overview.current_streak_days ?? 0} 天 · 最长 ${data?.overview.longest_streak_days ?? 0} 天`}
        />
        <MetricCard
          icon={<Repeat2 className="size-3.5" />}
          label="重复阅读"
          loading={statsQuery.isPending}
          value={<AnimatedNumber value={data?.overview.reread_count ?? 0} format={v => `${v} 次`} />}
          sub={`${data?.overview.reread_articles ?? 0} 篇文章被回看`}
        />
        <MetricCard
          icon={<Sparkles className="size-3.5" />}
          label="AI 用量"
          loading={statsQuery.isPending}
          value={totalTokens > 0
            ? <AnimatedNumber value={totalTokens} format={v => `${formatCompactNumber(v)} tok`} />
            : <AnimatedNumber value={data?.ai.total_calls ?? 0} format={v => `${v} 次`} />}
          sub={`${data?.ai.total_calls ?? 0} 次调用 · ${data?.ai.tool_calls ?? 0} 次工具`}
        />
      </div>

      {/* GitHub 风格活跃热力图 */}
      <SettingSection
        title="活跃热力图"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <ChoiceTabs
              aria-label="热力图统计指标"
              value={heatmapTab}
              onValueChange={next => { if (next) setHeatmapTab(next as HeatmapTab) }}
            >
              <TabsTrigger value="duration">{uiText('stream_duration')}</TabsTrigger>
              <TabsTrigger value="articles_read">阅读文章</TabsTrigger>
              <TabsTrigger value="articles_added">新增文章</TabsTrigger>
              <TabsTrigger value="ai_calls">AI 使用</TabsTrigger>
            </ChoiceTabs>
            <div className="w-28">
              <SearchableSelect
                label="热力图年份"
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
              <div className="overflow-x-auto pb-1">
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
                      <span>一</span>
                      <span aria-hidden="true" />
                      <span>三</span>
                      <span aria-hidden="true" />
                      <span>五</span>
                      <span aria-hidden="true" />
                    </div>
                    <div className="grid gap-[3px]" role="grid" aria-label="每日统计热力图" aria-colcount={columns.length}>
                      {Array.from({ length: 7 }, (_, rowIndex) => (
                        <div key={rowIndex} className="flex gap-[3px]" role="row">
                          {columns.map((column, colIndex) => {
                            const cell = column[rowIndex]
                            if (!cell) {
                              return <span key={colIndex} className="size-[11px]" aria-hidden="true" />
                            }
                            const value = metricValue(cell, heatmapTab)
                            const level = heatLevel(value, heatmapMax)
                            const isSelected = selectedDay === cell.day_key
                            const summaryText = `${cell.day_key}：阅读 ${formatDuration(cell.reading_seconds)}，读过 ${cell.articles_read} 篇，新增 ${cell.articles_added} 篇，AI ${cell.ai_calls} 次`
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
                                    <div className="font-medium">{cell.day_key}</div>
                                    <div className="opacity-85">
                                      阅读 {formatDuration(cell.reading_seconds)} · {cell.articles_read} 篇 · 新增 {cell.articles_added} 篇 · AI {cell.ai_calls} 次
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
              <span>仅计入阅读器前台活跃且单次 ≥ 15 秒的阅读；点击日期查看当天明细</span>
              <div className="flex items-center gap-1" aria-hidden="true">
                <span>少</span>
                {([0, 1, 2, 3, 4] as const).map(lv => (
                  <span key={lv} className="size-[10px] rounded-[2px]" style={heatCellStyle(lv)} />
                ))}
                <span>多</span>
              </div>
            </div>

            {/* 点击日期后的单日明细 */}
            {selectedDay && (
              <div className="mt-2 rounded-lg border border-border bg-background/70 p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="text-xs font-medium text-foreground">
                    {selectedDay}
                    {dayDetailQuery.data && (
                      <span className="ml-2 font-normal text-muted-foreground">
                        阅读 {formatDuration(dayDetailQuery.data.reading_seconds)} · {dayDetailQuery.data.articles_read} 篇 · 新增 {dayDetailQuery.data.articles_added} 篇 · AI {dayDetailQuery.data.ai_calls} 次
                      </span>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label="关闭单日明细"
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
                ) : (dayDetailQuery.data?.articles.length ?? 0) === 0 ? (
                  <p className="text-xs text-muted-foreground">当天暂无有效阅读记录。</p>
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
                            <span className="shrink-0 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] text-primary">重读</span>
                          )}
                          <ExternalLink className="size-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-70" />
                        </Button>
                        <span className="shrink-0 text-muted-foreground tabular-nums">
                          {item.feed_title ? `${item.feed_title} · ` : ''}{formatDuration(item.reading_seconds)}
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
          title="阅读分布"
          actions={
            <TabsList
              aria-label="阅读分布维度"
            >
              <TabsTrigger value="categories">按分类</TabsTrigger>
              <TabsTrigger value="feeds">按订阅</TabsTrigger>
              <TabsTrigger value="reread">常看文章</TabsTrigger>
              <TabsTrigger value="hourly">阅读时段</TabsTrigger>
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
                    <p className="text-xs text-muted-foreground">当前时间范围内暂无阅读记录。</p>
                  ) : (
                    <div className="space-y-2.5">
                      {data?.categories.map(cat => (
                        <BarRow
                          key={cat.category_id || '__uncategorized'}
                          label={cat.name}
                          dotColor={cat.color || undefined}
                          ratio={cat.reading_seconds / maxCategorySeconds}
                          meta={`${formatDuration(cat.reading_seconds)} · ${cat.articles_read} 篇`}
                        />
                      ))}
                    </div>
                  )
                ) : distTab === 'feeds' ? (
                  (data?.feeds.length ?? 0) === 0 ? (
                    <p className="text-xs text-muted-foreground">当前时间范围内暂无订阅阅读记录。</p>
                  ) : (
                    <div className="space-y-2.5">
                      {data?.feeds.map(feed => (
                        <BarRow
                          key={feed.feed_id}
                          label={feed.title}
                          ratio={feed.reading_seconds / maxFeedSeconds}
                          meta={`${formatDuration(feed.reading_seconds)} · ${feed.articles_read} 篇`}
                        />
                      ))}
                    </div>
                  )
                ) : distTab === 'reread' ? (
                  (data?.reread_articles.length ?? 0) === 0 ? (
                    <p className="text-xs text-muted-foreground">暂无重复阅读的文章（间隔超过 30 分钟再次阅读 ≥ 15 秒计为重读）。</p>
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
                            {item.reread_count > 0 ? `重读 ${item.reread_count} 次` : `共读 ${item.read_sessions} 次`} · {formatDuration(item.reading_seconds)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )
                ) : (
                  <div className="space-y-2">
                    <div className="flex h-28 items-end gap-1" role="img" aria-label="24 小时阅读时段分布">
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
                              {String(hour).padStart(2, '0')}:00–{String(hour).padStart(2, '0')}:59 · {formatDuration(sec)}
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
          title="AI 使用情况"
          actions={
            <TabsList
              aria-label="AI 使用统计维度"
            >
              <TabsTrigger value="features">按功能</TabsTrigger>
              <TabsTrigger value="models">按模型</TabsTrigger>
            </TabsList>
          }
        >
          <TabsContent value={aiTab}>
            <SettingCard>
              <div className="divide-y divide-border">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 text-xs text-muted-foreground tabular-nums">
                  <span>输入 <strong className="font-medium text-foreground">{formatCompactNumber(data?.ai.input_tokens ?? 0)}</strong></span>
                  <span>输出 <strong className="font-medium text-foreground">{formatCompactNumber(data?.ai.output_tokens ?? 0)}</strong></span>
                  <span>对话 <strong className="font-medium text-foreground">{data?.ai.chat_turns ?? 0}</strong> 轮</span>
                  <span>工具 <strong className="font-medium text-foreground">{data?.ai.tool_calls ?? 0}</strong> 次</span>
                  <span>{uiText('action_translate')} <strong className="font-medium text-foreground">{uiText('shell_articles', {total: String(data?.ai.translation_count ?? 0)})}</strong></span>
                  <span>{uiText('reader_summaryTitle')} <strong className="font-medium text-foreground">{uiText('shell_articles', {total: String(data?.ai.summary_count ?? 0)})}</strong></span>
                  <span>评估 <strong className="font-medium text-foreground">{data?.ai.evaluation_count ?? 0}</strong> 次</span>
                </div>
                <div className="p-4">
                  {statsQuery.isPending ? (
                    <div className="space-y-2.5">
                      <Skeleton className="h-6 w-full" />
                      <Skeleton className="h-6 w-4/5" />
                    </div>
                  ) : aiTab === 'features' ? (
                    (data?.ai.total_calls ?? 0) === 0 ? (
                      <p className="text-xs text-muted-foreground">当前时间范围内暂无 AI 使用记录。</p>
                    ) : (
                      <div className="space-y-2.5">
                        {data?.ai.by_feature.map(feat => {
                          const tok = feat.input_tokens + feat.output_tokens
                          return (
                            <BarRow
                              key={feat.feature}
                              label={feat.label}
                              ratio={feat.calls / maxFeatureCalls}
                              meta={tok > 0 ? `${feat.calls} 次 · ${formatCompactNumber(tok)} tok` : `${feat.calls} 次`}
                            />
                          )
                        })}
                      </div>
                    )
                  ) : (data?.ai.by_model.length ?? 0) === 0 ? (
                    <p className="text-xs text-muted-foreground">当前时间范围内暂无模型调用记录。</p>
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
                            meta={tok > 0 ? `${formatCompactNumber(tok)} tok · ${m.calls} 次` : `${m.calls} 次`}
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
            <DialogTitle>重置阅读统计</DialogTitle>
            <DialogDescription>
              将清空所有阅读时长与重复阅读记录，不会影响文章、收藏、高亮笔记或 AI 使用历史。此操作不可恢复。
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
              {resetMutation.isPending ? '正在重置…' : '确认重置'}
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
