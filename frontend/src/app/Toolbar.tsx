import { toggleInlineChat, useContextAIStatus } from '@/features/chat/chat-scope'
import { ArrowDownWideNarrow, LayoutGrid, List, PanelRightClose, PanelRightOpen, RefreshCw, Search, Send, SlidersHorizontal, Sparkles, X } from 'lucide-react'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger, DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group'
import { SemanticButton } from '@/components/semantic-button'
import { useWorkspace } from '@/stores/workspace'
import { useNavigation } from '@/features/categories/use-navigation'
import { scopes } from './Sidebar'
import { runCommand } from '@/lib/commands'
import { useQueryClient } from '@tanstack/react-query'

export function Toolbar({ count, overlay, hasSelection, shareDisabled, onShare }: {
  count: number; overlay: boolean; hasSelection: boolean
  shareDisabled: boolean; onShare: (trigger: HTMLButtonElement) => void
}) {
  const client=useQueryClient()
  const navigation=useNavigation()
  const preferences = useWorkspace(state => state.preferences)!
  const patch = useWorkspace(state => state.patch)
  const search = useWorkspace(state => state.search)
  const searchOpen = useWorkspace(state => state.searchOpen)
  const sort = useWorkspace(state => state.sort)
  const readFilter=useWorkspace(state=>state.readFilter),favoriteFilter=useWorkspace(state=>state.favoriteFilter)
  const showSettings = useWorkspace(state => state.showSettings)
  const title = preferences.selected_scope==='feed' ? navigation.data?.feeds?.find(feed=>feed.id===preferences.selected_scope_id)?.title ?? '订阅' : preferences.selected_scope==='category' ? navigation.data?.categories?.find(category=>category.id===preferences.selected_scope_id)?.name ?? '分类' : scopes.find(scope=>scope.id===preferences.selected_scope)?.title ?? '全部文章'
  const categoryAIStatus = useContextAIStatus('category', preferences.selected_scope === 'category' ? preferences.selected_scope_id : '')
  return <><header className="workspace-toolbar articles-toolbar"><div className="articles-heading"><h1>{title}</h1><span>{count} 篇</span></div><div className="toolbar-actions" role="group" aria-label="文章操作">
    {preferences.selected_scope === 'category' && <SemanticButton icon={Sparkles} meaning="ai" label="分类 AI 助手"
      className={categoryAIStatus !== 'idle' ? 'ai-status-trigger' : undefined}
      data-ai-status={categoryAIStatus !== 'idle' ? categoryAIStatus : undefined}
      onClick={() => toggleInlineChat({ kind: 'category', id: preferences.selected_scope_id, label: title })}/>}
    <SemanticButton icon={RefreshCw} label="刷新所有订阅" meaning="refresh" onClick={()=>runCommand('refresh',client)} />
    <SemanticButton icon={Search} label="搜索文章" meaning="search" active={searchOpen} onClick={() => {if(searchOpen)useWorkspace.setState({searchOpen:false});else runCommand('search',client)}} />
    <SemanticButton icon={Send} label="发送列表文章" meaning="send" disabled={shareDisabled} onClick={event => onShare(event.currentTarget)} />
    <SemanticButton id="reader-toggle" disabled={overlay && !hasSelection} icon={preferences.reader_open ? PanelRightClose : PanelRightOpen} label={overlay && !hasSelection ? '选择文章后打开阅读面板' : preferences.reader_open ? '收起阅读面板' : '展开阅读面板'} meaning="panel-right-open" onClick={() => patch({ reader_open: !preferences.reader_open })} />
  <div className="view-toolbar"><ToggleGroup type="single" value={preferences.article_view_mode} onValueChange={value => { if (value === 'list' || value === 'masonry') patch({ article_view_mode: value }) }} spacing={0} variant="outline" aria-label="文章视图"><ToggleGroupItem value="list" aria-label="列表视图" title="列表视图" className="meaning-list"><AnimatedGlyph icon={List} meaning="list"/></ToggleGroupItem><ToggleGroupItem value="masonry" aria-label="瀑布流视图" title="瀑布流视图" className="meaning-grid"><AnimatedGlyph icon={LayoutGrid} meaning="grid"/></ToggleGroupItem></ToggleGroup>
    <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="排序与筛选选项"><AnimatedGlyph icon={SlidersHorizontal} meaning="sliders-horizontal"/></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuGroup><DropdownMenuLabel>排序</DropdownMenuLabel><DropdownMenuRadioGroup value={sort} onValueChange={value => { if (value === 'newest' || value === 'oldest' || value==='relevance') useWorkspace.setState({ sort: value }) }}><DropdownMenuRadioItem value="relevance"><AnimatedGlyph meaning="search"/>搜索相关性</DropdownMenuRadioItem><DropdownMenuRadioItem value="newest"><AnimatedGlyph icon={ArrowDownWideNarrow} meaning="arrow-down-0-1"/>最新在前</DropdownMenuRadioItem><DropdownMenuRadioItem value="oldest"><AnimatedGlyph icon={ArrowDownWideNarrow} meaning="arrow-down-1-0"/>最早在前</DropdownMenuRadioItem></DropdownMenuRadioGroup></DropdownMenuGroup><DropdownMenuSeparator /><DropdownMenuGroup><DropdownMenuLabel>阅读状态</DropdownMenuLabel><DropdownMenuRadioGroup value={readFilter} onValueChange={value=>{if(value==='all'||value==='read'||value==='unread')useWorkspace.setState({readFilter:value})}}><DropdownMenuRadioItem value="all"><AnimatedGlyph meaning="book"/>全部状态</DropdownMenuRadioItem><DropdownMenuRadioItem value="unread"><AnimatedGlyph meaning="unread"/>仅未读</DropdownMenuRadioItem><DropdownMenuRadioItem value="read"><AnimatedGlyph meaning="read"/>仅已读</DropdownMenuRadioItem></DropdownMenuRadioGroup></DropdownMenuGroup><DropdownMenuSeparator/><DropdownMenuGroup><DropdownMenuLabel>收藏状态</DropdownMenuLabel><DropdownMenuRadioGroup value={favoriteFilter} onValueChange={value=>{if(value==='all'||value==='favorites'||value==='unstarred')useWorkspace.setState({favoriteFilter:value})}}><DropdownMenuRadioItem value="all"><AnimatedGlyph meaning="book"/>不限收藏</DropdownMenuRadioItem><DropdownMenuRadioItem value="favorites"><AnimatedGlyph meaning="favorite"/>仅收藏</DropdownMenuRadioItem><DropdownMenuRadioItem value="unstarred"><AnimatedGlyph meaning="favorite"/>未收藏</DropdownMenuRadioItem></DropdownMenuRadioGroup></DropdownMenuGroup><DropdownMenuSeparator /><DropdownMenuGroup><DropdownMenuItem onSelect={() => showSettings('appearance')}><AnimatedGlyph meaning="palette"/>外观与显示设置</DropdownMenuItem></DropdownMenuGroup></DropdownMenuContent></DropdownMenu>
  </div></div></header>
  {searchOpen && <div className="search-row"><InputGroup><InputGroupAddon><AnimatedGlyph icon={Search} meaning="search"/></InputGroupAddon><InputGroupInput id="article-search" aria-label="搜索全部文章" placeholder="搜索标题、作者、摘要、正文…" maxLength={512} value={search} onChange={event => useWorkspace.setState({ search: event.target.value })} /><InputGroupAddon align="inline-end"><InputGroupButton aria-label="清除并关闭搜索" size="icon-xs" onClick={() => useWorkspace.setState({ search: '', searchOpen: false })}><AnimatedGlyph icon={X} meaning="x"/></InputGroupButton></InputGroupAddon></InputGroup></div>}
  </>
}
