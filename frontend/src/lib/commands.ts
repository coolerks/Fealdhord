import { translateUI } from '@/i18n'
import { commandIcons } from './command-presentation'
import type { QueryClient } from '@tanstack/react-query'
import { articleQueryKey } from './library'
import { cacheArticle, libraryArticles, visibleArticles } from './library-query'
import type { LibraryData } from './library-query'
import { toggleArticleState } from './article-state'
import { useWorkspace } from '@/stores/workspace'
import { openChat } from '@/features/chat/chat-scope'
import { startRefresh } from './refresh'
import { readerAPI } from './reader-api'
import { native } from './native'
import { notify } from './notifications'
import { toggleOpenUIDevtools } from '@/features/chat/openui/devtools'

export type CommandID = 'import-opml'|'export-opml'|'save-url'|'reader-mode'|'open-original'|'categories'|'refresh'|'settings'|'about'|'website'|'docs'|'feedback'|'diagnostics'|'devtools'|'openui-devtools'|'help'|'feeds'|'ai'|'chat'|'article-ai'|'translation'|'tool-permissions'|'mcp'|'skills'|'notifications'|'notification-center'|'logs'|'search'|'palette'|'today'|'all'|'unread'|'favorites'|'featured'|'notes'|'list'|'masonry'|'sidebar'|'reader'|'theme-system'|'theme-light'|'theme-dark'|'theme-reset'|'next'|'previous'|'favorite'|'read'|'close'|'minimize'|'maximize'|'fullscreen'|'quit'
export function isCommand(id: string): id is CommandID { return Object.hasOwn(commandIcons,id) }
const externalLinks = {
 website: 'https://fealdhord.vercel.app',
 docs: 'https://fealdhord.vercel.app/docs',
 feedback: 'https://github.com/coolerks/Fealdhord/issues',
} as const
export function runCommand(id: CommandID, client: QueryClient, articleID?: string) {
 const state=useWorkspace.getState(), prefs=state.preferences
 if (!prefs) return
 const patch=state.patch
 switch(id) {
 case 'import-opml':case 'export-opml':state.showSettings('data');useWorkspace.setState({transferIntent:id==='import-opml'?'import':'export'});break
 case 'save-url':state.openSaveURL('');break
 case 'categories':state.showSettings('categories');break
 case 'reader-mode':if(articleID||prefs.selected_article_id){patch({reader_open:true});useWorkspace.setState({readerModeRequestID:articleID??prefs.selected_article_id})}break
 case 'open-original':if(articleID||prefs.selected_article_id)void readerAPI.open(articleID??prefs.selected_article_id).catch(error=>useWorkspace.setState({commandError:error instanceof Error?error.message:translateUI('feedback_original')}));break
 case 'refresh':void startRefresh();break
 case 'settings':state.showSettings();break
 case 'about':state.showSettings('about');break
 case 'website':case 'docs':case 'feedback':
  void native.openURL(externalLinks[id]).catch(() => { void notify(translateUI('aboutUI_siteError'), undefined, true) })
  break
 case 'diagnostics':useWorkspace.setState({ diagnosticsOpen:true });break
 case 'devtools':
  if (prefs.developer_mode) void native.openDevTools().catch(() => useWorkspace.setState({commandError:translateUI('feedback_dev')}))
  break
 case 'openui-devtools':
  if (prefs.developer_mode) {
   void toggleOpenUIDevtools()
    .then(mounted => notify(mounted ? translateUI('feedback_open') : translateUI('feedback_closed')))
    .catch(() => useWorkspace.setState({ commandError: translateUI('feedback_openFail') }))
  }
  break
 case 'help':useWorkspace.setState({ helpOpen:true });break
 case 'feeds':state.showSettings('feeds');break
 case 'ai':case 'article-ai':case 'translation':case 'tool-permissions':case 'mcp':case 'skills':case 'notifications':case 'logs':
  state.showSettings(id);break
 case 'notification-center':
  if (state.settingsOpen) state.closeSettings()
  if (prefs.sidebar_collapsed) patch({ sidebar_collapsed: false })
  state.setNotificationsOpen(true)
  break
 case 'chat':
  if (state.settingsOpen) state.closeSettings()
  openChat({ kind: 'global', id: '', label: translateUI('chat') })
  break
 case 'palette':useWorkspace.setState({ paletteOpen:true });break
 case 'search':
  patch({reader_open:false});useWorkspace.setState({searchOpen:true});requestAnimationFrame(()=>document.getElementById('article-search')?.focus());break
 case 'today':case 'all':case 'unread':case 'favorites':case 'featured':case 'notes':state.selectScope(id);break
 case 'list':case 'masonry':patch({article_view_mode:id});break
 case 'sidebar':patch({sidebar_collapsed:!prefs.sidebar_collapsed});break
 case 'reader':patch({reader_open:!prefs.reader_open});break
 case 'theme-system':patch({theme:'system'});break
 case 'theme-light':patch({theme:'light'});break
 case 'theme-dark':patch({theme:'dark'});break
 case 'theme-reset':patch({light_theme_id:'default',dark_theme_id:'default'});break
 case 'next':case 'previous': {
  const articles=visibleArticles(libraryArticles(client.getQueryData<LibraryData>(state.activeArticleQueryKey ?? articleQueryKey)),{scope:{kind:prefs.selected_scope,id:prefs.selected_scope_id},sort:'published_desc',read:state.readFilter,favorite:state.favoriteFilter==='all'?undefined:state.favoriteFilter==='favorites'})
  const current=articles.findIndex(article=>article.id===prefs.selected_article_id)
  const article=articles[Math.max(0,Math.min(articles.length-1,current<0?0:current+(id==='next'?1:-1)))]
  if(article){cacheArticle(client,article);patch({selected_article_id:article.id,reader_open:true})}
  break
 }
 case 'favorite':case 'read': {
  const target=articleID??prefs.selected_article_id
  toggleArticleState(client,target,id==='favorite'?'favorite':'read')
  break
 }
 case 'close':case 'minimize':case 'maximize':case 'fullscreen':case 'quit':
  void native[id]().catch(()=>useWorkspace.setState({commandError:translateUI('feedback_window')}));break
 }
}
