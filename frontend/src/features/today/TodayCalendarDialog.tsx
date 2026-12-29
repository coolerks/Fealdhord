import { useLocale, useUI } from '@/i18n'
import { useMemo, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import type { TodayDayMark } from '../../../bindings/github.com/coolerks/Fealdhord/internal/database/models'
import { formatDateKey } from './today-types'

export function TodayCalendarDialog({
  open,
  onOpenChange,
  selectedDateKey,
  activeDates,
  onSelectDate,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedDateKey: string
  activeDates: TodayDayMark[]
  onSelectDate: (dateKey: string) => void
}) {
  const uiText = useUI()
  const locale = useLocale()
  const weekdays = new Intl.DateTimeFormat(locale, { weekday: locale.startsWith('zh') ? 'narrow' : 'short' })
  const dates = new Intl.DateTimeFormat(locale, { dateStyle: 'long' })
  const todayKey = useMemo(() => formatDateKey(new Date()), [])
  const [viewMonth, setViewMonth] = useState(() => {
    const [y, m] = selectedDateKey.split('-').map(Number)
    return new Date(y || new Date().getFullYear(), (m || new Date().getMonth() + 1) - 1, 1)
  })

  const markMap = useMemo(() => {
    const map = new Map<string, TodayDayMark>()
    for (const item of activeDates) {
      map.set(item.date_key, item)
    }
    return map
  }, [activeDates])

  const cells = useMemo(() => {
    const year = viewMonth.getFullYear()
    const month = viewMonth.getMonth()
    const firstDay = new Date(year, month, 1)
    // 周一作为每周第一列
    const startOffset = (firstDay.getDay() + 6) % 7
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const list: ({ dateKey: string; day: number } | null)[] = []
    for (let i = 0; i < startOffset; i++) list.push(null)
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(year, month, d)
      list.push({ dateKey: formatDateKey(dt), day: d })
    }
    return list
  }, [viewMonth])

  const monthLabel = viewMonth.toLocaleDateString(locale, { year: 'numeric', month: 'long' })

  const moveMonth = (delta: number) => {
    setViewMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + delta, 1))
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <CalendarDays className="size-4 text-primary" />
            <span>{uiText('day_choose')}</span>
          </DialogTitle>
        </DialogHeader>
        <DialogBody className="space-y-3 pt-1">
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="icon" aria-label={uiText('day_prev')} onClick={() => moveMonth(-1)}>
              <ChevronLeft className="size-4" />
            </Button>
            <span className="text-sm font-medium tabular-nums">{monthLabel}</span>
            <Button variant="ghost" size="icon" aria-label={uiText('day_next')} onClick={() => moveMonth(1)}>
              <ChevronRight className="size-4" />
            </Button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
            {Array.from({ length: 7 }, (_, i) => (
              <div key={i} className="py-1 font-medium">{weekdays.format(new Date(2024, 0, 1 + i))}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {cells.map((cell, idx) => {
              if (!cell) return <div key={`empty-${idx}`} />
              const mark = markMap.get(cell.dateKey)
              const isSelected = cell.dateKey === selectedDateKey
              const isToday = cell.dateKey === todayKey
              const isFuture = cell.dateKey > todayKey
              const articleCount = mark?.article_count ?? 0
              const noteCount = mark?.note_count ?? 0
              const hasArticles = articleCount > 0
              const hasReading = (mark?.read_seconds ?? 0) > 0
              const hasNotes = noteCount > 0
              const dayTitle = [
                dates.format(new Date(viewMonth.getFullYear(), viewMonth.getMonth(), cell.day)),
                mark && uiText('day_articles', { n: articleCount.toLocaleString(locale) }),
                mark && hasNotes && uiText('day_notes', { n: noteCount.toLocaleString(locale) }),
              ].filter(Boolean).join(' · ')
              return (
                <SimpleTooltip key={cell.dateKey} content={dayTitle}>
                  <button
                    type="button"
                    aria-label={dayTitle}
                    disabled={isFuture}
                    onClick={() => {
                      onSelectDate(cell.dateKey)
                      onOpenChange(false)
                    }}
                    className={cn(
                      'relative flex h-10 flex-col items-center justify-center rounded-lg text-xs transition-colors',
                      isSelected
                        ? 'bg-primary text-primary-foreground font-semibold'
                        : isToday
                          ? 'border border-primary/50 bg-primary/10 font-medium text-primary hover:bg-primary/15'
                          : 'hover:bg-muted text-foreground',
                      isFuture && 'cursor-not-allowed opacity-35 hover:bg-transparent',
                    )}
                  >
                    <span className="tabular-nums">{cell.day}</span>
                    {(hasArticles || hasReading || hasNotes) && (
                      <span className="mt-0.5 flex items-center gap-0.5">
                        {hasArticles && (
                          <span className={cn('size-1 rounded-full', isSelected ? 'bg-primary-foreground' : 'bg-primary')} />
                        )}
                        {hasReading && (
                          <span className={cn('size-1 rounded-full', isSelected ? 'bg-primary-foreground/80' : 'bg-emerald-500')} />
                        )}
                        {hasNotes && (
                          <span className={cn('size-1 rounded-full', isSelected ? 'bg-primary-foreground/80' : 'bg-amber-500')} />
                        )}
                      </span>
                    )}
                  </button>
                </SimpleTooltip>
              )
            })}
          </div>

          <div className="flex items-center justify-between border-t border-border/60 pt-2.5 text-[11px] text-muted-foreground">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1"><span className="size-1.5 rounded-full bg-primary" />{uiText('menu_article')}</span>
              <span className="inline-flex items-center gap-1"><span className="size-1.5 rounded-full bg-emerald-500" />{uiText('day_read')}</span>
              <span className="inline-flex items-center gap-1"><span className="size-1.5 rounded-full bg-amber-500" />{uiText('nav_notes')}</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={() => {
                onSelectDate('')
                onOpenChange(false)
              }}
            >
              {uiText('day_back')}
            </Button>
          </div>
        </DialogBody>
      </DialogContent>
    </Dialog>
  )
}
