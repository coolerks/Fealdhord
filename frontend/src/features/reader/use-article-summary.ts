import { useUI } from '@/i18n'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useArticleAISettings } from '@/features/article-ai/settings-query'
import { Generate, Get } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articlesummary/service'

const summaryErrors: Partial<Record<string, Parameters<ReturnType<typeof useUI>>[0]>> = {
  ConfigurationError: 'summaryErr_ConfigurationError',
  BodyUnavailable: 'summaryErr_BodyUnavailable',
  ContextWindowExceeded: 'summaryErr_ContextWindowExceeded',
  InvalidModelOutput: 'summaryErr_InvalidModelOutput',
  Conflict: 'summaryErr_Conflict',
  Timeout: 'summaryErr_Timeout',
  ProviderConnectionError: 'summaryErr_ProviderConnectionError',
  RateLimitError: 'summaryErr_RateLimitError',
  StorageError: 'summaryErr_StorageError',
}

export function useArticleSummary(articleId: string | undefined, mode: 'feed' | 'reader', version: string | undefined) {
  const uiText = useUI()
  const client = useQueryClient()
  const articleAI = useArticleAISettings(Boolean(articleId)).data
  const settings = articleAI?.summary
  const targetLang = articleAI?.translationTargetLang || 'zh-CN'
  const source = useMemo(() => articleId && version ? { articleId, mode, version } : undefined, [articleId, mode, version])
  const sourceKey = JSON.stringify([source ?? null, targetLang])
  const queryKey = useMemo(
    () => ['reader', 'article-summary', sourceKey, settings?.hanLimit, settings?.englishLimit],
    [sourceKey, settings?.hanLimit, settings?.englishLimit],
  )
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => {
      const request = Get(source!)
      const cancel = () => { void request.cancel() }
      if (signal.aborted) cancel()
      signal.addEventListener('abort', cancel, { once: true })
      return Promise.resolve(request).finally(() => signal.removeEventListener('abort', cancel))
    },
    enabled: Boolean(source && settings),
    retry: false,
  })
  const attempted = useRef('')
  const active = useRef<{ key: string; request: ReturnType<typeof Generate> } | null>(null)
  const [activity, setActivity] = useState<{ key: string; pending: boolean; error?: string }>()

  const cancel = useCallback(() => {
    const previous = active.current
    if (!previous) return
    active.current = null
    void previous.request.cancel()
    setActivity(undefined)
  }, [])

  useEffect(() => () => {
    if (active.current?.key === sourceKey) {
      void active.current.request.cancel()
      active.current = null
    }
  }, [sourceKey])

  const generate = useCallback(async (automatic = false) => {
    if (!source || active.current) return
    const request = Generate({ source, automatic })
    const operation = { key: sourceKey, request }
    active.current = operation
    setActivity({ key: sourceKey, pending: true })
    try {
      const result = await request
      await client.cancelQueries({ queryKey, exact: true })
      if (active.current === operation) {
        client.setQueryData(queryKey, result)
        setActivity(undefined)
      }
    } catch (error) {
      if (active.current === operation) {
        const code = error instanceof Error ? error.message : String(error)
        setActivity(automatic ? undefined : { key: sourceKey, pending: false, error: code })
      }
    } finally {
      if (active.current === operation) active.current = null
    }
  }, [client, queryKey, source, sourceKey])

  useEffect(() => {
    if (!source || !settings?.onOpen || !query.data || attempted.current === sourceKey) return
    let current = true
    queueMicrotask(() => {
      if (!current) return
      attempted.current = sourceKey
      if (query.data.status === 'none') void generate(true)
    })
    return () => { current = false }
  }, [source, sourceKey, settings?.onOpen, query.data, generate])

  const current = activity?.key === sourceKey ? activity : undefined
  return {
    result: query.data,
    pending: Boolean(current?.pending),
    error: current?.error ? uiText(summaryErrors[current.error] ?? 'summaryErr_fallback') : '',
    needsModel: current?.error === 'ConfigurationError',
    generate,
    cancel,
  }
}
