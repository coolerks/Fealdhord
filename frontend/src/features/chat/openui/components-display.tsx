import { useLocale, useUI } from '@/i18n'
import { useMemo, useState } from 'react'
import { defineComponent, useTriggerAction } from '@openuidev/react-lang'
import { ArrowDown, ArrowUp, ArrowUpDown, Check, Copy, Search, X } from 'lucide-react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { z } from 'zod/v4'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { native } from '@/lib/native'
import { notify } from '@/lib/notifications'
import { cn } from '@/lib/utils'
import { chatMarkdownLinks, safeMarkdownURL } from '../markdown-links'
import { OpenUIIcon } from './icon'
import { useOpenUINestedSurface } from './surface'

const badgeToneClasses: Record<string, string> = {
  default: 'border-transparent bg-primary text-primary-foreground',
  secondary: 'border-transparent bg-secondary text-secondary-foreground',
  outline: 'border-border bg-transparent text-foreground',
  success: 'border-emerald-500/25 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  warning: 'border-amber-500/25 bg-amber-500/12 text-amber-700 dark:text-amber-300',
  danger: 'border-destructive/25 bg-destructive/12 text-destructive',
}

export const IconComponent = defineComponent({
  name: 'Icon',
  description: 'Standalone Lucide icon by kebab-case name with optional semantic tone and size.',
  props: z.object({
    name: z.string().describe('Lucide icon name in kebab-case, e.g. sparkles, book-open'),
    size: z.enum(['sm', 'md', 'lg']).optional(),
    tone: z.enum(['default', 'muted', 'primary', 'success', 'warning', 'danger']).optional(),
    label: z.string().optional().describe('Optional text beside the icon'),
  }),
  component: ({ props }) => {
    const sizeClass = props.size === 'lg' ? 'size-6' : props.size === 'sm' ? 'size-3.5' : 'size-4'
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-foreground">
        <OpenUIIcon name={props.name} tone={props.tone} className={sizeClass} />
        {props.label && <span>{props.label}</span>}
      </span>
    )
  },
})

export const BadgeComponent = defineComponent({
  name: 'Badge',
  description: 'Compact pill label with optional semantic color and Lucide icon.',
  props: z.object({
    label: z.string(),
    tone: z.enum(['default', 'secondary', 'outline', 'success', 'warning', 'danger']).optional(),
    icon: z.string().optional().describe('Optional Lucide icon name'),
  }),
  component: ({ props }) => (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-tight',
        badgeToneClasses[props.tone ?? 'secondary'] ?? badgeToneClasses.secondary,
      )}
    >
      {props.icon && <OpenUIIcon name={props.icon} className="size-3" />}
      <span>{props.label}</span>
    </span>
  ),
})

export const MetricCardComponent = defineComponent({
  name: 'MetricCard',
  description: 'KPI metric card showing a prominent number, label, optional trend delta, and Lucide icon.',
  props: z.object({
    label: z.string().describe('Metric title'),
    value: z.union([z.string(), z.number()]).describe('Primary metric value'),
    unit: z.string().optional().describe('Optional unit suffix'),
    delta: z.string().optional().describe('Change indicator such as +12% or -3'),
    deltaTone: z.enum(['positive', 'negative', 'neutral']).optional(),
    caption: z.string().optional().describe('Secondary context line'),
    icon: z.string().optional().describe('Optional Lucide icon name'),
  }),
  component: ({ props }) => {
    const deltaClass =
      props.deltaTone === 'positive'
        ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
        : props.deltaTone === 'negative'
          ? 'bg-destructive/12 text-destructive'
          : 'bg-muted text-muted-foreground'

    return (
      <div className="min-w-0 rounded-xl border border-border/80 bg-card px-3.5 py-3 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-xs font-medium text-muted-foreground">{props.label}</span>
          {props.icon && <OpenUIIcon name={props.icon} className="size-3.5 text-muted-foreground" />}
        </div>
        <div className="mt-1.5 flex flex-wrap items-baseline gap-1.5">
          <span className="font-mono text-xl font-semibold tracking-tight text-foreground tabular-nums">
            {String(props.value)}
          </span>
          {props.unit && <span className="text-xs text-muted-foreground">{props.unit}</span>}
          {props.delta && (
            <span className={cn('ml-auto rounded-full px-1.5 py-0.5 text-[11px] font-medium tabular-nums', deltaClass)}>
              {props.delta}
            </span>
          )}
        </div>
        {props.caption && <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{props.caption}</p>}
      </div>
    )
  },
})

const calloutToneClasses: Record<string, { box: string; icon: string; defaultIcon: string }> = {
  info: {
    box: 'border-blue-500/25 bg-blue-500/8 text-foreground',
    icon: 'text-blue-600 dark:text-blue-400',
    defaultIcon: 'info',
  },
  tip: {
    box: 'border-primary/25 bg-primary/6 text-foreground',
    icon: 'text-primary',
    defaultIcon: 'lightbulb',
  },
  success: {
    box: 'border-emerald-500/25 bg-emerald-500/8 text-foreground',
    icon: 'text-emerald-600 dark:text-emerald-400',
    defaultIcon: 'check-circle-2',
  },
  warning: {
    box: 'border-amber-500/30 bg-amber-500/10 text-foreground',
    icon: 'text-amber-600 dark:text-amber-400',
    defaultIcon: 'alert-triangle',
  },
  danger: {
    box: 'border-destructive/30 bg-destructive/10 text-foreground',
    icon: 'text-destructive',
    defaultIcon: 'alert-circle',
  },
}

export const CalloutComponent = defineComponent({
  name: 'Callout',
  description: 'Highlighted notice or recommendation box with semantic tone and Lucide icon.',
  props: z.object({
    title: z.string(),
    body: z.string().describe('Main explanation text'),
    tone: z.enum(['info', 'tip', 'success', 'warning', 'danger']).optional(),
    icon: z.string().optional().describe('Optional Lucide icon name override'),
  }),
  component: ({ props }) => {
    const style = calloutToneClasses[props.tone ?? 'info'] ?? calloutToneClasses.info
    return (
      <div className={cn('flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs', style.box)}>
        <OpenUIIcon name={props.icon || style.defaultIcon} className={cn('mt-0.5 size-4', style.icon)} />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="font-semibold leading-snug">{props.title}</div>
          <p className="whitespace-pre-wrap leading-relaxed text-muted-foreground">{props.body}</p>
        </div>
      </div>
    )
  },
})

const tableColumnSchema = z.object({
  key: z.string().describe('Row object key'),
  label: z.string().describe('Column header label'),
  align: z.enum(['left', 'center', 'right']).optional(),
  sortable: z.boolean().optional(),
})

export const DataTableComponent = defineComponent({
  name: 'DataTable',
  description: 'Interactive table with built-in search filter and column sorting.',
  props: z.object({
    columns: z.array(tableColumnSchema).describe('Column definitions'),
    rows: z.array(z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()]))).describe('Data rows'),
    title: z.string().optional(),
    searchable: z.boolean().optional().describe('Show search input when rows >= 4 or true'),
    emptyText: z.string().optional(),
  }),
  component: function DataTableView({ props }) {
    const uiText = useUI()
    const nested = useOpenUINestedSurface()
    const [query, setQuery] = useState('')
    const [sortKey, setSortKey] = useState<string>('')
    const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

    const columns = useMemo(() => props.columns ?? [], [props.columns])
    const rows = useMemo(() => props.rows ?? [], [props.rows])
    const showSearch = props.searchable ?? rows.length >= 5

    const locale = useLocale()
    const filteredRows = useMemo(() => {
      const q = query.trim().toLowerCase()
      const matched = q
        ? rows.filter(row =>
            columns.some(col => {
              const val = row[col.key]
              return val !== null && val !== undefined && String(val).toLowerCase().includes(q)
            }),
          )
        : rows
      if (!sortKey) return matched
      return [...matched].sort((a, b) => {
        const av = a[sortKey]
        const bv = b[sortKey]
        if (av === bv) return 0
        if (av === null || av === undefined) return 1
        if (bv === null || bv === undefined) return -1
        if (typeof av === 'number' && typeof bv === 'number') {
          return sortDir === 'asc' ? av - bv : bv - av
        }
        const cmp = String(av).localeCompare(String(bv), locale, { numeric: true })
        return sortDir === 'asc' ? cmp : -cmp
      })
    }, [rows, columns, query, sortKey, sortDir, locale])

    function toggleSort(key: string) {
      if (sortKey !== key) {
        setSortKey(key)
        setSortDir('asc')
      } else if (sortDir === 'asc') {
        setSortDir('desc')
      } else {
        setSortKey('')
      }
    }

    return (
      <div className={cn('min-w-0 overflow-hidden', !nested && 'rounded-xl border border-border/75 bg-card')}>
        {(props.title || showSearch) && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-3.5 py-2.5">
            {props.title ? (
              <span className="text-xs font-semibold text-foreground">{props.title}</span>
            ) : (
              <span className="text-[11px] text-muted-foreground">{uiText('openui_rows', { n: filteredRows.length.toLocaleString(locale) })}</span>
            )}
            {showSearch && (
              <div className="relative w-44 max-w-full">
                <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder={uiText('openui_search')}
                  aria-label={uiText('openui_filter')}
                  className="h-7 pl-7 text-xs"
                />
              </div>
            )}
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-b border-border/70 bg-muted/40 text-muted-foreground">
                {columns.map(col => {
                  const canSort = col.sortable !== false
                  const alignClass =
                    col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                  return (
                    <th key={col.key} className={cn('px-3 py-2 font-medium whitespace-nowrap', alignClass)}>
                      {canSort ? (
                        <button
                          type="button"
                          onClick={() => toggleSort(col.key)}
                          className="inline-flex items-center gap-1 hover:text-foreground"
                        >
                          <span>{col.label}</span>
                          {sortKey === col.key ? (
                            sortDir === 'asc' ? (
                              <ArrowUp className="size-3" />
                            ) : (
                              <ArrowDown className="size-3" />
                            )
                          ) : (
                            <ArrowUpDown className="size-3 opacity-45" />
                          )}
                        </button>
                      ) : (
                        col.label
                      )}
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={Math.max(1, columns.length)} className="px-3 py-6 text-center text-muted-foreground">
                    {props.emptyText || uiText('openui_empty')}
                  </td>
                </tr>
              ) : (
                filteredRows.map((row, rIdx) => (
                  <tr key={rIdx} className="transition-colors hover:bg-muted/30">
                    {columns.map(col => {
                      const val = row[col.key]
                      const alignClass =
                        col.align === 'right'
                          ? 'text-right tabular-nums'
                          : col.align === 'center'
                            ? 'text-center'
                            : 'text-left'
                      return (
                        <td key={col.key} className={cn('px-3 py-2 text-foreground', alignClass)}>
                          {typeof val === 'boolean' ? (
                            val ? (
                              <Check className="inline size-3.5 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <X className="inline size-3.5 text-muted-foreground" />
                            )
                          ) : val === null || val === undefined ? (
                            <span className="text-muted-foreground">—</span>
                          ) : (
                            String(val)
                          )}
                        </td>
                      )
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    )
  },
})

export const ComparisonMatrixComponent = defineComponent({
  name: 'ComparisonMatrix',
  description: 'Side-by-side comparison matrix for evaluating multiple options, articles, or tools.',
  props: z.object({
    title: z.string().optional(),
    options: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        badge: z.string().optional(),
        recommended: z.boolean().optional(),
      }),
    ),
    criteria: z.array(
      z.object({
        label: z.string(),
        values: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])),
      }),
    ),
  }),
  component: function ComparisonMatrixView({ props }) {
    const uiText = useUI()
    const nested = useOpenUINestedSurface()
    const options = props.options ?? []
    const criteria = props.criteria ?? []
    if (options.length === 0) return null

    return (
      <div className={cn('min-w-0 overflow-hidden', !nested && 'rounded-xl border border-border/75 bg-card')}>
        {props.title && (
          <div className="border-b border-border/70 px-3.5 py-2.5 text-xs font-semibold text-foreground">
            {props.title}
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-b border-border/70 bg-muted/40">
                <th className="px-3 py-2.5 text-left font-medium text-muted-foreground">{uiText('openui_compare')}</th>
                {options.map(opt => (
                  <th
                    key={opt.id}
                    className={cn(
                      'px-3 py-2.5 text-left font-semibold text-foreground whitespace-nowrap',
                      opt.recommended && 'bg-primary/6',
                    )}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <span>{opt.name}</span>
                      {(opt.badge || opt.recommended) && (
                        <span className="rounded-full bg-primary/12 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                          {opt.badge || uiText('openui_recommended')}
                        </span>
                      )}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {criteria.map((row, idx) => (
                <tr key={idx}>
                  <td className="px-3 py-2 font-medium text-muted-foreground">{row.label}</td>
                  {options.map(opt => {
                    const val = row.values?.[opt.id]
                    return (
                      <td key={opt.id} className={cn('px-3 py-2 text-foreground', opt.recommended && 'bg-primary/4')}>
                        {typeof val === 'boolean' ? (
                          val ? (
                            <Check className="size-4 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <X className="size-4 text-muted-foreground/70" />
                          )
                        ) : val === undefined ? (
                          <span className="text-muted-foreground">—</span>
                        ) : (
                          String(val)
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    )
  },
})

export const TimelineComponent = defineComponent({
  name: 'Timeline',
  description: 'Vertical chronological timeline with Lucide icons, timestamps, and status tones.',
  props: z.object({
    items: z.array(
      z.object({
        title: z.string(),
        time: z.string().optional(),
        description: z.string().optional(),
        icon: z.string().optional(),
        tone: z.enum(['default', 'primary', 'success', 'warning', 'danger']).optional(),
      }),
    ),
  }),
  component: ({ props }) => {
    const items = props.items ?? []
    if (items.length === 0) return null
    const dotTone: Record<string, string> = {
      default: 'border-border bg-muted text-muted-foreground',
      primary: 'border-primary/40 bg-primary/15 text-primary',
      success: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
      warning: 'border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-400',
      danger: 'border-destructive/40 bg-destructive/15 text-destructive',
    }
    return (
      <ol className="chat-openui-timeline relative space-y-3 before:absolute before:top-2 before:bottom-2 before:left-[9px] before:w-px before:bg-border">
        {items.map((item, idx) => (
          <li key={idx} className="relative min-w-0">
            <span
              className={cn(
                'absolute -left-7 top-0.5 flex size-5 items-center justify-center rounded-full border',
                dotTone[item.tone ?? 'default'] ?? dotTone.default,
              )}
            >
              {item.icon ? (
                <OpenUIIcon name={item.icon} className="size-3" />
              ) : (
                <span className="size-1.5 rounded-full bg-current" />
              )}
            </span>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-foreground">{item.title}</span>
              {item.time && <span className="text-[11px] text-muted-foreground tabular-nums">{item.time}</span>}
            </div>
            {item.description && (
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{item.description}</p>
            )}
          </li>
        ))}
      </ol>
    )
  },
})

export const StepsComponent = defineComponent({
  name: 'Steps',
  description: 'Structured step tracker showing completed, active, pending, or failed stages.',
  props: z.object({
    items: z.array(
      z.object({
        title: z.string(),
        description: z.string().optional(),
        status: z.enum(['completed', 'current', 'pending', 'error']).optional(),
      }),
    ),
  }),
  component: ({ props }) => {
    const items = props.items ?? []
    if (items.length === 0) return null
    return (
      <ol className="space-y-2">
        {items.map((step, idx) => {
          const status = step.status ?? 'pending'
          const badgeClass =
            status === 'completed'
              ? 'bg-emerald-500 text-white'
              : status === 'current'
                ? 'bg-primary text-primary-foreground'
                : status === 'error'
                  ? 'bg-destructive text-white'
                  : 'border border-border bg-muted text-muted-foreground'
          return (
            <li key={idx} className="flex items-start gap-2.5 rounded-lg border border-border/60 bg-card/60 px-3 py-2">
              <span className={cn('mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold', badgeClass)}>
                {status === 'completed' ? <Check className="size-3" /> : status === 'error' ? <X className="size-3" /> : idx + 1}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium text-foreground">{step.title}</div>
                {step.description && <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{step.description}</p>}
              </div>
            </li>
          )
        })}
      </ol>
    )
  },
})

export const ProgressBarComponent = defineComponent({
  name: 'ProgressBar',
  description: 'Progress indicator with label and formatted value or percentage.',
  props: z.object({
    label: z.string(),
    value: z.number(),
    max: z.number().optional(),
    caption: z.string().optional(),
  }),
  component: ({ props }) => {
    const max = props.max && props.max > 0 ? props.max : 100
    const pct = Math.round((Math.min(max, Math.max(0, props.value)) / max) * 100)
    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="truncate font-medium text-foreground">{props.label}</span>
          <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
            {props.caption || `${pct}%`}
          </span>
        </div>
        <Progress value={props.value} max={max} />
      </div>
    )
  },
})

export const KeyValueListComponent = defineComponent({
  name: 'KeyValueList',
  description: 'Structured key-value metadata list with optional icons and copy buttons.',
  props: z.object({
    items: z.array(
      z.object({
        label: z.string(),
        value: z.string(),
        icon: z.string().optional(),
        copyable: z.boolean().optional(),
      }),
    ),
    columns: z.union([z.literal(1), z.literal(2)]).optional(),
  }),
  component: function KeyValueListView({ props }) {
    const uiText = useUI()
    const [copiedIndex, setCopiedIndex] = useState<number | null>(null)
    const items = props.items ?? []
    if (items.length === 0) return null

    async function handleCopy(text: string, idx: number) {
      try {
        await native.copy(text)
        setCopiedIndex(idx)
        void notify(uiText('openui_clipboard'))
        window.setTimeout(() => setCopiedIndex(curr => (curr === idx ? null : curr)), 1500)
      } catch {
        void notify(uiText('openui_failed'), undefined, true)
      }
    }

    return (
      <dl
        className="grid gap-2"
        style={{
          gridTemplateColumns:
            props.columns === 2 ? 'repeat(auto-fit, minmax(min(100%, 14rem), 1fr))' : 'minmax(0, 1fr)',
        }}
      >
        {items.map((item, idx) => (
          <div
            key={idx}
            className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-border/60 bg-muted/25 px-3 py-2 text-xs"
          >
            <dt className="flex shrink-0 items-center gap-1.5 text-muted-foreground">
              {item.icon && <OpenUIIcon name={item.icon} className="size-3.5" />}
              <span>{item.label}</span>
            </dt>
            <dd className="flex min-w-0 items-center gap-1.5 font-medium text-foreground">
              <span className="truncate">{item.value}</span>
              {item.copyable && (
                <button
                  type="button"
                  aria-label={uiText('openui_copyLabel', { label: item.label })}
                  onClick={() => void handleCopy(item.value, idx)}
                  className="shrink-0 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  {copiedIndex === idx ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3" />}
                </button>
              )}
            </dd>
          </div>
        ))}
      </dl>
    )
  },
})

export const CodeSnippetComponent = defineComponent({
  name: 'CodeSnippet',
  description: 'Compact code or command snippet block with copy button.',
  props: z.object({
    code: z.string(),
    language: z.string().optional(),
    title: z.string().optional(),
  }),
  component: function CodeSnippetView({ props }) {
    const uiText = useUI()
    const [copied, setCopied] = useState(false)
    async function handleCopy() {
      try {
        await native.copy(props.code)
        setCopied(true)
        void notify(uiText('openui_code'))
        window.setTimeout(() => setCopied(false), 1500)
      } catch {
        void notify(uiText('openui_failed'), undefined, true)
      }
    }
    return (
      <div className="overflow-hidden rounded-xl border border-border/80 bg-muted/35">
        <div className="flex items-center justify-between gap-2 border-b border-border/60 px-3 py-1.5 text-[11px] text-muted-foreground">
          <span className="truncate font-mono">{props.title || props.language || 'code'}</span>
          <Button type="button" variant="ghost" size="xs" onClick={() => void handleCopy()} className="h-6 gap-1 px-1.5 text-[11px]">
            {copied ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3" />}
            <span>{copied ? uiText('reader_copied') : uiText('menu_copy')}</span>
          </Button>
        </div>
        <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed text-foreground">
          <code>{props.code}</code>
        </pre>
      </div>
    )
  },
})

const remarkPlugins = [remarkGfm]

export const MarkdownTextComponent = defineComponent({
  name: 'MarkdownText',
  description: 'Rich Markdown text block inside cards or containers.',
  props: z.object({
    content: z.string().describe('Markdown formatted text'),
  }),
  component: ({ props }) => (
    <div className="chat-openui-markdown min-w-0 text-xs leading-relaxed text-foreground [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono">
      <Markdown skipHtml remarkPlugins={remarkPlugins} components={chatMarkdownLinks} urlTransform={safeMarkdownURL}>
        {props.content || ''}
      </Markdown>
    </div>
  ),
})

export const EmptyStateComponent = defineComponent({
  name: 'EmptyState',
  description: 'Empty placeholder state with Lucide icon, title, description, and optional action button.',
  props: z.object({
    title: z.string(),
    description: z.string().optional(),
    icon: z.string().optional(),
    actionLabel: z.string().optional(),
    actionMessage: z.string().optional().describe('Message sent to assistant if button clicked'),
  }),
  component: function EmptyStateView({ props }) {
    const triggerAction = useTriggerAction()
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 px-4 py-6 text-center">
        <span className="flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <OpenUIIcon name={props.icon || 'inbox'} className="size-4" />
        </span>
        <div className="text-xs font-semibold text-foreground">{props.title}</div>
        {props.description && <p className="max-w-sm text-xs text-muted-foreground">{props.description}</p>}
        {props.actionLabel && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="mt-1"
            onClick={() => triggerAction(props.actionMessage || props.actionLabel || '继续')}
          >
            {props.actionLabel}
          </Button>
        )}
      </div>
    )
  },
})

export const displayComponents = [
  IconComponent,
  BadgeComponent,
  MetricCardComponent,
  CalloutComponent,
  DataTableComponent,
  ComparisonMatrixComponent,
  TimelineComponent,
  StepsComponent,
  ProgressBarComponent,
  KeyValueListComponent,
  CodeSnippetComponent,
  MarkdownTextComponent,
  EmptyStateComponent,
]
