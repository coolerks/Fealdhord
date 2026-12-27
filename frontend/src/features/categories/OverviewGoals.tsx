import { useUI } from '@/i18n'
import { CircleCheck, CirclePause, Crosshair, Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { useTracking, type Tracking, type Goal } from './tracking'
import type {
  OverviewReport,
  OverviewItem,
} from '../../../bindings/github.com/coolerks/Fealdhord/internal/articlesummary/models'

export function OverviewGoals({
  id,
  config,
  report,
  renderItem,
  filter,
}: {
  filter?: (name: string, item: OverviewItem) => void
  id: string
  config: Tracking
  report?: OverviewReport | null
  renderItem: (item: OverviewItem) => React.ReactNode
}) {
  const uiText = useUI()
  const statuses = [
    { value: 'active', label: uiText('brief_active') },
    { value: 'paused', label: uiText('palette_paused') },
    { value: 'done', label: uiText('brief_done') },
  ]
  const [edit, setEdit] = useState<{ index: number; goal: Goal }>()
  const active = config.goals.filter((g) => g.status === 'active')
  function save(goals: Goal[]) {
    useTracking.getState().save(id, { ...config, goals })
    setEdit(undefined)
  }
  const add = () => setEdit({ index: config.goals.length, goal: { text: '', status: 'active' } })
  return (
    <section className="brief-card brief-goals">
      <div className="flex items-center justify-between gap-2">
        <h2 className="brief-heading">
          <Crosshair />
          {uiText('brief_goals')}
        </h2>
        <SimpleTooltip content={uiText('brief_add')}>
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={config.goals.length >= 8}
            aria-label={uiText('brief_add')}
            onClick={add}
          >
            <Plus />
          </Button>
        </SimpleTooltip>
      </div>
      <div className="divide-y">
        {config.goals.map((goal, index) => {
          const progress = report?.progress?.[active.indexOf(goal)]
          const Status = goal.status === 'done' ? CircleCheck : goal.status === 'paused' ? CirclePause : null
          return (
            <div key={index} className="pt-3 pb-4 last:pb-0">
              <Button
                variant="ghost"
                className="-mx-2 h-auto w-[calc(100%+1rem)] items-start justify-between gap-2 px-2 py-1.5 text-left whitespace-normal"
                aria-label={uiText('brief_edit', { name: goal.text })}
                onClick={() => setEdit({ index, goal })}
              >
                <span className="min-w-0 leading-relaxed wrap-anywhere">{goal.text}</span>
                <Pencil className="mt-1 size-3.5 text-muted-foreground" />
              </Button>
              {Status ? (
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Status className="size-3.5" />
                  {statuses.find((s) => s.value === goal.status)?.label}
                </span>
              ) : progress?.text ? (
                renderItem(progress)
              ) : (
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className="brief-dot" />
                  {progress ? uiText('brief_noChange') : uiText('brief_active')}
                </span>
              )}
              {progress?.refs?.length && filter ? (
                <Button
                  size="xs"
                  variant="ghost"
                  className="mt-1 text-muted-foreground"
                  onClick={() => filter(goal.text, progress)}
                >
                  {uiText('brief_related')} · {progress.refs.length}
                </Button>
              ) : null}
            </div>
          )
        })}
      </div>
      <Dialog
        open={!!edit}
        onOpenChange={(v) => {
          if (!v) setEdit(undefined)
        }}
      >
        {edit && (
          <DialogContent aria-describedby={undefined}>
            <DialogHeader>
              <DialogTitle>{uiText('brief_goals')}</DialogTitle>
            </DialogHeader>
            <Textarea
              aria-label={uiText('brief_content')}
              maxLength={240}
              value={edit.goal.text}
              placeholder={uiText('brief_placeholder')}
              onChange={(e) => setEdit({ ...edit, goal: { ...edit.goal, text: e.target.value } })}
            />
            <SearchableSelect
              label={uiText('brief_status')}
              options={statuses}
              value={edit.goal.status}
              onValueChange={(status) => setEdit({ ...edit, goal: { ...edit.goal, status: status as Goal['status'] } })}
            />
            <DialogFooter>
              {edit.index < config.goals.length && (
                <Button variant="ghost" onClick={() => save(config.goals.filter((_, i) => i !== edit.index))}>
                  {uiText('brief_delete')}
                </Button>
              )}
              <Button
                disabled={!edit.goal.text.trim()}
                onClick={() => {
                  const goals = [...config.goals]
                  goals[edit.index] = { ...edit.goal, text: edit.goal.text.trim() }
                  save(goals)
                }}
              >
                {uiText('brief_save')}
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </section>
  )
}
