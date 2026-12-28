import { translateUI } from '@/i18n'
import * as Service from '../../bindings/github.com/coolerks/Fealdhord/internal/library/service'
import { APIError,unwrap } from './api'
import type { ArticleQuery } from './library-query'
import type { Article, LibraryPage } from './library'
import type { Article as LibraryArticle } from '../../bindings/github.com/coolerks/Fealdhord/internal/library/models'

function projectArticle(article: LibraryArticle): Article {
  return {
    id: article.id, revision: article.revision, feedID: article.feed_id, url: article.url, title: article.title,
    translatedTitle: article.translated_title || undefined,
    titleMatches: article.title_matches ?? [],
    translatedTitleMatches: article.translated_title_matches ?? [],
    matchSnippet: article.match_snippet
      ? { field: article.match_snippet.field, text: article.match_snippet.text, matches: article.match_snippet.matches ?? [] }
      : undefined,
    feedTitle: article.feed_title,
    publishedAt: article.sort_at, summary: article.summary, translatedSummary: article.translated_summary || undefined,
    contentText: '', isRead: article.is_read, isFavorite: article.is_favorite,
    featured: article.featured ?? undefined,
    ...(article.cover ? { cover: { url: article.cover.url, width: article.cover.width ?? undefined, height: article.cover.height ?? undefined, alt: article.cover.alt } } : {}),
  }
}

export const libraryAPI={
 async article(articleID: string): Promise<Article> {
  return projectArticle(unwrap(await Service.GetArticleMetadata({ article_id: articleID })))
 },
 async list(request:ArticleQuery={scope:{kind:'all'},sort:'published_desc',limit:50},signal?:AbortSignal):Promise<LibraryPage>{
  const call=Service.Query(request)
  const cancel=()=>call.cancel()
  if(signal?.aborted) call.cancel()
  signal?.addEventListener('abort',cancel,{once:true})
  let result
  try { result=await call } finally { signal?.removeEventListener('abort',cancel) }
  const page=unwrap(result)
  if(!page.items)throw new Error(translateUI('runtime_page'))
  return {items:page.items.map(projectArticle),hasMore:page.has_more,nextCursor:page.next_cursor,snapshotID:page.snapshot_id,searchLimited:page.search_limited,totalCount:page.total_count}
 },
 async rebuildSearch(){const result=await Service.RebuildSearch();if(!result.ok)throw new APIError(result.error ?? {code:'DatabaseError',message:translateUI('runtime_rebuild'),retryable:true})},
 async text(articleID:string){return unwrap(await Service.Get({article_id:articleID})).content_text},
 async setRead(articleID:string,value:boolean){unwrap(await Service.SetRead({article_id:articleID,value}))},
 async setFavorite(articleID:string,value:boolean){unwrap(await Service.SetFavorite({article_id:articleID,value}))},
}
