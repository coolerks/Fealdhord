import { useUI } from '@/i18n'
import { AssessmentDialog } from '@/features/article-ai/AssessmentShortcut'
import { useRef, useState } from 'react'
import { Archive, Download, Trash2 } from 'lucide-react'
import { TabsList, TabsTrigger } from '@/components/ui/tabs'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { SemanticButton } from '@/components/semantic-button'
import { ReaderFindPresentation } from '@/components/command-presentation'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuPortal, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator,
  DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { ArticleCategories } from '@/features/categories/ArticleCategories'
import { readerFindShortcut } from '@/lib/command-presentation'
import { native } from '@/lib/native'
import { requestReaderFind } from '@/lib/reader-find'
import { defaultTranslationLanguages } from '@/lib/translation-api'
import type { TranslationDisplayMode } from '@/lib/translation-api'
import { useWorkspace } from '@/stores/workspace'
import { readerToolbarOptions, readerViews } from './toolbar-actions'
import type { ArticleView, ReaderToolbarAction } from './toolbar-actions'

export type ReaderTranslationControls = {
  displayMode: TranslationDisplayMode
  targetLang: string
  hasTranslation: boolean
  bodyStatus?: string
  error: string
  translatedBlocks: number
  totalBlocks: number
  onLocateUntranslated: () => void
  onSettings?: () => void
  canTranslate: boolean
  translating: boolean
  onDisplayModeChange: (mode: TranslationDisplayMode) => void
  onTargetLangChange: (lang: string) => void
  onTranslate: (force?: boolean) => void
  onCancel: () => void
}

type Props = {
  articleID: string
  pinned: string[]
  view: ArticleView
  isFavorite: boolean
  isRead: boolean
  extracting: boolean
  hasOriginal: boolean
  translation?: ReaderTranslationControls
  summary?: { pending: boolean; resolved: boolean; disabled: boolean; onGenerate: () => void; onCancel: () => void }
  onViewChange: (view: string) => void
  onRefresh: () => void
  onFavorite: () => void
  onRead: () => void
  onOriginal: () => void
  onShare?: (trigger: HTMLButtonElement) => void
  onExport?: () => void
  onArchive?: () => void
  onDelete?: () => void
  readSelection: () => string
  aiStatus?: 'idle' | 'running' | 'done'
  onAI: (selection: string) => void
}

const translationDisplayOptions: ReadonlyArray<{ value: TranslationDisplayMode }> = [
  { value: 'bilingual' },
  { value: 'translated' },
  { value: 'original' },
]
const languageOptions = defaultTranslationLanguages.map(({ code, label, promptName }) => ({
  value: code, label, keywords: [promptName],
}))

function TranslationMenuItems({ translation, onChooseLanguage }: {
  translation: ReaderTranslationControls
  onChooseLanguage: () => void
}) {
  const t = useUI()
  const completed = translation.bodyStatus === 'completed'
  const skipped = translation.bodyStatus === 'skipped_same_lang'
  const hasPartial = translation.bodyStatus === 'partial'
  const languageLabel = languageOptions.find(item => item.value === translation.targetLang)?.label ?? translation.targetLang
  return <>
    <DropdownMenuRadioGroup
      aria-label={t('tools_mode')}
      value={translation.displayMode}
      onValueChange={next => {
        if (next === 'bilingual' || next === 'translated' || next === 'original') {
          translation.onDisplayModeChange(next)
        }
      }}
    >
      {translationDisplayOptions.map(option => (
        <DropdownMenuRadioItem key={option.value} value={option.value}>{t(`tools_${option.value}`)}</DropdownMenuRadioItem>
      ))}
    </DropdownMenuRadioGroup>
    <DropdownMenuSeparator />
    <DropdownMenuItem onSelect={onChooseLanguage}>
      <AnimatedGlyph meaning="languages" />{t('tools_target', {language: languageLabel})}
    </DropdownMenuItem>
    <DropdownMenuSeparator />
    {hasPartial && !translation.translating && <>
      <DropdownMenuLabel className="max-w-64 whitespace-normal font-normal">
        {t('tools_progress', {done:String(translation.translatedBlocks),total:String(translation.totalBlocks)})}
        {translation.error && <div className="text-muted-foreground">{translation.error}</div>}
      </DropdownMenuLabel>
      {translation.onSettings && <DropdownMenuItem onSelect={translation.onSettings}>{t('reader_settings')}</DropdownMenuItem>}
      {translation.translatedBlocks < translation.totalBlocks &&
        <DropdownMenuItem onSelect={translation.onLocateUntranslated}>{t('tools_locate')}</DropdownMenuItem>}
    </>}
    {translation.translating ? (
      <DropdownMenuItem onSelect={translation.onCancel}>
        <AnimatedGlyph meaning="x" />{t('reader_cancelTranslate')}
      </DropdownMenuItem>
    ) : (
      <DropdownMenuItem disabled={!translation.canTranslate} onSelect={() => translation.onTranslate(completed || skipped)}>
        <AnimatedGlyph meaning="refresh" />{completed ? t('tools_repeat') : skipped ? t('tools_force') : hasPartial ? t('tools_resume') : t('tools_body')}
      </DropdownMenuItem>
    )}
  </>
}

export function ReaderToolbarActions({
  articleID, pinned, view, isFavorite, isRead, extracting, hasOriginal, translation, summary, onViewChange,
  onRefresh, onFavorite, onRead, onOriginal, onShare, onExport, onArchive, onDelete, readSelection, aiStatus = 'idle', onAI,
}: Props) {
  const aiPinned = pinned.includes('ai')
  const t = useUI()
  const [assessmentOpen, setAssessmentOpen] = useState(false)
  const [categoriesOpen, setCategoriesOpen] = useState(false)
  const [languageOpen, setLanguageOpen] = useState(false)
  const categoryTrigger = useRef<HTMLButtonElement>(null)
  const translateTrigger = useRef<HTMLButtonElement>(null)
  const moreTrigger = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef<HTMLButtonElement | null>(null)
  const selection = useRef('')
  const afterMenuClose = useRef<(() => void) | null>(null)
  const showSettings = useWorkspace(state => state.showSettings)
  const options = readerToolbarOptions.map(option => ({...option, label:t(`action_${option.value}`)}))
  const pinnedOptions = options.filter(option => pinned.includes(option.value))
  const overflowOptions = options.filter(option => !pinned.includes(option.value))
  const readLabel = isRead ? t('tools_unread') : t('list_mark')

  function openCategories(trigger: HTMLButtonElement | null) {
    returnFocus.current = trigger
    setCategoriesOpen(true)
  }

  function chooseLanguage(trigger: HTMLButtonElement | null) {
    afterMenuClose.current = () => {
      returnFocus.current = trigger
      setLanguageOpen(true)
    }
  }

  function runAfterMenuClose(event: Event, trigger: HTMLButtonElement | null) {
    const run = afterMenuClose.current
    afterMenuClose.current = null
    if (!run) return
    event.preventDefault()
    trigger?.focus()
    run()
  }

  function isDisabled(action: ReaderToolbarAction) {
    return (action === 'translate' && !translation) || (action === 'refresh' && extracting) ||
      ((action === 'original' || action === 'refresh') && !hasOriginal)
  }

  function runAction(action: ReaderToolbarAction, fromMenu = false) {
    switch (action) {
      case 'refresh': onRefresh(); break
      case 'favorite': onFavorite(); break
      case 'read': onRead(); break
      case 'original': onOriginal(); break
      case 'categories':
        if (fromMenu) afterMenuClose.current = () => openCategories(moreTrigger.current)
        else openCategories(categoryTrigger.current)
        break
      case 'ai':
        if (fromMenu) {
          const text = selection.current
          afterMenuClose.current = () => onAI(text)
        } else onAI(readSelection())
        break
    }
  }

  return <div className="toolbar-actions reader-toolbar-actions">
    <div className="reader-pinned-actions">
      {pinnedOptions.map(({ value, label, icon, meaning }) => {
        if (value === 'view') {
          return <TabsList key={value} className="toolbar-icon-tabs" aria-label={label}>
            {readerViews.map(mode => <SimpleTooltip key={mode.value} content={t(`action_${mode.value}`)}><TabsTrigger value={mode.value} aria-label={t(`action_${mode.value}`)}>
              <AnimatedGlyph icon={mode.icon} meaning={mode.meaning} />
            </TabsTrigger></SimpleTooltip>)}
          </TabsList>
        }
        if (value === 'translate' && translation) {
          const active = translation.translating || (translation.hasTranslation && translation.displayMode !== 'original')
          return <DropdownMenu key={value}>
            <DropdownMenuTrigger asChild>
              <SemanticButton ref={translateTrigger} icon={icon} meaning={meaning} label={label} active={active} aria-pressed={active} />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" onCloseAutoFocus={event => runAfterMenuClose(event, translateTrigger.current)}>
              <TranslationMenuItems translation={translation} onChooseLanguage={() => chooseLanguage(translateTrigger.current)} />
            </DropdownMenuContent>
          </DropdownMenu>
        }
        if (value === 'summary') {
          if (!summary) return null
          return <SemanticButton key={value} icon={icon} meaning={summary.pending ? 'x' : meaning}
            label={summary.pending ? t('tools_stop') : label}
            active={summary.pending}
            aria-pressed={summary.pending || undefined}
            disabled={!summary.pending && (summary.disabled || summary.resolved)}
            onClick={summary.pending ? summary.onCancel : summary.onGenerate} />
        }
        return <SemanticButton key={value} ref={value === 'categories' ? categoryTrigger : undefined} icon={icon} meaning={meaning} label={value === 'read' ? readLabel : label}
          className={value === 'ai' && aiStatus !== 'idle' ? 'ai-status-trigger' : undefined}
          data-ai-status={value === 'ai' && aiStatus !== 'idle' ? aiStatus : undefined}
          disabled={isDisabled(value)}
          active={value === 'favorite' && isFavorite} aria-pressed={value === 'favorite' ? isFavorite : undefined}
          onMouseDown={value === 'ai' ? event => { if (event.button === 0 && readSelection()) event.preventDefault() } : undefined}
          onClick={() => runAction(value)} />
      })}
    </div>
    <DropdownMenu>
      <SimpleTooltip content={t('tools_more')}>
        <DropdownMenuTrigger asChild>
          <Button ref={moreTrigger} variant="ghost" size="icon" aria-label={t('tools_more')}
            className={!aiPinned && aiStatus !== 'idle' ? 'ai-status-trigger' : undefined}
            data-ai-status={!aiPinned && aiStatus !== 'idle' ? aiStatus : undefined}
            onPointerDown={() => { selection.current = readSelection() }}
            onKeyDown={event => { if (['Enter', ' ', 'ArrowDown'].includes(event.key)) selection.current = readSelection() }}>
            <AnimatedGlyph meaning="ellipsis" />
          </Button>
        </DropdownMenuTrigger>
      </SimpleTooltip>
      <DropdownMenuContent align="end" onCloseAutoFocus={event => runAfterMenuClose(event, moreTrigger.current)}>
        <DropdownMenuGroup>
          {overflowOptions.map(({ value, icon, meaning, label }) => {
            if (value === 'view') {
              return <DropdownMenuSub key={value}>
                <DropdownMenuSubTrigger>
                  <AnimatedGlyph icon={icon} meaning={meaning} />{label}
                </DropdownMenuSubTrigger>
                <DropdownMenuPortal>
                  <DropdownMenuSubContent sideOffset={4}>
                    <DropdownMenuRadioGroup aria-label={label} value={view} onValueChange={onViewChange}>
                      {readerViews.map(mode => <DropdownMenuRadioItem key={mode.value} value={mode.value}>
                        <AnimatedGlyph icon={mode.icon} meaning={mode.meaning} />{t(`action_${mode.value}`)}
                      </DropdownMenuRadioItem>)}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuSubContent>
                </DropdownMenuPortal>
              </DropdownMenuSub>
            }
            if (value === 'translate' && translation) {
              return <DropdownMenuSub key={value}>
                <DropdownMenuSubTrigger>
                  <AnimatedGlyph icon={icon} meaning={meaning} />{label}
                </DropdownMenuSubTrigger>
                <DropdownMenuPortal>
                  <DropdownMenuSubContent sideOffset={4}>
                    <TranslationMenuItems translation={translation} onChooseLanguage={() => chooseLanguage(moreTrigger.current)} />
                  </DropdownMenuSubContent>
                </DropdownMenuPortal>
              </DropdownMenuSub>
            }
            if (value === 'summary') {
              if (!summary) return null
              return <DropdownMenuItem key={value} disabled={!summary.pending && (summary.disabled || summary.resolved)}
                onSelect={summary.pending ? summary.onCancel : summary.onGenerate}>
                <AnimatedGlyph meaning={summary.pending ? 'x' : meaning} />{summary.pending ? t('tools_stop') : label}
              </DropdownMenuItem>
            }
            if (value === 'favorite') {
              return <DropdownMenuCheckboxItem key={value} checked={isFavorite} onSelect={onFavorite}>
                <AnimatedGlyph icon={icon} meaning={meaning} />{label}
              </DropdownMenuCheckboxItem>
            }
            return <DropdownMenuItem key={value} disabled={isDisabled(value)} onSelect={() => runAction(value, true)}>
              <AnimatedGlyph icon={icon} meaning={meaning} />
              <span className="flex-1">{value === 'read' ? readLabel : label}</span>
              {value === 'ai' && aiStatus !== 'idle' && (
                <span className="ai-menu-status-dot" data-ai-status={aiStatus} aria-label={aiStatus === 'running' ? t('tools_running') : t('tools_answer')} />
              )}
            </DropdownMenuItem>
          })}
          <DropdownMenuItem aria-keyshortcuts={readerFindShortcut(native.isMac()).keys} onSelect={() => {
            const text = selection.current
            afterMenuClose.current = () => requestReaderFind(articleID, text)
          }}><ReaderFindPresentation /></DropdownMenuItem>
        </DropdownMenuGroup>
        {onShare && <DropdownMenuItem onSelect={() => {
          afterMenuClose.current = () => { if (moreTrigger.current) onShare(moreTrigger.current) }
        }}><AnimatedGlyph meaning="send" />{t('tools_send')}</DropdownMenuItem>}
        {onExport && <DropdownMenuItem onSelect={() => {
          afterMenuClose.current = onExport
        }}><Download />{t('tools_export')}</DropdownMenuItem>}
        {(onArchive || onDelete) && <>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            {onArchive && <DropdownMenuItem onSelect={() => { afterMenuClose.current = onArchive }}>
              <Archive />{t('tools_archive')}
            </DropdownMenuItem>}
            {onDelete && <DropdownMenuItem variant="destructive" onSelect={() => { afterMenuClose.current = onDelete }}>
              <Trash2 />{t('tools_delete')}
            </DropdownMenuItem>}
          </DropdownMenuGroup>
        </>}
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onSelect={() => { afterMenuClose.current = () => setAssessmentOpen(true) }}>
            <AnimatedGlyph meaning="ai" />{t('nav_assess')}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => { afterMenuClose.current = () => showSettings('reader') }}>
            <AnimatedGlyph meaning="settings" />{t('tools_settings')}
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
    {assessmentOpen && <AssessmentDialog ids={[articleID]} close={() => { setAssessmentOpen(false); moreTrigger.current?.focus() }} />}
    {categoriesOpen && <ArticleCategories articleID={articleID} open={categoriesOpen} onOpenChange={setCategoriesOpen}
      onCloseAutoFocus={event => {
        event.preventDefault()
        const trigger = returnFocus.current
        if (trigger?.isConnected) trigger.focus()
        else moreTrigger.current?.focus()
      }} />}
    {translation && <Dialog open={languageOpen} onOpenChange={setLanguageOpen}>
      <DialogContent aria-describedby={undefined} onCloseAutoFocus={event => {
        event.preventDefault()
        const trigger = returnFocus.current
        if (trigger?.isConnected) trigger.focus()
        else moreTrigger.current?.focus()
      }}>
        <DialogHeader><DialogTitle>{t('tools_language')}</DialogTitle></DialogHeader>
        <SearchableSelect label={t('tools_language')} value={translation.targetLang} options={languageOptions}
          announceSelection onValueChange={translation.onTargetLangChange} />
      </DialogContent>
    </Dialog>}
  </div>
}
