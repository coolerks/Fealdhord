import { useUI } from '@/i18n'
import { useOverviewTranslation } from '../article-ai/overview-translation'
import { feedsQueryKey, rssAPI } from '@/lib/rss-api'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FileText, Languages, LayoutGrid, List, LoaderCircle, RotateCw } from 'lucide-react'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { TabsTrigger } from '@/components/ui/tabs'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { useWorkspace } from '@/stores/workspace'
import { articleQueryKey } from '@/lib/library'
import { translationAPI } from '@/lib/translation-api'
import { useArticleAISettings } from '../article-ai/settings-query'
import { usePreview } from './OverviewEdition'
import { SourceLink } from './OverviewStory'
import type { OverviewSource } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articlesummary/models'

type Props = { images: boolean; open: (id: string) => void; busy: boolean; hideFeed?: boolean }
function Entry({
  source,
  cards,
  images,
  open,
  busy,
  hideFeed,
  lang,
  modes,
}: Props & { source: OverviewSource; cards: boolean; lang: string; modes?: Map<string, string | undefined> }) {
  const article = usePreview(source)
  const show = useWorkspace((s) => s.preferences?.list_show_translated)
  const uiText = useUI()
  const [failed, setFailed] = useState('')
  const client = useQueryClient()
  const anchor = useRef<HTMLDivElement>(null)
  const allowed = useRef(false)
  const translate = useMutation({
    scope: { id: 'overview-translation' },
    mutationFn: async (trigger: 'manual' | 'auto') => {
      if (trigger === 'auto' && !allowed.current) return
      const result = await translationAPI.translate({
        articleId: source.id,
        targetLang: lang,
        sourceMode: 'summary',
        force: false,
      })
      if (!result.translatedTitle && result.status !== 'skipped_same_lang') throw Error()
      return result
    },
    onSuccess: (result) => {
      if (!result) return
      void client.invalidateQueries({ queryKey: ['brief-preview', source.id] })
      void client.invalidateQueries({ queryKey: articleQueryKey })
    },
  })
  const mode = article?.feedID ? modes?.get(article.feedID) : undefined
  const automatic = mode !== undefined && mode !== 'off'
  useEffect(() => {
    allowed.current = automatic
    return () => {
      allowed.current = false
    }
  }, [automatic])
  const missing = article && (!article.translatedTitle || (cards && !!article.summary && !article.translatedSummary))
  const { mutate, isIdle } = translate
  useEffect(() => {
    if (!automatic || !missing || !isIdle || !anchor.current || typeof IntersectionObserver === 'undefined') return
    let active = true
    const observer = new IntersectionObserver(([entry]) => {
      if (active && entry?.isIntersecting) {
        active = false
        observer.disconnect()
        mutate('auto')
      }
    })
    observer.observe(anchor.current)
    return () => {
      active = false
      observer.disconnect()
    }
  }, [automatic, missing, isIdle, mutate, cards])
  const display = show || automatic
  const title = translate.data?.translatedTitle || (display && article?.translatedTitle) || source.title
  const summary = translate.data?.translatedSummary || (display && article?.translatedSummary) || article?.summary
  const url = images && article?.cover?.url
  const titleText = title || source.feed
  const dateText = source.date.slice(5).replace('-', '/')
  const actionLabel = translate.isError ? uiText('brief_retry') : uiText('brief_translate')
  const translateAction =
    translate.data?.status === 'skipped_same_lang' ? null : (
      <div className="relative z-10 flex items-center gap-1.5">
        <SimpleTooltip content={actionLabel}>
          <Button
            size="icon-sm"
            variant="ghost"
            className="text-muted-foreground"
            aria-label={actionLabel + '：' + source.title}
            disabled={translate.isPending}
            onClick={() => translate.mutate('manual')}
          >
            {translate.isPending ? (
              <LoaderCircle className="animate-spin" />
            ) : translate.isError ? (
              <RotateCw />
            ) : (
              <Languages />
            )}
          </Button>
        </SimpleTooltip>
        {translate.isError && (
          <span role="alert" className="text-xs text-destructive">
            {uiText('brief_failed')}
          </span>
        )}
      </div>
    )

  if (cards) {
    return (
      <div ref={anchor} className="inline-block w-full break-inside-avoid pb-3 align-top">
        <article className="relative flex flex-col gap-2 rounded-xl border bg-card p-3 transition-colors hover:border-foreground/15 hover:bg-muted/50 has-[[data-article-trigger]:focus-visible]:ring-2 has-[[data-article-trigger]:focus-visible]:ring-ring/50">
          {url && url.startsWith('/media/') && url !== failed && (
            <img
              loading="lazy"
              className="w-full rounded-md border border-border/40 bg-muted/40"
              alt=""
              src={url}
              onError={() => setFailed(url)}
            />
          )}
          <button
            type="button"
            data-article-trigger={source.id}
            disabled={busy}
            onClick={() => open(source.id)}
            className="flex min-w-0 flex-col items-stretch gap-1 text-left outline-none after:absolute after:inset-0 after:rounded-xl after:content-[''] disabled:pointer-events-none disabled:opacity-50"
          >
            <span className="flex min-w-0 items-center gap-2 text-xs font-normal text-muted-foreground">
              {!hideFeed && <span className="truncate">{source.feed}</span>}
              <time className={hideFeed ? 'shrink-0 tabular-nums' : 'ml-auto shrink-0 tabular-nums'} dateTime={source.date}>
                {dateText}
              </time>
            </span>
            <span className="line-clamp-3 text-[14px] leading-snug font-semibold wrap-anywhere">{titleText}</span>
            {summary && summary !== title && (
              <span className="line-clamp-4 text-[12px] leading-relaxed font-normal text-muted-foreground wrap-anywhere">
                {summary.slice(0, 180)}
              </span>
            )}
          </button>
          {translateAction && <div className="-ml-1.5 flex items-center">{translateAction}</div>}
        </article>
      </div>
    )
  }

  return (
    <div ref={anchor} className="flex min-w-0 items-center gap-2">
      <div className="min-w-0 flex-1">
        <SourceLink source={{ ...source, title }} layout="row" open={open} busy={busy} hideFeed={hideFeed} />
      </div>
      {translateAction}
    </div>
  )
}

function findScrollContainer(element: HTMLElement | null): HTMLElement | null {
  let current = element?.parentElement ?? null
  while (current) {
    const { overflowY } = getComputedStyle(current)
    if (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') {
      return current
    }
    current = current.parentElement
  }
  return null
}

export function MoreArticles({ sources, ...props }: Props & { sources: OverviewSource[] }) {
  const uiText = useUI()
  const [cards, setCards] = useState(() => localStorage.getItem('overview.more') === 'cards')
  const headerRef = useRef<HTMLDivElement>(null)
  const pendingAnchor = useRef<{ pane: HTMLElement; top: number } | null>(null)
  const auto = useOverviewTranslation()
  const settings = useArticleAISettings().data
  const { data: feeds } = useQuery({ queryKey: feedsQueryKey, queryFn: rssAPI.list, enabled: auto, retry: false })
  const modes =
    auto && settings && feeds
      ? new Map(feeds.items?.map((feed) => [feed.id, feed.auto_translate_mode || 'global']))
      : undefined
  const lang = settings?.translationTargetLang || 'zh-CN'

  useLayoutEffect(() => {
    const anchor = pendingAnchor.current
    if (!anchor) return
    const restore = () => {
      const header = headerRef.current
      if (!header || !anchor.pane.isConnected) return
      const delta = header.getBoundingClientRect().top - anchor.top
      if (Math.abs(delta) > 0.5) {
        anchor.pane.scrollTop += delta
      }
    }
    restore()
    let frame = 0
    const finish = () => {
      if (pendingAnchor.current === anchor) pendingAnchor.current = null
    }
    const cancel = () => {
      cancelAnimationFrame(frame)
      finish()
    }
    frame = requestAnimationFrame(() => {
      restore()
      finish()
    })
    anchor.pane.addEventListener('wheel', cancel, { passive: true, once: true })
    return () => {
      cancelAnimationFrame(frame)
      anchor.pane.removeEventListener('wheel', cancel)
    }
  }, [cards])

  return (
    <>
      <div ref={headerRef} className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <h2 className="brief-heading">
          <FileText />
          {uiText('brief_more')}
        </h2>
        <ChoiceTabs
          className="toolbar-icon-tabs"
          aria-label={uiText('brief_layout')}
          value={cards ? 'cards' : 'list'}
          onValueChange={(v) => {
            if (v !== 'list' && v !== 'cards') return
            const next = v === 'cards'
            if (next !== cards && headerRef.current) {
              const pane = findScrollContainer(headerRef.current)
              if (pane) {
                pendingAnchor.current = { pane, top: headerRef.current.getBoundingClientRect().top }
              }
            }
            setCards(next)
            localStorage.setItem('overview.more', v)
          void import('./overview-prefs-sync').then(m => m.scheduleSaveOverviewPreferences())
          }}
        >
          <SimpleTooltip content={uiText('cmd_list')}>
            <TabsTrigger value="list" aria-label={uiText('cmd_list')} className="meaning-list">
              <AnimatedGlyph icon={List} meaning="list" />
            </TabsTrigger>
          </SimpleTooltip>
          <SimpleTooltip content={uiText('cmd_masonry')}>
            <TabsTrigger value="cards" aria-label={uiText('cmd_masonry')} className="meaning-grid">
              <AnimatedGlyph icon={LayoutGrid} meaning="grid" />
            </TabsTrigger>
          </SimpleTooltip>
        </ChoiceTabs>
      </div>
      <div className={cards ? 'columns-[220px] gap-3 [overflow-anchor:none]' : 'divide-y divide-border/50 [overflow-anchor:none]'}>
        {sources.map((source) => (
          <Entry modes={modes} key={source.id + lang} lang={lang} source={source} cards={cards} {...props} />
        ))}
      </div>
    </>
  )
}
