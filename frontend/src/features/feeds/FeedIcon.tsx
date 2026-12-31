import { useUI } from '@/i18n'
import { Button } from '@/components/ui/button'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { TabsTrigger } from '@/components/ui/tabs'
import { useId, useState } from 'react'
import { Loader2, RefreshCw } from 'lucide-react'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { CustomIcon, hexColorRegex, parseFeedBuiltinIcon } from '@/components/custom-icon'
import { ColorPicker } from '@/components/ui/color-picker'
import { IconPicker } from '@/components/ui/icon-picker'
import { Input } from '@/components/ui/input'
import { Field, FieldLabel } from '@/components/ui/field'
import { cn } from '@/lib/utils'

export function FeedIcon({ data }: { data?: string }) {
  const [failed, setFailed] = useState<string>()
  const builtin = parseFeedBuiltinIcon(data)
  if (builtin) {
    return (
      <span className={cn('inline-flex shrink-0', builtin.color && 'category-glyph')} style={{ color: builtin.color }}>
        <CustomIcon value={builtin.icon} fallback="radio-tower" />
      </span>
    )
  }
  if (!data || data === failed || !/^data:image\/(x-icon|png|jpeg|gif|webp|svg\+xml);base64,/.test(data)) {
    return <AnimatedGlyph meaning="radio-tower" />
  }
  return <img src={data} alt="" draggable={false} width={16} height={16}
    className="feed-icon size-4 shrink-0 rounded-sm object-contain" onError={() => setFailed(data)} />
}

export function FeedIconField({
  data, useDefault, onChange, disabled, siteAvailable, customAllowed, customURL, onCustomURLChange, customData, icon, onIconChange, iconColor, onIconColorChange,
  onRefreshSiteIcon, refreshingSiteIcon, siteRefreshNote,
}: {
  data?: string
  useDefault: boolean
  onChange: (value: boolean) => void
  disabled: boolean
  siteAvailable: boolean
  customAllowed: boolean
  customURL?: string
  onCustomURLChange: (url: string) => void
  customData?: string
  icon?: string
  onIconChange?: (icon: string) => void
  iconColor?: string
  onIconColorChange?: (color: string) => void
  onRefreshSiteIcon?: () => void
  refreshingSiteIcon?: boolean
  siteRefreshNote?: string
}) {
  const uiText = useUI()
  const label = useId()
  const inputID = useId()
  const pickerID = useId()
  const colorID = useId()
  const mode = customURL !== undefined ? 'custom' : useDefault ? 'default' : 'site'
  const validColor = iconColor && hexColorRegex.test(iconColor) ? iconColor : undefined
  return <Field>
    <FieldLabel id={label}>{uiText('common_icon')}</FieldLabel>
    <div className="flex flex-wrap items-center gap-2">
      <ChoiceTabs aria-labelledby={label}
        disabled={disabled} value={mode} onValueChange={value => {
          if (value === 'custom') onCustomURLChange('')
          else if (value) onChange(value === 'default')
        }}>
        <TabsTrigger value="site" disabled={!siteAvailable}>
          {data ? <FeedIcon data={data} /> : <AnimatedGlyph meaning="external-link" />}{uiText('feed_site')}
        </TabsTrigger>
        <TabsTrigger value="default" onClick={() => onChange(true)}>
          <span className={cn('inline-flex shrink-0', validColor && 'category-glyph')} style={{ color: validColor }}>
            <CustomIcon value={icon || 'radio-tower'} fallback="radio-tower" />
          </span>
          {uiText('feed_built')}
        </TabsTrigger>
        <TabsTrigger value="custom" disabled={!customAllowed}>
          {customData ? <FeedIcon data={customData} /> : <AnimatedGlyph meaning="settings" />}{uiText('feed_custom')}
        </TabsTrigger>
      </ChoiceTabs>
      {onRefreshSiteIcon && customAllowed && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={disabled || refreshingSiteIcon}
          onClick={onRefreshSiteIcon}
        >
          {refreshingSiteIcon ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
          {uiText('feed_refetchIcon')}
        </Button>
      )}
    </div>
    {siteRefreshNote && (
      <p role="status" className="text-xs text-muted-foreground">{siteRefreshNote}</p>
    )}
    {mode === 'default' && onIconChange && (
      <div className="space-y-2.5 pt-1">
        <IconPicker
          id={pickerID}
          label={uiText('feed_icon')}
          className="w-full"
          disabled={disabled}
          value={icon || 'radio-tower'}
          fallback="radio-tower"
          onChange={onIconChange}
        />
        {onIconColorChange && (
          <Field>
            <FieldLabel htmlFor={colorID}>{uiText('common_color')}</FieldLabel>
            <ColorPicker
              id={colorID}
              label={uiText('common_color')}
              value={iconColor ?? ''}
              disabled={disabled}
              onChange={onIconColorChange}
            />
          </Field>
        )}
      </div>
    )}
    {customURL !== undefined && <Field>
      <FieldLabel htmlFor={inputID}>{uiText('feed_iconURL')}</FieldLabel>
      <Input id={inputID} type="url" required maxLength={4096} disabled={disabled || !customAllowed}
        value={customURL} onChange={event => onCustomURLChange(event.target.value)} />
    </Field>}
  </Field>
}
