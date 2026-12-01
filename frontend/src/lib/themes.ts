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

function rewriteSelector(selector: string, scope: string): string {
  const trimmed = selector.trim()
  if (!trimmed) return scope
  if (trimmed === ':root' || trimmed === 'html' || trimmed === 'body' || trimmed === ':root.dark' || trimmed === 'html.dark' || trimmed === '.dark') {
    return scope
  }
  if (trimmed.startsWith(':root ') || trimmed.startsWith('html ') || trimmed.startsWith('body ')) {
    return `${scope} ${trimmed.replace(/^(:root|html|body)\s+/, '')}`
  }
  if (trimmed.startsWith('.dark ')) {
    return `${scope} ${trimmed.slice(6)}`
  }
  return `${scope} ${trimmed}`
}

function scopeRuleList(rules: CSSRuleList, scope: string) {
  for (const rule of Array.from(rules)) {
    if (rule instanceof CSSStyleRule) {
      rule.selectorText = rule.selectorText.split(',').map(sel => rewriteSelector(sel, scope)).join(', ')
    } else if (typeof CSSMediaRule !== 'undefined' && rule instanceof CSSMediaRule) {
      scopeRuleList(rule.cssRules, scope)
    } else if (typeof CSSSupportsRule !== 'undefined' && rule instanceof CSSSupportsRule) {
      scopeRuleList(rule.cssRules, scope)
    }
  }
}

/**
 * 将主题 CSS 的作用域安全重写至指定预览容器，不污染全局 :root 与主界面。
 */
export function buildScopedPreviewCSS(rawCSS: string, scopeSelector: string): string {
  if (!rawCSS.trim()) return ''
  const style = document.createElement('style')
  style.media = 'not all'
  style.textContent = rawCSS
  document.head.append(style)
  try {
    if (!style.sheet) return ''
    scopeRuleList(style.sheet.cssRules, scopeSelector)
    return Array.from(style.sheet.cssRules, rule => rule.cssText).join('\n')
  } catch {
    // 兜底：若浏览器 CSSOM 解析失败，做基础 :root 替换
    return rawCSS.replace(/:root\b/g, scopeSelector)
  } finally {
    style.remove()
  }
}

export function resolveThemeAssetURL(themeId: string, relPath: string, revision?: string): string {
  const cleaned = relPath.trim().replace(/^\.\//, '').replace(/^\/+/, '')
  const encoded = cleaned.split('/').map(encodeURIComponent).join('/')
  const base = `/themes/${encodeURIComponent(themeId)}/assets/${encoded}`
  return revision ? `${base}?v=${encodeURIComponent(revision)}` : base
}
