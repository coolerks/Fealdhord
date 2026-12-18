import type { ComponentProps } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { AnimatedGlyph } from './animated-glyph'
import type { IconMeaning } from './animated-glyph'
import { cn } from '@/lib/utils'

type Props = Omit<ComponentProps<typeof Button>, 'children'> & {
  icon: LucideIcon
  label: string
  meaning?: IconMeaning
  active?: boolean
  spinning?: boolean
  badge?: boolean
}
export function SemanticButton({ icon: Icon, label, meaning = 'book', active, spinning, badge, className, ...props }: Props) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="icon-hit-area relative">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={label}
            data-active={active || undefined}
            className={cn('semantic-button', `meaning-${meaning}`, className)}
            {...props}
          >
            <AnimatedGlyph icon={Icon} meaning={meaning} className={spinning ? 'animate-spin' : undefined} />
          </Button>
          {badge && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1.5 right-1.5 size-2 rounded-full bg-primary ring-2 ring-background"
            />
          )}
        </span>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
