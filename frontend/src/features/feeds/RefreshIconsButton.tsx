import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, CheckCircle2, CircleSlash, Loader2, X } from 'lucide-react'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { parseFeedBuiltinIcon } from '@/components/custom-icon'
import { AnimatedCollapse } from '@/components/ui/animated-collapse'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldLabel } from '@/components/ui/field'
import { Progress } from '@/components/ui/progress'
import { TabsTrigger } from '@/components/ui/tabs'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useUI } from '@/i18n'
import { invalidateRSS } from '@/lib/refresh'
import { rssAPI, type Feed, type IconRefreshAction } from '@/lib/rss-api'
import { cn } from '@/lib/utils'

const queryKey = ['feed-icon-refresh'] as const

export interface IconRefreshStats {
  total: number
  missing: number
  keepCustom: number
}

export function computeIconRefreshStats(feeds: Feed[]): IconRefreshStats {
  let total = 0
  let missing = 0
  let keepCustom = 0
  for (const feed of feeds) {
    if (feed.archived || feed.system_kind) continue
    total++
    if (feed.icon_pinned) continue
    if (!feed.icon_data && !feed.custom_icon_url) {
      missing++
    }
    if (!feed.custom_icon_url && !parseFeedBuiltinIcon(feed.icon_data)) {
      keepCustom++
    }
  }
  return { total, missing, keepCustom }
}

export function useIconRefresh() {
  const client = useQueryClient()
  const [observedRunId, setObservedRunId] = useState<number | null>(null)
  const [dismissedRunId, setDismissedRunId] = useState<number | null>(null)
  const [requestFailed, setRequestFailed] = useState(false)
  const lastUpdatedRef = useRef(0)
  const lastInvalidateRef = useRef(0)
  const wasRunningRef = useRef(false)

  const status = useQuery({
    queryKey,
    queryFn: async () => {
      const data = await rssAPI.refreshIcons('status')
      if (data.running) {
        const key = data.run_id || -1
        setObservedRunId(prev => (prev === key ? prev : key))
        setDismissedRunId(prev => (prev === null ? prev : null))
      }
      return data
    },
    refetchInterval: query => (query.state.data?.running ? 450 : false),
    refetchOnMount: 'always',
  })

  const action = useMutation({
    mutationFn: (command: IconRefreshAction) => rssAPI.refreshIcons(command),
    onMutate: command => {
      if (command.startsWith('start')) {
        setRequestFailed(false)
        setDismissedRunId(null)
        lastUpdatedRef.current = 0
        lastInvalidateRef.current = 0
      }
    },
    onSuccess: async (progress, command) => {
      await client.cancelQueries({ queryKey })
      client.setQueryData(queryKey, progress)
      if (command.startsWith('start')) {
        const runKey = progress.run_id || -1
        setObservedRunId(runKey)
        setDismissedRunId(null)
        if (progress.failed) {
          setRequestFailed(true)
        }
      }
    },
    onError: () => {
      setRequestFailed(true)
    },
  })

  const progress = status.data
  const runId = progress?.run_id ?? 0
  const running = Boolean(progress?.running)

  // 渐进刷新列表：运行中有新图标更新时节流失效缓存，结束时再最终同步一次。
  useEffect(() => {
    if (!progress) return
    const updated = progress.updated ?? 0
    if (progress.running) {
      wasRunningRef.current = true
      if (updated > lastUpdatedRef.current) {
        const now = Date.now()
        if (now - lastInvalidateRef.current >= 800) {
          lastUpdatedRef.current = updated
          lastInvalidateRef.current = now
          invalidateRSS(client)
        }
      }
    } else if (wasRunningRef.current || (observedRunId !== null && updated > lastUpdatedRef.current)) {
      wasRunningRef.current = false
      if (updated > 0) {
        lastUpdatedRef.current = updated
        invalidateRSS(client)
      }
    }
  }, [client, progress, observedRunId])

  const effectiveRunKey = runId || -1
  const isCurrentRun = observedRunId !== null && observedRunId === effectiveRunKey
  const showBanner = Boolean(
    running
    || requestFailed
    || status.isError
    || (progress && isCurrentRun && dismissedRunId !== effectiveRunKey && (progress.total > 0 || progress.failed || progress.cancelled)),
  )

  // 正常完成时自动收起结果条，保持界面干净。
  useEffect(() => {
    if (!showBanner || running || requestFailed || status.isError || progress?.failed) return
    const timer = window.setTimeout(() => {
      setDismissedRunId(effectiveRunKey)
    }, 8000)
    return () => window.clearTimeout(timer)
  }, [showBanner, running, requestFailed, status.isError, progress?.failed, effectiveRunKey])

  function dismiss() {
    setRequestFailed(false)
    setDismissedRunId(effectiveRunKey)
  }

  return {
    progress,
    running,
    pending: action.isPending,
    failed: Boolean(requestFailed || status.isError || progress?.failed),
    showBanner,
    start: (command: 'start:missing' | 'start:all_keep_custom' | 'start:all') => action.mutate(command),
    cancel: () => action.mutate('cancel'),
    dismiss,
  }
}

export type IconRefreshController = ReturnType<typeof useIconRefresh>

export function RefreshIconsButton({
  controller,
  feeds,
  disabled,
  iconsBlocked,
}: {
  controller: IconRefreshController
  feeds: Feed[]
  disabled: boolean
  iconsBlocked: boolean
}) {
  const t = useUI()
  const stats = useMemo(() => computeIconRefreshStats(feeds), [feeds])
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<'missing' | 'all'>('missing')
  const [keepCustom, setKeepCustom] = useState(true)

  function openDialog() {
    setMode(stats.missing > 0 ? 'missing' : 'all')
    setKeepCustom(true)
    setOpen(true)
  }

  const targetCount = mode === 'missing' ? stats.missing : (keepCustom ? stats.keepCustom : stats.total)
  const command: 'start:missing' | 'start:all_keep_custom' | 'start:all' =
    mode === 'missing' ? 'start:missing' : (keepCustom ? 'start:all_keep_custom' : 'start:all')

  const buttonDisabled = controller.pending || controller.running || disabled || iconsBlocked || stats.total === 0
  const triggerButton = (
    <Button
      type="button"
      variant="outline"
      size="default"
      disabled={buttonDisabled}
      onClick={openDialog}
    >
      {controller.running
        ? <Loader2 className="size-3.5 animate-spin" />
        : <AnimatedGlyph meaning="refresh" />}
      {controller.running ? t('feed_iconsRunning') : t('feed_refreshIcons')}
    </Button>
  )

  return (
    <>
      {iconsBlocked ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="inline-flex">{triggerButton}</span>
          </TooltipTrigger>
          <TooltipContent>{t('feed_iconsBlocked')}</TooltipContent>
        </Tooltip>
      ) : (
        triggerButton
      )}

      <Dialog open={open} onOpenChange={next => { if (!next && !controller.pending) setOpen(false) }}>
        {open && (
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>{t('feed_refreshIcons')}</DialogTitle>
              <DialogDescription>{t('feed_iconsDialogDesc')}</DialogDescription>
            </DialogHeader>
            <DialogBody className="space-y-4">
              <Field>
                <FieldLabel id="feed-icons-mode-label">{t('feed_iconsModeLabel')}</FieldLabel>
                <ChoiceTabs
                  aria-labelledby="feed-icons-mode-label"
                  value={mode}
                  onValueChange={next => { if (next === 'missing' || next === 'all') setMode(next) }}
                >
                  <TabsTrigger value="missing">
                    {t('feed_iconsModeMissing', { count: stats.missing })}
                  </TabsTrigger>
                  <TabsTrigger value="all">
                    {t('feed_iconsModeAll', { count: stats.total })}
                  </TabsTrigger>
                </ChoiceTabs>
              </Field>

              {mode === 'all' && (
                <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border/80 bg-muted/25 px-3 py-2.5">
                  <Checkbox
                    id="feed-icons-keep-custom"
                    checked={keepCustom}
                    onCheckedChange={checked => setKeepCustom(checked !== false)}
                    className="mt-0.5"
                  />
                  <span className="space-y-0.5 text-sm leading-snug">
                    <span className="block font-medium text-foreground">{t('feed_iconsKeepCustom')}</span>
                    <span className="block text-xs text-muted-foreground">{t('feed_iconsKeepCustomHint')}</span>
                  </span>
                </label>
              )}

              <p className="text-xs text-muted-foreground">
                {targetCount > 0
                  ? t('feed_iconsTargetCount', { count: targetCount })
                  : t('feed_iconsNoTargets')}
              </p>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>
                {t('list_cancel')}
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={controller.pending || targetCount === 0}
                onClick={() => {
                  setOpen(false)
                  controller.start(command)
                }}
              >
                {t('feed_iconsStart')}
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </>
  )
}

export function RefreshIconsBanner({ controller }: { controller: IconRefreshController }) {
  const t = useUI()
  const p = controller.progress
  const done = (p?.updated ?? 0) + (p?.kept ?? 0)
  const total = p?.total ?? 0
  const running = controller.running
  const failed = !running && controller.failed
  const cancelled = !running && !failed && Boolean(p?.cancelled)

  return (
    <AnimatedCollapse open={controller.showBanner}>
      {controller.showBanner && (
        <div
          role="status"
          className={cn(
            'flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-lg border px-3 py-2 text-xs',
            failed
              ? 'border-destructive/30 bg-destructive/8 text-destructive'
              : cancelled
                ? 'border-amber-500/30 bg-amber-500/8 text-foreground'
                : 'border-border/80 bg-muted/35 text-foreground',
          )}
        >
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {running ? (
              <Loader2 className="size-3.5 shrink-0 animate-spin text-muted-foreground" />
            ) : failed ? (
              <AlertCircle className="size-3.5 shrink-0 text-destructive" />
            ) : cancelled ? (
              <CircleSlash className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
            ) : (
              <CheckCircle2 className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            )}

            <span className="min-w-0 truncate">
              {running ? (
                p?.current_title
                  ? t('feed_iconsCurrent', { name: p.current_title })
                  : t('feed_iconsRunning')
              ) : failed ? (
                t('feed_iconsFailed')
              ) : cancelled ? (
                t('feed_iconsCancelledSummary', { updated: p?.updated ?? 0, kept: p?.kept ?? 0 })
              ) : (p?.updated ?? 0) > 0 ? (
                t('feed_iconsDoneSummary', { updated: p?.updated ?? 0, kept: p?.kept ?? 0 })
              ) : (
                t('feed_iconsDoneUnchanged', { count: p?.kept ?? total })
              )}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {running ? (
              <>
                <span className="tabular-nums text-muted-foreground">
                  {done}/{total}
                </span>
                <Progress
                  className="w-24 shrink-0 sm:w-28"
                  aria-label={t('feed_refreshIcons')}
                  value={done}
                  max={Math.max(1, total)}
                />
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-6 px-2 text-xs"
                  disabled={controller.pending}
                  onClick={controller.cancel}
                >
                  {t('list_cancel')}
                </Button>
              </>
            ) : (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-6 text-muted-foreground hover:text-foreground"
                aria-label={t('common_close')}
                onClick={controller.dismiss}
              >
                <X className="size-3.5" />
              </Button>
            )}
          </div>
        </div>
      )}
    </AnimatedCollapse>
  )
}
