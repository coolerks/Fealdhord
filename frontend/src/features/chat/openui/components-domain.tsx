import { defineComponent, useTriggerAction } from '@openuidev/react-lang'
import { useQuery } from '@tanstack/react-query'
import { Bookmark, Check, Clock, ExternalLink, FileText, FolderOpen, Plus, Rss, Sparkles, Star } from 'lucide-react'
import { z } from 'zod/v4'
import { FileTypeIcon } from '@/components/FileTypeIcon'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { FeedIcon } from '@/features/feeds/FeedIcon'
import { feedsQueryKey, rssAPI } from '@/lib/rss-api'
import { cn } from '@/lib/utils'
import { useWorkspace } from '@/stores/workspace'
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
            {props.unread && <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-(--unread-indicator)" aria-label="未读" />}
            <h5 className="line-clamp-2 text-[13px] font-medium leading-snug text-foreground group-hover:text-primary">
              {props.title}
            </h5>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {props.favorited && <Bookmark className="size-3.5 fill-amber-400 text-amber-500" aria-label="已收藏" />}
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
  component: ({ props, renderNode }) => {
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
            {items.length} 篇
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
                {props.unreadCount} 未读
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

const verdictLabels: Record<string, { label: string; cls: string }> = {
  recommended: { label: '强烈推荐', cls: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25' },
  worth_reading: { label: '值得阅读', cls: 'bg-blue-500/12 text-blue-700 dark:text-blue-300 border-blue-500/25' },
  neutral: { label: '按需参考', cls: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25' },
  skip: { label: '建议跳过', cls: 'bg-muted text-muted-foreground border-border' },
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
  component: ({ props }) => {
    const maxScore = props.maxScore && props.maxScore > 0 ? props.maxScore : 100
    const verdict = props.verdict ? verdictLabels[props.verdict] : undefined
    return (
      <section className="min-w-0 space-y-3 rounded-xl border border-border/80 bg-card p-3.5 shadow-xs">
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Star className="size-3.5 fill-amber-400 text-amber-500" />
              <span>{props.title || '综合评估'}</span>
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
                {verdict.label}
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
              <span>已订阅</span>
            </span>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              disabled={!safeUrl}
              aria-label={`添加订阅 ${props.title}`}
              title="添加订阅"
              onClick={handleAdd}
              className="rounded-lg hover:border-primary/50 hover:bg-primary/8 hover:text-primary"
            >
              <Plus className="size-4" />
            </Button>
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
  component: ({ props, renderNode }) => {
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
              {items.length} 个源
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
            {items.length} 个源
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

export const domainComponents = [
  ArticleCardComponent,
  ArticleListComponent,
  FeedCardComponent,
  FeedSubscribeCardComponent,
  FeedSubscribeListComponent,
  HighlightCardComponent,
  ScoreBreakdownComponent,
  BriefingCardComponent,
  WorkspaceFileCardComponent,
  StatsRowComponent,
]
