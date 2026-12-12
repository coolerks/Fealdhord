import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { useTracking, type Tracking, type Goal } from './tracking'
import type { OverviewReport, OverviewItem } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articlesummary/models'

const statuses = [{ value: 'active', label: '追踪中' }, { value: 'paused', label: '已暂停' }, { value: 'done', label: '已完成' }]
export function OverviewGoals({ id, config, report, renderItem }: {
  id: string; config: Tracking; report?: OverviewReport | null; renderItem: (item: OverviewItem) => React.ReactNode
}) {
  const [edit, setEdit] = useState<{ index: number; goal: Goal }>()
  const active = config.goals.filter(g => g.status === 'active')
  function save(goals: Goal[]) {
    useTracking.getState().save(id, { ...config, goals })
    setEdit(undefined)
  }
  return <section>
    <div className="flex items-center justify-between">
      <h2 className="font-semibold">追踪目标</h2>
      <Button variant="ghost" size="sm" disabled={config.goals.length >= 8}
        onClick={() => setEdit({ index: config.goals.length, goal: { text: '', status: 'active' } })}>添加目标</Button>
    </div>
    {config.goals.map((goal, index) => {
      const progress = report?.progress?.[active.indexOf(goal)]
      return <div key={index} className="mt-3">
        <div className="flex items-center gap-3">
          <strong className="flex-1 text-sm font-medium wrap-anywhere">{goal.text}</strong>
          <span className="text-xs text-muted-foreground">{statuses.find(s => s.value === goal.status)?.label}</span>
          <Button size="sm" variant="ghost" onClick={() => setEdit({ index, goal })}>编辑</Button>
        </div>
        {progress && (progress.text ? renderItem(progress) : <p className="text-sm text-muted-foreground">本期暂无新进展</p>)}
      </div>
    })}
    <Dialog open={!!edit} onOpenChange={v => { if (!v) setEdit(undefined) }}>
      {edit && <DialogContent aria-describedby={undefined}>
        <DialogHeader><DialogTitle>追踪目标</DialogTitle></DialogHeader>
        <Textarea aria-label="目标内容" maxLength={240} value={edit.goal.text} placeholder="希望持续关注什么？"
          onChange={e => setEdit({ ...edit, goal: { ...edit.goal, text: e.target.value } })}/>
        <SearchableSelect label="目标状态" options={statuses} value={edit.goal.status}
          onValueChange={status => setEdit({ ...edit, goal: { ...edit.goal, status: status as Goal['status'] } })}/>
        <DialogFooter>
          {edit.index < config.goals.length && <Button variant="ghost" onClick={() => save(config.goals.filter((_, i) => i !== edit.index))}>删除目标</Button>}
          <Button disabled={!edit.goal.text.trim()} onClick={() => {
            const goals = [...config.goals]
            goals[edit.index] = { ...edit.goal, text: edit.goal.text.trim() }
            save(goals)
          }}>保存目标</Button>
        </DialogFooter>
      </DialogContent>}
    </Dialog>
  </section>
}
