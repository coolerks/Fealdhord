import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { TabsTrigger } from '@/components/ui/tabs'
import { useState } from 'react'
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
import { scopes } from './Sidebar'
import { runCommand } from '@/lib/commands'
import { markQueryReadWithUndo } from '@/lib/batch-read'
import { useQueryClient } from '@tanstack/react-query'

export function Toolbar({ categoryTabs, count, overlay, hasSelection, shareDisabled, onShare, selectionMode = false, onToggleSelectionMode }: {
  categoryTabs?: React.ReactNode
  count: number; overlay: boolean; hasSelection: boolean
  shareDisabled: boolean; onShare: (trigger: HTMLButtonElement) => void
  selectionMode?: boolean; onToggleSelectionMode?: () => void
}) {
  const client=useQueryClient()
  const navigation=useNavigation()
  const [customDaysOpen, setCustomDaysOpen] = useState(false)
  const [customDays, setCustomDays] = useState('14')
  const preferences = useWorkspace(state => state.preferences)!
  const patch = useWorkspace(state => state.patch)
  const search = useWorkspace(state => state.search)
  const searchOpen = useWorkspace(state => state.searchOpen)
  const sort = useWorkspace(state => state.sort)
  const readFilter=useWorkspace(state=>state.readFilter),favoriteFilter=useWorkspace(state=>state.favoriteFilter)
  const showSettings = useWorkspace(state => state.showSettings)
  const title = preferences.selected_scope==='feed' ? navigation.data?.feeds?.find(feed=>feed.id===preferences.selected_scope_id)?.title ?? '订阅' : preferences.selected_scope==='category' ? navigation.data?.categories?.find(category=>category.id===preferences.selected_scope_id)?.name ?? '分类' : scopes.find(scope=>scope.id===preferences.selected_scope)?.title ?? '全部文章'
  const categoryAIStatus = useContextAIStatus('category', preferences.selected_scope === 'category' ? preferences.selected_scope_id : '')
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
      label: days > 0 ? `${title}（早于 ${days} 天）` : title,
    })
  }
  return <><header className="workspace-toolbar articles-toolbar"><div className="toolbar-lead"><div className="articles-heading"><h1>{title}</h1><span>{count} 篇</span></div>{categoryTabs}</div><div className="toolbar-actions" role="group" aria-label="文章操作">
    {preferences.selected_scope === 'category' && <SemanticButton icon={Sparkles} meaning="ai" label="分类 AI 助手"
      className={categoryAIStatus !== 'idle' ? 'ai-status-trigger' : undefined}
      data-ai-status={categoryAIStatus !== 'idle' ? categoryAIStatus : undefined}
      onClick={() => toggleInlineChat({ kind: 'category', id: preferences.selected_scope_id, label: title })}/>}
    {onToggleSelectionMode && <SemanticButton icon={CheckSquare} meaning="read" active={selectionMode} label={selectionMode ? '退出选择' : '进入选择'} onClick={onToggleSelectionMode} />}
    <SemanticButton icon={RefreshCw} label="刷新所有订阅" meaning="refresh" onClick={()=>runCommand('refresh',client)} />
    <SemanticButton icon={Search} label="搜索文章" meaning="search" active={searchOpen} onClick={() => {if(searchOpen)useWorkspace.setState({searchOpen:false});else runCommand('search',client)}} />
    <SemanticButton icon={Send} label="发送列表文章" meaning="send" disabled={shareDisabled} onClick={event => onShare(event.currentTarget)} />
    <SemanticButton id="reader-toggle" disabled={overlay && !hasSelection} icon={preferences.reader_open ? PanelRightClose : PanelRightOpen} label={overlay && !hasSelection ? '选择文章后打开阅读面板' : preferences.reader_open ? '收起阅读面板' : '展开阅读面板'} meaning="panel-right-open" onClick={() => patch({ reader_open: !preferences.reader_open })} />
  <div className="view-toolbar">
    <ChoiceTabs className="toolbar-icon-tabs" value={preferences.article_view_mode} aria-label="文章视图"
      onValueChange={value => { if (value === 'list' || value === 'masonry') patch({ article_view_mode: value }) }}>
      <TabsTrigger value="list" aria-label="列表视图" title="列表视图" className="meaning-list">
        <AnimatedGlyph icon={List} meaning="list" />
      </TabsTrigger>
      <TabsTrigger value="masonry" aria-label="瀑布流视图" title="瀑布流视图" className="meaning-grid">
        <AnimatedGlyph icon={LayoutGrid} meaning="grid" />
      </TabsTrigger>
    </ChoiceTabs>
    <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="排序与筛选选项"><AnimatedGlyph icon={SlidersHorizontal} meaning="sliders-horizontal"/></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuGroup><DropdownMenuLabel>排序</DropdownMenuLabel><DropdownMenuRadioGroup value={sort} onValueChange={value => { if (value === 'newest' || value === 'oldest' || value==='relevance') useWorkspace.setState({ sort: value }) }}><DropdownMenuRadioItem value="relevance"><AnimatedGlyph meaning="search"/>搜索相关性</DropdownMenuRadioItem><DropdownMenuRadioItem value="newest"><AnimatedGlyph icon={ArrowDownWideNarrow} meaning="arrow-down-0-1"/>最新在前</DropdownMenuRadioItem><DropdownMenuRadioItem value="oldest"><AnimatedGlyph icon={ArrowDownWideNarrow} meaning="arrow-down-1-0"/>最早在前</DropdownMenuRadioItem></DropdownMenuRadioGroup></DropdownMenuGroup><DropdownMenuSeparator /><DropdownMenuGroup><DropdownMenuLabel>阅读状态</DropdownMenuLabel><DropdownMenuRadioGroup value={readFilter} onValueChange={value=>{if(value==='all'||value==='read'||value==='unread')useWorkspace.setState({readFilter:value})}}><DropdownMenuRadioItem value="all"><AnimatedGlyph meaning="book"/>全部状态</DropdownMenuRadioItem><DropdownMenuRadioItem value="unread"><AnimatedGlyph meaning="unread"/>仅未读</DropdownMenuRadioItem><DropdownMenuRadioItem value="read"><AnimatedGlyph meaning="read"/>仅已读</DropdownMenuRadioItem></DropdownMenuRadioGroup></DropdownMenuGroup><DropdownMenuSeparator/><DropdownMenuGroup><DropdownMenuLabel>收藏状态</DropdownMenuLabel><DropdownMenuRadioGroup value={favoriteFilter} onValueChange={value=>{if(value==='all'||value==='favorites'||value==='unstarred')useWorkspace.setState({favoriteFilter:value})}}><DropdownMenuRadioItem value="all"><AnimatedGlyph meaning="book"/>不限收藏</DropdownMenuRadioItem><DropdownMenuRadioItem value="favorites"><AnimatedGlyph meaning="favorite"/>仅收藏</DropdownMenuRadioItem><DropdownMenuRadioItem value="unstarred"><AnimatedGlyph meaning="favorite"/>未收藏</DropdownMenuRadioItem></DropdownMenuRadioGroup></DropdownMenuGroup><DropdownMenuSeparator /><DropdownMenuGroup><DropdownMenuItem onSelect={() => runMarkOlder(0)}><CircleCheck />当前视图全部标为已读</DropdownMenuItem><DropdownMenuSub><DropdownMenuSubTrigger><CircleCheck />将更早文章标为已读</DropdownMenuSubTrigger><DropdownMenuPortal><DropdownMenuSubContent sideOffset={4}><DropdownMenuItem onSelect={() => runMarkOlder(1)}>早于 1 天</DropdownMenuItem><DropdownMenuItem onSelect={() => runMarkOlder(3)}>早于 3 天</DropdownMenuItem><DropdownMenuItem onSelect={() => runMarkOlder(7)}>早于 7 天</DropdownMenuItem><DropdownMenuItem onSelect={() => runMarkOlder(30)}>早于 30 天</DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem onSelect={() => setCustomDaysOpen(true)}>自定义天数…</DropdownMenuItem></DropdownMenuSubContent></DropdownMenuPortal></DropdownMenuSub></DropdownMenuGroup><DropdownMenuSeparator /><DropdownMenuGroup><DropdownMenuItem onSelect={() => showSettings('appearance')}><AnimatedGlyph meaning="palette"/>外观与显示设置</DropdownMenuItem></DropdownMenuGroup></DropdownMenuContent></DropdownMenu>
  </div></div></header>
  {searchOpen && <div className="search-row"><InputGroup><InputGroupAddon><AnimatedGlyph icon={Search} meaning="search"/></InputGroupAddon><InputGroupInput id="article-search" aria-label="搜索全部文章" placeholder="搜索标题、作者、摘要、正文…" maxLength={512} value={search} onChange={event => useWorkspace.setState({ search: event.target.value })} /><InputGroupAddon align="inline-end"><InputGroupButton aria-label="清除并关闭搜索" size="icon-xs" onClick={() => useWorkspace.setState({ search: '', searchOpen: false })}><AnimatedGlyph icon={X} meaning="x"/></InputGroupButton></InputGroupAddon></InputGroup></div>}
  <Dialog open={customDaysOpen} onOpenChange={setCustomDaysOpen}>
    <DialogContent aria-describedby={undefined} className="sm:max-w-xs">
      <DialogHeader><DialogTitle>将更早文章标为已读</DialogTitle></DialogHeader>
      <form className="flex min-h-0 flex-1 flex-col gap-4" onSubmit={event => {
        event.preventDefault()
        const days = Math.floor(Number(customDays))
        if (!Number.isFinite(days) || days < 1 || days > 3650) return
        setCustomDaysOpen(false)
        runMarkOlder(days)
      }}>
        <DialogBody>
          <Field>
            <FieldLabel htmlFor="custom-mark-read-days">早于多少天（1–3650）</FieldLabel>
            <Input id="custom-mark-read-days" type="number" min={1} max={3650} required value={customDays} onChange={event => setCustomDays(event.target.value)} />
          </Field>
        </DialogBody>
        <DialogFooter>
          <Button type="button" size="sm" variant="outline" onClick={() => setCustomDaysOpen(false)}>取消</Button>
          <Button type="submit" size="sm">标为已读</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
  </>
}
