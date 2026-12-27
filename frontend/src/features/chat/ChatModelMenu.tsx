import { useUI } from '@/i18n'
import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Popover } from 'radix-ui'
import { ChevronDown, ChevronRight, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

export type ModelMenuOption = {
  value: string
  label: string
  providerName?: string
  hoverContent?: ReactNode
  accessibleLabel?: string
  keywords?: readonly string[]
  graphic?: ReactNode
}

type EffortOption = {
  value: string
  label: string
}

function SubPickerRow({
  title,
  ariaLabel,
  valueLabel,
  valueGraphic,
  options,
  selectedValue,
  disabled,
  onSelect,
}: {
  title: string
  ariaLabel: string
  valueLabel: string
  valueGraphic?: ReactNode
  options: readonly ModelMenuOption[]
  selectedValue: string
  disabled?: boolean
  onSelect: (value: string) => void
}) {
  const uiText = useUI()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const showSearch = options.length >= 10 || search.length > 0

  return (
    <Popover.Root open={open && !disabled} onOpenChange={next => { setOpen(next); if (!next) setSearch('') }}>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={ariaLabel}
          disabled={disabled}
          className={cn(
            'flex h-9 w-full items-center justify-between gap-4 rounded-lg px-2.5 text-sm outline-none transition-colors',
            'hover:bg-muted focus-visible:bg-muted data-[state=open]:bg-muted',
            'disabled:pointer-events-none disabled:opacity-50',
          )}
        >
          <span className="shrink-0 font-normal text-foreground">{title}</span>
          <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
            {valueGraphic && <span className="flex shrink-0 items-center">{valueGraphic}</span>}
            <span className="truncate">{valueLabel}</span>
            <ChevronRight className="size-3.5 shrink-0 opacity-70" aria-hidden="true" />
          </span>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          role="dialog"
          aria-label={ariaLabel}
          side="left"
          align="start"
          sideOffset={6}
          collisionPadding={8}
          className="z-50 w-max min-w-44 max-w-[min(22rem,var(--radix-popover-content-available-width))] rounded-xl border bg-popover p-1 shadow-md outline-none"
          onOpenAutoFocus={event => {
            event.preventDefault()
            inputRef.current?.focus()
          }}
        >
          <Command
            label={uiText('searchLabel', { label: ariaLabel })}
            className={cn(
              'gap-1 p-0',
              showSearch ? '[&_[data-slot=command-input-wrapper]]:p-0' : '[&_[data-slot=command-input-wrapper]]:sr-only',
            )}
          >
            <CommandInput ref={inputRef} value={search} onValueChange={setSearch} placeholder={uiText('search')} />
            <CommandList
              label={ariaLabel}
              showScrollbar
              className={cn(
                'min-w-0',
                showSearch
                  ? 'max-h-[min(18rem,calc(var(--radix-popover-content-available-height)-3rem))]'
                  : 'max-h-[min(18rem,calc(var(--radix-popover-content-available-height)-0.625rem))]',
              )}
            >
              <CommandEmpty>{uiText('empty')}</CommandEmpty>
              <CommandGroup className="p-0">
                {options.map(option => {
                  const checked = option.value === selectedValue
                  const itemNode = (
                    <CommandItem
                      key={option.value}
                      value={option.value}
                      keywords={[option.label, ...(option.providerName ? [option.providerName] : []), ...(option.keywords ?? [])]}
                      data-checked={checked}
                      aria-checked={checked}
                      aria-label={option.accessibleLabel}
                      className={cn(
                        'min-w-0 rounded-lg px-2',
                        option.providerName ? 'h-auto min-h-9 py-1.5' : 'h-8 py-0',
                      )}
                      onSelect={() => {
                        onSelect(option.value)
                        setOpen(false)
                        setSearch('')
                      }}
                    >
                      {option.graphic}
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate leading-tight">{option.label}</span>
                        {option.providerName && (
                          <span className="mt-0.5 truncate text-[11px] leading-tight text-muted-foreground">
                            {option.providerName}
                          </span>
                        )}
                      </span>
                    </CommandItem>
                  )
                  if (!option.hoverContent) return itemNode
                  return (
                    <HoverCard key={option.value} openDelay={180} closeDelay={80}>
                      <HoverCardTrigger asChild>{itemNode}</HoverCardTrigger>
                      <HoverCardContent side="left" align="start" sideOffset={8} className="w-64">
                        {option.hoverContent}
                      </HoverCardContent>
                    </HoverCard>
                  )
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

export function ChatModelMenu({
  modelOptions,
  selectedModel,
  effortOptions,
  selectedEffort,
  selectedEffortLabel,
  defaultEffortValue,
  showProviderInTrigger = false,
  disabled,
  onSelectModel,
  onSelectEffort,
}: {
  modelOptions: readonly ModelMenuOption[]
  selectedModel?: ModelMenuOption
  effortOptions: readonly EffortOption[]
  selectedEffort?: string
  selectedEffortLabel?: string
  defaultEffortValue: string
  showProviderInTrigger?: boolean
  showTooltip?: boolean
  disabled?: boolean
  onSelectModel: (id: string) => void
  onSelectEffort: (effort: string) => void
}) {
  const uiText = useUI()
  const hasEffort = effortOptions.length > 0
  const allEfforts: ModelMenuOption[] = hasEffort
    ? [{ value: defaultEffortValue, label: uiText('slash_default') }, ...effortOptions]
    : []
  const tooltipText = [
    selectedModel?.label ?? uiText('modelMenu_choose'),
    selectedModel?.providerName,
    selectedEffortLabel,
  ].filter(Boolean).join(' · ')

  const triggerButton = (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      aria-label={uiText('modelMenu_chat')}
      className="chat-model chat-toolbar-select max-w-full justify-between gap-1.5 font-normal"
      disabled={disabled}
    >
      {selectedModel?.graphic ?? <Sparkles className="chat-model-fallback-icon size-3.5 shrink-0" aria-hidden="true" />}
      <span className="chat-model-label truncate">{selectedModel?.label ?? uiText('modelMenu_choose')}</span>
      {showProviderInTrigger && selectedModel?.providerName && (
        <span className="chat-model-meta max-w-28 shrink-0 truncate text-muted-foreground">· {selectedModel.providerName}</span>
      )}
      {selectedEffortLabel && (
        <span className="chat-model-meta max-w-24 shrink-0 truncate text-muted-foreground">{selectedEffortLabel}</span>
      )}
      <ChevronDown className="chat-model-chevron size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
    </Button>
  )

  return (
    <Popover.Root>
      <SimpleTooltip content={tooltipText}>
        <Popover.Trigger asChild>{triggerButton}</Popover.Trigger>
      </SimpleTooltip>
      <Popover.Portal>
        <Popover.Content
          role="dialog"
          aria-label={uiText('modelMenu_menu')}
          side="top"
          align="end"
          sideOffset={6}
          collisionPadding={8}
          className="z-50 min-w-64 max-w-[min(22rem,var(--radix-popover-content-available-width))] rounded-xl border bg-popover p-1 shadow-md outline-none"
        >
          <SubPickerRow
            title={uiText('reply_model')}
            ariaLabel={uiText('modelMenu_choose')}
            valueLabel={selectedModel?.label ?? uiText('modelMenu_choose')}
            valueGraphic={selectedModel?.graphic}
            options={modelOptions}
            selectedValue={selectedModel?.value ?? ''}
            disabled={disabled}
            onSelect={onSelectModel}
          />
          <SubPickerRow
            title={uiText('modelMenu_level')}
            ariaLabel={uiText('modelMenu_level')}
            valueLabel={hasEffort ? (selectedEffortLabel ?? uiText('slash_default')) : uiText('modelMenu_unset')}
            options={allEfforts}
            selectedValue={hasEffort ? (selectedEffort || defaultEffortValue) : ''}
            disabled={disabled || !hasEffort}
            onSelect={onSelectEffort}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
