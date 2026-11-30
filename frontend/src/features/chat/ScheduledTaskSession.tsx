import { useCallback, useEffect, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, Copy, Pencil, RefreshCw } from 'lucide-react'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { SemanticButton } from '@/components/semantic-button'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { native } from '@/lib/native'
import { notify } from '@/lib/notifications'
import * as api from '../../../bindings/github.com/coolerks/Fealdhord/internal/notification/api'
import type { Task, TaskSessionTurn } from '../../../bindings/github.com/coolerks/Fealdhord/internal/notification/models'
import { ChatMarkdown } from './ChatMarkdown'

const actionLabels: Record<string, string> = {
  reminder: '提醒',
  articles: '文章列表',
  summary: 'AI 文章摘要',
}

const runStatusLabels: Record<string, string> = {
  complete: '已完成',
  running: '运行中',
  interrupted: '已中断',
  failed: '执行失败',
  cancelled: '已取消',
}

function formatSessionTimestamp(ms: number): string {
  const date = new Date(ms)
  if (Number.isNaN(date.getTime())) return ''
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  const hm = `${pad(date.getHours())}:${pad(date.getMinutes())}`
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const startOfTarget = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  const diffDays = Math.round((startOfToday - startOfTarget) / 86_400_000)
  if (diffDays === 0) return `今天 ${hm}`
  if (diffDays === 1) return `昨天 ${hm}`
  if (date.getFullYear() === now.getFullYear()) {
    return `${date.getMonth() + 1}月${date.getDate()}日 ${hm}`
  }
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${hm}`
}

function turnCopyText(turn: TaskSessionTurn): string {
  if (turn.output?.markdown?.trim()) return turn.output.markdown.trim()
  if (turn.output?.error) return turn.output.error
  if (turn.fallback_result?.trim()) return turn.fallback_result.trim()
  return ''
}

export function ScheduledTaskSession({
  task,
  sessionId,
  title,
  collapsed,
  onBack,
  onEditTask,
}: {
  task: Task
  sessionId: string
  title: string
  collapsed: boolean
  onBack: () => void
  onEditTask: () => void
}) {
  const [turns, setTurns] = useState<TaskSessionTurn[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [nextBefore, setNextBefore] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')
  const [expandedInputs, setExpandedInputs] = useState<Record<number, boolean>>({})

  const loadLatest = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const page = await api.ListTaskSessionTurns(task.id, sessionId, 0, 20)
      setTurns(page.turns ?? [])
      setHasMore(Boolean(page.has_more))
      setNextBefore(page.next_before ?? 0)
    } catch {
      setError('暂时无法读取任务会话记录')
    } finally {
      setLoading(false)
    }
  }, [task.id, sessionId])

  useEffect(() => {
    void loadLatest()
  }, [loadLatest])

  async function loadOlder() {
    if (!hasMore || !nextBefore || loadingMore) return
    setLoadingMore(true)
    try {
      const page = await api.ListTaskSessionTurns(task.id, sessionId, nextBefore, 20)
      const older = page.turns ?? []
      setTurns(current => [...older, ...current])
      setHasMore(Boolean(page.has_more))
      setNextBefore(page.next_before ?? 0)
    } catch {
      void notify('加载更早记录失败', undefined, true)
    } finally {
      setLoadingMore(false)
    }
  }

  return (
    <section className="row-span-full flex min-h-0 min-w-0 flex-col" aria-label={title}>
      <header className="workspace-toolbar chat-header" data-sidebar-collapsed={collapsed}>
        <SemanticButton icon={ChevronLeft} meaning="chevron-left" label="返回定时任务" onClick={onBack} />
        <h1 className="truncate">{title}</h1>
        <div className="flex shrink-0 items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="刷新任务会话"
            title="刷新"
            disabled={loading}
            onClick={() => void loadLatest()}
          >
            <AnimatedGlyph icon={RefreshCw} meaning="refresh" className="size-3.5 [&_svg]:size-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onEditTask}
          >
            <AnimatedGlyph icon={Pencil} meaning="square-pen" className="size-3.5 [&_svg]:size-3.5" />
            编辑任务
          </Button>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-[var(--chat-gutter)] py-6">
        <div className="mx-auto flex w-full max-w-[var(--chat-column)] flex-col gap-8">
          {hasMore && (
            <div className="flex justify-center">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loadingMore}
                onClick={() => void loadOlder()}
              >
                {loadingMore ? '正在加载…' : '加载更早记录'}
              </Button>
            </div>
          )}

          {loading && turns.length === 0 && (
            <div className="space-y-4">
              <Skeleton className="mx-auto h-4 w-24" />
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-20 w-full" />
            </div>
          )}

          {!loading && error && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm">
              <span className="text-destructive">{error}</span>
              <Button type="button" size="sm" variant="outline" onClick={() => void loadLatest()}>重试</Button>
            </div>
          )}

          {!loading && !error && turns.length === 0 && (
            <div className="py-12 text-center text-sm text-muted-foreground">
              该任务尚未产生会话记录，到达计划时间后将自动生成。
            </div>
          )}

          {turns.map(turn => {
            const expanded = Boolean(expandedInputs[turn.occurrence])
            const heading = turn.input?.task_name || turn.output?.title || task.name
            const copyable = turnCopyText(turn)
            const markdownBody = turn.output?.markdown?.trim() || ''
            const isFailed = turn.state === 'failed' || Boolean(turn.output?.error)
            const isEmpty = !isFailed && turn.state === 'complete' && Boolean(turn.output?.empty)

            return (
              <article key={turn.occurrence} className="flex flex-col gap-2.5">
                <div className="text-center text-xs tabular-nums text-muted-foreground">
                  {formatSessionTimestamp(turn.occurrence)}
                </div>

                <div>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    className="inline-flex items-center gap-1 rounded-md py-0.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
                    onClick={() => setExpandedInputs(prev => ({ ...prev, [turn.occurrence]: !prev[turn.occurrence] }))}
                  >
                    <span>{heading}</span>
                    {turn.state !== 'complete' && (
                      <span className="text-xs">· {runStatusLabels[turn.state] ?? turn.state}</span>
                    )}
                    {expanded
                      ? <ChevronDown className="size-3.5" aria-hidden="true" />
                      : <ChevronRight className="size-3.5" aria-hidden="true" />}
                  </button>

                  {expanded && (
                    <div className="mt-2 rounded-lg border border-border/80 bg-muted/35 px-3 py-2.5 text-xs text-muted-foreground space-y-1">
                      {turn.input ? (
                        <>
                          <div>类型：{actionLabels[turn.input.action] ?? turn.input.action}</div>
                          {turn.input.text && (
                            <div className="whitespace-pre-wrap break-words text-foreground/90">
                              指令：{turn.input.text}
                            </div>
                          )}
                          {turn.input.categories && turn.input.categories.length > 0 && (
                            <div>分类：{turn.input.categories.map(c => c.name).join('、')}</div>
                          )}
                          {turn.input.action !== 'reminder' && turn.input.lookback_days ? (
                            <div>回看天数：最近 {turn.input.lookback_days} 天</div>
                          ) : null}
                        </>
                      ) : (
                        <div>当时的任务内容未保存</div>
                      )}
                    </div>
                  )}
                </div>

                <div className="min-w-0">
                  {turn.state === 'running' ? (
                    <p className="text-sm text-muted-foreground">任务正在执行中…</p>
                  ) : isFailed ? (
                    <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-3.5 py-2.5 text-sm text-destructive">
                      {turn.output?.error || turn.fallback_result || '任务执行失败'}
                    </div>
                  ) : isEmpty ? (
                    <p className="text-sm text-muted-foreground">本次执行暂无符合条件的新文章。</p>
                  ) : markdownBody ? (
                    <ChatMarkdown text={markdownBody} streaming={false} />
                  ) : turn.fallback_result?.trim() ? (
                    <div className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
                      {turn.fallback_result}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      {turn.state === 'cancelled' ? '本次执行已取消。' : '本次执行没有输出内容。'}
                    </p>
                  )}
                </div>

                {copyable && (
                  <div className="flex items-center gap-1 pt-0.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="size-7 text-muted-foreground hover:text-foreground"
                      aria-label="复制内容"
                      title="复制"
                      onClick={() => {
                        void native.copy(copyable)
                          .then(() => notify('已复制内容'))
                          .catch(() => notify('无法复制内容', undefined, true))
                      }}
                    >
                      <AnimatedGlyph icon={Copy} meaning="copy" className="size-3.5 [&_svg]:size-3.5" />
                    </Button>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
