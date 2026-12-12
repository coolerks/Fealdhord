import { Field, FieldLabel } from '@/components/ui/field'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { useTracking, type Tracking } from './tracking'

const pages = [{ value: 'overview', label: '概览' }, { value: 'articles', label: '文章' }]

export function CategoryDefault() {
  const { landing, setLanding } = useTracking()
  return <>
    <label htmlFor="category-default">打开分类时显示</label>
    <SearchableSelect id="category-default" label="打开分类时显示" options={pages} value={landing}
      onValueChange={v => setLanding(v === 'articles' ? v : 'overview')} />
  </>
}

export function TrackingFields({ config, change, busy }: {
  config: Tracking; change: (next: Tracking) => void; busy: boolean
}) {
  return <>
    <Field orientation="horizontal">
      <FieldLabel htmlFor="category-tracking">专题追踪</FieldLabel>
      <Switch id="category-tracking" disabled={busy} checked={config.enabled}
        onCheckedChange={enabled => change({ ...config, enabled })}/>
    </Field>
    {config.enabled && <>
      <Field>
        <FieldLabel htmlFor="category-landing">打开此分类时显示</FieldLabel>
        <SearchableSelect id="category-landing" disabled={busy} label="打开此分类时显示" value={config.landing}
          options={[{ value: 'inherit', label: '跟随全局' }, ...pages]}
          onValueChange={v => change({ ...config, landing: v === 'articles' || v === 'overview' ? v : 'inherit' })}/>
      </Field>
      <Field>
        <FieldLabel htmlFor="track-direction">追踪方向</FieldLabel>
        <Textarea id="track-direction" disabled={busy} maxLength={500} value={config.direction}
          placeholder="默认参考分类名称与描述" onChange={e => change({ ...config, direction: e.target.value })}/>
      </Field>
      <Field>
        <FieldLabel htmlFor="track-hours">AI 更新频率</FieldLabel>
        <SearchableSelect id="track-hours" disabled={busy} label="AI 更新频率" value={String(config.hours)}
          options={[0,1,6,12,24].map(h => ({ value: String(h), label: h ? (h === 24 ? '每天' : '每 ' + h + ' 小时') : '手动' }))}
          onValueChange={v => change({ ...config, hours: Number(v) })}/>
        <p className="text-xs text-muted-foreground">生成时将追踪方向、目标和最多 40 篇文章的标题、来源、日期及摘要发送给摘要模型。定时更新分析最近 7 天。</p>
      </Field>
      {config.hours > 0 && <Field orientation="horizontal">
        <FieldLabel htmlFor="track-alert">目标有新进展时在应用内提醒</FieldLabel>
        <Switch id="track-alert" disabled={busy} checked={config.notify} onCheckedChange={notify => change({ ...config, notify })}/>
      </Field>}
    </>}
  </>
}
