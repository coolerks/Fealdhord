import { useUI } from '@/i18n'
import { useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode, RefObject } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { AnimatedGlyph } from '@/components/animated-glyph'
import type { IconMeaning } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { Command, CommandEmpty, CommandGroup, CommandItem, CommandList } from '@/components/ui/command'
import { Kbd } from '@/components/ui/kbd'

export type SlashPage = 'actions' | 'skills' | 'models' | 'effort'
export type SlashItem = {
  key: string
  label: string
  detail?: string
  aliases?: string[]
  icon: IconMeaning
  graphic?: ReactNode
} & (
  { page: SlashPage } |
  { action: 'new' | 'plan' | 'context' | 'settings' | 'tasks' } |
  { action: 'skill' | 'model' | 'effort'; value: string }
)

export function ChatSlashMenu({ composer, label, active, items, onHighlight, onChoose, onBack }: {
  composer: RefObject<HTMLTextAreaElement | null>; label: string; active?: SlashItem; items: SlashItem[]
  onHighlight: (key: string) => void; onChoose: (item: SlashItem) => void; onBack?: () => void
}) {
  const uiText = useUI()
  const menuRef = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const [layout, setLayout] = useState<{ placement: 'top' | 'bottom'; maxHeight: number }>({
    placement: 'top',
    maxHeight: 304,
  })
  const activeKey = active?.key

  useLayoutEffect(() => {
    const updateLayout = () => {
      const anchor = menuRef.current?.parentElement
      if (!anchor) return
      const rect = anchor.getBoundingClientRect()
      const header = anchor.closest('.chat-session')?.querySelector<HTMLElement>('.chat-header')
      const topBoundary = header ? header.getBoundingClientRect().bottom : 0
      const headerHeight = onBack ? 34 : 0
      const margin = 12
      const spaceAbove = Math.max(0, rect.top - topBoundary - margin)
      const spaceBelow = Math.max(0, window.innerHeight - rect.bottom - margin)
      const placement: 'top' | 'bottom' = spaceAbove < 180 && spaceBelow > spaceAbove ? 'bottom' : 'top'
      const available = placement === 'top' ? spaceAbove : spaceBelow
      const maxHeight = Math.max(96, Math.min(304, Math.floor(available - headerHeight)))
      setLayout(prev => (prev.placement === placement && prev.maxHeight === maxHeight ? prev : { placement, maxHeight }))
    }
    updateLayout()
    window.addEventListener('resize', updateLayout)
    return () => window.removeEventListener('resize', updateLayout)
  }, [onBack, items.length])

  useLayoutEffect(() => {
    const input = composer.current
    const options = list.current
    if (!input || !options) return
    input.setAttribute('aria-controls', options.id)
    const item = options.querySelector('[data-slash-active]')
    if (item?.id) {
      input.setAttribute('aria-activedescendant', item.id)
      item.scrollIntoView?.({ block: 'nearest' })
    }
    return () => {
      input.removeAttribute('aria-controls')
      input.removeAttribute('aria-activedescendant')
    }
  }, [activeKey, composer])

  return <div ref={menuRef} className="chat-slash-menu bg-popover" data-placement={layout.placement} onMouseDown={event => event.preventDefault()}>
    {onBack && <div className="flex items-center gap-1 border-b border-border/70 px-2 py-1 text-xs text-muted-foreground">
      <Button type="button" variant="ghost" size="icon-xs" aria-label={uiText('slash_return')} onClick={onBack}>
        <ChevronLeft />
      </Button>
      <span className="font-medium text-foreground">{label}</span>
      <Kbd className="ml-auto">Esc</Kbd>
    </div>}
    <Command label={label} value={active?.key ?? ''} shouldFilter={false} onValueChange={onHighlight}>
      <CommandList ref={list} label={label} showScrollbar style={{ maxHeight: `${layout.maxHeight}px` }}>
        <CommandEmpty>{uiText('slash_empty')}</CommandEmpty>
        <CommandGroup>
          {items.map(item => <CommandItem key={item.key} data-slash-active={activeKey === item.key ? true : undefined} value={item.key}
            aria-label={item.label} aria-description={item.detail} onSelect={() => onChoose(item)}>
            {item.graphic ?? <AnimatedGlyph meaning={item.icon} />}
            <span className="shrink-0">{item.label}</span>
            {item.detail && <span className="ml-2 min-w-0 truncate text-xs text-muted-foreground">{item.detail}</span>}
            {'page' in item && <ChevronRight data-slot="command-shortcut" className="ml-auto shrink-0 text-muted-foreground" aria-hidden="true" />}
          </CommandItem>)}
        </CommandGroup>
      </CommandList>
    </Command>
  </div>
}
