import { useUI } from '@/i18n'
import { Download, MoreHorizontal } from 'lucide-react'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { SemanticButton } from '@/components/semantic-button'
import { chatToolbarOptions } from './toolbar-actions'
import type { ChatToolbarAction } from './toolbar-actions'

export function ChatToolbarActions({
  pinned,
  hasConversation,
  filesPanelOpen,
  busy,
  onAction,
  onExport,
}: {
  pinned: readonly string[]
  hasConversation: boolean
  filesPanelOpen: boolean
  busy: boolean
  onAction: (action: ChatToolbarAction) => void
  onExport?: () => void
}) {
  const uiText = useUI()
  const available = chatToolbarOptions.filter(option => hasConversation || !option.requiresConversation).map(item => ({...item, label: uiText(`chatPref_${item.value}`)}))
  const pinnedOptions = available.filter(option => pinned.includes(option.value))
  const overflowOptions = available.filter(option => !pinned.includes(option.value))
  const regularOverflow = overflowOptions.filter(option => !option.destructive)
  const destructiveOverflow = overflowOptions.filter(option => option.destructive)

  if (available.length === 0) return null

  return (
    <div className="toolbar-actions chat-toolbar-actions">
      <div className="flex items-center gap-0.5">
        {pinnedOptions.map(({ value, label, icon, meaning }) => {
          const disabled = busy && value !== 'files' && value !== 'open-folder'
          return (
            <SemanticButton
              key={value}
              icon={icon}
              meaning={meaning}
              label={label}
              disabled={disabled}
              aria-pressed={value === 'files' ? filesPanelOpen : undefined}
              className={value === 'files' && filesPanelOpen ? 'bg-accent text-accent-foreground' : undefined}
              onClick={() => onAction(value)}
            />
          )
        })}
      </div>

      {overflowOptions.length > 0 && (
        <DropdownMenu>
          <SimpleTooltip content={uiText('tools_more')}>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="ghost" size="icon-sm" aria-label={uiText('prefs_more')}>
                <MoreHorizontal className="size-4" aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
          </SimpleTooltip>
          <DropdownMenuContent align="end" className="action-menu">
            {regularOverflow.map(({ value, label, icon, meaning }) => (
              <DropdownMenuItem
                key={value}
                disabled={busy && value !== 'files' && value !== 'open-folder'}
                onSelect={() => onAction(value)}
              >
                <AnimatedGlyph icon={icon} meaning={meaning} className="size-4" />
                {label}
              </DropdownMenuItem>
            ))}
            {hasConversation && onExport && (
              <DropdownMenuItem onSelect={onExport}>
                <Download className="size-4" />{uiText('prefs_export')}
              </DropdownMenuItem>
            )}
            {regularOverflow.length > 0 && destructiveOverflow.length > 0 && <DropdownMenuSeparator />}
            {destructiveOverflow.map(({ value, label, icon, meaning }) => (
              <DropdownMenuItem
                key={value}
                variant="destructive"
                disabled={busy}
                onSelect={() => onAction(value)}
              >
                <AnimatedGlyph icon={icon} meaning={meaning} className="size-4" />
                {label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  )
}
