import { useMemo } from 'react'
import { useLocale, useUI } from '@/i18n'
import { AssessmentShortcut } from '@/features/article-ai/AssessmentShortcut'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { memo, useState } from 'react'
import { Bookmark, CalendarDays, Circle, CircleCheck, Send, Sparkles, Star } from 'lucide-react'
import type { Article } from '@/lib/library'
import { SemanticButton } from '@/components/semantic-button'
import { Checkbox } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { coverHeight } from './layout'
import { HighlightText } from './HighlightText'
import { cn } from '@/lib/utils'
import { FeedIcon } from '@/features/feeds/FeedIcon'

type Props = {
  imagesAllowed?: boolean; showTranslated?: boolean; feedIcon?: string; article: Article; mode: string; selected: boolean; width: number; imageMode: string
  index?: number
  selectionMode?: boolean; checked?: boolean; onToggleSelect?: (id: string, shiftKey: boolean) => void
  onOpen: (id: string) => void; onFavorite: (id: string) => void; onRead: (id: string) => void
  onShare?: (article: Article, trigger: HTMLButtonElement) => void
}


export const ArticleItem = memo(function ArticleItem({ imagesAllowed=true, showTranslated=true, feedIcon, article, mode, selected, width, imageMode, index=0, selectionMode=false, checked=false, onToggleSelect, onOpen, onFavorite, onRead, onShare }: Props) {
  const t = useUI()
  const locale = useLocale()
  const articleDateFormat = useMemo(() => new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' }), [locale])
  const [failedURL, setFailedURL] = useState('')
  const [loadedURL, setLoadedURL] = useState('')
  const imageHeight = coverHeight(article, width, imageMode)
  const coverURL = article.cover?.url ?? ''
  const showCover = imagesAllowed && imageHeight > 0 && coverURL !== failedURL
  const coverReady = !coverURL || loadedURL === coverURL
  const hasTranslatedTitle = Boolean(showTranslated && article.translatedTitle)
  const displayTitle = hasTranslatedTitle ? article.translatedTitle! : article.title
  const activeTitleMatches = hasTranslatedTitle ? article.translatedTitleMatches : article.titleMatches
  const displaySummary = showTranslated && article.translatedSummary ? article.translatedSummary : article.summary
  const snippet = article.matchSnippet && article.matchSnippet.matches.length > 0 ? article.matchSnippet : undefined
  const snippetBadge = snippet?.field === 'content'
    ? t('search_matchContent')
    : snippet?.field === 'author'
      ? t('search_matchAuthor')
      : snippet?.field === 'feed'
        ? t('search_matchFeed')
        : null
  const batchSelected = selectionMode && checked
  const cover = showCover && article.cover && (
    <div className="article-cover" style={mode === 'masonry' ? { height: imageHeight } : undefined}>
      <img
        src={article.cover.url}
        width={article.cover.width}
        height={article.cover.height}
        alt={article.cover.alt ?? ''}
        loading="lazy"
        decoding="async"
        className={cn(
          'transition-[opacity,transform,filter] duration-(--duration-normal) ease-(--ease-standard)',
          !coverReady && 'opacity-0 scale-[1.015] blur-[2px]',
        )}
        ref={node => {
          if (node?.complete && node.naturalWidth > 0 && loadedURL !== coverURL) {
            setLoadedURL(coverURL)
          }
        }}
        onLoad={() => setLoadedURL(coverURL)}
        onError={() => setFailedURL(coverURL)}
      />
    </div>
  )
  const time = new Date(article.publishedAt)
  const label = Number.isNaN(time.getTime()) ? t('unknownTime') : articleDateFormat.format(time)
  return <div
    className={cn(
      'article-item',
      mode === 'masonry' ? 'article-card' : 'article-row',
      (selected || checked) && 'is-selected',
      batchSelected && (mode === 'masonry' ? '!border-primary/70 ring-2 ring-primary/70 !bg-primary/[0.06]' : '!bg-primary/[0.08]'),
      article.isRead && 'is-read',
      selectionMode && 'cursor-pointer select-none',
    )}
    data-article-id={article.id}
    data-batch-selected={batchSelected || undefined}
    data-masonry-color={mode === 'masonry' ? index % 3 : undefined}
    onClick={selectionMode ? event => {
      event.preventDefault()
      onToggleSelect?.(article.id, event.shiftKey)
    } : undefined}
  >
    {mode === 'masonry' && cover}
    {selectionMode && mode === 'masonry' && (
      <div
        className={cn(
          'absolute top-2.5 right-2.5 z-10 flex items-center justify-center rounded-md p-1 shadow-sm backdrop-blur-sm transition-colors',
          checked
            ? 'bg-background/95 ring-1 ring-primary/60'
            : 'bg-background/80 ring-1 ring-border/70',
        )}
        onClick={event => event.stopPropagation()}
      >
        <Checkbox
          aria-label={t('article_select', {title: displayTitle})}
          checked={checked}
          onClick={event => {
            event.stopPropagation()
            onToggleSelect?.(article.id, event.shiftKey)
          }}
        />
      </div>
    )}
    {selectionMode && mode !== 'masonry' && (
      <div className="flex shrink-0 items-center" onClick={event => event.stopPropagation()}>
        <Checkbox
          aria-label={t('article_select', {title: displayTitle})}
          checked={checked}
          onClick={event => {
            event.stopPropagation()
            onToggleSelect?.(article.id, event.shiftKey)
          }}
        />
      </div>
    )}
    <div className="article-body">
      <div className={cn('article-meta', selectionMode && mode === 'masonry' && !showCover && 'pr-8')}>
        <span className="article-source"><FeedIcon data={feedIcon}/><span>{article.feedTitle}</span></span>
        <span className="inline-flex shrink-0 items-center gap-1">
          {article.isFavorite && (
            <span role="img" aria-label={t('article_saved')} className="favorite-indicator inline-flex items-center">
              <Star className="size-3 fill-current" aria-hidden="true" />
            </span>
          )}
          {!selectionMode && article.featured && (
            <Dialog>
              <DialogTrigger asChild>
                <Button type="button" variant="ghost" size="icon-xs" className="relative z-10 size-5" aria-label={t('article_reasonFor', {title: displayTitle})}>
                  <Sparkles aria-hidden="true" />
                </Button>
              </DialogTrigger>
              <DialogContent aria-describedby={undefined} className="sm:max-w-sm">
                <DialogHeader><DialogTitle>{t('article_reason')}</DialogTitle></DialogHeader>
                <DialogBody className="space-y-2 text-sm">
                  <div className="flex flex-wrap gap-x-3 font-medium tabular-nums">
                    <span>{t('article_importance', {score: article.featured.importance.toLocaleString(locale, {minimumFractionDigits: 2, maximumFractionDigits: 2})})}</span>
                    <span>{t('article_relevance', {score: article.featured.relevance.toLocaleString(locale, {minimumFractionDigits: 2, maximumFractionDigits: 2})})}</span>
                  </div>
                  {article.featured.reason && <p className="break-words text-muted-foreground">{article.featured.reason}</p>}
                </DialogBody>
              </DialogContent>
            </Dialog>
          )}
          <time dateTime={article.publishedAt || undefined}><CalendarDays aria-hidden="true"/>{label}</time>
        </span>
      </div>
      <SimpleTooltip content={displayTitle !== article.title ? article.title : undefined}>
        <button type="button" className="article-title" data-article-trigger={article.id} aria-label={t('article_open', {title: displayTitle})} aria-description={article.isRead ? t('article_read') : t('unread')} aria-current={selected || undefined} onClick={event => {
          if (selectionMode) {
            event.stopPropagation()
            onToggleSelect?.(article.id, event.shiftKey)
            return
          }
          onOpen(article.id)
        }}><HighlightText text={displayTitle} ranges={activeTitleMatches} /></button>
      </SimpleTooltip>
      {snippet ? (
        <p className="article-summary">
          {snippetBadge && <span className="article-match-badge">{snippetBadge}</span>}
          <HighlightText text={snippet.text} ranges={snippet.matches} />
        </p>
      ) : (
        displaySummary && <p className="article-summary">{displaySummary}</p>
      )}
      <div className="article-flags">{article.aiLabel && <span className="ai-indicator"><AnimatedGlyph icon={Sparkles} meaning="ai"/>{article.aiLabel}</span>}</div>
    </div>
    {mode === 'list' && cover}
    {!selectionMode && <div className="article-quick-actions">
      <AssessmentShortcut ids={[article.id]} />
      {onShare && <SemanticButton icon={Send} meaning="send" label={t('article_send')} onClick={event => onShare(article, event.currentTarget)} />}
      <SemanticButton icon={article.isFavorite ? Star : Bookmark} meaning="favorite" active={article.isFavorite} label={article.isFavorite ? t('article_unsave') : t('article_save')} onClick={() => onFavorite(article.id)} />
      <SemanticButton icon={article.isRead ? Circle : CircleCheck} meaning={article.isRead?"unread":"read"} label={article.isRead ? t('article_markUnread') : t('article_markRead')} onClick={() => onRead(article.id)} />
    </div>}
  </div>
})
