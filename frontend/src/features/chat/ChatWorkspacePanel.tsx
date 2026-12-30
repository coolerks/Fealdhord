import { translateUI, useLocale, useUI } from '@/i18n'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Events } from '@wailsio/runtime'
import {
  ArrowLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FolderOpen,
  RefreshCw,
  X,
} from 'lucide-react'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { FileTypeIcon } from '@/components/FileTypeIcon'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from '@/components/ui/context-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { availableCodeTheme, useScopedCodeTheme } from '@/features/reader/code-themes'
import type { highlightText } from '@/features/reader/highlight-code'
import { revealInFileManagerErrorKey, revealInFileManagerKey } from '@/lib/environment'
import { getScrollBehavior } from '@/lib/motion-tokens'
import { notify } from '@/lib/notifications'
import { cn } from '@/lib/utils'
import {
  ClearWorkspaceWatches,
  ListWorkspaceDir,
  OpenWorkspacePath,
  ReadWorkspaceFile,
  RevealWorkspacePath,
  SaveWorkspaceFileAs,
  UnwatchWorkspaceDir,
  WatchWorkspaceDir,
  WorkspaceInfo,
} from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/api'
import type {
  WorkspaceDirPage,
  WorkspaceEntry,
  WorkspaceFilePreview,
  WorkspaceInfo as WorkspaceInfoModel,
  WorkspaceRootInfo,
} from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/models'
import { ChatMarkdown } from './ChatMarkdown'

export interface FilePreviewTarget {
  path: string
  startLine?: number
  endLine?: number
}

interface WorkspaceChangedPayload {
  conversationId?: string
  rootIndex?: number
  relPath?: string
  path?: string
  kind?: 'dir' | 'file'
}

interface LoadedDirectory extends WorkspaceDirPage {
  nextOffset: number
}

interface DirectoryRequest {
  pending: boolean
  nextOffset?: number
}

interface PanelRequests {
  conversationId: string
  dirs: Map<string, DirectoryRequest>
  info?: symbol
  initialized: boolean
}

const WORKSPACE_CHANGED_EVENT = 'fealdhord:chat-workspace-changed'
const PAGE_LIMIT = 500

function dirKey(rootIndex: number, relPath: string): string {
  return `${rootIndex}:${relPath}`
}

function comparablePath(path: string) {
  return /^[a-z]:|^\\\\/i.test(path) ? path.replace(/\\/g, '/').toLowerCase() : path
}

function previewAffected(previewPath: string, eventPath: string, kind: WorkspaceChangedPayload['kind']) {
  const preview = comparablePath(previewPath)
  const changed = comparablePath(eventPath)
  if (kind === 'file') return preview === changed
  if (kind === 'dir') return preview.startsWith(changed.endsWith('/') ? changed : changed + '/')
  return false
}

function formatFileSize(bytes: number, locale: string): string {
  if (!Number.isFinite(bytes) || bytes < 0) return ''
  if (bytes < 1024) return `${bytes.toLocaleString(locale)} B`
  const units = ['KB', 'MB', 'GB']
  let value = bytes / 1024
  let idx = 0
  while (value >= 1024 && idx < units.length - 1) {
    value /= 1024
    idx++
  }
  const digits = value >= 100 ? 0 : 1
  return `${value.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits })} ${units[idx]}`
}

function formatModTime(ms: number, locale: string): string {
  if (!ms) return ''
  try {
    return new Date(ms).toLocaleString(locale)
  } catch {
    return ''
  }
}

async function copyText(text: string, kind: 'path' | 'text') {
  try {
    await navigator.clipboard.writeText(text)
    void notify(translateUI(kind === 'path' ? 'files_pathOk' : 'files_textOk'))
  } catch {
    void notify(translateUI(kind === 'path' ? 'files_pathFail' : 'files_textFail'), undefined, true)
  }
}

export function ChatWorkspacePanel({
  conversationId,
  open,
  previewTarget,
  codeTheme,
  refreshSignal,
  onOpenPreview,
  onClearPreview,
  onClose,
}: {
  conversationId: string
  open: boolean
  previewTarget: FilePreviewTarget | null
  codeTheme: string
  refreshSignal: number
  onOpenPreview: (target: FilePreviewTarget) => void
  onClearPreview: () => void
  onClose: () => void
}) {
  const uiText = useUI()
  const [info, setInfo] = useState<WorkspaceInfoModel | null>(null)
  const [infoLoading, setInfoLoading] = useState(false)
  const [infoError, setInfoError] = useState(false)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [pages, setPages] = useState<Record<string, LoadedDirectory>>({})
  const [loadingDirs, setLoadingDirs] = useState<Record<string, boolean>>({})
  const [previewVersion, setPreviewVersion] = useState(0)

  const expandedRef = useRef(expanded)
  expandedRef.current = expanded
  const previewTargetRef = useRef(previewTarget)
  previewTargetRef.current = previewTarget
  const requests = useRef<PanelRequests | null>(null)

  const loadDir = useCallback(async (rootIndex: number, relPath: string, offset = 0) => {
    const scope = requests.current
    if (!scope) return
    const key = dirKey(rootIndex, relPath)
    const previous = scope.dirs.get(key)
    if (offset > 0 && (previous?.pending || previous?.nextOffset !== offset)) return

    const request: DirectoryRequest = { pending: true, nextOffset: previous?.nextOffset }
    scope.dirs.set(key, request)
    const isCurrent = () => requests.current === scope && scope.dirs.get(key) === request
    setLoadingDirs(prev => ({ ...prev, [key]: true }))
    try {
      const page = await ListWorkspaceDir(scope.conversationId, rootIndex, relPath, offset, PAGE_LIMIT)
      if (!isCurrent()) return
      const nextOffset = offset + (page.entries?.length ?? 0)
      request.nextOffset = nextOffset
      setPages(prev => {
        const entries = new Map<string, WorkspaceEntry>()
        if (offset > 0) {
          for (const entry of prev[key]?.entries ?? []) entries.set(entry.relPath, entry)
        }
        for (const entry of page.entries ?? []) entries.set(entry.relPath, entry)
        return { ...prev, [key]: { ...page, entries: [...entries.values()], nextOffset } }
      })
    } catch {
      // 保留已显示页面，允许重试。
    } finally {
      if (isCurrent()) {
        request.pending = false
        setLoadingDirs(prev => {
          const next = { ...prev }
          delete next[key]
          return next
        })
      }
    }
  }, [])

  const loadWorkspaceInfo = useCallback(async () => {
    const scope = requests.current
    if (!scope) return
    const token = Symbol()
    scope.info = token
    const isCurrent = () => requests.current === scope && scope.info === token
    setInfoLoading(true)
    setInfoError(false)
    try {
      const next = await WorkspaceInfo(scope.conversationId)
      if (!isCurrent()) return
      setInfo(next)
      if (!scope.initialized) {
        scope.initialized = true
        const first = next.roots?.find(root => root.exists) ?? next.roots?.[0]
        if (first) {
          const key = dirKey(first.index, '')
          setExpanded(prev => ({ ...prev, [key]: true }))
          if (first.exists) {
            void loadDir(first.index, '')
            void WatchWorkspaceDir(scope.conversationId, first.index, '').catch(() => { /* 监听降级 */ })
          }
        }
      }
    } catch {
      if (isCurrent()) setInfoError(true)
    } finally {
      if (isCurrent()) setInfoLoading(false)
    }
  }, [loadDir])

  useEffect(() => {
    setInfo(null)
    setExpanded({})
    setPages({})
    setLoadingDirs({})
    if (!open || !conversationId) return
    requests.current = { conversationId, dirs: new Map(), initialized: false }
    void loadWorkspaceInfo()
    return () => {
      requests.current = null
      void ClearWorkspaceWatches(conversationId).catch(() => { /* 忽略清理错误 */ })
    }
  }, [open, conversationId, loadWorkspaceInfo])

  const refreshExpanded = useCallback(() => {
    const scope = requests.current
    if (!scope) return
    void loadWorkspaceInfo()
    for (const [key, isOpen] of Object.entries(expandedRef.current)) {
      if (!isOpen) continue
      const sep = key.indexOf(':')
      if (sep < 0) continue
      const rootIndex = Number(key.slice(0, sep))
      const relPath = key.slice(sep + 1)
      void loadDir(rootIndex, relPath)
      void WatchWorkspaceDir(scope.conversationId, rootIndex, relPath).catch(() => { /* 忽略 */ })
    }
    if (previewTargetRef.current) {
      setPreviewVersion(v => v + 1)
    }
  }, [loadDir, loadWorkspaceInfo])

  // 工具执行完毕或消息更新信号触发轻量刷新
  useEffect(() => {
    if (!open || !conversationId || refreshSignal === 0) return
    refreshExpanded()
  }, [open, conversationId, refreshSignal, refreshExpanded])

  // 窗口重新聚焦时兜底同步
  useEffect(() => {
    if (!open || !conversationId) return
    const onFocus = () => refreshExpanded()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [open, conversationId, refreshExpanded])

  // 订阅后端 fsnotify 按需目录变更事件
  useEffect(() => {
    if (!open || !conversationId) return
    return Events.On(WORKSPACE_CHANGED_EVENT, (ev: { data?: WorkspaceChangedPayload }) => {
      const payload = ev?.data
      if (!payload || payload.conversationId !== conversationId) return
      const previewPath = previewTargetRef.current?.path
      if (previewPath && payload.path && previewAffected(previewPath, payload.path, payload.kind)) {
        setPreviewVersion(v => v + 1)
      }
      if (payload.kind === 'dir' && typeof payload.rootIndex === 'number') {
        const rel = payload.relPath ?? ''
        const key = dirKey(payload.rootIndex, rel)
        if (expandedRef.current[key]) {
          void loadDir(payload.rootIndex, rel)
        }
      }
    })
  }, [open, conversationId, loadDir])

  const toggleDir = useCallback((rootIndex: number, relPath: string) => {
    const key = dirKey(rootIndex, relPath)
    const currentlyOpen = Boolean(expandedRef.current[key])
    const nextOpen = !currentlyOpen
    setExpanded(prev => ({ ...prev, [key]: nextOpen }))
    if (nextOpen) {
      void loadDir(rootIndex, relPath)
      void WatchWorkspaceDir(conversationId, rootIndex, relPath).catch(() => { /* 忽略 */ })
    } else {
      void UnwatchWorkspaceDir(conversationId, rootIndex, relPath).catch(() => { /* 忽略 */ })
    }
  }, [conversationId, loadDir])

  const revealPath = useCallback((path: string) => {
    void RevealWorkspacePath(conversationId, path).catch(() => notify(translateUI(revealInFileManagerErrorKey()), undefined, true))
  }, [conversationId])

  const openExternal = useCallback((path: string) => {
    void OpenWorkspacePath(conversationId, path).catch(() => notify(translateUI('files_open'), undefined, true))
  }, [conversationId])

  const saveAs = useCallback((path: string) => {
    void SaveWorkspaceFileAs(conversationId, path).then(saved => {
      if (saved) void notify(translateUI('files_saved'))
    }).catch(() => notify(translateUI('files_saveFail'), undefined, true))
  }, [conversationId])

  if (!open) return null

  return (
    <aside className="chat-workspace-panel" aria-label={uiText('chatPref_files')}>
      {previewTarget ? (
        <WorkspaceFileViewer
          conversationId={conversationId}
          target={previewTarget}
          codeTheme={codeTheme}
          version={previewVersion}
          onBack={onClearPreview}
          onClose={onClose}
          onOpenExternal={openExternal}
          onReveal={revealPath}
          onSaveAs={saveAs}
        />
      ) : (
        <>
          <header className="chat-workspace-panel-header">
            <span className="truncate text-sm font-medium text-foreground">{uiText('chatPref_files')}</span>
            <div className="flex shrink-0 items-center gap-1">
              <SimpleTooltip content={uiText('common_refresh')}>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={uiText('files_refresh')}
                  onClick={refreshExpanded}
                >
                  <AnimatedGlyph icon={RefreshCw} meaning="refresh" className="size-3.5 [&_svg]:size-3.5" />
                </Button>
              </SimpleTooltip>
              <SimpleTooltip content={uiText('common_close')}>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={uiText('files_close')}
                  onClick={onClose}
                >
                  <AnimatedGlyph icon={X} meaning="x" className="size-4 [&_svg]:size-4" />
                </Button>
              </SimpleTooltip>
            </div>
          </header>
          <div className="chat-workspace-panel-body">
            {infoLoading && !info && (
              <div className="space-y-2 p-3">
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-6 w-2/3" />
                <Skeleton className="h-6 w-4/5" />
              </div>
            )}
            {infoError && (
              <div className="p-4 text-xs text-destructive">{uiText('files_info')}</div>
            )}
            {!infoLoading && !infoError && info && (info.roots ?? []).length === 0 && (
              <div className="p-4 text-xs text-muted-foreground">{uiText('files_none')}</div>
            )}
            {info && (info.roots ?? []).map(root => (
              <RootBranch
                key={`${root.index}-${root.path}`}
                root={root}
                expanded={expanded}
                pages={pages}
                loadingDirs={loadingDirs}
                onToggleDir={toggleDir}
                onLoadMore={(rootIndex, relPath, offset) => void loadDir(rootIndex, relPath, offset)}
                onSelectFile={path => onOpenPreview({ path })}
                onReveal={revealPath}
                onOpenExternal={openExternal}
                onSaveAs={saveAs}
              />
            ))}
          </div>
        </>
      )}
    </aside>
  )
}

function RootBranch({
  root,
  expanded,
  pages,
  loadingDirs,
  onToggleDir,
  onLoadMore,
  onSelectFile,
  onReveal,
  onOpenExternal,
  onSaveAs,
}: {
  root: WorkspaceRootInfo
  expanded: Record<string, boolean>
  pages: Record<string, LoadedDirectory>
  loadingDirs: Record<string, boolean>
  onToggleDir: (rootIndex: number, relPath: string) => void
  onLoadMore: (rootIndex: number, relPath: string, offset: number) => void
  onSelectFile: (path: string) => void
  onReveal: (path: string) => void
  onOpenExternal: (path: string) => void
  onSaveAs: (path: string) => void
}) {
  const uiText = useUI()
  const key = dirKey(root.index, '')
  const isOpen = Boolean(expanded[key])
  const page = pages[key]
  const loading = Boolean(loadingDirs[key])

  return (
    <div className="chat-tree-root">
      <ContextMenu>
        <SimpleTooltip content={root.path}>
          <ContextMenuTrigger asChild>
            <button
              type="button"
              className="chat-tree-row chat-tree-root-row"
              aria-expanded={isOpen}
              onClick={() => onToggleDir(root.index, '')}
            >
              <ChevronRight className={cn('size-3.5 shrink-0 text-muted-foreground transition-transform', isOpen && 'rotate-90')} aria-hidden="true" />
              <FileTypeIcon name={root.name} isDir open={isOpen} className="size-4" />
              <span className="min-w-0 flex-1 truncate font-medium">{root.name}</span>
              {root.unavailable && <span className="shrink-0 text-[11px] text-destructive">{uiText('files_unavailable')}</span>}
            </button>
          </ContextMenuTrigger>
        </SimpleTooltip>
        <ContextMenuContent className="action-menu">
          <ContextMenuItem disabled={!root.exists} onSelect={() => onOpenExternal(root.path)}>
            <AnimatedGlyph icon={FolderOpen} meaning="folder-output" />{uiText('files_folder')}
          </ContextMenuItem>
          <ContextMenuItem disabled={!root.exists} onSelect={() => onReveal(root.path)}>
            <AnimatedGlyph icon={ExternalLink} meaning="folder-open" />{uiText(revealInFileManagerKey())}
          </ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem onSelect={() => void copyText(root.path, 'path')}>
            <AnimatedGlyph icon={Copy} meaning="copy" />{uiText('common_path')}
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>

      {isOpen && (
        <div role="group">
          {!root.exists ? (
            <div className="py-2 pl-7 pr-3 text-xs text-muted-foreground">
              {root.unavailable ? uiText('files_gone') : uiText('files_noFiles')}
            </div>
          ) : loading && !page ? (
            <div className="space-y-1.5 py-1.5 pl-7 pr-3">
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-5 w-1/2" />
            </div>
          ) : page && (page.entries ?? []).length === 0 ? (
            <div className="py-1.5 pl-7 pr-3 text-xs text-muted-foreground">{uiText('files_empty')}</div>
          ) : page ? (
            <TreeChildren
              rootIndex={root.index}
              relPath=""
              depth={1}
              page={page}
              expanded={expanded}
              pages={pages}
              loadingDirs={loadingDirs}
              onToggleDir={onToggleDir}
              onLoadMore={onLoadMore}
              onSelectFile={onSelectFile}
              onReveal={onReveal}
              onOpenExternal={onOpenExternal}
              onSaveAs={onSaveAs}
            />
          ) : null}
        </div>
      )}
    </div>
  )
}

function TreeChildren({
  rootIndex,
  relPath,
  depth,
  page,
  expanded,
  pages,
  loadingDirs,
  onToggleDir,
  onLoadMore,
  onSelectFile,
  onReveal,
  onOpenExternal,
  onSaveAs,
}: {
  rootIndex: number
  relPath: string
  depth: number
  page: LoadedDirectory
  expanded: Record<string, boolean>
  pages: Record<string, LoadedDirectory>
  loadingDirs: Record<string, boolean>
  onToggleDir: (rootIndex: number, relPath: string) => void
  onLoadMore: (rootIndex: number, relPath: string, offset: number) => void
  onSelectFile: (path: string) => void
  onReveal: (path: string) => void
  onOpenExternal: (path: string) => void
  onSaveAs: (path: string) => void
}) {
  const locale = useLocale()
  const uiText = useUI()
  const indentPx = 10 + depth * 14
  const entries = page.entries ?? []

  return (
    <>
      {entries.map((entry: WorkspaceEntry) => {
        const entryKey = dirKey(rootIndex, entry.relPath)
        const isOpen = entry.isDir && Boolean(expanded[entryKey])
        const childPage = entry.isDir ? pages[entryKey] : undefined
        const childLoading = entry.isDir && Boolean(loadingDirs[entryKey])

        return (
          <div key={entry.relPath}>
            <ContextMenu>
              <SimpleTooltip content={entry.path}>
                <ContextMenuTrigger asChild>
                  <button
                    type="button"
                    className="chat-tree-row"
                    style={{ paddingInlineStart: `${indentPx}px` }}
                    aria-expanded={entry.isDir ? isOpen : undefined}
                    onClick={() => {
                      if (entry.isDir) onToggleDir(rootIndex, entry.relPath)
                      else onSelectFile(entry.path)
                    }}
                  >
                    {entry.isDir ? (
                      <ChevronRight className={cn('size-3.5 shrink-0 text-muted-foreground transition-transform', isOpen && 'rotate-90')} aria-hidden="true" />
                    ) : (
                      <span className="inline-block size-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <FileTypeIcon name={entry.name} isDir={entry.isDir} open={isOpen} className="size-4" />
                    <span className="min-w-0 flex-1 truncate">{entry.name}</span>
                  </button>
                </ContextMenuTrigger>
              </SimpleTooltip>
              <ContextMenuContent className="action-menu">
                {!entry.isDir && (
                  <ContextMenuItem onSelect={() => onSelectFile(entry.path)}>
                    <AnimatedGlyph icon={Eye} meaning="eye" />{uiText('files_preview')}
                  </ContextMenuItem>
                )}
                <ContextMenuItem onSelect={() => onOpenExternal(entry.path)}>
                  <AnimatedGlyph icon={entry.isDir ? FolderOpen : ExternalLink} meaning={entry.isDir ? 'folder-output' : 'external-link'} />{entry.isDir ? uiText('files_folder') : uiText('common_openFile')}
                </ContextMenuItem>
                <ContextMenuItem onSelect={() => onReveal(entry.path)}>
                  <AnimatedGlyph icon={FolderOpen} meaning="folder-open" />{uiText(revealInFileManagerKey())}
                </ContextMenuItem>
                {!entry.isDir && (
                  <ContextMenuItem onSelect={() => onSaveAs(entry.path)}>
                    <AnimatedGlyph icon={Download} meaning="download" />{uiText('files_saveMenu')}
                  </ContextMenuItem>
                )}
                <ContextMenuSeparator />
                <ContextMenuItem onSelect={() => void copyText(entry.path, 'path')}>
                  <AnimatedGlyph icon={Copy} meaning="copy" />{uiText('common_path')}
                </ContextMenuItem>
              </ContextMenuContent>
            </ContextMenu>

            {entry.isDir && isOpen && (
              <div role="group">
                {childLoading && !childPage ? (
                  <div className="space-y-1 py-1 pr-3" style={{ paddingInlineStart: `${indentPx + 18}px` }}>
                    <Skeleton className="h-5 w-2/3" />
                  </div>
                ) : childPage && (childPage.entries ?? []).length === 0 ? (
                  <div className="py-1 pr-3 text-xs text-muted-foreground" style={{ paddingInlineStart: `${indentPx + 18}px` }}>
                    {uiText('files_empty')}
                  </div>
                ) : childPage ? (
                  <TreeChildren
                    rootIndex={rootIndex}
                    relPath={entry.relPath}
                    depth={depth + 1}
                    page={childPage}
                    expanded={expanded}
                    pages={pages}
                    loadingDirs={loadingDirs}
                    onToggleDir={onToggleDir}
                    onLoadMore={onLoadMore}
                    onSelectFile={onSelectFile}
                    onReveal={onReveal}
                    onOpenExternal={onOpenExternal}
                    onSaveAs={onSaveAs}
                  />
                ) : null}
              </div>
            )}
          </div>
        )
      })}
      {page.hasMore && (
        <Button
          type="button"
          variant="ghost"
          className="chat-tree-row h-auto justify-start rounded-none text-xs text-muted-foreground hover:text-foreground"
          style={{ paddingInlineStart: `${indentPx + 18}px` }}
          disabled={Boolean(loadingDirs[dirKey(rootIndex, relPath)])}
          onClick={() => onLoadMore(rootIndex, relPath, page.nextOffset)}
        >
          {uiText('files_more', { n: Math.max(0, page.total - page.nextOffset).toLocaleString(locale) })}
        </Button>
      )}
    </>
  )
}

function WorkspaceFileViewer({
  conversationId,
  target,
  codeTheme,
  version,
  onBack,
  onClose,
  onOpenExternal,
  onReveal,
  onSaveAs,
}: {
  conversationId: string
  target: FilePreviewTarget
  codeTheme: string
  version: number
  onBack: () => void
  onClose: () => void
  onOpenExternal: (path: string) => void
  onReveal: (path: string) => void
  onSaveAs: (path: string) => void
}) {
  const uiText = useUI()
  const [preview, setPreview] = useState<WorkspaceFilePreview | null>(null)
  const [loading, setLoading] = useState(true)
  const locale = useLocale()
  const [error, setError] = useState(false)
  const [mdMode, setMdMode] = useState<'rendered' | 'source'>('rendered')
  const [imageActual, setImageActual] = useState(false)
  const [highlighted, setHighlighted] = useState<{ path: string; content: string; result?: ReturnType<typeof highlightText> }>()
  const codeContainerRef = useRef<HTMLDivElement>(null)

  const resolvedTheme = availableCodeTheme(codeTheme || 'app')
  const isCodeLike = preview?.kind === 'code' || preview?.kind === 'text' || (preview?.kind === 'markdown' && mdMode === 'source')
  const activeCodeTheme = useScopedCodeTheme(resolvedTheme, '.file-preview-code', Boolean(isCodeLike))

  useEffect(() => {
    let alive = true
    setLoading(true)
    setError(false)
    setImageActual(false)
    void ReadWorkspaceFile(conversationId, target.path)
      .then(data => {
        if (!alive) return
        setPreview(data)
        if (data.kind === 'markdown' && target.startLine) {
          setMdMode('source')
        } else if (data.kind === 'markdown') {
          setMdMode('rendered')
        }
      })
      .catch(() => {
        if (alive) {
          setPreview(null)
          setError(true)
        }
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => { alive = false }
  }, [conversationId, target.path, target.startLine, version])

  useEffect(() => {
    const content = preview?.content
    if (!preview || !isCodeLike || !content) return
    let alive = true
    void import('@/features/reader/highlight-code').then(({ highlightText }) => {
      if (!alive) return
      // 对较长代码文件放宽上限，同时保持单文件保护在 200KB 内高亮，超出直接纯文本展示防主线程卡顿
      const result = content.length <= 200_000
        ? highlightText(content, preview.language || undefined, 200_000)
        : undefined
      setHighlighted({ path: preview.path, content, result })
    }).catch(() => { /* 回退纯文本 */ })
    return () => { alive = false }
  }, [preview, isCodeLike])

  const codeLines = useMemo(() => {
    if (!preview?.content) return []
    return preview.content.split('\n')
  }, [preview?.content])

  const highlightedLines = useMemo(() => {
    if (!preview || highlighted?.path !== preview.path || highlighted?.content !== preview.content || !highlighted.result?.html) {
      return null
    }
    return highlighted.result.html.split('\n')
  }, [highlighted, preview])

  // 定位到行号锚点
  useEffect(() => {
    if (!target.startLine || !isCodeLike || loading) return
    const el = codeContainerRef.current?.querySelector(`[data-line="${target.startLine}"]`)
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'center', behavior: getScrollBehavior() })
    }
  }, [target.startLine, target.endLine, isCodeLike, loading, highlightedLines])

  const displayName = preview?.name || target.path.split(/[/\\]/).at(-1) || target.path

  return (
    <>
      <header className="chat-workspace-panel-header">
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <SimpleTooltip content={uiText('files_tree')}>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={uiText('files_tree')}
              onClick={onBack}
            >
              <AnimatedGlyph icon={ArrowLeft} meaning="arrow-left" className="size-3.5 [&_svg]:size-3.5" />
            </Button>
          </SimpleTooltip>
          <FileTypeIcon name={displayName} className="size-4" />
          <SimpleTooltip content={target.path}>
            <span className="min-w-0 flex-1 truncate text-sm font-medium">
              {displayName}
            </span>
          </SimpleTooltip>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          {preview?.kind === 'markdown' && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={() => setMdMode(m => (m === 'rendered' ? 'source' : 'rendered'))}
            >
              {mdMode === 'rendered' ? uiText('files_source') : uiText('theme_preview')}
            </Button>
          )}
          {preview && preview.content && (
            <SimpleTooltip content={uiText('files_copy')}>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={uiText('files_copyFile')}
                onClick={() => void copyText(preview.content ?? '', 'text')}
              >
                <AnimatedGlyph icon={Copy} meaning="copy" className="size-3.5 [&_svg]:size-3.5" />
              </Button>
            </SimpleTooltip>
          )}
          <SimpleTooltip content={uiText('common_openFile')}>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={uiText('common_openFile')}
              onClick={() => onOpenExternal(target.path)}
            >
              <AnimatedGlyph icon={ExternalLink} meaning="external-link" className="size-3.5 [&_svg]:size-3.5" />
            </Button>
          </SimpleTooltip>
          <SimpleTooltip content={uiText(revealInFileManagerKey())}>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={uiText(revealInFileManagerKey())}
              onClick={() => onReveal(target.path)}
            >
              <AnimatedGlyph icon={FolderOpen} meaning="folder-open" className="size-3.5 [&_svg]:size-3.5" />
            </Button>
          </SimpleTooltip>
          <SimpleTooltip content={uiText('files_save')}>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={uiText('files_save')}
              onClick={() => onSaveAs(target.path)}
            >
              <AnimatedGlyph icon={Download} meaning="download" className="size-3.5 [&_svg]:size-3.5" />
            </Button>
          </SimpleTooltip>
          <SimpleTooltip content={uiText('common_close')}>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={uiText('files_close')}
              onClick={onClose}
            >
              <AnimatedGlyph icon={X} meaning="x" className="size-4 [&_svg]:size-4" />
            </Button>
          </SimpleTooltip>
        </div>
      </header>

      <div className="chat-workspace-panel-body">
        {loading && (
          <div className="space-y-2 p-4">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        )}
        {!loading && error && (
          <div className="flex flex-col items-start gap-3 p-4 text-sm text-muted-foreground">
            <p className="text-destructive">{uiText('files_missing')}</p>
            <Button type="button" size="sm" variant="outline" onClick={onBack}>{uiText('files_list')}</Button>
          </div>
        )}
        {!loading && !error && preview && (
          <>
            {preview.truncated && (
              <div className="border-b border-border bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground">
                {uiText('files_large')}
              </div>
            )}
            {preview.kind === 'markdown' && mdMode === 'rendered' && (
              <div className="p-4">
                <ChatMarkdown text={preview.content ?? ''} streaming={false} />
              </div>
            )}
            {isCodeLike && (
              <div
                ref={codeContainerRef}
                className="file-preview-code hljs"
                data-code-theme={activeCodeTheme}
              >
                <table className="file-preview-code-table">
                  <tbody>
                    {codeLines.map((rawLine, index) => {
                      const lineNumber = index + 1
                      const inRange = Boolean(
                        target.startLine &&
                        lineNumber >= target.startLine &&
                        lineNumber <= (target.endLine ?? target.startLine),
                      )
                      const htmlLine = highlightedLines?.[index]
                      return (
                        <tr key={lineNumber} data-line={lineNumber} data-highlighted-line={inRange || undefined}>
                          <td className="file-preview-line-no" aria-hidden="true">{lineNumber}</td>
                          <td className="file-preview-line-code">
                            {htmlLine !== undefined
                              ? <span dangerouslySetInnerHTML={{ __html: htmlLine || ' ' }} />
                              : (rawLine || ' ')}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {preview.kind === 'image' && preview.dataUrl && (
              <div className="flex min-h-full flex-col items-center justify-center p-4">
                <img
                  src={preview.dataUrl}
                  alt={preview.name}
                  className={cn(
                    'cursor-zoom-in rounded-md border border-border/60 transition-transform',
                    imageActual ? 'max-w-none cursor-zoom-out' : 'max-h-[75vh] max-w-full object-contain',
                  )}
                  onClick={() => setImageActual(v => !v)}
                />
                <div className="mt-2 text-xs text-muted-foreground">
                  {formatFileSize(preview.size, locale)} · {uiText(imageActual ? 'files_fit' : 'files_actual')}
                </div>
              </div>
            )}
            {preview.kind === 'binary' && (
              <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
                <FileTypeIcon name={preview.name} className="size-12" />
                <div className="max-w-full truncate text-sm font-medium">{preview.name}</div>
                <div className="text-xs text-muted-foreground">
                  {formatFileSize(preview.size, locale)}{preview.modTime ? ` · ${formatModTime(preview.modTime, locale)}` : ''}
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                  <Button type="button" size="sm" onClick={() => onOpenExternal(preview.path)}>
                    <AnimatedGlyph icon={ExternalLink} meaning="external-link" className="size-3.5 [&_svg]:size-3.5" />
                    {uiText('common_openFile')}
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => onReveal(preview.path)}>
                    <AnimatedGlyph icon={FolderOpen} meaning="folder-open" className="size-3.5 [&_svg]:size-3.5" />
                    {uiText(revealInFileManagerKey())}
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  )
}
