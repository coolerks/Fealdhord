import { useUI } from '@/i18n'
import { AssessmentDialog } from '@/features/article-ai/AssessmentShortcut'
import { SidebarAction } from '@/components/sidebar-action'
import { useMemo,useState } from 'react'
import type { ReactNode } from 'react'
import { useNavigation } from '@/features/categories/use-navigation'
import { categoryPath } from '@/features/categories/category-path'
import { CustomIcon, parseFeedBuiltinIcon } from '@/components/custom-icon'
import type { CategoryInfo } from '@/lib/navigation-api'
import { AnimatePresence, motion } from 'motion/react'
import { EASE_MOVE, SPRING_SNAPPY } from '@/lib/motion-tokens'
import { AnimatedNumber } from '@/components/animated-number'
import { Circle, CircleCheck, Highlighter, LibraryBig, Pencil, Plus, Settings, Sparkles, Star, Sun } from 'lucide-react'
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from '@/components/ui/context-menu'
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
function Section({ title, addLabel, onAdd, children }: { title: string; addLabel: string; onAdd: () => void; children?: ReactNode }) {
  return <section className="nav-section"><div className="nav-section-heading"><h2>{title}</h2><SemanticButton icon={Plus} label={addLabel} meaning="add" onClick={onAdd} /></div>{children}</section>
}
export function Sidebar({ motionMode, inChat = false, suspended = false }: { motionMode: 'full' | 'subtle' | 'off'; inChat?: boolean; suspended?: boolean }) {
  const t = useUI()
  const scopes = getScopes(t)
  const [assessmentFeed, setAssessmentFeed] = useState('')
  const [creatingCategory, setCreatingCategory] = useState(false)
  const [creatingFeed, setCreatingFeed] = useState(false)
  const [editingCategory, setEditingCategory] = useState<CategoryInfo | null>(null)
  const [editingFeedId, setEditingFeedId] = useState<string | null>(null)
  const client = useQueryClient()
  const navigation=useNavigation()
  const [organizeScrolled, setOrganizeScrolled] = useState(false)
  const [expanded,setExpanded]=useState<Set<string>>(()=>new Set())
  const children=useMemo(()=>{
    const map=new Map<string,CategoryInfo[]>()
    for(const category of navigation.data?.categories ?? []) {const siblings=map.get(category.parent_id);if(siblings)siblings.push(category);else map.set(category.parent_id,[category])}
    return map
  },[navigation.data])
  const openCommands = () => runCommand('palette', client)
  const preferences = useWorkspace(state => state.preferences)!
  const selectScope = useWorkspace(state => state.selectScope)
  const showSettings = useWorkspace(state => state.showSettings)
  const collapsed = preferences.sidebar_collapsed
  return <aside id={inChat ? undefined : 'workspace-sidebar'} className={cn('glass-sidebar workspace-mode-reading', inChat && 'chat-obscured', suspended && 'settings-obscured')} hidden={suspended} aria-label={t('nav_main')} inert={collapsed || inChat} aria-hidden={collapsed || inChat || undefined}>
    <div className="sidebar-titlebar" />
    <nav className="system-nav" aria-label={t('nav_reading')} onKeyDown={moveSidebarFocus}>
    <SidebarAction id="open-command" label={t('nav_palette')} meaning="search" shortcut={native.isMac() ? 'Meta+K' : 'Control+K'} aria-haspopup="dialog" onClick={openCommands} />
    {scopes.map(({ id, title, short, icon: Icon, meaning }) => {
      const count = id==='unread' ? navigation.data?.totals.unread ?? 0 : id==='favorites' ? navigation.data?.totals.favorites ?? 0 : 0
      const button = <Button key={id} data-navigation={id} variant={preferences.selected_scope === id ? 'secondary' : 'ghost'} className={cn('nav-item', preferences.selected_scope === id && 'is-current')} aria-current={preferences.selected_scope === id ? 'page' : undefined} aria-label={title} onClick={() => selectScope(id)}>{preferences.selected_scope===id&&<motion.span className="nav-selected-surface" layoutId="active-navigation" transition={motionMode==='full'?SPRING_SNAPPY:{duration:0}}/>}<AnimatedGlyph icon={Icon} meaning={meaning} /><span>{short}</span>{count > 0 && <AnimatedNumber value={count} className="nav-count" />}</Button>
      if (id === 'notes') return button
      const canRefresh = id === 'today' || id === 'all' || id === 'unread'
      const markReadDisabled = (id === 'all' || id === 'unread') && count === 0
      return <ContextMenu key={id}>
        <ContextMenuTrigger asChild>{button}</ContextMenuTrigger>
        <ContextMenuContent aria-label={t('nav_actions', {title: title})} className="action-menu">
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
    })}</nav>
    <div className="sidebar-organize-wrap" data-scrolled={organizeScrolled}>
      <div className="sidebar-organize" onScroll={event => setOrganizeScrolled(event.currentTarget.scrollTop > 0)}>
        <Section title={t('categories')} addLabel={t('cat_create')} onAdd={() => setCreatingCategory(true)}>
          <nav aria-label={t('nav_categoryNav')} onKeyDown={moveSidebarFocus}>{tree('', 0)}</nav>
        </Section>
        <Section title={t('feeds')} addLabel={t('common_subscribe')} onAdd={() => setCreatingFeed(true)}>
          <nav className="feed-nav" aria-label={t('nav_feedNav')} onKeyDown={moveSidebarFocus}>
            {navigation.data?.feeds?.map(feed => {
              const active = preferences.selected_scope === 'feed' && preferences.selected_scope_id === feed.id
              return <ContextMenu key={feed.id}>
                <SimpleTooltip content={feed.title} side="right">
                  <ContextMenuTrigger asChild>
                    <Button data-navigation={feed.id} variant={active ? 'secondary' : 'ghost'}
                      className="nav-item" aria-current={active ? 'page' : undefined}
                      aria-label={t('nav_feed', {title: feed.title})} onClick={() => selectScope('feed', feed.id)}>
                      <FeedIcon data={preferences.remote_images === 'never' ? (parseFeedBuiltinIcon(feed.icon_data) ? feed.icon_data : undefined) : feed.icon_data} />
                      <span className="nav-node-label">{feed.title}</span>
                      {feed.unread > 0 && <AnimatedNumber value={feed.unread} className="nav-count" />}
                    </Button>
                  </ContextMenuTrigger>
                </SimpleTooltip>
                <ContextMenuContent aria-label={t('nav_actions', {title: feed.title})} className="action-menu">
                  <ContextMenuItem disabled={feed.unread === 0} onSelect={() => { void markQueryReadWithUndo(client, { scope: { kind: 'feed', id: feed.id }, sort: 'published_desc' }, { label: feed.title }) }}>
                    <CircleCheck />{t('nav_markAll')}
                  </ContextMenuItem>
                  <ContextMenuSeparator />
                  <ContextMenuItem onSelect={() => setEditingFeedId(feed.id)}><AnimatedGlyph icon={Pencil} meaning="square-pen" />{t('feed_edit')}</ContextMenuItem>
                  <ContextMenuItem onSelect={() => setAssessmentFeed(feed.id)}><Sparkles />{t('nav_assess')}</ContextMenuItem>
                  <ContextMenuItem onSelect={() => showSettings('feeds')}><AnimatedGlyph icon={Settings} meaning="settings" />{t('nav_manage', {title: t('feeds')})}</ContextMenuItem>
                </ContextMenuContent>
              </ContextMenu>
            })}
          </nav>
        </Section>
      </div>
    </div>
    {assessmentFeed && <AssessmentDialog feed={assessmentFeed} close={() => setAssessmentFeed('')} />}
    {creatingCategory && <CategoryCreateDialog open={creatingCategory} onClose={() => setCreatingCategory(false)} />}
    {creatingFeed && <AddFeedDialog open={creatingFeed} initial={{ url: '' }} onOpenChange={setCreatingFeed} />}
    {editingCategory && <CategoryEditDialog category={editingCategory} onClose={() => setEditingCategory(null)} />}
    {editingFeedId && <FeedEditDialog feedId={editingFeedId} onClose={() => setEditingFeedId(null)} />}
    {navigation.isError && <Button variant="ghost" onClick={()=>{void navigation.refetch()}}>{t('nav_retry')}</Button>}
  </aside>
  function tree(parentID:string,depth:number):ReactNode {
    if(depth>=5) return null
    return <ul className="nav-tree">{children.get(parentID)?.map(category=>{
      const active=preferences.selected_scope==='category'&&preferences.selected_scope_id===category.id
      const hasChildren=Boolean(children.get(category.id)?.length),open=expanded.has(category.id)
      const categoryColor = /^#([a-f0-9]{6}|[a-f0-9]{8})$/i.test(category.color) ? category.color : undefined
      return <li key={category.id}><div className="nav-tree-row" style={{paddingInlineStart:depth*16}}>{hasChildren && <Button variant="ghost" size="icon" className="nav-tree-disclosure" aria-label={t(open?'nav_collapse':'nav_expand', {title: category.name})} aria-expanded={open} onClick={()=>setExpanded(current=>{const next=new Set(current);if(next.has(category.id))next.delete(category.id);else next.add(category.id);return next})}><span className="inline-flex" style={{rotate:open?'90deg':undefined}}><AnimatedGlyph meaning="chevron-right"/></span></Button>}<ContextMenu><ContextMenuTrigger asChild><Button data-navigation={category.id} variant={active?'secondary':'ghost'} className="nav-item" aria-label={t('nav_category', {title: categoryPath(category,navigation.data?.categories ?? [])})} aria-current={active?'page':undefined} onClick={()=>selectScope('category', category.id)}><span className={cn('inline-flex shrink-0', categoryColor && 'category-glyph')} style={{color:categoryColor}}><CustomIcon value={category.icon} fallback="folder"/></span><span className="nav-node-label">{category.name}</span>{category.unread>0&&<AnimatedNumber value={category.unread} className="nav-count" />}</Button></ContextMenuTrigger><ContextMenuContent aria-label={t('nav_actions', {title: category.name})} className="action-menu"><ContextMenuItem disabled={category.unread === 0} onSelect={() => { void markQueryReadWithUndo(client, { scope: { kind: 'category', id: category.id }, sort: 'published_desc' }, { label: category.name }) }}><CircleCheck />{t('nav_markAll')}</ContextMenuItem><ContextMenuSeparator /><ContextMenuItem onSelect={() => setEditingCategory(category)}><AnimatedGlyph icon={Pencil} meaning="square-pen" />{t('cat_edit')}</ContextMenuItem><ContextMenuItem onSelect={() => showSettings('categories')}><AnimatedGlyph icon={Settings} meaning="settings" />{t('nav_manage', {title: t('categories')})}</ContextMenuItem></ContextMenuContent></ContextMenu></div>{hasChildren && (motionMode === 'off' ? open && tree(category.id,depth+1) :
        <div inert={!open} aria-hidden={!open || undefined}>
          <AnimatePresence initial={false}>
            {open && <motion.div key="children" className="overflow-hidden"
              initial={{height:0}} animate={{height:'auto'}} exit={{height:0}}
              transition={{duration:motionMode==='subtle'?.1:.2,ease:EASE_MOVE}}>
              {tree(category.id,depth+1)}
            </motion.div>}
          </AnimatePresence>
        </div>)}</li>
    })}</ul>
  }

}
