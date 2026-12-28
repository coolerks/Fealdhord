import { translateUI } from '@/i18n'
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { type QueryClient, useQuery, useQueryClient } from '@tanstack/react-query'
import { invalidateRSS } from '@/lib/refresh'
import { Save, Settings as FetchSettings } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articleai/api'
import type { Settings } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articleai/models'

export const articleAISettingsKey = ['article-ai', 'settings'] as const

const messages = {
  Busy: 'articleErr_Busy',
  RequestBudgetExceeded: 'articleErr_RequestBudgetExceeded',
  BudgetExceeded: 'articleErr_BudgetExceeded',
  ConfigurationError: 'articleErr_ConfigurationError',
  Conflict: 'articleErr_Conflict',
  Disabled: 'articleErr_Disabled',
  InvalidModelOutput: 'articleErr_InvalidModelOutput',
  NoCategories: 'articleErr_NoCategories',
  NotFound: 'articleErr_NotFound',
  RateLimitError: 'articleErr_RateLimitError',
  Timeout: 'articleErr_Timeout',
  TooManyCategories: 'articleErr_TooManyCategories',
  ValidationError: 'articleErr_ValidationError',
} as const

export function articleAIErrorMessage(error: unknown) {
  const raw = error instanceof Error ? error.message : ''
  return translateUI(Object.entries(messages).find(([code]) => raw.includes(code))?.[1] ?? 'articleErr_fallback')
}

export function useArticleAISettings(enabled = true) {
  return useQuery({ queryKey: articleAISettingsKey, queryFn: () => FetchSettings(), enabled, retry: false })
}

type SettingsChange = {
  apply: (current: Settings) => Settings
  commit?: (current: Settings) => Promise<Settings>
  failureMessage?: string
  onSuccess?: (saved: Settings) => void
  onError?: () => void
}

type QueueSnapshot = { optimistic?: Settings; saving: boolean; saveError: string }

const settingsQueues = new WeakMap<QueryClient, SettingsQueue>()

class SettingsQueue {
  private readonly pending: SettingsChange[] = []
  private readonly listeners = new Set<() => void>()
  private confirmed?: Settings
  private running = false
  private snapshot: QueueSnapshot = { saving: false, saveError: '' }

  constructor(private readonly cache: QueryClient) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  getSnapshot = () => this.snapshot

  private current() {
    const cached = this.cache.getQueryData<Settings>(articleAISettingsKey)
    if (!this.confirmed || (cached && cached.revision >= this.confirmed.revision)) return cached
    return this.confirmed
  }

  value = () => this.snapshot.optimistic ?? this.current()

  enqueue = (apply: SettingsChange['apply'], options?: Omit<SettingsChange, 'apply'>) => {
    this.pending.push({ apply, ...options })
    this.publish('')
    void this.flush()
  }

  private publish(saveError = this.snapshot.saveError) {
    const current = this.current()
    this.snapshot = {
      optimistic: current && this.pending.length
        ? this.pending.reduce((value, change) => change.apply(value), current)
        : undefined,
      saving: this.pending.length > 0,
      saveError,
    }
    for (const listener of this.listeners) listener()
  }

  private async flush() {
    if (this.running) return
    this.running = true
    let changed = false
    try {
      while (this.pending.length > 0) {
        const change = this.pending[0]
        const commit = change.commit ?? ((base: Settings) => Save(change.apply(base)))
        let saved: Settings | undefined
        let error = this.snapshot.saveError
        try {
          await this.cache.cancelQueries({ queryKey: articleAISettingsKey, exact: true })
          const base = this.current() ?? await FetchSettings()
          try {
            saved = await commit(base)
          } catch (cause) {
            if (!(cause instanceof Error) || !cause.message.includes('Conflict')) throw cause
            const refreshed = await FetchSettings()
            this.confirmed = refreshed
            this.cache.setQueryData(articleAISettingsKey, refreshed)
            saved = await commit(refreshed)
          }
          this.confirmed = saved
          await this.cache.cancelQueries({ queryKey: articleAISettingsKey, exact: true })
          this.cache.setQueryData(articleAISettingsKey, saved)
          changed = true
        } catch (cause) {
          error = change.failureMessage ?? articleAIErrorMessage(cause)
        }
        this.pending.shift()
        this.publish(error)
        if (saved) change.onSuccess?.(saved)
        else change.onError?.()
      }
    } finally {
      this.running = false
      if (changed) {
        void this.cache.invalidateQueries({ queryKey: ['article-ai', 'featured-status'] })
        invalidateRSS(this.cache)
      }
    }
  }
}

export function useArticleAISettingsQueue(data: Settings | undefined) {
  const cache = useQueryClient()
  let queue = settingsQueues.get(cache)
  if (!queue) {
    queue = new SettingsQueue(cache)
    settingsQueues.set(cache, queue)
  }
  const { optimistic, saving, saveError } = useSyncExternalStore(queue.subscribe, queue.getSnapshot)
  const unmountedRef = useRef(false)
  useEffect(() => {
    unmountedRef.current = false
    return () => { unmountedRef.current = true }
  }, [])

  return {
    value: optimistic ?? data,
    currentValue: queue.value,
    unmountedRef,
    saving,
    saveError,
    enqueueSave: queue.enqueue,
  }
}
