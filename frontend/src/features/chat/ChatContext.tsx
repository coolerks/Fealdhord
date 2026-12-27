import { useUI } from '@/i18n'
import { Switch } from '@/components/ui/switch'
import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { chatContextKey } from './useChatMessages'
import { Textarea } from '@/components/ui/textarea'
import { ContextStatus, GenerateContextSummary, PinContextArticle, SaveContext, SetAutomaticCompaction } from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/api'

const formatPercent = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 1 })

export function ChatContext({ id, modelId, modelRevision, disabled, attachments, open, onOpenChange }: {
  id: string; modelId: string; modelRevision: number; disabled: boolean; attachments: { id: string; title: string }[]; open: boolean; onOpenChange: (open: boolean) => void
}) {
  const uiText = useUI()
  const cache = useQueryClient()
  const [preview, setPreview] = useState(false)
  const [summary, setSummary] = useState<string>()
  const summaryRequest = useRef(0)
  const key = [...chatContextKey(id), modelId, modelRevision]
  const state = useQuery({ queryKey: key, queryFn: () => ContextStatus(id, modelId), retry: false })
  const save = useMutation({
    mutationFn: (restore: boolean) => Promise.resolve(SaveContext(id, summary ?? state.data?.summary ?? '', restore)),
    onSuccess: async () => { await cache.invalidateQueries({ queryKey: key }); setSummary(undefined) },
  })
  const summarize = useMutation<string, Error, number>({
    mutationFn: () => Promise.resolve(GenerateContextSummary(id, modelId)),
    onSuccess: (value, request) => {
      if (request === summaryRequest.current) setSummary(value)
    },
  })
  const pin = useMutation({
    mutationFn: ({ article, pinned }: { article: string; pinned: boolean }) => Promise.resolve(PinContextArticle(id, article, pinned)),
    onSuccess: () => cache.invalidateQueries({ queryKey: key }),
  })
  const automatic = useMutation({
    mutationFn: (enabled: boolean) => Promise.resolve(SetAutomaticCompaction(id, enabled)),
    onSuccess: () => cache.invalidateQueries({ queryKey: key }),
  })
  const pins = state.data?.pins ?? []
  const ratio = state.data && state.data.budget.inputLimit > 0
    ? state.data.used / state.data.budget.inputLimit : undefined
  const percent = ratio === undefined ? undefined : ratio > 0 && ratio < 0.001 ? `<${formatPercent.format(0.001)}` : formatPercent.format(ratio)
  return (
    <Dialog open={open} onOpenChange={next => {
      onOpenChange(next)
      setPreview(false)
      setSummary(undefined)
      summaryRequest.current++
      summarize.reset()
    }}>
      <HoverCard open={preview && !open} onOpenChange={setPreview} openDelay={250}>
        <HoverCardTrigger asChild>
          <DialogTrigger asChild>
            <Button type="button" size="icon-sm" variant="ghost" aria-label={uiText('chatPref_context')}
              aria-description={percent ? `已占用输入预算 ${percent}（估算）` : undefined}>
              <svg viewBox="0 0 24 24" fill="none" strokeWidth="3" aria-hidden="true">
                <circle cx="12" cy="12" r="9" className="stroke-muted-foreground/25" />
                {ratio !== undefined && ratio > 0 && <circle cx="12" cy="12" r="9" pathLength="100"
                  transform="rotate(-90 12 12)" strokeLinecap="round" className="stroke-muted-foreground"
                  strokeDasharray={`${Math.min(ratio, 1) * 100} 100`} />}
              </svg>
            </Button>
          </DialogTrigger>
        </HoverCardTrigger>
        <HoverCardContent side="top" sideOffset={8} className="w-auto min-w-48">
          {state.data && percent ? <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1">
            <dt className="font-medium">上下文占用（估算）</dt><dd className="text-right tabular-nums">{percent}</dd>
            <dt className="text-muted-foreground">已用 / 输入预算</dt>
            <dd className="text-right tabular-nums">{state.data.used.toLocaleString()} / {state.data.budget.inputLimit.toLocaleString()}</dd>
            <dt className="text-muted-foreground">模型窗口</dt><dd className="text-right tabular-nums">{state.data.budget.context.toLocaleString()}</dd>
          </dl> : <p className="text-muted-foreground">{state.isPending ? '正在读取上下文…' : '上下文用量不可用'}</p>}
        </HoverCardContent>
      </HoverCard>
      <DialogContent>
        <DialogHeader><DialogTitle>{uiText('chatPref_context')}</DialogTitle>
          <DialogDescription>可以保留可见聊天记录，并从当前消息之后重新积累模型上下文。</DialogDescription></DialogHeader>
        <DialogBody className="flex flex-col gap-3">
        {state.isPending && <p role="status" className="text-sm text-muted-foreground">读取上下文…</p>}
        {state.isError && <p role="alert" className="text-sm text-destructive">无法读取上下文。</p>}
        {state.data && <>
          <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted-foreground">模型窗口{state.data.budget.estimated ? '（估算）' : ''}</dt><dd className="text-right tabular-nums">{state.data.budget.context.toLocaleString()}</dd>
            <dt className="text-muted-foreground">输入预算</dt><dd className="text-right tabular-nums">{state.data.budget.inputLimit.toLocaleString()}</dd>
            <dt className="text-muted-foreground">输出预留</dt><dd className="text-right tabular-nums">{state.data.budget.outputReserve.toLocaleString()}</dd>
            <dt className="text-muted-foreground">历史及摘要（估算）</dt><dd className="text-right tabular-nums">{state.data.used.toLocaleString()}</dd>
            <dt className="text-muted-foreground">可用历史轮次</dt><dd className="text-right tabular-nums">{state.data.history}</dd>
            {state.data.lastInput > 0 && <><dt className="text-muted-foreground" title={state.data.lastModel}>上次服务报告的输入令牌</dt><dd className="text-right tabular-nums">{state.data.lastInput.toLocaleString()}</dd></>}
          </dl>
          {id && <>
            <div className="flex items-center gap-2 text-sm">
              <Switch id="chat-context-auto" checked={state.data.autoCompact} disabled={disabled || automatic.isPending} onCheckedChange={value => automatic.mutate(value)} />
              <label htmlFor="chat-context-auto">超出上下文时用当前模型整理旧消息（可能计费）</label>
            </div>
            {pins.length > 0 && <div className="space-y-1">
              <h3 className="text-sm font-medium">固定的文章摘要</h3>
              {pins.map(article => <div key={article.id} className="flex items-center gap-2 text-sm">
                <span className="mr-auto truncate" title={article.title}>{article.title}</span>
                <Button size="sm" variant="ghost" aria-label={`移除固定文章 ${article.title}`} disabled={disabled || pin.isPending}
                  onClick={() => pin.mutate({ article: article.id, pinned: false })}>移除</Button>
              </div>)}
            </div>}
            {attachments.filter(article => !pins.some(item => item.id === article.id)).map(article => <div key={article.id} className="flex items-center gap-2 text-sm">
              <span className="mr-auto truncate" title={article.title}>{article.title}</span>
              <Button size="sm" variant="outline" aria-label={`固定文章 ${article.title}`} disabled={disabled || pin.isPending || pins.length >= 3}
                onClick={() => pin.mutate({ article: article.id, pinned: true })}>固定摘要</Button>
            </div>)}
            <label htmlFor="chat-context-summary" className="text-sm">保留给模型的摘要（可选）</label>
            <Textarea id="chat-context-summary" rows={4} className="field-sizing-fixed max-h-[28dvh] overflow-y-auto"
              disabled={summarize.isPending || save.isPending} value={summary ?? state.data.summary} onChange={event => setSummary(event.target.value)} />
          </>}
          {automatic.isError && <p role="alert" className="text-sm text-destructive">无法保存自动整理设置。</p>}
          {pin.isError && <p role="alert" className="text-sm text-destructive">无法更新固定文章。请确认文章仍可用。</p>}
          {summarize.isError && <p role="alert" className="text-sm text-destructive">
            {summarize.error?.message.includes('ContextSummaryInvalid')
              ? '模型返回的内容无法用作摘要，原编辑内容已保留。'
              : summarize.error?.message.includes('ContextWindowExceeded')
                ? '会话历史超过当前模型的输入预算，可以手动填写摘要。'
                : '无法生成摘要，可以手动编辑。'}
          </p>}
          {save.isError && <p role="alert" className="text-sm text-destructive">
            {save.error?.message.includes('ContextSummaryInvalid') ? '请移除角色标签和推理标记后再保存。' : '保存失败。请停止当前回复，并检查摘要长度。'}
          </p>}
        </>}
        </DialogBody>
        {state.data && id && <DialogFooter className="flex-wrap">
          <SimpleTooltip content="将会话历史发给当前模型，可能产生费用">
            <Button variant="outline" disabled={disabled || save.isPending || summarize.isPending || !state.data.history}
              onClick={() => summarize.mutate(++summaryRequest.current)}>
              {summarize.isPending ? '正在整理…' : '用当前模型生成摘要'}
            </Button>
          </SimpleTooltip>
          {state.data.contextAfter > 0 && <Button variant="outline" disabled={disabled || save.isPending} onClick={() => save.mutate(true)}>恢复历史上下文</Button>}
          <Button variant="destructive" disabled={disabled || save.isPending || summarize.isPending} onClick={() => save.mutate(false)}>从这里重置上下文</Button>
        </DialogFooter>}
      </DialogContent>
    </Dialog>
  )
}
