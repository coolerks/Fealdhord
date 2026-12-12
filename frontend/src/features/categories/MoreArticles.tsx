import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { FileText, Languages, LayoutGrid, List, LoaderCircle } from 'lucide-react'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { TabsTrigger } from '@/components/ui/tabs'
import { useWorkspace } from '@/stores/workspace'
import { articleQueryKey } from '@/lib/library'
import { translationAPI } from '@/lib/translation-api'
import { useArticleAISettings } from '../article-ai/settings-query'
import { usePreview } from './OverviewEdition'
import { SourceLink } from './OverviewStory'
import type { OverviewSource } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articlesummary/models'

type Props = { images: boolean; open: (id: string) => void; busy: boolean }
function Entry({
  source,
  cards,
  images,
  open,
  busy,
  lang,
}: Props & { source: OverviewSource; cards: boolean; lang: string }) {
  const article = usePreview(source)
  const show = useWorkspace((s) => s.preferences?.list_show_translated)
  const [failed, setFailed] = useState('')
  const client = useQueryClient()
  const translate = useMutation({
    mutationFn: async () => {
      const result = await translationAPI.translate({
        articleId: source.id,
        targetLang: lang,
        sourceMode: 'summary',
        force: false,
      })
      if (!result.translatedTitle && result.status !== 'skipped_same_lang') throw Error()
      return result
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['brief-preview', source.id] })
      void client.invalidateQueries({ queryKey: articleQueryKey })
    },
  })
  const title = translate.data?.translatedTitle || (show && article?.translatedTitle) || source.title
  const summary = translate.data?.translatedSummary || (show && article?.translatedSummary) || article?.summary
  const url = images && article?.cover?.url
  const titleText = title || source.feed
  const dateText = source.date.slice(5).replace('-', '/')
  const translateAction = (
    <div className="relative z-10 flex items-center gap-1.5">
      <Button
        size="icon-sm"
        variant="ghost"
        className="text-muted-foreground"
        aria-label={'翻译标题和摘要：' + source.title}
        title="翻译标题和摘要"
        disabled={translate.isPending}
        onClick={() => translate.mutate()}
      >
        {translate.isPending ? <LoaderCircle className="animate-spin" /> : <Languages />}
      </Button>
      {translate.isError && (
        <span role="alert" className="text-xs text-destructive">
          翻译失败
        </span>
      )}
      {translate.data?.status === 'skipped_same_lang' && (
        <span className="text-xs text-muted-foreground">同语种</span>
      )}
    </div>
  )

  if (cards) {
    return (
      <div className="inline-block w-full break-inside-avoid pb-3 align-top">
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
              <span className="truncate">{source.feed}</span>
              <time className="ml-auto shrink-0 tabular-nums" dateTime={source.date}>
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
          <div className="-ml-1.5 flex items-center">{translateAction}</div>
        </article>
      </div>
    )
  }

  return (
    <div className="flex min-w-0 items-center gap-2">
      <div className="min-w-0 flex-1">
        <SourceLink source={{ ...source, title }} layout="row" open={open} busy={busy} />
      </div>
      {translateAction}
    </div>
  )
}

export function MoreArticles({ sources, ...props }: Props & { sources: OverviewSource[] }) {
  const [cards, setCards] = useState(() => localStorage.getItem('overview.more') === 'cards')
  const lang = useArticleAISettings().data?.translationTargetLang || 'zh-CN'
  return (
    <>
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h2 className="brief-heading">
          <FileText />
          更多文章
        </h2>
        <ChoiceTabs
          className="toolbar-icon-tabs"
          aria-label="更多文章布局"
          value={cards ? 'cards' : 'list'}
          onValueChange={(v) => {
            if (v !== 'list' && v !== 'cards') return
            setCards(v === 'cards')
            localStorage.setItem('overview.more', v)
          }}
        >
          <TabsTrigger value="list" aria-label="列表视图" title="列表视图" className="meaning-list">
            <AnimatedGlyph icon={List} meaning="list" />
          </TabsTrigger>
          <TabsTrigger value="cards" aria-label="瀑布流视图" title="瀑布流视图" className="meaning-grid">
            <AnimatedGlyph icon={LayoutGrid} meaning="grid" />
          </TabsTrigger>
        </ChoiceTabs>
      </div>
      <div className={cards ? 'columns-[220px] gap-3' : 'divide-y divide-border/50'}>
        {sources.map((source) => (
          <Entry key={source.id + lang} lang={lang} source={source} cards={cards} {...props} />
        ))}
      </div>
    </>
  )
}
