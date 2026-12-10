import { useLucideRegistry } from '@/components/custom-icon'
import { cn } from '@/lib/utils'

function toPascalCase(name: string): string {
  const cleaned = name.trim().replace(/^lucide:/i, '')
  if (!cleaned) return ''
  if (/^[A-Z][A-Za-z0-9]*$/.test(cleaned)) return cleaned
  return cleaned
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')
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
