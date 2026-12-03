import { AnimatedGlyph } from '@/components/animated-glyph'
import { memo, useState } from 'react'
import { Archive, Bookmark, CalendarDays, Circle, CircleCheck, Send, Sparkles, Star, Trash2 } from 'lucide-react'
import type { Article } from '@/lib/library'
import { SemanticButton } from '@/components/semantic-button'
import { Checkbox } from '@/components/ui/checkbox'
import { ContextMenu, ContextMenuContent, ContextMenuGroup, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from '@/components/ui/context-menu'
import { coverHeight } from './layout'
import { cn } from '@/lib/utils'
import { FeedIcon } from '@/features/feeds/FeedIcon'

type Props = {
  imagesAllowed?: boolean; showTranslated?: boolean; feedIcon?: string; article: Article; mode: string; selected: boolean; width: number; imageMode: string
  selectionMode?: boolean; checked?: boolean; onToggleSelect?: (id: string, shiftKey: boolean) => void
  onOpen: (id: string) => void; onFavorite: (id: string) => void; onRead: (id: string) => void
  onShare?: (article: Article, trigger: HTMLButtonElement) => void
  onArchive?: (article: Article) => void
  onDelete?: (article: Article) => void
}
const articleDateFormat = new Intl.DateTimeFormat('zh-CN', { month: 'short', day: 'numeric' })

export const ArticleItem = memo(function ArticleItem({ imagesAllowed=true, showTranslated=true, feedIcon, article, mode, selected, width, imageMode, selectionMode=false, checked=false, onToggleSelect, onOpen, onFavorite, onRead, onShare, onArchive, onDelete }: Props) {
  const [failedURL, setFailedURL] = useState('')
  const imageHeight = coverHeight(article, width, imageMode)
  const showCover = imagesAllowed && imageHeight > 0 && article.cover?.url !== failedURL
  const displayTitle = showTranslated && article.translatedTitle && !article.titleMatches?.length ? article.translatedTitle : article.title
  const displaySummary = showTranslated && article.translatedSummary ? article.translatedSummary : article.summary
  const cover = showCover && article.cover && (
    <div className="article-cover" style={mode === 'masonry' ? { height: imageHeight } : undefined}>
      <img src={article.cover.url} width={article.cover.width} height={article.cover.height} alt={article.cover.alt ?? ''} loading="lazy" decoding="async" onError={() => setFailedURL(article.cover?.url ?? '')} />
    </div>
  )
  const time = new Date(article.publishedAt)
  const label = Number.isNaN(time.getTime()) ? '时间未知' : articleDateFormat.format(time)
  const card = <div
    className={cn('article-item', mode === 'masonry' ? 'article-card' : 'article-row', (selected || checked) && 'is-selected', article.isRead && 'is-read', selectionMode && 'cursor-pointer select-none')}
    data-article-id={article.id}
    onClick={selectionMode ? event => {
      event.preventDefault()
      onToggleSelect?.(article.id, event.shiftKey)
    } : undefined}
  >
    {mode === 'masonry' && cover}
    {selectionMode && (
      <div className="flex shrink-0 items-start pt-0.5 pr-1">
        <Checkbox
          aria-label={`选择文章：${displayTitle}`}
          checked={checked}
          onClick={event => {
            event.stopPropagation()
            onToggleSelect?.(article.id, event.shiftKey)
          }}
        />
      </div>
    )}
    <div className="article-body">
      <div className="article-meta"><span className="article-source"><FeedIcon data={feedIcon}/><span>{article.feedTitle}</span></span><time dateTime={article.publishedAt || undefined}><CalendarDays aria-hidden="true"/>{label}</time></div>
      <button type="button" className="article-title" data-article-trigger={article.id} title={displayTitle !== article.title ? article.title : undefined} aria-label={`打开文章：${displayTitle}`} aria-description={article.isRead ? '已读' : '未读'} aria-current={selected || undefined} onClick={event => {
        if (selectionMode) {
          event.stopPropagation()
          onToggleSelect?.(article.id, event.shiftKey)
          return
        }
        onOpen(article.id)
      }}>{article.titleMatches?.length ? article.titleMatches.reduce<React.ReactNode[]>((parts,range,index)=>{const previous=article.titleMatches?.[index-1]?.end ?? 0;parts.push(article.title.slice(previous,range.start),<mark key={index}>{article.title.slice(range.start,range.end)}</mark>);if(index===(article.titleMatches?.length ?? 0)-1)parts.push(article.title.slice(range.end));return parts},[]) : displayTitle}</button>
      {displaySummary && <p className="article-summary">{displaySummary}</p>}
      <div className="article-flags">{article.isFavorite && <span role="img" aria-label="已收藏" className="favorite-indicator"><AnimatedGlyph icon={Star} meaning="favorite"/></span>}{article.aiLabel && <span className="ai-indicator"><AnimatedGlyph icon={Sparkles} meaning="ai"/>{article.aiLabel}</span>}</div>
    </div>
    {mode === 'list' && cover}
    {!selectionMode && <div className="article-quick-actions">
      {onShare && <SemanticButton icon={Send} meaning="send" label="发送到" onClick={event => onShare(article, event.currentTarget)} />}
      <SemanticButton icon={article.isFavorite ? Star : Bookmark} meaning="favorite" active={article.isFavorite} label={article.isFavorite ? '取消收藏' : '收藏文章'} onClick={() => onFavorite(article.id)} />
      <SemanticButton icon={article.isRead ? Circle : CircleCheck} meaning={article.isRead?"unread":"read"} label={article.isRead ? '标记未读' : '标记已读'} onClick={() => onRead(article.id)} />
    </div>}
  </div>
  if (!onArchive && !onDelete) return card
  return <ContextMenu>
    <ContextMenuTrigger asChild>{card}</ContextMenuTrigger>
    <ContextMenuContent aria-label="文章操作" className="action-menu">
      <ContextMenuGroup>
        <ContextMenuItem onSelect={() => onRead(article.id)}>
          {article.isRead ? <Circle /> : <CircleCheck />}{article.isRead ? '标记未读' : '标记已读'}
        </ContextMenuItem>
        <ContextMenuItem onSelect={() => onFavorite(article.id)}>
          {article.isFavorite ? <Star /> : <Bookmark />}{article.isFavorite ? '取消收藏' : '收藏文章'}
        </ContextMenuItem>
      </ContextMenuGroup>
      <ContextMenuSeparator />
      <ContextMenuGroup>
        {onArchive && <ContextMenuItem onSelect={() => onArchive(article)}><Archive />归档文章</ContextMenuItem>}
        {onDelete && <ContextMenuItem variant="destructive" onSelect={() => onDelete(article)}><Trash2 />永久删除</ContextMenuItem>}
      </ContextMenuGroup>
    </ContextMenuContent>
  </ContextMenu>
})
