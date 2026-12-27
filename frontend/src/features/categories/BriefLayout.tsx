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
  topics: 'track_topics',
  questions: 'track_questions',
  reading: 'track_reading',
  notes: 'track_notes',
  charts: 'track_charts',
} as const
export type Layout = Partial<Record<keyof typeof modules, boolean>> & { count?: number }
export function LayoutFields({ layout = {}, change }: { layout?: Layout; change: (value: Layout) => void }) {
  const uiText = useUI()
  const prefix = useId()
  return (
    <div className="space-y-3">
      {(Object.keys(modules) as (keyof typeof modules)[]).map((key) => (
        <div className="flex items-center justify-between" key={key}>
          <label htmlFor={prefix + key}>{uiText(modules[key])}</label>
          <Switch
            id={prefix + key}
            checked={layout[key] !== false}
            onCheckedChange={(v) => change({ ...layout, [key]: v })}
          />
        </div>
      ))}
      <div className="flex items-center justify-between">
        <label htmlFor={prefix + 'count'}>{uiText('track_count')}</label>
        <SearchableSelect
          id={prefix + 'count'}
          label={uiText('track_count')}
          value={String(layout.count ?? 3)}
          options={[0, 2, 3, 6].map((v) => ({ value: String(v), label: v ? uiText('day_articles', { n: String(v) }) : uiText('layout_hidden') }))}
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
            <label htmlFor="brief-inherit">{uiText('track_inherit')}</label>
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
