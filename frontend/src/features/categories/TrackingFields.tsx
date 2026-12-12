import { LayoutFields } from './BriefLayout'
import { useId } from 'react'
import { Field, FieldLabel } from '@/components/ui/field'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { SettingRow } from '../settings/settings-primitives'
import { effective, useTracking, type Tracking } from './tracking'

const pages = [
  { value: 'overview', label: '概览' },
  { value: 'articles', label: '文章' },
]
const covers = [
  { value: 'article', label: '优先文章首图' },
  { value: 'builtin', label: '内置插画' },
]
const hours = [0, 1, 6, 12, 24].map((h) => ({
  value: String(h),
  label: h ? (h === 24 ? '每天' : '每 ' + h + ' 小时') : '手动',
}))
const flags = [
  { value: 'true', label: '开启' },
  { value: 'false', label: '关闭' },
]
const flag = (v: string) => (v === 'inherit' ? 'inherit' : v === 'true')

function Option({
  label,
  value,
  options,
  onChange,
  disabled = false,
}: {
  label: string
  value: string
  options: typeof pages
  onChange: (v: string) => void
  disabled?: boolean
}) {
  const id = useId()
  return (
    <SettingRow>
      <FieldLabel className="font-normal" htmlFor={id}>
        {label}
      </FieldLabel>
      <SearchableSelect
        id={id}
        className="w-48 max-w-full"
        disabled={disabled}
        label={label}
        value={value}
        options={options}
        onValueChange={onChange}
      />
    </SettingRow>
  )
}

export function CategoryDefault() {
  const { landing, setLanding, global: g, update } = useTracking()
  return (
    <>
      {(
        [
          ['enabled', '分类专题追踪'],
          ['feedEnabled', '订阅专题追踪'],
        ] as const
      ).map(([key, label]) => (
        <div key={key}>
          <SettingRow>
            <FieldLabel htmlFor={key}>{label}</FieldLabel>
            <Switch id={key} checked={g[key]} onCheckedChange={(value) => update({ [key]: value })} />
          </SettingRow>
          <Option
            label={key === 'enabled' ? '打开分类时显示' : '打开订阅时显示'}
            value={key === 'enabled' ? landing : g.feedLanding}
            options={pages}
            onChange={(v) =>
              key === 'enabled'
                ? setLanding(v === 'articles' ? v : 'overview')
                : update({ feedLanding: v === 'overview' ? v : 'articles' })
            }
          />
        </div>
      ))}
      <Option
        label="概览头图"
        options={covers}
        value={g.cover}
        onChange={(v) => update({ cover: v === 'builtin' ? v : 'article' })}
      />
      <Option
        label="AI 更新频率"
        options={hours}
        value={String(g.hours)}
        onChange={(v) => update({ hours: Number(v) })}
      />
      <SettingRow>
        <FieldLabel htmlFor="overview-notify">目标有新进展时在应用内提醒</FieldLabel>
        <Switch id="overview-notify" checked={g.notify} onCheckedChange={(notify) => update({ notify })} />
      </SettingRow>
      <div className="px-3.5 py-3">
        <h3 className="mb-3 font-medium">默认概览布局</h3>
        <LayoutFields layout={g.layout} change={(layout) => update({ layout })} />
      </div>
      <p className="px-3.5 py-2 text-xs leading-relaxed text-muted-foreground">
        分类和订阅共用头图、更新频率与提醒。定时更新会将每个启用追踪的范围最近 7 天内最多 40
        篇文章的标题、来源、日期、摘要、追踪方向和目标发送给概览模型。可在「服务与模型 → 用途分配」中选择模型。
      </p>
    </>
  )
}

export function TrackingFields({
  config,
  change,
  busy,
  feed = false,
}: {
  config: Tracking
  change: (next: Tracking) => void
  busy: boolean
  feed?: boolean
}) {
  const { global: g, landing } = useTracking()
  const inherited = (options: typeof pages, value: string | boolean | number) => [
    { value: 'inherit', label: '跟随全局 · ' + options.find((o) => o.value === String(value))?.label },
    ...options,
  ]
  return (
    <div className="-mx-3.5">
      <Option
        label="专题追踪"
        disabled={busy}
        options={inherited(flags, feed ? g.feedEnabled : g.enabled)}
        value={String(config.enabled)}
        onChange={(v) => change({ ...config, enabled: flag(v) })}
      />
      {effective(config, g, feed).enabled && (
        <>
          <Option
            label={feed ? '打开此订阅时显示' : '打开此分类时显示'}
            disabled={busy}
            options={inherited(pages, feed ? g.feedLanding : landing)}
            value={config.landing}
            onChange={(v) => change({ ...config, landing: v === 'articles' || v === 'overview' ? v : 'inherit' })}
          />
          <Option
            label="此概览头图"
            disabled={busy}
            options={inherited(covers, g.cover)}
            value={config.cover ?? 'inherit'}
            onChange={(v) => change({ ...config, cover: v === 'article' || v === 'builtin' ? v : 'inherit' })}
          />
          <Field className="px-3.5 py-2">
            <FieldLabel htmlFor="track-direction">追踪方向</FieldLabel>
            <Textarea
              id="track-direction"
              disabled={busy}
              maxLength={500}
              value={config.direction}
              placeholder="默认参考名称与描述"
              onChange={(e) => change({ ...config, direction: e.target.value })}
            />
          </Field>
          <Option
            label="此专题 AI 更新频率"
            disabled={busy}
            options={inherited(hours, g.hours)}
            value={String(config.hours)}
            onChange={(v) => change({ ...config, hours: v === 'inherit' ? 'inherit' : Number(v) })}
          />
          <p className="px-3.5 text-xs text-muted-foreground">
            定时更新分析最近 7 天，最多发送 40 篇文章的标题、来源、日期、摘要及追踪方向与目标给概览模型。
          </p>
          <Option
            label="目标进展提醒"
            disabled={busy}
            options={inherited(flags, g.notify)}
            value={String(config.notify)}
            onChange={(v) => change({ ...config, notify: flag(v) })}
          />
        </>
      )}
    </div>
  )
}
