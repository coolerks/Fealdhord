import { useEffect, useRef, useSyncExternalStore } from 'react'
import { type QueryClient, useQuery, useQueryClient } from '@tanstack/react-query'
import { invalidateRSS } from '@/lib/refresh'
import { Save, Settings as FetchSettings } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articleai/api'
import type { Settings } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articleai/models'

export const articleAISettingsKey = ['article-ai', 'settings'] as const

const messages: Record<string, string> = {
  Busy: '文章 AI 正在运行，请稍后重试。',
  RequestBudgetExceeded: '这篇文章的单次请求超过每小时 Token 上限。',
  BudgetExceeded: '已达到一小时的请求预算。',
  ConfigurationError: '请先在用途分配中选择启用的模型。',
  Conflict: '配置或文章已变化，请重新载入后再试。',
  Disabled: '请先启用并保存对应功能。',
  InvalidModelOutput: '模型返回的内容格式无效。',
  NoCategories: '请先创建至少一个分类。',
  NotFound: '文章已删除、已归档或所属订阅已归档。',
  RateLimitError: '模型服务已限流，请稍后再试。',
  Timeout: '模型服务响应超时。',
  TooManyCategories: '自动分类目前最多支持 128 个分类。',
  ValidationError: '请检查预算、评分阈值和提示词长度。',
}

export function articleAIErrorMessage(error: unknown) {
  const raw = error instanceof Error ? error.message : ''
  return Object.entries(messages).find(([code]) => raw.includes(code))?.[1] ?? '文章 AI 请求失败，请检查设置后重试。'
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
