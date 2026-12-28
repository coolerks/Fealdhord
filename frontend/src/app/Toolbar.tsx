import { useUI } from '@/i18n'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { TabsTrigger } from '@/components/ui/tabs'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { useEffect, useRef, useState } from 'react'
import { toggleInlineChat, useContextAIStatus } from '@/features/chat/chat-scope'
import { ArrowDownWideNarrow, CheckSquare, CircleCheck, LayoutGrid, List, PanelRightClose, PanelRightOpen, RefreshCw, Search, Send, SlidersHorizontal, Sparkles, X } from 'lucide-react'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field, FieldLabel } from '@/components/ui/field'
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger, DropdownMenuItem, DropdownMenuSub, DropdownMenuSubTrigger, DropdownMenuSubContent, DropdownMenuPortal } from '@/components/ui/dropdown-menu'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group'
import { SemanticButton } from '@/components/semantic-button'
import { useWorkspace } from '@/stores/workspace'
import { useNavigation } from '@/features/categories/use-navigation'
import { getScopes } from './Sidebar'
import { runCommand } from '@/lib/commands'
import { markQueryReadWithUndo } from '@/lib/batch-read'
import { useQueryClient } from '@tanstack/react-query'
import { cn } from '@/lib/utils'

type ToolbarTier = 'wide' | 'medium' | 'compact' | 'tight'

function resolveToolbarTier(width: number | null, hasCategoryTabs: boolean): ToolbarTier {
  if (width === null || width <= 0) return 'wide'
  const offset = hasCategoryTabs ? 0 : -80
  if (width >= 520 + offset) return 'wide'
  if (width >= 380 + offset) return 'medium'
  if (width >= 280 + offset) return 'compact'
  return 'tight'
}

export function Toolbar({ categoryTabs, count, overlay, hasSelection, shareDisabled, onShare, selectionMode = false, onToggleSelectionMode }: {
  categoryTabs?: React.ReactNode
  count: number; overlay: boolean; hasSelection: boolean
  shareDisabled: boolean; onShare: (trigger: HTMLButtonElement) => void
  selectionMode?: boolean; onToggleSelectionMode?: () => void
}) {
  const client = useQueryClient()
  const navigation = useNavigation()
  const headerRef = useRef<HTMLElement>(null)
  const menuTriggerRef = useRef<HTMLButtonElement>(null)
  const [toolbarWidth, setToolbarWidth] = useState<number | null>(null)
  const [customDaysOpen, setCustomDaysOpen] = useState(false)
  const [customDays, setCustomDays] = useState('14')
  const preferences = useWorkspace(state => state.preferences)!
  const patch = useWorkspace(state => state.patch)
  const search = useWorkspace(state => state.search)
  const searchOpen = useWorkspace(state => state.searchOpen)
  const sort = useWorkspace(state => state.sort)
  const readFilter = useWorkspace(state => state.readFilter)
  const favoriteFilter = useWorkspace(state => state.favoriteFilter)
  const showSettings = useWorkspace(state => state.showSettings)

  useEffect(() => {
    const el = headerRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const update = (next: number) => {
      if (next > 0) setToolbarWidth(prev => (prev === next ? prev : next))
    }
    update(Math.round(el.clientWidth))
    const observer = new ResizeObserver(entries => {
      const entry = entries[0]
      if (!entry) return
      update(Math.round(entry.contentRect.width))
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const t = useUI()
  const title = preferences.selected_scope === 'feed'
    ? navigation.data?.feeds?.find(feed => feed.id === preferences.selected_scope_id)?.title ?? t('feeds')
    : preferences.selected_scope === 'category'
      ? navigation.data?.categories?.find(category => category.id === preferences.selected_scope_id)?.name ?? t('categories')
      : getScopes(t).find(scope => scope.id === preferences.selected_scope)?.title ?? t('cmd_all')
  const categoryAIStatus = useContextAIStatus('category', preferences.selected_scope === 'category' ? preferences.selected_scope_id : '')
  const hasCategoryTabs = Boolean(categoryTabs)
  const tier = resolveToolbarTier(toolbarWidth, hasCategoryTabs)
  const isCategoryScope = preferences.selected_scope === 'category'

  const showCategoryAI = isCategoryScope && tier === 'wide'
  const showSelectionButton = Boolean(onToggleSelectionMode) && tier === 'wide'
  const showReaderToggle = !preferences.reader_open && tier === 'wide'
  const showViewTabs = tier === 'wide' || tier === 'medium'
  const showRefresh = tier !== 'tight'
  const hideHeadingVisually = hasCategoryTabs && (tier === 'compact' || tier === 'tight')

  const hasActiveFilter = readFilter !== 'all' || favoriteFilter !== 'all'
  const aiStatusInMenu = isCategoryScope && !showCategoryAI && categoryAIStatus !== 'idle'
  const selectionInMenuActive = Boolean(onToggleSelectionMode) && !showSelectionButton && selectionMode

  const currentQuery = {
    scope: { kind: preferences.selected_scope, id: preferences.selected_scope_id },
    search: search.trim(),
    read: readFilter,
    favorite: favoriteFilter === 'favorites' ? true : favoriteFilter === 'unstarred' ? false : undefined,
    sort: sort === 'oldest' ? 'published_asc' : sort === 'relevance' ? 'relevance' : 'published_desc',
  }
  const basis = preferences.auto_read_basis || 'fetched_at'
  const runMarkOlder = (days: number) => {
    void markQueryReadWithUndo(client, currentQuery, {
      beforeDays: days,
      basis,
      label: days > 0 ? t('list_previous', { title, days: String(days), count: days }) : title,
    })
  }
  const openCategoryAI = () => toggleInlineChat({ kind: 'category', id: preferences.selected_scope_id, label: title })
  const readerToggleDisabled = overlay && !hasSelection
  const readerToggleLabel = readerToggleDisabled
    ? t('list_choose')
    : preferences.reader_open
      ? t('list_collapse')
      : t('list_expand')

  return <>
    <header ref={headerRef} className="workspace-toolbar articles-toolbar" data-toolbar-tier={tier}>
      <div className="toolbar-lead">
        <div className={cn('articles-heading', hideHeadingVisually && 'sr-only')}>
          <h1>{title}</h1>
          <span>{t('list_count', {total: String(count)})}</span>
        </div>
        {categoryTabs}
      </div>
      <div className="toolbar-actions" role="group" aria-label={t('list_actions')}>
        {showCategoryAI && (
          <SemanticButton
            icon={Sparkles}
            meaning="ai"
            label={t('list_category')}
            className={categoryAIStatus !== 'idle' ? 'ai-status-trigger' : undefined}
            data-ai-status={categoryAIStatus !== 'idle' ? categoryAIStatus : undefined}
            onClick={openCategoryAI}
          />
        )}
        {showSelectionButton && onToggleSelectionMode && (
          <SemanticButton
            icon={CheckSquare}
            meaning="read"
            active={selectionMode}
            label={selectionMode ? t('list_exit') : t('list_enter')}
            onClick={onToggleSelectionMode}
          />
        )}
        {showRefresh && (
          <SemanticButton icon={RefreshCw} label={t('list_refresh')} meaning="refresh" onClick={() => runCommand('refresh', client)} />
        )}
        <SemanticButton
          icon={Search}
          label={t('cmd_search')}
          meaning="search"
          active={searchOpen}
          onClick={() => { if (searchOpen) useWorkspace.setState({ searchOpen: false }); else runCommand('search', client) }}
        />
        {showReaderToggle && (
          <SemanticButton
            id="reader-toggle"
            disabled={readerToggleDisabled}
            icon={preferences.reader_open ? PanelRightClose : PanelRightOpen}
            label={readerToggleLabel}
            meaning="panel-right-open"
            onClick={() => patch({ reader_open: !preferences.reader_open })}
          />
        )}
        <div className="view-toolbar">
          {showViewTabs && (
            <ChoiceTabs
              className="toolbar-icon-tabs"
              value={preferences.article_view_mode}
              aria-label={t('list_view')}
              onValueChange={value => { if (value === 'list' || value === 'masonry') patch({ article_view_mode: value }) }}
            >
              <SimpleTooltip content={t('cmd_list')}>
                <TabsTrigger value="list" aria-label={t('cmd_list')} className="meaning-list">
                  <AnimatedGlyph icon={List} meaning="list" />
                </TabsTrigger>
              </SimpleTooltip>
              <SimpleTooltip content={t('cmd_masonry')}>
                <TabsTrigger value="masonry" aria-label={t('cmd_masonry')} className="meaning-grid">
                  <AnimatedGlyph icon={LayoutGrid} meaning="grid" />
                </TabsTrigger>
              </SimpleTooltip>
            </ChoiceTabs>
          )}
          <DropdownMenu>
            <SimpleTooltip content={t('list_more')}>
              <DropdownMenuTrigger asChild>
                <Button
                  ref={menuTriggerRef}
                  variant="ghost"
                  size="icon"
                  aria-label={t('list_more')}
                  className={cn(
                    'relative',
                    (hasActiveFilter || selectionInMenuActive) && 'text-primary',
                    aiStatusInMenu && 'ai-status-trigger',
                  )}
                  data-ai-status={aiStatusInMenu ? categoryAIStatus : undefined}
                >
                  <AnimatedGlyph icon={SlidersHorizontal} meaning="sliders-horizontal" />
                  {(hasActiveFilter || selectionInMenuActive) && !aiStatusInMenu && (
                    <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 size-1.5 rounded-full bg-primary" />
                  )}
                </Button>
              </DropdownMenuTrigger>
            </SimpleTooltip>
            <DropdownMenuContent align="end" className="min-w-48">
              {!showViewTabs && (
                <>
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>{t('list_layout')}</DropdownMenuLabel>
                    <DropdownMenuRadioGroup
                      value={preferences.article_view_mode}
                      onValueChange={value => { if (value === 'list' || value === 'masonry') patch({ article_view_mode: value }) }}
                    >
                      <DropdownMenuRadioItem value="list">
                        <AnimatedGlyph icon={List} meaning="list" />{t('cmd_list')}
                      </DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="masonry">
                        <AnimatedGlyph icon={LayoutGrid} meaning="grid" />{t('cmd_masonry')}
                      </DropdownMenuRadioItem>
                    </DropdownMenuRadioGroup>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                </>
              )}
              <DropdownMenuGroup>
                <DropdownMenuLabel>{t('list_sort')}</DropdownMenuLabel>
                <DropdownMenuRadioGroup
                  value={sort}
                  onValueChange={value => { if (value === 'newest' || value === 'oldest' || value === 'relevance') useWorkspace.setState({ sort: value }) }}
                >
                  <DropdownMenuRadioItem value="relevance"><AnimatedGlyph meaning="search" />{t('list_relevance')}</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="newest"><AnimatedGlyph icon={ArrowDownWideNarrow} meaning="arrow-down-0-1" />{t('list_newest')}</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="oldest"><AnimatedGlyph icon={ArrowDownWideNarrow} meaning="arrow-down-1-0" />{t('list_oldest')}</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuLabel>{t('list_state')}</DropdownMenuLabel>
                <DropdownMenuRadioGroup
                  value={readFilter}
                  onValueChange={value => { if (value === 'all' || value === 'read' || value === 'unread') useWorkspace.setState({ readFilter: value }) }}
                >
                  <DropdownMenuRadioItem value="all"><AnimatedGlyph meaning="book" />{t('list_any')}</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="unread"><AnimatedGlyph meaning="unread" />{t('list_unread')}</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="read"><AnimatedGlyph meaning="read" />{t('list_read')}</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuLabel>{t('list_favorites')}</DropdownMenuLabel>
                <DropdownMenuRadioGroup
                  value={favoriteFilter}
                  onValueChange={value => { if (value === 'all' || value === 'favorites' || value === 'unstarred') useWorkspace.setState({ favoriteFilter: value }) }}
                >
                  <DropdownMenuRadioItem value="all"><AnimatedGlyph meaning="book" />{t('list_allFavorites')}</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="favorites"><AnimatedGlyph meaning="favorite" />{t('list_onlyFavorites')}</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="unstarred"><AnimatedGlyph meaning="favorite" />{t('list_unstarred')}</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                {!showRefresh && (
                  <DropdownMenuItem onSelect={() => runCommand('refresh', client)}>
                    <AnimatedGlyph icon={RefreshCw} meaning="refresh" />{t('list_refresh')}
                  </DropdownMenuItem>
                )}
                {isCategoryScope && !showCategoryAI && (
                  <DropdownMenuItem onSelect={openCategoryAI}>
                    <AnimatedGlyph icon={Sparkles} meaning="ai" />{t('list_category')}
                  </DropdownMenuItem>
                )}
                {onToggleSelectionMode && !showSelectionButton && (
                  <DropdownMenuItem onSelect={onToggleSelectionMode}>
                    <AnimatedGlyph icon={CheckSquare} meaning="read" />{selectionMode ? t('list_exit') : t('list_enter')}
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  disabled={shareDisabled}
                  onSelect={() => { if (menuTriggerRef.current) onShare(menuTriggerRef.current) }}
                >
                  <AnimatedGlyph icon={Send} meaning="send" />{t('list_send')}
                </DropdownMenuItem>
                {!showReaderToggle && (
                  <DropdownMenuItem
                    disabled={readerToggleDisabled}
                    onSelect={() => patch({ reader_open: !preferences.reader_open })}
                  >
                    <AnimatedGlyph icon={preferences.reader_open ? PanelRightClose : PanelRightOpen} meaning="panel-right-open" />
                    {readerToggleLabel}
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onSelect={() => runMarkOlder(0)}><CircleCheck />{t('list_markView')}</DropdownMenuItem>
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger><CircleCheck />{t('list_markOlder')}</DropdownMenuSubTrigger>
                  <DropdownMenuPortal>
                    <DropdownMenuSubContent sideOffset={4}>
                      <DropdownMenuItem onSelect={() => runMarkOlder(1)}>{t('list_older', { days: '1', count: 1 })}</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => runMarkOlder(3)}>{t('list_older', { days: '3', count: 3 })}</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => runMarkOlder(7)}>{t('list_older', { days: '7', count: 7 })}</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => runMarkOlder(30)}>{t('list_older', { days: '30', count: 30 })}</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onSelect={() => setCustomDaysOpen(true)}>{t('list_custom')}</DropdownMenuItem>
                    </DropdownMenuSubContent>
                  </DropdownMenuPortal>
                </DropdownMenuSub>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem onSelect={() => showSettings('appearance')}><AnimatedGlyph meaning="palette" />{t('list_appearance')}</DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
    {searchOpen && <div className="search-row"><InputGroup><InputGroupAddon><AnimatedGlyph icon={Search} meaning="search" /></InputGroupAddon><InputGroupInput id="article-search" aria-label={t('list_search')} placeholder={t('list_placeholder')} maxLength={512} value={search} onChange={event => useWorkspace.setState({ search: event.target.value })} /><InputGroupAddon align="inline-end"><InputGroupButton aria-label={t('list_clear')} size="icon-xs" onClick={() => useWorkspace.setState({ search: '', searchOpen: false })}><AnimatedGlyph icon={X} meaning="x" /></InputGroupButton></InputGroupAddon></InputGroup></div>}
    <Dialog open={customDaysOpen} onOpenChange={setCustomDaysOpen}>
      <DialogContent aria-describedby={undefined} className="sm:max-w-xs">
        <DialogHeader><DialogTitle>{t('list_markOlder')}</DialogTitle></DialogHeader>
        <form className="flex min-h-0 flex-1 flex-col gap-4" onSubmit={event => {
          event.preventDefault()
          const days = Math.floor(Number(customDays))
          if (!Number.isFinite(days) || days < 1 || days > 3650) return
          setCustomDaysOpen(false)
          runMarkOlder(days)
        }}>
          <DialogBody>
            <Field>
              <FieldLabel htmlFor="custom-mark-read-days">{t('list_days')}</FieldLabel>
              <Input id="custom-mark-read-days" type="number" min={1} max={3650} required value={customDays} onChange={event => setCustomDays(event.target.value)} />
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button type="button" size="sm" variant="outline" onClick={() => setCustomDaysOpen(false)}>{t('list_cancel')}</Button>
            <Button type="submit" size="sm">{t('list_mark')}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </>
}
