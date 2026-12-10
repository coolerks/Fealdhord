import { useState } from 'react'
import { defineComponent } from '@openuidev/react-lang'
import { ChevronDown } from 'lucide-react'
import { z } from 'zod/v4'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator as UISeparator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { OpenUIIcon } from './icon'

const gapClasses: Record<string, string> = {
  xs: 'gap-1.5',
  sm: 'gap-2.5',
  md: 'gap-3.5',
  lg: 'gap-5',
}

const alignClasses: Record<string, string> = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
  stretch: 'items-stretch',
}

const justifyClasses: Record<string, string> = {
  start: 'justify-start',
  center: 'justify-center',
  end: 'justify-end',
  between: 'justify-between',
}

export const StackComponent = defineComponent({
  name: 'Stack',
  description: 'Flex container for arranging child components vertically or horizontally.',
  props: z.object({
    children: z.array(z.any()).describe('Child components'),
    direction: z.enum(['vertical', 'horizontal']).optional().describe('Layout direction, default vertical'),
    gap: z.enum(['xs', 'sm', 'md', 'lg']).optional().describe('Spacing between children, default md'),
    align: z.enum(['start', 'center', 'end', 'stretch']).optional(),
    justify: z.enum(['start', 'center', 'end', 'between']).optional(),
    wrap: z.boolean().optional().describe('Wrap items on horizontal layout'),
  }),
  component: ({ props, renderNode }) => {
    const horizontal = props.direction === 'horizontal'
    return (
      <div
        className={cn(
          'flex min-w-0',
          horizontal ? 'flex-row' : 'flex-col',
          gapClasses[props.gap ?? 'md'] ?? gapClasses.md,
          props.align ? alignClasses[props.align] : undefined,
          props.justify ? justifyClasses[props.justify] : undefined,
          props.wrap ? 'flex-wrap' : undefined,
        )}
      >
        {(props.children ?? []).map((child, idx) => (
          <div key={idx} className={cn('min-w-0', horizontal && !props.wrap ? 'flex-1' : undefined)}>
            {renderNode(child)}
          </div>
        ))}
      </div>
    )
  },
})

const gridMinWidths: Record<number, string> = {
  1: '100%',
  2: '15rem',
  3: '11.5rem',
  4: '9.5rem',
}

export const GridComponent = defineComponent({
  name: 'Grid',
  description: 'Responsive multi-column grid that automatically wraps in narrow panels.',
  props: z.object({
    children: z.array(z.any()).describe('Grid items'),
    columns: z.number().int().min(1).max(4).optional().describe('Target columns 1-4, default 2'),
    gap: z.enum(['sm', 'md', 'lg']).optional().describe('Grid gap, default md'),
  }),
  component: ({ props, renderNode }) => {
    const cols = Math.min(4, Math.max(1, props.columns ?? 2))
    const minWidth = gridMinWidths[cols] ?? '15rem'
    return (
      <div
        className={cn('grid min-w-0', gapClasses[props.gap ?? 'md'] ?? gapClasses.md)}
        style={{
          gridTemplateColumns:
            cols === 1 ? 'minmax(0, 1fr)' : `repeat(auto-fit, minmax(min(100%, ${minWidth}), 1fr))`,
        }}
      >
        {(props.children ?? []).map((child, idx) => (
          <div key={idx} className="min-w-0">
            {renderNode(child)}
          </div>
        ))}
      </div>
    )
  },
})

export const CardComponent = defineComponent({
  name: 'Card',
  description: 'Structured surface container with optional header, Lucide icon, badge, body, and footer.',
  props: z.object({
    children: z.array(z.any()).describe('Card body components'),
    title: z.string().optional(),
    subtitle: z.string().optional(),
    icon: z.string().optional().describe('Lucide icon name in kebab-case'),
    badge: z.string().optional().describe('Short label shown in top-right header'),
    footer: z.array(z.any()).optional().describe('Footer action or metadata components'),
    variant: z.enum(['default', 'muted', 'outline']).optional(),
  }),
  component: ({ props, renderNode }) => {
    const surfaceClass =
      props.variant === 'muted'
        ? 'bg-muted/45 border-border/70'
        : props.variant === 'outline'
          ? 'bg-transparent border-border'
          : 'bg-card border-border/80'

    return (
      <section className={cn('min-w-0 rounded-xl border text-card-foreground shadow-xs', surfaceClass)}>
        {(props.title || props.subtitle || props.icon || props.badge) && (
          <header className="flex items-start justify-between gap-2.5 px-4 pt-3.5 pb-2">
            <div className="flex min-w-0 items-start gap-2.5">
              {props.icon && (
                <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted/70 text-foreground">
                  <OpenUIIcon name={props.icon} className="size-4" />
                </span>
              )}
              <div className="min-w-0">
                {props.title && <h4 className="text-sm font-semibold leading-snug text-foreground">{props.title}</h4>}
                {props.subtitle && (
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{props.subtitle}</p>
                )}
              </div>
            </div>
            {props.badge && (
              <span className="shrink-0 rounded-full border border-border/80 bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                {props.badge}
              </span>
            )}
          </header>
        )}
        <div className={cn('flex min-w-0 flex-col gap-3 px-4', props.title || props.subtitle ? 'pb-3.5 pt-1' : 'py-3.5')}>
          {(props.children ?? []).map((child, idx) => (
            <div key={idx} className="min-w-0">
              {renderNode(child)}
            </div>
          ))}
        </div>
        {props.footer && props.footer.length > 0 && (
          <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-border/60 px-4 py-2.5">
            {props.footer.map((child, idx) => (
              <div key={idx}>{renderNode(child)}</div>
            ))}
          </footer>
        )}
      </section>
    )
  },
})

export const TabItemComponent = defineComponent({
  name: 'TabItem',
  description: 'Single tab panel inside Tabs.',
  props: z.object({
    value: z.string().describe('Unique tab identifier'),
    label: z.string().describe('Tab button title'),
    children: z.array(z.any()).describe('Tab content components'),
    icon: z.string().optional().describe('Optional Lucide icon name'),
    badge: z.string().optional().describe('Optional count or short label'),
  }),
  component: ({ props, renderNode }) => (
    <div className="flex min-w-0 flex-col gap-3">
      {(props.children ?? []).map((child, idx) => (
        <div key={idx} className="min-w-0">
          {renderNode(child)}
        </div>
      ))}
    </div>
  ),
})

interface TabItemData {
  value: string
  label: string
  icon?: string
  badge?: string
  children?: unknown[]
}

function extractNodeProps<T>(node: unknown): T | null {
  if (!node || typeof node !== 'object') return null
  if ('props' in node && node.props && typeof node.props === 'object') {
    return node.props as T
  }
  return node as T
}

export const TabsComponent = defineComponent({
  name: 'Tabs',
  description: 'Tabbed container for switching between related views.',
  props: z.object({
    items: z.array(TabItemComponent.ref).describe('TabItem panels'),
    defaultValue: z.string().optional().describe('Initially active tab value'),
  }),
  component: function TabsView({ props, renderNode }) {
    const rawItems = props.items ?? []
    const parsed = rawItems.map((node, index) => {
      const data = extractNodeProps<TabItemData>(node)
      return {
        node,
        value: data?.value || `tab-${index}`,
        label: data?.label || `选项 ${index + 1}`,
        icon: data?.icon,
        badge: data?.badge,
      }
    })
    const [active, setActive] = useState<string>(() => props.defaultValue || parsed[0]?.value || '')
    const currentValue = parsed.some(item => item.value === active) ? active : parsed[0]?.value ?? ''
    const activeItem = parsed.find(item => item.value === currentValue)

    if (parsed.length === 0) return null

    return (
      <div className="min-w-0 space-y-3">
        <div
          role="tablist"
          aria-label="内容标签"
          className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-lg bg-muted/70 p-1"
        >
          {parsed.map(item => {
            const selected = item.value === currentValue
            return (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActive(item.value)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                  selected
                    ? 'bg-background text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {item.icon && <OpenUIIcon name={item.icon} className="size-3.5" />}
                <span>{item.label}</span>
                {item.badge && (
                  <span className="rounded-full bg-muted px-1.5 py-0.2 text-[10px] text-muted-foreground">
                    {item.badge}
                  </span>
                )}
              </button>
            )
          })}
        </div>
        {activeItem && <div role="tabpanel">{renderNode(activeItem.node)}</div>}
      </div>
    )
  },
})

export const AccordionItemComponent = defineComponent({
  name: 'AccordionItem',
  description: 'Single collapsible section inside Accordion.',
  props: z.object({
    value: z.string().describe('Unique item identifier'),
    title: z.string().describe('Header title'),
    children: z.array(z.any()).describe('Expanded content components'),
    subtitle: z.string().optional(),
    icon: z.string().optional().describe('Optional Lucide icon name'),
  }),
  component: ({ props, renderNode }) => (
    <div className="flex min-w-0 flex-col gap-2.5">
      {(props.children ?? []).map((child, idx) => (
        <div key={idx} className="min-w-0">
          {renderNode(child)}
        </div>
      ))}
    </div>
  ),
})

interface AccordionItemData {
  value: string
  title: string
  subtitle?: string
  icon?: string
}

export const AccordionComponent = defineComponent({
  name: 'Accordion',
  description: 'Collapsible list of titled sections.',
  props: z.object({
    items: z.array(AccordionItemComponent.ref).describe('AccordionItem list'),
    multiple: z.boolean().optional().describe('Allow multiple sections open at once'),
    defaultOpen: z.array(z.string()).optional().describe('Values initially expanded'),
  }),
  component: function AccordionView({ props, renderNode }) {
    const parsed = (props.items ?? []).map((node, index) => {
      const data = extractNodeProps<AccordionItemData>(node)
      return {
        node,
        value: data?.value || `acc-${index}`,
        title: data?.title || `分组 ${index + 1}`,
        subtitle: data?.subtitle,
        icon: data?.icon,
      }
    })
    const [openValues, setOpenValues] = useState<string[]>(() => props.defaultOpen ?? (parsed[0] ? [parsed[0].value] : []))

    function toggle(value: string) {
      setOpenValues(prev => {
        const exists = prev.includes(value)
        if (props.multiple) {
          return exists ? prev.filter(v => v !== value) : [...prev, value]
        }
        return exists ? [] : [value]
      })
    }

    if (parsed.length === 0) return null

    return (
      <div className="divide-y divide-border/70 rounded-xl border border-border/80 bg-card">
        {parsed.map(item => {
          const isOpen = openValues.includes(item.value)
          return (
            <div key={item.value} className="min-w-0">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggle(item.value)}
                className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-medium text-foreground transition-colors hover:bg-muted/40"
              >
                <span className="flex min-w-0 items-center gap-2">
                  {item.icon && <OpenUIIcon name={item.icon} className="size-3.5 text-muted-foreground" />}
                  <span className="truncate font-semibold">{item.title}</span>
                  {item.subtitle && (
                    <span className="truncate text-[11px] font-normal text-muted-foreground">{item.subtitle}</span>
                  )}
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={cn('size-3.5 shrink-0 text-muted-foreground transition-transform duration-150', isOpen && 'rotate-180')}
                />
              </button>
              {isOpen && <div className="px-3.5 pb-3 pt-1">{renderNode(item.node)}</div>}
            </div>
          )
        })}
      </div>
    )
  },
})

export const CollapsibleComponent = defineComponent({
  name: 'Collapsible',
  description: 'Single expandable/collapsible detail block.',
  props: z.object({
    title: z.string().describe('Summary toggle title'),
    children: z.array(z.any()).describe('Hidden/expandable content'),
    icon: z.string().optional().describe('Optional Lucide icon name'),
    defaultOpen: z.boolean().optional(),
  }),
  component: function CollapsibleView({ props, renderNode }) {
    const [open, setOpen] = useState(Boolean(props.defaultOpen))
    return (
      <div className="rounded-xl border border-border/75 bg-muted/25">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(v => !v)}
          className="flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-xs font-medium text-foreground hover:bg-muted/45"
        >
          <span className="flex min-w-0 items-center gap-2">
            {props.icon && <OpenUIIcon name={props.icon} className="size-3.5 text-muted-foreground" />}
            <span className="truncate">{props.title}</span>
          </span>
          <ChevronDown
            aria-hidden="true"
            className={cn('size-3.5 shrink-0 text-muted-foreground transition-transform duration-150', open && 'rotate-180')}
          />
        </button>
        {open && (
          <div className="flex min-w-0 flex-col gap-2.5 border-t border-border/60 px-3.5 py-3">
            {(props.children ?? []).map((child, idx) => (
              <div key={idx} className="min-w-0">
                {renderNode(child)}
              </div>
            ))}
          </div>
        )}
      </div>
    )
  },
})

export const SeparatorComponent = defineComponent({
  name: 'Separator',
  description: 'Visual divider line with optional centered text label.',
  props: z.object({
    label: z.string().optional(),
    orientation: z.enum(['horizontal', 'vertical']).optional(),
  }),
  component: ({ props }) => {
    if (props.label) {
      return (
        <div className="flex items-center gap-2.5 py-0.5 text-[11px] text-muted-foreground">
          <UISeparator className="flex-1" />
          <span className="shrink-0">{props.label}</span>
          <UISeparator className="flex-1" />
        </div>
      )
    }
    return <UISeparator orientation={props.orientation ?? 'horizontal'} />
  },
})

export const ScrollBoxComponent = defineComponent({
  name: 'ScrollBox',
  description: 'Height-constrained scrollable container for long lists or tables.',
  props: z.object({
    children: z.array(z.any()).describe('Scrollable content'),
    maxHeight: z.number().int().min(120).max(640).optional().describe('Max height in px, default 320'),
  }),
  component: ({ props, renderNode }) => {
    const maxHeight = Math.min(640, Math.max(120, props.maxHeight ?? 320))
    return (
      <div className="min-w-0 overflow-hidden rounded-lg border border-border/60">
        <ScrollArea viewportProps={{ style: { maxHeight } }}>
          <div className="flex min-w-0 flex-col gap-2.5 p-2.5">
            {(props.children ?? []).map((child, idx) => (
              <div key={idx} className="min-w-0">
                {renderNode(child)}
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>
    )
  },
})

export const layoutComponents = [
  StackComponent,
  GridComponent,
  CardComponent,
  TabItemComponent,
  TabsComponent,
  AccordionItemComponent,
  AccordionComponent,
  CollapsibleComponent,
  SeparatorComponent,
  ScrollBoxComponent,
]
