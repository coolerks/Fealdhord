import { createInstance } from 'i18next'
import { initReactI18next, useTranslation } from 'react-i18next'
import { useCallback, useSyncExternalStore } from 'react'
import type base from './locales/zh-Hans.json'

const names = {
  en: ['English', 'English', '英语'],
  'zh-Hans': ['简体中文', 'Simplified Chinese', '简体中文'],
  'zh-Hant': ['繁體中文', 'Traditional Chinese', '繁体中文'],
  ja: ['日本語', 'Japanese', '日语'],
  ko: ['한국어', 'Korean', '韩语'],
  es: ['Español', 'Spanish', '西班牙语'],
  fr: ['Français', 'French', '法语'],
  de: ['Deutsch', 'German', '德语'],
  pt: ['Português', 'Portuguese', '葡萄牙语'],
  ru: ['Русский', 'Russian', '俄语'],
}
type Locale = keyof typeof names
type Choice = Locale | 'system'
const supported = (value: string): value is Locale => Object.hasOwn(names, value)
export const languageOptions = Object.entries(names).map(([value, [label, ...aliases]]) =>
  ({ value, label, keywords: [value, ...aliases] }))

export function detect(tags: readonly string[]): Locale {
  for (const tag of tags) {
    try {
      const locale = new Intl.Locale(tag.replaceAll('_', '-'))
      if (locale.language === 'zh') return locale.maximize().script === 'Hant' ? 'zh-Hant' : 'zh-Hans'
      if (supported(locale.language)) return locale.language
    } catch { continue }
  }
  return 'en'
}

const resources = Object.fromEntries(Object.entries(
  import.meta.glob<typeof base>('./locales/*.json', { eager: true, import: 'default' }),
).map(([path, translation]) => [path.slice('./locales/'.length, -5), { translation }]))
// 仅开发构建按需扩展文案，不改变语言选择、插值、链接和可复制指令。
export function pseudoText(text: string) {
  return '⟦' + text + ' ' + '·'.repeat(Math.ceil(Array.from(text).length * 0.35)) + '⟧'
}
if (import.meta.env.DEV && import.meta.env.VITE_I18N_PSEUDO === '1') {
  for (const resource of Object.values(resources)) {
    resource.translation = Object.fromEntries(
      Object.entries(resource.translation).map(([key, value]) => [key, pseudoText(value)]),
    ) as typeof base
  }
}
const key = 'fealdhord.ui-language'
// 仅检查已知旧版客户端存储键，不读取分类内容或将选择写入共享账户。
function hasLegacyPreferences() {
  const keys = ['fealdhord.command-palette.recent.v1', 'fealdhord.category-tracking.v1', 'overview.more', 'overview.autoTranslate']
  if (keys.some(name => localStorage.getItem(name) !== null)) return true
  for (let i = 0; i < localStorage.length; i++) {
    if (/^overview\.(visit|range)\./.test(localStorage.key(i) ?? '')) return true
  }
  return false
}
function read(): Choice {
  try {
    const stored = localStorage.getItem(key)
    if (stored && supported(stored)) return stored
    if (!stored && hasLegacyPreferences()) return 'zh-Hans'
  } catch { /* 存储不可用时保留当前会话选择 */ }
  return 'system'
}
let choice: Choice = 'system'
const listeners = new Set<() => void>()
function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
const instance = createInstance()
void instance.use(initReactI18next).init({
  resources, lng: 'zh-Hans', fallbackLng: ['en', 'zh-Hans'],
  initAsync: false, interpolation: { escapeValue: false },
})
function apply(next: Choice) {
  choice = next
  const locale = next === 'system' ? detect(navigator.languages?.length ? navigator.languages : [navigator.language]) : next
  document.documentElement.lang = locale
  if (instance.language !== locale) void instance.changeLanguage(locale)
  listeners.forEach(listener => listener())
}
export function choose(value: string) {
  if (value !== 'system' && !supported(value)) return
  try { localStorage.setItem(key, value) } catch { /* 仅当前会话生效 */ }
  apply(value)
}
export function startLanguage() {
  choose(read())
  const refresh = () => { if (choice === 'system') apply(choice) }
  const sync = (event: StorageEvent) => { if (event.key === key) apply(read()) }
  window.addEventListener('languagechange', refresh)
  window.addEventListener('storage', sync)
  return () => {
    window.removeEventListener('languagechange', refresh)
    window.removeEventListener('storage', sync)
  }
}
export function useLanguage() {
  return useSyncExternalStore(subscribe, () => choice)
}
export function useLocale() {
  return useTranslation(undefined, { i18n: instance }).i18n.language
}
// 仅供组件外的即时通知调用。渲染时使用 useUI 订阅语言变化。
export function translateUI(key: keyof typeof base, values?: Record<string, string | number>) {
  return instance.t(key, values ?? {})
}
export function useUI() {
  const { t } = useTranslation(undefined, { i18n: instance })
  return useCallback((key: keyof typeof base, values?: Record<string, string | number>) => t(key, values ?? {}), [t])
}
