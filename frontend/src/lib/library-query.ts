import type { InfiniteData, QueryClient } from '@tanstack/react-query'
import type { ArticleQuery } from '../../bindings/github.com/coolerks/Fealdhord/internal/database/models'
import type { Article, LibraryPage } from './library'
import { articleQueryKey } from './library'

export type { ArticleQuery }
export type LibraryData = InfiniteData<LibraryPage>
export function libraryKey(query:ArticleQuery) {
  const {cursor: _cursor, ...key} = query
  void _cursor
  if((!query.limit || query.limit===50) && query.scope.kind==='all' && !query.search && !query.since && !query.until && query.sort==='published_desc' && query.favorite===undefined && (!query.read || query.read==='all')) return articleQueryKey
  return [...articleQueryKey,key] as const
}
export function libraryArticles(data:LibraryData|undefined):Article[] {
  return data?.pages.flatMap(page=>page.items) ?? []
}
export const articleDetailCachePrefix = ['library', 'article'] as const
export function articleDetailCacheKey(id: string) {
  return [...articleDetailCachePrefix, id] as const
}
export function cacheArticle(client: QueryClient, article: Article) {
  const key = articleDetailCacheKey(article.id)
  if (client.getQueryData<Article>(key) === article) return
  client.setQueryData<Article>(key, article)
}
export function removeCachedArticle(client: QueryClient, id: string) {
  if (!id) return
  client.removeQueries({ queryKey: articleDetailCacheKey(id), exact: true })
}
export function findListCachedArticle(client: QueryClient, id: string) {
  if (!id) return undefined
  for (const [, data] of client.getQueriesData<LibraryData>({ queryKey: articleQueryKey })) {
    const found = libraryArticles(data).find(article => article.id === id)
    if (found) return found
  }
}
export function findCachedArticle(client: QueryClient, id: string) {
  if (!id) return undefined
  return findListCachedArticle(client, id) ?? client.getQueryData<Article>(articleDetailCacheKey(id))
}
export function updateCachedArticle(client: QueryClient, id: string, patch: Partial<Article>) {
  client.setQueriesData<LibraryData>({ queryKey: articleQueryKey }, data => data ? { ...data, pages: data.pages.map(page => ({ ...page, items: page.items.map(article => article.id === id ? { ...article, ...patch } : article) })) } : data)
  client.setQueryData<Article>(articleDetailCacheKey(id), article => article ? { ...article, ...patch } : article)
}
export function updateCachedArticles(client: QueryClient, ids: readonly string[], patch: Partial<Article>) {
  if (ids.length === 0) return
  const targetIDs = new Set(ids)
  for (const [key, article] of client.getQueriesData<Article>({ queryKey: articleDetailCachePrefix })) {
    if (article && targetIDs.has(article.id)) {
      client.setQueryData<Article>(key, { ...article, ...patch })
    }
  }
}

export type ArticleCover = NonNullable<Article['cover']>

export function coverGeneration(url: string) {
  return Number(url.match(/\?v=(\d+)$/)?.[1] ?? 0)
}

export function updateCachedCovers(client: QueryClient, covers: ReadonlyMap<string, ArticleCover>) {
  client.setQueriesData<LibraryData>({queryKey:articleQueryKey}, data => {
    if (!data) return data
    let changed = false
    const pages = data.pages.map(page => {
      let pageChanged = false
      const items = page.items.map(article => {
        const cover = covers.get(article.id)
        if (!cover) return article
        const old = article.cover
        if (old) {
          if (coverGeneration(old.url) > coverGeneration(cover.url) ||
            (old.url === cover.url && old.alt === cover.alt && old.width === cover.width && old.height === cover.height)) return article
        }
        pageChanged = true
        return { ...article, cover }
      })
      changed ||= pageChanged
      return pageChanged ? { ...page, items } : page
    })
    return changed ? { ...data, pages } : data
  })
}
export function visibleArticles(articles:Article[],query:ArticleQuery) {
  return articles.filter(article=>
    !((query.scope.kind==='unread' || query.read==='unread') && article.isRead) &&
    !(query.read==='read' && !article.isRead) &&
    !((query.scope.kind==='favorites' || query.favorite===true) && !article.isFavorite) &&
    !(query.favorite===false && article.isFavorite))
}
export function initialLibraryData(page:LibraryPage):LibraryData {return {pages:[page],pageParams:[undefined]}}

// 偏好锚点的键不能随512字搜索词增长；此哈希仅标识UI位置，不承担安全签名。
export function libraryAnchorKey(key:readonly unknown[]) {
  const text=JSON.stringify(key)
  let value=0xcbf29ce484222325n
  for(let index=0;index<text.length;index++) value=BigInt.asUintN(64,(value^BigInt(text.charCodeAt(index)))*0x100000001b3n)
  return `library:${value.toString(16)}`
}
