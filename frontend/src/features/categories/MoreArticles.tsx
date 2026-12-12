import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { FileText, Languages, LoaderCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SearchableSelect } from '@/components/ui/searchable-select'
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
  return (
    <div className={cards ? 'mb-3 break-inside-avoid rounded-xl border p-3' : 'flex min-w-0 items-center gap-3'}>
      <div className="min-w-0 flex-1">
        {cards && url && url.startsWith('/media/') && url !== failed && (
          <img loading="lazy" className="mb-2 w-full rounded-md" alt="" src={url} onError={() => setFailed(url)} />
        )}
        <SourceLink
          source={{ ...source, title }}
          layout={cards ? 'card' : 'row'}
          reason={cards ? summary?.slice(0, 180) : undefined}
          open={open}
          busy={busy}
        />
      </div>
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
      {translate.data?.status === 'skipped_same_lang' && <span className="text-xs">同语种</span>}
    </div>
  )
}

export function MoreArticles({ sources, ...props }: Props & { sources: OverviewSource[] }) {
  const [cards, setCards] = useState(() => localStorage.getItem('overview.more') === 'cards')
  const lang = useArticleAISettings().data?.translationTargetLang || 'zh-CN'
  return (
    <>
      <div className="mb-2.5 flex items-center justify-between">
        <h2 className="brief-heading">
          <FileText />
          更多文章
        </h2>
        <SearchableSelect
          label="更多文章布局"
          className="w-28"
          value={cards ? 'cards' : 'list'}
          options={[
            { value: 'list', label: '列表' },
            { value: 'cards', label: '瀑布流' },
          ]}
          onValueChange={(v) => {
            setCards(v === 'cards')
            localStorage.setItem('overview.more', v)
          }}
        />
      </div>
      <div className={cards ? 'columns-[220px] gap-3' : 'divide-y divide-border/50'}>
        {sources.map((source) => (
          <Entry key={source.id + lang} lang={lang} source={source} cards={cards} {...props} />
        ))}
      </div>
    </>
  )
}
