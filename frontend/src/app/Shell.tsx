import { useUI } from '@/i18n'
import { webMode } from '@/lib/access'
import { CategoryOverview, CategoryTabs } from '@/features/categories/CategoryOverview'
import { useOverviewTimer } from '@/features/categories/overview-data'
import { effective, newTracking, landingFor, useTracking } from '@/features/categories/tracking'
import { useNavigation } from '@/features/categories/use-navigation'
import { AssessmentShortcut } from '@/features/article-ai/AssessmentShortcut'
import { notify } from '@/lib/notifications'
import { toast } from '@/components/ui/toast-manager'
import { NotificationBell, useInboxMonitor } from '@/features/notifications/NotificationCenter'
import { UpdateReadyDialog, useUpdaterMonitor } from './UpdateMonitor'
import { OPMLTransferHost } from '@/features/transfer/TransferPanel'
import { ShortcutKeys } from '@/components/shortcut-keys'
import { openChat, requestChatFind, syncInlineContext, useChatTarget } from '@/features/chat/chat-scope'
import { useChatActivityTracker } from '@/features/chat/useChatActivityTracker'
import { lazy, Suspense, useCallback, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, MotionConfig, motion, useIsPresent } from 'motion/react'
import { Archive, Circle, CircleCheck, MoreHorizontal, PanelLeftClose, PanelLeftOpen, Settings, Star, Trash2, X } from 'lucide-react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { LibraryEmpty } from '@/features/articles/LibraryEmpty'
import { ApplicationMenu } from './ApplicationMenu'
import { GlobalContextMenu } from './GlobalContextMenu'
import { native } from '@/lib/native'
import { captureTextTarget, editText } from '@/lib/text-actions'
import { isCommand,runCommand } from '@/lib/commands'
import { readReaderSelection, requestReaderFind, requestReaderSearchJump } from '@/lib/reader-find'
import { Dialog,DialogBody,DialogContent,DialogHeader,DialogTitle } from '@/components/ui/dialog'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { AnimatedNumber } from '@/components/animated-number'
import { SemanticButton } from '@/components/semantic-button'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { SimpleTooltip, Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { Splitter } from '@/components/splitter'
import { ArticleCollection } from '@/features/articles/ArticleCollection'
import { maxArticleShareCount } from '@/features/notifications/article-share-preferences'
import type { Article } from '@/lib/library'
import { ArticleViewTransition } from '@/features/articles/ArticleViewTransition'
import { Reader, ReaderEmpty } from '@/features/reader/Reader'
import { useWorkspace } from '@/stores/workspace'
import { closeActiveSettingsOverlay } from '@/features/settings/settings-header-context'
import { desktopPlatform, effectiveMotion, useMediaQuery } from '@/lib/environment'
import { animateWorkspaceEntry } from '@/lib/workspace-motion'
import { DURATION_FAST_EXIT, DURATION_NORMAL, DURATION_NORMAL_EXIT, DURATION_SUBTLE, EASE_EXIT, EASE_EXIT_CSS, EASE_STANDARD, EXIT_RATIO, SPRING_GENTLE, durationMs } from '@/lib/motion-tokens'
import { useLibraryQuery } from '@/features/articles/use-library-query'
import { articleDetailCacheKey, cacheArticle, findCachedArticle, findListCachedArticle, libraryAnchorKey, removeCachedArticle } from '@/lib/library-query'
import { Sidebar } from './Sidebar'
import { SelectionToolbar } from '@/components/SelectionToolbar'
import { ThemeRuntime } from '@/features/themes/ThemeRuntime'
import { Toolbar } from './Toolbar'
import { clearSelectionWithin } from './TextSelection'
import { cn } from '@/lib/utils'
import { isDemoMode } from '@/demo/mode'

const DiagnosticPanel = lazy(() => import('@/features/settings/DiagnosticPanel'))
const InlineChatPanel = lazy(() => import('@/features/chat/InlineChatPanel').then(module => ({ default: module.InlineChatPanel })))
const GlobalChat = lazy(() => import('@/features/chat/ChatDialog').then(module => ({ default: module.GlobalChat })))
const SettingsDialog = lazy(() => import('@/features/settings/SettingsDialog').then(module => ({ default: module.SettingsDialog })))
const CommandPalette = lazy(() => import('./CommandPalette').then(module => ({ default: module.CommandPalette })))
const ArticleShareDialog = lazy(() => import('@/features/notifications/ArticleShareDialog').then(module => ({ default: module.ArticleShareDialog })))
const NotesView = lazy(() => import('@/features/notes/NotesView').then(module => ({ default: module.NotesView })))
const TodayView = lazy(() => import('@/features/today/TodayView').then(module => ({ default: module.TodayView })))
const SaveURLDialog = lazy(() => import('@/features/articles/SaveURLDialog').then(module => ({ default: module.SaveURLDialog })))
const OnboardingDialog = lazy(() => import('@/features/onboarding/OnboardingDialog').then(module => ({ default: module.OnboardingDialog })))

import * as aiConfigAPI from '../../bindings/github.com/coolerks/Fealdhord/internal/aiconfig/api'

import { feedsQueryKey, rssAPI } from '@/lib/rss-api'
import { invalidateRSS } from '@/lib/refresh'
import { batchSetReadWithUndo } from '@/lib/batch-read'
import { ConfirmDialog } from '@/features/settings/settings-primitives'
import { archivedArticlesKey } from '@/features/settings/ArchivedArticles'
import * as libraryAPI from '../../bindings/github.com/coolerks/Fealdhord/internal/library/service'
import type { Page } from '@/lib/rss-api'
import { useRSSSync } from './use-rss-sync'
import { RefreshStatus } from '@/features/feeds/RefreshStatus'


const readFeedMeta = (page: Page) => ({
  icons: new Map(page.items?.map(feed => [feed.id, feed.icon_data])),
  readerOpenModes: new Map(page.items?.map(feed => [feed.id, feed.reader_open_mode])),
  autoTranslateModes: new Map(page.items?.map(feed => [feed.id, feed.auto_translate_mode])),
})
const listMinWidth = 300
const listMaxWidth = 760
const listMaxShare = 0.62

function ReaderTransition({ children, className, mode }: {
  children: ReactNode; className: string; mode: ReturnType<typeof effectiveMotion>
}) {
  const present = useIsPresent()
  const layer = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const element = layer.current
    if (!element) return
    if (!present) clearSelectionWithin(element)
    return () => clearSelectionWithin(element)
  }, [present])
  const outside = mode === 'full' ? { x: '100%', opacity: 1 } : { x: '0%', opacity: 0 }
  const inside = { x: '0%', opacity: 1 }
  const withTiming = (target: typeof inside, exiting = false) => {
    if (mode !== 'full') return target
    const width = layer.current?.offsetWidth ?? 0
    const baseMs = 220 + Math.max(0, width - 400) * .15
    const duration = (exiting ? baseMs * EXIT_RATIO : baseMs) / 1000
    return { ...target, transition: { duration, ease: exiting ? EASE_EXIT : EASE_STANDARD } }
  }
  return <motion.div ref={layer} className={className} inert={!present} aria-hidden={!present || undefined}
    variants={{ enterReader: () => withTiming(inside, false), exitReader: () => withTiming(outside, true) }}
    initial={mode === 'off' ? false : outside} animate="enterReader"
    exit={mode === 'off' ? undefined : 'exitReader'}>
    {children}
  </motion.div>
}

export function Shell() {
  const uiText = useUI()
  useRSSSync()
  useChatActivityTracker()
  const chatKind = useChatTarget(state => state.target?.kind)
  const globalChat = chatKind === 'global'
  const [chatSidebar, setChatSidebar] = useState<HTMLDivElement | null>(null)
  const [settingsSidebar, setSettingsSidebar] = useState<HTMLDivElement | null>(null)
  const [chatReady, setChatReady] = useState(false)
  const [sharing, setSharing] = useState<{ articles: Article[]; batch: boolean; trigger: HTMLButtonElement } | null>(null)
  const shareArticle = useCallback((article: Article, trigger: HTMLButtonElement) => setSharing({ articles: [article], batch: false, trigger }), [])
  const chatVisible = globalChat && chatReady
  const preferences = useWorkspace(state => state.preferences)!
  const patch = useWorkspace(state => state.patch)
  const search = useWorkspace(state => state.search)
  const showSettings = useWorkspace(state => state.showSettings)
  const helpOpen=useWorkspace(state=>state.helpOpen)
  const diagnosticsOpen = useWorkspace(state => state.diagnosticsOpen)
  const onboardingOpen = useWorkspace(state => state.onboardingOpen)
  const openOnboarding = useWorkspace(state => state.openOnboarding)
  const commandError=useWorkspace(state=>state.commandError)
  const settingsOpen = useWorkspace(state => state.settingsOpen)
  const settingsWorkspace = useWorkspace(state => state.settingsOpen && state.settingsPresentation === 'full')
  const paletteOpen = useWorkspace(state => state.paletteOpen)
  const [paletteMounted, setPaletteMounted] = useState(paletteOpen)
  useEffect(() => {
    if (paletteOpen) setPaletteMounted(true)
  }, [paletteOpen])
  const saveURLOpen = useWorkspace(state => state.saveURLOpen)
  const saveURLInitial = useWorkspace(state => state.saveURLInitial)
  const openSaveURL = useWorkspace(state => state.openSaveURL)
  const closeSaveURL = useWorkspace(state => state.closeSaveURL)
  const saveStatus = useWorkspace(state => state.saveStatus)
  const updaterMonitor = useUpdaterMonitor()
  const lastClipboardURL = useRef('')
  useEffect(() => {
    if (!preferences.clipboard_watch_enabled) return
    const checkClipboard = async () => {
      if (!navigator.clipboard?.readText) return
      try {
        const text = (await navigator.clipboard.readText()).trim()
        if (!/^https?:\/\/\S+$/i.test(text) || text === lastClipboardURL.current) return
        lastClipboardURL.current = text
        const toastId = toast.add({
          title: uiText('shell_clipboard'),
          description: text.length > 80 ? `${text.slice(0, 77)}…` : text,
          type: 'info',
          timeout: 8000,
          actionProps: {
            children: uiText('shell_later'),
            onClick: () => {
              toast.close(toastId)
              openSaveURL(text)
            },
          },
        })
      } catch {
        // 剪贴板权限未授予或为空时静默忽略
      }
    }
    const onFocus = () => { void checkClipboard() }
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [openSaveURL, preferences.clipboard_watch_enabled, uiText])
  const onboardingChecked = useRef(false)
  useEffect(() => {
    if (onboardingChecked.current || isDemoMode() || preferences.onboarding_completed) return
    onboardingChecked.current = true
    let cancelled = false
    void Promise.all([
      rssAPI.list().catch(() => null),
      aiConfigAPI.List().catch(() => null),
    ]).then(([feeds, ai]) => {
      if (cancelled) return
      const hasFeeds = Boolean(feeds?.items?.some(feed => !feed.archived && !feed.system_kind))
      const hasAI = Boolean((ai?.providers?.length ?? 0) > 0 || (ai?.models?.length ?? 0) > 0)
      if (hasFeeds || hasAI) {
        patch({ onboarding_completed: true })
      } else {
        openOnboarding()
      }
    })
    return () => { cancelled = true }
  }, [openOnboarding, patch, preferences.onboarding_completed])
  useEffect(() => {
    if (saveStatus === 'error') void notify(uiText('shell_prefs'), uiText('shell_retryPrefs'), true)
  }, [saveStatus, uiText])
  const client = useQueryClient()
  useInboxMonitor(client)
  const library=useLibraryQuery()
  const {articles,data,isLoading,isError,refetch,fetchNextPage}=library
  const loadMore = useCallback(() => { void fetchNextPage({ cancelRefetch: false }) }, [fetchNextPage])
  const pageFailed = library.isFetchNextPageError || (library.isRefetchError && library.hasNextPage)
  const selectedID = preferences.selected_article_id
  const selectedArticleIndex = useMemo(() => (selectedID ? articles.findIndex(article => article.id === selectedID) : -1), [articles, selectedID])
  const [navTrack, setNavTrack] = useState<{ id: string; index: number; dir: -1 | 0 | 1 }>({ id: selectedID, index: selectedArticleIndex, dir: 0 })
  if (selectedID !== navTrack.id) {
    let dir: -1 | 0 | 1 = 0
    if (navTrack.id && selectedID && navTrack.index >= 0 && selectedArticleIndex >= 0 && selectedArticleIndex !== navTrack.index) {
      dir = selectedArticleIndex > navTrack.index ? 1 : -1
    }
    setNavTrack({ id: selectedID, index: selectedArticleIndex, dir })
  } else if (selectedArticleIndex !== navTrack.index && selectedArticleIndex >= 0) {
    setNavTrack(prev => ({ ...prev, index: selectedArticleIndex }))
  }
  const listSelected = selectedID ? (data.find(article => article.id === selectedID) ?? findListCachedArticle(client, selectedID)) : undefined
  const { data: pinnedSelected } = useQuery<Article | undefined>({
    queryKey: articleDetailCacheKey(selectedID),
    queryFn: () => undefined,
    enabled: false,
  })
  const selected = listSelected ?? (selectedID ? pinnedSelected : undefined)
  useEffect(() => {
    if (listSelected) cacheArticle(client, listSelected)
  }, [client, listSelected])
  const { data: feedMeta } = useQuery({
    queryKey: feedsQueryKey, queryFn: rssAPI.list,
    retry: false, select: readFeedMeta,
  })
  const feedIcons = preferences.remote_images === 'never' ? undefined : feedMeta?.icons
  const selectedFeedIcon = selected?.feedID ? feedIcons?.get(selected.feedID) : undefined
  const selectedFeedReaderOpenMode = selected?.feedID ? feedMeta?.readerOpenModes.get(selected.feedID) : undefined
  const selectedFeedAutoTranslateMode = selected?.feedID ? (feedMeta ? feedMeta.autoTranslateModes.get(selected.feedID) : 'off') : undefined
  const systemReduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const mode = effectiveMotion(preferences, systemReduced)
  const overlay = preferences.article_view_mode === 'masonry'
  const navigation = useNavigation().data
  const topics = useMemo(() => [
    ...(navigation?.categories ?? []),
    ...(navigation?.feeds ?? []).map(feed => ({ id: 'feed:' + feed.id, name: feed.title, description: '', revision: 0 })),
  ], [navigation])
  useOverviewTimer(topics)
  const feedScope = preferences.selected_scope === 'feed'
  const topicId = feedScope ? 'feed:' + preferences.selected_scope_id
    : preferences.selected_scope === 'category' ? preferences.selected_scope_id : ''
  const category = topics.find(topic => topic.id === topicId)
  const tracking = useTracking(s => s.entries[topicId] ?? newTracking)
  const global = useTracking(s => s.global)
  const enabled = !!category && effective(tracking, global, feedScope).enabled
  const landing = useTracking(s => feedScope ? s.global.feedLanding : s.landing)
  const categoryPage = useWorkspace(s => s.categoryPage)
  const overview = Boolean(enabled && (categoryPage ?? landingFor(tracking, landing)) === 'overview')
  const todayScope = preferences.selected_scope === 'today'
  const [overviewReader, setOverviewReader] = useState<{ categoryID: string; articleID: string } | null>(null)
  const [todayReaderArticle, setTodayReaderArticle] = useState('')
  const activeOverviewArticle = overview && category && overviewReader?.categoryID === category.id ? overviewReader.articleID : ''
  const activeTodayArticle = todayScope ? todayReaderArticle : ''
  const readerOverlay = overlay || overview || todayScope
  const fillReader = readerOverlay && preferences.reader_layout === 'fill'
  const readerVisible = overview
    ? Boolean(activeOverviewArticle && preferences.reader_open && selected && selected.id === activeOverviewArticle)
    : todayScope
      ? Boolean(activeTodayArticle && preferences.reader_open && selected && selected.id === activeTodayArticle)
      : preferences.reader_open && Boolean(selected)
  const [sidebarDraft, setSidebarDraft] = useState<number | null>(null)
  const [listDraft, setListDraft] = useState<number | null>(null)
  const [listLimit, setListLimit] = useState(listMaxWidth)
  const shell = useRef<HTMLDivElement>(null)
  const workspace = useRef<HTMLElement>(null)
  const wasSettingsWorkspace = useRef(false)
  const articleTransitionHost = useRef<HTMLDivElement>(null)
  const sidebarCollapsed = preferences.sidebar_collapsed
  const sidebarWidth = sidebarDraft ?? preferences.sidebar_width
  const listWidth = listDraft ?? preferences.list_width
  const queryKey = libraryAnchorKey(library.key)

  useLayoutEffect(() => {
    document.documentElement.dataset.motion = mode
  }, [mode])

  useLayoutEffect(() => {
    const element = workspace.current
    if (overlay || !element) return
    const measure = () => {
      if (element.clientWidth > 0) setListLimit(Math.min(listMaxWidth, Math.floor(element.clientWidth * listMaxShare)))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [overlay])

  const favorite = useCallback((id:string)=>runCommand('favorite',client,id),[client])
  const read = useCallback((id:string)=>runCommand('read',client,id),[client])
  const open = useCallback((id: string, searchQuery?: string) => {
    const found = data.find(article => article.id === id) ?? findCachedArticle(client, id)
    if (found) cacheArticle(client, found)
    const state = useWorkspace.getState()
    const query = searchQuery ?? (state.searchOpen ? state.search : '')
    if (query.trim()) requestReaderSearchJump(id, query)
    patch({ selected_article_id: id, reader_open: true })
  }, [client, data, patch])
  const openFromOverview = useCallback((id: string) => {
    if (category) setOverviewReader({ categoryID: category.id, articleID: id })
    open(id)
  }, [category, open])
  const openFromToday = useCallback((id: string) => {
    setTodayReaderArticle(id)
    open(id)
  }, [open])
  const openArticleRequest = useWorkspace(state => state.openArticleRequest)
  const clearOpenArticleRequest = useWorkspace(state => state.clearOpenArticleRequest)
  const handleOpenArticleRequest = useEffectEvent(({ articleId, searchQuery }: NonNullable<typeof openArticleRequest>) => {
    if (todayScope) setTodayReaderArticle(articleId)
    else if (overview && category) setOverviewReader({ categoryID: category.id, articleID: articleId })
    open(articleId, searchQuery ?? '')
  })
  useEffect(() => {
    if (!openArticleRequest) return
    clearOpenArticleRequest()
    handleOpenArticleRequest(openArticleRequest)
  }, [openArticleRequest, clearOpenArticleRequest])
  const [deletingArticle, setDeletingArticle] = useState<Article | null>(null)
  const [deletingArticleBusy, setDeletingArticleBusy] = useState(false)
  const selectionKey = JSON.stringify([queryKey, search])
  const [selection, setSelection] = useState(() => ({
    key: selectionKey, active: false, ids: new Set<string>(), anchor: '',
  }))
  const [batchConfirm, setBatchConfirm] = useState<{ action: 'archive' | 'delete'; ids: string[] } | null>(null)
  const [batchBusy, setBatchBusy] = useState(false)
  if (selection.key !== selectionKey) {
    setSelection({ key: selectionKey, active: false, ids: new Set(), anchor: '' })
    setBatchConfirm(null)
  }
  const { active: selectionMode, ids: selectedIDs } = selection
  const allLoadedSelected = articles.length > 0 && articles.every(article => selectedIDs.has(article.id))

  const exitSelectionMode = useCallback(() => {
    setSelection(current => current.key === selectionKey
      ? { key: selectionKey, active: false, ids: new Set(), anchor: '' }
      : current)
  }, [selectionKey])

  useEffect(() => {
    if (!selectionMode) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !batchConfirm) {
        event.preventDefault()
        exitSelectionMode()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [batchConfirm, exitSelectionMode, selectionMode])

  const toggleSelectArticle = useCallback((id: string, shiftKey: boolean) => {
    setSelection(current => {
      const next = new Set(current.ids)
      if (shiftKey && current.anchor) {
        const start = articles.findIndex(item => item.id === current.anchor)
        const end = articles.findIndex(item => item.id === id)
        if (start >= 0 && end >= 0) {
          const [from, to] = start <= end ? [start, end] : [end, start]
          for (let i = from; i <= to; i++) next.add(articles[i].id)
          return { ...current, ids: next, anchor: id }
        }
      }
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return { ...current, ids: next, anchor: id }
    })
  }, [articles])

  const runBatchFavorite = useCallback(async (fav: boolean) => {
    const ids = Array.from(selectedIDs)
    if (ids.length === 0 || batchBusy) return
    setBatchBusy(true)
    try {
      const res = await libraryAPI.BatchSetFavorite({ article_ids: ids, value: fav })
      if (!res.ok) {
        void notify(res.error?.message || uiText('shell_favFail'), undefined, true)
        return
      }
      invalidateRSS(client)
      void notify(fav
        ? uiText('shell_favDone', { n: String(ids.length), count: ids.length })
        : uiText('shell_unfavDone', { n: String(ids.length), count: ids.length }))
      exitSelectionMode()
    } finally {
      setBatchBusy(false)
    }
  }, [batchBusy, client, exitSelectionMode, selectedIDs, uiText])

  const runBatchRead = useCallback(async (isRead: boolean) => {
    const ids = Array.from(selectedIDs)
    if (ids.length === 0 || batchBusy) return
    setBatchBusy(true)
    try {
      await batchSetReadWithUndo(client, ids, isRead)
      exitSelectionMode()
    } finally {
      setBatchBusy(false)
    }
  }, [batchBusy, client, exitSelectionMode, selectedIDs])

  const confirmBatchLifecycle = useCallback(async () => {
    if (!batchConfirm || batchBusy) return
    setBatchBusy(true)
    try {
      const res = batchConfirm.action === 'archive'
        ? await libraryAPI.ArchiveArticles({ article_ids: batchConfirm.ids })
        : await libraryAPI.DeleteArticlesPermanently({ article_ids: batchConfirm.ids })
      if (!res.ok) {
        void notify(res.error?.message || uiText('shell_batchFail'), undefined, true)
        return
      }
      for (const id of batchConfirm.ids) removeCachedArticle(client, id)
      const currentSelected = useWorkspace.getState().preferences?.selected_article_id
      if (currentSelected && batchConfirm.ids.includes(currentSelected)) {
        patch({ reader_open: false, selected_article_id: '' })
      }
      setBatchConfirm(null)
      exitSelectionMode()
      invalidateRSS(client)
      void client.invalidateQueries({ queryKey: archivedArticlesKey })
      void client.invalidateQueries({ queryKey: ['chat', 'conversations'] })
      const affectedCount = res.data?.affected ?? batchConfirm.ids.length
      void notify(batchConfirm.action === 'archive'
        ? uiText('shell_archiveDone', { n: String(affectedCount), count: affectedCount })
        : uiText('shell_deleteDone', { n: String(affectedCount), count: affectedCount }))
    } finally {
      setBatchBusy(false)
    }
  }, [batchBusy, batchConfirm, client, exitSelectionMode, patch, uiText])
  const archiveArticle = useCallback(async (article: Article) => {
    const row = workspace.current?.querySelector<HTMLElement>(`[data-article-id="${CSS.escape(article.id)}"]`)
    const exitAnim = mode !== 'off' && row?.animate
      ? row.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(0.985)' }], { duration: durationMs(mode, DURATION_NORMAL_EXIT), easing: EASE_EXIT_CSS, fill: 'forwards' })
      : null
    const res = await libraryAPI.ArchiveArticles({ article_ids: [article.id] })
    if (!res.ok) {
      exitAnim?.cancel()
      void notify(res.error?.message || uiText('shell_archiveFail'), undefined, true)
      return
    }
    removeCachedArticle(client, article.id)
    if (useWorkspace.getState().preferences?.selected_article_id === article.id) {
      patch({ reader_open: false, selected_article_id: '' })
    }
    invalidateRSS(client)
    void client.invalidateQueries({ queryKey: archivedArticlesKey })
    void client.invalidateQueries({ queryKey: ['chat', 'conversations'] })
    void notify(uiText('shell_archived'))
  }, [client, mode, patch, uiText])
  const confirmDeleteArticle = useCallback(async () => {
    if (!deletingArticle || deletingArticleBusy) return
    setDeletingArticleBusy(true)
    const row = workspace.current?.querySelector<HTMLElement>(`[data-article-id="${CSS.escape(deletingArticle.id)}"]`)
    const exitAnim = mode !== 'off' && row?.animate
      ? row.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(0.985)' }], { duration: durationMs(mode, DURATION_NORMAL_EXIT), easing: EASE_EXIT_CSS, fill: 'forwards' })
      : null
    try {
      const res = await libraryAPI.DeleteArticlesPermanently({ article_ids: [deletingArticle.id] })
      if (!res.ok) {
        exitAnim?.cancel()
        void notify(res.error?.message || uiText('shell_deleteFail'), undefined, true)
        return
      }
      removeCachedArticle(client, deletingArticle.id)
      if (useWorkspace.getState().preferences?.selected_article_id === deletingArticle.id) {
        patch({ reader_open: false, selected_article_id: '' })
      }
      setDeletingArticle(null)
      invalidateRSS(client)
      void client.invalidateQueries({ queryKey: archivedArticlesKey })
      void client.invalidateQueries({ queryKey: ['chat', 'conversations'] })
      void notify(uiText('shell_deleted'))
    } finally {
      setDeletingArticleBusy(false)
    }
  }, [client, deletingArticle, deletingArticleBusy, mode, patch, uiText])
  const saveAnchor = useCallback((key: string, anchor: { article_id: string; offset: number }) => {
    const prefs = useWorkspace.getState().preferences
    if (!prefs) return
    const anchors = { ...prefs.scroll_anchors }
    delete anchors[key]
    anchors[key] = anchor
    for (const old of Object.keys(anchors).slice(0, Math.max(0, Object.keys(anchors).length - 32))) delete anchors[old]
    patch({ scroll_anchors: anchors })
  }, [patch])
  const closeReader = useCallback(() => {
    setOverviewReader(null)
    setTodayReaderArticle('')
    patch({ reader_open: false })
    const id = useWorkspace.getState().preferences?.selected_article_id
    requestAnimationFrame(() => {
      if (useWorkspace.getState().preferences?.reader_open) return
      const trigger = id ? document.querySelector<HTMLElement>(`[data-article-trigger="${CSS.escape(id)}"]`) : null
      ;(trigger ?? document.getElementById('reader-toggle'))?.focus({ preventScroll: true })
    })
  }, [patch])

  const findOrSearch = useEffectEvent(() => {
    const settings = useWorkspace.getState()
    if (settings.settingsOpen || settings.paletteOpen || sharing || helpOpen || diagnosticsOpen) return
    if (globalChat) {
      const timeline = document.querySelector('.chat-workspace .chat-timeline')
      requestChatFind('global', readReaderSelection(timeline))
      return
    }
    const inlineFocused = document.activeElement?.closest('[data-inline-chat]')
    if (inlineFocused) {
      const timeline = inlineFocused.querySelector('.chat-timeline')
      requestChatFind('inline', readReaderSelection(timeline))
      return
    }
    if (!readerVisible || !selected) {
      runCommand('search', client)
      return
    }
    const reader = workspace.current?.querySelector<HTMLElement>('.reader-pane[data-article-id]:not([inert] *)')
    const content = reader?.querySelector('.reader-content:not([inert] *)')
    if (reader?.dataset.articleId !== selected.id || !content) return
    requestReaderFind(selected.id, readReaderSelection(content))
  })

  const selectedArticleId = selected?.id
  const selectedArticleTitle = selected?.title
  useEffect(() => {
    if (readerVisible && selectedArticleId) {
      syncInlineContext({ kind: 'article', id: selectedArticleId, label: selectedArticleTitle ?? uiText('shell_current') })
    } else {
      syncInlineContext(null)
    }
  }, [readerVisible, selectedArticleId, selectedArticleTitle, preferences?.selected_scope, preferences?.selected_scope_id, uiText])

  useEffect(() => {
    const keyboard = (event: KeyboardEvent) => {
      if (event.isComposing || event.defaultPrevented) return
      const settings = useWorkspace.getState()
      if ((event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if (settings.paletteOpen) {
          useWorkspace.setState({ paletteOpen: false })
        } else {
          settings.openPalette('all')
        }
        return
      }
      if (settings.settingsOpen) {
        if (settings.settingsPresentation === 'full' && event.key === 'Escape' &&
          !(event.target instanceof Element && event.target.closest('[role=dialog], [role=menu]'))) {
          event.preventDefault()
          if (!closeActiveSettingsOverlay()) {
            settings.closeSettings()
          }
        }
        return
      }
      if (!native.isMac() && event.key === 'F10') {
        event.preventDefault()
        document.querySelector<HTMLElement>('[data-slot=menubar-trigger]')?.focus()
        return
      }
      if (globalChat) {
        const findModifier = native.isMac() ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey
        if (findModifier && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'f') {
          event.preventDefault()
          findOrSearch()
          return
        }
        if (!native.isMac() && (event.metaKey || event.ctrlKey) && event.key === ',') {
          event.preventDefault()
          showSettings('ai')
        }
        return
      }
      if (!native.isMac() && (event.metaKey || event.ctrlKey) && event.key.toLowerCase()==='r') { event.preventDefault();runCommand('refresh',client);return }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'a' &&
        !(event.target instanceof Element && event.target.closest('input, textarea, [contenteditable=true]'))) {
        event.preventDefault()
        if (readerVisible && !settings.paletteOpen) {
          void editText('selectAll', captureTextTarget())
        }
        return
      }
      const findModifier = native.isMac() ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey
      if (findModifier && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'f') {
        event.preventDefault()
        findOrSearch()
        return
      }
      if ((event.metaKey||event.ctrlKey) && !native.isMac()) {
        const id=event.key===','?'settings':event.key==='1'?'all':event.key==='2'?'unread':event.key==='3'?'favorites':event.key==='4'?'featured':null
        if(id){event.preventDefault();runCommand(id,client);return}
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target
      if (target instanceof Element && target.closest('input,textarea,select,[contenteditable=true],[role=dialog],[role=menu]')) return
      const key = event.key.toLowerCase()
      if (overview && !readerVisible && key !== '/') return
      if (overview && key === '/') { setOverviewReader(null); useWorkspace.setState({ categoryPage: 'articles' }) }
      if (key === '/') { event.preventDefault(); if (readerOverlay && readerVisible) patch({ reader_open: false }); useWorkspace.setState({ searchOpen: true }); requestAnimationFrame(() => document.getElementById('article-search')?.focus()) }
      if (!overview && (key === 'j' || key === 'k') && articles.length) {
        event.preventDefault()
        const current = articles.findIndex(article => article.id === preferences.selected_article_id)
        const index = Math.max(0, Math.min(articles.length - 1, current < 0 ? 0 : current + (key === 'j' ? 1 : -1)))
        open(articles[index].id)
        if (!overlay) requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-article-trigger="${CSS.escape(articles[index].id)}"]`)?.focus({ preventScroll: true }))
      }
      if (key === 'f' && selected) { event.preventDefault(); favorite(selected.id) }
      if (key === 'm' && selected) { event.preventDefault(); read(selected.id) }
      if (key === 'escape' && readerVisible) closeReader()
    }
    window.addEventListener('keydown', keyboard)
    return () => window.removeEventListener('keydown', keyboard)
  }, [overview, articles, preferences.selected_article_id, open, selected, favorite, read, readerVisible, closeReader, overlay, readerOverlay, patch, client, globalChat, showSettings])

  useEffect(()=>native.onCommand(id=>{
    if(id==='search')findOrSearch()
    else if(isCommand(id))runCommand(id,client)
  }),[client])

  useEffect(() => {
    if (!commandError) return
    useWorkspace.setState({ commandError: null })
    void notify(commandError, undefined, true)
  }, [commandError])

  const emptySearch = search.trim() !== ''
  const platform = desktopPlatform()
  const customTitleBar = platform === 'windows' || platform === 'linux'
  const reader = readerVisible && <Reader feedIcon={selectedFeedIcon} feedReaderOpenMode={selectedFeedReaderOpenMode} feedAutoTranslateMode={selectedFeedAutoTranslateMode} article={selected} preferences={preferences} overlay={readerOverlay} navDirection={navTrack.dir} trackingEnabled={!settingsOpen && !chatVisible}
    onClose={closeReader} onFavorite={favorite} onRead={read} onShare={shareArticle} onArchive={article => { void archiveArticle(article) }} onDelete={setDeletingArticle} onAnchor={saveAnchor} />
  useLayoutEffect(() => {
    if (settingsWorkspace && workspace.current) clearSelectionWithin(workspace.current)
  }, [settingsWorkspace])
  useLayoutEffect(() => {
    const returning = wasSettingsWorkspace.current && !settingsWorkspace
    wasSettingsWorkspace.current = settingsWorkspace
    if (!returning) return

    const sidebar = shell.current?.querySelector(chatVisible ? '.chat-sidebar' : '.article-sidebar-host > .workspace-mode-reading')
    const content = chatVisible ? shell.current?.querySelector('.chat-workspace') : workspace.current
    return animateWorkspaceEntry([sidebarCollapsed ? null : sidebar, content], mode, -6)
  }, [settingsWorkspace, chatVisible, sidebarCollapsed, mode])
  const sidebarToggle = <SemanticButton id="sidebar-toggle" icon={sidebarCollapsed ? PanelLeftOpen : PanelLeftClose}
    label={sidebarCollapsed ? uiText('shell_expand') : uiText('shell_collapse')} meaning={sidebarCollapsed ? 'expand' : 'collapse'}
    aria-expanded={!sidebarCollapsed} aria-controls="workspace-sidebar"
    onClick={() => runCommand('sidebar', client)} />
  return <MotionConfig reducedMotion={mode === 'full' ? 'never' : 'always'} transition={{ duration: mode === 'off' ? 0 : mode === 'subtle' ? .1 : DURATION_NORMAL / 1000, ease: EASE_STANDARD }}>
    <GlobalContextMenu onArchiveArticle={article => { void archiveArticle(article) }} onDeleteArticle={setDeletingArticle}>
    <div className="desktop-shell" data-platform={platform}>
      {!webMode && platform !== 'mac' && <ApplicationMenu titleBarSidebarToggle={customTitleBar ? sidebarToggle : undefined} />}
      <div ref={shell} className="app-shell" style={{ '--sidebar-width': `${sidebarWidth}px`, '--list-width': `${listWidth}px`, '--list-width-cap': `${listMaxShare * 100}%` } as CSSProperties} data-view={preferences.article_view_mode} data-sidebar-collapsed={sidebarCollapsed} data-sidebar-resizing={sidebarDraft !== null}>
      {platform === 'mac' && isDemoMode() && (
        <div className="demo-mac-traffic-lights" role="group" aria-label={uiText('menu_controls')}>
          <span className="demo-traffic-dot demo-traffic-red" aria-hidden="true" />
          <span className="demo-traffic-dot demo-traffic-yellow" aria-hidden="true" />
          <button
            type="button"
            className="demo-traffic-dot demo-traffic-green"
            title={uiText('shell_full')}
            aria-label={uiText('shell_toggle')}
            onClick={() => {
              if (window.parent && window.parent !== window) {
                window.parent.postMessage({ type: 'fealdhord:demo-toggle-fullscreen' }, '*')
              } else if (document.fullscreenElement) {
                void document.exitFullscreen?.()
              } else {
                void document.documentElement.requestFullscreen?.()
              }
            }}
          />
        </div>
      )}
      {!customTitleBar && <div className="sidebar-toggle">{sidebarToggle}</div>}
      <Tabs asChild value={globalChat ? 'ai' : 'articles'} activationMode="manual" onValueChange={value => {
        if (value === 'ai') openChat({ kind: 'global', id: '', label: uiText('chat') })
        else if (value === 'articles') useChatTarget.setState({ target: null })
      }}>
        <div className="sidebar-track">
          <TabsContent value="articles" asChild forceMount tabIndex={-1}>
            <div className="article-sidebar-host" inert={sidebarCollapsed || chatVisible || settingsWorkspace}
              aria-hidden={sidebarCollapsed || chatVisible || settingsWorkspace || undefined}>
              <Sidebar motionMode={mode} inChat={chatVisible || settingsWorkspace} suspended={settingsWorkspace} />
            </div>
          </TabsContent>
          <TabsContent value="ai" asChild forceMount tabIndex={-1}>
            <div ref={setChatSidebar} className="chat-sidebar-host" inert={sidebarCollapsed || !chatVisible || settingsWorkspace}
              aria-hidden={sidebarCollapsed || !chatVisible || settingsWorkspace || undefined} hidden={settingsWorkspace} />
          </TabsContent>
          <div ref={setSettingsSidebar} className="settings-sidebar-host" hidden={!settingsWorkspace} />
          <footer className="workspace-footer" inert={sidebarCollapsed || settingsWorkspace}
            aria-hidden={sidebarCollapsed || settingsWorkspace || undefined} hidden={settingsWorkspace}>
            <TabsList aria-label={uiText('shell_space')} indicator={false} className="workspace-tabs workspace-tab-list"
              onPointerDownCapture={event => { event.currentTarget.dataset.pointerFocus = '' }}
              onKeyDownCapture={event => { delete event.currentTarget.dataset.pointerFocus }}
              onBlur={event => {
                if (!event.currentTarget.contains(event.relatedTarget)) delete event.currentTarget.dataset.pointerFocus
              }}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <TabsTrigger value="articles" aria-label={uiText('menu_article')}>
                    <AnimatedGlyph meaning="book" />
                  </TabsTrigger>
                </TooltipTrigger>
                <TooltipContent side="top">{uiText('menu_article')}</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <TabsTrigger value="ai" aria-label="AI">
                    <AnimatedGlyph meaning="bot-message-square" />
                  </TabsTrigger>
                </TooltipTrigger>
                <TooltipContent side="top">AI</TooltipContent>
              </Tooltip>
            </TabsList>
            <div className="flex items-center gap-1">
              <NotificationBell />
              <SemanticButton id={chatVisible ? 'open-ai-settings' : 'open-settings'} icon={Settings}
                label={updaterMonitor.downloadTooltip ?? (chatVisible ? uiText('shell_ai') : uiText('open'))}
                meaning="settings"
                spinning={updaterMonitor.downloading}
                onClick={() => showSettings(updaterMonitor.downloading ? 'about' : (chatVisible ? 'ai' : undefined))} />
            </div>
          </footer>
        </div>
      </Tabs>
      {!sidebarCollapsed && <Splitter label={uiText('shell_resize')}
        value={sidebarWidth} min={220} max={360} onResize={setSidebarDraft}
        onCollapse={() => {
          patch({ sidebar_collapsed: true })
          document.getElementById('sidebar-toggle')?.focus()
        }} onCommit={value => {
          patch({ sidebar_width: value })
          setSidebarDraft(null)
        }} />}
      <main ref={workspace} className={cn('reading-workspace workspace-mode-reading', chatVisible && 'chat-obscured', settingsWorkspace && 'settings-obscured')}
        hidden={settingsWorkspace} inert={chatVisible || settingsWorkspace} aria-hidden={chatVisible || settingsWorkspace || undefined}>
        <div className={cn('reading-workspace-body', !overview && !overlay && !todayScope && preferences.selected_scope !== 'notes' && 'reader-columns')}>
          {overview && category && tracking ? <CategoryOverview key={category.id} category={category} config={tracking} open={openFromOverview} inert={fillReader && readerVisible}/> : todayScope ? (
            <Suspense fallback={null}>
              <TodayView openArticle={openFromToday} inert={fillReader && readerVisible} />
            </Suspense>
          ) : preferences.selected_scope === 'notes' ? (
            <Suspense fallback={null}>
              <NotesView onOpenArticle={articleId => patch({ selected_scope: 'all', selected_scope_id: '', selected_article_id: articleId, reader_open: true })} />
            </Suspense>
          ) : <>
          <section className="article-pane relative" aria-label={uiText('shell_browse')} inert={fillReader && readerVisible} aria-hidden={fillReader && readerVisible || undefined}>
            <Toolbar categoryTabs={enabled ? <CategoryTabs feed={feedScope} page="articles"/> : null} count={articles.length} totalCount={library.totalCount} searchLimited={library.searchLimited} overlay={overlay} hasSelection={Boolean(selected)}
              shareDisabled={articles.length === 0 || library.searchPending}
              selectionMode={selectionMode}
              onToggleSelectionMode={() => {
                if (selectionMode) exitSelectionMode()
                else setSelection(current => ({ ...current, active: true }))
              }}
              onShare={trigger => setSharing({ articles: articles.slice(0, maxArticleShareCount), batch: true, trigger })} />
            {!settingsOpen && <RefreshStatus />}
            <ArticleViewTransition view={preferences.article_view_mode} motion={mode} host={articleTransitionHost}>
              {articles.length > 0 || library.hasNextPage ? <ArticleCollection feedIcons={feedIcons} articles={articles} preferences={preferences} queryKey={queryKey} selectedID={preferences.selected_article_id} selectionMode={selectionMode} selectedIDs={selectedIDs} onToggleSelect={toggleSelectArticle} onOpen={open} onFavorite={favorite} onRead={read} onShare={shareArticle} onAnchor={saveAnchor} nextCursor={library.nextCursor} loadingMore={library.isFetchingNextPage} onLoadMore={loadMore} /> : <LibraryEmpty scope={preferences.selected_scope} searching={emptySearch} loading={isLoading} failed={isError} canExpandAll={emptySearch && library.effectiveScope.kind !== 'all'} hasActiveFilters={emptySearch && (useWorkspace.getState().searchTimeRange !== 'all' || useWorkspace.getState().searchSourceFilter !== null || useWorkspace.getState().readFilter !== 'all' || useWorkspace.getState().favoriteFilter !== 'all')} onExpandAll={() => useWorkspace.setState({ searchScopeOverride: 'all', searchSourceFilter: null })} onResetFilters={() => useWorkspace.getState().resetSearchFilters()} onRetry={() => { void refetch() }} onClearSearch={() => useWorkspace.setState({ search: '' })} onSettings={showSettings} />}
            </ArticleViewTransition>
            <AnimatePresence>
            {selectionMode && (
              <motion.div
                key="bulk-selection-bar"
                initial={mode === 'off' ? false : mode === 'subtle' ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.96 }}
                animate={mode === 'off' ? { opacity: 1 } : mode === 'subtle' ? { opacity: 1, transition: { duration: DURATION_SUBTLE / 1000 } } : { opacity: 1, y: 0, scale: 1, transition: SPRING_GENTLE }}
                exit={mode === 'off' ? undefined : mode === 'subtle' ? { opacity: 0, transition: { duration: DURATION_SUBTLE / 1000 } } : { opacity: 0, y: 10, scale: 0.96, transition: { duration: DURATION_FAST_EXIT / 1000, ease: EASE_EXIT } }}
                className="pointer-events-none absolute inset-x-3 bottom-4 z-20 flex justify-center"
              >
                <div
                  role="toolbar"
                  aria-label={uiText('shell_batch')}
                  className="pointer-events-auto flex max-w-full items-center gap-1 rounded-full border border-border/80 bg-popover/95 px-2.5 py-1.5 text-xs text-popover-foreground shadow-lg backdrop-blur-md"
                >
                  <span className="shrink-0 pl-1 font-medium tabular-nums">{uiText('shell_selected')} <AnimatedNumber value={selectedIDs.size} /></span>
                  <AssessmentShortcut ids={Array.from(selectedIDs)} disabled={batchBusy} />
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    className="h-6 rounded-full px-2 text-xs"
                    disabled={batchBusy || articles.length === 0}
                    onClick={() => {
                      const ids = allLoadedSelected ? new Set<string>() : new Set(articles.map(item => item.id))
                      setSelection(current => ({ ...current, ids, anchor: '' }))
                    }}
                  >
                    {allLoadedSelected ? uiText('shell_deselect') : uiText('menu_selectAll')}
                  </Button>
                  <span className="mx-0.5 h-3.5 w-px shrink-0 bg-border" aria-hidden="true" />
                  <SimpleTooltip content={uiText('list_mark')}>
                    <Button
                      type="button"
                      size={overlay ? 'xs' : 'icon-xs'}
                      variant="ghost"
                      className={overlay ? 'h-6 rounded-full px-2' : 'size-6 rounded-full'}
                      aria-label={uiText('list_mark')}
                      disabled={batchBusy || selectedIDs.size === 0}
                      onClick={() => { void runBatchRead(true) }}
                    >
                      <CircleCheck className="size-3.5" />{overlay && <span>{uiText('article_read')}</span>}
                    </Button>
                  </SimpleTooltip>
                  <SimpleTooltip content={uiText('tools_unread')}>
                    <Button
                      type="button"
                      size={overlay ? 'xs' : 'icon-xs'}
                      variant="ghost"
                      className={overlay ? 'h-6 rounded-full px-2' : 'size-6 rounded-full'}
                      aria-label={uiText('tools_unread')}
                      disabled={batchBusy || selectedIDs.size === 0}
                      onClick={() => { void runBatchRead(false) }}
                    >
                      <Circle className="size-3.5" />{overlay && <span>{uiText('unread')}</span>}
                    </Button>
                  </SimpleTooltip>
                  <SimpleTooltip content={uiText('favorites')}>
                    <Button
                      type="button"
                      size={overlay ? 'xs' : 'icon-xs'}
                      variant="ghost"
                      className={overlay ? 'h-6 rounded-full px-2' : 'size-6 rounded-full'}
                      aria-label={uiText('favorites')}
                      disabled={batchBusy || selectedIDs.size === 0}
                      onClick={() => { void runBatchFavorite(true) }}
                    >
                      <Star className="size-3.5" />{overlay && <span>{uiText('favorites')}</span>}
                    </Button>
                  </SimpleTooltip>
                  <SimpleTooltip content={uiText('common_archive')}>
                    <Button
                      type="button"
                      size={overlay ? 'xs' : 'icon-xs'}
                      variant="ghost"
                      className={overlay ? 'h-6 rounded-full px-2' : 'size-6 rounded-full'}
                      aria-label={uiText('common_archive')}
                      disabled={batchBusy || selectedIDs.size === 0}
                      onClick={() => setBatchConfirm({ action: 'archive', ids: Array.from(selectedIDs) })}
                    >
                      <Archive className="size-3.5" />{overlay && <span>{uiText('common_archive')}</span>}
                    </Button>
                  </SimpleTooltip>
                  <SimpleTooltip content={uiText('tools_delete')}>
                    <Button
                      type="button"
                      size={overlay ? 'xs' : 'icon-xs'}
                      variant="ghost"
                      className={cn('text-destructive hover:bg-destructive/10 hover:text-destructive', overlay ? 'h-6 rounded-full px-2' : 'size-6 rounded-full')}
                      aria-label={uiText('tools_delete')}
                      disabled={batchBusy || selectedIDs.size === 0}
                      onClick={() => setBatchConfirm({ action: 'delete', ids: Array.from(selectedIDs) })}
                    >
                      <Trash2 className="size-3.5" />{overlay && <span>{uiText('common_delete')}</span>}
                    </Button>
                  </SimpleTooltip>
                  <DropdownMenu>
                    <SimpleTooltip content={uiText('shell_more')}>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="ghost"
                          className="size-6 rounded-full"
                          aria-label={uiText('shell_more')}
                          disabled={batchBusy || selectedIDs.size === 0}
                        >
                          <MoreHorizontal className="size-3.5" />
                        </Button>
                      </DropdownMenuTrigger>
                    </SimpleTooltip>
                    <DropdownMenuContent align="end" side="top" sideOffset={8}>
                      <DropdownMenuItem onSelect={() => { void runBatchFavorite(false) }}>{uiText('shell_unfav')}</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <span className="mx-0.5 h-3.5 w-px shrink-0 bg-border" aria-hidden="true" />
                  <SimpleTooltip content={uiText('shell_exit') + ' (Esc)'}>
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="ghost"
                      className="size-6 rounded-full"
                      aria-label={uiText('shell_exit')}
                      disabled={batchBusy}
                      onClick={exitSelectionMode}
                    >
                      <X className="size-3.5" />
                    </Button>
                  </SimpleTooltip>
                </div>
              </motion.div>
            )}
            </AnimatePresence>
            {library.isError && !library.isFetchNextPageError && search.trim() && <div className="library-limit"><Button variant="ghost" disabled={library.repairing} onClick={()=>{void library.repairSearch()}}>{library.repairing?uiText('shell_building'):uiText('shell_build')}</Button>{library.repairError && <p role="alert">{library.repairError}</p>}</div>}
            {library.searchLimited && <p className="library-limit" role="status">{uiText('shell_narrow')}</p>}
            {library.searchPending && <p className="library-limit" role="status">{uiText('shell_pending')}</p>}
            {pageFailed && <p className="library-limit" role="alert">{library.expired ? uiText('shell_changed') : uiText('shell_failed')}<Button variant="ghost" disabled={library.isFetching} onClick={library.expired || library.isRefetchError ? () => { void refetch() } : loadMore}>{uiText('reader_retry')}</Button></p>}
          </section>
          {!overlay && <><Splitter label={uiText('shell_list')} value={Math.min(listWidth, listLimit)}
            min={Math.min(listMinWidth, listLimit)} max={listLimit} disabled={listLimit <= listMinWidth}
            onResize={setListDraft} onCommit={value => { patch({ list_width: value }); setListDraft(null) }} />
            <div className="reader-slot">
              <aside className="reader-pane" aria-label={uiText('reader_pane')} inert={readerVisible} aria-hidden={readerVisible || undefined}><ReaderEmpty /></aside>
              <AnimatePresence initial={false}>{reader && <ReaderTransition className="reader-slot-content" mode={mode}>{reader}</ReaderTransition>}</AnimatePresence>
            </div>
          </>}
          <div className="article-view-overlay" aria-hidden="true" ref={articleTransitionHost} />
          </>}
          <AnimatePresence initial={false}>{readerOverlay && reader && <ReaderTransition className={cn('reader-overlay', fillReader ? 'reader-fill' : 'reader-drawer')} mode={mode}>{reader}</ReaderTransition>}</AnimatePresence>
        </div>
        <Suspense fallback={null}>
          <InlineChatPanel containerRef={workspace} motionMode={mode} hidden={chatVisible || settingsWorkspace} />
        </Suspense>
      </main>
      <Suspense fallback={null}>
        {(globalChat || chatReady) && <GlobalChat sidebar={chatSidebar} collapsed={preferences.sidebar_collapsed}
          active={globalChat} suspended={settingsWorkspace} theme={preferences.chat_code_theme} motionMode={mode} onReady={setChatReady} />}
        {settingsOpen && <SettingsDialog sidebar={settingsSidebar} motionMode={mode} />}{(paletteMounted || paletteOpen) && <CommandPalette />}
        {onboardingOpen && <OnboardingDialog />}
        {saveURLOpen && (
          <SaveURLDialog
            key={saveURLInitial || 'save-url'}
            open={saveURLOpen}
            initialURL={saveURLInitial}
            onClose={closeSaveURL}
            onSaved={(articleId, feedId) => {
              patch({
                selected_scope: 'feed',
                selected_scope_id: feedId,
                selected_article_id: articleId,
                reader_open: true,
              })
            }}
          />
        )}
      </Suspense>
      <Suspense fallback={null}>
        {sharing && <ArticleShareDialog articles={sharing.articles} batch={sharing.batch} defaultCount={preferences.article_share_count}
          summaryLimit={preferences.article_share_summary_limit} onClose={() => setSharing(null)} onCloseAutoFocus={event => {
          event.preventDefault()
          const fallback = document.querySelector<HTMLElement>(`[data-article-trigger="${CSS.escape(sharing.articles[0].id)}"]`)
          ;(sharing.trigger.isConnected ? sharing.trigger : fallback)?.focus({ preventScroll: true })
        }} />}
      </Suspense>
      <ConfirmDialog
        open={Boolean(batchConfirm)}
        title={batchConfirm ? (batchConfirm.action === 'archive' ? uiText('shell_askArchive', { n: String(batchConfirm.ids.length) }) : uiText('shell_askDelete', { n: String(batchConfirm.ids.length) })) : ''}
        description={batchConfirm?.action === 'archive'
          ? uiText('shell_archiveInfo')
          : uiText('shell_deleteInfo')}
        confirmLabel={batchConfirm?.action === 'archive' ? uiText('shell_confirmArchive') : uiText('shell_confirmDelete')}
        destructive={batchConfirm?.action === 'delete'}
        busy={batchBusy}
        onOpenChange={open => { if (!open && !batchBusy) setBatchConfirm(null) }}
        onConfirm={() => { void confirmBatchLifecycle() }}
      />
      <ConfirmDialog
        open={Boolean(deletingArticle)}
        title={deletingArticle ? uiText('shell_askOne', { title: deletingArticle.title || uiText('shell_untitled') }) : ''}
        description={uiText('shell_deleteInfo')}
        confirmLabel={uiText('shell_confirmDelete')}
        destructive
        busy={deletingArticleBusy}
        onOpenChange={open => { if (!open && !deletingArticleBusy) setDeletingArticle(null) }}
        onConfirm={() => { void confirmDeleteArticle() }}
      />
      <div className="sr-only" aria-live="polite">{preferences.article_view_mode === 'masonry' ? uiText('shell_masonry') : uiText('shell_rows')}</div>
      <ThemeRuntime motionMode={mode} />
      <UpdateReadyDialog monitor={updaterMonitor} />
      <OPMLTransferHost />
      <SelectionToolbar />
      <Dialog open={diagnosticsOpen} onOpenChange={open => useWorkspace.setState({ diagnosticsOpen: open })}>
        <DialogContent aria-describedby={undefined}><DialogHeader><DialogTitle>{uiText('common_diagnostics')}</DialogTitle></DialogHeader>
          <DialogBody><Suspense fallback={null}><DiagnosticPanel /></Suspense></DialogBody>
        </DialogContent>
      </Dialog>
      <Dialog open={helpOpen} onOpenChange={open=>useWorkspace.setState({helpOpen:open})}><DialogContent aria-describedby={undefined}><DialogHeader><DialogTitle>{uiText('cmd_help')}</DialogTitle></DialogHeader><DialogBody><dl className="shortcut-list"><dt>{uiText('shell_next')}</dt><dd><ShortcutKeys keys="J" /> / <ShortcutKeys keys="K" /></dd><dt>{uiText('shell_favorite')}</dt><dd><ShortcutKeys keys="F" /> / <ShortcutKeys keys="M" /></dd><dt>{uiText('cmd_search')}</dt><dd><ShortcutKeys keys="/" /></dd><dt>{uiText('shell_search')}</dt><dd><ShortcutKeys keys={native.isMac() ? "Meta+K" : "Control+K"} /></dd><dt>{uiText('settings')}</dt><dd><ShortcutKeys keys={native.isMac() ? "Meta+," : "Control+,"} /></dd><dt>{uiText('cmd_refresh')}</dt><dd><ShortcutKeys keys={native.isMac() ? "Meta+R" : "Control+R"} /></dd><dt>{uiText('shell_return')}</dt><dd><ShortcutKeys keys="Escape" /></dd><dt>{uiText('shell_windows')}</dt><dd><ShortcutKeys keys="F10" /></dd></dl></DialogBody></DialogContent></Dialog>
    </div></div>
    </GlobalContextMenu>
  </MotionConfig>
}
