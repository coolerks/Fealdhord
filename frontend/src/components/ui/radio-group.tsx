import type { ComponentProps } from 'react'
import { RadioGroup as RadioGroupPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils'

function RadioGroup({ className, ...props }: ComponentProps<typeof RadioGroupPrimitive.Root>) {
  return <RadioGroupPrimitive.Root data-slot="radio-group" className={cn('grid gap-2', className)} {...props} />
}

function RadioGroupItem({ className, children, ...props }: ComponentProps<typeof RadioGroupPrimitive.Item>) {
  return <RadioGroupPrimitive.Item data-slot="radio-group-item"
    className={cn('inline-flex size-4 shrink-0 items-center justify-center rounded-full border border-input text-primary focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 data-[state=checked]:border-primary', className)}
    {...props}>
    {children ?? <RadioGroupPrimitive.Indicator className="size-2 rounded-full bg-current" />}
  </RadioGroupPrimitive.Item>
}

export { RadioGroup, RadioGroupItem }
