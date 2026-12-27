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
import { availableCodeTheme, codeThemeOptions } from '@/features/reader/code-themes'
import { BRIEFING_REFRESH_OPTIONS, TODAY_STYLES } from '@/features/today/today-types'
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
import { approvalModes, approvalPresentations } from '@/features/chat/approval-options'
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
const chatRetryOptions = Array.from({ length: 11 }, (_, count) => ({
  value: String(count),
  label: count === 0 ? '不重试' : `${count} 次`,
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

  // 选中具体设置项后自动滚动并短暂高亮定位（异步子页最多重试 6 帧）
  useEffect(() => {
    if (!settingsHighlight || settingsHighlight.tab !== tab) return
    let cancelled = false
    let rafId = 0
    let attempts = 0
    const maxAttempts = 6

    const locate = () => {
      if (cancelled) return
      const container = bodySectionRef.current
      let targetEl: HTMLElement | null = null
      if (container) {
        if (settingsHighlight.settingId) {
          targetEl = container.querySelector<HTMLElement>(`[data-setting-id="${CSS.escape(settingsHighlight.settingId)}"]`)
        }
        if (!targetEl && settingsHighlight.matchText) {
          const needle = settingsHighlight.matchText.toLowerCase()
          const candidates = container.querySelectorAll<HTMLElement>('h2, h3, label, [data-slot="field-label"], span, p')
          for (const el of candidates) {
            if (el.textContent?.trim().toLowerCase().includes(needle)) {
              targetEl = el.closest<HTMLElement>('[data-setting-row], section') ?? el
              break
            }
          }
        }
      }
      if (!targetEl && attempts < maxAttempts) {
        attempts += 1
        rafId = requestAnimationFrame(locate)
        return
      }
      if (targetEl) {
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
      clearSettingsHighlight()
    }

    rafId = requestAnimationFrame(locate)
    return () => {
      cancelled = true
      cancelAnimationFrame(rafId)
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
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)')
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

  const body = <section ref={attachContent} className="settings-body" data-platform={platform} aria-label={title} />
  const content = createPortal(
    <div className="space-y-6">
      {tab === 'general' && <>
        <SettingCard>
          <SettingRow settingId="general:language">
            <FieldLabel htmlFor="interface-language" className="font-normal">{t('language')}</FieldLabel>
            <SearchableSelect id="interface-language" label={t('language')} value={language}
              options={[{ value: 'system', label: t('system'), keywords: ['system', '跟随系统'] }, ...languageOptions]}
              alwaysShowSearch onValueChange={choose} />
          </SettingRow>
        </SettingCard>
        <AccessSettings />
        <SettingSection title={t('general_window')}>
          <SettingCard>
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
        {!webMode && <NetworkProxySettings />}
      </>}
      {tab === 'appearance' && <>
        <SettingSection title="外观与动效">
          <SettingCard>
            <ChoiceRow settingId="appearance:theme-mode" name="theme" label="主题" value={preferences.theme}
              choices={[['light', '浅色', 'sun'], ['dark', '深色', 'moon'], ['system', '跟随系统', 'monitor-cog']]}
              onChange={value => set('theme', value)} />
            <ChoiceRow settingId="appearance:animation" name="animation" label="动画" value={preferences.animation}
              choices={[['full', '完整', 'sparkles'], ['subtle', '轻微', 'circle-dashed'], ['off', '关闭', 'x']]}
              onChange={value => set('animation', value)} />
            <SettingRow>
              <FieldLabel htmlFor="system-motion" className="font-normal">遵从系统减少动态效果</FieldLabel>
              <Switch id="system-motion" checked={preferences.follow_system_reduce_motion}
                onCheckedChange={value => set('follow_system_reduce_motion', value)} />
            </SettingRow>
          </SettingCard>
        </SettingSection>
        {isDefaultThemeActive && (
          <SettingSection
            settingId="appearance:default-theme" title="默认主题样式"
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
                恢复默认
              </Button>
            }
          >
            <SettingCard>
              <SettingRow>
                <FieldLabel htmlFor="default-theme-radius" className="font-normal">圆角风格</FieldLabel>
                <SearchableSelect
                  id="default-theme-radius"
                  label="圆角风格"
                  className="min-w-44"
                  value={preferences.default_theme_radius || 'default'}
                  options={[
                    { value: 'default', label: '默认' },
                    { value: 'sharp', label: '锐利直角' },
                    { value: 'rounded', label: '柔和圆润' },
                    { value: 'pill', label: '胶囊风格' },
                  ]}
                  onValueChange={value => set('default_theme_radius', value)}
                />
              </SettingRow>
              <SettingRow>
                <FieldLabel htmlFor="default-theme-accent" className="font-normal">强调色</FieldLabel>
                <SearchableSelect
                  id="default-theme-accent"
                  label="强调色"
                  className="min-w-44"
                  value={preferences.default_theme_accent || 'default'}
                  options={[
                    { value: 'default', label: '默认', graphic: <span className="size-2.5 rounded-full bg-foreground/70 shrink-0" /> },
                    { value: 'cinnabar', label: '朱砂红', graphic: <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: '#b83b2d' }} /> },
                    { value: 'cobalt', label: '钴蓝', graphic: <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: '#2563eb' }} /> },
                    { value: 'jade', label: '松石绿', graphic: <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: '#1f7a5c' }} /> },
                    { value: 'amber', label: '琥珀金', graphic: <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: '#a96014' }} /> },
                    { value: 'violet', label: '暮紫', graphic: <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: '#6d4aff' }} /> },
                    { value: 'rose', label: '玫瑰绯', graphic: <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: '#be3e68' }} /> },
                  ]}
                  onValueChange={value => set('default_theme_accent', value)}
                />
              </SettingRow>
              <SettingRow>
                <FieldLabel htmlFor="default-theme-surface" className="font-normal">表面与边框</FieldLabel>
                <SearchableSelect
                  id="default-theme-surface"
                  label="表面与边框"
                  className="min-w-44"
                  value={preferences.default_theme_surface || 'default'}
                  options={[
                    { value: 'default', label: '默认' },
                    { value: 'outlined', label: '清晰描边' },
                    { value: 'elevated', label: '轻柔浮影' },
                    { value: 'borderless', label: '无框极简' },
                  ]}
                  onValueChange={value => set('default_theme_surface', value)}
                />
              </SettingRow>
              <SettingRow>
                <FieldLabel htmlFor="default-theme-nav-style" className="font-normal">侧栏选中样式</FieldLabel>
                <SearchableSelect
                  id="default-theme-nav-style"
                  label="侧栏选中样式"
                  className="min-w-44"
                  value={preferences.default_theme_nav_style || 'default'}
                  options={[
                    { value: 'default', label: '默认' },
                    { value: 'bar', label: '左侧色条' },
                    { value: 'solid', label: '实心反色' },
                    { value: 'outline', label: '描边高亮' },
                  ]}
                  onValueChange={value => set('default_theme_nav_style', value)}
                />
              </SettingRow>
              <SettingRow>
                <FieldLabel htmlFor="default-theme-density" className="font-normal">界面密度</FieldLabel>
                <SearchableSelect
                  id="default-theme-density"
                  label="界面密度"
                  className="min-w-44"
                  value={preferences.default_theme_density || 'default'}
                  options={[
                    { value: 'default', label: '默认' },
                    { value: 'compact', label: '紧凑' },
                    { value: 'spacious', label: '宽松' },
                  ]}
                  onValueChange={value => set('default_theme_density', value)}
                />
              </SettingRow>
              {showWindowMaterialToggle && (
                <SettingRow>
                  <FieldLabel htmlFor="window-translucent-material" className="font-normal">
                    {platform === 'windows' ? '窗口亚克力效果' : '侧栏毛玻璃效果'}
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
        <SettingSection settingId="reader:startup" title="启动与 Today">
          <SettingCard>
            <SettingRow>
              <FieldLabel htmlFor="default-startup-scope" className="font-normal">启动默认视图</FieldLabel>
              <SearchableSelect id="default-startup-scope" label="启动默认视图" className="min-w-44"
                value={preferences.default_startup_scope || ''}
                options={[
                  { value: '', label: '恢复上次打开位置' },
                  { value: 'today', label: '今天（Today）' },
                  { value: 'all', label: '全部文章' },
                  { value: 'unread', label: '未读' },
                  { value: 'featured', label: '精选' },
                ]}
                onValueChange={value => set('default_startup_scope', value)} />
            </SettingRow>
            <SettingRow>
              <FieldLabel htmlFor="today-style" className="font-normal">Today 默认风格</FieldLabel>
              <SearchableSelect id="today-style" label="Today 默认风格" className="min-w-44"
                value={preferences.today_style || 'bento'}
                options={TODAY_STYLES.map(s => ({ value: s.id, label: s.label, description: s.description }))}
                onValueChange={value => set('today_style', value)} />
            </SettingRow>
            <SettingRow>
              <FieldLabel htmlFor="today-briefing-refresh" className="font-normal">Today 简报自动刷新</FieldLabel>
              <SearchableSelect id="today-briefing-refresh" label="Today 简报自动刷新" className="min-w-44"
                value={String(preferences.today_briefing_refresh_hours ?? 0)}
                options={BRIEFING_REFRESH_OPTIONS}
                onValueChange={value => set('today_briefing_refresh_hours', Number(value) || 0)} />
            </SettingRow>
          </SettingCard>
        </SettingSection>
        <SettingSection settingId="reader:list-view" title="列表与瀑布流">
          <SettingCard>
            <ChoiceRow name="view" label="默认文章视图" value={preferences.article_view_mode}
              choices={[['list', '列表', 'list'], ['masonry', '瀑布流', 'grid']]}
              onChange={value => set('article_view_mode', value)} />
            <ChoiceRow name="density" label="列表密度" value={preferences.list_density}
              choices={[['compact', '紧凑', 'minimize'], ['comfortable', '舒适', 'maximize']]}
              onChange={value => set('list_density', value)} />
            <ChoiceRow name="ratio" label="瀑布流图片" value={preferences.masonry_image_mode}
              choices={[['original_ratio', '原始比例', 'maximize'], ['cropped', '统一裁剪', 'scan-text']]}
              onChange={value => set('masonry_image_mode', value)} />
            <SettingRow>
              <FieldLabel htmlFor="list-show-translated" className="font-normal">列表显示译文标题与摘要</FieldLabel>
              <Switch id="list-show-translated" checked={preferences.list_show_translated}
                onCheckedChange={value => set('list_show_translated', value)} />
            </SettingRow>
          </SettingCard>
        </SettingSection>
        <SettingSection settingId="reader:typography" title="阅读方式与排版">
          <SettingCard>
            <ChoiceRow name="reader-open-mode" label="点击文章时" value={preferences.reader_open_mode}
              choices={[['feed', '订阅预览', 'book-text'], ['full', '阅读模式', 'scan-text']]}
              onChange={value => set('reader_open_mode', value)} />
            <ChoiceRow name="reader-translation-display" label="译文显示方式" value={preferences.reader_translation_display || 'bilingual'}
              choices={[['bilingual', '双语对照', 'languages'], ['translated', '仅译文', 'book-text'], ['original', '仅原文', 'book']]}
              onChange={value => set('reader_translation_display', value)} />
            <ChoiceRow name="reader-layout" label="瀑布流阅读布局" value={preferences.reader_layout === 'fill' ? 'fill' : 'drawer'}
              choices={[['fill', '铺满', 'maximize'], ['drawer', '抽屉', 'panel-right-open']]}
              onChange={value => set('reader_layout', value)} />
            <SettingRow>
              <FieldLabel htmlFor="reader-font" className="font-normal">阅读字体</FieldLabel>
              <ReaderFontSelect
                value={preferences.reader_font_family || 'default'}
                onChange={value => set('reader_font_family', value)}
              />
            </SettingRow>
            <RangeRow name="font-size" label="正文字号" value={preferences.reader_font_size} min={14} max={24} unit="px"
              onChange={value => set('reader_font_size', value)} />
            <RangeRow name="line-height" label="行高" value={preferences.reader_line_height} min={1.4} max={2} step={.1}
              onChange={value => set('reader_line_height', value)} />
            <RangeRow name="reader-width" label="正文宽度" value={preferences.reader_width} min={680} max={760} step={20} unit="px"
              onChange={value => set('reader_width', value)} />
            <SettingRow>
              <FieldLabel htmlFor="reader-code-theme" className="font-normal">代码块主题</FieldLabel>
              <SearchableSelect id="reader-code-theme" label="代码块主题" className="min-w-44"
                options={codeThemeOptions}
                value={availableCodeTheme(preferences.reader_code_theme)}
                onValueChange={value => set('reader_code_theme', value)} />
            </SettingRow>
          </SettingCard>
        </SettingSection>
        <SettingSection settingId="reader:auto-read" title="阅读交互与已读">
          <SettingCard>
            <SettingRow>
              <FieldLabel htmlFor="article-copy-format" className="font-normal">默认复制格式</FieldLabel>
              <SearchableSelect
                id="article-copy-format"
                label="文章默认复制格式"
                className="min-w-44"
                value={preferences.article_copy_format || 'default'}
                options={[
                  { value: 'default', label: '保持默认' },
                  { value: 'plain', label: '仅复制纯文本' },
                  { value: 'rich', label: '保留原格式' },
                  { value: 'markdown', label: '复制为 Markdown' },
                ]}
                onValueChange={value => set('article_copy_format', value)}
              />
            </SettingRow>
            <SettingRow>
              <FieldLabel htmlFor="highlight-hover-note" className="font-normal">悬停高亮显示批注</FieldLabel>
              <Switch id="highlight-hover-note" checked={preferences.highlight_hover_note_enabled ?? true}
                onCheckedChange={value => set('highlight_hover_note_enabled', value)} />
            </SettingRow>
            <SettingRow>
              <FieldLabel htmlFor="reader-auto-read" className="font-normal">正文呈现后标为已读</FieldLabel>
              <Switch id="reader-auto-read" checked={preferences.reader_auto_read}
                onCheckedChange={value => set('reader_auto_read', value)} />
            </SettingRow>
          </SettingCard>
        </SettingSection>
        <AutoReadSettingsSection preferences={preferences} onPatch={set} />
        <SettingSection settingId="reader:outline-toolbar" title="目录与工具栏">
          <SettingCard>
            <ChoiceRow name="reader-outline" label="文章目录" value={preferences.reader_outline}
              choices={[['ticks', '刻度', 'list'], ['auto', '自适应', 'maximize'], ['fixed', '固定面板', 'panel-right-open'], ['hidden', '隐藏', 'x']]}
              onChange={value => set('reader_outline', value)} />
            <SettingRow>
              <FieldLabel htmlFor="reader-toolbar-pinned" className="font-normal">常驻工具栏按钮</FieldLabel>
              <SearchableSelect id="reader-toolbar-pinned" label="常驻工具栏按钮" className="min-w-44"
                options={readerToolbarOptions.map(item => ({...item, label: t(`action_${item.value}`)}))}
                value={preferences.reader_toolbar_pinned}
                multipleDisplay="placeholder"
                placeholder={preferences.reader_toolbar_pinned.length ? `已常驻 ${preferences.reader_toolbar_pinned.length} 项` : '全部放入更多'}
                onValueChange={id => {
                  const pinned = preferences.reader_toolbar_pinned
                  set('reader_toolbar_pinned', pinned.includes(id) ? pinned.filter(item => item !== id) : [...pinned, id])
                }} />
            </SettingRow>
          </SettingCard>
        </SettingSection>
        <SettingSection settingId="reader:image-viewer" title="图片查看">
          <SettingCard>
            <ChoiceRow name="reader-image-wheel" label="看图时滚动鼠标" value={preferences.reader_image_wheel}
              choices={[['zoom', '缩放', 'scan-text'], ['navigate', '切换图片', 'layers']]}
              onChange={value => set('reader_image_wheel', value)} />
            <SettingRow>
              <FieldLabel htmlFor="reader-image-backdrop-close" className="font-normal">点击空白处退出看图</FieldLabel>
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
        <SettingSection settingId="notifications:share" title="文章发送">
          <SettingCard>
            <IntegerPreference id="article-share-default-count" label="默认发送条数"
              value={preferences.article_share_count} max={maxArticleShareCount} onChange={value => set('article_share_count', value)} />
            <IntegerPreference id="article-share-summary-limit" label="默认摘要字数"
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
        <SettingSection settingId="chat:display" title="聊天显示">
          <SettingCard>
            <SettingRow>
              <FieldLabel htmlFor="chat-code-theme" className="font-normal">聊天代码块主题</FieldLabel>
              <SearchableSelect id="chat-code-theme" label="聊天代码块主题" className="min-w-44"
                options={codeThemeOptions}
                value={availableCodeTheme(preferences.chat_code_theme)}
                onValueChange={value => set('chat_code_theme', value)} />
            </SettingRow>
            <SettingRow>
              <FieldLabel htmlFor="chat-file-preview-code-theme" className="font-normal">文件预览代码主题</FieldLabel>
              <SearchableSelect id="chat-file-preview-code-theme" label="文件预览代码主题" className="min-w-44"
                options={codeThemeOptions}
                value={availableCodeTheme(preferences.chat_file_preview_code_theme ?? 'app')}
                onValueChange={value => set('chat_file_preview_code_theme', value)} />
            </SettingRow>
            <SettingRow>
              <FieldLabel htmlFor="chat-toolbar-pinned" className="font-normal">聊天常驻工具栏按钮</FieldLabel>
              <SearchableSelect id="chat-toolbar-pinned" label="聊天常驻工具栏按钮" className="min-w-44"
                options={chatToolbarOptions.map(({ value, label }) => ({ value, label }))}
                value={preferences.chat_toolbar_pinned ?? ['files']}
                placeholder={(preferences.chat_toolbar_pinned ?? []).length ? `已常驻 ${(preferences.chat_toolbar_pinned ?? []).length} 项` : '全部放入更多'}
                onValueChange={id => {
                  const pinned = preferences.chat_toolbar_pinned ?? ['files']
                  set('chat_toolbar_pinned', pinned.includes(id) ? pinned.filter(item => item !== id) : [...pinned, id])
                }} />
            </SettingRow>
            <SettingRow>
              <FieldLabel htmlFor="chat-show-model-provider" className="font-normal">输入框模型显示供应商</FieldLabel>
              <Switch
                id="chat-show-model-provider"
                checked={Boolean(preferences.chat_show_model_provider)}
                onCheckedChange={value => set('chat_show_model_provider', value)}
              />
            </SettingRow>
            <SettingRow>
              <FieldLabel htmlFor="chat-generative-ui" className="font-normal">生成式 UI</FieldLabel>
              <Switch
                id="chat-generative-ui"
                checked={preferences.chat_generative_ui_enabled ?? true}
                onCheckedChange={value => set('chat_generative_ui_enabled', value)}
              />
            </SettingRow>
          </SettingCard>
        </SettingSection>
        <SettingSection settingId="chat:runtime" title="对话与运行">
          <SettingCard>
            <SettingRow>
              <FieldLabel htmlFor="chat-busy-send-mode" className="font-normal">执行中发送消息方式</FieldLabel>
              <SearchableSelect id="chat-busy-send-mode" label="执行中发送消息方式" className="min-w-44"
                options={[
                  { value: 'queue', label: '排队（本次完成后自动发送）' },
                  { value: 'steer', label: '引导（AI 下一轮次立即接收）' },
                ]}
                value={preferences.chat_busy_send_mode || 'queue'}
                onValueChange={value => set('chat_busy_send_mode', value)} />
            </SettingRow>
            <SettingRow>
              <FieldLabel htmlFor="chat-copy-format" className="font-normal">默认复制格式</FieldLabel>
              <SearchableSelect
                id="chat-copy-format"
                label="聊天默认复制格式"
                className="min-w-44"
                value={preferences.chat_copy_format || 'default'}
                options={[
                  { value: 'default', label: '保持默认' },
                  { value: 'plain', label: '仅复制纯文本' },
                  { value: 'rich', label: '保留原格式' },
                  { value: 'markdown', label: '复制为 Markdown' },
                ]}
                onValueChange={value => set('chat_copy_format', value)}
              />
            </SettingRow>
            <SettingRow>
              <FieldLabel htmlFor="chat-max-retries" className="font-normal">失败自动重试次数</FieldLabel>
              <SearchableSelect id="chat-max-retries" label="失败自动重试次数" className="min-w-44"
                options={chatRetryOptions}
                value={String(preferences.chat_max_retries ?? 5)}
                onValueChange={value => set('chat_max_retries', Number(value))} />
            </SettingRow>
            <IntegerPreference id="chat-max-model-rounds" label="模型轮次上限"
              value={preferences.chat_max_model_rounds ?? 200} max={Number.MAX_SAFE_INTEGER}
              onChange={value => set('chat_max_model_rounds', value)} />
            <IntegerPreference id="chat-max-tool-calls" label="工具调用次数上限"
              value={preferences.chat_max_tool_calls ?? 300} max={Number.MAX_SAFE_INTEGER}
              onChange={value => set('chat_max_tool_calls', value)} />
          </SettingCard>
        </SettingSection>
        <ChatWorkspaceDirSetting />
      </>}
      {tab === 'article-ai' && <ArticleAISettings />}
      {tab === 'translation' && <TranslationSettings />}
      {tab === 'tool-permissions' && <>
        <SettingSection title="工具审批">
          <SettingCard>
            <SettingRow>
              <FieldLabel htmlFor="chat-approval-presentation" className="font-normal">审批提示方式</FieldLabel>
              <SearchableSelect id="chat-approval-presentation" label="审批提示方式" className="min-w-44"
                options={approvalPresentations} value={preferences.chat_approval_presentation}
                onValueChange={value => set('chat_approval_presentation', value)} />
            </SettingRow>
            <SettingRow>
              <FieldLabel htmlFor="chat-approval-mode" className="font-normal">默认审批方式</FieldLabel>
              <SearchableSelect id="chat-approval-mode" label="默认审批方式" className="min-w-44"
                options={approvalModes} value={preferences.chat_approval_mode}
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
      {saveStatus === 'saving' && <span>正在保存…</span>}
      {saveStatus === 'error' && <span>有未保存的更改</span>}
      {saveError && <>
        <p role="alert">{saveError}</p>
        <Button size="sm" variant="outline" onClick={retrySave}>重试保存</Button>
        <Button size="sm" variant="ghost" onClick={() => {
          void preferencesAPI.get().then(snapshot => {
            initialize(snapshot)
            setReloadError('')
          }).catch(() => setReloadError('重新载入失败，请稍后重试。'))
        }}>重新载入</Button>
      </>}
      {reloadError && <p role="alert">{reloadError}</p>}
    </div>
  )
  return <>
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
      <main ref={workspaceMain} className="reading-workspace settings-workspace" aria-label={t('settings')}>
        <header className="workspace-toolbar settings-workspace-heading">
          <h1 className="truncate text-sm font-semibold tracking-[-0.01em]">{title}</h1>
        </header>
        <RefreshStatus />
        {body}
        {status}
      </main>
    </> : (
      <Dialog open onOpenChange={value => { if (!value) close() }}>
        <DialogContent aria-describedby={undefined} className="settings-dialog" onCloseAutoFocus={event => event.preventDefault()}>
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
            {body}
          </div>
          {status}
        </DialogContent>
      </Dialog>
    )}
  </>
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
          toast.add({ title: '系统通知权限未开启', type: 'error' })
        }
      } catch {
        toast.add({ title: '系统通知不可用', type: 'error' })
      } finally {
        setAuthorizing(false)
      }
    }
  }

  return (
    <SettingSection settingId="notifications:system" title="通知中心与系统提醒">
      <SettingCard>
        <ChoiceRow
          name="system-notification-mode"
          label="系统原生通知"
          value={systemMode}
          disabled={authorizing}
          choices={[
            ['background', '仅后台 / 失焦', 'monitor-cog'],
            ['always', '始终发送', 'bell'],
            ['off', '关闭', 'x'],
          ]}
          onChange={next => { void selectSystemMode(next) }}
        />
        <ChoiceRow
          name="bell-badge-mode"
          label="通知图标角标"
          value={bellBadgeMode}
          choices={[
            ['count', '未读数量', 'bell'],
            ['dot', '仅红点', 'circle-help'],
            ['none', '不显示', 'x'],
          ]}
          onChange={next => patch({ bell_badge_mode: next })}
        />
        <SettingRow>
          <FieldLabel htmlFor="ai-completion-notifications-enabled" className="font-normal">AI 后台回复完成通知</FieldLabel>
          <Switch
            id="ai-completion-notifications-enabled"
            checked={aiCompletionEnabled}
            onCheckedChange={checked => patch({ ai_completion_notifications_enabled: checked })}
          />
        </SettingRow>
        <SettingRow>
          <FieldLabel htmlFor="refresh-notifications-enabled" className="font-normal">刷新完成提醒</FieldLabel>
          <Switch
            id="refresh-notifications-enabled"
            checked={refreshEnabled}
            onCheckedChange={checked => patch({ refresh_notifications_enabled: checked })}
          />
        </SettingRow>
        {refreshEnabled && (
          <SettingRow>
            <FieldLabel htmlFor="refresh-toast-auto-dismiss" className="font-normal">自动收起刷新异常弹窗</FieldLabel>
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
        void notify(res.error?.message || '执行自动已读失败', undefined, true)
        return
      }
      const affected = res.data?.affected ?? 0
      if (affected > 0) invalidateRSS(client)
      void notify(affected > 0 ? `已自动将 ${affected} 篇文章标为已读` : '没有符合条件的未读文章')
    } finally {
      setRunning(false)
    }
  }

  return (
    <SettingSection
      title="自动标为已读"
      actions={
        <Button type="button" size="sm" variant="outline" disabled={running} onClick={() => { void runNow() }}>
          {running ? '执行中…' : '立即执行'}
        </Button>
      }
    >
      <SettingCard>
        <SettingRow>
          <FieldLabel htmlFor="auto-read-enabled" className="font-normal">自动将过期未读文章标为已读</FieldLabel>
          <Switch id="auto-read-enabled" checked={enabled} onCheckedChange={value => onPatch('auto_read_enabled', value)} />
        </SettingRow>
        {enabled && (
          <>
            <SettingRow>
              <FieldLabel htmlFor="auto-read-days" className="font-normal">将早于以下天数的文章标为已读</FieldLabel>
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
                    {preset} 天
                  </Button>
                ))}
                <Input
                  id="auto-read-days"
                  type="number"
                  min={1}
                  max={3650}
                  className="h-7 w-20 text-right tabular-nums"
                  aria-label="自定义天数"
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
              <FieldLabel htmlFor="auto-read-basis" className="font-normal">计时基准</FieldLabel>
              <SearchableSelect
                id="auto-read-basis"
                label="计时基准"
                className="min-w-44"
                value={basis}
                options={[
                  { value: 'fetched_at', label: '按拉取时间（默认）' },
                  { value: 'sort_at', label: '按发布时间' },
                ]}
                onValueChange={value => {
                  if (value === 'fetched_at' || value === 'sort_at') onPatch('auto_read_basis', value)
                }}
              />
            </SettingRow>
            <SettingRow>
              <FieldLabel htmlFor="auto-read-skip-favorites" className="font-normal">跳过已收藏的文章</FieldLabel>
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
