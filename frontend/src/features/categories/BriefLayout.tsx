import { useUI } from '@/i18n'
import { useId } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { Dialog, DialogContent, DialogBody, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { Switch } from '@/components/ui/switch'
import { useTracking, type Tracking } from './tracking'

const modules = {
  topics: '核心议题',
  questions: '深入了解',
  reading: '我的阅读',
  notes: '近期高亮与笔记',
  charts: '发文与来源分布',
}
export type Layout = Partial<Record<keyof typeof modules, boolean>> & { count?: number }
export function LayoutFields({ layout = {}, change }: { layout?: Layout; change: (value: Layout) => void }) {
  const prefix = useId()
  return (
    <div className="space-y-3">
      {(Object.keys(modules) as (keyof typeof modules)[]).map((key) => (
        <div className="flex items-center justify-between" key={key}>
          <label htmlFor={prefix + key}>{modules[key]}</label>
          <Switch
            id={prefix + key}
            checked={layout[key] !== false}
            onCheckedChange={(v) => change({ ...layout, [key]: v })}
          />
        </div>
      ))}
      <div className="flex items-center justify-between">
        <label htmlFor={prefix + 'count'}>推荐篇数</label>
        <SearchableSelect
          id={prefix + 'count'}
          label="推荐篇数"
          value={String(layout.count ?? 3)}
          options={[0, 2, 3, 6].map((v) => ({ value: String(v), label: v ? v + ' 篇' : '隐藏' }))}
          onValueChange={(v) => change({ ...layout, count: Number(v) })}
        />
      </div>
    </div>
  )
}
export function BriefLayout({ id, config, clear }: { id: string; config: Tracking; clear: () => void }) {
  const uiText = useUI()
  const { global, save } = useTracking()
  function change(layout?: Layout) {
    clear()
    save(id, { ...config, layout })
  }
  return (
    <Dialog>
      <SimpleTooltip content={uiText('common_overview')}>
        <DialogTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={uiText('common_overview')}>
            <SlidersHorizontal />
          </Button>
        </DialogTrigger>
      </SimpleTooltip>
      <DialogContent aria-describedby={undefined} className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{uiText('common_overview')}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <div className="mb-4 flex items-center justify-between">
            <label htmlFor="brief-inherit">跟随全局布局</label>
            <Switch
              id="brief-inherit"
              checked={!config.layout}
              onCheckedChange={(v) => change(v ? undefined : (global.layout ?? {}))}
            />
          </div>
          {config.layout && <LayoutFields layout={config.layout} change={change} />}
        </DialogBody>
      </DialogContent>
    </Dialog>
  )
}
