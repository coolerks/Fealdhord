import { useUI } from '@/i18n'
import { useIsPresent } from 'motion/react'
import { toggleInlineChat, useChatTarget, useContextAIStatus } from '@/features/chat/chat-scope'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { BookOpen,CalendarDays,ChevronLeft } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent } from '@/components/ui/tabs'
import { FeedIcon } from '@/features/feeds/FeedIcon'
import { useCallback,useEffect,useEffectEvent,useLayoutEffect,useRef,useState } from 'react'
import type { RefObject } from 'react'
import type { Article } from '@/lib/library'
import type { Preferences } from '@/lib/preferences'
import { readerAPI } from '@/lib/reader-api'
import { readerImageID } from '@/lib/reader-image'
import { readReaderSelection } from '@/lib/reader-find'
import { SemanticButton } from '@/components/semantic-button'
import { Empty,EmptyHeader,EmptyMedia,EmptyTitle } from '@/components/ui/empty'
import { useWorkspace } from '@/stores/workspace'
import { useReaderContent } from './use-reader-content'
import { useReadingTracker } from './use-reading-tracker'
import { readerFontStyle, resolveExportFontFamily } from './reader-font'
import { useReaderScrollSelection } from './use-reader-scroll-selection'
import { useArticleTranslation } from './use-article-translation'
import { useArticleSummary } from './use-article-summary'
import { ReaderSummary } from './ReaderSummary'
import { ReaderToolbarActions } from './ReaderToolbarActions'
import { readerViews } from './toolbar-actions'
import type { ArticleView } from './toolbar-actions'
import { ReaderImageViewer } from './ReaderImageViewer'
import type { ReaderImage } from './ReaderImageViewer'
import { ReaderOutline } from './ReaderOutline'
import { ReaderFindBar, ReaderSearchPulseOverlay } from './ReaderFindBar'
import { ReaderHighlights } from './ReaderHighlights'
import { ExportDialog } from '@/components/ExportDialog'
import type { ExportArticlePayload } from '@/components/ExportDialog'
import { applyCustomCopyEvent, normalizeCopyFormat, registerReaderExportResources } from '@/lib/copy-export'
import { ArticleHTML } from './ArticleHTML'
import { readingBlock } from './reading-block'
import { EASE_STANDARD_CSS, readMotionMode } from '@/lib/motion-tokens'
import './reader-prose.css'

type ReaderProps={feedIcon?:string;feedReaderOpenMode?:string;feedAutoTranslateMode?:string;article?:Article;preferences:Preferences;overlay:boolean;navDirection?:-1|0|1;trackingEnabled?:boolean;onClose:()=>void;onFavorite:(id:string)=>void;onRead:(id:string)=>void;onShare?:(article:Article,trigger:HTMLButtonElement)=>void;onArchive?:(article:Article)=>void;onDelete?:(article:Article)=>void;onAnchor:(key:string,anchor:{article_id:string;offset:number})=>void}
function resolveReaderOpenMode(feedReaderOpenMode: string | undefined, globalMode: string): 'feed' | 'full' {
 if (feedReaderOpenMode === 'full' || feedReaderOpenMode === 'feed') return feedReaderOpenMode
 return globalMode === 'full' ? 'full' : 'feed'
}
export function Reader(props:ReaderProps){
 const markedRef=useRef('')
 const readerRoot = useRef<HTMLElement>(null)
 const assignReaderRoot = useCallback((root: HTMLElement | null) => { readerRoot.current = root }, [])
 const present = useIsPresent()
 useReadingTracker(props.article?.id, readerRoot, present && props.trackingEnabled !== false)
 const effectiveOpenMode = resolveReaderOpenMode(props.feedReaderOpenMode, props.preferences.reader_open_mode)
 return <ReaderPane key={`${props.article?.id}:${props.article?.revision ?? 0}:${effectiveOpenMode}`} {...props} effectiveOpenMode={effectiveOpenMode} markedRef={markedRef} assignReaderRoot={assignReaderRoot}/>
}

export function ReaderEmpty() {
 const t = useUI()
 return <Empty className="reader-empty"><EmptyHeader><EmptyMedia variant="icon"><AnimatedGlyph icon={BookOpen} meaning="book"/></EmptyMedia><EmptyTitle>{t('reader_choose')}</EmptyTitle></EmptyHeader></Empty>
}

function ReaderPane({feedIcon,feedAutoTranslateMode,article,preferences,effectiveOpenMode,overlay,navDirection=0,onClose,onFavorite,onRead,onShare,onArchive,onDelete,onAnchor,markedRef,assignReaderRoot}:ReaderProps&{effectiveOpenMode:'feed'|'full';markedRef:RefObject<string>;assignReaderRoot:(root:HTMLElement|null)=>void}){
 const content=useRef<HTMLDivElement>(null),articleEl=useRef<HTMLElement>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null),pending=useRef<number|null>(null),save=useRef(onAnchor),title=useRef<HTMLHeadingElement>(null)
 const t = useUI()
 const showSettings = useWorkspace(state => state.showSettings)
 const findRequest = useWorkspace(state => state.readerFindRequest?.articleID === article?.id ? state.readerFindRequest : null)
 const [dismissedFindRequest, setDismissedFindRequest] = useState<typeof findRequest>(null)
 const activeFindRequest = findRequest && findRequest !== dismissedFindRequest ? findRequest : null
 const dismissActiveFind = useCallback(() => {
  setDismissedFindRequest(findRequest)
  if (findRequest && useWorkspace.getState().readerFindRequest === findRequest) {
   useWorkspace.setState({ readerFindRequest: null })
  }
 }, [findRequest])
 const articleID=article?.id
 const publicationDate=article?.publishedAt.slice(0,10)
 const body=useReaderContent(article,preferences)
 const prose = useRef<HTMLDivElement>(null)
 const wasLoadingRef = useRef(false)
 const resourceURLs = body.query.data?.resource_urls
 useLayoutEffect(() => {
  if (prose.current && resourceURLs) return registerReaderExportResources(prose.current, resourceURLs)
 }, [body.html, resourceURLs])
 // 上一篇 / 下一篇切换时的正文方向性位移与淡入（工具栏静止）
 useLayoutEffect(() => {
  if (!navDirection) return
  const el = articleEl.current
  const motionMode = readMotionMode()
  if (!el?.animate || motionMode === 'off') return
  const offset = motionMode === 'full' ? navDirection * 12 : 0
  const anim = el.animate(
   [
    { opacity: 0, ...(offset ? { translate: `0 ${offset}px` } : {}) },
    { opacity: 1, ...(offset ? { translate: '0 0' } : {}) },
   ],
   { duration: motionMode === 'subtle' ? 100 : 160, easing: EASE_STANDARD_CSS },
  )
  return () => anim.cancel()
 }, [navDirection])
 const readStartBlock = useCallback(() => readingBlock(prose.current, content.current)?.dataset.trBlock, [])
 const imagesAllowed = preferences.remote_images !== 'never'
 const [showToolbarTitle,setShowToolbarTitle]=useState(false)
 const [exportArticle, setExportArticle] = useState<ExportArticlePayload | null>(null)
 const [view,setView]=useState<ArticleView>(effectiveOpenMode==='full'?'reader':'feed')
 useReaderScrollSelection(content, view)
 const [gallery, setGallery] = useState<{ images: ReaderImage[]; index: number; html: string; origin: DOMRectReadOnly }>()
 const hasContent=Boolean(body.text.trim()||body.html)
 const translation = useArticleTranslation({
  articleID,
  articleRevision: article?.revision,
  sourceMode: body.mode,
  sourceVersion: body.query.data?.source_version,
  readStartBlock,
  hasContent,
  extracting: body.extracting,
  autoReady: view === body.mode || Boolean(body.error),
  defaultDisplay: preferences.reader_translation_display,
  feedAutoTranslateMode,
 })
 const [manualSummary, setManualSummary] = useState(false)
 const [collapsedSummaryVersion, setCollapsedSummaryVersion] = useState<string>()
 const summaryDetail = body.query.data
 const feedOnly = Boolean(summaryDetail?.has_full_feed_body && !summaryDetail.has_original)
 const canUseSummaryBody = view === 'reader' && !body.extracting &&
  (body.mode === 'reader' || feedOnly || Boolean(body.error && summaryDetail?.has_full_feed_body))
 const summaryVersion = canUseSummaryBody ? summaryDetail?.source_version : undefined
 const summary = useArticleSummary(articleID, body.mode, summaryVersion)
 const shouldGenerateSummary = manualSummary && Boolean(summaryVersion)
 const generateManualSummary = useEffectEvent(() => {
  setManualSummary(false)
  void summary.generate()
 })
 useEffect(() => {
  if (!shouldGenerateSummary) return
  let current = true
  queueMicrotask(() => { if (current) generateManualSummary() })
  return () => { current = false }
 }, [shouldGenerateSummary])
 const translatedTitle = translation.record?.translatedTitle || ''
 const headingTitle = translation.effectiveDisplayMode === 'translated' && translatedTitle ? translatedTitle : (article?.title ?? '')
 const subTranslatedTitle = translation.effectiveDisplayMode === 'bilingual' && translatedTitle && translatedTitle !== article?.title ? translatedTitle : ''
 const viewing = imagesAllowed && gallery?.html === body.html ? gallery : undefined
 if (gallery && !viewing) setGallery(undefined)
 function changeView(next:string){
  setGallery(undefined)
  if(next==='feed'){setManualSummary(false);body.leave();setView('feed')}
  else if(next==='reader')setView('reader')
 }
 function requestSummary() {
  if (summaryVersion) {
   void summary.generate()
  } else {
   setManualSummary(true)
   if (view === 'feed') changeView('reader')
   else if (body.error) void body.extract()
  }
 }
 const started=useRef(false)
 const enterReader=useEffectEvent(()=>body.enter())
 const ready=Boolean(article?.contentText)||!body.query.isPending
 useEffect(()=>{
  if(view!=='reader'){started.current=false;return}
  if(!articleID||!ready||started.current||feedOnly)return
  let current=true
  queueMicrotask(()=>{
   if(!current||started.current)return
   started.current=true
   enterReader()
  })
  return ()=>{current=false}
 },[articleID,view,ready,feedOnly])
 const toggleReader=useEffectEvent(()=>changeView(view==='reader'?'feed':'reader'))
 const modeRequest=useWorkspace(state=>state.readerModeRequestID)
 useEffect(()=>{
  let current=true
  queueMicrotask(()=>{
   if(current&&articleID&&modeRequest===articleID&&useWorkspace.getState().readerModeRequestID===articleID){useWorkspace.setState({readerModeRequestID:null});toggleReader()}
  })
  return ()=>{current=false}
 },[articleID,modeRequest])
 useEffect(()=>{
  const root=content.current, heading=title.current
  if(!root||!heading||typeof IntersectionObserver==='undefined')return
  const observer=new IntersectionObserver(([entry])=>{
   if(entry?.rootBounds)setShowToolbarTitle(!entry.isIntersecting && entry.boundingClientRect.bottom<=entry.rootBounds.top)
  },{root})
  observer.observe(heading)
  return ()=>observer.disconnect()
 },[articleID,view])
 const loading=body.extracting||(body.query.isFetching&&!hasContent)
 useLayoutEffect(() => {
  if (loading) {
   wasLoadingRef.current = true
   if (prose.current) delete prose.current.dataset.revealed
   return
  }
  if (wasLoadingRef.current && prose.current) {
   wasLoadingRef.current = false
   prose.current.dataset.revealed = 'true'
  }
 }, [loading])
 useLayoutEffect(()=>{save.current=onAnchor},[onAnchor])
 useLayoutEffect(()=>{
  if(!content.current||!articleID)return
  content.current.scrollTop=loading ? 0 : pending.current ?? useWorkspace.getState().preferences?.scroll_anchors?.[`reader|${articleID}`]?.offset ?? 0
 },[articleID,body.mode,view,hasContent,loading])
 useEffect(()=>{if(overlay&&articleID)title.current?.focus({preventScroll:true})},[articleID,overlay])
 useEffect(()=>{
  if(articleID&&preferences.reader_auto_read&&!article?.isRead&&hasContent&&!loading&&!body.query.isError&&markedRef.current!==articleID){markedRef.current=articleID;onRead(articleID)}
 },[articleID,preferences.reader_auto_read,article?.isRead,hasContent,loading,body.query.isError,onRead,markedRef])
 useLayoutEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);if(articleID&&pending.current!==null)save.current(`reader|${articleID}`,{article_id:articleID,offset:pending.current});pending.current=null},[articleID])
 function openLink(resourceID=''){
  if(articleID)void readerAPI.open(articleID,resourceID).catch(error=>useWorkspace.setState({commandError:error instanceof Error?error.message:t('reader_openError')}))
 }
 function viewImage(target: HTMLImageElement) {
  if (!imagesAllowed || !readerImageID(target) || target.hidden) return false
  const images = Array.from(prose.current?.querySelectorAll<HTMLImageElement>('img:not([hidden])') ?? []).flatMap(element => {
   const id = readerImageID(element)
   return id ? [{ id, src: `/media/inline/${id}`, alt: element.alt, element }] : []
  })
  const index = images.findIndex(image => image.element === target)
  if (index === -1) return false
  setGallery({ images, index, html: body.html, origin: target.getBoundingClientRect() })
  return true
 }
 const aiStatus = useContextAIStatus('article', articleID ?? '')
 useEffect(() => {
  useChatTarget.setState({ readerGalleryOpen: Boolean(viewing) })
  return () => {
   if (useChatTarget.getState().readerGalleryOpen) useChatTarget.setState({ readerGalleryOpen: false })
  }
 }, [viewing])
 function closeGallery() {
  const target = viewing?.images[viewing.index]?.element
  setGallery(undefined)
  requestAnimationFrame(() => target?.focus({ preventScroll: true }))
 }
 const findContentKey = `${articleID}:${view}:${body.html.length}:${translation.effectiveDisplayMode}:${translation.record?.updatedAt ?? 0}:${summary.result?.text?.length ?? 0}`
 return <aside ref={assignReaderRoot} className="reader-pane" aria-label={t('reader_pane')} data-article-id={articleID}>
  <Tabs className="reader-tabs gap-0" value={view} onValueChange={changeView} activationMode="manual">
  {article && <header className="workspace-toolbar reader-toolbar" inert={Boolean(viewing)} aria-hidden={viewing ? true : undefined}>
   <div className="toolbar-start"><SemanticButton icon={ChevronLeft} meaning="chevron-left" label={overlay?t('reader_back'):t('list_collapse')} onClick={onClose}/>
    {article && <span className="reader-toolbar-title" data-visible={showToolbarTitle} title={headingTitle} aria-hidden="true">{headingTitle}</span>}
   </div>
   <ReaderToolbarActions articleID={article.id} pinned={preferences.reader_toolbar_pinned} view={view} onViewChange={changeView}
     isFavorite={article.isFavorite} isRead={article.isRead} extracting={body.extracting} hasOriginal={Boolean(article.url || body.query.data?.has_original)}
     translation={{
      displayMode: translation.displayMode,
      targetLang: translation.targetLang,
      hasTranslation: translation.hasTranslation,
      bodyStatus: translation.bodyStatus,
      error: translation.error,
      translatedBlocks: translation.record?.translatedBlocks ?? 0,
      totalBlocks: translation.record?.totalBlocks ?? 0,
      onLocateUntranslated: () => {
       const viewport = content.current
       const untranslated = Array.from(prose.current?.querySelectorAll<HTMLElement>('[data-tr-block]') ?? [])
        .find(block => block.dataset.trBlock && !translation.blocksMap[block.dataset.trBlock])
       if (!viewport || !untranslated) return
       const rect = untranslated.getBoundingClientRect()
       const inset = Math.max(0, (viewport.clientHeight - rect.height) / 2)
       const top = viewport.scrollTop + rect.top - viewport.getBoundingClientRect().top - viewport.clientTop - inset
       const maxTop = Math.max(0, viewport.scrollHeight - viewport.clientHeight)
       viewport.scrollTop = Math.max(0, Math.min(top, maxTop))
      },
      onSettings: translation.errorCode === 'ConfigurationError'
       ? () => showSettings(translation.usingAIModel ? 'ai' : 'translation')
       : !translation.usingAIModel && ['AuthenticationError', 'CredentialError', 'CredentialRequired', 'InvalidEndpoint'].includes(translation.errorCode)
        ? () => showSettings('translation') : undefined,
      canTranslate: translation.canTranslate,
      translating: translation.translating,
      onDisplayModeChange: translation.setDisplayMode,
      onTargetLangChange: translation.setTargetLang,
      onTranslate: force => { void translation.translate(force) },
      onCancel: translation.cancel,
     }}
     summary={{
      pending: summary.pending,
      resolved: summary.result?.status === 'generated' || summary.result?.status === 'skipped',
      disabled: body.extracting || (!article.url && !summaryDetail?.has_cached && !summaryDetail?.has_full_feed_body && !summaryVersion),
      onGenerate: requestSummary,
      onCancel: summary.cancel,
     }}
     onRefresh={() => { setGallery(undefined); started.current = true; setView('reader'); void body.extract() }}
     onFavorite={() => onFavorite(article.id)} onRead={() => onRead(article.id)} onOriginal={() => openLink()}
     onShare={onShare && (trigger => onShare(article, trigger))}
     onExport={() => setExportArticle({
      kind: 'article',
      title: headingTitle,
      feedTitle: article.feedTitle,
      url: article.url,
      publishedAt: article.publishedAt,
      html: prose.current?.querySelector('.reader-html')?.innerHTML || body.html,
      text: body.text,
      fontFamily: resolveExportFontFamily(preferences.reader_font_family,
       prose.current ? getComputedStyle(prose.current).fontFamily : undefined),
      resourceURLs: resourceURLs ?? {},
     })}
     onArchive={onArchive && (() => onArchive(article))}
     onDelete={onDelete && (() => onDelete(article))}
     readSelection={() => readReaderSelection(content.current)}
     aiStatus={aiStatus}
     onAI={selection => toggleInlineChat({ kind: 'article', id: article.id, label: article.title }, Array.from(selection).slice(0, 6000).join(''))} />
  </header>}
  {article?<TabsContent value={view} asChild {...(!preferences.reader_toolbar_pinned.includes('view') && {
   'aria-labelledby': undefined, 'aria-label': readerViews.find(mode => mode.value === view)?.label,
  })}><div className="reader-stage" inert={Boolean(viewing)} aria-hidden={viewing ? true : undefined}>
   {!loading && <ReaderOutline mode={preferences.reader_outline} html={body.html} translationKey={`${translation.effectiveDisplayMode}:${translation.targetLang}:${translation.record?.updatedAt ?? 0}`} prose={prose} viewport={content} inert={Boolean(viewing)} />}
   <ReaderFindBar
    open={Boolean(activeFindRequest) && activeFindRequest?.mode !== 'pulse' && !viewing}
    request={activeFindRequest?.mode === 'pulse' ? null : activeFindRequest}
    containerRef={articleEl}
    viewportRef={content}
    contentKey={findContentKey}
    onClose={() => {
     dismissActiveFind()
     title.current?.focus({ preventScroll: true })
    }}
   />
   <div ref={content} className="reader-content" onScroll={event=>{
   if(!articleID||!hasContent||loading)return
   const offset=event.currentTarget.scrollTop;pending.current=offset;if(timer.current)clearTimeout(timer.current)
   timer.current=setTimeout(()=>{pending.current=null;save.current(`reader|${articleID}`,{article_id:articleID,offset})},180)
  }}>
   <ReaderSearchPulseOverlay
    request={viewing ? null : activeFindRequest}
    loading={loading}
    containerRef={articleEl}
    viewportRef={content}
    contentKey={`${articleID}:${view}:${body.html.length}:${translation.effectiveDisplayMode}:${translation.record?.updatedAt ?? 0}`}
    onDone={dismissActiveFind}
   />
   <article ref={articleEl} style={{maxWidth:preferences.reader_width,fontSize:preferences.reader_font_size,lineHeight:preferences.reader_line_height,...readerFontStyle(preferences.reader_font_family)}}><p className="reader-byline">
    <span><FeedIcon data={preferences.remote_images==='never' ? undefined : feedIcon}/>{article.feedTitle}</span>
    {publicationDate && <time dateTime={publicationDate}><CalendarDays aria-hidden="true"/>{publicationDate}</time>}
   </p><h1 ref={title} tabIndex={-1}>{headingTitle}</h1>
   {subTranslatedTitle && <p className="reader-translated-title">{subTranslatedTitle}</p>}
   {(body.extracting||body.error)&&<div className="reader-operation" data-tone={body.extracting ? 'info' : 'warning'} role="status">
    {body.extracting ? <>
     <span className="min-w-0 flex-1">{t('reader_extracting')}</span>
     <Button variant="ghost" size="sm" onClick={body.cancel}>{t('reader_cancelExtract')}</Button>
    </> : <>
     <AnimatedGlyph meaning="badge-alert" className="reader-operation-icon" />
     <p role="alert" className="min-w-0 flex-1 m-0">{body.error}</p>
    </>}
   </div>}
   {!body.extracting && (translation.translating || (translation.error && translation.bodyStatus !== 'partial')) && (
    <div className="reader-operation" data-tone={translation.translating ? 'info' : 'warning'} role="status">
     {translation.translating ? <>
      <span className="min-w-0 flex-1">{translation.record?.translatedBlocks ? t('reader_progress', { done: String(translation.record.translatedBlocks), total: String(translation.record.totalBlocks) }) : t('reader_loading')}</span>
      <Button variant="ghost" size="sm" onClick={translation.cancel}>{t('reader_cancelTranslate')}</Button>
     </> : <>
      <AnimatedGlyph meaning="badge-alert" className="reader-operation-icon" />
      <p role="alert" className="min-w-0 flex-1 m-0">
       {translation.error}
      </p>
      <div className="flex shrink-0 items-center gap-1.5">
       {translation.errorCode === 'ConfigurationError' && translation.usingAIModel &&
        <Button variant="outline" size="sm" onClick={() => showSettings('ai')}>{t('reader_configure')}</Button>}
       {(translation.errorCode === 'ConfigurationError' || (!translation.usingAIModel &&
         ['AuthenticationError', 'CredentialError', 'CredentialRequired', 'InvalidEndpoint'].includes(translation.errorCode))) &&
        <Button variant="ghost" size="sm" onClick={() => showSettings('translation')}>{t('reader_settings')}</Button>
       }
       <Button variant="ghost" size="sm" onClick={() => { void translation.translate(false) }}>{t('reader_retry')}</Button>
      </div>
     </>}
    </div>
   )}
   <ReaderSummary
    pending={summary.pending}
    error={summary.error}
    needsModel={summary.needsModel}
    text={summaryVersion && summary.result?.status === 'generated' ? summary.result.text : undefined}
    collapsed={Boolean(summaryVersion && collapsedSummaryVersion === summaryVersion)}
    onToggle={() => setCollapsedSummaryVersion(collapsedSummaryVersion === summaryVersion ? undefined : summaryVersion)}
    onCancel={summary.cancel}
    onRetry={requestSummary}
    onConfigureModel={() => showSettings('ai')}
   />
   <div ref={prose} className="reader-prose" aria-busy={loading || undefined} data-images={imagesAllowed?'allowed':'blocked'} onCopy={event => applyCustomCopyEvent(event.nativeEvent, normalizeCopyFormat(preferences.article_copy_format))} onClick={event=>{
    if(!(event.target instanceof Element))return
    if(event.target instanceof HTMLImageElement && viewImage(event.target)){event.preventDefault();return}
    const link=event.target.closest<HTMLAnchorElement>('a[data-reader-link]')
    if(link&&event.currentTarget.contains(link)){event.preventDefault();openLink(link.dataset.readerLink)}
   }} onKeyDown={event=>{
    if ((event.key === 'Enter' || event.key === ' ') && event.target instanceof HTMLImageElement && viewImage(event.target)) {
     event.preventDefault()
     event.stopPropagation()
    }
   }} onErrorCapture={event=>{if(event.target instanceof HTMLImageElement)event.target.hidden=true}}>
    {loading ? (
     <div className="reader-body-skeleton space-y-[1.25em]" aria-hidden="true">
      <div className="space-y-[0.65em]">
       <Skeleton className="h-[0.8em] w-full" />
       <Skeleton className="h-[0.8em] w-full" />
       <Skeleton className="h-[0.8em] w-3/4" />
      </div>
      <div className="space-y-[0.65em]">
       <Skeleton className="h-[0.8em] w-full" />
       <Skeleton className="h-[0.8em] w-11/12" />
       <Skeleton className="h-[0.8em] w-2/3" />
      </div>
     </div>
    ) : body.query.isError&&!hasContent?<div role="alert">{t('reader_error')}<Button variant="ghost" onClick={()=>{void body.query.refetch()}}>{t('reader_retry')}</Button></div>:body.html?<ArticleHTML viewport={content} html={body.html} imagesAllowed={imagesAllowed} theme={preferences.reader_code_theme} translationBlocks={translation.blocksMap} translationMode={translation.effectiveDisplayMode} />:body.text.split(/\n\n+/).map((paragraph,index)=><p key={index}>{paragraph}</p>)}
    {!loading && body.html && <ReaderHighlights
      articleId={article.id}
      articleTitle={article.title}
      contentVersion={summaryVersion || String(article.revision)}
      targetLang={translation.targetLang}
      translationMode={translation.effectiveDisplayMode}
      containerRef={prose}
      htmlKey={`${body.html.length}:${translation.effectiveDisplayMode}:${translation.targetLang}:${translation.record?.updatedAt ?? 0}`}
    />}
   </div></article></div>
   </div></TabsContent>:<ReaderEmpty />}
  {viewing && <ReaderImageViewer images={viewing.images} initialIndex={viewing.index} origin={viewing.origin} readingViewport={content}
   wheelMode={preferences.reader_image_wheel} backdropClose={preferences.reader_image_backdrop_close} onClose={closeGallery} />}
  {article && <ExportDialog payload={exportArticle} onClose={() => setExportArticle(null)} />}
  </Tabs>
 </aside>
}
