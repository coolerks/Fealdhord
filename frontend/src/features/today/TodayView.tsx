import { useUI, useLocale } from '@/i18n'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Sun,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { Skeleton } from '@/components/ui/skeleton'
import { TabsTrigger } from '@/components/ui/tabs'
import { SimpleTooltip, Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useArticleAISettings } from '@/features/article-ai/settings-query'
import { askGlobalAI } from '@/features/chat/chat-scope'
import { articleQueryKey } from '@/lib/library'
import { translationAPI } from '@/lib/translation-api'
import { batchSetReadWithUndo } from '@/lib/batch-read'
import { runCommand } from '@/lib/commands'
import { libraryAPI } from '@/lib/library-api'
import { cacheArticle } from '@/lib/library-query'
import { notify } from '@/lib/notifications'
import { invalidateRSS } from '@/lib/refresh'
import { rssAPI } from '@/lib/rss-api'
import { useWorkspace } from '@/stores/workspace'
import { TodayCalendarDialog } from './TodayCalendarDialog'
import { TodayCustomizeDialog } from './TodayCustomizeDialog'
import {
  todayAPI,
  todayQueryRoot,
  useGenerateTodayBriefing,
  useTodayBriefingAutoRefresh,
  useTodaySnapshot,
} from './today-api'
import {
  buildTodayMarkdown,
  formatDateKey,
  shiftDateKey,
  TODAY_MODULES,
  TODAY_STYLES,
  type ArticleItem,
  type TodayModuleId,
  type TodayStyle,
  type TodayViewSharedProps,
} from './today-types'
import { BentoView } from './views/BentoView'
import { DigestView } from './views/DigestView'
import { EditorialView } from './views/EditorialView'
import { FocusView } from './views/FocusView'

export function TodayView({
  openArticle,
  inert = false,
}: {
  openArticle: (articleId: string) => void
  inert?: boolean
}) {
  const client = useQueryClient()
  const t = useUI()
  const locale = useLocale()
  const preferences = useWorkspace(s => s.preferences)!
  const patch = useWorkspace(s => s.patch)
  const showSettings = useWorkspace(s => s.showSettings)
  const openSaveURL = useWorkspace(s => s.openSaveURL)

  const [selectedDate, setSelectedDate] = useState('')
  const [readLaterOffset, setReadLaterOffset] = useState(0)
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [customizeOpen, setCustomizeOpen] = useState(false)

  const style = (preferences.today_style || 'bento') as TodayStyle
  const excludedCategories = useMemo(() => preferences.today_excluded_categories ?? [], [preferences.today_excluded_categories])
  const excludedFeeds = useMemo(() => preferences.today_excluded_feeds ?? [], [preferences.today_excluded_feeds])
  const hiddenModules = useMemo(() => preferences.today_hidden_modules ?? [], [preferences.today_hidden_modules])
  const refreshHours = preferences.today_briefing_refresh_hours ?? 0
  const showImages = preferences.remote_images !== 'never'
  const showTranslated = preferences.list_show_translated
  const targetLang = useArticleAISettings().data?.translationTargetLang || 'zh-CN'
  const autoTranslatedRef = useRef<Set<string>>(new Set())

  const visibleModules = useMemo(() => {
    const hidden = new Set(hiddenModules)
    return new Set<TodayModuleId>(TODAY_MODULES.map(m => m.id).filter(id => !hidden.has(id)))
  }, [hiddenModules])

  const snapshotQuery = useTodaySnapshot({
    date: selectedDate,
    excluded_categories: excludedCategories,
    excluded_feeds: excludedFeeds,
    read_later_offset: readLaterOffset,
  })
  const briefingMutation = useGenerateTodayBriefing()

  useTodayBriefingAutoRefresh({
    snapshot: snapshotQuery.data,
    refreshHours,
    excludedCategories,
    excludedFeeds,
    isPending: briefingMutation.isPending,
    trigger: req => briefingMutation.mutate(req),
  })

  const todayKey = formatDateKey(new Date())
  const currentDateKey = snapshotQuery.data?.date_key || selectedDate || todayKey
  const isAtToday = currentDateKey >= todayKey

  const handleOpenArticle = useCallback(
    async (articleId: string, highlightId?: string) => {
      try {
        const article = await libraryAPI.article(articleId)
        cacheArticle(client, article)
        useWorkspace.setState({ overviewNote: highlightId ? { article: articleId, id: highlightId } : undefined })
        openArticle(articleId)
      } catch (err) {
        void notify(err instanceof Error ? err.message : t('today_openError'), undefined, true)
      }
    },
    [client, openArticle, t],
  )

  const handleToggleRead = useCallback(
    async (article: ArticleItem) => {
      await runCommand('read', client, article.id)
      void client.invalidateQueries({ queryKey: todayQueryRoot })
    },
    [client],
  )

  const handleToggleFavorite = useCallback(
    async (article: ArticleItem) => {
      await runCommand('favorite', client, article.id)
      void client.invalidateQueries({ queryKey: todayQueryRoot })
    },
    [client],
  )

  const handleMarkAllRead = useCallback(
    async (articleIds: string[]) => {
      await batchSetReadWithUndo(client, articleIds, true)
      void client.invalidateQueries({ queryKey: todayQueryRoot })
    },
    [client],
  )

  const handleGenerateBriefing = useCallback(
    (force = false) => {
      briefingMutation.mutate({
        date: selectedDate,
        excluded_categories: excludedCategories,
        excluded_feeds: excludedFeeds,
        force,
      })
    },
    [briefingMutation, selectedDate, excludedCategories, excludedFeeds],
  )

  const handleAskAI = useCallback(
    (prompt?: string) => {
      const snap = snapshotQuery.data
      const contextLines: string[] = []
      if (snap) {
        contextLines.push(`日期：${snap.date_key}（${snap.weekday}），共 ${snap.stats.total_articles} 篇文章。`)
        if (snap.briefing?.report?.summary?.text) {
          contextLines.push(`今日简报：${snap.briefing.report.summary.text}`)
        }
        if (snap.picks.length > 0) {
          contextLines.push('今日必读：')
          for (const p of snap.picks.slice(0, 6)) {
            contextLines.push(`- [${p.id}] ${p.title}（${p.feed_title}）`)
          }
        }
      }
      const question = prompt || `请基于 ${currentDateKey} 的今日文章，帮我梳理最值得关注的要点与延伸思考。`
      askGlobalAI(contextLines.length ? `${question}\n\n${contextLines.join('\n')}` : question)
    },
    [snapshotQuery.data, currentDateKey],
  )

  const handleExportMarkdown = useCallback(async () => {
    const snap = snapshotQuery.data
    if (!snap) return
    try {
      const md = buildTodayMarkdown(snap, t, locale)
      const savedPath = await todayAPI.exportMarkdown(`fealdhord-today-${snap.date_key}.md`, md)
      if (savedPath) {
        void notify(t('today_exported'), savedPath)
      }
    } catch (err) {
      void notify(err instanceof Error ? err.message : t('today_exportError'), undefined, true)
    }
  }, [snapshotQuery.data, t, locale])

  const handleRetryFeed = useCallback(
    async (feedId: string) => {
      try {
        await rssAPI.start([feedId])
        void notify(t('today_refreshing'))
        invalidateRSS(client)
        void client.invalidateQueries({ queryKey: todayQueryRoot })
      } catch (err) {
        void notify(err instanceof Error ? err.message : t('today_refreshError'), undefined, true)
      }
    },
    [client, t],
  )

  const handleRefreshFeeds = useCallback(() => {
    void runCommand('refresh', client)
  }, [client])

  // 工作台/报刊/简报开启译文显示时，后台温和补译今日必读标题与摘要
  useEffect(() => {
    if (!showTranslated || style === 'focus' || !snapshotQuery.data) return
    const candidates = snapshotQuery.data.picks.filter(
      a =>
        a.translation_status !== 'skipped_same_lang' &&
        (!a.translated_title || (Boolean(a.summary) && !a.translated_summary)) &&
        !autoTranslatedRef.current.has(a.id),
    )
    if (candidates.length === 0) return
    let cancelled = false
    void (async () => {
      for (const art of candidates.slice(0, 6)) {
        if (cancelled) break
        autoTranslatedRef.current.add(art.id)
        try {
          const res = await translationAPI.translate({
            articleId: art.id,
            targetLang,
            sourceMode: 'summary',
            force: false,
          })
          if (!cancelled && (res.translatedTitle || res.translatedSummary)) {
            void client.invalidateQueries({ queryKey: todayQueryRoot })
            void client.invalidateQueries({ queryKey: articleQueryKey })
          }
        } catch {
          // 后台自动补译失败静默跳过，不打断浏览
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [client, showTranslated, snapshotQuery.data, style, targetLang])

  const localizedSnapshot = useMemo(() => {
    let snap = snapshotQuery.data
    if (snap && locale !== 'zh-Hans') {
      const date = new Date(snap.date_key + 'T12:00:00')
      if (!Number.isNaN(date.getTime())) snap = {...snap,
        display_date: date.toLocaleDateString(locale, {dateStyle:'medium'}),
        weekday: date.toLocaleDateString(locale, {weekday:'long'}),
      }
    }
    if (!snap || !showTranslated || style === 'focus') return snap
    const mapArticle = (a: ArticleItem): ArticleItem => ({
      ...a,
      title: a.translated_title || a.title,
      summary: a.translated_summary || a.summary,
    })
    return {
      ...snap,
      picks: snap.picks.map(mapArticle),
      articles: snap.articles.map(mapArticle),
      read_later: snap.read_later.map(mapArticle),
      rare_gems: snap.rare_gems.map(g => ({ ...g, article: mapArticle(g.article) })),
      topics: snap.topics.map(t => ({ ...t, articles: t.articles.map(mapArticle) })),
    }
  }, [locale, showTranslated, snapshotQuery.data, style])

  const sharedProps: TodayViewSharedProps | null = localizedSnapshot
    ? {
        snapshot: localizedSnapshot,
        visibleModules,
        onOpenArticle: (id, highlightId) => {
          void handleOpenArticle(id, highlightId)
        },
        onToggleRead: article => {
          void handleToggleRead(article)
        },
        onToggleFavorite: article => {
          void handleToggleFavorite(article)
        },
        onMarkAllRead: ids => {
          void handleMarkAllRead(ids)
        },
        onGenerateBriefing: handleGenerateBriefing,
        briefingPending: briefingMutation.isPending,
        briefingError: briefingMutation.error instanceof Error ? briefingMutation.error.message : null,
        onAskAI: handleAskAI,
        onNextReadLater: () => setReadLaterOffset(n => n + 1),
        onOpenSaveURL: () => openSaveURL(),
        onOpenStats: () => showSettings('stats'),
        onRetryFeed: feedId => {
          void handleRetryFeed(feedId)
        },
        onSelectDate: dateKey => {
          setSelectedDate(dateKey === todayKey ? '' : dateKey)
        },
        onRefreshFeeds: handleRefreshFeeds,
        showImages,
      }
    : null

  return (
    <div
      className="@container flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-background"
      inert={inert}
      aria-hidden={inert || undefined}
    >
      {/* Today 顶栏 */}
      <header className="today-toolbar flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border/60 px-5 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <Sun className="size-4 shrink-0 text-primary" />
          <h1 className="truncate text-sm font-semibold text-foreground">
            {localizedSnapshot
              ? localizedSnapshot.is_today
                ? `${t('cmd_today')} · ${localizedSnapshot.display_date} ${localizedSnapshot.weekday}`
                : `${localizedSnapshot.display_date} · ${localizedSnapshot.weekday}`
              : t('cmd_today')}
          </h1>
          {snapshotQuery.data?.window_mode === 'last_24h' && (
            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
              {t('today_window')}
            </span>
          )}
          <div className="ml-1 flex items-center gap-0.5">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  aria-label={t('today_previous')}
                  onClick={() => setSelectedDate(shiftDateKey(currentDateKey, -1))}
                >
                  <ChevronLeft className="size-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t('today_previous')}</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  aria-label={t('today_date')}
                  onClick={() => setCalendarOpen(true)}
                >
                  <CalendarDays className="size-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t('today_calendar')}</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  disabled={isAtToday}
                  aria-label={t('today_next')}
                  onClick={() => {
                    const next = shiftDateKey(currentDateKey, 1)
                    setSelectedDate(next >= todayKey ? '' : next)
                  }}
                >
                  <ChevronRight className="size-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t('today_next')}</TooltipContent>
            </Tooltip>

            {!isAtToday && (
              <Button variant="ghost" size="sm" className="h-7 px-2 text-xs text-primary" onClick={() => setSelectedDate('')}>
                {t('today_reset')}
              </Button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 @xl:gap-2">
          {/* 4 套风格一键实时切换 */}
          <ChoiceTabs
            aria-label={t('today_styles')}
            value={style}
            onValueChange={v => patch({ today_style: v as TodayStyle })}
          >
            {TODAY_STYLES.map(s => (
              <SimpleTooltip key={s.id} content={t(`font_${s.id}`)}>
                <TabsTrigger value={s.id} className="px-2 @xl:px-2.5">
                  {t(`layout_${s.id}`)}
                </TabsTrigger>
              </SimpleTooltip>
            ))}
          </ChoiceTabs>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="size-7 @xl:size-8" aria-label={t('today_ask')} onClick={() => handleAskAI()}>
                <Sparkles className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{t('today_prompt')}</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="size-7 @xl:size-8" aria-label={t('today_export')} onClick={() => void handleExportMarkdown()}>
                <Download className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{t('today_markdown')}</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-7 @xl:size-8"
                aria-label={t('cmd_refresh')}
                onClick={handleRefreshFeeds}
              >
                <RefreshCw className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{t('today_refreshAll')}</TooltipContent>
          </Tooltip>

          <SimpleTooltip content={t('today_configure')}>
            <Button
              variant="outline"
              size="sm"
              className="h-7 gap-1.5 px-2 text-xs @xl:h-8 @2xl:px-2.5"
              aria-label={t('today_configure')}
              onClick={() => setCustomizeOpen(true)}
            >
              <SlidersHorizontal className="size-3.5" />
              <span className="hidden @2xl:inline">{t('today_configure')}</span>
            </Button>
          </SimpleTooltip>
        </div>
      </header>

      {/* 主内容区（聚焦模式独占全视口，工作台/报刊/杂志自然滚动） */}
      <div className={style === 'focus' ? 'min-h-0 flex-1 overflow-hidden' : 'min-h-0 flex-1 overflow-y-auto px-5 py-5'}>
        {snapshotQuery.isLoading ? (
          <div className="mx-auto max-w-[1320px] space-y-4">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <Skeleton className="h-44 rounded-2xl lg:col-span-8" />
              <Skeleton className="h-44 rounded-2xl lg:col-span-4" />
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <Skeleton className="h-64 rounded-2xl lg:col-span-8" />
              <Skeleton className="h-64 rounded-2xl lg:col-span-4" />
            </div>
          </div>
        ) : snapshotQuery.isError ? (
          <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-16 text-center">
            <div className="text-sm font-medium text-foreground">{t('today_failed')}</div>
            <div className="text-xs text-muted-foreground">
              {snapshotQuery.error instanceof Error ? snapshotQuery.error.message : t('today_retry')}
            </div>
            <Button size="sm" onClick={() => void snapshotQuery.refetch()}>
              {t('reader_retry')}
            </Button>
          </div>
        ) : sharedProps ? (
          <>
            {style === 'bento' && <BentoView {...sharedProps} />}
            {style === 'editorial' && <EditorialView {...sharedProps} />}
            {style === 'digest' && <DigestView {...sharedProps} />}
            {style === 'focus' && <FocusView {...sharedProps} />}
          </>
        ) : null}
      </div>

      <TodayCalendarDialog
        open={calendarOpen}
        onOpenChange={setCalendarOpen}
        selectedDateKey={currentDateKey}
        activeDates={snapshotQuery.data?.active_dates ?? []}
        onSelectDate={dateKey => setSelectedDate(dateKey === todayKey ? '' : dateKey)}
      />

      <TodayCustomizeDialog open={customizeOpen} onOpenChange={setCustomizeOpen} />
    </div>
  )
}
