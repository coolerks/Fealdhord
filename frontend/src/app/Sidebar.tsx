import { useUI } from '@/i18n'
import { AssessmentDialog } from '@/features/article-ai/AssessmentShortcut'
import { SidebarAction } from '@/components/sidebar-action'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useNavigation } from '@/features/categories/use-navigation'
import { categoryPath } from '@/features/categories/category-path'
import { CustomIcon, parseFeedBuiltinIcon } from '@/components/custom-icon'
import type { CategoryInfo } from '@/lib/navigation-api'
import { AnimatePresence, motion } from 'motion/react'
import { EASE_MOVE, SPRING_SNAPPY } from '@/lib/motion-tokens'
import { AnimatedNumber } from '@/components/animated-number'
import { ChevronRight, Circle, CircleCheck, Highlighter, LibraryBig, Pencil, Plus, Search, Settings, Sparkles, Star, Sun, X } from 'lucide-react'
import { AnimatedCollapse } from '@/components/ui/animated-collapse'
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from '@/components/ui/context-menu'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { CategoryCreateDialog, CategoryEditDialog } from '@/features/categories/CategoryManager'
import { AddFeedDialog } from '@/features/feeds/AddFeedDialog'
import { FeedEditDialog } from '@/features/feeds/FeedSettings'
import { markQueryReadWithUndo } from '@/lib/batch-read'
import { useQueryClient } from '@tanstack/react-query'
import { runCommand } from '@/lib/commands'
import { native } from '@/lib/native'
import { FeedIcon } from '@/features/feeds/FeedIcon'
import { AnimatedGlyph } from '@/components/animated-glyph'
import type { IconMeaning } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { SemanticButton } from '@/components/semantic-button'
import { useWorkspace } from '@/stores/workspace'
import { cn } from '@/lib/utils'
import { moveSidebarFocus } from '@/lib/sidebar-navigation'

const SECTION_STATE_KEY = 'fealdhord.sidebar.sections'

interface SectionCollapsedState {
  categories?: boolean
  feeds?: boolean
}

function readSectionCollapsed(): SectionCollapsedState {
  try {
    const raw = window.localStorage.getItem(SECTION_STATE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as unknown
    if (parsed && typeof parsed === 'object') return parsed as SectionCollapsedState
  } catch {
    // 忽略受限存储环境
  }
  return {}
}

function writeSectionCollapsed(next: SectionCollapsedState) {
  try {
    window.localStorage.setItem(SECTION_STATE_KEY, JSON.stringify(next))
  } catch {
    // 忽略受限存储环境
  }
}

export function getScopes(t: ReturnType<typeof useUI>) {
  const scopes: { id: string; title: string; short: string; icon: typeof Sun; meaning: IconMeaning }[] = [
    { id: 'today', title: t('cmd_today'), short: t('cmd_today'), icon: Sun, meaning: 'sun' },
    { id: 'all', title: t('cmd_all'), short: t('nav_shortAll'), icon: LibraryBig, meaning: 'book' },
    { id: 'featured', title: t('nav_featured'), short: t('nav_featured'), icon: Sparkles, meaning: 'ai' },
    { id: 'unread', title: t('unread'), short: t('unread'), icon: Circle, meaning: 'unread' },
    { id: 'favorites', title: t('favorites'), short: t('favorites'), icon: Star, meaning: 'favorite' },
    { id: 'notes', title: t('nav_notes'), short: t('nav_notes'), icon: Highlighter, meaning: 'file-pen-line' },
  ]
  return scopes
}

function Section({
  title,
  open,
  onToggle,
  searchOpen,
  searchValue,
  searchLabel,
  searchPlaceholder,
  onToggleSearch,
  onSearchChange,
  onCloseSearch,
  addLabel,
  onAdd,
  motionMode,
  children,
}: {
  title: string
  open: boolean
  onToggle: () => void
  searchOpen: boolean
  searchValue: string
  searchLabel: string
  searchPlaceholder: string
  onToggleSearch: () => void
  onSearchChange: (value: string) => void
  onCloseSearch: () => void
  addLabel: string
  onAdd: () => void
  motionMode: 'full' | 'subtle' | 'off'
  children?: ReactNode
}) {
  const t = useUI()
  const contentId = useId()
  const searchInputRef = useRef<HTMLInputElement>(null)
  const searchButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!searchOpen) return
    const raf = window.requestAnimationFrame(() => {
      searchInputRef.current?.focus()
    })
    return () => window.cancelAnimationFrame(raf)
  }, [searchOpen])

  return (
    <section className="nav-section">
      <div className="nav-section-heading">
        <button
          type="button"
          className="nav-section-toggle"
          aria-expanded={open}
          aria-controls={contentId}
          onClick={onToggle}
        >
          <h2>{title}</h2>
          <ChevronRight
            className={cn(
              'size-3 shrink-0 transition-transform duration-(--duration-fast)',
              open && 'rotate-90',
            )}
            aria-hidden="true"
          />
        </button>
        <div className="flex shrink-0 items-center gap-0.5">
          <SemanticButton
            ref={searchButtonRef}
            size="icon-xs"
            icon={Search}
            label={searchLabel}
            meaning="search"
            active={searchOpen || Boolean(searchValue.trim())}
            aria-pressed={searchOpen}
            className="text-muted-foreground hover:text-foreground [&_svg]:size-3.5"
            onClick={onToggleSearch}
          />
          <SemanticButton
            size="icon-xs"
            icon={Plus}
            label={addLabel}
            meaning="add"
            className="text-muted-foreground hover:text-foreground [&_svg]:size-3.5"
            onClick={onAdd}
          />
        </div>
      </div>

      <AnimatedCollapse open={searchOpen}>
        {searchOpen && (
          <div className="pb-1.5">
            <InputGroup className="h-7 bg-background/70">
              <InputGroupAddon className="pl-2">
                <Search className="size-3.5 text-muted-foreground" aria-hidden="true" />
              </InputGroupAddon>
              <InputGroupInput
                ref={searchInputRef}
                type="search"
                aria-label={searchLabel}
                placeholder={searchPlaceholder}
                value={searchValue}
                className="h-7 text-xs [&::-webkit-search-cancel-button]:hidden"
                onChange={event => onSearchChange(event.target.value)}
                onKeyDown={event => {
                  if (event.key !== 'Escape') return
                  event.preventDefault()
                  event.stopPropagation()
                  if (searchValue) {
                    onSearchChange('')
                  } else {
                    onCloseSearch()
                    searchButtonRef.current?.focus()
                  }
                }}
              />
              {searchValue && (
                <InputGroupAddon align="inline-end" className="pr-1">
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    className="size-5 text-muted-foreground hover:text-foreground"
                    aria-label={t('general_clear')}
                    onClick={() => {
                      onSearchChange('')
                      searchInputRef.current?.focus()
                    }}
                  >
                    <X className="size-3" />
                  </Button>
                </InputGroupAddon>
              )}
            </InputGroup>
          </div>
        )}
      </AnimatedCollapse>

      <div id={contentId} inert={!open} aria-hidden={!open || undefined}>
        {motionMode === 'off' ? (
          open && children
        ) : (
          <AnimatePresence initial={false}>
            {open && (
              <motion.div
                key="section-body"
                className="overflow-hidden"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: motionMode === 'subtle' ? 0.1 : 0.18, ease: EASE_MOVE }}
              >
                {children}
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    </section>
  )
}

export function Sidebar({ motionMode, inChat = false, suspended = false }: { motionMode: 'full' | 'subtle' | 'off'; inChat?: boolean; suspended?: boolean }) {
  const t = useUI()
  const scopes = getScopes(t)
  const [assessmentFeed, setAssessmentFeed] = useState('')
  const [creatingCategory, setCreatingCategory] = useState(false)
  const [creatingFeed, setCreatingFeed] = useState(false)
  const [editingCategory, setEditingCategory] = useState<CategoryInfo | null>(null)
  const [editingFeedId, setEditingFeedId] = useState<string | null>(null)
  const [sectionCollapsed, setSectionCollapsed] = useState<SectionCollapsedState>(readSectionCollapsed)
  const [categorySearchOpen, setCategorySearchOpen] = useState(false)
  const [categoryQuery, setCategoryQuery] = useState('')
  const [feedSearchOpen, setFeedSearchOpen] = useState(false)
  const [feedQuery, setFeedQuery] = useState('')
  const client = useQueryClient()
  const navigation = useNavigation()
  const [organizeScrolled, setOrganizeScrolled] = useState(false)
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set())

  const allCategories = useMemo(() => navigation.data?.categories ?? [], [navigation.data])
  const allFeeds = useMemo(() => navigation.data?.feeds ?? [], [navigation.data])

  const categoryTerm = categoryQuery.trim().toLowerCase()
  const { children, forcedExpandedCategories, hasMatchingCategories } = useMemo(() => {
    const byId = new Map<string, CategoryInfo>()
    for (const category of allCategories) byId.set(category.id, category)

    let allowedIds: Set<string> | null = null
    const forced = new Set<string>()
    if (categoryTerm) {
      allowedIds = new Set<string>()
      for (const category of allCategories) {
        const fullPath = categoryPath(category, allCategories).toLowerCase()
        if (category.name.toLowerCase().includes(categoryTerm) || fullPath.includes(categoryTerm)) {
          allowedIds.add(category.id)
          let parentId = category.parent_id
          const guard = new Set<string>()
          while (parentId && !guard.has(parentId)) {
            guard.add(parentId)
            allowedIds.add(parentId)
            forced.add(parentId)
            parentId = byId.get(parentId)?.parent_id ?? ''
          }
        }
      }
    }

    const map = new Map<string, CategoryInfo[]>()
    for (const category of allCategories) {
      if (allowedIds && !allowedIds.has(category.id)) continue
      const siblings = map.get(category.parent_id)
      if (siblings) siblings.push(category)
      else map.set(category.parent_id, [category])
    }
    return {
      children: map,
      forcedExpandedCategories: forced,
      hasMatchingCategories: !allowedIds || allowedIds.size > 0,
    }
  }, [allCategories, categoryTerm])

  const feedTerm = feedQuery.trim().toLowerCase()
  const filteredFeeds = useMemo(() => {
    if (!feedTerm) return allFeeds
    return allFeeds.filter(feed => feed.title.toLowerCase().includes(feedTerm))
  }, [allFeeds, feedTerm])

  const categoriesOpen = !sectionCollapsed.categories
  const feedsOpen = !sectionCollapsed.feeds

  function toggleSection(key: 'categories' | 'feeds') {
    const willCollapse = !sectionCollapsed[key]
    if (willCollapse) {
      if (key === 'categories') {
        setCategorySearchOpen(false)
        setCategoryQuery('')
      } else {
        setFeedSearchOpen(false)
        setFeedQuery('')
      }
    }
    setSectionCollapsed(prev => {
      const next = { ...prev, [key]: !prev[key] }
      writeSectionCollapsed(next)
      return next
    })
  }

  function ensureSectionOpen(key: 'categories' | 'feeds') {
    setSectionCollapsed(prev => {
      if (!prev[key]) return prev
      const next = { ...prev, [key]: false }
      writeSectionCollapsed(next)
      return next
    })
  }

  const openCommands = () => runCommand('palette', client)
  const preferences = useWorkspace(state => state.preferences)!
  const selectScope = useWorkspace(state => state.selectScope)
  const showSettings = useWorkspace(state => state.showSettings)
  const collapsed = preferences.sidebar_collapsed

  return (
    <aside
      id={inChat ? undefined : 'workspace-sidebar'}
      className={cn('glass-sidebar workspace-mode-reading', inChat && 'chat-obscured', suspended && 'settings-obscured')}
      hidden={suspended}
      aria-label={t('nav_main')}
      inert={collapsed || inChat}
      aria-hidden={collapsed || inChat || undefined}
    >
      <div className="sidebar-titlebar" />
      <nav className="system-nav" aria-label={t('nav_reading')} onKeyDown={moveSidebarFocus}>
        <SidebarAction id="open-command" label={t('nav_palette')} meaning="search" shortcut={native.isMac() ? 'Meta+K' : 'Control+K'} aria-haspopup="dialog" onClick={openCommands} />
        {scopes.map(({ id, title, short, icon: Icon, meaning }) => {
          const count = id === 'unread' ? navigation.data?.totals.unread ?? 0 : id === 'favorites' ? navigation.data?.totals.favorites ?? 0 : 0
          const button = (
            <Button
              key={id}
              data-navigation={id}
              variant={preferences.selected_scope === id ? 'secondary' : 'ghost'}
              className={cn('nav-item', preferences.selected_scope === id && 'is-current')}
              aria-current={preferences.selected_scope === id ? 'page' : undefined}
              aria-label={title}
              onClick={() => selectScope(id)}
            >
              {preferences.selected_scope === id && (
                <motion.span className="nav-selected-surface" layoutId="active-navigation" transition={motionMode === 'full' ? SPRING_SNAPPY : { duration: 0 }} />
              )}
              <AnimatedGlyph icon={Icon} meaning={meaning} />
              <span>{short}</span>
              {count > 0 && <AnimatedNumber value={count} className="nav-count" />}
            </Button>
          )
          if (id === 'notes') return button
          const canRefresh = id === 'today' || id === 'all' || id === 'unread'
          const markReadDisabled = (id === 'all' || id === 'unread') && count === 0
          return (
            <ContextMenu key={id}>
              <ContextMenuTrigger asChild>{button}</ContextMenuTrigger>
              <ContextMenuContent aria-label={t('nav_actions', { title })} className="action-menu">
                <ContextMenuItem disabled={markReadDisabled} onSelect={() => { void markQueryReadWithUndo(client, { scope: { kind: id, id: '' }, sort: 'published_desc' }, { label: title }) }}>
                  <CircleCheck />{t('nav_markAll')}
                </ContextMenuItem>
                {canRefresh && <>
                  <ContextMenuSeparator />
                  <ContextMenuItem onSelect={() => runCommand('refresh', client)}>
                    <AnimatedGlyph meaning="refresh" />{t('cmd_refresh')}
                  </ContextMenuItem>
                </>}
              </ContextMenuContent>
            </ContextMenu>
          )
        })}
      </nav>
      <div className="sidebar-organize-wrap" data-scrolled={organizeScrolled}>
        <div className="sidebar-organize" onScroll={event => setOrganizeScrolled(event.currentTarget.scrollTop > 0)}>
          <Section
            title={t('categories')}
            open={categoriesOpen}
            onToggle={() => toggleSection('categories')}
            searchOpen={categorySearchOpen}
            searchValue={categoryQuery}
            searchLabel={t('nav_searchCategories')}
            searchPlaceholder={t('nav_filterCategories')}
            onToggleSearch={() => {
              if (categorySearchOpen) {
                setCategorySearchOpen(false)
                setCategoryQuery('')
              } else {
                ensureSectionOpen('categories')
                setCategorySearchOpen(true)
              }
            }}
            onSearchChange={setCategoryQuery}
            onCloseSearch={() => {
              setCategorySearchOpen(false)
              setCategoryQuery('')
            }}
            addLabel={t('cat_create')}
            onAdd={() => setCreatingCategory(true)}
            motionMode={motionMode}
          >
            <nav aria-label={t('nav_categoryNav')} onKeyDown={moveSidebarFocus}>
              {categoryTerm && !hasMatchingCategories ? (
                <p className="px-2.5 py-2 text-xs text-muted-foreground">{t('nav_noMatchingCategories')}</p>
              ) : (
                tree('', 0)
              )}
            </nav>
          </Section>

          <Section
            title={t('feeds')}
            open={feedsOpen}
            onToggle={() => toggleSection('feeds')}
            searchOpen={feedSearchOpen}
            searchValue={feedQuery}
            searchLabel={t('nav_searchFeeds')}
            searchPlaceholder={t('nav_filterFeeds')}
            onToggleSearch={() => {
              if (feedSearchOpen) {
                setFeedSearchOpen(false)
                setFeedQuery('')
              } else {
                ensureSectionOpen('feeds')
                setFeedSearchOpen(true)
              }
            }}
            onSearchChange={setFeedQuery}
            onCloseSearch={() => {
              setFeedSearchOpen(false)
              setFeedQuery('')
            }}
            addLabel={t('common_subscribe')}
            onAdd={() => setCreatingFeed(true)}
            motionMode={motionMode}
          >
            <nav className="feed-nav" aria-label={t('nav_feedNav')} onKeyDown={moveSidebarFocus}>
              {feedTerm && filteredFeeds.length === 0 ? (
                <p className="px-2.5 py-2 text-xs text-muted-foreground">{t('nav_noMatchingFeeds')}</p>
              ) : (
                filteredFeeds.map(feed => {
                  const active = preferences.selected_scope === 'feed' && preferences.selected_scope_id === feed.id
                  return (
                    <ContextMenu key={feed.id}>
                      <SimpleTooltip content={feed.title} side="right">
                        <ContextMenuTrigger asChild>
                          <Button
                            data-navigation={feed.id}
                            variant={active ? 'secondary' : 'ghost'}
                            className="nav-item"
                            aria-current={active ? 'page' : undefined}
                            aria-label={t('nav_feed', { title: feed.title })}
                            onClick={() => selectScope('feed', feed.id)}
                          >
                            <FeedIcon data={preferences.remote_images === 'never' ? (parseFeedBuiltinIcon(feed.icon_data) ? feed.icon_data : undefined) : feed.icon_data} />
                            <span className="nav-node-label">{feed.title}</span>
                            {feed.unread > 0 && <AnimatedNumber value={feed.unread} className="nav-count" />}
                          </Button>
                        </ContextMenuTrigger>
                      </SimpleTooltip>
                      <ContextMenuContent aria-label={t('nav_actions', { title: feed.title })} className="action-menu">
                        <ContextMenuItem disabled={feed.unread === 0} onSelect={() => { void markQueryReadWithUndo(client, { scope: { kind: 'feed', id: feed.id }, sort: 'published_desc' }, { label: feed.title }) }}>
                          <CircleCheck />{t('nav_markAll')}
                        </ContextMenuItem>
                        <ContextMenuSeparator />
                        <ContextMenuItem onSelect={() => setEditingFeedId(feed.id)}><AnimatedGlyph icon={Pencil} meaning="square-pen" />{t('feed_edit')}</ContextMenuItem>
                        <ContextMenuItem onSelect={() => setAssessmentFeed(feed.id)}><Sparkles />{t('nav_assess')}</ContextMenuItem>
                        <ContextMenuItem onSelect={() => showSettings('feeds')}><AnimatedGlyph icon={Settings} meaning="settings" />{t('nav_manage', { title: t('feeds') })}</ContextMenuItem>
                      </ContextMenuContent>
                    </ContextMenu>
                  )
                })
              )}
            </nav>
          </Section>
        </div>
      </div>
      {assessmentFeed && <AssessmentDialog feed={assessmentFeed} close={() => setAssessmentFeed('')} />}
      {creatingCategory && <CategoryCreateDialog open={creatingCategory} onClose={() => setCreatingCategory(false)} />}
      {creatingFeed && <AddFeedDialog open={creatingFeed} initial={{ url: '' }} onOpenChange={setCreatingFeed} />}
      {editingCategory && <CategoryEditDialog category={editingCategory} onClose={() => setEditingCategory(null)} />}
      {editingFeedId && <FeedEditDialog feedId={editingFeedId} onClose={() => setEditingFeedId(null)} />}
      {navigation.isError && <Button variant="ghost" onClick={() => { void navigation.refetch() }}>{t('nav_retry')}</Button>}
    </aside>
  )

  function tree(parentID: string, depth: number): ReactNode {
    if (depth >= 5) return null
    return (
      <ul className="nav-tree">
        {children.get(parentID)?.map(category => {
          const active = preferences.selected_scope === 'category' && preferences.selected_scope_id === category.id
          const hasChildren = Boolean(children.get(category.id)?.length)
          const open = expanded.has(category.id) || forcedExpandedCategories.has(category.id)
          const categoryColor = /^#([a-f0-9]{6}|[a-f0-9]{8})$/i.test(category.color) ? category.color : undefined
          return (
            <li key={category.id}>
              <div className="nav-tree-row" style={{ paddingInlineStart: depth * 16 }}>
                {hasChildren && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="nav-tree-disclosure"
                    aria-label={t(open ? 'nav_collapse' : 'nav_expand', { title: category.name })}
                    aria-expanded={open}
                    onClick={() => setExpanded(current => {
                      const next = new Set(current)
                      if (next.has(category.id)) next.delete(category.id)
                      else next.add(category.id)
                      return next
                    })}
                  >
                    <span className="inline-flex" style={{ rotate: open ? '90deg' : undefined }}>
                      <AnimatedGlyph meaning="chevron-right" />
                    </span>
                  </Button>
                )}
                <ContextMenu>
                  <ContextMenuTrigger asChild>
                    <Button
                      data-navigation={category.id}
                      variant={active ? 'secondary' : 'ghost'}
                      className="nav-item"
                      aria-label={t('nav_category', { title: categoryPath(category, allCategories) })}
                      aria-current={active ? 'page' : undefined}
                      onClick={() => selectScope('category', category.id)}
                    >
                      <span className={cn('inline-flex shrink-0', categoryColor && 'category-glyph')} style={{ color: categoryColor }}>
                        <CustomIcon value={category.icon} fallback="folder" />
                      </span>
                      <span className="nav-node-label">{category.name}</span>
                      {category.unread > 0 && <AnimatedNumber value={category.unread} className="nav-count" />}
                    </Button>
                  </ContextMenuTrigger>
                  <ContextMenuContent aria-label={t('nav_actions', { title: category.name })} className="action-menu">
                    <ContextMenuItem disabled={category.unread === 0} onSelect={() => { void markQueryReadWithUndo(client, { scope: { kind: 'category', id: category.id }, sort: 'published_desc' }, { label: category.name }) }}>
                      <CircleCheck />{t('nav_markAll')}
                    </ContextMenuItem>
                    <ContextMenuSeparator />
                    <ContextMenuItem onSelect={() => setEditingCategory(category)}><AnimatedGlyph icon={Pencil} meaning="square-pen" />{t('cat_edit')}</ContextMenuItem>
                    <ContextMenuItem onSelect={() => showSettings('categories')}><AnimatedGlyph icon={Settings} meaning="settings" />{t('nav_manage', { title: t('categories') })}</ContextMenuItem>
                  </ContextMenuContent>
                </ContextMenu>
              </div>
              {hasChildren && (motionMode === 'off' ? (
                open && tree(category.id, depth + 1)
              ) : (
                <div inert={!open} aria-hidden={!open || undefined}>
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div
                        key="children"
                        className="overflow-hidden"
                        initial={{ height: 0 }}
                        animate={{ height: 'auto' }}
                        exit={{ height: 0 }}
                        transition={{ duration: motionMode === 'subtle' ? 0.1 : 0.2, ease: EASE_MOVE }}
                      >
                        {tree(category.id, depth + 1)}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </li>
          )
        })}
      </ul>
    )
  }
}
