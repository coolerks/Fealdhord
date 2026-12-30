import { useUI } from '@/i18n'
import { useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import { ChevronRight } from 'lucide-react'
import { FileTypeIcon } from '@/components/FileTypeIcon'
import { FieldError } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import type { SkillFilePreview } from '../../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/models'

const DEFAULT_TREE_WIDTH = 240
const MIN_TREE_WIDTH = 160
const MAX_TREE_WIDTH = 460

export interface SkillTreeFileEntry {
  path: string
  size?: number
}

interface TreeNode {
  name: string
  path: string
  isDir: boolean
  size?: number
  children: TreeNode[]
}

function formatFileSize(bytes: number | undefined): string {
  if (!bytes || bytes <= 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function buildFileTree(files: SkillTreeFileEntry[]): { roots: TreeNode[]; allDirs: string[] } {
  type BuilderNode = { node: TreeNode; childMap: Map<string, BuilderNode> }
  const rootMap = new Map<string, BuilderNode>()
  const allDirs: string[] = []

  for (const entry of files) {
    const clean = entry.path.replace(/^\/+|\/+$/g, '')
    if (!clean) continue
    const parts = clean.split('/').filter(Boolean)
    let currentMap = rootMap
    let currentPath = ''
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i]
      currentPath = currentPath ? `${currentPath}/${part}` : part
      const isLast = i === parts.length - 1
      let bucket = currentMap.get(part)
      if (!bucket) {
        bucket = {
          node: {
            name: part,
            path: currentPath,
            isDir: !isLast,
            size: isLast ? entry.size : undefined,
            children: [],
          },
          childMap: new Map(),
        }
        currentMap.set(part, bucket)
        if (!isLast) allDirs.push(currentPath)
      }
      currentMap = bucket.childMap
    }
  }

  const finalize = (map: Map<string, BuilderNode>): TreeNode[] => {
    const list: TreeNode[] = []
    for (const bucket of map.values()) {
      const node: TreeNode = {
        ...bucket.node,
        children: bucket.node.isDir ? finalize(bucket.childMap) : [],
      }
      list.push(node)
    }
    return list.sort((a, b) => {
      if (a.isDir !== b.isDir) return a.isDir ? -1 : 1
      return a.name.localeCompare(b.name)
    })
  }

  return { roots: finalize(rootMap), allDirs }
}

/**
 * 共享树形技能文件浏览器（复用 Material FileTypeIcon），支持：
 * - 市场 Skill 审查弹窗：左侧树形目录 + 右侧只读预览
 * - 自定义/内置 Skill 弹窗：左侧树形目录 + SKILL.md 可编辑/只读 + 任意资源文件只读预览
 */
export function SkillFileTreeViewer({
  files,
  markdown,
  editable = false,
  onMarkdownChange,
  loadFile,
  heightClass = 'h-[360px]',
}: {
  files: SkillTreeFileEntry[]
  markdown: string
  editable?: boolean
  onMarkdownChange?: (next: string) => void
  loadFile?: (path: string) => Promise<SkillFilePreview>
  heightClass?: string
}) {
  const uiText = useUI()
  const { roots, allDirs } = useMemo(() => buildFileTree(files), [files])

  const [selectedPath, setSelectedPath] = useState('SKILL.md')
  const [collapsedDirs, setCollapsedDirs] = useState<Set<string>>(() => new Set())
  const [fileCache, setFileCache] = useState<Record<string, SkillFilePreview>>({})
  const [loadingPath, setLoadingPath] = useState<string | null>(null)
  const [fileError, setFileError] = useState<string>()
  const [treeWidth, setTreeWidth] = useState(DEFAULT_TREE_WIDTH)
  const [isResizing, setIsResizing] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const dragStateRef = useRef<{ startX: number; startWidth: number } | null>(null)

  function clampTreeWidth(next: number) {
    const containerWidth = containerRef.current?.clientWidth ?? 0
    const maxWidth = containerWidth > 0 ? Math.min(MAX_TREE_WIDTH, Math.floor(containerWidth * 0.65)) : MAX_TREE_WIDTH
    return Math.max(MIN_TREE_WIDTH, Math.min(Math.max(MIN_TREE_WIDTH, maxWidth), Math.round(next)))
  }

  function handleSplitterPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragStateRef.current = { startX: event.clientX, startWidth: treeWidth }
    setIsResizing(true)
  }

  function handleSplitterPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragStateRef.current
    if (!drag) return
    setTreeWidth(clampTreeWidth(drag.startWidth + (event.clientX - drag.startX)))
  }

  function handleSplitterPointerEnd(event: ReactPointerEvent<HTMLDivElement>) {
    if (!dragStateRef.current) return
    dragStateRef.current = null
    setIsResizing(false)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  function toggleDir(dirPath: string) {
    setCollapsedDirs(prev => {
      const next = new Set(prev)
      if (next.has(dirPath)) next.delete(dirPath)
      else next.add(dirPath)
      return next
    })
  }

  async function selectFile(path: string) {
    setSelectedPath(path)
    setFileError(undefined)
    if (path === 'SKILL.md' || !loadFile || fileCache[path]) return
    setLoadingPath(path)
    try {
      const res = await loadFile(path)
      setFileCache(prev => ({ ...prev, [path]: res }))
    } catch {
      setFileError(uiText('skillUI_SkillFileUnreadable'))
    } finally {
      setLoadingPath(current => (current === path ? null : current))
    }
  }

  const activeFile: SkillFilePreview | null =
    selectedPath === 'SKILL.md'
      ? { path: 'SKILL.md', content: markdown, size: markdown.length }
      : fileCache[selectedPath] ?? null

  function renderTree(nodes: TreeNode[], depth = 0) {
    return nodes.map(node => {
      const paddingLeft = 8 + depth * 14
      if (node.isDir) {
        const isOpen = !collapsedDirs.has(node.path)
        return (
          <li key={node.path}>
            <SimpleTooltip content={node.path} side="right">
              <button
                type="button"
                onClick={() => toggleDir(node.path)}
                style={{ paddingLeft }}
                className="flex w-full items-center gap-1.5 rounded-md py-1.5 pr-2 text-left text-xs text-foreground/85 transition-colors hover:bg-muted/60"
              >
                <ChevronRight
                  className={cn(
                    'size-3.5 shrink-0 text-muted-foreground transition-transform',
                    isOpen && 'rotate-90',
                  )}
                  aria-hidden="true"
                />
                <FileTypeIcon name={node.name} isDir open={isOpen} className="size-4" />
                <span className="truncate">{node.name}</span>
              </button>
            </SimpleTooltip>
            {isOpen && node.children.length > 0 && (
              <ul className="space-y-0.5">{renderTree(node.children, depth + 1)}</ul>
            )}
          </li>
        )
      }
      const active = selectedPath === node.path
      return (
        <li key={node.path}>
          <SimpleTooltip content={node.path} side="right">
            <button
              type="button"
              aria-current={active || undefined}
              onClick={() => void selectFile(node.path)}
              style={{ paddingLeft }}
              className={cn(
                'flex w-full items-center justify-between gap-2 rounded-md py-1.5 pr-2 text-left text-xs transition-colors',
                active
                  ? 'bg-primary/12 font-medium text-primary'
                  : 'text-foreground/85 hover:bg-muted/60',
              )}
            >
              <span className="flex min-w-0 items-center gap-1.5">
                {allDirs.length > 0 && (
                  <span className="inline-block size-3.5 shrink-0" aria-hidden="true" />
                )}
                <FileTypeIcon name={node.name} className="size-4" />
                <span className="truncate">{node.name}</span>
              </span>
              <span className="shrink-0 text-[11px] font-normal text-muted-foreground/80 tabular-nums">
                {formatFileSize(node.size)}
              </span>
            </button>
          </SimpleTooltip>
        </li>
      )
    })
  }

  return (
    <div
      ref={containerRef}
      style={{ '--skill-tree-width': `${treeWidth}px` } as CSSProperties}
      className={cn(
        'flex min-h-0 flex-col overflow-hidden rounded-lg border border-border/75 bg-card sm:flex-row',
        isResizing && 'select-none',
        heightClass,
      )}
    >
      {/* 左侧树形目录 */}
      <div className="flex min-h-0 flex-col border-b border-border/60 bg-muted/20 sm:w-(--skill-tree-width) sm:shrink-0 sm:border-b-0">
        <div className="flex h-9 shrink-0 items-center border-b border-border/50 px-3 text-xs font-medium text-muted-foreground">
          {uiText('market_skillFiles')} ({files.length})
        </div>
        <div className="min-h-0 flex-1 overflow-auto p-1.5">
          <ul className="space-y-0.5">{renderTree(roots)}</ul>
        </div>
      </div>

      {/* 可拖动分割条 */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label={uiText('market_skillFiles')}
        aria-valuemin={MIN_TREE_WIDTH}
        aria-valuemax={MAX_TREE_WIDTH}
        aria-valuenow={treeWidth}
        tabIndex={0}
        onPointerDown={handleSplitterPointerDown}
        onPointerMove={handleSplitterPointerMove}
        onPointerUp={handleSplitterPointerEnd}
        onPointerCancel={handleSplitterPointerEnd}
        onDoubleClick={() => setTreeWidth(DEFAULT_TREE_WIDTH)}
        onKeyDown={event => {
          if (event.key === 'ArrowLeft') {
            event.preventDefault()
            setTreeWidth(w => clampTreeWidth(w - 16))
          } else if (event.key === 'ArrowRight') {
            event.preventDefault()
            setTreeWidth(w => clampTreeWidth(w + 16))
          } else if (event.key === 'Home') {
            event.preventDefault()
            setTreeWidth(DEFAULT_TREE_WIDTH)
          }
        }}
        className={cn(
          'relative hidden w-px shrink-0 cursor-col-resize touch-none bg-border/60 transition-colors hover:bg-primary/60 focus-visible:bg-primary focus-visible:outline-none sm:block',
          'after:absolute after:inset-y-0 after:-inset-x-1.5 after:content-[""]',
          isResizing && 'bg-primary/70',
        )}
      />

      {/* 右侧内容区 */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-background">
        <div className="flex h-9 shrink-0 items-center justify-between gap-2 border-b border-border/50 px-3">
          <SimpleTooltip content={selectedPath}>
            <span className="flex min-w-0 items-center gap-1.5">
              <FileTypeIcon name={selectedPath} className="size-4" />
              <span className="truncate text-xs font-medium text-foreground">{selectedPath}</span>
            </span>
          </SimpleTooltip>
          {activeFile?.truncated && (
            <span className="text-[11px] text-amber-600 dark:text-amber-400">{uiText('market_skillTruncated')}</span>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-auto p-3">
          {selectedPath === 'SKILL.md' && editable && onMarkdownChange ? (
            <Textarea
              id="ai-skill-markdown"
              aria-label="SKILL.md"
              className="h-full min-h-[260px] resize-none border-0 bg-transparent p-0 font-mono text-xs leading-relaxed shadow-none focus-visible:ring-0"
              value={markdown}
              required
              onChange={event => onMarkdownChange(event.target.value)}
            />
          ) : loadingPath === selectedPath ? (
            <p className="text-xs text-muted-foreground">{uiText('market_loading')}</p>
          ) : fileError ? (
            <FieldError>{fileError}</FieldError>
          ) : activeFile?.binary ? (
            <p className="text-xs text-muted-foreground">{uiText('market_skillBinaryFile')}</p>
          ) : (
            <pre className="select-text whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-foreground/90">
              {activeFile?.content ?? ''}
            </pre>
          )}
        </div>
      </div>
    </div>
  )
}
