import { useUI } from '@/i18n'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowUpRight, BookOpenCheck, CheckCheck, Highlighter, Sparkles, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { batchSetReadWithUndo } from '@/lib/batch-read'
import { askOverviewAI } from '../chat/chat-scope'
import type {
  OverviewNote,
  OverviewSource,
  OverviewItem,
} from '../../../bindings/github.com/coolerks/Fealdhord/internal/articlesummary/models'
import type { Dimension, Reading, Selection } from './brief-selection'

type Select = (key: Dimension, label: string, items?: OverviewSource[]) => void
type Actions = { filters: Selection; select: Select }

export function ReadingStatus({
  sources,
  reading,
  visible,
  filters,
  select,
}: Actions & { sources: OverviewSource[]; visible: OverviewSource[]; reading: Reading }) {
  const t = useUI()
  const client = useQueryClient()
  const mark = useMutation({ mutationFn: (ids: string[]) => batchSetReadWithUndo(client, ids, true) })
  if (!sources.length || !sources.every((s) => reading?.[s.id])) return null
  const read = sources.filter((s) => reading?.[s.id]?.read).length
  const favorite = sources.filter((s) => reading?.[s.id]?.favorite).length
  const unread = visible.filter((s) => !reading?.[s.id]?.read)
  const label = Object.keys(filters).length ? '将筛选结果标为已读' : '将本期标为已读'
  return (
    <section className="brief-card">
      <div className="flex items-center justify-between">
        <h2 className="brief-heading">
          <BookOpenCheck />
          我的阅读
        </h2>
        <SimpleTooltip content={label}>
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={mark.isPending || !unread.length}
            aria-label={label}
            onClick={() => mark.mutate(unread.map((s) => s.id))}
          >
            <CheckCheck />
          </Button>
        </SimpleTooltip>
      </div>
      <div className="mt-3 flex justify-between text-xs tabular-nums">
        <span>
          {t('article_read')} {read} / {sources.length}
        </span>
        <span>{Math.round((read / sources.length) * 100)}%</span>
      </div>
      <progress aria-label="本期阅读进度" className="brief-progress" max={sources.length} value={read} />
      <div className="mt-2 flex gap-2">
        {(['unread', 'favorites'] as const).map((name, i) => (
          <Button
            key={name}
            size="xs"
            variant={filters.status?.label === name ? 'secondary' : 'ghost'}
            aria-pressed={filters.status?.label === name}
            onClick={() => select('status', name)}
          >
            {t(name)} {i ? favorite : sources.length - read}
          </Button>
        ))}
      </div>
      {mark.isError && <span role="alert">更新失败，请重试</span>}
    </section>
  )
}

export function Topics({
  topics,
  filters,
  select,
  refs,
}: { topics: OverviewItem[]; refs: (item: OverviewItem) => OverviewSource[] } & Actions) {
  if (!topics.length) return null
  return (
    <div className="brief-topics">
      {topics.map((item) => (
        <Button
          key={item.text}
          size="sm"
          variant="ghost"
          aria-pressed={filters.topic?.label === item.text}
          onClick={() => select('topic', item.text, refs(item))}
        >
          {item.text}
          <span className="text-xs opacity-70">{refs(item).length}</span>
        </Button>
      ))}
    </div>
  )
}

export function ActiveFilters({ filters, select, clear, total }: Actions & { clear: () => void; total: number }) {
  const t = useUI()
  const display = (key: string, value: string) =>
    key === 'status' && (value === 'unread' || value === 'favorites') ? t(value) : value
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      {Object.entries(filters).map(([key, f]) => (
        <Button
          size="xs"
          variant="secondary"
          key={key}
          aria-label={'移除筛选 ' + display(key, f.label)}
          onClick={() => select(key as Dimension, f.label)}
        >
          <span className="max-w-36 truncate">{display(key, f.label)}</span>
          <X />
        </Button>
      ))}
      <span role="status" className="text-xs text-muted-foreground">
        {total} 篇
      </span>
      <Button variant="ghost" size="xs" onClick={clear}>
        清除全部
      </Button>
    </div>
  )
}

export function RecentNotes({
  notes,
  open,
  busy,
}: {
  notes: OverviewNote[]
  open: (note: OverviewNote) => void
  busy: boolean
}) {
  if (!notes.length) return null
  return (
    <section className="brief-card">
      <h2 className="brief-heading mb-2">
        <Highlighter />
        近期高亮与笔记
      </h2>
      {notes.map((note) => (
        <Button
          key={note.id}
          variant="ghost"
          className="brief-note"
          disabled={busy}
          data-article-trigger={note.article}
          onClick={() => open(note)}
        >
          <span className="line-clamp-3 border-l-[3px] pl-2 leading-relaxed" style={{ borderColor: note.color }}>
            {note.quote}
          </span>
          {note.note && <span className="line-clamp-2 text-xs">{note.note}</span>}
          <span className="truncate text-xs text-muted-foreground">{note.title}</span>
        </Button>
      ))}
    </section>
  )
}

export function Questions({
  items,
  name,
  id,
  summary,
  reading,
  goals,
  refs,
  visible,
}: {
  items: OverviewItem[]
  name: string
  id: string
  reading: Reading
  summary: string
  goals: string[]
  refs: (item: OverviewItem) => OverviewSource[]
  visible: OverviewSource[]
}) {
  const choices = items.filter((item) => refs(item).some((s) => visible.includes(s)))
  if (!choices.length) return null
  return (
    <section className="brief-questions">
      <h2 className="brief-heading mb-2">
        <Sparkles />
        深入了解
      </h2>
      {choices.map((q) => (
        <SimpleTooltip key={q.text} content="在内嵌 AI 中追问">
          <Button
            variant="ghost"
            onClick={() => {
              const relevant = refs(q).filter((s) => visible.includes(s))
              const isFeed = id.startsWith('feed:')
              const context = isFeed
                ? { kind: 'article' as const, id: relevant[0].id, label: relevant[0].title }
                : { kind: 'category' as const, id, label: name }
              const evidence = [
                `${isFeed ? '订阅源' : '分类'}：${name}`,
                summary,
                ...goals.map((g) => '追踪目标 · ' + g),
                ...relevant.map((s) => {
                  const excerpt = reading?.[s.id]?.excerpt?.trim()
                  const head = `${s.date} · ${s.feed} · ${s.title}（article_id: ${s.id}）`
                  return excerpt ? `${head}\n${excerpt}` : head
                }),
              ]
                .filter(Boolean)
                .join('\n')
              askOverviewAI(context, q.text, evidence)
            }}
          >
            <ArrowUpRight />
            {q.text}
          </Button>
        </SimpleTooltip>
      ))}
    </section>
  )
}
