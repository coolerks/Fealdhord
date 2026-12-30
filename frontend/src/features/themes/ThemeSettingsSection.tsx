import { useUI } from '@/i18n'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { TabsTrigger } from '@/components/ui/tabs'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Download,
  ExternalLink,
  Eye,
  FileText,
  FolderOpen,
  Moon,
  Sparkles,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { SettingCard, SettingRow, SettingSection } from '@/features/settings/settings-primitives'
import { THEME_LIST_QUERY_KEY } from '@/features/themes/ThemeRuntime'
import { ThemePreviewDialog } from '@/features/themes/ThemePreviewDialog'
import { DEFAULT_THEME_ID, THEME_DETAIL_QUERY_KEY, themesAPI, type PreviewPalette, type ThemeSummary } from '@/lib/themes'
import { useMediaQuery } from '@/lib/environment'
import { runCommand } from '@/lib/commands'
import { toast } from '@/components/ui/toast-manager'

export function MiniThemeSwatch({ palette }: { palette: PreviewPalette }) {
  const bg = palette.background || '#ffffff'
  const sidebar = palette.sidebar || '#f1f1f2'
  const titlebar = palette.titlebar || sidebar
  const card = palette.card || bg
  const fg = palette.foreground || '#202020'
  const primary = palette.primary || '#292929'
  const border = palette.border || 'rgba(128,128,128,0.28)'
  const radius = palette.radius || '6px'
  const borderWidth = palette.borderWidth || '1px'
  const shadow = palette.shadow || 'none'
  const style = palette.style || 'default'

  const isDashed = style === 'terminal' || style === 'atelier'
  const isBrutalist = style === 'brutalist'
  const isEditorial = style === 'editorial'
  const isRetro = style === 'retro'
  const isGlass = style === 'glass'
  const isTerminal = style === 'terminal'

  const borderStyle = isDashed ? 'dashed' : 'solid'
  const navRadius = isGlass ? '999px' : radius
  const badgeRadius = isEditorial || isRetro || isTerminal ? '0px' : '999px'
  const tint = (color: string, percent: number) => `color-mix(in srgb, ${color} ${percent}%, transparent)`

  return (
    <div
      className="w-full h-full flex flex-col overflow-hidden"
      style={{
        backgroundColor: bg,
        backgroundImage: isTerminal
          ? `radial-gradient(${tint(primary, 15)} 1px, transparent 1px)`
          : style === 'atelier'
            ? `linear-gradient(${tint(border, 21)} 1px, transparent 1px), linear-gradient(90deg, ${tint(border, 21)} 1px, transparent 1px)`
            : isGlass
              ? `radial-gradient(circle at 18% 12%, ${tint(primary, 16)}, transparent 58%), radial-gradient(circle at 86% 24%, ${tint(primary, 11)}, transparent 52%)`
              : undefined,
        backgroundSize: isTerminal ? '10px 10px' : style === 'atelier' ? '12px 12px' : undefined,
      }}
      aria-hidden="true"
    >
      {/* 模拟顶部菜单栏 */}
      <div
        className="h-4.5 px-2 flex items-center justify-between flex-none"
        style={{
          background: titlebar,
          borderBottom: `${borderWidth} ${borderStyle} ${border}`,
        }}
      >
        <div className="flex items-center gap-1.5">
          <span className="h-1 w-3.5 opacity-75" style={{ backgroundColor: isRetro ? '#ffffff' : fg, borderRadius: badgeRadius }} />
          <span className="h-1 w-3 opacity-45" style={{ backgroundColor: isRetro ? '#ffffff' : fg, borderRadius: badgeRadius }} />
          <span className="h-1 w-3 opacity-45" style={{ backgroundColor: isRetro ? '#ffffff' : fg, borderRadius: badgeRadius }} />
        </div>
        <div className="flex items-center gap-1">
          <span className="size-1.5 opacity-60" style={{ backgroundColor: isRetro ? '#ffffff' : fg, borderRadius: isGlass ? '999px' : '1px' }} />
          <span className="size-1.5 opacity-60" style={{ backgroundColor: isRetro ? '#ffffff' : fg, borderRadius: isGlass ? '999px' : '1px' }} />
        </div>
      </div>

      {/* 主体：侧栏 + 卡片内容区 */}
      <div className="flex-1 min-h-0 grid grid-cols-[31%_69%]">
        <div
          className="p-2 flex flex-col gap-1.5"
          style={{
            backgroundColor: sidebar,
            borderRight: `${borderWidth} ${borderStyle} ${border}`,
          }}
        >
          {/* 选中导航项 */}
          <div
            className="h-3.5 px-1.5 flex items-center gap-1"
            style={{
              borderRadius: navRadius,
              backgroundColor: isRetro || isBrutalist ? primary : tint(primary, 13),
              border: isBrutalist
                ? `1.5px solid ${border}`
                : isTerminal
                  ? `1px solid ${primary}`
                  : isEditorial
                    ? 'none'
                    : undefined,
              borderLeft: isEditorial || style === 'atelier' ? `2.5px solid ${primary}` : undefined,
              boxShadow: isBrutalist ? `1.5px 1.5px 0 ${border}` : undefined,
            }}
          >
            <span
              className="h-1 w-7"
              style={{
                backgroundColor: isRetro || isBrutalist ? bg : fg,
                borderRadius: badgeRadius,
                opacity: 0.9,
              }}
            />
          </div>
          <span className="h-1.5 w-9 mx-1 opacity-35" style={{ backgroundColor: fg, borderRadius: badgeRadius }} />
          <span className="h-1.5 w-7 mx-1 opacity-25" style={{ backgroundColor: fg, borderRadius: badgeRadius }} />
          <span className="h-1.5 w-8 mx-1 opacity-20 mt-auto" style={{ backgroundColor: fg, borderRadius: badgeRadius }} />
        </div>

        {/* 右侧：双卡片预览 */}
        <div className="p-2 grid grid-cols-2 gap-1.5 items-stretch">
          {[0, 1].map(idx => (
            <div
              key={idx}
              className="p-1.5 flex flex-col justify-between overflow-hidden"
              style={{
                backgroundColor: card,
                borderRadius: radius,
                border: `${borderWidth} solid ${border}`,
                borderTop: isEditorial ? `2px solid ${idx === 0 ? primary : fg}` : undefined,
                boxShadow: shadow,
              }}
            >
              <div className="space-y-1">
                {isRetro && (
                  <div className="h-1 -mx-1.5 -mt-1.5 mb-1" style={{ backgroundColor: idx === 0 ? primary : border }} />
                )}
                <div className="flex items-center gap-1">
                  <span
                    className="size-1.5 flex-none"
                    style={{
                      backgroundColor: primary,
                      borderRadius: badgeRadius,
                    }}
                  />
                  <span className="h-1 w-8 opacity-40" style={{ backgroundColor: fg, borderRadius: badgeRadius }} />
                </div>
                <span className="block h-1.5 w-full opacity-80" style={{ backgroundColor: fg, borderRadius: badgeRadius }} />
                <span className="block h-1 w-3/4 opacity-35" style={{ backgroundColor: fg, borderRadius: badgeRadius }} />
              </div>
              <div className="flex items-center justify-between pt-1">
                <span
                  className="h-2 w-6"
                  style={{
                    backgroundColor: idx === 0 ? primary : tint(fg, 13),
                    borderRadius: isGlass ? '999px' : radius,
                    border: isBrutalist ? `1px solid ${border}` : undefined,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function ThemeSettingsSection({
  lightThemeId,
  darkThemeId,
  appearance,
  onSelectThemes,
}: {
  lightThemeId: string
  darkThemeId: string
  appearance: string
  onSelectThemes: (lightId: string, darkId: string) => void
}) {
  const uiText = useUI()
  const client = useQueryClient()
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)')
  const effectiveDark = appearance === 'dark' || (appearance === 'system' && systemDark)

  const [categoryFilter, setCategoryFilter] = useState<'all' | 'style' | 'stealth' | 'custom'>('all')
  const [previewState, setPreviewState] = useState<{ id: string; tab: 'pages' | 'components' | 'readme' } | null>(null)
  const previewTriggerRef = useRef<HTMLElement | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ThemeSummary | null>(null)
  const [zipConflict, setZipConflict] = useState<{ zipPath: string; conflictId: string; message: string } | null>(null)
  const [cssImport, setCssImport] = useState<{ path: string; name: string; mode: 'light' | 'dark'; author: string; url: string } | null>(null)

  const listQuery = useQuery({
    queryKey: THEME_LIST_QUERY_KEY,
    queryFn: () => themesAPI.list(),
    staleTime: 30_000,
  })

  const themes = useMemo(() => listQuery.data ?? [], [listQuery.data])
  const hasStealthThemes = themes.some(t => t.manifest.category === 'stealth')
  const hasCustomThemes = themes.some(t => !t.builtin)
  const categoryUnavailable = (categoryFilter === 'custom' && !hasCustomThemes) ||
    (categoryFilter === 'stealth' && !hasStealthThemes) ||
    (categoryFilter === 'style' && !hasStealthThemes && !hasCustomThemes)
  const activeFilter = categoryUnavailable ? 'all' : categoryFilter
  if (listQuery.data && activeFilter !== categoryFilter) {
    setCategoryFilter(activeFilter)
  }
  const visibleThemes = useMemo(() => {
    if (activeFilter === 'all') return themes
    if (activeFilter === 'custom') return themes.filter(t => !t.builtin)
    if (activeFilter === 'stealth') return themes.filter(t => t.manifest.category === 'stealth')
    return themes.filter(t => t.builtin && t.manifest.category !== 'stealth')
  }, [activeFilter, themes])

  const lightOptions = useMemo(
    () => themes.filter(t => t.hasLight).map(t => ({
      value: t.manifest.id,
      label: t.manifest.name,
      keywords: [t.manifest.id, t.manifest.description ?? '', t.manifest.author ?? ''],
    })),
    [themes],
  )

  const darkOptions = useMemo(
    () => themes.filter(t => t.hasDark).map(t => ({
      value: t.manifest.id,
      label: t.manifest.name,
      keywords: [t.manifest.id, t.manifest.description ?? '', t.manifest.author ?? ''],
    })),
    [themes],
  )

  const refreshThemes = () => {
    void client.invalidateQueries({ queryKey: THEME_LIST_QUERY_KEY })
    void client.invalidateQueries({ queryKey: THEME_DETAIL_QUERY_KEY })
  }

  const handleOpenFolder = () => {
    void themesAPI.openThemesDir().catch(err => {
      toast.add({ title: uiText('theme_folderFail'), description: String(err?.message ?? err) })
    })
  }

  const handleOpenURL = (url: string) => {
    void themesAPI.openURL(url).catch(() => {
      toast.add({ title: uiText('reader_openError'), description: url })
    })
  }

  const handleExport = (item: ThemeSummary) => {
    void themesAPI.exportZip(item.manifest.id).then(dest => {
      if (dest) {
        toast.add({ title: uiText('theme_exported', { name: item.manifest.name }), description: dest })
      }
    }).catch(err => {
      const msg = String(err?.message ?? err)
      if (msg.includes('Cancelled')) return
      toast.add({ title: uiText('theme_exportFail'), description: msg })
    })
  }

  const handleImportZip = async () => {
    try {
      const zipPath = await themesAPI.pickZipFile()
      if (!zipPath) return
      const res = await themesAPI.importZip(zipPath, 'ask')
      if (res.conflict) {
        setZipConflict({ zipPath, conflictId: res.conflictId ?? '', message: res.message ?? uiText('theme_exists') })
        return
      }
      refreshThemes()
      toast.add({ title: uiText('theme_imported', { name: res.summary.manifest.name }) })
    } catch (err) {
      const msg = String((err as Error)?.message ?? err)
      if (msg.includes('Cancelled')) return
      toast.add({ title: uiText('theme_importFail'), description: msg })
    }
  }

  const resolveZipConflict = async (mode: 'overwrite' | 'copy') => {
    if (!zipConflict) return
    try {
      const res = await themesAPI.importZip(zipConflict.zipPath, mode)
      setZipConflict(null)
      refreshThemes()
      toast.add({ title: uiText('theme_imported', { name: res.summary.manifest.name }) })
    } catch (err) {
      toast.add({ title: uiText('theme_importFail'), description: String((err as Error)?.message ?? err) })
    }
  }

  const handlePickCSS = async () => {
    try {
      const cssPath = await themesAPI.pickCSSFile()
      if (!cssPath) return
      const filename = cssPath.split(/[/\\]/).pop() ?? ''
      const baseName = filename.replace(/\.css$/i, '') || uiText('theme_custom')
      setCssImport({
        path: cssPath,
        name: baseName,
        mode: effectiveDark ? 'dark' : 'light',
        author: '',
        url: '',
      })
    } catch (err) {
      const msg = String((err as Error)?.message ?? err)
      if (msg.includes('Cancelled')) return
      toast.add({ title: uiText('theme_cssFail'), description: msg })
    }
  }

  const confirmImportCSS = async () => {
    if (!cssImport) return
    try {
      const summary = await themesAPI.importCSS(
        cssImport.path,
        cssImport.name.trim(),
        cssImport.mode,
        cssImport.author.trim(),
        cssImport.url.trim(),
      )
      setCssImport(null)
      refreshThemes()
      toast.add({ title: uiText('theme_imported', { name: summary.manifest.name }) })
    } catch (err) {
      toast.add({ title: uiText('theme_importFail'), description: String((err as Error)?.message ?? err) })
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    const target = deleteTarget
    try {
      await themesAPI.delete(target.manifest.id)
      setDeleteTarget(null)
      refreshThemes()
      toast.add({ title: uiText('theme_removed', { name: target.manifest.name }) })
    } catch (err) {
      toast.add({ title: uiText('theme_removeFail'), description: String((err as Error)?.message ?? err) })
    }
  }

  const handleDesignWithAI = () => {
    runCommand('chat', client)
  }

  return (
    <SettingSection settingId="appearance:theme-gallery" title={uiText('look_gallery')}>
      <SettingCard>
        <SettingRow>
          <FieldLabel htmlFor="light-theme-select" className="font-normal">{uiText('theme_light')}</FieldLabel>
          <SearchableSelect
            id="light-theme-select"
            label={uiText('theme_light')}
            className="min-w-44"
            value={lightThemeId || DEFAULT_THEME_ID}
            options={lightOptions}
            onValueChange={value => onSelectThemes(value, '')}
            placeholder={uiText('theme_pickLight')}
          />
        </SettingRow>
        <SettingRow>
          <FieldLabel htmlFor="dark-theme-select" className="font-normal">{uiText('theme_dark')}</FieldLabel>
          <SearchableSelect
            id="dark-theme-select"
            label={uiText('theme_dark')}
            className="min-w-44"
            value={darkThemeId || DEFAULT_THEME_ID}
            options={darkOptions}
            onValueChange={value => onSelectThemes('', value)}
            placeholder={uiText('theme_pickDark')}
          />
        </SettingRow>
      </SettingCard>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="outline">
                <Upload className="size-3.5" />
                <span>{uiText('theme_import')}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem onSelect={() => { void handleImportZip() }}>
                {uiText('theme_zip')}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => { void handlePickCSS() }}>
                {uiText('theme_css')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button size="sm" variant="outline" onClick={handleOpenFolder}>
            <FolderOpen className="size-3.5" />
            <span>{uiText('theme_folder')}</span>
          </Button>

          <Button size="sm" variant="outline" onClick={handleDesignWithAI}>
            <Sparkles className="size-3.5" />
            <span>{uiText('theme_design')}</span>
          </Button>
        </div>

        {(lightThemeId !== DEFAULT_THEME_ID || darkThemeId !== DEFAULT_THEME_ID) && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onSelectThemes(DEFAULT_THEME_ID, DEFAULT_THEME_ID)}
          >
            {uiText('cmd_theme-reset')}
          </Button>
        )}
      </div>

      {(hasStealthThemes || hasCustomThemes) && (
        <div className="pt-1">
          <ChoiceTabs
            value={activeFilter}
            onValueChange={v => { if (v === 'all' || v === 'style' || v === 'stealth' || v === 'custom') setCategoryFilter(v) }}
          >
            <TabsTrigger value="all">{uiText('nav_shortAll')}</TabsTrigger>
            <TabsTrigger value="style">{uiText('theme_styles')}</TabsTrigger>
            {hasStealthThemes && <TabsTrigger value="stealth">{uiText('theme_work')}</TabsTrigger>}
            {hasCustomThemes && <TabsTrigger value="custom">{uiText('common_custom')}</TabsTrigger>}
          </ChoiceTabs>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
        {visibleThemes.map(item => {
          const { manifest } = item
          const isLightActive = (lightThemeId || DEFAULT_THEME_ID) === manifest.id
          const isDarkActive = (darkThemeId || DEFAULT_THEME_ID) === manifest.id
          const previewMode: 'light' | 'dark' = effectiveDark
            ? (item.hasDark ? 'dark' : 'light')
            : (item.hasLight ? 'light' : 'dark')
          const coverImage = previewMode === 'dark'
            ? (item.previewImageUrls?.dark || item.previewImageUrls?.light || '')
            : (item.previewImageUrls?.light || item.previewImageUrls?.dark || '')
          const palette = previewMode === 'dark'
            ? (manifest.preview?.dark ?? manifest.preview?.light ?? {})
            : (manifest.preview?.light ?? manifest.preview?.dark ?? {})

          return (
            <div
              key={manifest.id}
              className={`group rounded-xl border bg-card overflow-hidden flex flex-col transition-colors ${
                isLightActive || isDarkActive ? 'border-primary/60 ring-1 ring-primary/20' : 'border-border'
              }`}
            >
              {/* 封面区域：优先预览图，缺省渲染带顶栏/侧栏/圆角/描边/阴影的风格化缩略图 */}
              <button
                type="button"
                className="relative h-32 w-full text-left border-b border-border overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => {
                  if (item.hasLight && item.hasDark) {
                    onSelectThemes(manifest.id, manifest.id)
                  } else if (item.hasLight) {
                    onSelectThemes(manifest.id, '')
                  } else if (item.hasDark) {
                    onSelectThemes('', manifest.id)
                  }
                }}
                aria-label={uiText('theme_apply', { name: manifest.name })}
              >
                {coverImage ? (
                  <img src={coverImage} alt={manifest.name} className="w-full h-full object-cover" />
                ) : (
                  <MiniThemeSwatch palette={palette} />
                )}
                <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
                  {isLightActive && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-background/90 text-foreground border border-border shadow-xs">
                      {uiText('theme_currentLight')}
                    </span>
                  )}
                  {isDarkActive && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-background/90 text-foreground border border-border shadow-xs">
                      {uiText('theme_currentDark')}
                    </span>
                  )}
                </div>
              </button>

              <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-xs font-medium truncate">{manifest.name}</span>
                      {item.source === 'ai' && (
                        <span className="text-[10px] px-1 py-0.2 rounded bg-muted text-muted-foreground flex-none">AI</span>
                      )}
                      {manifest.url && (
                        <SimpleTooltip content={manifest.url}>
                          <button
                            type="button"
                            className="text-muted-foreground hover:text-primary p-0.5 rounded"
                            onClick={() => handleOpenURL(manifest.url!)}
                            aria-label={uiText('theme_home', { name: manifest.name })}
                          >
                            <ExternalLink className="size-3" />
                          </button>
                        </SimpleTooltip>
                      )}
                    </div>
                    <SimpleTooltip content={uiText('theme_modes')}>
                      <div className="flex items-center gap-1 text-muted-foreground flex-none">
                        {item.hasLight && <Sun className="size-3" />}
                        {item.hasDark && <Moon className="size-3" />}
                      </div>
                    </SimpleTooltip>
                  </div>
                  {manifest.description && (
                    <p className="text-[11px] text-muted-foreground line-clamp-2 leading-snug">
                      {manifest.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-1 pt-1 border-t border-border/60">
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-xs"
                      onClick={event => {
                        previewTriggerRef.current = event.currentTarget
                        setPreviewState({ id: manifest.id, tab: 'pages' })
                      }}
                    >
                      <Eye className="size-3" />
                      <span>{uiText('theme_preview')}</span>
                    </Button>
                    {item.hasReadme && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-xs"
                        onClick={event => {
                          previewTriggerRef.current = event.currentTarget
                          setPreviewState({ id: manifest.id, tab: 'readme' })
                        }}
                      >
                        <FileText className="size-3" />
                        <span>{uiText('theme_about')}</span>
                      </Button>
                    )}
                  </div>
                  <div className="flex items-center gap-0.5">
                    <SimpleTooltip content={uiText('theme_export')}>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-7"
                        onClick={() => handleExport(item)}
                        aria-label={uiText('theme_exportName', { name: manifest.name })}
                      >
                        <Download className="size-3.5" />
                      </Button>
                    </SimpleTooltip>
                    {!item.builtin && (
                      <SimpleTooltip content={uiText('theme_remove')}>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-7 text-destructive hover:text-destructive"
                          onClick={() => setDeleteTarget(item)}
                          aria-label={uiText('theme_deleteName', { name: manifest.name })}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </SimpleTooltip>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* 隔离主题预览弹窗 */}
      <ThemePreviewDialog
        themeId={previewState?.id ?? null}
        initialMode={effectiveDark ? 'dark' : 'light'}
        initialTab={previewState?.tab ?? 'pages'}
        activeLightThemeId={lightThemeId || DEFAULT_THEME_ID}
        activeDarkThemeId={darkThemeId || DEFAULT_THEME_ID}
        onClose={() => setPreviewState(null)}
        onApply={onSelectThemes}
        onCloseAutoFocus={event => {
          const trigger = previewTriggerRef.current
          previewTriggerRef.current = null
          if (trigger && trigger.isConnected && !trigger.closest('[inert]')) {
            event.preventDefault()
            trigger.focus({ preventScroll: true })
          }
        }}
      />

      {/* 删除确认弹窗 */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={open => { if (!open) setDeleteTarget(null) }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{uiText('theme_askDelete', { name: deleteTarget?.manifest.name ?? '' })}</DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {uiText('theme_info')}
          </p>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setDeleteTarget(null)}>{uiText('list_cancel')}</Button>
            <Button variant="destructive" size="sm" onClick={() => { void confirmDelete() }}>{uiText('theme_confirm')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ZIP 同 ID 冲突处理弹窗 */}
      <Dialog open={Boolean(zipConflict)} onOpenChange={open => { if (!open) setZipConflict(null) }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{uiText('theme_conflict')}</DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground leading-relaxed">{zipConflict?.message}</p>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setZipConflict(null)}>{uiText('list_cancel')}</Button>
            <Button variant="outline" size="sm" onClick={() => { void resolveZipConflict('copy') }}>{uiText('theme_copy')}</Button>
            <Button size="sm" onClick={() => { void resolveZipConflict('overwrite') }}>{uiText('theme_overwrite')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 单文件 CSS 导入配置弹窗 */}
      <Dialog open={Boolean(cssImport)} onOpenChange={open => { if (!open) setCssImport(null) }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{uiText('theme_single')}</DialogTitle>
          </DialogHeader>
          {cssImport && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <FieldLabel htmlFor="css-import-name">{uiText('theme_name')}</FieldLabel>
                <Input
                  id="css-import-name"
                  value={cssImport.name}
                  onChange={e => setCssImport({ ...cssImport, name: e.target.value })}
                  placeholder={uiText('theme_example')}
                />
              </div>
              <div className="space-y-1.5">
                <FieldLabel>{uiText('theme_mode')}</FieldLabel>
                <ChoiceTabs
                  value={cssImport.mode}
                  onValueChange={v => { if (v === 'light' || v === 'dark') setCssImport({ ...cssImport, mode: v }) }}
                >
                  <TabsTrigger value="light">
                    <Sun className="size-3.5" />
                    <span>{uiText('look_light')} (light.css)</span>
                  </TabsTrigger>
                  <TabsTrigger value="dark">
                    <Moon className="size-3.5" />
                    <span>{uiText('look_dark')} (dark.css)</span>
                  </TabsTrigger>
                </ChoiceTabs>
              </div>
              <div className="space-y-1.5">
                <FieldLabel htmlFor="css-import-author">{uiText('theme_author')}</FieldLabel>
                <Input
                  id="css-import-author"
                  value={cssImport.author}
                  onChange={e => setCssImport({ ...cssImport, author: e.target.value })}
                  placeholder={uiText('theme_optional')}
                />
              </div>
              <div className="space-y-1.5">
                <FieldLabel htmlFor="css-import-url">{uiText('theme_url')}</FieldLabel>
                <Input
                  id="css-import-url"
                  value={cssImport.url}
                  onChange={e => setCssImport({ ...cssImport, url: e.target.value })}
                  placeholder="https://github.com/..."
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setCssImport(null)}>{uiText('list_cancel')}</Button>
            <Button size="sm" onClick={() => { void confirmImportCSS() }}>{uiText('theme_submit')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SettingSection>
  )
}
