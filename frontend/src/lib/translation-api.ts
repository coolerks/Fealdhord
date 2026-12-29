import { translateUI, type useUI } from '@/i18n'
import * as API from '../../bindings/github.com/coolerks/Fealdhord/internal/translation/api'
import type {
  LanguageOption,
  ProviderConfig,
  ProviderMeta,
  Record as TranslationRecord,
  SaveProviderInput,
  TestResult,
  TranslateRequest,
} from '../../bindings/github.com/coolerks/Fealdhord/internal/translation/models'

export type {
  LanguageOption,
  ProviderConfig,
  ProviderMeta,
  SaveProviderInput,
  TestResult,
  TranslationRecord,
  TranslateRequest,
}

export type TranslationDisplayMode = 'original' | 'bilingual' | 'translated'

export const translationProgressEvent = 'translation:progress'

export const defaultTranslationLanguages: LanguageOption[] = [
  { code: 'zh-CN', label: '简体中文', promptName: 'Simplified Chinese (简体中文)' },
  { code: 'zh-TW', label: '繁體中文', promptName: 'Traditional Chinese (繁體中文)' },
  { code: 'en', label: 'English', promptName: 'English' },
  { code: 'ja', label: '日本語', promptName: 'Japanese (日本語)' },
  { code: 'ko', label: '한국어', promptName: 'Korean (한국어)' },
  { code: 'fr', label: 'Français', promptName: 'French' },
  { code: 'de', label: 'Deutsch', promptName: 'German' },
  { code: 'es', label: 'Español', promptName: 'Spanish' },
  { code: 'pt', label: 'Português', promptName: 'Portuguese' },
  { code: 'ru', label: 'Русский', promptName: 'Russian' },
]

const translationLanguageKeywords: Record<string, string[]> = {
  'zh-CN': ['zh-CN', 'zh-Hans', 'Simplified Chinese', '简体中文'],
  'zh-TW': ['zh-TW', 'zh-Hant', 'Traditional Chinese', '繁体中文', '繁體中文'],
  en: ['en', 'English', '英语'],
  ja: ['ja', 'Japanese', '日语', '日本語'],
  ko: ['ko', 'Korean', '韩语', '한국어'],
  fr: ['fr', 'French', '法语', 'Français'],
  de: ['de', 'German', '德语', 'Deutsch'],
  es: ['es', 'Spanish', '西班牙语', 'Español'],
  pt: ['pt', 'Portuguese', '葡萄牙语', 'Português'],
  ru: ['ru', 'Russian', '俄语', 'Русский'],
}

export const translationLanguageOptions = defaultTranslationLanguages.map(item => ({
  value: item.code,
  label: item.label,
  keywords: translationLanguageKeywords[item.code] ?? [item.code, item.promptName],
}))

export function uiLocaleToTranslationLang(locale: string): string {
  if (locale === 'zh-Hans') return 'zh-CN'
  if (locale === 'zh-Hant') return 'zh-TW'
  return defaultTranslationLanguages.some(item => item.code === locale) ? locale : 'zh-CN'
}

export const defaultTranslationProviders: ProviderMeta[] = [
  {
    id: 'ai', label: 'AI 模型', group: 'ai',
    aliases: ['ai', 'llm', 'model', '大模型', '模型'], requiresCredentials: false, unofficialFree: false,
    supportedLanguages: ['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'fr', 'de', 'es', 'pt', 'ru'],
  },
  {
    id: 'microsoft_edge', label: 'Microsoft Edge（免费）', group: 'free',
    aliases: ['edge', 'microsoft', 'bing', '微软', '免费'], requiresCredentials: false, unofficialFree: true,
    supportedLanguages: ['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'fr', 'de', 'es', 'pt', 'ru'],
  },
  {
    id: 'google_free', label: 'Google 翻译（免费）', group: 'free',
    aliases: ['google', 'gtx', 'te_lib', '谷歌', '免费'], requiresCredentials: false, unofficialFree: true,
    supportedLanguages: ['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'fr', 'de', 'es', 'pt', 'ru'],
  },
  {
    id: 'microsoft_azure', label: 'Microsoft Azure', group: 'byok',
    aliases: ['azure', 'microsoft', '微软', 'translator'], requiresCredentials: true, unofficialFree: false,
    supportedLanguages: ['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'fr', 'de', 'es', 'pt', 'ru'],
  },
  {
    id: 'google_byok', label: 'Google Cloud', group: 'byok',
    aliases: ['google', 'gcp', 'cloud', '谷歌'], requiresCredentials: true, unofficialFree: false,
    supportedLanguages: ['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'fr', 'de', 'es', 'pt', 'ru'],
  },
  {
    id: 'alibaba', label: '阿里云机器翻译', group: 'byok',
    aliases: ['alibaba', 'aliyun', 'ali', '阿里', '阿里云'], requiresCredentials: true, unofficialFree: false,
    supportedLanguages: ['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'fr', 'de', 'es', 'pt', 'ru'],
  },
  {
    id: 'caiyun', label: '彩云小译', group: 'byok',
    aliases: ['caiyun', 'lingocloud', '彩云', '彩云小译'], requiresCredentials: true, unofficialFree: false,
    supportedLanguages: ['zh-CN', 'zh-TW', 'en', 'ja', 'ko'],
  },
  {
    id: 'baidu', label: '百度翻译', group: 'byok',
    aliases: ['baidu', 'fanyi', '百度'], requiresCredentials: true, unofficialFree: false,
    supportedLanguages: ['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'fr', 'de', 'es', 'pt', 'ru'],
  },
  {
    id: 'youdao', label: '有道智云', group: 'byok',
    aliases: ['youdao', 'netease', '有道', '网易有道'], requiresCredentials: true, unofficialFree: false,
    supportedLanguages: ['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'fr', 'de', 'es', 'pt', 'ru'],
  },
]

export function localizedProviders(t: ReturnType<typeof useUI>) {
  const names: Record<string, string> = {
    ai: t('translateUI_ai'), microsoft_edge: t('translateUI_microsoft_edge'),
    google_free: t('translateUI_google_free'), alibaba: t('translateUI_alibaba'),
    caiyun: t('translateUI_caiyun'), baidu: t('translateUI_baidu'), youdao: t('translateUI_youdao'),
  }
  return defaultTranslationProviders.map(item => ({ ...item, label: names[item.id] ?? item.label }))
}

const errorMessages: Partial<Record<string, Parameters<ReturnType<typeof useUI>>[0]>> = {
  Busy: 'translationErr_Busy',
  BudgetExceeded: 'translationErr_BudgetExceeded',
  ConfigurationError: 'translationErr_ConfigurationError',
  CredentialRequired: 'translationErr_CredentialRequired',
  InvalidEndpoint: 'translationErr_InvalidEndpoint',
  UnsupportedLanguage: 'translationErr_UnsupportedLanguage',
  InvalidModelOutput: 'translationErr_InvalidModelOutput',
  TranslationRefused: 'translationErr_TranslationRefused',
  ProviderConnectionError: 'translationErr_ProviderConnectionError',
  ProviderProtocolError: 'translationErr_ProviderProtocolError',
  ProviderHTTPError: 'translationErr_ProviderHTTPError',
  AuthenticationError: 'translationErr_AuthenticationError',
  CredentialError: 'translationErr_CredentialError',
  StorageError: 'translationErr_StorageError',
  NotFound: 'translationErr_NotFound',
  RateLimitError: 'translationErr_RateLimitError',
  ReaderError: 'translationErr_ReaderError',
  ContextWindowExceeded: 'translationErr_ContextWindowExceeded',
  Conflict: 'translationErr_Conflict',
  Timeout: 'translationErr_Timeout',
  Cancelled: 'translationErr_Cancelled',
}

export function translationErrorCode(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? '')
  return Object.keys(errorMessages).find(code => raw.includes(code)) ?? 'TranslationError'
}

export function translationErrorMessage(error: unknown, usingAIModel = false, t = translateUI): string {
  const code = translationErrorCode(error)
  if (usingAIModel && code === 'ConfigurationError') {
    return t('translationErr_ai')
  }
  return t(errorMessages[code] ?? 'translationErr_fallback')
}

export const translationAPI = {
  get(articleID: string, targetLang: string, sourceMode: string) {
    return API.Get(articleID, targetLang, sourceMode)
  },
  translate(input: TranslateRequest) {
    return API.Translate(input)
  },
  cancel(articleID: string, targetLang: string, sourceMode: string) {
    return API.Cancel(articleID, targetLang, sourceMode)
  },
  clear(articleID: string, targetLang: string) {
    return API.Clear(articleID, targetLang)
  },
  languages() {
    return API.Languages()
  },
  providers() {
    return API.Providers()
  },
  listProviderConfigs() {
    return API.ListProviderConfigs()
  },
  getProviderConfig(id: string) {
    return API.GetProviderConfig(id)
  },
  saveProviderConfig(input: SaveProviderInput) {
    return API.SaveProviderConfig(input)
  },
  deleteProviderConfig(id: string) {
    return API.DeleteProviderConfig(id)
  },
  testProvider(id: string, draft: SaveProviderInput | null) {
    return API.TestProvider(id, draft)
  },
}
