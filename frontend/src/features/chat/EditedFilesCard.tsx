import { useLocale, useUI, translateUI } from '@/i18n'
import { useMemo, useState } from 'react'
import {
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileDiff,
  FolderOpen,
} from 'lucide-react'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { FileTypeIcon } from '@/components/FileTypeIcon'
import { AnimatedCollapse } from '@/components/ui/animated-collapse'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from '@/components/ui/context-menu'
import { revealInFileManagerKey, revealNamedInFileManagerKey } from '@/lib/environment'
import { notify } from '@/lib/notifications'
import type { ReplyToolStep } from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/models'

const DEFAULT_VISIBLE_COUNT = 3

export interface EditedFileItem {
  path: string
  dir: string
  name: string
  tool: 'write' | 'edit'
}

function splitPathParts(fullPath: string): { dir: string; name: string } {
  const normalized = fullPath.replace(/\\/g, '/')
  const idx = normalized.lastIndexOf('/')
  if (idx < 0) return { dir: '', name: normalized }
  return { dir: normalized.slice(0, idx + 1), name: normalized.slice(idx + 1) }
}

export function extractEditedFiles(tools?: readonly ReplyToolStep[] | null): EditedFileItem[] {
  if (!tools?.length) return []
  const seen = new Map<string, EditedFileItem>()
  for (const step of tools) {
    if (step.status !== 'completed') continue
    if (step.name !== 'write' && step.name !== 'edit') continue
    const path = step.filePath
    if (!path) continue
    if (!seen.has(path)) {
      const { dir, name } = splitPathParts(path)
      seen.set(path, { path, dir, name, tool: step.name })
    }
  }
  return Array.from(seen.values())
}

async function copyFilePath(path: string) {
  try {
    await navigator.clipboard.writeText(path)
    void notify(translateUI('files_pathOk'))
  } catch {
    void notify(translateUI('files_pathFail'), undefined, true)
  }
}

export function EditedFilesCard({
  tools,
  onOpenFile,
  onRevealFile,
  onOpenExternalFile,
  onSaveFileAs,
}: {
  tools?: readonly ReplyToolStep[] | null
  onOpenFile?: (path: string) => void
  onRevealFile?: (path: string) => void
  onOpenExternalFile?: (path: string) => void
  onSaveFileAs?: (path: string) => void
}) {
  const uiText = useUI()
  const locale = useLocale()
  const files = useMemo(() => extractEditedFiles(tools), [tools])
  const [collapsed, setCollapsed] = useState(false)
  const [showAll, setShowAll] = useState(false)

  if (files.length === 0) return null

  const editedCount = uiText('inlineChat_count', { n: files.length.toLocaleString(locale) })
  const hasOverflow = files.length > DEFAULT_VISIBLE_COUNT
  const visibleFiles = showAll ? files : files.slice(0, DEFAULT_VISIBLE_COUNT)

  return (
    <div className="chat-edited-files-card" aria-label={editedCount}>
      <Button
        type="button"
        variant="ghost"
        className="chat-edited-files-header h-auto justify-start rounded-none"
        aria-expanded={!collapsed}
        onClick={() => setCollapsed(v => !v)}
      >
        <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-md border border-border/80 bg-muted/40 text-muted-foreground">
          <FileDiff className="size-3.5" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1 truncate text-left text-xs font-medium text-foreground">
          {editedCount}
        </span>
        <ChevronRight
          className={cn(
            'size-3.5 shrink-0 text-muted-foreground transition-transform duration-(--duration-fast) ease-(--ease-standard)',
            !collapsed && 'rotate-90',
          )}
          aria-hidden="true"
        />
      </Button>

      <AnimatedCollapse open={!collapsed}>
        <div className="chat-edited-files-list">
          {visibleFiles.map(file => (
            <ContextMenu key={file.path}>
              <ContextMenuTrigger asChild>
                <div className="chat-edited-file-row group/file">
                  <SimpleTooltip content={file.path}>
                    <button
                      type="button"
                      className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden text-left"
                      onClick={() => onOpenFile?.(file.path)}
                    >
                      <FileTypeIcon name={file.name} className="size-3.5 shrink-0" />
                      {file.dir && (
                        <span className="max-w-[40%] min-w-0 shrink truncate text-xs text-muted-foreground">
                          {file.dir}
                        </span>
                      )}
                      <span className="min-w-0 flex-1 truncate text-xs font-medium text-foreground">
                        {file.name}
                      </span>
                    </button>
                  </SimpleTooltip>
                  <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover/file:opacity-100 focus-within:opacity-100">
                    {onOpenExternalFile && (
                      <SimpleTooltip content={uiText('common_openFile')}>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="size-6"
                          aria-label={uiText('inlineChat_open', { name: file.name })}
                          onClick={() => onOpenExternalFile(file.path)}
                        >
                          <AnimatedGlyph icon={ExternalLink} meaning="external-link" className="size-3.5 [&_svg]:size-3.5" />
                        </Button>
                      </SimpleTooltip>
                    )}
                    {onRevealFile && (
                      <SimpleTooltip content={uiText(revealInFileManagerKey())}>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="size-6"
                          aria-label={uiText(revealNamedInFileManagerKey(), { name: file.name })}
                          onClick={() => onRevealFile(file.path)}
                        >
                          <AnimatedGlyph icon={FolderOpen} meaning="folder-open" className="size-3.5 [&_svg]:size-3.5" />
                        </Button>
                      </SimpleTooltip>
                    )}
                  </div>
                </div>
              </ContextMenuTrigger>
              <ContextMenuContent className="action-menu">
                {onOpenFile && (
                  <ContextMenuItem onSelect={() => onOpenFile(file.path)}>
                    <AnimatedGlyph icon={Eye} meaning="eye" />{uiText('files_preview')}
                  </ContextMenuItem>
                )}
                {onOpenExternalFile && (
                  <ContextMenuItem onSelect={() => onOpenExternalFile(file.path)}>
                    <AnimatedGlyph icon={ExternalLink} meaning="external-link" />{uiText('common_openFile')}
                  </ContextMenuItem>
                )}
                {onRevealFile && (
                  <ContextMenuItem onSelect={() => onRevealFile(file.path)}>
                    <AnimatedGlyph icon={FolderOpen} meaning="folder-open" />{uiText(revealInFileManagerKey())}
                  </ContextMenuItem>
                )}
                {onSaveFileAs && (
                  <ContextMenuItem onSelect={() => onSaveFileAs(file.path)}>
                    <AnimatedGlyph icon={Download} meaning="download" />{uiText('files_saveMenu')}
                  </ContextMenuItem>
                )}
                <ContextMenuSeparator />
                <ContextMenuItem onSelect={() => void copyFilePath(file.path)}>
                  <AnimatedGlyph icon={Copy} meaning="copy" />{uiText('common_path')}
                </ContextMenuItem>
              </ContextMenuContent>
            </ContextMenu>
          ))}

          {hasOverflow && (
            <button
              type="button"
              className="chat-edited-files-more"
              onClick={() => setShowAll(v => !v)}
            >
              {showAll ? uiText('inlineChat_collapse') : uiText('inlineChat_all', { n: files.length.toLocaleString(locale), left: (files.length - DEFAULT_VISIBLE_COUNT).toLocaleString(locale) })}
            </button>
          )}
        </div>
      </AnimatedCollapse>
    </div>
  )
}
