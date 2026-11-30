import { useEffect, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { invalidateRSS } from '@/lib/refresh'
import { Save, Settings as FetchSettings } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articleai/api'
import type { Settings } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articleai/models'

export const articleAISettingsKey = ['article-ai', 'settings'] as const

const messages: Record<string, string> = {
  Busy: '文章 AI 正在运行，请稍后重试。',
  BudgetExceeded: '已达到一小时的请求预算。',
  ConfigurationError: '请先在用途分配中选择启用的模型。',
  Conflict: '配置或文章已变化，请重新载入后再试。',
  Disabled: '请先启用并保存对应功能。',
  InvalidModelOutput: '模型返回的内容格式无效。',
  NoCategories: '请先创建至少一个分类。',
  NotFound: '文章已删除或所属订阅已归档。',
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

type QueuedUpdate = {
  apply: (current: Settings) => Settings
  onSuccess?: (saved: Settings) => void
  onError?: () => void
}

export function useArticleAISettingsQueue(data: Settings | undefined) {
  const cache = useQueryClient()
  const [optimistic, setOptimistic] = useState<Settings>()
  const [savingCount, setSavingCount] = useState(0)
  const [saveError, setSaveError] = useState('')
  const latestRef = useRef<Settings | undefined>(undefined)
  const inFlightRef = useRef(false)
  const queueRef = useRef<QueuedUpdate[]>([])
  const unmountedRef = useRef(false)

  if (!inFlightRef.current && data) {
    latestRef.current = data
  }

  useEffect(() => () => {
    unmountedRef.current = true
  }, [])

  async function flushQueue() {
    if (inFlightRef.current) return
    const base = latestRef.current ?? data
    if (!base || queueRef.current.length === 0) return
    const batch = queueRef.current.splice(0, queueRef.current.length)
    const next = batch.reduce((current, item) => item.apply(current), base)
    inFlightRef.current = true
    if (!unmountedRef.current) {
      setOptimistic(next)
      setSavingCount(count => count + 1)
      setSaveError('')
    }
    try {
      const saved = await Save(next)
      latestRef.current = saved
      cache.setQueryData(articleAISettingsKey, saved)
      for (const item of batch) item.onSuccess?.(saved)
      inFlightRef.current = false
      if (queueRef.current.length > 0) {
        void flushQueue()
      } else {
        if (!unmountedRef.current) setOptimistic(undefined)
        void invalidateRSS(cache)
      }
    } catch (cause) {
      inFlightRef.current = false
      const remaining = queueRef.current.splice(0, queueRef.current.length)
      for (const item of batch) item.onError?.()
      for (const item of remaining) item.onError?.()
      if (!unmountedRef.current) {
        setOptimistic(undefined)
        setSaveError(articleAIErrorMessage(cause))
      }
    } finally {
      if (!unmountedRef.current) setSavingCount(count => Math.max(0, count - 1))
    }
  }

  function enqueueSave(
    apply: (current: Settings) => Settings,
    callbacks?: { onSuccess?: (saved: Settings) => void; onError?: () => void },
  ) {
    queueRef.current.push({ apply, ...callbacks })
    if (inFlightRef.current && !unmountedRef.current) {
      setOptimistic(prev => {
        const base = prev ?? latestRef.current ?? data
        return base ? apply(base) : prev
      })
    }
    void flushQueue()
  }

  return {
    value: optimistic ?? data,
    latestRef,
    unmountedRef,
    saving: savingCount > 0,
    saveError,
    enqueueSave,
  }
}
