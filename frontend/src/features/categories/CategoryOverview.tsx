import { useEffect, useState } from 'react'
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query'
import { Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { TabsTrigger } from '@/components/ui/tabs'
import { toggleInlineChat } from '@/features/chat/chat-scope'
import { libraryAPI } from '@/lib/library-api'
import { cacheArticle } from '@/lib/library-query'
import type { CategoryInfo } from '@/lib/navigation-api'
import { useWorkspace } from '@/stores/workspace'
import type { Tracking, Landing } from './tracking'
import { loadOverview, overviewKey } from './overview-data'
import { OverviewGoals } from './OverviewGoals'
import type { OverviewItem } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articlesummary/models'

export function CategoryTabs({ page }: { page: Landing }) {
  return <ChoiceTabs aria-label="分类视图" value={page}
    onValueChange={v => useWorkspace.setState({ categoryPage: v === 'overview' ? v : 'articles' })}>
    <TabsTrigger value="overview">概览</TabsTrigger>
    <TabsTrigger value="articles">文章</TabsTrigger>
  </ChoiceTabs>
}

const periods = [
  { value: '1', label: '最近 24 小时' }, { value: '3', label: '最近 3 天' },
  { value: '7', label: '最近 7 天' }, { value: '30', label: '最近 30 天' },
  { value: 'custom', label: '自定义日期' },
]

export function CategoryOverview({ category, config, open }: {
  category: CategoryInfo; config: Tracking; open: (id: string) => void
}) {
  const visitKey = 'overview.visit.' + category.id
  const [last] = useState(() => Number(localStorage.getItem(visitKey)))
  useEffect(() => { localStorage.setItem(visitKey, String(Date.now())) }, [visitKey])
  const [period, setPeriod] = useState('7')
  const [since, setSince] = useState('')
  const [until, setUntil] = useState('')
  const range = period === 'custom' ? since + '/' + until : period
  const valid = period !== 'custom' || Boolean(since && until && since <= until)
  const client = useQueryClient()
  const queryKey = [...overviewKey(category.id), range, category.revision, config]
  const query = useQuery({ queryKey, enabled: valid, retry: false, gcTime: 0,
    queryFn: () => loadOverview(category, config, range, 'read'), refetchInterval: 60000 })
  const generate = useMutation({
    mutationFn: async () => {
      const snapshot = await loadOverview(category, config, range, 'manual')
      await client.cancelQueries({ queryKey })
      client.setQueryData(queryKey, snapshot)
    },
  })
  const jump = useMutation({
    mutationFn: async (id: string) => {
      const article = await libraryAPI.article(id)
      const state = useWorkspace.getState()
      if (state.preferences?.selected_scope !== 'category' || state.preferences.selected_scope_id !== category.id) return
      cacheArticle(client, article)
      useWorkspace.setState({ categoryPage: 'articles' })
      open(id)
    },
  })
  const snapshot = query.data
  const sources = snapshot?.sources ?? []
  const report = snapshot?.report
  function references(item: OverviewItem) {
    return (item.refs ?? []).flatMap(i => sources[i - 1] ?? [])
  }
  function renderItem(item: OverviewItem) {
    const refs = references(item)
    return <div className="space-y-1">
      <p className="text-[15px] leading-7 whitespace-pre-line wrap-anywhere">{item.text}</p>
      {refs.length > 0 && <details className="text-xs text-muted-foreground">
        <summary className="cursor-pointer py-1">{refs.length} 篇来源</summary>
        {refs.map(s => sourceButton(s))}
      </details>}
    </div>
  }
  function sourceButton(s: typeof sources[number]) {
    return <Button key={s.id} variant="link" disabled={jump.isPending} onClick={() => jump.mutate(s.id)}
      className="h-auto w-full justify-start gap-2 px-0 text-left">
      <span className="truncate">{s.title || s.feed}</span><span className="shrink-0 text-xs text-muted-foreground">{s.date}</span>
    </Button>
  }
  return <section aria-label="分类概览" className="flex min-h-0 min-w-0 flex-col">
    <header className="workspace-toolbar articles-toolbar border-b">
      <div className="articles-heading"><h1>{category.name}</h1></div>
      <CategoryTabs page="overview"/>
      <Button variant="ghost" size="icon" aria-label="询问分类 AI" onClick={() => toggleInlineChat(
        { kind: 'category', id: category.id, label: category.name },
        report ? [report.summary, ...report.events ?? []].map(i => i.text).join('\n') : undefined
      )}><Sparkles/></Button>
    </header>
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-3xl space-y-7 px-6 py-7 pb-20">
        <div className="flex flex-wrap items-center gap-2">
          <SearchableSelect label="回顾范围" className="w-36" options={last ? [{ value: 'last:' + last, label: '自上次查看以来' }, ...periods] : periods} value={period} disabled={generate.isPending}
            onValueChange={v => { setPeriod(v); generate.reset() }}/>
          {period === 'custom' && <>
            <Input aria-label="开始日期" className="w-40" type="date" disabled={generate.isPending} value={since} onChange={e => setSince(e.target.value)}/>
            <Input aria-label="结束日期" className="w-40" type="date" disabled={generate.isPending} value={until} onChange={e => setUntil(e.target.value)}/>
          </>}
          <Button size="sm" variant="outline" className="ml-auto" disabled={!valid || generate.isPending || !sources.length}
            title="发送追踪方向、目标及文章标题、来源、日期和摘要至摘要模型" onClick={() => generate.mutate()}>
            {generate.isPending ? '生成中…' : report ? '更新概览' : '生成 AI 概览'}
          </Button>
        </div>
        {!valid ? <p>请选择有效的起止日期</p> : query.isError ? <p role="alert">无法读取分类文章</p>
          : !snapshot ? <p role="status">正在读取…</p> : !sources.length ? <p>这段时间没有文章</p>
          : <section className="space-y-3">
            <div className="flex items-baseline gap-3">
              <h2 className="font-semibold">近期概览</h2>
              <span className="text-xs text-muted-foreground">{snapshot.more ? '最近 ' : ''}{sources.length} 篇
                {snapshot.updated > 0 && ' · 更新于 ' + new Date(snapshot.updated).toLocaleString()}</span>
            </div>
            {!!snapshot.added && <p className="text-sm text-muted-foreground">另有 {snapshot.added} 篇新文章待更新</p>}
            {report ? renderItem(report.summary) : sources.slice(0, 5).map(sourceButton)}
          </section>}
        {generate.isError && <p role="alert" className="text-sm text-destructive">生成失败，请检查摘要模型配置、连接和上下文容量后重试。</p>}
        {jump.isError && <p role="alert">原文暂时无法打开，请刷新后重试。</p>}
        <div className="border-t pt-5">
          <OverviewGoals id={category.id} config={config} report={report} renderItem={renderItem}/>
        </div>
        {!!report?.events?.length && <section className="space-y-5 border-t pt-6">
          <h2 className="font-semibold">重要动态</h2>
          {report.events.map((item, i) => <div key={i} className="border-l-2 pl-4">
            <time className="text-xs text-muted-foreground">{references(item).map(s => s.date).sort().at(-1)}</time>
            {renderItem(item)}
          </div>)}
        </section>}
        {!!report?.picks?.length && <section className="space-y-3 border-t pt-6">
          <h2 className="font-semibold">值得阅读</h2>
          {report.picks.map((item, i) => <div key={i}>{references(item).map(sourceButton)}
            <p className="text-sm text-muted-foreground">{item.text}</p></div>)}
        </section>}
      </div>
    </div>
  </section>
}
