import { useUI } from '@/i18n'
import { useMemo, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { FileTypeIcon } from '@/components/FileTypeIcon'
import { FieldError } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import type { SkillFilePreview } from '../../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/models'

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

  const finalize = (map: Map<string, BuilderNode>, depth: number): TreeNode[] => {
    const list: TreeNode[] = []
    for (const bucket of map.values()) {
      const node: TreeNode = {
        ...bucket.node,
        children: bucket.node.isDir ? finalize(bucket.childMap, depth + 1) : [],
      }
      list.push(node)
    }
    return list.sort((a, b) => {
      if (depth === 0) {
        if (a.path === 'SKILL.md') return -1
        if (b.path === 'SKILL.md') return 1
      }
      if (a.isDir !== b.isDir) return a.isDir ? -1 : 1
      return a.name.localeCompare(b.name)
    })
  }

  return { roots: finalize(rootMap, 0), allDirs }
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
            {isOpen && node.children.length > 0 && (
              <ul className="space-y-0.5">{renderTree(node.children, depth + 1)}</ul>
            )}
          </li>
        )
      }
      const active = selectedPath === node.path
      return (
        <li key={node.path}>
          <button
            type="button"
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
              <span className="truncate" title={node.path}>
                {node.name}
              </span>
            </span>
            <span className="shrink-0 text-[11px] font-normal text-muted-foreground/80 tabular-nums">
              {formatFileSize(node.size)}
            </span>
          </button>
        </li>
      )
    })
  }

  return (
    <div
      className={cn(
        'grid min-h-0 overflow-hidden rounded-lg border border-border/75 bg-card sm:grid-cols-[220px_minmax(0,1fr)]',
        heightClass,
      )}
    >
      {/* 左侧树形目录 */}
      <div className="flex min-h-0 flex-col border-b border-border/60 bg-muted/20 sm:border-r sm:border-b-0">
        <div className="flex h-9 shrink-0 items-center border-b border-border/50 px-3 text-xs font-medium text-muted-foreground">
          {uiText('market_skillFiles')} ({files.length})
        </div>
        <div className="min-h-0 flex-1 overflow-auto p-1.5">
          <ul className="space-y-0.5">{renderTree(roots)}</ul>
        </div>
      </div>

      {/* 右侧内容区 */}
      <div className="flex min-h-0 flex-col bg-background">
        <div className="flex h-9 shrink-0 items-center justify-between gap-2 border-b border-border/50 px-3">
          <span className="flex min-w-0 items-center gap-1.5">
            <FileTypeIcon name={selectedPath} className="size-4" />
            <span className="truncate text-xs font-medium text-foreground">{selectedPath}</span>
          </span>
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
