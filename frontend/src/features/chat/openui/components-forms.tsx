import { useEffect, useId, useMemo, useState } from 'react'
import {
  FormNameContext,
  FormValidationContext,
  action as actionSchema,
  defineComponent,
  parseRules,
  reactive,
  useCreateFormValidation,
  useFormName,
  useFormValidation,
  useGetFieldValue,
  useIsStreaming,
  useSetDefaultValue,
  useSetFieldValue,
  useStateField,
  useTriggerAction,
} from '@openuidev/react-lang'
import { Plus, Star, X } from 'lucide-react'
import { z } from 'zod/v4'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroupItem } from '@/components/ui/toggle-group'
import { cn } from '@/lib/utils'
import { OpenUIIcon } from './icon'

const optionItemSchema = z.object({
  value: z.string(),
  label: z.string(),
  description: z.string().optional(),
  icon: z.string().optional(),
})

function useFieldBinding<T>(
  name: string,
  componentType: string,
  reactiveProp: unknown,
  defaultValue: T,
  required?: boolean,
) {
  const formName = useFormName()
  const streaming = useIsStreaming()
  const getFieldValue = useGetFieldValue()
  const setFieldValue = useSetFieldValue()
  const validation = useFormValidation()
  const stateField = useStateField<T>(name, reactiveProp as T | undefined)

  const stored = getFieldValue(formName, name) as T | undefined
  const value = (stateField.value !== undefined ? stateField.value : stored !== undefined ? stored : defaultValue) as T

  useSetDefaultValue({
    formName,
    componentType,
    name,
    existingValue: stored,
    defaultValue: stateField.value !== undefined ? stateField.value : defaultValue,
  })

  const rules = useMemo(() => (required ? parseRules({ required: true }) : []), [required])
  useEffect(() => {
    if (!validation || rules.length === 0) return
    validation.registerField(name, rules, () => {
      const current = getFieldValue(formName, name)
      return current !== undefined ? current : value
    })
    return () => validation.unregisterField(name)
  }, [validation, name, rules, formName, getFieldValue, value])

  const error = validation?.getFieldError(name)

  function setValue(next: T) {
    stateField.setValue(next as Parameters<typeof stateField.setValue>[0])
    setFieldValue(formName, componentType, name, next, true)
    if (validation && rules.length > 0) {
      validation.validateField(name, next, rules)
    }
  }

  return { value, setValue, streaming, error }
}

export const FormComponent = defineComponent({
  name: 'Form',
  description: 'Interactive form container managing field state, validation, submit, and reset.',
  props: z.object({
    name: z.string().describe('Unique form identifier'),
    children: z.array(z.any()).describe('FormField and input components'),
    title: z.string().optional(),
    description: z.string().optional(),
    icon: z.string().optional(),
    submitLabel: z.string().optional().describe('Submit button text, default 提交'),
    submitMessage: z.string().optional().describe('Human-readable intent sent to assistant on submit'),
    resetLabel: z.string().optional().describe('Optional reset button text'),
  }),
  component: function FormView({ props, renderNode }) {
    const validation = useCreateFormValidation()
    const triggerAction = useTriggerAction()
    const streaming = useIsStreaming()
    const [submitted, setSubmitted] = useState(false)

    function handleSubmit(e: React.FormEvent) {
      e.preventDefault()
      if (streaming) return
      if (!validation.validateForm()) return
      setSubmitted(true)
      triggerAction(props.submitMessage || props.submitLabel || `提交表单：${props.title || props.name}`, props.name)
    }

    return (
      <FormNameContext.Provider value={props.name}>
        <FormValidationContext.Provider value={validation}>
          <form
            onSubmit={handleSubmit}
            className="min-w-0 space-y-3.5 rounded-xl border border-border/80 bg-card p-4 shadow-xs"
          >
            {(props.title || props.description) && (
              <div className="flex items-start gap-2.5">
                {props.icon && (
                  <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted/70 text-foreground">
                    <OpenUIIcon name={props.icon} className="size-4" />
                  </span>
                )}
                <div className="min-w-0">
                  {props.title && <h4 className="text-sm font-semibold text-foreground">{props.title}</h4>}
                  {props.description && <p className="mt-0.5 text-xs text-muted-foreground">{props.description}</p>}
                </div>
              </div>
            )}
            <div className="flex min-w-0 flex-col gap-3">
              {(props.children ?? []).map((child, idx) => (
                <div key={idx} className="min-w-0">
                  {renderNode(child)}
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border/60 pt-3">
              {submitted && <span className="mr-auto text-[11px] text-emerald-600 dark:text-emerald-400">已提交</span>}
              {props.resetLabel && (
                <Button type="reset" variant="outline" size="sm" disabled={streaming}>
                  {props.resetLabel}
                </Button>
              )}
              <Button type="submit" size="sm" disabled={streaming}>
                {props.submitLabel || '提交'}
              </Button>
            </div>
          </form>
        </FormValidationContext.Provider>
      </FormNameContext.Provider>
    )
  },
})

export const FormFieldComponent = defineComponent({
  name: 'FormField',
  description: 'Wraps an input control with a label, optional required mark, and hint.',
  props: z.object({
    label: z.string(),
    input: z.any().describe('Input component'),
    hint: z.string().optional(),
    required: z.boolean().optional(),
  }),
  component: ({ props, renderNode }) => (
    <div className="min-w-0 space-y-1.5">
      <div className="flex items-center gap-1 text-xs font-medium text-foreground">
        <span>{props.label}</span>
        {props.required && <span className="text-destructive">*</span>}
      </div>
      <div>{renderNode(props.input)}</div>
      {props.hint && <p className="text-[11px] leading-relaxed text-muted-foreground">{props.hint}</p>}
    </div>
  ),
})

export const TextInputComponent = defineComponent({
  name: 'TextInput',
  description: 'Single-line text, number, email, url, or date input bound to form state or $var.',
  props: z.object({
    name: z.string(),
    placeholder: z.string().optional(),
    type: z.enum(['text', 'number', 'email', 'url', 'date']).optional(),
    value: reactive(z.string()).optional(),
    required: z.boolean().optional(),
    icon: z.string().optional(),
  }),
  component: function TextInputView({ props }) {
    const id = useId()
    const { value, setValue, streaming, error } = useFieldBinding<string>(
      props.name,
      'TextInput',
      props.value,
      '',
      props.required,
    )
    return (
      <div className="space-y-1">
        <div className="relative">
          {props.icon && (
            <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-muted-foreground">
              <OpenUIIcon name={props.icon} className="size-3.5" />
            </span>
          )}
          <Input
            id={id}
            type={props.type ?? 'text'}
            value={value ?? ''}
            placeholder={props.placeholder}
            disabled={streaming}
            aria-label={props.placeholder || props.name}
            aria-invalid={Boolean(error)}
            className={cn(props.icon && 'pl-8')}
            onChange={e => setValue(e.target.value)}
          />
        </div>
        {error && <p className="text-[11px] text-destructive">{error}</p>}
      </div>
    )
  },
})

export const TextAreaComponent = defineComponent({
  name: 'TextArea',
  description: 'Multi-line text input bound to form state or $var.',
  props: z.object({
    name: z.string(),
    placeholder: z.string().optional(),
    rows: z.number().int().min(2).max(10).optional(),
    value: reactive(z.string()).optional(),
    required: z.boolean().optional(),
  }),
  component: function TextAreaView({ props }) {
    const { value, setValue, streaming, error } = useFieldBinding<string>(
      props.name,
      'TextArea',
      props.value,
      '',
      props.required,
    )
    return (
      <div className="space-y-1">
        <Textarea
          rows={props.rows ?? 3}
          value={value ?? ''}
          placeholder={props.placeholder}
          disabled={streaming}
          aria-label={props.placeholder || props.name}
          aria-invalid={Boolean(error)}
          onChange={e => setValue(e.target.value)}
        />
        {error && <p className="text-[11px] text-destructive">{error}</p>}
      </div>
    )
  },
})

export const SelectFieldComponent = defineComponent({
  name: 'SelectField',
  description: 'Searchable single-select or multi-select dropdown using SearchableSelect.',
  props: z.object({
    name: z.string(),
    options: z.array(optionItemSchema),
    multiple: z.boolean().optional().describe('Allow selecting multiple options'),
    placeholder: z.string().optional(),
    value: reactive(z.union([z.string(), z.array(z.string())])).optional(),
    required: z.boolean().optional(),
  }),
  component: function SelectFieldView({ props }) {
    const multiple = Boolean(props.multiple)
    const { value, setValue, streaming, error } = useFieldBinding<string | string[]>(
      props.name,
      'SelectField',
      props.value,
      multiple ? [] : '',
      props.required,
    )
    const selectOptions = useMemo(
      () =>
        (props.options ?? []).map(opt => ({
          value: opt.value,
          label: opt.label,
          description: opt.description,
        })),
      [props.options],
    )

    return (
      <div className="space-y-1">
        <SearchableSelect
          label={props.placeholder || props.name}
          placeholder={props.placeholder || '请选择…'}
          options={selectOptions}
          value={
            multiple
              ? (Array.isArray(value) ? value : value ? [value] : [])
              : (Array.isArray(value) ? (value[0] ?? '') : (value ?? ''))
          }
          disabled={streaming}
          className="w-full justify-between"
          onValueChange={selected => {
            if (!multiple) {
              setValue(selected)
              return
            }
            const current = Array.isArray(value) ? value : value ? [value] : []
            setValue(current.includes(selected) ? current.filter(v => v !== selected) : [...current, selected])
          }}
        />
        {error && <p className="text-[11px] text-destructive">{error}</p>}
      </div>
    )
  },
})

export const SwitchFieldComponent = defineComponent({
  name: 'SwitchField',
  description: 'Boolean toggle switch with label and optional description.',
  props: z.object({
    name: z.string(),
    label: z.string(),
    description: z.string().optional(),
    value: reactive(z.boolean()).optional(),
  }),
  component: function SwitchFieldView({ props }) {
    const id = useId()
    const { value, setValue, streaming } = useFieldBinding<boolean>(props.name, 'SwitchField', props.value, false)
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-muted/20 px-3 py-2">
        <div className="min-w-0">
          <Label htmlFor={id} className="text-xs font-medium text-foreground">
            {props.label}
          </Label>
          {props.description && <p className="mt-0.5 text-[11px] text-muted-foreground">{props.description}</p>}
        </div>
        <Switch id={id} checked={Boolean(value)} disabled={streaming} onCheckedChange={checked => setValue(Boolean(checked))} />
      </div>
    )
  },
})

export const CheckboxGroupComponent = defineComponent({
  name: 'CheckboxGroup',
  description: 'Multi-choice checkbox group for selecting zero or more options.',
  props: z.object({
    name: z.string(),
    options: z.array(optionItemSchema),
    value: reactive(z.array(z.string())).optional(),
    required: z.boolean().optional(),
  }),
  component: function CheckboxGroupView({ props }) {
    const baseId = useId()
    const { value, setValue, streaming, error } = useFieldBinding<string[]>(
      props.name,
      'CheckboxGroup',
      props.value,
      [],
      props.required,
    )
    const selected = Array.isArray(value) ? value : []

    function toggle(optValue: string) {
      setValue(selected.includes(optValue) ? selected.filter(v => v !== optValue) : [...selected, optValue])
    }

    return (
      <div className="space-y-1.5">
        <div className="space-y-1.5">
          {(props.options ?? []).map((opt, idx) => {
            const id = `${baseId}-${idx}`
            const checked = selected.includes(opt.value)
            return (
              <label
                key={opt.value}
                htmlFor={id}
                className={cn(
                  'flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 text-xs transition-colors',
                  checked ? 'border-primary/40 bg-primary/5' : 'border-border/60 bg-card hover:bg-muted/35',
                  streaming && 'pointer-events-none opacity-60',
                )}
              >
                <Checkbox
                  id={id}
                  checked={checked}
                  disabled={streaming}
                  onCheckedChange={() => toggle(opt.value)}
                  className="mt-0.5"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 font-medium text-foreground">
                    {opt.icon && <OpenUIIcon name={opt.icon} className="size-3.5 text-muted-foreground" />}
                    <span>{opt.label}</span>
                  </span>
                  {opt.description && <span className="mt-0.5 block text-[11px] text-muted-foreground">{opt.description}</span>}
                </span>
              </label>
            )
          })}
        </div>
        {error && <p className="text-[11px] text-destructive">{error}</p>}
      </div>
    )
  },
})

export const RadioGroupComponent = defineComponent({
  name: 'RadioGroup',
  description: 'Single-choice option cards or list, ideal for letting the user pick a plan or preference.',
  props: z.object({
    name: z.string(),
    options: z.array(optionItemSchema),
    value: reactive(z.string()).optional(),
    layout: z.enum(['list', 'cards']).optional(),
    required: z.boolean().optional(),
  }),
  component: function RadioGroupView({ props }) {
    const { value, setValue, streaming, error } = useFieldBinding<string>(
      props.name,
      'RadioGroup',
      props.value,
      '',
      props.required,
    )
    const isCards = props.layout === 'cards'
    return (
      <div className="space-y-1.5">
        <div
          role="radiogroup"
          aria-label={props.name}
          className={cn(isCards ? 'grid gap-2' : 'space-y-1.5')}
          style={isCards ? { gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 11rem), 1fr))' } : undefined}
        >
          {(props.options ?? []).map(opt => {
            const selected = value === opt.value
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={streaming}
                onClick={() => setValue(opt.value)}
                className={cn(
                  'flex items-start gap-2.5 rounded-lg border px-3 py-2 text-left text-xs transition-colors',
                  selected ? 'border-primary bg-primary/6 text-foreground' : 'border-border/70 bg-card hover:bg-muted/35',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border',
                    selected ? 'border-primary bg-primary' : 'border-input bg-background',
                  )}
                >
                  {selected && <span className="size-1.5 rounded-full bg-primary-foreground" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 font-medium text-foreground">
                    {opt.icon && <OpenUIIcon name={opt.icon} className="size-3.5 text-muted-foreground" />}
                    <span>{opt.label}</span>
                  </span>
                  {opt.description && <span className="mt-0.5 block text-[11px] text-muted-foreground">{opt.description}</span>}
                </span>
              </button>
            )
          })}
        </div>
        {error && <p className="text-[11px] text-destructive">{error}</p>}
      </div>
    )
  },
})

export const SegmentedFieldComponent = defineComponent({
  name: 'SegmentedField',
  description: 'Compact segmented control for switching between 2-5 short choices.',
  props: z.object({
    name: z.string(),
    options: z.array(optionItemSchema),
    value: reactive(z.string()).optional(),
  }),
  component: function SegmentedFieldView({ props }) {
    const firstValue = props.options?.[0]?.value ?? ''
    const { value, setValue, streaming } = useFieldBinding<string>(props.name, 'SegmentedField', props.value, firstValue)
    return (
      <SegmentedControl
        value={value || firstValue}
        disabled={streaming}
        onValueChange={next => {
          if (next) setValue(next)
        }}
      >
        {(props.options ?? []).map(opt => (
          <ToggleGroupItem key={opt.value} value={opt.value} className="gap-1.5 px-2.5 text-xs">
            {opt.icon && <OpenUIIcon name={opt.icon} className="size-3.5" />}
            <span>{opt.label}</span>
          </ToggleGroupItem>
        ))}
      </SegmentedControl>
    )
  },
})

export const SliderFieldComponent = defineComponent({
  name: 'SliderField',
  description: 'Numeric range slider with live readout value.',
  props: z.object({
    name: z.string(),
    min: z.number(),
    max: z.number(),
    step: z.number().optional(),
    unit: z.string().optional(),
    value: reactive(z.number()).optional(),
  }),
  component: function SliderFieldView({ props }) {
    const { value, setValue, streaming } = useFieldBinding<number>(props.name, 'SliderField', props.value, props.min)
    const numeric = typeof value === 'number' && Number.isFinite(value) ? value : props.min
    return (
      <div className="flex items-center gap-3 py-1">
        <Slider
          min={props.min}
          max={props.max}
          step={props.step ?? 1}
          value={[numeric]}
          disabled={streaming}
          thumbProps={{ 'aria-label': props.name }}
          onValueChange={vals => {
            if (typeof vals[0] === 'number') setValue(vals[0])
          }}
        />
        <span className="min-w-12 shrink-0 text-right font-mono text-xs font-medium text-foreground tabular-nums">
          {numeric}
          {props.unit ?? ''}
        </span>
      </div>
    )
  },
})

export const RatingFieldComponent = defineComponent({
  name: 'RatingField',
  description: 'Interactive star rating input (1-5 or custom max).',
  props: z.object({
    name: z.string(),
    max: z.number().int().min(3).max(10).optional(),
    value: reactive(z.number()).optional(),
  }),
  component: function RatingFieldView({ props }) {
    const max = props.max ?? 5
    const { value, setValue, streaming } = useFieldBinding<number>(props.name, 'RatingField', props.value, 0)
    const score = typeof value === 'number' ? value : 0
    return (
      <div className="flex items-center gap-1" role="radiogroup" aria-label={props.name}>
        {Array.from({ length: max }, (_, idx) => {
          const star = idx + 1
          const active = star <= score
          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={score === star}
              aria-label={`${star} 星`}
              disabled={streaming}
              onClick={() => setValue(star)}
              className="rounded p-0.5 text-muted-foreground transition-transform hover:scale-110 hover:text-amber-500"
            >
              <Star className={cn('size-4', active && 'fill-amber-400 text-amber-500')} />
            </button>
          )
        })}
        {score > 0 && <span className="ml-1.5 font-mono text-xs text-muted-foreground tabular-nums">{score}/{max}</span>}
      </div>
    )
  },
})

export const TagInputComponent = defineComponent({
  name: 'TagInput',
  description: 'Interactive keyword/tag chip input supporting adding and removing items.',
  props: z.object({
    name: z.string(),
    placeholder: z.string().optional(),
    value: reactive(z.array(z.string())).optional(),
  }),
  component: function TagInputView({ props }) {
    const [draft, setDraft] = useState('')
    const { value, setValue, streaming } = useFieldBinding<string[]>(props.name, 'TagInput', props.value, [])
    const tags = Array.isArray(value) ? value : []

    function addTag() {
      const cleaned = draft.trim()
      if (!cleaned || tags.includes(cleaned)) {
        setDraft('')
        return
      }
      setValue([...tags, cleaned])
      setDraft('')
    }

    return (
      <div className="space-y-2">
        <div className="flex items-center gap-1.5">
          <Input
            value={draft}
            disabled={streaming}
            placeholder={props.placeholder || '输入标签后回车添加…'}
            aria-label={props.placeholder || props.name}
            onChange={e => setDraft(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                e.preventDefault()
                addTag()
              }
            }}
          />
          <Button type="button" variant="outline" size="sm" disabled={streaming || !draft.trim()} onClick={addTag}>
            <Plus className="size-3.5" />
          </Button>
        </div>
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {tags.map(tag => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 px-2 py-0.5 text-xs text-foreground"
              >
                <span>{tag}</span>
                <button
                  type="button"
                  disabled={streaming}
                  aria-label={`移除 ${tag}`}
                  onClick={() => setValue(tags.filter(t => t !== tag))}
                  className="rounded-full p-0.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
    )
  },
})

export const ButtonComponent = defineComponent({
  name: 'Button',
  description: 'Interactive button bound to built-in or custom actions (@ToAssistant, @Set, @Reset, @OpenArticle, @OpenUrl, @CopyText, etc.).',
  props: z.object({
    label: z.string(),
    action: actionSchema().optional().describe('Action plan triggered on click'),
    variant: z.enum(['default', 'secondary', 'outline', 'ghost', 'destructive']).optional(),
    size: z.enum(['xs', 'sm', 'default']).optional(),
    icon: z.string().optional().describe('Optional Lucide icon name'),
  }),
  component: function ButtonView({ props }) {
    const triggerAction = useTriggerAction()
    const formName = useFormName()
    const streaming = useIsStreaming()

    return (
      <Button
        type="button"
        variant={props.variant ?? 'default'}
        size={props.size ?? 'sm'}
        disabled={streaming}
        onClick={() => {
          triggerAction(props.label, formName, props.action as Parameters<typeof triggerAction>[2])
        }}
        className="gap-1.5"
      >
        {props.icon && <OpenUIIcon name={props.icon} className="size-3.5" />}
        <span>{props.label}</span>
      </Button>
    )
  },
})

export const formComponents = [
  FormComponent,
  FormFieldComponent,
  TextInputComponent,
  TextAreaComponent,
  SelectFieldComponent,
  SwitchFieldComponent,
  CheckboxGroupComponent,
  RadioGroupComponent,
  SegmentedFieldComponent,
  SliderFieldComponent,
  RatingFieldComponent,
  TagInputComponent,
  ButtonComponent,
]
