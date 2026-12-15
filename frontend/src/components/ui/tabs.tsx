import { createContext, useContext, useId, useState, type ComponentProps } from 'react'
import { motion } from 'motion/react'
import { Tabs as TabsPrimitive } from 'radix-ui'
import { SPRING_INDICATOR, useMotionMode } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

type TabsMotionContextValue = {
  activeValue: string | undefined
  layoutId: string
  orientation: 'horizontal' | 'vertical'
}

const TabsMotionContext = createContext<TabsMotionContextValue | null>(null)
const TabsListIndicatorContext = createContext<boolean>(true)

function Tabs({
  className,
  value,
  defaultValue,
  onValueChange,
  orientation = 'horizontal',
  ...props
}: ComponentProps<typeof TabsPrimitive.Root>) {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue)
  const isControlled = value !== undefined
  const activeValue = isControlled ? value : uncontrolledValue
  const layoutId = useId()

  const handleValueChange = (next: string) => {
    if (!isControlled) setUncontrolledValue(next)
    onValueChange?.(next)
  }

  return (
    <TabsMotionContext.Provider value={{ activeValue, layoutId, orientation }}>
      <TabsPrimitive.Root
        data-slot="tabs"
        value={value}
        defaultValue={defaultValue}
        onValueChange={handleValueChange}
        orientation={orientation}
        className={cn('flex min-w-0 flex-col gap-3', className)}
        {...props}
      />
    </TabsMotionContext.Provider>
  )
}

function TabsList({
  className,
  indicator = true,
  onPointerDownCapture,
  onKeyDownCapture,
  onBlur,
  ...props
}: ComponentProps<typeof TabsPrimitive.List> & { indicator?: boolean }) {
  return (
    <TabsListIndicatorContext.Provider value={indicator}>
      <TabsPrimitive.List
        data-slot="tabs-list"
        className={cn(
          'group/tabs-list inline-flex w-fit max-w-full flex-wrap items-center gap-1 rounded-lg bg-muted p-1 data-[orientation=horizontal]:gap-0 data-[orientation=horizontal]:rounded-(--segmented-radius) data-[orientation=horizontal]:bg-(--sidebar-hover,var(--tabs-list-background)) data-[orientation=horizontal]:p-[3px]',
          className,
        )}
        onPointerDownCapture={event => {
          event.currentTarget.dataset.pointerFocus = ''
          onPointerDownCapture?.(event)
        }}
        onKeyDownCapture={event => {
          delete event.currentTarget.dataset.pointerFocus
          onKeyDownCapture?.(event)
        }}
        onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            delete event.currentTarget.dataset.pointerFocus
          }
          onBlur?.(event)
        }}
        {...props}
      />
    </TabsListIndicatorContext.Provider>
  )
}

function TabsTrigger({
  className,
  children,
  value,
  asChild,
  ...props
}: ComponentProps<typeof TabsPrimitive.Trigger>) {
  const ctx = useContext(TabsMotionContext)
  const indicatorEnabled = useContext(TabsListIndicatorContext)
  const motionMode = useMotionMode()

  const useSlidingIndicator =
    Boolean(ctx) &&
    indicatorEnabled &&
    !asChild &&
    ctx!.orientation === 'horizontal' &&
    motionMode === 'full'

  const isSelected = useSlidingIndicator && ctx!.activeValue === value

  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      value={value}
      asChild={asChild}
      className={cn(
        'relative inline-flex min-w-0 items-center justify-center gap-1.5 rounded-(--segmented-item-radius) px-2.5 py-[5px] text-xs font-medium text-muted-foreground outline-none transition-colors duration-(--duration-fast) ease-(--ease-standard) focus-visible:outline-none group-not-data-[pointer-focus]/tabs-list:focus-visible:outline-2 group-not-data-[pointer-focus]/tabs-list:focus-visible:-outline-offset-2 group-not-data-[pointer-focus]/tabs-list:focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 data-[orientation=vertical]:rounded-md aria-selected:text-sidebar-foreground [&_svg]:size-4',
        !useSlidingIndicator && 'aria-selected:bg-(--tabs-selected-background) aria-selected:shadow-xs',
        className,
      )}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {isSelected && (
            <motion.span
              layoutId={`tabs-indicator-${ctx!.layoutId}`}
              transition={SPRING_INDICATOR}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-(--segmented-item-radius) bg-(--tabs-selected-background) shadow-xs"
            />
          )}
          <span className="relative z-1 inline-flex min-w-0 items-center justify-center gap-1.5">{children}</span>
        </>
      )}
    </TabsPrimitive.Trigger>
  )
}

function TabsContent({ className, ...props }: ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn('min-w-0 rounded-md focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring', className)}
      {...props}
    />
  )
}

export { Tabs, TabsContent, TabsList, TabsTrigger }
