import { useEffect, useRef } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as TodayService from '../../../bindings/github.com/coolerks/Fealdhord/internal/today/service'
import type {
  ArticleItem,
  BriefingData,
  BriefingRequest,
  EarlierRequest,
  EarlierResult,
  SnapshotRequest,
  SnapshotResult as RawSnapshotResult,
} from '../../../bindings/github.com/coolerks/Fealdhord/internal/today/models'
import type { SnapshotResult } from './today-types'

function restoreIcons(icons: RawSnapshotResult['feed_icons']) {
  return (article: ArticleItem): ArticleItem => {
    const icon = icons?.[article.feed_id]
    return icon ? { ...article, feed_icon: icon } : article
  }
}

function normalizeSnapshot(raw: RawSnapshotResult): SnapshotResult {
  const restore = restoreIcons(raw.feed_icons)
  const feed = <T extends { feed_id: string; icon: string }>(row: T) =>
    ({ ...row, icon: raw.feed_icons?.[row.feed_id] ?? row.icon })
  return {
    ...raw,
    stats: {
      ...raw.stats,
      week_days: raw.stats?.week_days ?? [],
    },
    feed_pulse: {
      active_feeds: (raw.feed_pulse?.active_feeds ?? []).map(feed),
      failed_feeds: (raw.feed_pulse?.failed_feeds ?? []).map(feed),
    },
    picks: (raw.picks ?? []).map(restore),
    rare_gems: (raw.rare_gems ?? []).map(gem => ({ ...gem, article: restore(gem.article) })),
    topics: (raw.topics ?? []).map(t => ({ ...t, articles: (t.articles ?? []).map(restore) })),
    read_later: (raw.read_later ?? []).map(restore),
    on_this_day: raw.on_this_day ?? [],
    today_notes: raw.today_notes ?? [],
    articles: (raw.articles ?? []).map(restore),
    active_dates: raw.active_dates ?? [],
  }
}

export const todayQueryRoot = ['today'] as const

export function todaySnapshotKey(dateKey: string, excludedCategories: string[], excludedFeeds: string[], readLaterOffset: number) {
  return [...todayQueryRoot, 'snapshot', dateKey || 'today', excludedCategories.join(','), excludedFeeds.join(','), readLaterOffset] as const
}

export const todayAPI = {
  async snapshot(req: SnapshotRequest): Promise<SnapshotResult> {
    return normalizeSnapshot(await TodayService.Snapshot(req))
  },
  async earlierArticles(req: EarlierRequest): Promise<EarlierResult> {
    const res = await TodayService.EarlierArticles(req)
    return {
      ...res,
      items: (res.items ?? []).map(restoreIcons(res.feed_icons)),
    }
  },
  async generateBriefing(req: BriefingRequest): Promise<BriefingData> {
    return TodayService.GenerateBriefing(req)
  },
  async exportMarkdown(filename: string, content: string): Promise<string> {
    return TodayService.ExportMarkdown(filename, content)
  },
}

export function useTodaySnapshot(req: SnapshotRequest) {
  const excludedCategories = req.excluded_categories ?? []
  const excludedFeeds = req.excluded_feeds ?? []
  const readLaterOffset = req.read_later_offset ?? 0
  return useQuery({
    queryKey: todaySnapshotKey(req.date ?? '', excludedCategories, excludedFeeds, readLaterOffset),
    queryFn: () => todayAPI.snapshot(req),
    refetchOnWindowFocus: true,
    staleTime: 20_000,
  })
}

export function useGenerateTodayBriefing() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (req: BriefingRequest) => todayAPI.generateBriefing(req),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: todayQueryRoot })
    },
  })
}

/**
 * 按小时定时自动刷新今日简报（仅在查看「今天」、已配置 AI、有文章且开启了 >0 小时的频率时触发）。
 */
export function useTodayBriefingAutoRefresh(params: {
  snapshot?: SnapshotResult
  refreshHours: number
  excludedCategories: string[]
  excludedFeeds: string[]
  isPending: boolean
  trigger: (req: BriefingRequest) => void
}) {
  const { snapshot, refreshHours, excludedCategories, excludedFeeds, isPending, trigger } = params
  const lastAttemptRef = useRef<number>(0)

  useEffect(() => {
    if (!snapshot || !snapshot.is_today || !snapshot.ai_available || snapshot.articles.length === 0) return
    if (!refreshHours || refreshHours <= 0 || isPending) return

    const intervalMs = refreshHours * 60 * 60 * 1000
    const check = () => {
      const now = Date.now()
      if (now - lastAttemptRef.current < 60_000) return
      const generatedAt = snapshot.briefing?.generated_at ?? 0
      const isDue = !generatedAt || now - generatedAt >= intervalMs
      const hasNewContent = !snapshot.briefing || snapshot.briefing.stale
      if (isDue && hasNewContent) {
        lastAttemptRef.current = now
        trigger({
          date: snapshot.date_key,
          excluded_categories: excludedCategories,
          excluded_feeds: excludedFeeds,
          force: false,
        })
      }
    }

    check()
    const timer = window.setInterval(check, 60_000)
    return () => window.clearInterval(timer)
  }, [snapshot, refreshHours, excludedCategories, excludedFeeds, isPending, trigger])
}
