import { useUI } from '@/i18n'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {
  BookOpen,
  Check,
  ChevronDown,
  ExternalLink,
  FileText,
  Layers,
  Moon,
  Palette,
  Sun,
} from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'
import { Slider } from '@/components/ui/slider'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { Kbd } from '@/components/ui/kbd'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { resolveThemeAssetURL, THEME_DETAIL_QUERY_KEY, themesAPI } from '@/lib/themes'
import { desktopPlatform } from '@/lib/environment'
import { ThemePreviewFrame } from './ThemePreviewFrame'
import { toast } from '@/components/ui/toast-manager'
import '@/features/reader/reader-prose.css'

type PreviewTab = 'pages' | 'components' | 'readme'
type RealPreviewScene = 'today' | 'reader' | 'category' | 'chat' | 'settings'

export type ThemePreviewDialogProps = {
  themeId: string | null
  initialMode: 'light' | 'dark'
  initialTab?: PreviewTab
  activeLightThemeId: string
  activeDarkThemeId: string
  onClose: () => void
  onApply: (lightId: string, darkId: string) => void
  onCloseAutoFocus?: (event: Event) => void
}

export function ThemePreviewDialog({
  themeId,
  initialMode,
  initialTab = 'pages',
  activeLightThemeId,
  activeDarkThemeId,
  onClose,
  onApply,
  onCloseAutoFocus,
}: ThemePreviewDialogProps) {
  const uiText = useUI()
  const sampleSelectOptions = [
    { value: 'editorial', label: uiText('preview_editorial'), keywords: ['editorial', 'print', 'serif'] },
    { value: 'brutalist', label: uiText('preview_brutalist'), keywords: ['brutalist', 'pop', 'bold'] },
    { value: 'retro-os', label: uiText('preview_retro'), keywords: ['retro', 'classic', 'bevel'] },
    { value: 'terminal', label: uiText('preview_terminal'), keywords: ['terminal', 'cli', 'mono'] },
    { value: 'neumorphism', label: uiText('preview_neo'), keywords: ['neumorphism', 'emboss', 'soft'] },
    { value: 'sujian', label: uiText('preview_paper'), keywords: ['sujian', 'paper', 'ink'] },
  ]
  const REAL_SCENE_OPTIONS: { value: RealPreviewScene; label: string }[] = [
    { value: 'today', label: uiText('cmd_today') },
    { value: 'reader', label: uiText('preview_reader') },
    { value: 'category', label: uiText('preview_category') },
    { value: 'chat', label: uiText('chat') },
    { value: 'settings', label: uiText('settings') },
  ]
  const [modeOverride, setModeOverride] = useState<{ id: string | null; value: 'light' | 'dark' } | null>(null)
  const [tabOverride, setTabOverride] = useState<{ id: string | null; value: PreviewTab } | null>(null)
  const [previewScene, setPreviewScene] = useState<RealPreviewScene>('today')
  const realFrameRef = useRef<HTMLIFrameElement>(null)
  const [sampleSwitch, setSampleSwitch] = useState(true)
  const [sampleCheck, setSampleCheck] = useState(true)
  const [sampleSelect, setSampleSelect] = useState('editorial')
  const [sampleSlider, setSampleSlider] = useState([65])
  const [sampleToggle, setSampleToggle] = useState('bilingual')
  const platform = desktopPlatform()

  const detailQuery = useQuery({
    queryKey: [...THEME_DETAIL_QUERY_KEY, themeId],
    queryFn: () => themesAPI.get(themeId!),
    enabled: Boolean(themeId),
    staleTime: 30_000,
  })

  const detail = detailQuery.data
  const summary = detail?.summary
  const manifest = summary?.manifest

  const tab: PreviewTab = tabOverride?.id === themeId ? tabOverride.value : initialTab
  const requestedMode: 'light' | 'dark' = modeOverride?.id === themeId ? modeOverride.value : initialMode
  const mode: 'light' | 'dark' = summary
    ? (requestedMode === 'dark'
      ? (summary.hasDark ? 'dark' : 'light')
      : (summary.hasLight ? 'light' : 'dark'))
    : requestedMode

  const activePreviewCSS = (mode === 'dark' ? detail?.darkCss : detail?.lightCss) ?? ''

  useEffect(() => {
    if (tab !== 'pages' || !manifest) return
    const postSync = () => {
      realFrameRef.current?.contentWindow?.postMessage(
        {
          type: 'fealdhord:demo-control',
          themeId: manifest.id,
          mode,
          css: activePreviewCSS,
          scene: previewScene,
        },
        '*',
      )
    }
    postSync()
    const onReady = (event: MessageEvent<{ type?: string }>) => {
      if (event.data?.type === 'fealdhord:demo-ready') postSync()
    }
    window.addEventListener('message', onReady)
    return () => window.removeEventListener('message', onReady)
  }, [tab, manifest, mode, activePreviewCSS, previewScene])

  const setMode = (value: 'light' | 'dark') => setModeOverride({ id: themeId, value })
  const setTab = (value: PreviewTab) => setTabOverride({ id: themeId, value })

  const previewImageUrl = mode === 'dark'
    ? (summary?.previewImageUrls?.dark || summary?.previewImageUrls?.light || '')
    : (summary?.previewImageUrls?.light || summary?.previewImageUrls?.dark || '')

  const hasIntroTab = Boolean(summary?.hasReadme || previewImageUrl)

  const handleOpenURL = (url: string) => {
    void themesAPI.openURL(url).catch(() => {
      toast.add({ title: uiText('reader_openError'), description: url })
    })
  }

  return (
    <Dialog open={Boolean(themeId)} onOpenChange={open => { if (!open) onClose() }}>
      <Tabs asChild value={tab} onValueChange={value => setTab(value as PreviewTab)} className="gap-0">
        <DialogContent
          className="max-w-[min(1280px,96vw)] sm:max-w-[min(1280px,96vw)] w-[96vw] h-[90vh] p-0 flex flex-col gap-0 overflow-hidden"
          onCloseAutoFocus={onCloseAutoFocus}
        >
        <DialogHeader className="px-5 py-3 border-b border-border flex-none">
          <div className="flex flex-wrap items-center justify-between gap-2.5 pr-8">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <DialogTitle className="text-base truncate">
                  {manifest?.name ?? uiText('preview_title')}
                </DialogTitle>
                {manifest?.version && (
                  <span className="text-[11px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                    v{manifest.version}
                  </span>
                )}
                {summary?.builtin && (
                  <span className="text-[11px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                    {uiText('common_builtin')}
                  </span>
                )}
                {summary?.source === 'ai' && (
                  <span className="text-[11px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                    {uiText('preview_generated')}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5 text-xs text-muted-foreground">
                {manifest?.author && <span>{uiText('preview_author')} · {manifest.author}</span>}
                {manifest?.description && <span className="hidden truncate max-w-[380px] lg:inline">{manifest.description}</span>}
                {manifest?.url && (
                  <SimpleTooltip content={manifest.url}>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 text-primary hover:underline"
                      onClick={() => handleOpenURL(manifest.url!)}
                    >
                      <span>{uiText('preview_homepage')}</span>
                      <ExternalLink className="size-3" />
                    </button>
                  </SimpleTooltip>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {summary && (
                <ChoiceTabs aria-label={uiText('preview_colors')} value={mode} onValueChange={v => { if (v === 'light' || v === 'dark') setMode(v) }}>
                  <TabsTrigger value="light" disabled={!summary.hasLight}>
                    <Sun className="size-3.5" />
                    <span>{uiText('look_light')}</span>
                  </TabsTrigger>
                  <TabsTrigger value="dark" disabled={!summary.hasDark}>
                    <Moon className="size-3.5" />
                    <span>{uiText('look_dark')}</span>
                  </TabsTrigger>
                </ChoiceTabs>
              )}

              {summary && manifest && (
                summary.hasLight && summary.hasDark ? (
                  <div className="inline-flex items-center">
                    <Button
                      size="sm"
                      className="tab-row-action rounded-r-none"
                      onClick={() => onApply(manifest.id, manifest.id)}
                      disabled={activeLightThemeId === manifest.id && activeDarkThemeId === manifest.id}
                    >
                      {uiText('preview_both')}
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          size="sm"
                          variant="default"
                          className="tab-row-action rounded-l-none border-l border-primary-foreground/20 px-1.5"
                          aria-label={uiText('theme_modes')}
                        >
                          <ChevronDown className="size-3.5" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          disabled={activeLightThemeId === manifest.id}
                          onSelect={() => onApply(manifest.id, '')}
                        >
                          <Sun className="size-3.5" />
                          <span>{activeLightThemeId === manifest.id ? uiText('preview_currentLight') : uiText('preview_setLight')}</span>
                          {activeLightThemeId === manifest.id && <Check className="ml-auto size-3.5" />}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          disabled={activeDarkThemeId === manifest.id}
                          onSelect={() => onApply('', manifest.id)}
                        >
                          <Moon className="size-3.5" />
                          <span>{activeDarkThemeId === manifest.id ? uiText('preview_currentDark') : uiText('preview_setDark')}</span>
                          {activeDarkThemeId === manifest.id && <Check className="ml-auto size-3.5" />}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                ) : summary.hasLight ? (
                  <Button
                    size="sm"
                    className="tab-row-action"
                    onClick={() => onApply(manifest.id, '')}
                    disabled={activeLightThemeId === manifest.id}
                  >
                    {activeLightThemeId === manifest.id ? uiText('preview_currentLight') : uiText('preview_setLight')}
                  </Button>
                ) : summary.hasDark ? (
                  <Button
                    size="sm"
                    className="tab-row-action"
                    onClick={() => onApply('', manifest.id)}
                    disabled={activeDarkThemeId === manifest.id}
                  >
                    {activeDarkThemeId === manifest.id ? uiText('preview_currentDark') : uiText('preview_setDark')}
                  </Button>
                ) : null
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <TabsList aria-label={uiText('preview_title')}>
              <TabsTrigger value="pages">
                <BookOpen className="size-3.5" />
                <span>{uiText('preview_pages')}</span>
              </TabsTrigger>
              <TabsTrigger value="components">
                <Layers className="size-3.5" />
                <span>{uiText('preview_components')}</span>
              </TabsTrigger>
              {hasIntroTab && (
                <TabsTrigger value="readme">
                  <FileText className="size-3.5" />
                  <span>{uiText('preview_about')}</span>
                </TabsTrigger>
              )}
            </TabsList>

            {tab === 'pages' && (
              <ChoiceTabs
                aria-label={uiText('preview_scenes')}
                value={previewScene}
                onValueChange={v => setPreviewScene(v as RealPreviewScene)}
              >
                {REAL_SCENE_OPTIONS.map(opt => (
                  <TabsTrigger key={opt.value} value={opt.value}>
                    {opt.label}
                  </TabsTrigger>
                ))}
              </ChoiceTabs>
            )}
          </div>
        </DialogHeader>

        <TabsContent value={tab} className="flex-1 min-h-0 overflow-auto rounded-none p-4 bg-muted/30">
          {detailQuery.isLoading ? (
            <div className="space-y-3 p-4">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-64 w-full" />
            </div>
          ) : detailQuery.isError || !detail || !summary || !manifest ? (
            <Empty className="h-full">
              <EmptyHeader>
                <EmptyMedia variant="icon"><Palette className="size-5" /></EmptyMedia>
                <EmptyTitle>{uiText('preview_failed')}</EmptyTitle>
                <EmptyDescription>{uiText('preview_missing')}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : tab === 'pages' ? (
            <iframe
              ref={realFrameRef}
              title={uiText('preview_real')}
              className="block size-full min-h-[640px] rounded-xl border border-border bg-background shadow-sm"
              src={`${window.location.pathname}?demo=1&embeddedPreview=1&scene=${previewScene}&previewTheme=${encodeURIComponent(manifest.id)}&previewMode=${mode}`}
            />
          ) : (
            <ThemePreviewFrame themeID={manifest.id} mode={mode} css={activePreviewCSS} onEscape={onClose}>
              {container => <div
              className="theme-preview-scope min-h-full overflow-hidden"
              data-platform={platform}
              data-preview-theme={manifest.id}
              data-preview-mode={mode}
              style={{
                background: 'var(--background)',
                color: 'var(--foreground)',
                colorScheme: mode,
                fontFamily: 'var(--font-sans)',
              }}
            >

              {tab === 'components' && (
                <div className="p-5 space-y-5 bg-background">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* 按钮与操作 */}
                    <div className="p-4 rounded-xl border border-border bg-card space-y-3">
                      <div className="text-xs font-semibold text-muted-foreground">{uiText('preview_controls')}</div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button size="sm">{uiText('preview_primary')}</Button>
                        <Button size="sm" variant="secondary">{uiText('preview_secondary')}</Button>
                        <Button size="sm" variant="outline">{uiText('preview_outline')}</Button>
                        <Button size="sm" variant="ghost">{uiText('preview_ghost')}</Button>
                        <Button size="sm" variant="destructive">{uiText('preview_danger')}</Button>
                        <Button size="sm" disabled>{uiText('preview_disabled')}</Button>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <ChoiceTabs aria-label={uiText('preview_toggle')} value={sampleToggle} onValueChange={setSampleToggle}>
                          <TabsTrigger value="bilingual">{uiText('preview_bilingual')}</TabsTrigger>
                          <TabsTrigger value="translated">{uiText('notes_translation')}</TabsTrigger>
                          <TabsTrigger value="original">{uiText('notes_original')}</TabsTrigger>
                        </ChoiceTabs>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <span>{uiText('preview_keys')}</span>
                          <Kbd>⌘</Kbd>
                          <Kbd>K</Kbd>
                        </div>
                      </div>
                    </div>

                    {/* 表单输入 */}
                    <div className="p-4 rounded-xl border border-border bg-card space-y-3">
                      <div className="text-xs font-semibold text-muted-foreground">{uiText('preview_inputs')}</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <Input placeholder={uiText('preview_search')} aria-label={uiText('preview_input')} />
                        <SearchableSelect
                          label={uiText('preview_select')}
                          value={sampleSelect}
                          options={sampleSelectOptions}
                          onValueChange={setSampleSelect}
                          placeholder={uiText('preview_choose')}
                          alwaysShowSearch
                          portalContainer={container}
                        />
                      </div>
                      <Textarea
                        rows={2}
                        placeholder={uiText('preview_text')}
                        aria-label={uiText('preview_area')}
                      />
                    </div>

                    {/* 开关、复选与滑块 */}
                    <div className="p-4 rounded-xl border border-border bg-card space-y-3.5">
                      <div className="text-xs font-semibold text-muted-foreground">{uiText('preview_switches')}</div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs">{uiText('preview_summary')}</span>
                        <Switch checked={sampleSwitch} onCheckedChange={setSampleSwitch} aria-label={uiText('preview_switch')} />
                      </div>
                      <label className="flex items-center gap-2 text-xs cursor-pointer">
                        <Checkbox checked={sampleCheck} onCheckedChange={v => setSampleCheck(v === true)} />
                        <span>{uiText('preview_translated')}</span>
                      </label>
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>{uiText('preview_scale')}</span>
                          <span>{sampleSlider[0]}%</span>
                        </div>
                        <Slider aria-label={uiText('preview_scale')} value={sampleSlider} onValueChange={setSampleSlider} max={100} step={5} />
                      </div>
                    </div>

                    {/* 浮层、进度与反馈 */}
                    <div className="p-4 rounded-xl border border-border bg-card space-y-3">
                      <div className="text-xs font-semibold text-muted-foreground">{uiText('preview_feedback')}</div>
                      <div className="p-3 rounded-lg border border-border" style={{ background: 'var(--popover)', color: 'var(--popover-foreground)' }}>
                        <div className="text-xs font-medium">{uiText('preview_surface')}</div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">{uiText('preview_menus')}</div>
                      </div>
                      <div className="space-y-1.5">
                        <Progress value={68} />
                        <div className="flex items-center gap-2">
                          <Skeleton className="h-4 w-24" />
                          <Skeleton className="h-4 flex-1" />
                        </div>
                      </div>
                      <div className="flex items-center justify-between px-3 py-2 rounded-lg border border-border bg-muted/60 text-xs">
                        <span>{uiText('preview_toast')}</span>
                        <span className="text-primary font-medium">{uiText('menu_undo')}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {tab === 'readme' && (
                <div className="p-5 space-y-5 bg-background">
                  {previewImageUrl && (
                    <div className="space-y-2">
                      <div className="text-xs font-medium text-muted-foreground">
                        {mode === 'dark' ? uiText('preview_dark') : uiText('preview_light')}
                      </div>
                      <div className="rounded-lg overflow-hidden border border-border bg-card">
                        <img
                          src={previewImageUrl}
                          alt={uiText('preview_image', { name: manifest.name })}
                          className="w-full max-h-[360px] object-contain"
                        />
                      </div>
                    </div>
                  )}

                  {detail.readmeMarkdown ? (
                    <div className="prose prose-sm max-w-none space-y-3 text-sm leading-relaxed">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          img: ({ src, alt }) => {
                            if (!src) return null
                            if (/^(https?:|\/\/|data:)/i.test(src)) return null
                            const localSrc = resolveThemeAssetURL(manifest.id, src, summary.revision)
                            if (!localSrc) return null
                            return (
                              <img
                                src={localSrc}
                                alt={alt ?? ''}
                                className="rounded-lg border border-border max-h-[320px] object-contain my-2"
                              />
                            )
                          },
                          a: ({ href, children }) => (
                            <button
                              type="button"
                              className="text-primary underline underline-offset-2"
                              onClick={() => { if (href) handleOpenURL(href) }}
                            >
                              {children}
                            </button>
                          ),
                          h1: ({ children }) => <h1 className="text-lg font-semibold mt-2 mb-2">{children}</h1>,
                          h2: ({ children }) => <h2 className="text-base font-semibold mt-4 mb-2">{children}</h2>,
                          h3: ({ children }) => <h3 className="text-sm font-semibold mt-3 mb-1.5">{children}</h3>,
                          code: ({ children }) => <code className="px-1.5 py-0.5 rounded bg-muted text-xs">{children}</code>,
                          blockquote: ({ children }) => (
                            <blockquote className="pl-3 border-l-2 border-primary/50 text-muted-foreground italic">{children}</blockquote>
                          ),
                        }}
                      >
                        {detail.readmeMarkdown}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    <div className="text-xs text-muted-foreground">{uiText('preview_readme')}</div>
                  )}
                </div>
              )}
            </div>}
            </ThemePreviewFrame>
          )}
        </TabsContent>
        </DialogContent>
      </Tabs>
    </Dialog>
  )
}
