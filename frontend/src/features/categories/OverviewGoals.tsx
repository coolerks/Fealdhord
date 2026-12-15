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

const statuses = [
  { value: 'active', label: '追踪中' },
  { value: 'paused', label: '已暂停' },
  { value: 'done', label: '已完成' },
]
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
          追踪目标
        </h2>
        <SimpleTooltip content="添加目标">
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={config.goals.length >= 8}
            aria-label="添加目标"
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
                aria-label={'编辑目标 ' + goal.text}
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
                  {progress ? '本期暂无新进展' : '追踪中'}
                </span>
              )}
              {progress?.refs?.length && filter ? (
                <Button
                  size="xs"
                  variant="ghost"
                  className="mt-1 text-muted-foreground"
                  onClick={() => filter(goal.text, progress)}
                >
                  筛选相关文章 · {progress.refs.length}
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
              <DialogTitle>追踪目标</DialogTitle>
            </DialogHeader>
            <Textarea
              aria-label="目标内容"
              maxLength={240}
              value={edit.goal.text}
              placeholder="希望持续关注什么？"
              onChange={(e) => setEdit({ ...edit, goal: { ...edit.goal, text: e.target.value } })}
            />
            <SearchableSelect
              label="目标状态"
              options={statuses}
              value={edit.goal.status}
              onValueChange={(status) => setEdit({ ...edit, goal: { ...edit.goal, status: status as Goal['status'] } })}
            />
            <DialogFooter>
              {edit.index < config.goals.length && (
                <Button variant="ghost" onClick={() => save(config.goals.filter((_, i) => i !== edit.index))}>
                  删除目标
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
                保存目标
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </section>
  )
}
