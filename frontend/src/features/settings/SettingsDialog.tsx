import { choose, languageOptions, useLanguage, useUI } from '@/i18n'
import { AccessSettings } from './Access'
import { webMode } from '@/lib/access'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { FeedPreferences } from './FeedPreferences'
import { MediaPreferences } from './MediaPreferences'
import { StatsPanel } from './StatsPanel'
import { SettingCard, SettingRow, SettingSection } from './settings-primitives'
import { Authorize } from '../../../bindings/github.com/coolerks/Fealdhord/internal/desktop/notifier'
import { toast } from '@/components/ui/toast-manager'
import { AnimatedGlyph } from '@/components/animated-glyph'
import type { IconMeaning } from '@/components/animated-glyph'
import { lazy, Suspense, useCallback, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { SemanticButton } from '@/components/semantic-button'
import { Splitter } from '@/components/splitter'
import type { CSSProperties } from 'react'
import { SidebarAction } from '@/components/sidebar-action'
import { moveSidebarFocus } from '@/lib/sidebar-navigation'
import { desktopPlatform, useMediaQuery } from '@/lib/environment'
import type { effectiveMotion } from '@/lib/environment'
import { animateWorkspaceEntry } from '@/lib/workspace-motion'
import { motion } from 'motion/react'
import { DURATION_FAST, EASE_STANDARD_CSS, SHIFT_SM, SPRING_SNAPPY } from '@/lib/motion-tokens'
import {
  Archive, Bell, Blocks, BookOpen, Bot, ChartSpline, Cloud, Database, FolderTree, Info, Languages, Maximize, MessageSquare, Palette, PanelLeftClose, PanelLeftOpen, Plug, Rss, ScrollText, Search, ShieldCheck, SlidersHorizontal, Sparkles, X,
} from 'lucide-react'
import { HighlightText } from '@/components/HighlightText'
import { availableSetting, searchSettingsRegistry } from './settings-registry'
import type { LucideIcon } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { maxArticleShareCount, maxArticleShareSummaryLimit } from '@/features/notifications/article-share-preferences'
import { TabsTrigger } from '@/components/ui/tabs'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { readerToolbarOptions } from '@/features/reader/toolbar-actions'
import { chatToolbarOptions } from '@/features/chat/toolbar-actions'
import { availableCodeTheme, codeThemeOptions, defaultCodeTheme } from '@/features/reader/code-themes'
import { briefingOptions, TODAY_STYLES } from '@/features/today/today-types'
import { ThemeSettingsSection } from '@/features/themes/ThemeSettingsSection'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { Button } from '@/components/ui/button'
import { AISettings } from './AISettings'
import { ArchivesManager } from './ArchivesManager'
import { ChatWorkspaceDirSetting } from './ChatWorkspaceDirSetting'
import { StorageManager } from './StorageManager'
import * as libraryAPI from '../../../bindings/github.com/coolerks/Fealdhord/internal/library/service'
import { invalidateRSS } from '@/lib/refresh'
import { notify } from '@/lib/notifications'
import { useQueryClient } from '@tanstack/react-query'
import { ReaderFontSelect } from './ReaderFontSelect'
import { localizedApprovals, approvalPresentations } from '@/features/chat/approval-options'
import { MCPSettings, SkillsSettings } from './AIPlatformSettings'
import { ToolPermissionsSettings } from './ToolPermissionsSettings'
import { ArticleAISettings } from '@/features/article-ai/ArticleAISettings'
import { TranslationSettings } from '@/features/article-ai/TranslationSettings'
import { useWorkspace } from '@/stores/workspace'
import type { SettingsTab } from '@/stores/workspace'
import { preferencesAPI } from '@/lib/preferences'
import type { Preferences } from '@/lib/preferences'
import { RefreshStatus } from '@/features/feeds/RefreshStatus'
import { CategoryManager } from '@/features/categories/CategoryManager'
import { FeedSettings } from '@/features/feeds/FeedSettings'
import { TransferPanel } from '@/features/transfer/TransferPanel'
import { AboutPanel } from './AboutPanel'
import { LogSettings } from './LogSettings'
import { NetworkProxySettings } from './NetworkProxySettings'
import { BackupRestoreSettings } from './BackupRestoreSettings'
import {
  SettingsOverlayContext,
  createOverlayStackManager,
  registerGlobalOverlayCloser,
} from './settings-header-context'

const NotificationSettings = lazy(() => import('./NotificationSettings').then(module => ({ default: module.NotificationSettings })))

type ChoiceRowProps = {
  settingId?: string
  name: string; label: string; value: string; choices: [string, string, IconMeaning][]; onChange: (value: string) => void; disabled?: boolean
}

function ChoiceRow({ settingId, name, label, value, choices, onChange, disabled }: ChoiceRowProps) {
  return (
    <SettingRow settingId={settingId}>
      <FieldLabel id={`${name}-label`} className="font-normal">{label}</FieldLabel>
      <ChoiceTabs disabled={disabled} value={value} onValueChange={onChange} aria-labelledby={`${name}-label`}>
        {choices.map(([key, title, icon]) => <TabsTrigger key={key} value={key}><AnimatedGlyph meaning={icon} />{title}</TabsTrigger>)}
      </ChoiceTabs>
    </SettingRow>
  )
}

function RangeRow({ name, label, value, min, max, step = 1, unit = '', onChange }: {
  name: string; label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (value: number) => void
}) {
  return (
    <div className="space-y-2.5 px-3.5 py-2.5">
      <div className="flex items-center justify-between gap-2">
        <FieldLabel id={name} className="font-normal">{label}</FieldLabel>
        <span className="range-value text-xs">{value}{unit}</span>
      </div>
      <Slider min={min} max={max} step={step} value={[value]}
        thumbProps={{ 'aria-labelledby': name, 'aria-valuetext': unit ? `${value} ${unit}` : undefined }}
        onValueChange={([next]) => { if (Number.isFinite(next)) onChange(next) }} />
    </div>
  )
}

type SectionEntry = { id: SettingsTab; title: string; icon: LucideIcon; meaning: IconMeaning }
type SectionGroup = { label: string; items: SectionEntry[] }

function localizedGroups(t: ReturnType<typeof useUI>): SectionGroup[] {
  return [
    {
      label: t('basic'),
      items: [
        { id: 'general', title: t('general'), icon: SlidersHorizontal, meaning: 'sliders-horizontal' },
        { id: 'appearance', title: t('appearance'), icon: Palette, meaning: 'palette' },
        { id: 'notifications', title: t('notifications'), icon: Bell, meaning: 'bell' },
      ],
    },
    {
      label: t('content'),
      items: [
        { id: 'reader', title: t('reader'), icon: BookOpen, meaning: 'book-text' },
        { id: 'feeds', title: t('feeds'), icon: Rss, meaning: 'radio-tower' },
        { id: 'categories', title: t('categories'), icon: FolderTree, meaning: 'folder-tree' },
      ],
    },
    {
      label: t('extensions'),
      items: [
        { id: 'ai', title: t('ai'), icon: Sparkles, meaning: 'ai' },
        { id: 'chat', title: t('chat'), icon: MessageSquare, meaning: 'message-square' },
        { id: 'article-ai', title: t('article-ai'), icon: Bot, meaning: 'bot' },
        { id: 'translation', title: t('translation'), icon: Languages, meaning: 'languages' },
        { id: 'tool-permissions', title: t('tool-permissions'), icon: ShieldCheck, meaning: 'shield-check' },
        { id: 'mcp', title: 'MCP', icon: Plug, meaning: 'webhook' },
        { id: 'skills', title: 'Skills', icon: Blocks, meaning: 'blocks' },
      ],
    },
    {
      label: t('software'),
      items: [
        { id: 'data', title: t('data'), icon: Database, meaning: 'database-backup' },
        { id: 'backup', title: t('backup'), icon: Cloud, meaning: 'cloud-backup' },
        { id: 'archives', title: t('archives'), icon: Archive, meaning: 'box' },
        { id: 'stats', title: t('stats'), icon: ChartSpline, meaning: 'chart-spline' },
        { id: 'logs', title: t('logs'), icon: ScrollText, meaning: 'file-text' },
        { id: 'about', title: t('about'), icon: Info, meaning: 'circle-help' },
      ],
    },
  ]
}
const chatRetryOptions = (t: ReturnType<typeof useUI>) => Array.from({ length: 11 }, (_, count) => ({
  value: String(count),
  label: count === 0 ? t('chatPref_never') : t('chatPref_times', {total:String(count)}),
}))

export function SettingsDialog({ sidebar, motionMode }: {
  sidebar: HTMLElement | null
  motionMode: ReturnType<typeof effectiveMotion>
}) {
  const t = useUI()
  const language = useLanguage()
  const sectionGroups = localizedGroups(t)
  const allSections = sectionGroups.flatMap(group => group.items)
  const preferences = useWorkspace(state => state.preferences)
  const fullscreen = useWorkspace(state => state.settingsPresentation === 'full')
  const close = useWorkspace(state => state.closeSettings)
  const tab = useWorkspace(state => availableSetting(state.settingsTab) ? state.settingsTab : 'general')
  const settingsHighlight = useWorkspace(state => state.settingsHighlight)
  const clearSettingsHighlight = useWorkspace(state => state.clearSettingsHighlight)
  const patch = useWorkspace(state => state.patch)
  const saveStatus = useWorkspace(state => state.saveStatus)
  const saveError = useWorkspace(state => state.saveError)
  const retrySave = useWorkspace(state => state.retrySave)
  const initialize = useWorkspace(state => state.initialize)
  const [reloadError, setReloadError] = useState('')
  const [sidebarDraft, setSidebarDraft] = useState<number | null>(null)
  const [settingsSearch, setSettingsSearch] = useState('')
  const [searchActiveIndex, setSearchActiveIndex] = useState(0)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const workspaceSidebar = useRef<HTMLElement>(null)
  const workspaceMain = useRef<HTMLElement>(null)
  const [contentHost] = useState(() => document.createElement('div'))
  const bodySectionRef = useRef<HTMLElement | null>(null)
  const previousTab = useRef(tab)
  const attachContent = useCallback((section: HTMLElement | null) => {
    bodySectionRef.current = section
    section?.append(contentHost)
  }, [contentHost])

  const trimmedSettingsSearch = settingsSearch.trim()
  const matchedSettings = useMemo(
    () => (trimmedSettingsSearch ? searchSettingsRegistry(trimmedSettingsSearch, t) : []),
    [trimmedSettingsSearch, t],
  )

  // 设置页内按 Cmd/Ctrl+F 或 / 快速聚焦侧栏搜索框
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing || event.defaultPrevented) return
      if (useWorkspace.getState().paletteOpen) return
      const mod = desktopPlatform() === 'mac' ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey
      if (mod && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'f') {
        event.preventDefault()
        searchInputRef.current?.focus()
        searchInputRef.current?.select()
        return
      }
      if (!event.metaKey && !event.ctrlKey && !event.altKey && event.key === '/') {
        const target = event.target
        if (target instanceof Element && target.closest('input, textarea, select, [contenteditable=true]')) return
        event.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // 独立管理设置项闪烁高亮的生命周期，避免 clearSettingsHighlight() 触发 cleanup 提前移除动画
  const flashStateRef = useRef<{ el: HTMLElement | null; timer?: number }>({ el: null })
  useEffect(() => {
    const state = flashStateRef.current
    return () => {
      if (state.timer) window.clearTimeout(state.timer)
      state.el?.classList.remove('setting-search-flash')
      state.el = null
    }
  }, [])

  // 选中具体设置项后自动滚动并短暂高亮定位（通过 MutationObserver 覆盖异步懒加载子页，1.5s 兜底超时）
  useEffect(() => {
    if (!settingsHighlight || settingsHighlight.tab !== tab) return
    let cancelled = false
    let observer: MutationObserver | null = null
    let timeoutId = 0

    const findTarget = (): HTMLElement | null => {
      const container = bodySectionRef.current
      if (!container) return null
      if (settingsHighlight.settingId) {
        const byId = container.querySelector<HTMLElement>(`[data-setting-id="${CSS.escape(settingsHighlight.settingId)}"]`)
        if (byId) return byId
      }
      if (settingsHighlight.matchText) {
        const needle = settingsHighlight.matchText.toLowerCase()
        const candidates = container.querySelectorAll<HTMLElement>('h2, h3, label, [data-slot="field-label"], span, p')
        for (const el of candidates) {
          if (el.textContent?.trim().toLowerCase().includes(needle)) {
            return el.closest<HTMLElement>('[data-setting-row], section') ?? el
          }
        }
      }
      return null
    }

    const focusTarget = (targetEl: HTMLElement) => {
      targetEl.scrollIntoView({ behavior: motionMode === 'off' ? 'auto' : 'smooth', block: 'center' })
      if (motionMode !== 'off') {
        const prev = flashStateRef.current
        if (prev.timer) window.clearTimeout(prev.timer)
        prev.el?.classList.remove('setting-search-flash')

        targetEl.classList.remove('setting-search-flash')
        void targetEl.offsetWidth
        targetEl.classList.add('setting-search-flash')
        prev.el = targetEl
        prev.timer = window.setTimeout(() => {
          if (prev.el === targetEl) {
            targetEl.classList.remove('setting-search-flash')
            prev.el = null
            prev.timer = undefined
          }
        }, 1350)
      }
    }

    const stopWatching = () => {
      observer?.disconnect()
      observer = null
      if (timeoutId) {
        window.clearTimeout(timeoutId)
        timeoutId = 0
      }
    }

    const tryLocate = () => {
      if (cancelled) return true
      const targetEl = findTarget()
      if (!targetEl) return false
      stopWatching()
      focusTarget(targetEl)
      clearSettingsHighlight()
      return true
    }

    const rafId = requestAnimationFrame(() => {
      if (tryLocate()) return
      const container = bodySectionRef.current
      if (!container) {
        clearSettingsHighlight()
        return
      }
      observer = new MutationObserver(() => {
        tryLocate()
      })
      observer.observe(container, { childList: true, subtree: true })
      timeoutId = window.setTimeout(() => {
        stopWatching()
        if (!cancelled) clearSettingsHighlight()
      }, 1500)
    })

    return () => {
      cancelled = true
      cancelAnimationFrame(rafId)
      stopWatching()
    }
  }, [settingsHighlight, tab, motionMode, clearSettingsHighlight])
  useLayoutEffect(() => {
    if (previousTab.current === tab) return
    previousTab.current = tab
    const scroller = bodySectionRef.current
    if (scroller) scroller.scrollTop = 0
    if (motionMode === 'off' || !contentHost.animate) return
    const offset = motionMode === 'full' ? SHIFT_SM : 0
    const anim = contentHost.animate(
      [
        { opacity: 0, ...(offset ? { translate: `0 ${offset}px` } : {}) },
        { opacity: 1, ...(offset ? { translate: '0 0' } : {}) },
      ],
      { duration: motionMode === 'subtle' ? 100 : DURATION_FAST, easing: EASE_STANDARD_CSS },
    )
    return () => anim.cancel()
  }, [contentHost, motionMode, tab])
  const animateEntry = useEffectEvent(() =>
    animateWorkspaceEntry([workspaceSidebar.current?.hasAttribute('inert') ? null : workspaceSidebar.current, workspaceMain.current], motionMode, 6),
  )
  useLayoutEffect(() => {
    if (!fullscreen || !sidebar) return
    const back = sidebar.querySelector<HTMLElement>('#settings-back')
    const target = back?.closest('[inert]') ? document.getElementById('sidebar-toggle') : back
    target?.focus({ preventScroll: true })
    return animateEntry()
  }, [fullscreen, sidebar])
  const [overlayHost, setOverlayHost] = useState<HTMLDivElement | null>(null)
  const [overlayCount, setOverlayCount] = useState(0)
  const overlayManager = useMemo(() => createOverlayStackManager(setOverlayCount), [])
  useEffect(
    () => registerGlobalOverlayCloser(overlayManager.closeTopOverlay),
    [overlayManager],
  )
  const hasOverlay = overlayCount > 0
  const overlayContextValue = useMemo(
    () => ({
      overlayHost,
      fullscreen,
      hasOverlay,
      registerOverlay: overlayManager.registerOverlay,
      closeTopOverlay: overlayManager.closeTopOverlay,
    }),
    [overlayHost, fullscreen, hasOverlay, overlayManager],
  )

  const systemDark = useMediaQuery('(prefers-color-scheme: dark)')
  const codeThemes = useMemo(
    () => codeThemeOptions.map(option => option.value === defaultCodeTheme ? { ...option, label: t('layout_followApp') } : option),
    [t],
  )
  if (!preferences) return null
  const set = <K extends keyof Preferences>(key: K, value: Preferences[K]) => patch({ [key]: value })
  const title = allSections.find(section => section.id === tab)?.title
  const dialogCollapsed = Boolean(preferences.settings_sidebar_collapsed)
  const fullCollapsed = Boolean(preferences.sidebar_collapsed)
  const width = sidebarDraft ?? preferences.settings_sidebar_width ?? 220
  const toggle = <SemanticButton id="settings-sidebar-toggle" icon={dialogCollapsed ? PanelLeftOpen : PanelLeftClose}
    label={dialogCollapsed ? t('general_expand') : t('general_collapse')} meaning={dialogCollapsed ? 'expand' : 'collapse'}
    aria-expanded={!dialogCollapsed} aria-controls="settings-dialog-sidebar"
    onClick={() => set('settings_sidebar_collapsed', !dialogCollapsed)} />
  const selectMatchedSetting = (entry: (typeof matchedSettings)[number]['item']) => {
    useWorkspace.getState().showSettings(entry.tab, { settingId: entry.id, matchText: entry.matchText })
  }

  const settingsSearchBox = (
    <div className={fullscreen ? 'px-3 pt-1 pb-2' : 'pe-1 pb-2'}>
      <div className={fullscreen ? 'relative mx-[1px] flex items-center' : 'relative flex items-center'}>
        <Search className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground" aria-hidden="true" />
        <Input
          ref={searchInputRef}
          id="settings-search"
          type="text"
          value={settingsSearch}
          onChange={e => {
            setSettingsSearch(e.target.value)
            setSearchActiveIndex(0)
          }}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing) return
            if (event.key === 'Escape') {
              if (settingsSearch) {
                event.preventDefault()
                event.stopPropagation()
                setSettingsSearch('')
              }
              return
            }
            if (!matchedSettings.length) return
            if (event.key === 'ArrowDown') {
              event.preventDefault()
              setSearchActiveIndex(i => (i + 1) % matchedSettings.length)
            } else if (event.key === 'ArrowUp') {
              event.preventDefault()
              setSearchActiveIndex(i => (i - 1 + matchedSettings.length) % matchedSettings.length)
            } else if (event.key === 'Enter') {
              event.preventDefault()
              const target = matchedSettings[searchActiveIndex] ?? matchedSettings[0]
              if (target) selectMatchedSetting(target.item)
            }
          }}
          placeholder={t('searchSettings') + '…'}
          aria-label={t('searchSettings')}
          className="h-8 pl-8 pr-7 text-[13px]"
        />
        {settingsSearch && (
          <button
            type="button"
            aria-label={t('general_clear')}
            onClick={() => {
              setSettingsSearch('')
              setSearchActiveIndex(0)
              searchInputRef.current?.focus()
            }}
            className="absolute right-1.5 inline-flex size-5 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
    </div>
  )

  const navigation = trimmedSettingsSearch ? (
    <nav aria-label={t('general_results')} className={fullscreen ? 'settings-workspace-nav' : 'settings-nav'}>
      {matchedSettings.length === 0 ? (
        <p className="px-2.5 py-6 text-center text-xs text-muted-foreground">{t('general_none')}</p>
      ) : (
        <div className="settings-nav-items space-y-0.5">
          {matchedSettings.map(({ item, ranges }, index) => {
            const active = index === searchActiveIndex
            return (
              <Button
                key={item.id}
                variant={active ? 'secondary' : 'ghost'}
                className="h-auto w-full flex-col items-start gap-0.5 px-2.5 py-1.5 text-left font-normal"
                onMouseEnter={() => setSearchActiveIndex(index)}
                onClick={() => selectMatchedSetting(item)}
              >
                <HighlightText text={item.label} ranges={ranges} className="w-full truncate text-[13px]" />
                <span className="text-[11px] text-muted-foreground">
                  {item.groupLabel} · {item.tabTitle}
                </span>
              </Button>
            )
          })}
        </div>
      )}
    </nav>
  ) : (
    <nav aria-label={t('sections')} className={fullscreen ? 'settings-workspace-nav' : 'settings-nav'} onKeyDown={moveSidebarFocus}>
      {sectionGroups.map(group => (
        <div key={group.items[0].id} className="settings-nav-group">
          <div className="settings-nav-heading">{group.label}</div>
          <div className="settings-nav-items">
            {group.items.filter(item => availableSetting(item.id)).map(({ id, title: itemTitle, icon: Icon, meaning }) => (
              <Button
                key={id}
                variant={fullscreen ? 'ghost' : (tab === id ? 'secondary' : 'ghost')}
                className={fullscreen ? (tab === id ? 'nav-item is-current' : 'nav-item') : 'relative isolate w-full justify-start gap-2.5 text-[13px] font-normal'}
                data-navigation={id}
                aria-current={fullscreen && tab === id ? 'page' : undefined}
                aria-pressed={fullscreen ? undefined : tab === id}
                onClick={() => useWorkspace.setState({ settingsTab: id })}
              >
                {tab === id && (
                  <motion.span
                    aria-hidden="true"
                    className="nav-selected-surface"
                    layoutId={fullscreen ? 'settings-active-section-full' : 'settings-active-section-dialog'}
                    transition={motionMode === 'full' ? SPRING_SNAPPY : { duration: 0 }}
                  />
                )}
                <AnimatedGlyph icon={Icon} meaning={meaning} />
                <span className="truncate">{itemTitle}</span>
              </Button>
            ))}
          </div>
        </div>
      ))}
    </nav>
  )
  const platform = desktopPlatform()
  const effectiveDark = preferences.theme === 'dark' || ((preferences.theme || 'system') === 'system' && systemDark)
  const activeThemeID = (effectiveDark ? preferences.dark_theme_id : preferences.light_theme_id) || 'default'
  const isDefaultThemeActive = activeThemeID === 'default'
  const showWindowMaterialToggle = isDefaultThemeActive && (platform === 'windows' || platform === 'mac')
  const defaultThemeCustomized =
    (preferences.default_theme_radius && preferences.default_theme_radius !== 'default') ||
    (preferences.default_theme_accent && preferences.default_theme_accent !== 'default') ||
    (preferences.default_theme_surface && preferences.default_theme_surface !== 'default') ||
    (preferences.default_theme_nav_style && preferences.default_theme_nav_style !== 'default') ||
    (preferences.default_theme_density && preferences.default_theme_density !== 'default') ||
    (showWindowMaterialToggle && preferences.window_translucent_material === false)

  const body = (
    <section
      ref={attachContent}
      className="settings-body"
      data-platform={platform}
      aria-label={title}
      inert={hasOverlay}
      aria-hidden={hasOverlay || undefined}
    />
  )
  const content = createPortal(
    <div className="@container space-y-6">
      {tab === 'general' && <>
        <SettingSection title={t('general_window')}>
          <SettingCard>
            <SettingRow settingId="general:language">
              <FieldLabel htmlFor="interface-language" className="font-normal">{t('language')}</FieldLabel>
              <SearchableSelect id="interface-language" label={t('language')} className="w-48" value={language}
                options={[{ value: 'system', label: t('system'), keywords: ['system', '跟随系统'] }, ...languageOptions]}
                alwaysShowSearch onValueChange={choose} />
            </SettingRow>
            <ChoiceRow settingId="general:open-mode" name="settings-open-mode" label={t('general_open')} value={preferences.settings_open_mode ?? 'full'}
              choices={[['full', t('general_full'), 'maximize'], ['dialog', t('general_dialog'), 'layers']]}
              onChange={value => set('settings_open_mode', value)} />
            {!webMode && <ChoiceRow settingId="general:window-close" name="window-close" label={t('general_close')} value={preferences.quit_on_window_close ? 'quit' : 'background'}
              choices={[['background', t('general_background'), 'minimize'], ['quit', t('general_quit'), 'x']]}
              onChange={value => set('quit_on_window_close', value === 'quit')} />}
            <SettingRow settingId="general:command-palette-tabs">
              <FieldLabel htmlFor="command-palette-show-tabs" className="font-normal">{t('general_tabs')}</FieldLabel>
              <Switch id="command-palette-show-tabs" checked={preferences.command_palette_show_tabs ?? true}
                onCheckedChange={value => set('command_palette_show_tabs', value)} />
            </SettingRow>
            <SettingRow settingId="general:search-jump-to-match">
              <FieldLabel htmlFor="search-jump-to-match" className="font-normal">{t('general_searchJump')}</FieldLabel>
              <Switch id="search-jump-to-match" checked={preferences.search_jump_to_match ?? true}
                onCheckedChange={value => set('search_jump_to_match', value)} />
            </SettingRow>
            <SettingRow>
              <FieldLabel htmlFor="selection-toolbar-enabled" className="font-normal">{t('general_selection')}</FieldLabel>
              <Switch id="selection-toolbar-enabled" checked={preferences.selection_toolbar_enabled ?? true}
                onCheckedChange={value => set('selection_toolbar_enabled', value)} />
            </SettingRow>
            <SettingRow settingId="general:clipboard-watch">
              <FieldLabel htmlFor="clipboard-watch-enabled" className="font-normal">{t('general_clipboard')}</FieldLabel>
              <Switch id="clipboard-watch-enabled" checked={Boolean(preferences.clipboard_watch_enabled)}
                onCheckedChange={value => set('clipboard_watch_enabled', value)} />
            </SettingRow>
          </SettingCard>
        </SettingSection>
        <AccessSettings />
        {!webMode && <NetworkProxySettings />}
      </>}
      {tab === 'appearance' && <>
        <SettingSection title={t('look_heading')}>
          <SettingCard>
            <ChoiceRow settingId="appearance:theme-mode" name="theme" label={t('look_theme')} value={preferences.theme}
              choices={[['light', t('look_light'), 'sun'], ['dark', t('look_dark'), 'moon'], ['system', t('system'), 'monitor-cog']]}
              onChange={value => set('theme', value)} />
            <ChoiceRow settingId="appearance:animation" name="animation" label={t('look_animation')} value={preferences.animation}
              choices={[['full', t('look_full'), 'sparkles'], ['subtle', t('look_subtle'), 'circle-dashed'], ['off', t('reply_off'), 'x']]}
              onChange={value => set('animation', value)} />
            <SettingRow>
              <FieldLabel htmlFor="system-motion" className="font-normal">{t('look_motion')}</FieldLabel>
              <Switch id="system-motion" checked={preferences.follow_system_reduce_motion}
                onCheckedChange={value => set('follow_system_reduce_motion', value)} />
            </SettingRow>
          </SettingCard>
        </SettingSection>
        {isDefaultThemeActive && (
          <SettingSection
            settingId="appearance:default-theme" title={t('look_style')}
            actions={
              <Button
                size="sm"
                variant="ghost"
                disabled={!defaultThemeCustomized}
                onClick={() => patch({
                  default_theme_radius: 'default',
                  default_theme_accent: 'default',
                  default_theme_surface: 'default',
                  default_theme_nav_style: 'default',
                  default_theme_density: 'default',
                  window_translucent_material: true,
                })}
              >
                {t('look_reset')}
              </Button>
            }
          >
            <SettingCard>
              <SettingRow>
                <FieldLabel htmlFor="default-theme-radius" className="font-normal">{t('look_radius')}</FieldLabel>
                <SearchableSelect
                  id="default-theme-radius"
                  label={t('look_radius')}
                  className="min-w-44"
                  value={preferences.default_theme_radius || 'default'}
                  options={[
                    { value: 'default', label: t('look_default') },
                    { value: 'sharp', label: t('look_sharp') },
                    { value: 'rounded', label: t('look_rounded') },
                    { value: 'pill', label: t('look_pill') },
                  ]}
                  onValueChange={value => set('default_theme_radius', value)}
                />
              </SettingRow>
              <SettingRow>
                <FieldLabel htmlFor="default-theme-accent" className="font-normal">{t('look_accent')}</FieldLabel>
                <SearchableSelect
                  id="default-theme-accent"
                  label={t('look_accent')}
                  className="min-w-44"
                  value={preferences.default_theme_accent || 'default'}
                  options={[
                    { value: 'default', label: t('look_default'), graphic: <span className="size-2.5 rounded-full bg-foreground/70 shrink-0" /> },
                    { value: 'cinnabar', label: t('look_red'), graphic: <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: '#b83b2d' }} /> },
                    { value: 'cobalt', label: t('look_blue'), graphic: <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: '#2563eb' }} /> },
                    { value: 'jade', label: t('look_green'), graphic: <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: '#1f7a5c' }} /> },
                    { value: 'amber', label: t('look_amber'), graphic: <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: '#a96014' }} /> },
                    { value: 'violet', label: t('look_violet'), graphic: <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: '#6d4aff' }} /> },
                    { value: 'rose', label: t('look_rose'), graphic: <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: '#be3e68' }} /> },
                  ]}
                  onValueChange={value => set('default_theme_accent', value)}
                />
              </SettingRow>
              <SettingRow>
                <FieldLabel htmlFor="default-theme-surface" className="font-normal">{t('look_surface')}</FieldLabel>
                <SearchableSelect
                  id="default-theme-surface"
                  label={t('look_surface')}
                  className="min-w-44"
                  value={preferences.default_theme_surface || 'default'}
                  options={[
                    { value: 'default', label: t('look_default') },
                    { value: 'outlined', label: t('look_outline') },
                    { value: 'elevated', label: t('look_shadow') },
                    { value: 'borderless', label: t('look_minimal') },
                  ]}
                  onValueChange={value => set('default_theme_surface', value)}
                />
              </SettingRow>
              <SettingRow>
                <FieldLabel htmlFor="default-theme-nav-style" className="font-normal">{t('look_selected')}</FieldLabel>
                <SearchableSelect
                  id="default-theme-nav-style"
                  label={t('look_selected')}
                  className="min-w-44"
                  value={preferences.default_theme_nav_style || 'default'}
                  options={[
                    { value: 'default', label: t('look_default') },
                    { value: 'bar', label: t('look_bar') },
                    { value: 'solid', label: t('look_solid') },
                    { value: 'outline', label: t('look_border') },
                  ]}
                  onValueChange={value => set('default_theme_nav_style', value)}
                />
              </SettingRow>
              <SettingRow>
                <FieldLabel htmlFor="default-theme-density" className="font-normal">{t('look_density')}</FieldLabel>
                <SearchableSelect
                  id="default-theme-density"
                  label={t('look_density')}
                  className="min-w-44"
                  value={preferences.default_theme_density || 'default'}
                  options={[
                    { value: 'default', label: t('look_default') },
                    { value: 'compact', label: t('look_compact') },
                    { value: 'spacious', label: t('look_spacious') },
                  ]}
                  onValueChange={value => set('default_theme_density', value)}
                />
              </SettingRow>
              {showWindowMaterialToggle && (
                <SettingRow>
                  <FieldLabel htmlFor="window-translucent-material" className="font-normal">
                    {platform === 'windows' ? t('look_acrylic') : t('look_glass')}
                  </FieldLabel>
                  <Switch
                    id="window-translucent-material"
                    checked={preferences.window_translucent_material ?? true}
                    onCheckedChange={value => set('window_translucent_material', value)}
                  />
                </SettingRow>
              )}
            </SettingCard>
          </SettingSection>
        )}
        <ThemeSettingsSection
          lightThemeId={preferences.light_theme_id || 'default'}
          darkThemeId={preferences.dark_theme_id || 'default'}
          appearance={preferences.theme}
          onSelectThemes={(lightId, darkId) => patch({
            ...(lightId && { light_theme_id: lightId }),
            ...(darkId && { dark_theme_id: darkId }),
          })}
        />
      </>}
      {tab === 'reader' && <>
        <SettingSection settingId="reader:startup" title={t('layout_startup')}>
          <SettingCard>
            <SettingRow>
              <FieldLabel htmlFor="default-startup-scope" className="font-normal">{t('layout_initial')}</FieldLabel>
              <SearchableSelect id="default-startup-scope" label={t('layout_initial')} className="min-w-44"
                value={preferences.default_startup_scope || ''}
                options={[
                  { value: '', label: t('layout_restore') },
                  { value: 'today', label: t('layout_today') },
                  { value: 'all', label: t('cmd_all') },
                  { value: 'unread', label: t('unread') },
                  { value: 'featured', label: t('nav_featured') },
                ]}
                onValueChange={value => set('default_startup_scope', value)} />
            </SettingRow>
            <SettingRow>
              <FieldLabel htmlFor="today-style" className="font-normal">{t('layout_style')}</FieldLabel>
              <SearchableSelect id="today-style" label={t('layout_style')} className="min-w-44"
                value={preferences.today_style || 'bento'}
                options={TODAY_STYLES.map(s => ({ value: s.id, label: t(`layout_${s.id}`), description: t(`font_${s.id}`) }))}
                onValueChange={value => set('today_style', value)} />
            </SettingRow>
            <SettingRow>
              <FieldLabel htmlFor="today-briefing-refresh" className="font-normal">{t('layout_refresh')}</FieldLabel>
              <SearchableSelect id="today-briefing-refresh" label={t('layout_refresh')} className="min-w-44"
                value={String(preferences.today_briefing_refresh_hours ?? 0)}
                options={briefingOptions(t)}
                onValueChange={value => set('today_briefing_refresh_hours', Number(value) || 0)} />
            </SettingRow>
          </SettingCard>
        </SettingSection>
        <SettingSection settingId="reader:list-view" title={t('layout_views')}>
          <SettingCard>
            <ChoiceRow name="view" label={t('layout_view')} value={preferences.article_view_mode}
              choices={[['list', t('layout_list'), 'list'], ['masonry', t('layout_masonry'), 'grid']]}
              onChange={value => set('article_view_mode', value)} />
            <ChoiceRow name="density" label={t('layout_density')} value={preferences.list_density}
              choices={[['compact', t('look_compact'), 'minimize'], ['comfortable', t('layout_comfortable'), 'maximize']]}
              onChange={value => set('list_density', value)} />
            <ChoiceRow name="ratio" label={t('layout_images')} value={preferences.masonry_image_mode}
              choices={[['original_ratio', t('layout_ratio'), 'maximize'], ['cropped', t('layout_crop'), 'scan-text']]}
              onChange={value => set('masonry_image_mode', value)} />
            <SettingRow>
              <FieldLabel htmlFor="list-show-translated" className="font-normal">{t('layout_show')}</FieldLabel>
              <Switch id="list-show-translated" checked={preferences.list_show_translated}
                onCheckedChange={value => set('list_show_translated', value)} />
            </SettingRow>
          </SettingCard>
        </SettingSection>
        <SettingSection settingId="reader:typography" title={t('layout_typography')}>
          <SettingCard>
            <ChoiceRow name="reader-open-mode" label={t('layout_click')} value={preferences.reader_open_mode}
              choices={[['feed', t('action_feed'), 'book-text'], ['full', t('action_reader'), 'scan-text']]}
              onChange={value => set('reader_open_mode', value)} />
            <ChoiceRow name="reader-translation-display" label={t('tools_mode')} value={preferences.reader_translation_display || 'bilingual'}
              choices={[['bilingual', t('tools_bilingual'), 'languages'], ['translated', t('layout_translation'), 'book-text'], ['original', t('layout_source'), 'book']]}
              onChange={value => set('reader_translation_display', value)} />
            <ChoiceRow name="reader-layout" label={t('layout_layout')} value={preferences.reader_layout === 'fill' ? 'fill' : 'drawer'}
              choices={[['fill', t('layout_fill'), 'maximize'], ['drawer', t('layout_drawer'), 'panel-right-open']]}
              onChange={value => set('reader_layout', value)} />
            <SettingRow>
              <FieldLabel htmlFor="reader-font" className="font-normal">{t('layout_font')}</FieldLabel>
              <ReaderFontSelect
                value={preferences.reader_font_family || 'default'}
                onChange={value => set('reader_font_family', value)}
              />
            </SettingRow>
            <RangeRow name="font-size" label={t('layout_size')} value={preferences.reader_font_size} min={14} max={24} unit="px"
              onChange={value => set('reader_font_size', value)} />
            <RangeRow name="line-height" label={t('layout_height')} value={preferences.reader_line_height} min={1.4} max={2} step={.1}
              onChange={value => set('reader_line_height', value)} />
            <RangeRow name="reader-width" label={t('layout_width')} value={preferences.reader_width} min={680} max={760} step={20} unit="px"
              onChange={value => set('reader_width', value)} />
            <SettingRow>
              <FieldLabel htmlFor="reader-code-theme" className="font-normal">{t('layout_code')}</FieldLabel>
              <SearchableSelect id="reader-code-theme" label={t('layout_code')} className="min-w-44"
                options={codeThemes}
                value={availableCodeTheme(preferences.reader_code_theme)}
                onValueChange={value => set('reader_code_theme', value)} />
            </SettingRow>
          </SettingCard>
        </SettingSection>
        <SettingSection settingId="reader:auto-read" title={t('layout_interaction')}>
          <SettingCard>
            <SettingRow>
              <FieldLabel htmlFor="article-copy-format" className="font-normal">{t('layout_copy')}</FieldLabel>
              <SearchableSelect
                id="article-copy-format"
                label={t('layout_defaultCopy')}
                className="min-w-44"
                value={preferences.article_copy_format || 'default'}
                options={[
                  { value: 'default', label: t('layout_keep') },
                  { value: 'plain', label: t('layout_plain') },
                  { value: 'rich', label: t('layout_rich') },
                  { value: 'markdown', label: t('layout_markdown') },
                ]}
                onValueChange={value => set('article_copy_format', value)}
              />
            </SettingRow>
            <SettingRow>
              <FieldLabel htmlFor="highlight-hover-note" className="font-normal">{t('layout_hover')}</FieldLabel>
              <Switch id="highlight-hover-note" checked={preferences.highlight_hover_note_enabled ?? true}
                onCheckedChange={value => set('highlight_hover_note_enabled', value)} />
            </SettingRow>
            <SettingRow>
              <FieldLabel htmlFor="reader-auto-read" className="font-normal">{t('layout_read')}</FieldLabel>
              <Switch id="reader-auto-read" checked={preferences.reader_auto_read}
                onCheckedChange={value => set('reader_auto_read', value)} />
            </SettingRow>
          </SettingCard>
        </SettingSection>
        <AutoReadSettingsSection preferences={preferences} onPatch={set} />
        <SettingSection settingId="reader:outline-toolbar" title={t('layout_outline')}>
          <SettingCard>
            <ChoiceRow name="reader-outline" label={t('reader_outline')} value={preferences.reader_outline}
              choices={[['ticks', t('layout_ticks'), 'list'], ['auto', t('layout_auto'), 'maximize'], ['fixed', t('layout_fixed'), 'panel-right-open'], ['hidden', t('layout_hidden'), 'x']]}
              onChange={value => set('reader_outline', value)} />
            <SettingRow>
              <FieldLabel htmlFor="reader-toolbar-pinned" className="font-normal">{t('layout_pins')}</FieldLabel>
              <SearchableSelect id="reader-toolbar-pinned" label={t('layout_pins')} className="min-w-44"
                options={readerToolbarOptions.map(item => ({...item, label: t(`action_${item.value}`)}))}
                value={preferences.reader_toolbar_pinned}
                multipleDisplay="placeholder"
                placeholder={preferences.reader_toolbar_pinned.length ? t('layout_pinned', {total: String(preferences.reader_toolbar_pinned.length)}) : t('layout_more')}
                onValueChange={id => {
                  const pinned = preferences.reader_toolbar_pinned
                  set('reader_toolbar_pinned', pinned.includes(id) ? pinned.filter(item => item !== id) : [...pinned, id])
                }} />
            </SettingRow>
          </SettingCard>
        </SettingSection>
        <SettingSection settingId="reader:image-viewer" title={t('layout_viewer')}>
          <SettingCard>
            <ChoiceRow name="reader-image-wheel" label={t('layout_wheel')} value={preferences.reader_image_wheel}
              choices={[['zoom', t('layout_zoom'), 'scan-text'], ['navigate', t('layout_navigate'), 'layers']]}
              onChange={value => set('reader_image_wheel', value)} />
            <SettingRow>
              <FieldLabel htmlFor="reader-image-backdrop-close" className="font-normal">{t('layout_backdrop')}</FieldLabel>
              <Switch id="reader-image-backdrop-close" checked={preferences.reader_image_backdrop_close}
                onCheckedChange={value => set('reader_image_backdrop_close', value)} />
            </SettingRow>
          </SettingCard>
        </SettingSection>
      </>}
      {tab === 'feeds' && <>
        <FeedPreferences />
        <FeedSettings />
      </>}
      {tab === 'notifications' && <>
        <NotificationPreferences
          systemMode={preferences.system_notification_mode || 'background'}
          bellBadgeMode={preferences.bell_badge_mode || 'count'}
          aiCompletionEnabled={preferences.ai_completion_notifications_enabled ?? true}
          refreshEnabled={preferences.refresh_notifications_enabled}
          autoDismiss={preferences.refresh_toast_auto_dismiss}
          patch={patch}
        />
        <SettingSection settingId="notifications:share" title={t('chatPref_share')}>
          <SettingCard>
            <IntegerPreference id="article-share-default-count" label={t('chatPref_amount')}
              value={preferences.article_share_count} max={maxArticleShareCount} onChange={value => set('article_share_count', value)} />
            <IntegerPreference id="article-share-summary-limit" label={t('chatPref_length')}
              value={preferences.article_share_summary_limit} max={maxArticleShareSummaryLimit} onChange={value => set('article_share_summary_limit', value)} />
          </SettingCard>
        </SettingSection>
        <Suspense fallback={null}><NotificationSettings /></Suspense>
      </>}
      {tab === 'data' && <>
        <MediaPreferences />
        <StorageManager />
        <TransferPanel />
      </>}
      {tab === 'backup' && <BackupRestoreSettings />}
      {tab === 'categories' && <CategoryManager />}
      {tab === 'ai' && <AISettings />}
      {tab === 'chat' && <>
        <SettingSection settingId="chat:display" title={t('chatPref_display')}>
          <SettingCard>
            <SettingRow>
              <FieldLabel htmlFor="chat-code-theme" className="font-normal">{t('chatPref_theme')}</FieldLabel>
              <SearchableSelect id="chat-code-theme" label={t('chatPref_theme')} className="min-w-44"
                options={codeThemes}
                value={availableCodeTheme(preferences.chat_code_theme)}
                onValueChange={value => set('chat_code_theme', value)} />
            </SettingRow>
            <SettingRow>
              <FieldLabel htmlFor="chat-file-preview-code-theme" className="font-normal">{t('chatPref_preview')}</FieldLabel>
              <SearchableSelect id="chat-file-preview-code-theme" label={t('chatPref_preview')} className="min-w-44"
                options={codeThemes}
                value={availableCodeTheme(preferences.chat_file_preview_code_theme ?? 'app')}
                onValueChange={value => set('chat_file_preview_code_theme', value)} />
            </SettingRow>
            <SettingRow>
              <FieldLabel htmlFor="chat-toolbar-pinned" className="font-normal">{t('chatPref_pinned')}</FieldLabel>
              <SearchableSelect id="chat-toolbar-pinned" label={t('chatPref_pinned')} className="min-w-44"
                options={chatToolbarOptions.map(({ value }) => ({ value, label: t(`chatPref_${value}`) }))}
                value={preferences.chat_toolbar_pinned ?? ['files']}
                placeholder={(preferences.chat_toolbar_pinned ?? []).length ? t('layout_pinned', {total: String((preferences.chat_toolbar_pinned ?? []).length)}) : t('layout_more')}
                onValueChange={id => {
                  const pinned = preferences.chat_toolbar_pinned ?? ['files']
                  set('chat_toolbar_pinned', pinned.includes(id) ? pinned.filter(item => item !== id) : [...pinned, id])
                }} />
            </SettingRow>
            <SettingRow>
              <FieldLabel htmlFor="chat-show-model-provider" className="font-normal">{t('chatPref_provider')}</FieldLabel>
              <Switch
                id="chat-show-model-provider"
                checked={Boolean(preferences.chat_show_model_provider)}
                onCheckedChange={value => set('chat_show_model_provider', value)}
              />
            </SettingRow>
            <SettingRow>
              <FieldLabel htmlFor="chat-generative-ui" className="font-normal">{t('chatPref_ui')}</FieldLabel>
              <Switch
                id="chat-generative-ui"
                checked={preferences.chat_generative_ui_enabled ?? true}
                onCheckedChange={value => set('chat_generative_ui_enabled', value)}
              />
            </SettingRow>
          </SettingCard>
        </SettingSection>
        <SettingSection settingId="chat:runtime" title={t('chatPref_runtime')}>
          <SettingCard>
            <SettingRow>
              <FieldLabel htmlFor="chat-busy-send-mode" className="font-normal">{t('chatPref_busy')}</FieldLabel>
              <SearchableSelect id="chat-busy-send-mode" label={t('chatPref_busy')} className="min-w-44"
                options={[
                  { value: 'queue', label: t('chatPref_queue') },
                  { value: 'steer', label: t('chatPref_steer') },
                ]}
                value={preferences.chat_busy_send_mode || 'queue'}
                onValueChange={value => set('chat_busy_send_mode', value)} />
            </SettingRow>
            <SettingRow>
              <FieldLabel htmlFor="chat-copy-format" className="font-normal">{t('layout_copy')}</FieldLabel>
              <SearchableSelect
                id="chat-copy-format"
                label={t('chatPref_copy')}
                className="w-56"
                value={preferences.chat_copy_format || 'default'}
                options={[
                  { value: 'default', label: t('layout_keep') },
                  { value: 'plain', label: t('layout_plain') },
                  { value: 'rich', label: t('layout_rich') },
                  { value: 'markdown', label: t('layout_markdown') },
                ]}
                onValueChange={value => set('chat_copy_format', value)}
              />
            </SettingRow>
            <SettingRow>
              <FieldLabel htmlFor="chat-max-retries" className="font-normal">{t('chatPref_retries')}</FieldLabel>
              <SearchableSelect id="chat-max-retries" label={t('chatPref_retries')} className="w-56"
                options={chatRetryOptions(t)}
                value={String(preferences.chat_max_retries ?? 5)}
                onValueChange={value => set('chat_max_retries', Number(value))} />
            </SettingRow>
            <IntegerPreference id="chat-max-model-rounds" label={t('chatPref_rounds')}
              value={preferences.chat_max_model_rounds ?? 200} max={Number.MAX_SAFE_INTEGER}
              onChange={value => set('chat_max_model_rounds', value)} />
            <IntegerPreference id="chat-max-tool-calls" label={t('chatPref_calls')}
              value={preferences.chat_max_tool_calls ?? 300} max={Number.MAX_SAFE_INTEGER}
              onChange={value => set('chat_max_tool_calls', value)} />
          </SettingCard>
        </SettingSection>
        <ChatWorkspaceDirSetting />
      </>}
      {tab === 'article-ai' && <ArticleAISettings />}
      {tab === 'translation' && <TranslationSettings />}
      {tab === 'tool-permissions' && <>
        <SettingSection title={t('chatPref_approvals')}>
          <SettingCard>
            <SettingRow>
              <FieldLabel htmlFor="chat-approval-presentation" className="font-normal">{t('chatPref_presentation')}</FieldLabel>
              <SearchableSelect id="chat-approval-presentation" label={t('chatPref_presentation')} className="w-52"
                options={approvalPresentations.map(item => ({ ...item, label:t(`chatPref_${item.value}`) }))}
                value={preferences.chat_approval_presentation === 'dialog' ? 'dialog' : 'composer'}
                onValueChange={value => set('chat_approval_presentation', value)} />
            </SettingRow>
            <SettingRow>
              <FieldLabel htmlFor="chat-approval-mode" className="font-normal">{t('chatPref_mode')}</FieldLabel>
              <SearchableSelect id="chat-approval-mode" label={t('chatPref_mode')} className="w-52"
                options={localizedApprovals(t)} value={preferences.chat_approval_mode || 'ask'}
                onValueChange={value => set('chat_approval_mode', value)} />
            </SettingRow>
          </SettingCard>
        </SettingSection>
        <ToolPermissionsSettings />
      </>}
      {tab === 'mcp' && <MCPSettings />}
      {tab === 'archives' && <ArchivesManager />}
      {tab === 'stats' && <StatsPanel />}
      {tab === 'skills' && <SkillsSettings />}
      {tab === 'logs' && <LogSettings />}
      {tab === 'about' && <AboutPanel developerMode={preferences.developer_mode}
        onDeveloperModeChange={enabled => set('developer_mode', enabled)} />}
    </div>,
    contentHost,
  )
  const status = (saveStatus !== 'saved' || saveError || reloadError) && (
    <div className="settings-save" aria-live="polite">
      {saveStatus === 'saving' && <span>{t('proxy_saving')}</span>}
      {saveStatus === 'error' && <span>{t('font_unsaved')}</span>}
      {saveError && <>
        <p role="alert">{saveError}</p>
        <Button size="sm" variant="outline" onClick={retrySave}>{t('font_retry')}</Button>
        <Button size="sm" variant="ghost" onClick={() => {
          void preferencesAPI.get().then(snapshot => {
            initialize(snapshot)
            setReloadError('')
          }).catch(() => setReloadError(t('font_failed')))
        }}>{t('font_reload')}</Button>
      </>}
      {reloadError && <p role="alert">{reloadError}</p>}
    </div>
  )
  return <SettingsOverlayContext.Provider value={overlayContextValue}>
    {content}
    {fullscreen ? <>
      {sidebar && createPortal(
        <aside ref={workspaceSidebar} id="workspace-sidebar" className="glass-sidebar settings-workspace-sidebar" aria-label={t('general_sidebar')}
          inert={fullCollapsed} aria-hidden={fullCollapsed || undefined}>
          <div className="sidebar-titlebar" />
          <div className="system-nav">
            <SidebarAction id="settings-back" label={t('back')} meaning="chevron-left" shortcut="Escape" onClick={close} />
          </div>
          {settingsSearchBox}
          {navigation}
        </aside>,
        sidebar,
      )}
      <main ref={workspaceMain} className="reading-workspace settings-workspace relative overflow-hidden" aria-label={t('settings')}>
        <header className="workspace-toolbar settings-workspace-heading">
          <h1 className="truncate text-sm font-semibold tracking-[-0.01em]">{title}</h1>
        </header>
        <RefreshStatus />
        {body}
        {status}
        <div ref={setOverlayHost} className="pointer-events-none absolute inset-0 z-20 overflow-hidden" />
      </main>
    </> : (
      <Dialog open onOpenChange={value => { if (!value) close() }}>
        <DialogContent
          aria-describedby={undefined}
          className="settings-dialog"
          onCloseAutoFocus={event => event.preventDefault()}
          onEscapeKeyDown={event => {
            if (overlayManager.closeTopOverlay()) {
              event.preventDefault()
            }
          }}
        >
          <DialogHeader><div className="flex items-center gap-2">{toggle}<DialogTitle>{t('settings')}</DialogTitle></div></DialogHeader>
          <div className="settings-expand">
            <SemanticButton icon={Maximize} meaning="maximize" label={t('general_fullscreen')}
              onClick={() => useWorkspace.setState({ settingsPresentation: 'full' })} />
          </div>
          <RefreshStatus />
          <div className="settings-layout" data-sidebar-collapsed={dialogCollapsed}
            style={{ '--settings-sidebar-width': `${width}px` } as CSSProperties}>
            {!dialogCollapsed && <>
              <div id="settings-dialog-sidebar" className="settings-dialog-sidebar">
                {settingsSearchBox}
                {navigation}
              </div>
              <Splitter label={t('general_resize')} value={width} min={160} max={300} onResize={setSidebarDraft} onCommit={next => {
                set('settings_sidebar_width', next)
                setSidebarDraft(null)
              }} onCollapse={() => {
                set('settings_sidebar_collapsed', true)
                document.getElementById('settings-sidebar-toggle')?.focus()
              }} />
            </>}
            <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
              {body}
              <div ref={setOverlayHost} className="pointer-events-none absolute inset-0 z-20 overflow-hidden" />
            </div>
          </div>
          {status}
        </DialogContent>
      </Dialog>
    )}
  </SettingsOverlayContext.Provider>
}

function IntegerPreference({ id, label, value, max, onChange }: {
  id: string; label: string; value: number; max: number; onChange: (value: number) => void
}) {
  const [draft, setDraft] = useState<string | null>(null)
  return <SettingRow>
    <FieldLabel htmlFor={id} className="font-normal">{label}</FieldLabel>
    <Input id={id} className="w-24" type="number" min={1} max={max} step={1} value={draft ?? value}
      onChange={event => setDraft(event.target.value)}
      onBlur={event => {
        const next = event.currentTarget.valueAsNumber
        if (Number.isInteger(next) && next >= 1 && next <= max && next !== value) onChange(next)
        setDraft(null)
      }}
      onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur() }} />
  </SettingRow>
}

function NotificationPreferences({
  systemMode,
  bellBadgeMode,
  aiCompletionEnabled,
  refreshEnabled,
  autoDismiss,
  patch,
}: {
  systemMode: string
  bellBadgeMode: string
  aiCompletionEnabled: boolean
  refreshEnabled: boolean
  autoDismiss: boolean
  patch: (delta: Partial<Preferences>) => void
}) {
  const t = useUI()
  const [authorizing, setAuthorizing] = useState(false)

  async function selectSystemMode(next: string) {
    if (next === 'off') {
      patch({ system_notification_mode: 'off', notification_mode: 'toast' })
      return
    }
    if (next === 'background' || next === 'always') {
      setAuthorizing(true)
      try {
        if (await Authorize()) {
          patch({ system_notification_mode: next, notification_mode: 'native' })
        } else {
          toast.add({ title: t('prefs_denied'), type: 'error' })
        }
      } catch {
        toast.add({ title: t('prefs_unavailable'), type: 'error' })
      } finally {
        setAuthorizing(false)
      }
    }
  }

  return (
    <SettingSection settingId="notifications:system" title={t('prefs_system')}>
      <SettingCard>
        <ChoiceRow
          name="system-notification-mode"
          label={t('prefs_native')}
          value={systemMode}
          disabled={authorizing}
          choices={[
            ['background', t('prefs_background'), 'monitor-cog'],
            ['always', t('prefs_always'), 'bell'],
            ['off', t('reply_off'), 'x'],
          ]}
          onChange={next => { void selectSystemMode(next) }}
        />
        <ChoiceRow
          name="bell-badge-mode"
          label={t('prefs_badge')}
          value={bellBadgeMode}
          choices={[
            ['count', t('prefs_count'), 'bell'],
            ['dot', t('prefs_dot'), 'circle-help'],
            ['none', t('prefs_none'), 'x'],
          ]}
          onChange={next => patch({ bell_badge_mode: next })}
        />
        <SettingRow>
          <FieldLabel htmlFor="ai-completion-notifications-enabled" className="font-normal">{t('prefs_reply')}</FieldLabel>
          <Switch
            id="ai-completion-notifications-enabled"
            checked={aiCompletionEnabled}
            onCheckedChange={checked => patch({ ai_completion_notifications_enabled: checked })}
          />
        </SettingRow>
        <SettingRow>
          <FieldLabel htmlFor="refresh-notifications-enabled" className="font-normal">{t('prefs_refresh')}</FieldLabel>
          <Switch
            id="refresh-notifications-enabled"
            checked={refreshEnabled}
            onCheckedChange={checked => patch({ refresh_notifications_enabled: checked })}
          />
        </SettingRow>
        {refreshEnabled && (
          <SettingRow>
            <FieldLabel htmlFor="refresh-toast-auto-dismiss" className="font-normal">{t('prefs_dismiss')}</FieldLabel>
            <Switch
              id="refresh-toast-auto-dismiss"
              checked={autoDismiss}
              onCheckedChange={checked => patch({ refresh_toast_auto_dismiss: checked })}
            />
          </SettingRow>
        )}
      </SettingCard>
    </SettingSection>
  )
}

const autoReadPresetDays = [1, 3, 7, 30]

function AutoReadSettingsSection({ preferences, onPatch }: {
  preferences: Preferences
  onPatch: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void
}) {
  const t = useUI()
  const client = useQueryClient()
  const [running, setRunning] = useState(false)
  const [daysDraft, setDaysDraft] = useState<string | null>(null)
  const enabled = Boolean(preferences.auto_read_enabled)
  const days = preferences.auto_read_days || 7
  const basis = preferences.auto_read_basis === 'sort_at' ? 'sort_at' : 'fetched_at'
  const skipFavorites = preferences.auto_read_skip_favorites !== false

  async function runNow() {
    if (running) return
    setRunning(true)
    try {
      const res = await libraryAPI.ApplyAutoRead({
        enabled,
        days,
        basis,
        skip_favorites: skipFavorites,
      })
      if (!res.ok) {
        void notify(res.error?.message || t('prefs_error'), undefined, true)
        return
      }
      const affected = res.data?.affected ?? 0
      if (affected > 0) invalidateRSS(client)
      void notify(affected > 0 ? t('prefs_done', { total: String(affected), count: affected }) : t('prefs_empty'))
    } finally {
      setRunning(false)
    }
  }

  return (
    <SettingSection
      title={t('prefs_auto')}
      actions={
        <Button type="button" size="sm" variant="outline" disabled={running} onClick={() => { void runNow() }}>
          {running ? t('prefs_running') : t('prefs_run')}
        </Button>
      }
    >
      <SettingCard>
        <SettingRow>
          <FieldLabel htmlFor="auto-read-enabled" className="font-normal">{t('prefs_enable')}</FieldLabel>
          <Switch id="auto-read-enabled" checked={enabled} onCheckedChange={value => onPatch('auto_read_enabled', value)} />
        </SettingRow>
        {enabled && (
          <>
            <SettingRow>
              <FieldLabel htmlFor="auto-read-days" className="font-normal">{t('prefs_threshold')}</FieldLabel>
              <div className="flex flex-wrap items-center gap-1.5">
                {autoReadPresetDays.map(preset => (
                  <Button
                    key={preset}
                    type="button"
                    size="xs"
                    variant={days === preset ? 'secondary' : 'outline'}
                    onClick={() => {
                      setDaysDraft(null)
                      onPatch('auto_read_days', preset)
                    }}
                  >
                    {t('prefs_days', {total:String(preset)})}
                  </Button>
                ))}
                <Input
                  id="auto-read-days"
                  type="number"
                  min={1}
                  max={3650}
                  className="h-7 w-20 text-right tabular-nums"
                  aria-label={t('prefs_custom')}
                  value={daysDraft ?? String(days)}
                  onChange={event => {
                    setDaysDraft(event.target.value)
                    const parsed = Math.floor(Number(event.target.value))
                    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 3650) {
                      onPatch('auto_read_days', parsed)
                    }
                  }}
                  onBlur={() => setDaysDraft(null)}
                />
              </div>
            </SettingRow>
            <SettingRow>
              <FieldLabel htmlFor="auto-read-basis" className="font-normal">{t('common_basis')}</FieldLabel>
              <SearchableSelect
                id="auto-read-basis"
                label={t('common_basis')}
                className="min-w-44"
                value={basis}
                options={[
                  { value: 'fetched_at', label: t('prefs_fetched') },
                  { value: 'sort_at', label: t('prefs_published') },
                ]}
                onValueChange={value => {
                  if (value === 'fetched_at' || value === 'sort_at') onPatch('auto_read_basis', value)
                }}
              />
            </SettingRow>
            <SettingRow>
              <FieldLabel htmlFor="auto-read-skip-favorites" className="font-normal">{t('prefs_skip')}</FieldLabel>
              <Switch
                id="auto-read-skip-favorites"
                checked={skipFavorites}
                onCheckedChange={value => onPatch('auto_read_skip_favorites', value)}
              />
            </SettingRow>
          </>
        )}
      </SettingCard>
    </SettingSection>
  )
}
