import type { ComponentProps } from 'react'
import { Tabs as TabsPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils'

function Tabs({ className, ...props }: ComponentProps<typeof TabsPrimitive.Root>) {
  return <TabsPrimitive.Root data-slot="tabs" className={cn('flex min-w-0 flex-col gap-3', className)} {...props} />
}

function TabsList({ className, ...props }: ComponentProps<typeof TabsPrimitive.List>) {
  return <TabsPrimitive.List data-slot="tabs-list" className={cn('inline-flex w-fit max-w-full flex-wrap items-center gap-1 rounded-lg bg-muted p-1 data-[orientation=horizontal]:gap-0 data-[orientation=horizontal]:rounded-(--segmented-radius) data-[orientation=horizontal]:bg-(--sidebar-hover,var(--tabs-list-background)) data-[orientation=horizontal]:p-[3px]', className)} {...props} />
}

function TabsTrigger({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) {
  return <TabsPrimitive.Trigger data-slot="tabs-trigger"
    className={cn('inline-flex min-w-0 items-center justify-center gap-1.5 rounded-(--segmented-item-radius) px-2.5 py-[5px] text-xs font-medium text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 data-[orientation=vertical]:rounded-md aria-selected:bg-(--tabs-selected-background) aria-selected:text-sidebar-foreground aria-selected:shadow-xs [&_svg]:size-4', className)}
    {...props} />
}

function TabsContent({ className, ...props }: ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content data-slot="tabs-content" className={cn('min-w-0 rounded-md focus-visible:ring-2 focus-visible:ring-ring', className)} {...props} />
}

export { Tabs, TabsContent, TabsList, TabsTrigger }
