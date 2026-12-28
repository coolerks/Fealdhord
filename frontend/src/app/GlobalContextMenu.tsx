import { useLocale, useUI } from '@/i18n'
import { useEffect, useRef, useState } from 'react'
import { Archive, Copy, Eraser, Highlighter, Link2, MessageSquarePlus, Pencil, Sparkles, Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ContextMenu, ContextMenuTrigger, ContextMenuContent, ContextMenuGroup, ContextMenuItem, ContextMenuSeparator } from '@/components/ui/context-menu'
import { captureTextTarget, editText } from '@/lib/text-actions'
import { runCommand } from '@/lib/commands'
import type { CommandID } from '@/lib/commands'
import { CommandPresentation, ReaderFindPresentation, TextActionPresentation } from '@/components/command-presentation'
import { commandShortcut, readerFindShortcut, textShortcut } from '@/lib/command-presentation'
import type { TextAction } from '@/lib/command-presentation'
import { native } from '@/lib/native'
import { notify } from '@/lib/notifications'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { findCachedArticle } from '@/lib/library-query'
import type { Article } from '@/lib/library'
import { useWorkspace } from '@/stores/workspace'
import { FieldSelection } from './FieldSelection'
import { selectedTextRange, TextSelection } from './TextSelection'
import { copyReaderImage, readerImageID } from '@/lib/reader-image'
import { readReaderSelection, requestReaderFind } from '@/lib/reader-find'
import { requestChatFind, sendQuoteToChat, useChatTarget, type ChatFindTarget } from '@/features/chat/chat-scope'
import { captureSelectionAnchor, type HighlightAnchorInput } from '@/features/reader/highlight-anchor'
import {
  findOverlappingReaderHighlights,
  hitTestReaderHighlights,
  requestReaderHighlightAction,
  type AnchorRect,
  type HighlightHitSummary,
} from '@/features/reader/highlight-events'

type ReaderFindTarget = { articleID: string; selection: string }
type ChatFind = { target: ChatFindTarget; query: string }
type AskAITarget =
  | { kind: 'reader'; articleID: string; title: string; text: string }
  | { kind: 'chat'; inline: boolean; text: string }
type HighlightTarget = {
  articleID: string
  anchor: HighlightAnchorInput
  anchorRect: AnchorRect
}
type ExistingHighlightsTarget = {
  articleID: string
  hits: HighlightHitSummary[]
}

const POPUP_SELECTOR = '[role="menu"], [role="listbox"], [data-slot="dropdown-menu-content"], [data-slot="context-menu-content"], [data-slot="popover-content"], [data-slot="select-content"], [data-slot="hover-card-content"]'
const SETTINGS_OR_DIALOG_SELECTOR = '.settings-workspace, .settings-workspace-sidebar, .settings-dialog, .settings-body, [role="dialog"], [data-slot="dialog-content"], [cmdk-root]'

export function GlobalContextMenu({children, onArchiveArticle, onDeleteArticle}: {
 children: ReactNode
 onArchiveArticle: (article: Article) => void
 onDeleteArticle: (article: Article) => void
}) {
 const uiText = useUI()
 const locale = useLocale()
 const client=useQueryClient()
 const [open, setOpen] = useState(false)
 const selectedID=useWorkspace(state=>state.preferences?.selected_article_id)
 const [target,setTarget]=useState<{
  articleID: string
  imageID?: string
  inChat?: boolean
  inArticleList?: boolean
  chatFind?: ChatFind
  askAI?: AskAITarget
  highlight?: HighlightTarget
  existingHighlights?: ExistingHighlightsTarget
  range?: Range
  find?: ReaderFindTarget
  text: ReturnType<typeof captureTextTarget> | null
 }>({articleID:'',text:null})
 const findAfterClose = useRef<ReaderFindTarget>(null)
 const chatFindAfterClose = useRef<ChatFind | undefined>(undefined)
 const askAIAfterClose = useRef<AskAITarget | null>(null)
 const highlightAfterClose = useRef<{ mode: 'highlight' | 'annotate'; target: HighlightTarget } | { mode: 'edit' | 'remove'; target: ExistingHighlightsTarget } | null>(null)
 const imageID = target.imageID
 const field = target.text?.field
 const hasSelection = Boolean(target.text?.text)
 const readOnly = Boolean(field?.readOnly || field?.disabled)
 const targetMatches=target.articleID===selectedID
 const targetArticle = open && target.articleID ? findCachedArticle(client, target.articleID) : undefined
 useEffect(()=>{const block=(event:MouseEvent)=>event.preventDefault();document.addEventListener('contextmenu',block);return()=>document.removeEventListener('contextmenu',block)},[])
 const textItem=(action:TextAction,disabled=false)=><ContextMenuItem key={action} disabled={disabled} aria-keyshortcuts={textShortcut(action,native.isMac()).keys} onSelect={()=>{if(target.text)void editText(action,target.text)}}><TextActionPresentation action={action}/></ContextMenuItem>
 const commands=(ids:CommandID[],article=false)=>ids.map(id=><ContextMenuItem key={id} aria-keyshortcuts={commandShortcut(id,native.isMac(),!article||targetMatches)?.keys} onSelect={()=>runCommand(id,client,article?target.articleID:undefined)}><CommandPresentation id={id} articleTargetMatches={!article||targetMatches}/></ContextMenuItem>)

 const copyArticleLink = (url: string) => {
  void native.copy(url)
   .then(() => { void notify(uiText('popupMenu_linkCopied')) })
   .catch(() => { void notify(uiText('popupMenu_linkFailed'), undefined, true) })
 }

 const groups: ReactNode[] = []
 if (imageID) {
  groups.push(
   <ContextMenuGroup key="image" aria-label={uiText('shell_image')}>
    <ContextMenuItem onSelect={() => { void copyReaderImage(imageID) }}><Copy />{uiText('reader_copyImage')}</ContextMenuItem>
   </ContextMenuGroup>
  )
 }
 if (target.highlight || target.existingHighlights) {
  groups.push(
   <ContextMenuGroup key="highlights" aria-label={uiText('popupMenu_highlights')}>
    {target.highlight && <>
     <ContextMenuItem onSelect={() => { highlightAfterClose.current = { mode: 'highlight', target: target.highlight! } }}><Highlighter />{uiText('common_highlight')}</ContextMenuItem>
     <ContextMenuItem onSelect={() => { highlightAfterClose.current = { mode: 'annotate', target: target.highlight! } }}><MessageSquarePlus />{uiText('note_add')}</ContextMenuItem>
    </>}
    {target.existingHighlights && <>
     <ContextMenuItem onSelect={() => { highlightAfterClose.current = { mode: 'edit', target: target.existingHighlights! } }}><Pencil />{target.existingHighlights.hits.length > 1 ? uiText('popupMenu_edit', { n: target.existingHighlights.hits.length.toLocaleString(locale) }) : uiText('note_edit')}</ContextMenuItem>
     <ContextMenuItem variant="destructive" onSelect={() => { highlightAfterClose.current = { mode: 'remove', target: target.existingHighlights! } }}><Eraser />{target.existingHighlights.hits.length > 1 ? uiText('popupMenu_remove', { n: target.existingHighlights.hits.length.toLocaleString(locale) }) : uiText('note_clear')}</ContextMenuItem>
    </>}
   </ContextMenuGroup>
  )
 }
 if (target.askAI) {
  groups.push(
   <ContextMenuGroup key="ai" aria-label="AI">
    <ContextMenuItem onSelect={() => { askAIAfterClose.current = target.askAI ?? null }}><Sparkles />{uiText('note_ask')}</ContextMenuItem>
   </ContextMenuGroup>
  )
 }
 if (field || hasSelection) {
  groups.push(
   <ContextMenuGroup key="text" aria-label={uiText('menu_text')}>
    {field && textItem('cut', !hasSelection || readOnly)}
    {textItem('copy', !hasSelection)}
    {field && <>{textItem('paste', readOnly)}{textItem('selectAll')}</>}
   </ContextMenuGroup>
  )
 }
 if (target.chatFind !== undefined) {
  groups.push(
   <ContextMenuGroup key="chat-find" aria-label={uiText('popupMenu_find')}>
    <ContextMenuItem aria-keyshortcuts={readerFindShortcut(native.isMac()).keys}
     onSelect={() => { chatFindAfterClose.current = target.chatFind }}><ReaderFindPresentation /></ContextMenuItem>
   </ContextMenuGroup>
  )
 }
 if (target.articleID) {
  groups.push(
   <ContextMenuGroup key="article" aria-label={uiText('list_actions')}>
    {target.find && <ContextMenuItem aria-keyshortcuts={readerFindShortcut(native.isMac()).keys}
     onSelect={() => { findAfterClose.current = target.find ?? null }}><ReaderFindPresentation /></ContextMenuItem>}
    {commands(['favorite', 'read', 'open-original'], true)}
    {targetArticle?.url && (
     <ContextMenuItem onSelect={() => copyArticleLink(targetArticle.url!)}>
      <AnimatedGlyph icon={Link2} meaning="copy" />{uiText('popupMenu_copyLink')}
     </ContextMenuItem>
    )}
   </ContextMenuGroup>
  )
  if (targetArticle) {
   groups.push(
    <ContextMenuGroup key="article-danger" aria-label={uiText('list_actions')}>
     <ContextMenuItem onSelect={() => onArchiveArticle(targetArticle)}><AnimatedGlyph icon={Archive} meaning="archive" />{uiText('tools_archive')}</ContextMenuItem>
     <ContextMenuItem variant="destructive" onSelect={() => onDeleteArticle(targetArticle)}><AnimatedGlyph icon={Trash2} meaning="delete" />{uiText('tools_delete')}</ContextMenuItem>
    </ContextMenuGroup>
   )
  }
 }
 if (target.inArticleList) {
  groups.push(
   <ContextMenuGroup key="layout" aria-label={uiText('list_layout')}>
    {commands(['search', 'list', 'masonry', 'sidebar'])}
   </ContextMenuGroup>
  )
  groups.push(
   <ContextMenuGroup key="app" aria-label={uiText('popupMenu_app')}>
    {commands(['settings'])}
   </ContextMenuGroup>
  )
 }

 return <ContextMenu onOpenChange={next => {
  setOpen(next)
  if (!next) setTarget(current => current.range ? { ...current, range: undefined } : current)
 }}><ContextMenuTrigger asChild><div className="application-root" onContextMenu={event=>{
  const element=event.target instanceof Element?event.target:null
  if (element?.closest('[data-reader-image-viewer], [data-conversation-menu]')) return
  if (element?.closest(POPUP_SELECTOR)) {
   event.preventDefault()
   return
  }
  const text = captureTextTarget(event.target)
  const hasTextSelection = Boolean(text.text)
  if (text.field) {
   setTarget({ articleID: '', text })
   return
  }
  const activeRange = hasTextSelection ? selectedTextRange()?.cloneRange() : undefined
  if (element?.closest(SETTINGS_OR_DIALOG_SELECTOR)) {
   if (hasTextSelection) {
    setTarget({ articleID: '', text, range: activeRange })
   } else {
    event.preventDefault()
   }
   return
  }
  const inInlineChat = Boolean(element?.closest('[data-inline-chat]'))
  const inChat = inInlineChat || Boolean(element?.closest('.chat-workspace, .chat-sidebar'))
  if (inChat) {
   const chatTimeline = element?.closest('.chat-timeline')
   const chatSelection = chatTimeline ? readReaderSelection(chatTimeline) : ''
   const chatFind: ChatFind | undefined = chatTimeline
    ? { target: inInlineChat ? 'inline' : 'global', query: chatSelection }
    : undefined
   if (!chatFind && !hasTextSelection) {
    event.preventDefault()
    return
   }
   const askAI: AskAITarget | undefined = chatSelection.trim()
    ? { kind: 'chat', inline: inInlineChat, text: chatSelection.trim() }
    : undefined
   setTarget({ articleID: '', inChat: true, text, askAI, chatFind, range: activeRange })
   return
  }
  const reader = element?.closest<HTMLElement>('.reader-pane[data-article-id]')
  const readerID = reader?.dataset.articleId
  const articleID = element?.closest<HTMLElement>('[data-article-id]')?.dataset.articleId ?? ''
  if (articleID) {
   const imageID = element instanceof HTMLImageElement && !element.hidden && element.closest('.reader-prose[data-images=allowed]')
    ? readerImageID(element) : undefined
   const readerSelection = readerID ? readReaderSelection(reader?.querySelector('.reader-content')) : ''
   let askAI: AskAITarget | undefined
   let highlight: HighlightTarget | undefined
   let existingHighlights: ExistingHighlightsTarget | undefined
   if (readerID) {
    const pointHits = hitTestReaderHighlights(readerID, event.clientX, event.clientY)
    const rangeHits = activeRange ? findOverlappingReaderHighlights(readerID, activeRange) : []
    const mergedHits: HighlightHitSummary[] = []
    const seenHit = new Set<string>()
    for (const hit of [...pointHits, ...rangeHits]) {
     if (seenHit.has(hit.id)) continue
     seenHit.add(hit.id)
     mergedHits.push(hit)
    }
    if (mergedHits.length > 0) {
     existingHighlights = { articleID: readerID, hits: mergedHits }
    }
   }
   if (readerID && readerSelection.trim()) {
    askAI = {
     kind: 'reader',
     articleID: readerID,
     title: reader?.querySelector('h1')?.textContent?.trim() || uiText('shell_current'),
     text: readerSelection.trim(),
    }
    const readerHtml = reader?.querySelector<HTMLElement>('.reader-html')
    if (readerHtml && activeRange) {
     const anchor = captureSelectionAnchor(activeRange, readerHtml)
     if (anchor) {
      const r = activeRange.getBoundingClientRect()
      highlight = {
       articleID: readerID,
       anchor,
       anchorRect: { left: r.left, top: r.top, right: r.right, bottom: r.bottom },
      }
     }
    }
   }
   setTarget({
    articleID,
    imageID,
    text,
    askAI,
    highlight,
    existingHighlights,
    find: readerID ? { articleID: readerID, selection: readerSelection } : undefined,
    range: activeRange,
   })
   return
  }
  const inArticleList = Boolean(element?.closest('.article-pane'))
  if (inArticleList) {
   setTarget({ articleID: '', inArticleList: true, text, range: activeRange })
   return
  }
  if (hasTextSelection) {
   setTarget({ articleID: '', text, range: activeRange })
   return
  }
  event.preventDefault()
 }}>{children}</div></ContextMenuTrigger>{open && target.text && <FieldSelection target={target.text} />}
 <TextSelection menuRange={open ? target.range : undefined} />
 <ContextMenuContent className="action-menu global-context-menu" aria-label={target.inChat ? uiText('popupMenu_ai') : uiText('popupMenu_reader')} onCloseAutoFocus={event=>{
  const ask = askAIAfterClose.current
  askAIAfterClose.current = null
  const hl = highlightAfterClose.current
  highlightAfterClose.current = null
  const find = findAfterClose.current
  findAfterClose.current = null
  const chatFind = chatFindAfterClose.current
  chatFindAfterClose.current = undefined
  if (hl) {
   event.preventDefault()
   if ('hits' in hl.target) {
    const highlightIds = hl.target.hits.map(item => item.id)
    if (hl.mode === 'edit') {
     requestReaderHighlightAction({
      articleId: hl.target.articleID,
      mode: 'edit',
      highlightIds,
      anchorRect: hl.target.hits[0].anchorRect,
     })
    } else {
     requestReaderHighlightAction({
      articleId: hl.target.articleID,
      mode: 'remove',
      highlightIds,
     })
    }
   } else if (hl.mode === 'highlight' || hl.mode === 'annotate') {
    requestReaderHighlightAction({
     articleId: hl.target.articleID,
     mode: hl.mode,
     anchor: hl.target.anchor,
     anchorRect: hl.target.anchorRect,
    })
   }
  } else if (ask) {
   event.preventDefault()
   if (ask.kind === 'reader') {
    sendQuoteToChat(ask.text, { target: 'inline', context: { kind: 'article', id: ask.articleID, label: ask.title } })
   } else if (ask.inline) {
    const currentInline = useChatTarget.getState().inlineContext
    if (currentInline) sendQuoteToChat(ask.text, { target: 'inline', context: currentInline })
    else sendQuoteToChat(ask.text, { target: 'global' })
   } else {
    sendQuoteToChat(ask.text, { target: 'global' })
   }
  } else if (find) {
   event.preventDefault()
   requestReaderFind(find.articleID, find.selection)
  } else if (chatFind) {
   event.preventDefault()
   requestChatFind(chatFind.target, chatFind.query)
  } else if (field?.isConnected) {
   event.preventDefault()
   field.focus({preventScroll:true})
  }
 }}>
  {groups.flatMap((group, idx) => idx > 0 ? [<ContextMenuSeparator key={`sep-${idx}`} />, group] : [group])}
 </ContextMenuContent></ContextMenu>
}
