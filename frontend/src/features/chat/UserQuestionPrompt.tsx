import { useLocale, useUI } from '@/i18n'
import { webMode } from '@/lib/access'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check } from 'lucide-react'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'
import { AnswerQuestion, PendingQuestions } from '../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/api'
import type { PendingQuestion, UserQuestionAnswer } from '../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/models'

export const pendingQuestionsKey = ['ai-platform', 'questions'] as const

export function useInlineQuestion(conversationId: string, enabled: boolean) {
  const query = useQuery({
    queryKey: pendingQuestionsKey,
    queryFn: () => PendingQuestions(),
    enabled: !webMode && enabled && Boolean(conversationId),
    refetchInterval: enabled ? 1000 : false,
    retry: false,
  })
  return enabled && conversationId
    ? query.data?.find(item => item.conversationId === conversationId)
    : undefined
}

type DraftAnswer = {
  selected: string[]
  note: string
}

export function UserQuestionPrompt({ pending, onStop, stopping }: {
  pending: PendingQuestion
  onStop?: () => void
  stopping?: boolean
}) {
  const uiText = useUI()
  const locale = useLocale()
  const cache = useQueryClient()
  const questions = pending.questions ?? []
  const [step, setStep] = useState(0)
  const [drafts, setDrafts] = useState<DraftAnswer[]>(() => questions.map(() => ({ selected: [], note: '' })))

  const submit = useMutation({
    mutationFn: ({ answers, cancelled }: { answers: UserQuestionAnswer[]; cancelled: boolean }) =>
      Promise.resolve(AnswerQuestion(pending.id, answers, cancelled)),
    onSettled: () => cache.invalidateQueries({ queryKey: pendingQuestionsKey }),
    onSuccess: () => {
      cache.setQueryData<PendingQuestion[]>(pendingQuestionsKey, current => current?.filter(item => item.id !== pending.id))
    },
  })

  if (questions.length === 0) return null

  const currentIndex = Math.min(step, questions.length - 1)
  const current = questions[currentIndex]
  const currentDraft = drafts[currentIndex] ?? { selected: [], note: '' }
  const total = questions.length
  const busy = Boolean(stopping || submit.isPending)

  function updateDraft(index: number, updater: (draft: DraftAnswer) => DraftAnswer) {
    setDrafts(prev => prev.map((item, i) => (i === index ? updater(item) : item)))
  }

  function toggleOption(label: string) {
    updateDraft(currentIndex, draft => {
      if (current.multi_select) {
        const exists = draft.selected.includes(label)
        return { ...draft, selected: exists ? draft.selected.filter(item => item !== label) : [...draft.selected, label] }
      }
      return { ...draft, selected: draft.selected[0] === label ? [] : [label] }
    })
  }

  function hasAnswer(draft?: DraftAnswer) {
    return Boolean(draft && (draft.selected.length > 0 || draft.note.trim().length > 0))
  }

  const anyAnswered = drafts.some(hasAnswer)

  function sendAnswers() {
    const answers: UserQuestionAnswer[] = questions.map((item, index) => {
      const draft = drafts[index] ?? { selected: [], note: '' }
      return {
        question: item.question,
        selected: draft.selected,
        note: draft.note.trim(),
      }
    })
    submit.mutate({ answers, cancelled: false })
  }

  return (
    <Tabs value={String(currentIndex)} onValueChange={value => setStep(Number(value))} activationMode="manual">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <AnimatedGlyph meaning="circle-help" className="chat-activity-glyph shrink-0 text-muted-foreground" />
          <span className="truncate text-sm font-medium">{current.header || uiText('prompt_ask')}</span>
          {current.multi_select && <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">{uiText('prompt_multi')}</span>}
        </div>
        {total > 1 && (
          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{currentIndex + 1} / {total}</span>
        )}
      </div>

      {total > 1 && (
        <TabsList aria-label={uiText('prompt_list')}>
          {questions.map((item, index) => (
            <TabsTrigger key={item.id || index} value={String(index)} disabled={busy}>
              {hasAnswer(drafts[index]) && <Check aria-hidden="true" />}
              {item.header || uiText('prompt_number', { n: (index + 1).toLocaleString(locale) })}
            </TabsTrigger>
          ))}
        </TabsList>
      )}

      <TabsContent value={String(currentIndex)} asChild>
        <div className="flex flex-col gap-3" {...(total === 1 && { role: 'group', 'aria-label': current.question, 'aria-labelledby': undefined })}>
          <p className="text-sm leading-relaxed text-foreground">{current.question}</p>

          <div className="flex flex-col gap-1.5" role={current.multi_select ? 'group' : 'radiogroup'} aria-label={current.question}>
            {(current.options ?? []).map(option => {
              const selected = currentDraft.selected.includes(option.label)
              if (current.multi_select) {
                const checkboxId = `ask-q-${pending.id}-${currentIndex}-${option.label}`
                return (
                  <label key={option.label} htmlFor={checkboxId}
                    className={cn(
                      'flex cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2 text-sm transition-colors',
                      selected ? 'border-foreground/30 bg-muted/70' : 'border-border hover:bg-muted/40',
                      busy && 'pointer-events-none opacity-50',
                    )}>
                    <Checkbox id={checkboxId} className="mt-0.5" checked={selected} disabled={busy}
                      onCheckedChange={() => toggleOption(option.label)} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium text-foreground">{option.label}</span>
                      {option.description && <span className="mt-0.5 block text-xs text-muted-foreground">{option.description}</span>}
                    </span>
                  </label>
                )
              }
              return (
                <button key={option.label} type="button" role="radio" aria-checked={selected} disabled={busy}
                  onClick={() => toggleOption(option.label)}
                  className={cn(
                    'flex w-full items-start justify-between gap-2 rounded-xl border px-3 py-2 text-left text-sm transition-colors',
                    selected ? 'border-foreground/30 bg-muted/70' : 'border-border hover:bg-muted/40',
                    busy && 'pointer-events-none opacity-50',
                  )}>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium text-foreground">{option.label}</span>
                    {option.description && <span className="mt-0.5 block text-xs text-muted-foreground">{option.description}</span>}
                  </span>
                  {selected && <Check className="mt-0.5 size-4 shrink-0 text-foreground" aria-hidden="true" />}
                </button>
              )
            })}
          </div>

          <Input
            aria-label={uiText('prompt_detail')}
            placeholder={uiText('prompt_answer')}
            value={currentDraft.note}
            disabled={busy}
            maxLength={1000}
            onChange={event => updateDraft(currentIndex, draft => ({ ...draft, note: event.target.value }))}
            onKeyDown={event => {
              if (event.nativeEvent.isComposing || event.keyCode === 229) return
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                if (currentIndex < total - 1) setStep(currentIndex + 1)
                else if (anyAnswered && !busy) sendAnswers()
              }
            }}
          />
        </div>
      </TabsContent>

      {submit.isError && <p role="alert" className="text-sm text-destructive">{uiText('common_failure')}</p>}

      <div className="flex flex-wrap items-center justify-end gap-2">
        {onStop && (
          <Button type="button" variant="ghost" size="sm" className="mr-auto" disabled={busy} onClick={onStop}>
            {uiText('common_stop')}
          </Button>
        )}
        <Button type="button" variant="outline" size="sm" disabled={busy}
          onClick={() => submit.mutate({ answers: [], cancelled: true })}>
          {uiText('prompt_skip')}
        </Button>
        {total > 1 && currentIndex > 0 && (
          <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => setStep(currentIndex - 1)}>
            {uiText('prompt_previous')}
          </Button>
        )}
        {currentIndex < total - 1 ? (
          <Button type="button" size="sm" disabled={busy} onClick={() => setStep(currentIndex + 1)}>
            {uiText('prompt_next')}
          </Button>
        ) : (
          <Button type="button" size="sm" disabled={busy || !anyAnswered} onClick={sendAnswers}>
            {uiText('prompt_submit')}
          </Button>
        )}
      </div>
    </Tabs>
  )
}
