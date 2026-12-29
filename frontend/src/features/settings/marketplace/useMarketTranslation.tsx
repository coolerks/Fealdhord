import { useUI } from '@/i18n'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { Languages, Loader2 } from 'lucide-react'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { TabsTrigger } from '@/components/ui/tabs'
import { notify } from '@/lib/notifications'
import { cn } from '@/lib/utils'
import * as translationAPI from '../../../../bindings/github.com/coolerks/Fealdhord/internal/translation/api'

export type MarketTranslationMode = 'off' | 'bilingual' | 'translated'

const STORAGE_KEY = 'fealdhord.market.translation.v1'

// --- 轻量跨组件状态存储（翻译模式 + 内存译文缓存） ---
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

export async function translateMarketTextsBatch(rawTexts: string[]): Promise<boolean> {
  const unique: string[] = []
  const seen = new Set<string>()
  for (const raw of rawTexts) {
    const text = raw.trim()
    if (!text || seen.has(text) || translatedCache.has(text) || inflightTexts.has(text)) continue
    seen.add(text)
    unique.push(text)
  }
  if (unique.length === 0) return true

  // 按每次最多 24 条分批，避免单次请求过大
  let allOk = true
  for (let i = 0; i < unique.length; i += 24) {
    const chunk = unique.slice(i, i + 24)
    for (const item of chunk) inflightTexts.add(item)
    notifyCache()
    try {
      const res = await translationAPI.TranslateTexts({ texts: chunk })
      const outputs = res.translations ?? []
      for (let j = 0; j < chunk.length; j++) {
        const translated = (outputs[j] ?? '').trim()
        if (translated) {
          translatedCache.set(chunk[j], translated)
        }
      }
    } catch {
      allOk = false
    } finally {
      for (const item of chunk) inflightTexts.delete(item)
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
  const uiText = useUI()
  const signature = texts.map(t => t.trim()).filter(Boolean).join('\u0001')

  useEffect(() => {
    if (mode === 'off' || !signature) return
    const list = signature.split('\u0001')
    let cancelled = false
    void translateMarketTextsBatch(list).then(ok => {
      if (!ok && !cancelled) {
        void notify(uiText('market_transFailed'), undefined, true)
      }
    })
    return () => { cancelled = true }
  }, [mode, signature, uiText])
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
  useSyncExternalStore(subscribeCache, getCacheVersion, getCacheVersion)
  const [manualOpen, setManualOpen] = useState(false)
  const [manualLoading, setManualLoading] = useState(false)

  const trimmed = text.trim()
  if (!trimmed) return null

  const translated = translatedCache.get(trimmed)
  const isSame = Boolean(translated && translated.trim() === trimmed)
  const isPending = inflightTexts.has(trimmed) || manualLoading

  async function handleManualToggle() {
    if (manualOpen) {
      setManualOpen(false)
      return
    }
    if (!translatedCache.has(trimmed)) {
      setManualLoading(true)
      const ok = await translateMarketTextsBatch([trimmed])
      setManualLoading(false)
      if (!ok) {
        void notify(uiText('market_transFailed'), undefined, true)
        return
      }
    }
    setManualOpen(true)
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
