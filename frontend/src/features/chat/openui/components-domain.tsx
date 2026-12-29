import { canInstallMarketSkill } from '@/features/settings/marketplace/skill-source'
import { useLocale, useUI } from '@/i18n'
import { defineComponent, useTriggerAction } from '@openuidev/react-lang'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Blocks, Bookmark, CalendarClock, Check, Clock, Download, ExternalLink, FileText, Flame, FolderOpen, Gem, Globe, Layers, Plus, Rss, Sparkles, Star, Terminal, Webhook } from 'lucide-react'
import { z } from 'zod/v4'
import { FileTypeIcon } from '@/components/FileTypeIcon'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { Progress } from '@/components/ui/progress'
import { FeedIcon } from '@/features/feeds/FeedIcon'
import { feedsQueryKey, rssAPI } from '@/lib/rss-api'
import { cn } from '@/lib/utils'
import { useWorkspace } from '@/stores/workspace'
import * as appagentAPI from '../../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/api'
import { TranslatedMarketText, useMarketAutoTranslate } from '@/features/settings/marketplace/useMarketTranslation'
import { OpenUIIcon } from './icon'
import { safeExternalURL } from '../markdown-links'
import { OpenUINestedSurface, useOpenUINestedSurface } from './surface'

export const ArticleCardComponent = defineComponent({
  name: 'ArticleCard',
  description: 'Fealdhord article card with source, publish time, AI score, summary, and click-to-open reader action.',
  props: z.object({
    title: z.string(),
    articleId: z.string().optional().describe('Fealdhord internal article ID to open in reader'),
    feedName: z.string().optional(),
    publishedAt: z.string().optional(),
    summary: z.string().optional(),
    score: z.number().optional().describe('AI evaluation score, e.g. 88'),
    url: z.string().optional().describe('External URL fallback if articleId is absent'),
    favorited: z.boolean().optional(),
    unread: z.boolean().optional(),
    tags: z.array(z.string()).optional(),
    compact: z.boolean().optional(),
  }),
  component: function ArticleCardView({ props }) {
    const uiText = useUI()
    const triggerAction = useTriggerAction()
    const nested = useOpenUINestedSurface()
    const interactive = Boolean(props.articleId || props.url)

    function handleOpen() {
      if (props.articleId) {
        triggerAction(props.title, undefined, {
          steps: [{ type: 'custom_action', name: 'OpenArticle', params: { articleId: props.articleId, title: props.title } }],
        })
      } else if (props.url) {
        triggerAction(props.title, undefined, {
          type: 'open_url',
          params: { url: props.url },
        })
      }
    }

    const hasScore = typeof props.score === 'number' && Number.isFinite(props.score)
    const scoreTone =
      hasScore
        ? props.score! >= 80
          ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
          : props.score! >= 60
            ? 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25'
            : 'bg-muted text-muted-foreground border-border'
        : ''

    return (
      <article
        onClick={interactive ? handleOpen : undefined}
        onKeyDown={
          interactive
            ? e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  handleOpen()
                }
              }
            : undefined
        }
        role={interactive ? 'button' : undefined}
        tabIndex={interactive ? 0 : undefined}
        className={cn(
          'group min-w-0 text-left transition-colors',
          nested
            ? (props.compact ? 'px-4 py-2.5' : 'px-4 py-3')
            : cn('rounded-xl border border-border/75 bg-card', props.compact ? 'px-3.5 py-2.5' : 'px-4 py-3'),
          interactive && (nested
            ? 'cursor-pointer hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-ring'
            : 'cursor-pointer hover:border-primary/40 hover:bg-muted/30 focus-visible:outline-2 focus-visible:outline-ring'),
        )}
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 items-start gap-2">
            {props.unread && <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-(--unread-indicator)" aria-label={uiText('unread')} />}
            <h5 className="line-clamp-2 text-[13px] font-medium leading-snug text-foreground group-hover:text-primary">
              {props.title}
            </h5>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {props.favorited && <Bookmark className="size-3.5 fill-amber-400 text-amber-500" aria-label={uiText('article_saved')} />}
            {hasScore && (
              <span className={cn('rounded-full border px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums', scoreTone)}>
                {props.score}
              </span>
            )}
            {interactive && (
              <ExternalLink className="size-3 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
            )}
          </div>
        </div>
        {(props.feedName || props.publishedAt) && (
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
            {props.feedName && (
              <span className="inline-flex items-center gap-1 truncate">
                <Rss className="size-3 shrink-0" />
                <span className="truncate">{props.feedName}</span>
              </span>
            )}
            {props.publishedAt && <span className="tabular-nums">{props.publishedAt}</span>}
          </div>
        )}
        {!props.compact && props.summary && (
          <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-muted-foreground">{props.summary}</p>
        )}
        {props.tags && props.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {props.tags.slice(0, 6).map(tag => (
              <span key={tag} className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                {tag}
              </span>
            ))}
          </div>
        )}
      </article>
    )
  },
})

export const ArticleListComponent = defineComponent({
  name: 'ArticleList',
  description: 'Curated list container for displaying multiple ArticleCard entries with header and count.',
  props: z.object({
    title: z.string(),
    items: z.array(ArticleCardComponent.ref).describe('ArticleCard items'),
    subtitle: z.string().optional(),
    icon: z.string().optional(),
  }),
  component: function ArticleListView({ props, renderNode }) {
    const uiText = useUI()
    const locale = useLocale()
    const items = props.items ?? []
    return (
      <section className="min-w-0 overflow-hidden rounded-xl border border-border/75 bg-card">
        <header className="flex items-center justify-between gap-2 border-b border-border/60 px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <OpenUIIcon name={props.icon || 'newspaper'} className="size-4 text-muted-foreground" />
            <div className="min-w-0">
              <h4 className="truncate text-[13px] font-semibold text-foreground">{props.title}</h4>
              {props.subtitle && <p className="truncate text-[11px] text-muted-foreground">{props.subtitle}</p>}
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-muted/70 px-2 py-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
            {uiText('brief_count', { n: items.length.toLocaleString(locale) })}
          </span>
        </header>
        <OpenUINestedSurface.Provider value={true}>
          <div className="divide-y divide-border/55">
            {items.map((item, idx) => (
              <div key={idx}>{renderNode(item)}</div>
            ))}
          </div>
        </OpenUINestedSurface.Provider>
      </section>
    )
  },
})

export const FeedCardComponent = defineComponent({
  name: 'FeedCard',
  description: 'Fealdhord RSS feed card showing feed name, category, unread count, and click-to-open feed action.',
  props: z.object({
    title: z.string(),
    feedId: z.string().optional(),
    category: z.string().optional(),
    description: z.string().optional(),
    unreadCount: z.number().int().optional(),
    icon: z.string().optional(),
  }),
  component: function FeedCardView({ props }) {
    const uiText = useUI()
    const locale = useLocale()
    const triggerAction = useTriggerAction()
    const nested = useOpenUINestedSurface()
    const interactive = Boolean(props.feedId)

    function handleOpen() {
      if (!props.feedId) return
      triggerAction(props.title, undefined, {
        steps: [{ type: 'custom_action', name: 'OpenFeed', params: { feedId: props.feedId, title: props.title } }],
      })
    }

    return (
      <div
        role={interactive ? 'button' : undefined}
        tabIndex={interactive ? 0 : undefined}
        onClick={interactive ? handleOpen : undefined}
        onKeyDown={
          interactive
            ? e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  handleOpen()
                }
              }
            : undefined
        }
        className={cn(
          'flex min-w-0 items-start gap-2.5',
          nested ? 'px-4 py-2.5' : 'rounded-xl border border-border/75 bg-card px-3.5 py-2.5',
          interactive && (nested ? 'cursor-pointer transition-colors hover:bg-muted/40' : 'cursor-pointer transition-colors hover:border-primary/40 hover:bg-muted/30'),
        )}
      >
        <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
          {props.icon ? <OpenUIIcon name={props.icon} className="size-4" /> : <Rss className="size-4" />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs font-semibold text-foreground">{props.title}</span>
            {typeof props.unreadCount === 'number' && Number.isFinite(props.unreadCount) && (
              <span className="shrink-0 rounded-full bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-primary tabular-nums">
                {uiText('palette_unread', { n: props.unreadCount.toLocaleString(locale) })}
              </span>
            )}
          </div>
          {props.category && (
            <div className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
              <FolderOpen className="size-3" />
              <span>{props.category}</span>
            </div>
          )}
          {props.description && <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">{props.description}</p>}
        </div>
      </div>
    )
  },
})

const highlightColorBars: Record<string, string> = {
  yellow: 'border-l-amber-400 bg-amber-500/6',
  green: 'border-l-emerald-500 bg-emerald-500/6',
  blue: 'border-l-blue-500 bg-blue-500/6',
  pink: 'border-l-pink-500 bg-pink-500/6',
  purple: 'border-l-violet-500 bg-violet-500/6',
}

export const HighlightCardComponent = defineComponent({
  name: 'HighlightCard',
  description: 'Article highlight quote and user annotation card with optional jump-to-article link.',
  props: z.object({
    quote: z.string().describe('Highlighted passage from the article'),
    note: z.string().optional().describe('User annotation or AI commentary'),
    articleTitle: z.string().optional(),
    articleId: z.string().optional(),
    color: z.enum(['yellow', 'green', 'blue', 'pink', 'purple']).optional(),
    createdAt: z.string().optional(),
  }),
  component: function HighlightCardView({ props }) {
    const triggerAction = useTriggerAction()
    const nested = useOpenUINestedSurface()
    const barClass = highlightColorBars[props.color ?? 'yellow'] ?? highlightColorBars.yellow
    return (
      <figure className={cn('min-w-0 space-y-2', nested ? 'px-4 py-3' : 'rounded-xl border border-border/75 bg-card p-3.5')}>
        <blockquote className={cn('rounded-r-lg border-l-3 px-3 py-2 text-xs leading-relaxed text-foreground', barClass)}>
          {props.quote}
        </blockquote>
        {props.note && <p className="text-xs leading-relaxed text-muted-foreground">{props.note}</p>}
        {(props.articleTitle || props.createdAt) && (
          <figcaption className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
            {props.articleTitle ? (
              props.articleId ? (
                <button
                  type="button"
                  onClick={() =>
                    triggerAction(props.articleTitle || '打开文章', undefined, {
                      steps: [{ type: 'custom_action', name: 'OpenArticle', params: { articleId: props.articleId, title: props.articleTitle } }],
                    })
                  }
                  className="inline-flex min-w-0 items-center gap-1 text-left font-medium text-primary hover:underline"
                >
                  <FileText className="size-3 shrink-0" />
                  <span className="truncate">{props.articleTitle}</span>
                </button>
              ) : (
                <span className="truncate">{props.articleTitle}</span>
              )
            ) : (
              <span />
            )}
            {props.createdAt && <span className="tabular-nums">{props.createdAt}</span>}
          </figcaption>
        )}
      </figure>
    )
  },
})

const verdictLabels: Record<string, { label: Parameters<ReturnType<typeof useUI>>[0]; cls: string }> = {
  recommended: { label: 'domain_strong', cls: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25' },
  worth_reading: { label: 'overview_worth', cls: 'bg-blue-500/12 text-blue-700 dark:text-blue-300 border-blue-500/25' },
  neutral: { label: 'domain_neutral', cls: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25' },
  skip: { label: 'domain_skip', cls: 'bg-muted text-muted-foreground border-border' },
}

export const ScoreBreakdownComponent = defineComponent({
  name: 'ScoreBreakdown',
  description: 'Multi-dimensional AI evaluation card with overall score, verdict badge, and per-dimension progress bars.',
  props: z.object({
    title: z.string().optional(),
    totalScore: z.number(),
    maxScore: z.number().optional(),
    verdict: z.enum(['recommended', 'worth_reading', 'neutral', 'skip']).optional(),
    summary: z.string().optional(),
    dimensions: z.array(
      z.object({
        label: z.string(),
        score: z.number(),
        max: z.number().optional(),
        reason: z.string().optional(),
      }),
    ),
  }),
  component: function AssessmentView({ props }) {
    const uiText = useUI()
    const maxScore = props.maxScore && props.maxScore > 0 ? props.maxScore : 100
    const verdict = props.verdict ? verdictLabels[props.verdict] : undefined
    return (
      <section className="min-w-0 space-y-3 rounded-xl border border-border/80 bg-card p-3.5 shadow-xs">
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Star className="size-3.5 fill-amber-400 text-amber-500" />
              <span>{props.title || uiText('domain_overall')}</span>
            </div>
            {props.summary && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{props.summary}</p>}
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <span className="font-mono text-lg font-bold leading-none text-foreground tabular-nums">
              {props.totalScore}
              <span className="text-[11px] font-normal text-muted-foreground">/{maxScore}</span>
            </span>
            {verdict && (
              <span className={cn('rounded-full border px-2 py-0.5 text-[10px] font-medium', verdict.cls)}>
                {uiText(verdict.label)}
              </span>
            )}
          </div>
        </header>
        <div className="space-y-2.5">
          {(props.dimensions ?? []).map((dim, idx) => {
            const dimMax = dim.max && dim.max > 0 ? dim.max : 100
            return (
              <div key={idx} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-foreground">{dim.label}</span>
                  <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                    {dim.score}/{dimMax}
                  </span>
                </div>
                <Progress value={dim.score} max={dimMax} />
                {dim.reason && <p className="text-[11px] text-muted-foreground">{dim.reason}</p>}
              </div>
            )
          })}
        </div>
      </section>
    )
  },
})

export const BriefingCardComponent = defineComponent({
  name: 'BriefingCard',
  description: 'Daily/weekly reading briefing header card with period, coverage counts, key takeaways, and optional nested items.',
  props: z.object({
    title: z.string(),
    period: z.string().optional().describe('Date or time range, e.g. 2026-12-03 ~ 12-10'),
    summary: z.string().optional(),
    highlights: z.array(z.string()).describe('Key takeaway bullet points'),
    stats: z
      .array(
        z.object({
          label: z.string(),
          value: z.union([z.string(), z.number()]),
        }),
      )
      .optional(),
    children: z.array(z.any()).optional(),
  }),
  component: ({ props, renderNode }) => (
    <section className="min-w-0 space-y-2.5 rounded-xl border border-border/75 bg-muted/25 px-4 py-3.5">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[13px] font-semibold text-foreground">
            <Sparkles className="size-3.5 text-primary" />
            <span>{props.title}</span>
          </div>
          {props.period && <p className="mt-0.5 text-[11px] text-muted-foreground">{props.period}</p>}
        </div>
        {props.stats && props.stats.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {props.stats.map((st, idx) => (
              <span key={idx} className="rounded-md bg-background/80 px-2 py-0.5 text-[11px] text-foreground ring-1 ring-border/60">
                <span className="text-muted-foreground">{st.label} </span>
                <span className="font-mono font-semibold tabular-nums">{String(st.value)}</span>
              </span>
            ))}
          </div>
        )}
      </header>
      {props.summary && <p className="text-xs leading-relaxed text-muted-foreground">{props.summary}</p>}
      {(props.highlights ?? []).length > 0 && (
        <ul className="space-y-1.5 text-xs leading-relaxed text-foreground">
          {props.highlights.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-primary/70" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}
      {props.children && props.children.length > 0 && (
        <OpenUINestedSurface.Provider value={true}>
          <div className="divide-y divide-border/55 border-t border-border/55 pt-1">
            {props.children.map((child, idx) => (
              <div key={idx}>{renderNode(child)}</div>
            ))}
          </div>
        </OpenUINestedSurface.Provider>
      )}
    </section>
  ),
})

export const WorkspaceFileCardComponent = defineComponent({
  name: 'WorkspaceFileCard',
  description: 'Workspace artifact file card with Material file icon and click-to-preview in the workspace panel.',
  props: z.object({
    path: z.string().describe('Workspace file path'),
    name: z.string().optional().describe('Display file name'),
    description: z.string().optional(),
    badge: z.string().optional(),
  }),
  component: function WorkspaceFileCardView({ props }) {
    const triggerAction = useTriggerAction()
    const nested = useOpenUINestedSurface()
    const displayName = props.name || props.path.split(/[\\/]/).pop() || props.path
    return (
      <button
        type="button"
        onClick={() =>
          triggerAction(`打开文件 ${displayName}`, undefined, {
            steps: [{ type: 'custom_action', name: 'OpenFile', params: { path: props.path } }],
          })
        }
        className={cn(
          'flex w-full min-w-0 items-center gap-2.5 text-left transition-colors',
          nested
            ? 'px-4 py-2.5 hover:bg-muted/40'
            : 'rounded-xl border border-border/75 bg-card px-3.5 py-2.5 hover:border-primary/40 hover:bg-muted/35',
        )}
      >
        <FileTypeIcon name={displayName} className="size-5 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-xs font-semibold text-foreground">{displayName}</span>
            {props.badge && (
              <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                {props.badge}
              </span>
            )}
          </div>
          <div className="truncate font-mono text-[11px] text-muted-foreground">{props.path}</div>
          {props.description && <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">{props.description}</p>}
        </div>
      </button>
    )
  },
})

export const StatsRowComponent = defineComponent({
  name: 'StatsRow',
  description: 'Compact responsive row of reading or AI usage statistics.',
  props: z.object({
    items: z.array(
      z.object({
        label: z.string(),
        value: z.union([z.string(), z.number()]),
        unit: z.string().optional(),
        icon: z.string().optional(),
        delta: z.string().optional(),
      }),
    ),
  }),
  component: ({ props }) => {
    const items = props.items ?? []
    if (items.length === 0) return null
    return (
      <div
        className="grid overflow-hidden rounded-xl border border-border/75 bg-card divide-y divide-border/55 sm:divide-y-0 sm:divide-x"
        style={{ gridTemplateColumns: `repeat(${Math.min(4, items.length)}, minmax(0, 1fr))` }}
      >
        {items.map((item, idx) => (
          <div key={idx} className="min-w-0 px-3.5 py-2.5">
            <div className="flex items-center justify-between gap-1.5 text-[11px] text-muted-foreground">
              <span className="truncate">{item.label}</span>
              {item.icon && <OpenUIIcon name={item.icon} className="size-3.5 opacity-70" />}
            </div>
            <div className="mt-1 flex items-baseline gap-1">
              <span className="font-mono text-base font-semibold text-foreground tabular-nums">{String(item.value)}</span>
              {item.unit && <span className="text-[11px] text-muted-foreground">{item.unit}</span>}
              {item.delta && <span className="ml-auto truncate text-[10px] text-muted-foreground tabular-nums">{item.delta}</span>}
            </div>
          </div>
        ))}
      </div>
    )
  },
})

function normalizeFeedURLForMatch(raw?: string): string {
  const safe = safeExternalURL(raw)
  if (!safe) return ''
  try {
    const parsed = new URL(safe)
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '')
    const path = parsed.pathname.replace(/\/+$/, '')
    return `${host}${path}${parsed.search}`
  } catch {
    return safe.trim().toLowerCase().replace(/\/+$/, '')
  }
}

function extractFeedHost(raw?: string): string {
  const safe = safeExternalURL(raw)
  if (!safe) return ''
  try {
    return new URL(safe).hostname.replace(/^www\./, '')
  } catch {
    return safe
  }
}

export const FeedSubscribeCardComponent = defineComponent({
  name: 'FeedSubscribeCard',
  description: 'Recommended RSS feed item with site favicon and trailing + button to open Add Feed dialog.',
  props: z.object({
    title: z.string(),
    url: z.string().describe('Verified feed URL'),
    description: z.string().optional(),
    category: z.string().optional(),
    frequency: z.string().optional(),
    badge: z.string().optional(),
    icon: z.string().optional(),
  }),
  component: function FeedSubscribeCardView({ props }) {
    const uiText = useUI()
    const triggerAction = useTriggerAction()
    const nested = useOpenUINestedSurface()
    const prefs = useWorkspace(state => state.preferences)
    const allowIcons = prefs?.remote_images !== 'never'
    const safeUrl = safeExternalURL(props.url)
    const normalizedUrl = normalizeFeedURLForMatch(safeUrl)
    const host = extractFeedHost(safeUrl)

    const feedsQuery = useQuery({
      queryKey: feedsQueryKey,
      queryFn: rssAPI.list,
      retry: false,
      staleTime: 30_000,
    })
    const subscribed = Boolean(
      normalizedUrl &&
      feedsQuery.data?.items?.some(
        feed => !feed.archived && normalizeFeedURLForMatch(feed.url) === normalizedUrl,
      ),
    )

    const iconQuery = useQuery({
      queryKey: ['rss', 'favicon', safeUrl ?? ''],
      queryFn: ({ signal }) => rssAPI.previewIcon(safeUrl!, signal),
      enabled: allowIcons && Boolean(safeUrl),
      staleTime: 5 * 60 * 1000,
      retry: false,
    })
    const favicon = allowIcons ? iconQuery.data : undefined

    const badge = typeof props.badge === 'string' && props.badge.trim() ? props.badge.trim() : undefined
    const category = typeof props.category === 'string' && props.category.trim() ? props.category.trim() : undefined
    const frequency = typeof props.frequency === 'string' && props.frequency.trim() ? props.frequency.trim() : undefined
    const description = typeof props.description === 'string' && props.description.trim() ? props.description.trim() : undefined

    function handleAdd() {
      if (!safeUrl) return
      triggerAction(`添加订阅 ${props.title}`, undefined, {
        steps: [
          {
            type: 'custom_action',
            name: 'AddFeed',
            params: {
              url: safeUrl,
              title: props.title,
              ...(category ? { category } : {}),
            },
          },
        ],
      })
    }

    return (
      <div
        className={cn(
          'flex min-w-0 items-center gap-3 transition-colors',
          nested
            ? 'px-4 py-3 hover:bg-muted/35'
            : 'rounded-xl border border-border/75 bg-card p-3.5 hover:border-primary/35',
        )}
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/40 text-foreground">
          {favicon ? (
            <FeedIcon data={favicon} />
          ) : props.icon ? (
            <OpenUIIcon name={props.icon} className="size-4 text-muted-foreground" />
          ) : (
            <Rss className="size-4 text-muted-foreground" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="truncate text-[13px] font-semibold text-foreground">{props.title}</span>
            {badge && (
              <span className="shrink-0 rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                {badge}
              </span>
            )}
          </div>
          {description && (
            <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{description}</p>
          )}
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-muted-foreground">
            {host && <span className="truncate font-mono text-[10.5px] opacity-85">{host}</span>}
            {category && (
              <span className="inline-flex items-center gap-1">
                <FolderOpen className="size-3 shrink-0" />
                <span>{category}</span>
              </span>
            )}
            {frequency && (
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3 shrink-0" />
                <span>{frequency}</span>
              </span>
            )}
          </div>
        </div>
        <div className="shrink-0">
          {subscribed ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
              <Check className="size-3" />
              <span>{uiText('feed_subscribed')}</span>
            </span>
          ) : (
            <SimpleTooltip content={uiText('common_subscribe')}>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={!safeUrl}
                aria-label={uiText('domain_add', { name: props.title })}
                onClick={handleAdd}
                className="rounded-lg hover:border-primary/50 hover:bg-primary/8 hover:text-primary"
              >
                <Plus className="size-4" />
              </Button>
            </SimpleTooltip>
          )}
        </div>
      </div>
    )
  },
})

export const FeedSubscribeListComponent = defineComponent({
  name: 'FeedSubscribeList',
  description: 'Recommended RSS feed container (list or 2-col grid) with site favicons and + subscribe buttons.',
  props: z.object({
    title: z.string(),
    items: z.array(FeedSubscribeCardComponent.ref),
    subtitle: z.string().optional(),
    icon: z.string().optional(),
    layout: z.enum(['list', 'grid']).optional(),
  }),
  component: function FeedListView({ props, renderNode }) {
    const uiText = useUI()
    const locale = useLocale()
    const items = props.items ?? []
    const isGrid = props.layout === 'grid'

    if (isGrid) {
      return (
        <section className="min-w-0 space-y-2.5">
          <header className="flex items-center justify-between gap-2 px-0.5">
            <div className="flex min-w-0 items-center gap-2">
              <OpenUIIcon name={props.icon || 'rss'} className="size-4 text-muted-foreground" />
              <div className="min-w-0">
                <h4 className="truncate text-[13px] font-semibold text-foreground">{props.title}</h4>
                {props.subtitle && <p className="truncate text-[11px] text-muted-foreground">{props.subtitle}</p>}
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-muted/70 px-2 py-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
              {uiText('domain_sources', { n: items.length.toLocaleString(locale) })}
            </span>
          </header>
          <OpenUINestedSurface.Provider value={false}>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {items.map((item, idx) => (
                <div key={idx} className="min-w-0">{renderNode(item)}</div>
              ))}
            </div>
          </OpenUINestedSurface.Provider>
        </section>
      )
    }

    return (
      <section className="min-w-0 overflow-hidden rounded-xl border border-border/75 bg-card">
        <header className="flex items-center justify-between gap-2 border-b border-border/60 px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <OpenUIIcon name={props.icon || 'rss'} className="size-4 text-muted-foreground" />
            <div className="min-w-0">
              <h4 className="truncate text-[13px] font-semibold text-foreground">{props.title}</h4>
              {props.subtitle && <p className="truncate text-[11px] text-muted-foreground">{props.subtitle}</p>}
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-muted/70 px-2 py-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
            {uiText('domain_sources', { n: items.length.toLocaleString(locale) })}
          </span>
        </header>
        <OpenUINestedSurface.Provider value={true}>
          <div className="divide-y divide-border/55">
            {items.map((item, idx) => (
              <div key={idx}>{renderNode(item)}</div>
            ))}
          </div>
        </OpenUINestedSurface.Provider>
      </section>
    )
  },
})

export const DailyDigestCardComponent = defineComponent({
  name: 'DailyDigestCard',
  description: 'Fealdhord Today daily digest card showing date, overall summary, key highlights, topic tags, and optional follow-up prompt.',
  props: z.object({
    date: z.string().describe('Date string such as 2026-12-13'),
    summary: z.string().describe('Core overview summary for the day'),
    highlights: z.array(z.string()).optional().describe('Key bullet highlights'),
    topics: z.array(z.string()).optional().describe('Short topic hashtags'),
    followUpPrompt: z.string().optional().describe('Optional follow-up question button sent back to assistant'),
  }),
  component: function DailyDigestCardView({ props }) {
    const uiText = useUI()
    const triggerAction = useTriggerAction()
    return (
      <section className="min-w-0 rounded-xl border border-primary/25 bg-card p-4">
        <header className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-primary" />
            <h4 className="text-[13px] font-semibold text-foreground">{uiText('module_briefing')}</h4>
          </div>
          <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
            {props.date}
          </span>
        </header>
        <p className="text-[13px] leading-relaxed text-foreground/95">{props.summary}</p>
        {props.highlights && props.highlights.length > 0 && (
          <ul className="mt-2.5 space-y-1.5 border-t border-border/50 pt-2.5">
            {props.highlights.slice(0, 6).map((item, idx) => (
              <li key={idx} className="flex items-start gap-2 text-xs leading-relaxed text-foreground/90">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary/70" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )}
        {props.topics && props.topics.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {props.topics.slice(0, 6).map(topic => (
              <span key={topic} className="rounded-full border border-border/75 bg-muted/60 px-2 py-0.5 text-[11px] text-foreground">
                # {topic}
              </span>
            ))}
          </div>
        )}
        {props.followUpPrompt && (
          <div className="mt-3 border-t border-border/50 pt-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 gap-1.5 text-xs"
              onClick={() => triggerAction(props.followUpPrompt!, undefined, { type: 'continue_conversation', params: { message: props.followUpPrompt! } })}
            >
              <Sparkles className="size-3" />
              {props.followUpPrompt}
            </Button>
          </div>
        )}
      </section>
    )
  },
})

export const TopicClusterCardComponent = defineComponent({
  name: 'TopicClusterCard',
  description: 'Cross-source topic cluster card grouping multiple articles covering the same event or theme.',
  props: z.object({
    topic: z.string(),
    summary: z.string().optional(),
    articles: z.array(
      z.object({
        title: z.string(),
        articleId: z.string().optional(),
        feedName: z.string().optional(),
        url: z.string().optional(),
      }),
    ),
  }),
  component: function TopicClusterCardView({ props }) {
    const uiText = useUI()
    const locale = useLocale()
    const triggerAction = useTriggerAction()
    const items = props.articles ?? []
    return (
      <section className="min-w-0 rounded-xl border border-border/75 bg-card p-3.5">
        <header className="mb-2 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <Layers className="size-4 shrink-0 text-primary" />
            <h4 className="truncate text-[13px] font-semibold text-foreground">{props.topic}</h4>
          </div>
          <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground tabular-nums">
            {uiText('brief_count', { n: items.length.toLocaleString(locale) })}
          </span>
        </header>
        {props.summary && <p className="mb-2.5 text-xs leading-relaxed text-muted-foreground">{props.summary}</p>}
        <div className="space-y-1.5">
          {items.map((a, idx) => {
            const clickable = Boolean(a.articleId || a.url)
            return (
              <button
                key={`${a.articleId ?? a.title}-${idx}`}
                type="button"
                disabled={!clickable}
                onClick={() => {
                  if (a.articleId) {
                    triggerAction(a.title, undefined, {
                      steps: [{ type: 'custom_action', name: 'OpenArticle', params: { articleId: a.articleId, title: a.title } }],
                    })
                  } else if (a.url) {
                    triggerAction(a.title, undefined, { type: 'open_url', params: { url: a.url } })
                  }
                }}
                className={cn(
                  'group flex w-full items-baseline justify-between gap-2 rounded-lg px-2 py-1 text-left text-xs',
                  clickable && 'cursor-pointer hover:bg-muted/50 hover:text-primary',
                )}
              >
                <span className="line-clamp-1 flex-1 text-foreground/95 group-hover:text-primary">{a.title}</span>
                {a.feedName && <span className="max-w-28 shrink-0 truncate text-[11px] text-muted-foreground">{a.feedName}</span>}
              </button>
            )
          })}
        </div>
      </section>
    )
  },
})

export const ReadingPaceCardComponent = defineComponent({
  name: 'ReadingPaceCard',
  description: 'Reading pace and weekly streak card showing read count, total duration, streak days, and 7-day bars.',
  props: z.object({
    readCount: z.number(),
    totalCount: z.number().optional(),
    readingMinutes: z.number(),
    streakDays: z.number(),
    weekDays: z
      .array(
        z.object({
          label: z.string(),
          minutes: z.number(),
          active: z.boolean().optional(),
        }),
      )
      .optional(),
  }),
  component: function ReadingPaceCardView({ props }) {
    const uiText = useUI()
    const locale = useLocale()
    const pct = props.totalCount && props.totalCount > 0 ? Math.min(100, Math.round((props.readCount / props.totalCount) * 100)) : 100
    const days = props.weekDays ?? []
    const maxMin = Math.max(5, ...days.map(d => d.minutes))
    return (
      <section className="min-w-0 space-y-3 rounded-xl border border-border/75 bg-card p-3.5">
        <header className="flex items-center gap-2">
          <Flame className="size-4 text-primary" />
          <h4 className="text-[13px] font-semibold text-foreground">{uiText('domain_pace')}</h4>
        </header>
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-lg bg-muted/45 p-2">
            <div className="text-[11px] text-muted-foreground">{uiText('article_read')}</div>
            <div className="text-base font-semibold tabular-nums text-foreground">
              {props.readCount.toLocaleString(locale)}
              {props.totalCount != null && <span className="text-xs font-normal text-muted-foreground">/{props.totalCount.toLocaleString(locale)}</span>}
            </div>
          </div>
          <div className="rounded-lg bg-muted/45 p-2">
            <div className="text-[11px] text-muted-foreground">{uiText('domain_time')}</div>
            <div className="text-base font-semibold tabular-nums text-foreground">{props.readingMinutes.toLocaleString(locale, { style: 'unit', unit: 'minute' })}</div>
          </div>
          <div className="rounded-lg bg-muted/45 p-2">
            <div className="text-[11px] text-muted-foreground">{uiText('domain_streak')}</div>
            <div className="text-base font-semibold tabular-nums text-foreground">{uiText('prefs_days', { total: props.streakDays.toLocaleString(locale) })}</div>
          </div>
        </div>
        {props.totalCount != null && <Progress value={pct} className="h-1.5" />}
        {days.length > 0 && (
          <div className="grid grid-cols-7 gap-1.5">
            {days.slice(0, 7).map((d, idx) => {
              const h = d.minutes > 0 ? Math.max(18, Math.round((d.minutes / maxMin) * 100)) : 8
              return (
                <div key={`${d.label}-${idx}`} className="flex flex-col items-center gap-1">
                  <div className="flex h-9 w-full items-end justify-center rounded bg-muted/40 p-1">
                    <div className={cn('w-full rounded-sm', d.active || d.minutes > 0 ? 'bg-primary' : 'bg-muted-foreground/20')} style={{ height: `${h}%` }} />
                  </div>
                  <span className="text-[10px] text-muted-foreground">{d.label}</span>
                </div>
              )
            })}
          </div>
        )}
      </section>
    )
  },
})

export const OnThisDayCardComponent = defineComponent({
  name: 'OnThisDayCard',
  description: 'On This Day memory card resurfacing past favorites, highlights, or articles from prior years/months.',
  props: z.object({
    title: z.string().optional(),
    items: z.array(
      z.object({
        periodLabel: z.string().describe('e.g. 1 年前今天 / 上月今天'),
        title: z.string(),
        articleId: z.string().optional(),
        feedName: z.string().optional(),
        quote: z.string().optional(),
      }),
    ),
  }),
  component: function OnThisDayCardView({ props }) {
    const uiText = useUI()
    const triggerAction = useTriggerAction()
    const items = props.items ?? []
    return (
      <section className="min-w-0 rounded-xl border border-border/75 bg-card p-3.5">
        <header className="mb-2.5 flex items-center gap-2">
          <CalendarClock className="size-4 text-primary" />
          <h4 className="text-[13px] font-semibold text-foreground">{props.title || uiText('module_on_this_day')}</h4>
        </header>
        <div className="space-y-2">
          {items.map((item, idx) => (
            <button
              key={`${item.articleId ?? item.title}-${idx}`}
              type="button"
              disabled={!item.articleId}
              onClick={() => {
                if (item.articleId) {
                  triggerAction(item.title, undefined, {
                    steps: [{ type: 'custom_action', name: 'OpenArticle', params: { articleId: item.articleId, title: item.title } }],
                  })
                }
              }}
              className={cn(
                'flex w-full flex-col gap-1 rounded-lg border border-border/60 bg-background/60 p-2.5 text-left',
                item.articleId && 'cursor-pointer hover:border-primary/40 hover:bg-muted/40',
              )}
            >
              <div className="flex items-center justify-between gap-2 text-[10px]">
                <span className="rounded-full bg-primary/10 px-2 py-0.5 font-medium text-primary">{item.periodLabel}</span>
                {item.feedName && <span className="truncate text-muted-foreground">{item.feedName}</span>}
              </div>
              <div className="line-clamp-1 text-xs font-medium text-foreground">{item.title}</div>
              {item.quote && <blockquote className="line-clamp-2 border-l-2 border-primary/50 pl-2 text-[11px] text-muted-foreground">{item.quote}</blockquote>}
            </button>
          ))}
        </div>
      </section>
    )
  },
})

export const RareGemCardComponent = defineComponent({
  name: 'RareGemCard',
  description: 'Rarely-updated high-value feed update card highlighting infrequent sources that published today.',
  props: z.object({
    title: z.string(),
    feedName: z.string(),
    frequencyNote: z.string().describe('e.g. 近 30 天首次更新'),
    articleId: z.string().optional(),
    summary: z.string().optional(),
  }),
  component: function RareGemCardView({ props }) {
    const triggerAction = useTriggerAction()
    const interactive = Boolean(props.articleId)
    return (
      <button
        type="button"
        disabled={!interactive}
        onClick={() => {
          if (props.articleId) {
            triggerAction(props.title, undefined, {
              steps: [{ type: 'custom_action', name: 'OpenArticle', params: { articleId: props.articleId, title: props.title } }],
            })
          }
        }}
        className={cn(
          'flex w-full items-start gap-2.5 rounded-xl border border-border/75 bg-card p-3 text-left',
          interactive && 'cursor-pointer transition-colors hover:border-primary/40 hover:bg-muted/35',
        )}
      >
        <Gem className="mt-0.5 size-4 shrink-0 text-amber-500" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs font-medium text-muted-foreground">{props.feedName}</span>
            <span className="shrink-0 rounded-full bg-amber-500/12 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">
              {props.frequencyNote}
            </span>
          </div>
          <div className="mt-0.5 line-clamp-2 text-[13px] font-medium text-foreground">{props.title}</div>
          {props.summary && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{props.summary}</p>}
        </div>
      </button>
    )
  },
})

function formatMarketCompact(n: number, locale: string): string {
  try {
    return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(n)
  } catch {
    return String(n)
  }
}

function OpenUIMCPServerIcon({ icon, name }: { icon?: string; name: string }) {
  const [failed, setFailed] = useState(false)
  const letter = (name.trim()[0] || 'M').toUpperCase()
  if (icon && !failed) {
    return (
      <img
        src={icon}
        alt=""
        loading="lazy"
        onError={() => setFailed(true)}
        className="size-8 shrink-0 rounded-lg border border-border/60 bg-background object-contain p-1"
      />
    )
  }
  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/60 text-xs font-semibold text-foreground/80">
      {letter}
    </span>
  )
}

export const MCPMarketCardComponent = defineComponent({
  name: 'MCPMarketCard',
  description: 'Marketplace MCP server card with metadata, repo/homepage links, and + install button.',
  props: z.object({
    name: z.string(),
    serverId: z.string(),
    provider: z.string().describe('featured or official'),
    description: z.string().optional(),
    author: z.string().optional(),
    stars: z.number().optional(),
    downloads: z.number().optional(),
    transports: z.array(z.string()).optional(),
    repoUrl: z.string().optional(),
    homepage: z.string().optional(),
    icon: z.string().optional(),
    installed: z.boolean().optional(),
  }),
  component: function MCPMarketCardView({ props }) {
    const uiText = useUI()
    const locale = useLocale()
    const triggerAction = useTriggerAction()
    const nested = useOpenUINestedSurface()
    const clients = useQuery({
      queryKey: ['ai-platform', 'clients'],
      queryFn: () => appagentAPI.MCPClients(),
      staleTime: 30_000,
      retry: false,
    })
    const installedLive = (clients.data ?? []).some(
      c =>
        c.config.source?.serverId === props.serverId ||
        c.config.source?.canonicalId === props.serverId,
    )
    const isInstalled = Boolean(props.installed || installedLive)
    useMarketAutoTranslate(props.description ? [props.description] : [])
    const safeRepo = safeExternalURL(props.repoUrl)
    const safeHome = safeExternalURL(props.homepage)

    function handleInstall() {
      triggerAction(props.name, undefined, {
        steps: [
          {
            type: 'custom_action',
            name: 'InstallMCP',
            params: { provider: props.provider || 'featured', serverId: props.serverId, name: props.name },
          },
        ],
      })
    }

    return (
      <div
        className={cn(
          'flex min-w-0 items-start gap-2.5 text-left transition-colors',
          nested ? 'px-4 py-3' : 'rounded-xl border border-border/75 bg-card p-3',
        )}
      >
        <OpenUIMCPServerIcon icon={props.icon} name={props.name} />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="truncate text-[13px] font-semibold text-foreground">{props.name}</span>
            {props.author && <span className="truncate text-[11px] text-muted-foreground">{props.author}</span>}
          </div>
          {props.description && (
            <TranslatedMarketText
              text={props.description}
              allowManual
              className="line-clamp-2 text-xs leading-relaxed text-muted-foreground"
              originalClassName="line-clamp-2"
            />
          )}
          <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-muted-foreground">
            {props.stars ? (
              <span className="inline-flex items-center gap-0.5 tabular-nums">
                <Star className="size-3" />
                {formatMarketCompact(props.stars, locale)}
              </span>
            ) : null}
            {props.downloads ? (
              <span className="inline-flex items-center gap-0.5 tabular-nums">
                <Download className="size-3" />
                {formatMarketCompact(props.downloads, locale)}
              </span>
            ) : null}
            {(props.transports ?? []).map(t => (
              <span key={t} className="inline-flex items-center gap-0.5 rounded bg-muted px-1.5 py-0.5 font-mono text-[10px]">
                {t === 'stdio' ? <Terminal className="size-2.5" /> : <Globe className="size-2.5" />}
                {t}
              </span>
            ))}
            {safeRepo && (
              <button
                type="button"
                onClick={() => triggerAction(props.name, undefined, { type: 'open_url', params: { url: safeRepo } })}
                className="inline-flex items-center gap-0.5 hover:text-primary"
                aria-label={uiText('market_openRepo')}
              >
                <ExternalLink className="size-3" />
              </button>
            )}
            {safeHome && (
              <button
                type="button"
                onClick={() => triggerAction(props.name, undefined, { type: 'open_url', params: { url: safeHome } })}
                className="inline-flex items-center gap-0.5 hover:text-primary"
                aria-label={uiText('market_openHomepage')}
              >
                <Globe className="size-3" />
              </button>
            )}
          </div>
        </div>
        <SimpleTooltip content={isInstalled ? uiText('market_addInstance') : uiText('market_reviewInstall')}>
          <Button
            type="button"
            size="xs"
            variant={isInstalled ? 'outline' : 'secondary'}
            className="shrink-0 gap-1"
            onClick={handleInstall}
          >
            {isInstalled ? <Check className="size-3 text-emerald-600" /> : <Plus className="size-3" />}
            <span>{isInstalled ? uiText('market_installed') : uiText('market_install')}</span>
          </Button>
        </SimpleTooltip>
      </div>
    )
  },
})

export const MCPMarketListComponent = defineComponent({
  name: 'MCPMarketList',
  description: 'Container for displaying marketplace MCPMarketCard items (list or 2-col grid).',
  props: z.object({
    title: z.string(),
    items: z.array(MCPMarketCardComponent.ref),
    subtitle: z.string().optional(),
    layout: z.enum(['list', 'grid']).optional(),
  }),
  component: function MCPMarketListView({ props, renderNode }) {
    const uiText = useUI()
    const locale = useLocale()
    const items = props.items ?? []
    const isGrid = props.layout === 'grid'
    return (
      <section className="min-w-0 overflow-hidden rounded-xl border border-border/75 bg-card">
        <header className="flex items-center justify-between gap-2 border-b border-border/60 px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <Webhook className="size-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0">
              <h4 className="truncate text-[13px] font-semibold text-foreground">{props.title}</h4>
              {props.subtitle && <p className="truncate text-[11px] text-muted-foreground">{props.subtitle}</p>}
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-muted/70 px-2 py-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
            {uiText('market_mcpCardCount', { n: items.length.toLocaleString(locale) })}
          </span>
        </header>
        {isGrid ? (
          <div className="grid gap-2.5 p-3 sm:grid-cols-2">
            {items.map((item, idx) => (
              <div key={idx}>{renderNode(item)}</div>
            ))}
          </div>
        ) : (
          <OpenUINestedSurface.Provider value={true}>
            <div className="divide-y divide-border/55">
              {items.map((item, idx) => (
                <div key={idx}>{renderNode(item)}</div>
              ))}
            </div>
          </OpenUINestedSurface.Provider>
        )}
      </section>
    )
  },
})

export const SkillMarketCardComponent = defineComponent({
  name: 'SkillMarketCard',
  description: 'Marketplace skills.sh skill card with installs, repo link, and + install button.',
  props: z.object({
    name: z.string(),
    source: z.string().describe('Repository owner/repo'),
    skillId: z.string(),
    installs: z.number().optional(),
    description: z.string().optional(),
    repoUrl: z.string().optional(),
    marketUrl: z.string().optional(),
    installable: z.boolean().optional(),
    installed: z.boolean().optional(),
  }),
  component: function SkillMarketCardView({ props }) {
    const uiText = useUI()
    const locale = useLocale()
    const triggerAction = useTriggerAction()
    const nested = useOpenUINestedSurface()
    const skills = useQuery({
      queryKey: ['ai-platform', 'skills'],
      queryFn: () => appagentAPI.Skills(),
      staleTime: 30_000,
      retry: false,
    })
    const installable = canInstallMarketSkill(props.source, props.installable)
    const expectedId = `${props.source}/${props.skillId}`
    const installedLive = (skills.data ?? []).some(s => s.source?.id === expectedId)
    const isInstalled = Boolean(props.installed || installedLive)
    useMarketAutoTranslate(props.description ? [props.description] : [])
    const fallbackRepo = props.source.includes('/')
      ? `https://github.com/${props.source}`
      : canInstallMarketSkill(props.source, props.installable)
        ? `https://${props.source}`
        : undefined
    const safeRepo = safeExternalURL(props.repoUrl || fallbackRepo)

    function handleInstall() {
      triggerAction(props.name, undefined, {
        steps: [
          {
            type: 'custom_action',
            name: 'InstallSkill',
            params: { source: props.source, skillId: props.skillId, name: props.name },
          },
        ],
      })
    }

    return (
      <div
        className={cn(
          'flex min-w-0 items-start gap-2.5 text-left transition-colors',
          nested ? 'px-4 py-3' : 'rounded-xl border border-border/75 bg-card p-3',
        )}
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/60 text-muted-foreground">
          <Blocks className="size-4" />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="truncate text-[13px] font-semibold text-foreground">{props.name}</span>
            <span className="truncate font-mono text-[11px] text-muted-foreground">{props.source}</span>
          </div>
          {props.description && (
            <TranslatedMarketText
              text={props.description}
              allowManual
              className="line-clamp-2 text-xs leading-relaxed text-muted-foreground"
              originalClassName="line-clamp-2"
            />
          )}
          <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-muted-foreground">
            {props.installs ? (
              <span className="inline-flex items-center gap-0.5 tabular-nums">
                <Download className="size-3" />
                {uiText('market_installs', { n: formatMarketCompact(props.installs, locale) })}
              </span>
            ) : null}
            {safeRepo && (
              <button
                type="button"
                onClick={() => triggerAction(props.name, undefined, { type: 'open_url', params: { url: safeRepo } })}
                className="inline-flex items-center gap-0.5 hover:text-primary"
                aria-label={uiText('market_openRepo')}
              >
                <ExternalLink className="size-3" />
              </button>
            )}
          </div>
        </div>
        {installable ? (
          <Button
            type="button"
            size="xs"
            variant={isInstalled ? 'outline' : 'secondary'}
            className="shrink-0 gap-1"
            onClick={handleInstall}
          >
            {isInstalled ? <Check className="size-3 text-emerald-600" /> : <Plus className="size-3" />}
            <span>{isInstalled ? uiText('market_installed') : uiText('market_install')}</span>
          </Button>
        ) : (
          <span className="shrink-0 text-xs text-muted-foreground">{uiText('market_browseOnly')}</span>
        )}
      </div>
    )
  },
})

export const SkillMarketListComponent = defineComponent({
  name: 'SkillMarketList',
  description: 'Container for displaying marketplace SkillMarketCard items (list or 2-col grid).',
  props: z.object({
    title: z.string(),
    items: z.array(SkillMarketCardComponent.ref),
    subtitle: z.string().optional(),
    layout: z.enum(['list', 'grid']).optional(),
  }),
  component: function SkillMarketListView({ props, renderNode }) {
    const uiText = useUI()
    const locale = useLocale()
    const items = props.items ?? []
    const isGrid = props.layout === 'grid'
    return (
      <section className="min-w-0 overflow-hidden rounded-xl border border-border/75 bg-card">
        <header className="flex items-center justify-between gap-2 border-b border-border/60 px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <Blocks className="size-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0">
              <h4 className="truncate text-[13px] font-semibold text-foreground">{props.title}</h4>
              {props.subtitle && <p className="truncate text-[11px] text-muted-foreground">{props.subtitle}</p>}
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-muted/70 px-2 py-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
            {uiText('market_mcpCardCount', { n: items.length.toLocaleString(locale) })}
          </span>
        </header>
        {isGrid ? (
          <div className="grid gap-2.5 p-3 sm:grid-cols-2">
            {items.map((item, idx) => (
              <div key={idx}>{renderNode(item)}</div>
            ))}
          </div>
        ) : (
          <OpenUINestedSurface.Provider value={true}>
            <div className="divide-y divide-border/55">
              {items.map((item, idx) => (
                <div key={idx}>{renderNode(item)}</div>
              ))}
            </div>
          </OpenUINestedSurface.Provider>
        )}
      </section>
    )
  },
})

export const domainComponents = [
  ArticleCardComponent,
  ArticleListComponent,
  FeedCardComponent,
  FeedSubscribeCardComponent,
  FeedSubscribeListComponent,
  MCPMarketCardComponent,
  MCPMarketListComponent,
  SkillMarketCardComponent,
  SkillMarketListComponent,
  HighlightCardComponent,
  ScoreBreakdownComponent,
  BriefingCardComponent,
  WorkspaceFileCardComponent,
  StatsRowComponent,
  DailyDigestCardComponent,
  TopicClusterCardComponent,
  ReadingPaceCardComponent,
  OnThisDayCardComponent,
  RareGemCardComponent,
]
