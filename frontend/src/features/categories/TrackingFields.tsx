import { useUI } from '@/i18n'
import { LayoutFields } from './BriefLayout'
import { useId } from 'react'
import { Field, FieldLabel } from '@/components/ui/field'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { SettingRow } from '../settings/settings-primitives'
import { effective, useTracking, type Tracking } from './tracking'

function useTrackingOptions() {
  const uiText = useUI()
  const pages = [
    { value: 'overview', label: uiText('track_overview') },
    { value: 'articles', label: uiText('menu_article') },
  ]
  const covers = [
    { value: 'article', label: uiText('track_article') },
    { value: 'builtin', label: uiText('track_art') },
  ]
  const hours = [0, 1, 6, 12, 24].map((h) => ({
    value: String(h),
    label: h ? (h === 24 ? uiText('track_daily') : uiText('layout_hours', { hours: String(h), count: h })) : uiText('track_manual'),
  }))
  const flags = [
    { value: 'true', label: uiText('feed_on') },
    { value: 'false', label: uiText('reply_off') },
  ]
  return { pages, covers, hours, flags, uiText }
}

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
  options: { value: string; label: string }[]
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
  const { pages, covers, hours, uiText } = useTrackingOptions()
  const { landing, setLanding, global: g, update } = useTracking()
  return (
    <>
      {(
        [
          ['enabled', uiText('track_cat')],
          ['feedEnabled', uiText('track_feed')],
        ] as const
      ).map(([key, label]) => (
        <div key={key}>
          <SettingRow>
            <FieldLabel htmlFor={key}>{label}</FieldLabel>
            <Switch id={key} checked={g[key]} onCheckedChange={(value) => update({ [key]: value })} />
          </SettingRow>
          <Option
            label={key === 'enabled' ? uiText('track_openCat') : uiText('track_openFeed')}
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
        label={uiText('track_cover')}
        options={covers}
        value={g.cover}
        onChange={(v) => update({ cover: v === 'builtin' ? v : 'article' })}
      />
      <Option
        label={uiText('track_rate')}
        options={hours}
        value={String(g.hours)}
        onChange={(v) => update({ hours: Number(v) })}
      />
      <SettingRow>
        <FieldLabel htmlFor="overview-notify">{uiText('track_notify')}</FieldLabel>
        <Switch id="overview-notify" checked={g.notify} onCheckedChange={(notify) => update({ notify })} />
      </SettingRow>
      <div className="px-3.5 py-3">
        <h3 className="mb-3 font-medium">{uiText('track_layout')}</h3>
        <LayoutFields layout={g.layout} change={(layout) => update({ layout })} />
      </div>
      <p className="px-3.5 py-2 text-xs leading-relaxed text-muted-foreground">
        {uiText('track_shared')} {uiText('track_disclosure')}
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
  const { pages, covers, hours, flags, uiText } = useTrackingOptions()
  const { global: g, landing } = useTracking()
  const inherited = (options: typeof pages, value: string | boolean | number) => [
    { value: 'inherit', label: uiText('common_inherit') + ' · ' + options.find((o) => o.value === String(value))?.label },
    ...options,
  ]
  return (
    <div className="-mx-3.5">
      <Option
        label={uiText('track_tracking')}
        disabled={busy}
        options={inherited(flags, feed ? g.feedEnabled : g.enabled)}
        value={String(config.enabled)}
        onChange={(v) => change({ ...config, enabled: flag(v) })}
      />
      {effective(config, g, feed).enabled && (
        <>
          <Option
            label={feed ? uiText('track_openFeed') : uiText('track_openCat')}
            disabled={busy}
            options={inherited(pages, feed ? g.feedLanding : landing)}
            value={config.landing}
            onChange={(v) => change({ ...config, landing: v === 'articles' || v === 'overview' ? v : 'inherit' })}
          />
          <Option
            label={uiText('track_cover')}
            disabled={busy}
            options={inherited(covers, g.cover)}
            value={config.cover ?? 'inherit'}
            onChange={(v) => change({ ...config, cover: v === 'article' || v === 'builtin' ? v : 'inherit' })}
          />
          <Field className="px-3.5 py-2">
            <FieldLabel htmlFor="track-direction">{uiText('track_direction')}</FieldLabel>
            <Textarea
              id="track-direction"
              disabled={busy}
              maxLength={500}
              value={config.direction}
              placeholder={uiText('track_hint')}
              onChange={(e) => change({ ...config, direction: e.target.value })}
            />
          </Field>
          <Option
            label={uiText('track_rate')}
            disabled={busy}
            options={inherited(hours, g.hours)}
            value={String(config.hours)}
            onChange={(v) => change({ ...config, hours: v === 'inherit' ? 'inherit' : Number(v) })}
          />
          <p className="px-3.5 text-xs text-muted-foreground">
            {uiText('track_disclosure')}
          </p>
          <Option
            label={uiText('track_remind')}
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
