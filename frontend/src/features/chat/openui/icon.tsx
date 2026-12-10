import { useLucideRegistry } from '@/components/custom-icon'
import { cn } from '@/lib/utils'

const LUCIDE_ALIASES: Record<string, string> = {
  AlertTriangle: 'TriangleAlert',
  AlertCircle: 'CircleAlert',
  CheckCircle: 'CircleCheck',
  CheckCircle2: 'CircleCheck',
  XCircle: 'CircleX',
  HelpCircle: 'CircleHelp',
  PlusCircle: 'CirclePlus',
  MinusCircle: 'CircleMinus',
  PauseCircle: 'CirclePause',
  PlayCircle: 'CirclePlay',
  BarChart: 'ChartBar',
  BarChart2: 'ChartColumn',
  BarChart3: 'ChartColumn',
  LineChart: 'ChartLine',
  AreaChart: 'ChartArea',
  PieChart: 'ChartPie',
  ScatterChart: 'ChartScatter',
  Edit: 'SquarePen',
  Edit2: 'Pencil',
  Edit3: 'Pencil',
  MoreHorizontal: 'Ellipsis',
  MoreVertical: 'EllipsisVertical',
  Home: 'House',
}

function toPascalCase(name: string): string {
  const cleaned = name.trim().replace(/^lucide:/i, '')
  if (!cleaned) return ''
  const pascal = /^[A-Z][A-Za-z0-9]*$/.test(cleaned)
    ? cleaned
    : cleaned
        .split(/[-_\s]+/)
        .filter(Boolean)
        .map(part => part.charAt(0).toUpperCase() + part.slice(1))
        .join('')
  return LUCIDE_ALIASES[pascal] ?? pascal
}

export const OPENUI_ICON_TONES: Record<string, string> = {
  default: 'text-foreground',
  muted: 'text-muted-foreground',
  primary: 'text-primary',
  success: 'text-emerald-600 dark:text-emerald-400',
  warning: 'text-amber-600 dark:text-amber-400',
  danger: 'text-destructive',
}

export function OpenUIIcon({
  name,
  className,
  tone,
}: {
  name?: string | null
  className?: string
  tone?: string
}) {
  const normalized = name ? toPascalCase(name) : ''
  const registry = useLucideRegistry(Boolean(normalized))
  if (!normalized || !registry) return null
  const IconComp = registry[normalized]
  if (!IconComp) return null
  return (
    <IconComp
      aria-hidden="true"
      className={cn('size-4 shrink-0', tone ? OPENUI_ICON_TONES[tone] : undefined, className)}
    />
  )
}
