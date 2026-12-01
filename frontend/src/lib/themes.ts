import * as ThemeAPI from '../../bindings/github.com/coolerks/Fealdhord/internal/theme/api'
import type {
  ActiveCSS,
  AppliedEvent,
  Detail,
  ImportZipResult,
  Manifest,
  ModePair,
  PreviewPalette,
  SaveInput,
  SaveResult,
  Summary,
} from '../../bindings/github.com/coolerks/Fealdhord/internal/theme/models'

export type ChangedEvent = {
  reason: string
  themeId?: string
  fallbackLight?: boolean
  fallbackDark?: boolean
}

export type {
  ActiveCSS,
  AppliedEvent,
  Detail as ThemeDetail,
  ImportZipResult,
  Manifest as ThemeManifest,
  ModePair,
  PreviewPalette,
  SaveInput as ThemeSaveInput,
  SaveResult as ThemeSaveResult,
  Summary as ThemeSummary,
}

export const DEFAULT_THEME_ID = 'default'
export const THEME_DETAIL_QUERY_KEY = ['themes', 'detail'] as const
const ACTIVE_STYLE_ID = 'fealdhord-theme'

export const themesAPI = {
  list: async (): Promise<Summary[]> => (await ThemeAPI.List()) ?? [],
  get: (id: string): Promise<Detail> => ThemeAPI.Get(id),
  activeCSS: (): Promise<ActiveCSS> => ThemeAPI.ActiveCSS(),
  apply: (lightThemeID: string, darkThemeID: string, appearance = ''): Promise<AppliedEvent> =>
    ThemeAPI.Apply(lightThemeID, darkThemeID, appearance),
  resetToDefault: (): Promise<void> => ThemeAPI.ResetToDefault(),
  save: (input: SaveInput): Promise<SaveResult> => ThemeAPI.Save(input),
  delete: (id: string): Promise<void> => ThemeAPI.Delete(id),
  dir: (): Promise<string> => ThemeAPI.Dir(),
  openThemesDir: (): Promise<void> => ThemeAPI.OpenThemesDir(),
  openURL: (rawURL: string): Promise<void> => ThemeAPI.OpenURL(rawURL),
  exportZip: (id: string): Promise<string> => ThemeAPI.ExportZip(id),
  pickZipFile: (): Promise<string> => ThemeAPI.PickZipFile(),
  importZip: (zipPath: string, conflictMode: 'ask' | 'overwrite' | 'copy'): Promise<ImportZipResult> =>
    ThemeAPI.ImportZip(zipPath, conflictMode),
  pickCSSFile: (): Promise<string> => ThemeAPI.PickCSSFile(),
  importCSS: (cssPath: string, name: string, mode: 'light' | 'dark', author: string, rawURL: string): Promise<Summary> =>
    ThemeAPI.ImportCSS(cssPath, name, mode, author, rawURL),
}

export function applyActiveThemeCSS(themeId: string, css: string) {
  const normalized = themeId || DEFAULT_THEME_ID
  document.documentElement.dataset.colorTheme = normalized
  const existing = document.getElementById(ACTIVE_STYLE_ID)
  if (normalized === DEFAULT_THEME_ID || !css.trim()) {
    existing?.remove()
    return
  }
  const style = existing instanceof HTMLStyleElement ? existing : document.createElement('style')
  style.id = ACTIVE_STYLE_ID
  style.textContent = css
  if (!style.isConnected) {
    document.head.append(style)
  }
}

export function resolveThemeAssetURL(themeId: string, relPath: string, revision?: string): string | undefined {
  const path = relPath.trim()
  if (!path || path.startsWith('/') || path.includes('\\') || path.includes(':')) return
  let parts: string[]
  try {
    parts = path.split('/').map(decodeURIComponent)
  } catch {
    return
  }
  if (parts.some(part => part === '..' || part.includes('/') || part.includes('\\') || part.includes(':'))) return
  const encoded = parts.filter(part => part && part !== '.').map(encodeURIComponent).join('/')
  if (!encoded) return
  const base = `/themes/${encodeURIComponent(themeId)}/assets/${encoded}`
  return revision ? `${base}?v=${encodeURIComponent(revision)}` : base
}
