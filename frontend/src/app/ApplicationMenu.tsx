import { useUI } from '@/i18n'
import { Fragment, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { useQueryClient } from '@tanstack/react-query'
import { Menubar, MenubarMenu, MenubarTrigger, MenubarContent, MenubarGroup, MenubarItem, MenubarSeparator } from '@/components/ui/menubar'
import { runCommand } from '@/lib/commands'
import type { CommandID } from '@/lib/commands'
import { captureTextTarget, editText } from '@/lib/text-actions'
import { CommandPresentation, TextActionPresentation } from '@/components/command-presentation'
import { commandShortcut, textShortcut } from '@/lib/command-presentation'
import { useWorkspace } from '@/stores/workspace'
import { native } from '@/lib/native'
import { unmountOpenUIDevtools } from '@/features/chat/openui/devtools'
import { BookmarkPlus } from 'lucide-react'

const groups: {title:'file'|'view'|'article'|'AI'|'window'|'help';sections:CommandID[][]}[] = [
 {title:'file',sections:[['feeds','categories','refresh'],['import-opml','export-opml'],['settings','close','quit']]},
 {title:'view',sections:[['all','unread','favorites','featured'],['list','masonry','sidebar','reader','palette'],['theme-system','theme-light','theme-dark','theme-reset'],['fullscreen']]},
 {title:'article',sections:[['previous','next'],['reader-mode','open-original'],['favorite','read']]},
 {title:'AI',sections:[['chat'],['ai','article-ai','translation'],['tool-permissions','mcp','skills','notifications']]},
 {title:'window',sections:[['minimize','maximize']]},
]
export function ApplicationMenu({ titleBarSidebarToggle }: { titleBarSidebarToggle?: ReactNode }) {
 const t=useUI()
 const client=useQueryClient()
 const developerMode = useWorkspace(state => state.preferences?.developer_mode)
 useEffect(() => {
  if (!developerMode) unmountOpenUIDevtools()
 }, [developerMode])
 const menuClassName = titleBarSidebarToggle ? "action-menu titlebar-menu-popover" : "action-menu"
 const text=useRef<ReturnType<typeof captureTextTarget> | null>(null)
 const command=(id:CommandID)=><MenubarItem key={id} aria-keyshortcuts={commandShortcut(id,native.isMac())?.keys} onSelect={()=>runCommand(id,client)}><CommandPresentation id={id}/></MenubarItem>
 return <div className="application-menu" onPointerDownCapture={()=>{text.current=captureTextTarget()}} onFocusCapture={event=>{if(event.relatedTarget instanceof HTMLInputElement||event.relatedTarget instanceof HTMLTextAreaElement)text.current=captureTextTarget(event.relatedTarget)}}>
 {titleBarSidebarToggle}
 <Menubar aria-label={t('menu_bar')}>
 {groups.slice(0,1).map(renderGroup)}
 <MenubarMenu><MenubarTrigger>{t('menu_edit')}</MenubarTrigger><MenubarContent className={menuClassName}>
 <MenubarGroup aria-label={t('menu_history')}>{(['undo','redo'] as const).map(textItem)}</MenubarGroup><MenubarSeparator/>
 <MenubarGroup aria-label={t('menu_text')}>{(['cut','copy','paste','selectAll'] as const).map(textItem)}</MenubarGroup><MenubarSeparator/>
 <MenubarGroup aria-label={t('menu_search')}>{command('search')}</MenubarGroup>
 </MenubarContent></MenubarMenu>
 {groups.slice(1).map(renderGroup)}
 {renderGroup({ title: 'help', sections: developerMode ? [['help', 'logs', 'diagnostics', 'about'], ['devtools', 'openui-devtools']] : [['help', 'logs', 'diagnostics', 'about']] })}
 </Menubar>
 {titleBarSidebarToggle && <>
   <div className="window-drag-area" onDoubleClick={() => runCommand('maximize',client)} />
   <WindowControls />
 </>}
 </div>
 function textItem(action:Parameters<typeof editText>[0]) {return <MenubarItem key={action} aria-keyshortcuts={textShortcut(action,native.isMac()).keys} onSelect={()=>{void editText(action,text.current??captureTextTarget())}}><TextActionPresentation action={action}/></MenubarItem>}
 function renderGroup(group:typeof groups[number]) {return <MenubarMenu key={group.title}><MenubarTrigger>{group.title==='AI'?'AI':t(`menu_${group.title}`)}</MenubarTrigger><MenubarContent className={menuClassName}>{group.sections.map((section,index)=><Fragment key={index}>{index>0&&<MenubarSeparator/>}<MenubarGroup>{section.map(command)}{group.title==='file'&&index===0&&<MenubarItem onSelect={()=>useWorkspace.getState().openSaveURL('')}><BookmarkPlus className="size-4" /><span>{t('menu_save')}</span></MenubarItem>}</MenubarGroup></Fragment>)}</MenubarContent></MenubarMenu>}
}


function WindowControls() {
 const t=useUI()
 const client = useQueryClient()
 const [maximized, setMaximized] = useState(false)
 useEffect(() => {
   let current = true
   const unsubscribe = native.onMaximizeChange(value => { current = false; setMaximized(value) })
   void native.isMaximized().then(value => { if (current) setMaximized(value) }).catch(() => {})
   return () => { current = false; unsubscribe() }
 }, [])
 return <div className="window-controls" role="group" aria-label={t('menu_controls')}>
   <Button variant="ghost" size="icon" aria-label={t('menu_minimize')} onClick={() => runCommand('minimize', client)}>
     <svg aria-hidden="true" viewBox="0 0 12 12"><path d="M1 6h10" /></svg>
   </Button>
   <Button variant="ghost" size="icon" aria-label={maximized ? t('menu_restore') : t('menu_maximize')} onClick={() => runCommand('maximize', client)}>
     <svg aria-hidden="true" viewBox="0 0 12 12">
       {maximized ? <path d="M4 3.5v-2h6.5V8h-2M1.5 4h6.5v6.5H1.5z" /> : <path d="M1.5 1.5h9v9h-9z" />}
     </svg>
   </Button>
   <Button variant="ghost" size="icon" className="window-close" aria-label={t('cmd_close')} onClick={() => runCommand('close', client)}>
     <svg aria-hidden="true" viewBox="0 0 12 12"><path d="m1.5 1.5 9 9m0-9-9 9" /></svg>
   </Button>
 </div>
}
