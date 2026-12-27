import { useUI } from '@/i18n'
import { useId } from 'react'
import type { IconMeaning } from '@/components/animated-glyph'
import { ColorPicker } from '@/components/ui/color-picker'
import { Field, FieldLabel } from '@/components/ui/field'
import { IconPicker } from '@/components/ui/icon-picker'

export function IconAppearanceFields({ icon, color, fallback, disabled, onIconChange, onColorChange }: {
  icon: string
  color: string
  fallback: IconMeaning
  disabled: boolean
  onIconChange: (value: string) => void
  onColorChange: (value: string) => void
}) {
  const uiText = useUI()
  const iconID = useId()
  const colorID = useId()
  return <>
    <Field>
      <FieldLabel htmlFor={iconID}>{uiText('common_icon')}</FieldLabel>
      <IconPicker id={iconID} label={uiText('common_icon')} className="w-full" value={icon || fallback} fallback={fallback}
        disabled={disabled} onChange={onIconChange} />
    </Field>
    <Field>
      <FieldLabel htmlFor={colorID}>{uiText('common_color')}</FieldLabel>
      <ColorPicker id={colorID} label={uiText('common_color')} value={color} disabled={disabled} onChange={onColorChange} />
    </Field>
  </>
}
