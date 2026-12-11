import { Children, cloneElement, isValidElement, type ComponentProps } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

type ChoiceTabsProps = Omit<ComponentProps<typeof TabsList>, 'onChange'> & {
  value: string
  onValueChange: (value: string) => void
  disabled?: boolean
  orientation?: ComponentProps<typeof Tabs>['orientation']
}

export function ChoiceTabs({ value, onValueChange, disabled, orientation, children, ...listProps }: ChoiceTabsProps) {
  return (
    <Tabs value={value} onValueChange={onValueChange} orientation={orientation} activationMode="manual" className="gap-0">
      <TabsList {...listProps}>
        {Children.map(children, child =>
          disabled && isValidElement<ComponentProps<typeof TabsTrigger>>(child) && child.type === TabsTrigger
            ? cloneElement(child, { disabled: true })
            : child,
        )}
      </TabsList>
      {Children.map(children, child =>
        isValidElement<ComponentProps<typeof TabsTrigger>>(child) && child.type === TabsTrigger
          ? <TabsContent value={child.props.value} className="sr-only" tabIndex={-1} />
          : null,
      )}
    </Tabs>
  )
}
