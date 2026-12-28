import type { useUI } from '@/i18n'
import type {
  ArticleItem,
  BriefingData,
  FeedPulse,
  NoteItem,
  OverviewStats,
  RareGemItem,
  SnapshotResult as RawSnapshotResult,
  TopicCluster as RawTopicCluster,
} from '../../../bindings/github.com/coolerks/Fealdhord/internal/today/models'
import type { TodayDayMark, TodayOnThisDayItem } from '../../../bindings/github.com/coolerks/Fealdhord/internal/database/models'

export type TopicCluster = Omit<RawTopicCluster, 'articles'> & {
  articles: ArticleItem[]
}

export type SnapshotResult = Omit<
  RawSnapshotResult,
  'picks' | 'rare_gems' | 'topics' | 'read_later' | 'on_this_day' | 'today_notes' | 'articles' | 'active_dates' | 'stats' | 'feed_pulse'
> & {
  stats: Omit<OverviewStats, 'week_days'> & { week_days: NonNullable<OverviewStats['week_days']> }
  feed_pulse: {
    active_feeds: NonNullable<FeedPulse['active_feeds']>
    failed_feeds: NonNullable<FeedPulse['failed_feeds']>
  }
  picks: ArticleItem[]
  rare_gems: RareGemItem[]
  topics: TopicCluster[]
  read_later: ArticleItem[]
  on_this_day: TodayOnThisDayItem[]
  today_notes: NoteItem[]
  articles: ArticleItem[]
  active_dates: TodayDayMark[]
}

export type TodayStyle = 'bento' | 'editorial' | 'digest' | 'focus'

export type TodayModuleId =
  | 'briefing'
  | 'picks'
  | 'rare_gems'
  | 'topics'
  | 'reading_pace'
  | 'read_later'
  | 'on_this_day'
  | 'today_notes'
  | 'feed_pulse'
  | 'article_stream'

export interface TodayModuleMeta {
  id: TodayModuleId
  label: string
  description: string
}

export const TODAY_STYLES: { id: TodayStyle; label: string; description: string }[] = [
  { id: 'bento', label: '工作台', description: '克制高效的信息面板，一屏掌控全局' },
  { id: 'editorial', label: '报刊', description: '传统印刷报纸多栏排版，头版与社论仪式感' },
  { id: 'digest', label: '杂志', description: '封面故事、卷首语与目录画册，当代刊物阅读感' },
  { id: 'focus', label: '聚焦', description: '全视口上下滑刷单篇沉浸流，低摩擦专注阅读' },
]

export const TODAY_MODULES: TodayModuleMeta[] = [
  { id: 'briefing', label: '今日简报', description: 'AI 全库脉络总览、热点动态与追问' },
  { id: 'picks', label: '今日必读', description: '高分或规则精选的核心文章' },
  { id: 'rare_gems', label: '低频宝藏上新', description: '平时很少更新但今天发新文的订阅源' },
  { id: 'topics', label: '同题热点聚合', description: '跨来源重复报道的话题聚合' },
  { id: 'reading_pace', label: '阅读节奏与打卡', description: '今日阅读时长、连续天数与本周趋势' },
  { id: 'read_later', label: '稍后读清库存', description: '每天捞出几篇稍后读提醒消化' },
  { id: 'on_this_day', label: '历史上的今天', description: '往年、上月或上周今日的收藏与笔记' },
  { id: 'today_notes', label: '今日高亮与批注', description: '当天记录的划线重点与批注汇总' },
  { id: 'feed_pulse', label: '订阅更新雷达', description: '今日活跃来源与刷新异常状态' },
  { id: 'article_stream', label: '今日文章快扫', description: '按速读/深读与分类快速浏览并批量已读' },
]

export function briefingOptions(t: ReturnType<typeof useUI>) {
  return ['0','1','2','4','6','12','24'].map(value => ({
    value, label: value === '0' ? t('layout_manual') : value === '1' ? t('layout_hourly') : t('layout_hours', { hours: value, count: Number(value) }),
  }))
}

export function formatDuration(seconds: number, locale = 'zh-Hans'): string {
  if (locale !== 'zh-Hans') {
    const unit = (value: number, unit: string) =>
      value.toLocaleString(locale, { style: 'unit', unit, unitDisplay: 'short' })
    if (seconds > 0 && seconds < 60) return unit(seconds, 'second')
    const minutes = Math.max(0, Math.round(seconds / 60))
    if (minutes < 60) return unit(minutes, 'minute')
    const hours = unit(Math.floor(minutes / 60), 'hour')
    return minutes % 60 ? hours + ' ' + unit(minutes % 60, 'minute') : hours
  }
  if (!seconds || seconds < 60) return seconds > 0 ? `${seconds} 秒` : '0 分钟'
  const mins = Math.round(seconds / 60)
  if (mins < 60) return `${mins} 分钟`
  const hours = Math.floor(mins / 60)
  const rem = mins % 60
  return rem > 0 ? `${hours} 小时 ${rem} 分` : `${hours} 小时`
}

export function formatTimeShort(ms: number, locale: string): string {
  return ms ? new Date(ms).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }) : ''
}

export function formatRelativeDayLabel(ms: number, locale: string): string {
  if (!ms) return ''
  const target = new Date(ms)
  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const targetStart = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime()
  const diffDays = Math.round((todayStart - targetStart) / 86_400_000)
  if (diffDays >= 0 && diffDays <= 2) {
    return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(-diffDays, 'day')
  }
  return target.toLocaleDateString(locale, {
    year: target.getFullYear() === now.getFullYear() ? undefined : 'numeric',
    month: 'short', day: 'numeric',
  })
}

export function displayArticleTitle(article: ArticleItem, showTranslated: boolean): string {
  if (showTranslated && article.translated_title) return article.translated_title
  return article.title
}

export function displayArticleSummary(article: ArticleItem, showTranslated: boolean): string {
  if (showTranslated && article.translated_summary) return article.translated_summary
  return article.summary || ''
}

export function formatDateKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function formatDayKey(key: string, locale: string, weekdayOnly = false): string {
  const date = new Date(key + 'T12:00:00')
  if (Number.isNaN(date.getTime())) return key
  return date.toLocaleDateString(locale, weekdayOnly ? { weekday: 'long' } : { dateStyle: 'medium' })
}

// 旧版快照只提供中文周期标签。未知值保留原文。
export function formatPeriod(label: string, locale: string): string {
  if (locale === 'zh-Hans') return label
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  if (label === '上周今天') return relative.format(-1, 'week')
  if (label === '上月今天') return relative.format(-1, 'month')
  const years = /^(\d+) 年前今天$/.exec(label)
  return years ? relative.format(-Number(years[1]), 'year') : label
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  const dt = new Date(y, (m || 1) - 1, d || 1)
  dt.setDate(dt.getDate() + deltaDays)
  return formatDateKey(dt)
}

export function formatFrequency(value: string, t: ReturnType<typeof useUI>): string {
  if (value === '近 30 天首次更新') return t('stream_first')
  const match = /^近 30 天仅更 (\d+) 篇$/.exec(value)
  return match ? t('stream_count', { n: match[1] }) : value
}

export function buildTodayMarkdown(snapshot: SnapshotResult, t: ReturnType<typeof useUI>, locale: string): string {
  const lines: string[] = []
  const { stats, date_key: date } = snapshot
  const heading = locale === 'zh-Hans'
    ? `${date}（${snapshot.weekday}）`
    : `${formatDayKey(date, locale)} · ${formatDayKey(date, locale, true)}`
  const days = locale === 'zh-Hans' ? `${stats.streak_days} 天` : stats.streak_days.toLocaleString(locale, { style: 'unit', unit: 'day' })
  lines.push(`# ${t('press_daily')} · ${heading}`)
  lines.push('')
  lines.push(`- ${t('hub_new')} · ${stats.total_articles.toLocaleString(locale)} · ${t('unread')} ${stats.unread_articles.toLocaleString(locale)} / ${t('article_read')} ${stats.read_articles.toLocaleString(locale)}`)
  lines.push(`- ${t('stream_duration')} · ${formatDuration(stats.reading_seconds, locale)} · ${t('press_streak', { days })}`)
  lines.push('')

  if (snapshot.briefing?.report) {
    lines.push('## ' + t('module_briefing'))
    lines.push('')
    lines.push(snapshot.briefing.report.summary.text)
    lines.push('')
    if (snapshot.briefing.report.highlights?.length) {
      lines.push('### ' + t('press_headlines'))
      for (const h of snapshot.briefing.report.highlights) {
        lines.push(`- ${h.text}`)
      }
      lines.push('')
    }
  }

  if (snapshot.picks?.length) {
    lines.push('## ' + t('module_picks'))
    lines.push('')
    for (const p of snapshot.picks) {
      const meta = [p.feed_title, p.read_minutes.toLocaleString(locale, { style: 'unit', unit: 'minute' }), p.score != null ? `${t('stream_score')} ${p.score.toLocaleString(locale)}` : ''].filter(Boolean).join(' · ')
      lines.push(`- [${p.title}](${p.url || '#'}) · ${meta}`)
      if (p.pick_reason || p.summary) {
        lines.push(`  > ${p.pick_reason || p.summary}`)
      }
    }
    lines.push('')
  }

  if (snapshot.rare_gems?.length) {
    lines.push('## ' + t('module_rare_gems'))
    lines.push('')
    for (const g of snapshot.rare_gems) {
      lines.push(`- [${g.article.title}](${g.article.url || '#'}) — ${g.article.feed_title} · ${formatFrequency(g.frequency_note, t)}`)
    }
    lines.push('')
  }

  if (snapshot.today_notes?.length) {
    lines.push('## ' + t('module_today_notes'))
    lines.push('')
    for (const n of snapshot.today_notes) {
      lines.push(`- **${n.article_title}**`)
      lines.push(`  > ${n.quote}`)
      if (n.note) lines.push(`  - ${t('note_note')} · ${n.note}`)
    }
    lines.push('')
  }

  return lines.join('\n')
}

export interface TodayViewSharedProps {
  snapshot: SnapshotResult
  visibleModules: Set<TodayModuleId>
  onOpenArticle: (articleId: string, highlightId?: string) => void
  onToggleRead: (article: ArticleItem) => void
  onToggleFavorite: (article: ArticleItem) => void
  onMarkAllRead: (articleIds: string[], label: string) => void
  onGenerateBriefing: (force?: boolean) => void
  briefingPending: boolean
  briefingError: string | null
  onAskAI: (prompt?: string) => void
  onNextReadLater: () => void
  onOpenSaveURL: () => void
  onOpenStats: () => void
  onRetryFeed: (feedId: string) => void
  onSelectDate: (dateKey: string) => void
  onRefreshFeeds: () => void
  showImages: boolean
}

export type { ArticleItem, BriefingData }
