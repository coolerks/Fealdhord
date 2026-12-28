import { translateUI } from '@/i18n'
import { useEffect, useMemo, useState } from 'react'
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import { libraryAPI } from '@/lib/library-api'
import { libraryArticles, libraryKey, visibleArticles } from '@/lib/library-query'
import type { ArticleQuery } from '@/lib/library-query'
import { useWorkspace } from '@/stores/workspace'
import type { SearchTimeRange } from '@/stores/workspace'

function formatLocalDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function resolveSearchSince(range: SearchTimeRange): string | undefined {
  if (range === 'all') return undefined
  const now = new Date()
  if (range === 'today') return formatLocalDate(now)
  const days = range === '7d' ? 6 : 29
  now.setDate(now.getDate() - days)
  return formatLocalDate(now)
}

export function useLibraryQuery() {
  const scope = useWorkspace(state => state.preferences?.selected_scope ?? 'all')
  const scopeID = useWorkspace(state => state.preferences?.selected_scope_id ?? '')
  const readFilter = useWorkspace(state => state.readFilter)
  const favoriteFilter = useWorkspace(state => state.favoriteFilter)
  const search = useWorkspace(state => state.search)
  const searchOpen = useWorkspace(state => state.searchOpen)
  const searchScopeOverride = useWorkspace(state => state.searchScopeOverride)
  const searchTimeRange = useWorkspace(state => state.searchTimeRange)
  const searchSourceFilter = useWorkspace(state => state.searchSourceFilter)
  const sort = useWorkspace(state => state.sort)
  const [term, setTerm] = useState(search)
  const [repairing, setRepairing] = useState(false)
  const [repairError, setRepairError] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => setTerm(search), 150)
    return () => clearTimeout(timer)
  }, [search])

  const searchActive = searchOpen || term.trim() !== ''
  const effectiveScope = useMemo(() => {
    if (searchActive && searchSourceFilter) {
      return { kind: searchSourceFilter.kind, id: searchSourceFilter.id }
    }
    if (searchActive && searchScopeOverride === 'all') {
      return { kind: 'all' as const }
    }
    return { kind: scope, ...(scope === 'feed' || scope === 'category' ? { id: scopeID } : {}) }
  }, [searchActive, searchSourceFilter, searchScopeOverride, scope, scopeID])

  const since = useMemo(
    () => (searchActive ? resolveSearchSince(searchTimeRange) : undefined),
    [searchActive, searchTimeRange],
  )

  const request = useMemo<ArticleQuery>(() => ({
    scope: effectiveScope,
    search: term,
    read: readFilter,
    favorite: favoriteFilter === 'all' ? undefined : favoriteFilter === 'favorites',
    ...(since ? { since } : {}),
    sort: sort === 'oldest' ? 'published_asc' : sort === 'relevance' && term ? 'relevance' : 'published_desc',
    limit: 50,
  }), [effectiveScope, term, sort, readFilter, favoriteFilter, since])

  const key = useMemo(() => libraryKey(request), [request])
  const result = useInfiniteQuery({
    queryKey: key,
    initialPageParam: undefined as string | undefined,
    enabled: scope !== 'notes' && scope !== 'today',
    queryFn: ({ pageParam, signal }) => libraryAPI.list({ ...request, cursor: pageParam }, signal),
    getNextPageParam: page => page.nextCursor || undefined,
    staleTime: 30000,
    retry: false,
  })
  const client = useQueryClient()
  useEffect(() => { useWorkspace.setState({ activeArticleQueryKey: key }) }, [key])
  const data = useMemo(() => libraryArticles(result.data), [result.data])
  const articles = useMemo(() => visibleArticles(data, request), [data, request])
  const error = result.error
  const expired = error instanceof Error && 'code' in error && error.code === 'CursorExpired'
  async function repairSearch() {
    if (repairing) return
    setRepairing(true)
    setRepairError('')
    try {
      await libraryAPI.rebuildSearch()
      await client.invalidateQueries({ queryKey: ['library', 'articles'] })
    } catch (error) {
      setRepairError(error instanceof Error ? error.message : translateUI('runtime_rebuild'))
    } finally {
      setRepairing(false)
    }
  }
  const searchPending = term !== search
  const nextCursor = result.isFetching || result.isError || searchPending ? undefined : result.data?.pages.at(-1)?.nextCursor
  const totalCount = result.data?.pages[0]?.totalCount
  return {
    ...result,
    repairSearch,
    repairing,
    repairError,
    searchLimited: result.data?.pages.some(page => page.searchLimited) ?? false,
    totalCount,
    effectiveScope,
    articles,
    data,
    request,
    key,
    expired,
    nextCursor,
    searchPending,
    reset: () => client.resetQueries({ queryKey: key, exact: true }),
  }
}
