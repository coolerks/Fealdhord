import { useUI } from '@/i18n'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { Languages, Loader2 } from 'lucide-react'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { TabsTrigger } from '@/components/ui/tabs'
import { useArticleAISettings } from '@/features/article-ai/settings-query'
import { notify } from '@/lib/notifications'
import { cn } from '@/lib/utils'
import * as translationAPI from '../../../../bindings/github.com/coolerks/Fealdhord/internal/translation/api'

export type MarketTranslationMode = 'off' | 'bilingual' | 'translated'

const STORAGE_KEY = 'fealdhord.market.translation.v1'

// --- 轻量跨组件状态存储（翻译模式 + 按引擎/目标语言隔离的内存译文缓存） ---
let currentMode: MarketTranslationMode = loadInitialMode()
const modeListeners = new Set<() => void>()

const translatedCache = new Map<string, string>()
const inflightTexts = new Set<string>()
let cacheVersion = 0
const cacheListeners = new Set<() => void>()

function loadInitialMode(): MarketTranslationMode {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY)
    if (raw === 'off' || raw === 'bilingual' || raw === 'translated') return raw
  } catch {
    // ignore storage errors
  }
  return 'off'
}

export function setMarketTranslationMode(next: MarketTranslationMode) {
  if (next === currentMode) return
  currentMode = next
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, next)
  } catch {
    // ignore storage errors
  }
  for (const listener of modeListeners) listener()
}

function subscribeMode(listener: () => void) {
  modeListeners.add(listener)
  return () => { modeListeners.delete(listener) }
}

function getModeSnapshot() {
  return currentMode
}

export function useMarketTranslationMode(): [MarketTranslationMode, (next: MarketTranslationMode) => void] {
  const mode = useSyncExternalStore(subscribeMode, getModeSnapshot, getModeSnapshot)
  return [mode, setMarketTranslationMode]
}

function subscribeCache(listener: () => void) {
  cacheListeners.add(listener)
  return () => { cacheListeners.delete(listener) }
}

function getCacheVersion() {
  return cacheVersion
}

function notifyCache() {
  cacheVersion += 1
  for (const listener of cacheListeners) listener()
}

function cacheKeyFor(scopeKey: string, text: string): string {
  return `${scopeKey}\u0000${text}`
}

function useTranslationScope(): { scopeKey: string; targetLang: string } {
  const settings = useArticleAISettings()
  const engine = settings.data?.translationEngine || 'default'
  const targetLang = settings.data?.translationTargetLang || ''
  return { scopeKey: `${engine}|${targetLang}`, targetLang }
}

export async function translateMarketTextsBatch(
  rawTexts: string[],
  scopeKey: string,
  targetLang: string,
): Promise<boolean> {
  const unique: string[] = []
  const seen = new Set<string>()
  for (const raw of rawTexts) {
    const text = raw.trim()
    if (!text || seen.has(text)) continue
    const key = cacheKeyFor(scopeKey, text)
    if (translatedCache.has(key) || inflightTexts.has(key)) continue
    seen.add(text)
    unique.push(text)
  }
  if (unique.length === 0) return true

  let allOk = true
  for (let i = 0; i < unique.length; i += 24) {
    const chunk = unique.slice(i, i + 24)
    const keys = chunk.map(item => cacheKeyFor(scopeKey, item))
    for (const key of keys) inflightTexts.add(key)
    notifyCache()
    try {
      const res = await translationAPI.TranslateTexts({
        texts: chunk,
        targetLang: targetLang || undefined,
      })
      const outputs = res.translations ?? []
      for (let j = 0; j < chunk.length; j++) {
        const translated = (outputs[j] ?? '').trim()
        if (translated) {
          translatedCache.set(keys[j], translated)
        }
      }
    } catch {
      allOk = false
    } finally {
      for (const key of keys) inflightTexts.delete(key)
      notifyCache()
    }
  }
  return allOk
}

/**
 * 在双语/译文模式下自动批量翻译传入的文本列表。
 */
export function useMarketAutoTranslate(texts: string[]) {
  const [mode] = useMarketTranslationMode()
  const { scopeKey, targetLang } = useTranslationScope()
  const uiText = useUI()
  const signature = texts.map(t => t.trim()).filter(Boolean).join('\u0001')

  useEffect(() => {
    if (mode === 'off' || !signature) return
    const list = signature.split('\u0001')
    let cancelled = false
    void translateMarketTextsBatch(list, scopeKey, targetLang).then(ok => {
      if (!ok && !cancelled) {
        void notify(uiText('market_transFailed'), undefined, true)
      }
    })
    return () => { cancelled = true }
  }, [mode, signature, scopeKey, targetLang, uiText])
}

export function MarketTranslationModeSwitch({ className }: { className?: string }) {
  const uiText = useUI()
  const [mode, setMode] = useMarketTranslationMode()
  return (
    <div className={cn('inline-flex items-center gap-1.5', className)}>
      <Languages className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
      <ChoiceTabs
        value={mode}
        onValueChange={v => setMode(v as MarketTranslationMode)}
        aria-label={uiText('market_transModeLabel')}
      >
        <TabsTrigger value="off" className="px-2 text-xs">{uiText('market_transOriginal')}</TabsTrigger>
        <TabsTrigger value="bilingual" className="px-2 text-xs">{uiText('market_transBilingual')}</TabsTrigger>
        <TabsTrigger value="translated" className="px-2 text-xs">{uiText('market_transTranslated')}</TabsTrigger>
      </ChoiceTabs>
    </div>
  )
}

export function TranslatedMarketText({
  text,
  className,
  originalClassName,
  allowManual = false,
}: {
  text: string
  className?: string
  originalClassName?: string
  allowManual?: boolean
}) {
  const uiText = useUI()
  const [mode] = useMarketTranslationMode()
  const { scopeKey, targetLang } = useTranslationScope()
  useSyncExternalStore(subscribeCache, getCacheVersion, getCacheVersion)
  const [manualOpenScope, setManualOpenScope] = useState<string | null>(null)
  const [manualLoading, setManualLoading] = useState(false)

  const trimmed = text.trim()
  if (!trimmed) return null

  const key = cacheKeyFor(scopeKey, trimmed)
  const translated = translatedCache.get(key)
  const isSame = Boolean(translated && translated.trim() === trimmed)
  const isPending = inflightTexts.has(key) || manualLoading
  const manualOpen = manualOpenScope === scopeKey && Boolean(translated)

  async function handleManualToggle() {
    if (manualOpen) {
      setManualOpenScope(null)
      return
    }
    if (!translatedCache.has(key)) {
      setManualLoading(true)
      const ok = await translateMarketTextsBatch([trimmed], scopeKey, targetLang)
      setManualLoading(false)
      if (!ok) {
        void notify(uiText('market_transFailed'), undefined, true)
        return
      }
    }
    setManualOpenScope(scopeKey)
  }

  const effectiveMode: MarketTranslationMode =
    mode !== 'off' ? mode : manualOpen ? 'bilingual' : 'off'

  return (
    <div className="space-y-1">
      {effectiveMode === 'translated' && translated && !isSame ? (
        <p className={className} title={trimmed}>{translated}</p>
      ) : effectiveMode === 'bilingual' && translated && !isSame ? (
        <>
          <p className={className} title={translated}>{translated}</p>
          <p className={cn('text-[11px] leading-relaxed text-muted-foreground/80', originalClassName)} title={trimmed}>
            {trimmed}
          </p>
        </>
      ) : (
        <p className={className} title={trimmed}>{trimmed}</p>
      )}

      {mode === 'off' && allowManual && (
        <button
          type="button"
          disabled={isPending}
          onClick={() => void handleManualToggle()}
          className="inline-flex items-center gap-1 text-[11px] text-muted-foreground transition-colors hover:text-primary disabled:opacity-50"
        >
          {isPending ? <Loader2 className="size-3 animate-spin" /> : <Languages className="size-3" />}
          <span>
            {isPending
              ? uiText('market_transTranslating')
              : manualOpen
                ? uiText('market_transHide')
                : uiText('market_transBtn')}
          </span>
        </button>
      )}
    </div>
  )
}
