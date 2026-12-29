import { translateUI } from '@/i18n'
import { create } from 'zustand'
import { preferencesAPI } from '@/lib/preferences'
import type { Preferences, Snapshot } from '@/lib/preferences'
import { PreferenceWriter } from '@/lib/preference-writer'

type SettingsPresentation = 'full' | 'dialog'

export type ArchivesTab = 'articles' | 'conversations' | 'groups'
export type SettingsTab = 'general' | 'appearance' | 'notifications' | 'reader' | 'feeds' | 'categories' | 'ai' | 'chat' | 'article-ai' | 'translation' | 'tool-permissions' | 'mcp' | 'skills' | 'data' | 'backup' | 'archives' | 'stats' | 'logs' | 'about'
export type SettingsTabTarget = SettingsTab | 'archived-articles' | 'archived-chat' | 'archived-groups'
export type SettingsHighlightTarget = {
  tab: SettingsTab
  settingId?: string
  matchText?: string
  nonce: number
}
export type SearchTimeRange = 'all' | 'today' | '7d' | '30d'
export type SearchSourceFilter = { kind: 'feed' | 'category'; id: string } | null
type Workspace = {
  overviewNote?: { article: string; id: string }
  categoryPage?: 'articles' | 'overview'
  preferences: Preferences | null
  revision: number
  version: number
  savedVersion: number
  saveError: string | null
  saveStatus: 'saved' | 'saving' | 'error'
  search: string
  searchScopeOverride: 'current' | 'all'
  searchTimeRange: SearchTimeRange
  searchSourceFilter: SearchSourceFilter
  sort: 'newest' | 'oldest' | 'relevance'
  readFilter:'all'|'read'|'unread'
  favoriteFilter:'all'|'favorites'|'unstarred'
  resetSearchFilters: () => void
  transferIntent:'import'|'export'|null
  readerModeRequestID:string|null
  readerFindRequest: { articleID: string; query: string; mode?: 'bar' | 'pulse'; nonce?: number } | null
  activeArticleQueryKey:readonly unknown[]|null
  settingsTab: SettingsTab
  archivesTab: ArchivesTab
  settingsHighlight: SettingsHighlightTarget | null
  openArticleRequest: { articleId: string; searchQuery?: string; nonce: number } | null
  settingsOpen: boolean
  settingsPresentation: SettingsPresentation
  notificationsOpen: boolean
  paletteOpen: boolean
  paletteInitialTab: 'all' | 'commands' | 'articles' | 'subscriptions' | 'ai' | 'notes' | 'settings'
  searchOpen: boolean
  helpOpen: boolean
  diagnosticsOpen: boolean
  onboardingOpen: boolean
  saveURLOpen: boolean
  saveURLInitial: string
  commandError: string | null
  aiOpen: boolean
  patch: (patch: Partial<Preferences>) => void
  selectScope: (scope: Preferences['selected_scope'], id?: string) => void
  initialize: (snapshot: Snapshot) => void
  synchronizePreferences: () => Promise<void>
  retrySave: () => void
  showSettings: (tab?: SettingsTabTarget, highlight?: { settingId?: string; matchText?: string }) => void
  clearSettingsHighlight: () => void
  requestOpenArticle: (articleId: string, searchQuery?: string) => void
  clearOpenArticleRequest: () => void
  openPalette: (tab?: Workspace['paletteInitialTab']) => void
  closeSettings: () => void
  setNotificationsOpen: (open: boolean) => void
  openOnboarding: () => void
  closeOnboarding: () => void
  openSaveURL: (url?: string) => void
  closeSaveURL: () => void
}
let writer: PreferenceWriter | null = null
let settingsFocusReturn: HTMLElement | null = null
export function restoreSettingsFocus() {
  const fallbackID = useWorkspace.getState().preferences?.sidebar_collapsed ? 'sidebar-toggle' :
    document.querySelector('.chat-workspace:not([inert])') ? 'open-ai-settings' : 'open-settings'
  const target = settingsFocusReturn?.isConnected && !settingsFocusReturn.closest('[hidden], [inert]')
    ? settingsFocusReturn : document.getElementById(fallbackID)
  target?.focus()
  settingsFocusReturn = null
}

export const useWorkspace = create<Workspace>((set, get) => ({
  preferences: null, revision: 0, version: 0, savedVersion: 0, saveError: null, saveStatus: 'saved',
  search: '', searchScopeOverride: 'current', searchTimeRange: 'all', searchSourceFilter: null, sort: 'relevance', activeArticleQueryKey:null,readerModeRequestID:null,readerFindRequest:null,transferIntent:null,readFilter:'all',favoriteFilter:'all', settingsTab: 'general', archivesTab: 'articles', settingsHighlight: null, openArticleRequest: null, settingsOpen: false, settingsPresentation: 'full', notificationsOpen: false, paletteOpen: false, paletteInitialTab: 'all', searchOpen: false, aiOpen: false, helpOpen: false, diagnosticsOpen: false, onboardingOpen: false, saveURLOpen: false, saveURLInitial: '', commandError: null,
  resetSearchFilters() {
    set({ searchScopeOverride: 'current', searchTimeRange: 'all', searchSourceFilter: null, readFilter: 'all', favoriteFilter: 'all' })
  },
  initialize(snapshot) {
    const current = new PreferenceWriter(snapshot, preferencesAPI.update, preferencesAPI.get,
      (saved, version) => {
        if (writer === current) set(state => ({ preferences: saved.preferences, revision: saved.revision, savedVersion: version, saveStatus: state.version > version ? 'saving' : 'saved' }))
      },
      error => {
        if (writer === current) set({ saveError: error instanceof Error ? error.message : translateUI('shell_prefs'), saveStatus: 'error' })
      },
    )
    writer = current
    const startupScope = snapshot.preferences.default_startup_scope
    const initialPreferences = startupScope
      ? { ...snapshot.preferences, selected_scope: startupScope, selected_scope_id: '', reader_open: false }
      : snapshot.preferences
    set({ preferences: initialPreferences, revision: snapshot.revision, version: 0, savedVersion: 0, saveError: null, saveStatus: 'saved' })
  },
  async synchronizePreferences() {
    const current = writer
    if (!current) return
    const snapshot = await preferencesAPI.get()
    if (writer !== current) return
    const merged = current.synchronize(snapshot)
    if (merged) set({ preferences: merged.preferences, revision: merged.revision })
  },
  patch(patch) {
    const state = get()
    if (!state.preferences) return
    const preferences = { ...state.preferences, ...patch }
    const version = state.version + 1
    set({ preferences, version, saveError: null, saveStatus: 'saving' })
    writer?.enqueue(patch, version)
  },
  selectScope(scope, id = '') {
    set({ categoryPage: undefined, searchScopeOverride: 'current', searchSourceFilter: null })
    const { preferences, patch } = get()
    const filledReader = preferences?.article_view_mode === 'masonry' && preferences.reader_layout === 'fill'
    patch({ selected_scope: scope, selected_scope_id: id, ...(filledReader && { reader_open: false }) })
  },
  retrySave() {
    const { preferences, version } = get()
    if (preferences) { set({ saveError: null, saveStatus: 'saving' }); writer?.enqueue({}, version) }
  },
  showSettings(tab = 'general', highlight) {
    const resolved: { settingsTab: SettingsTab; archivesTab?: ArchivesTab } =
      tab === 'archived-articles' ? { settingsTab: 'archives', archivesTab: 'articles' } :
      tab === 'archived-chat' ? { settingsTab: 'archives', archivesTab: 'conversations' } :
      tab === 'archived-groups' ? { settingsTab: 'archives', archivesTab: 'groups' } :
      { settingsTab: tab }
    const nextHighlight: SettingsHighlightTarget | null = highlight
      ? { tab: resolved.settingsTab, settingId: highlight.settingId, matchText: highlight.matchText, nonce: Date.now() + Math.random() }
      : null
    if (get().settingsOpen) {
      set({ ...resolved, settingsHighlight: nextHighlight })
      return
    }
    const active = document.activeElement
    settingsFocusReturn = active instanceof HTMLElement && active !== document.body && !active.closest('.command-dialog') ? active : null
    const settingsPresentation = get().preferences?.settings_open_mode === 'dialog' ? 'dialog' : 'full'
    set({ settingsOpen: true, settingsPresentation, ...resolved, settingsHighlight: nextHighlight })
  },
  clearSettingsHighlight() {
    set({ settingsHighlight: null })
  },
  requestOpenArticle(articleId, searchQuery) {
    set({ openArticleRequest: { articleId, searchQuery, nonce: Date.now() + Math.random() } })
  },
  clearOpenArticleRequest() {
    set({ openArticleRequest: null })
  },
  openPalette(tab = 'all') {
    set({ paletteOpen: true, paletteInitialTab: tab })
  },
  closeSettings() {
    set({ settingsOpen: false })
    requestAnimationFrame(() => {
      if (!get().settingsOpen) restoreSettingsFocus()
    })
  },
  setNotificationsOpen(open) {
    set({ notificationsOpen: open })
  },
  openOnboarding() {
    set({ onboardingOpen: true, settingsOpen: false, paletteOpen: false })
  },
  closeOnboarding() {
    set({ onboardingOpen: false })
  },
  openSaveURL(url = '') {
    set({ saveURLOpen: true, saveURLInitial: url.trim() })
  },
  closeSaveURL() {
    set({ saveURLOpen: false, saveURLInitial: '' })
  },
}))
