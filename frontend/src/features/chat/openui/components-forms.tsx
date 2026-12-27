import { useUI } from '@/i18n'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { TabsTrigger } from '@/components/ui/tabs'
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  FormNameContext,
  FormValidationContext,
  action as actionSchema,
  defineComponent,
  isReactiveAssign,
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
import { Field, FieldGroup } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { OpenUIIcon } from './icon'
import { OpenUICanSubmit } from './actions'

const RegisterFormReset = createContext<((name: string, reset: () => void) => void) | null>(null)
const FormFieldInfo = createContext<{ label: string; required?: boolean } | null>(null)
const requiredRules = parseRules(['required'])
const noSelection: string[] = []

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
  const fieldInfo = useContext(FormFieldInfo)
  const registerFormReset = useContext(RegisterFormReset)
  const formName = useFormName()
  const streaming = useIsStreaming()
  const getFieldValue = useGetFieldValue()
  const setFieldValue = useSetFieldValue()
  const validation = useFormValidation()
  const stateField = useStateField<T>(name, reactiveProp as T | undefined)
  const stored = getFieldValue(formName, name) as T | undefined
  const value = stateField.value ?? defaultValue
  const requiredField = Boolean(required || fieldInfo?.required)
  const reactiveTarget = isReactiveAssign(reactiveProp) ? reactiveProp.target : undefined
  const triggerAction = useTriggerAction()

  useSetDefaultValue({
    formName,
    componentType,
    name,
    existingValue: stored,
    defaultValue: reactiveTarget ? undefined : value,
  })

  // The SDK stores bindings separately from named form fields used in action payloads.
  useEffect(() => {
    if (streaming || !reactiveTarget || !formName || Object.is(stored, value)) return
    setFieldValue(formName, componentType, name, value, false)
  }, [streaming, reactiveTarget, formName, stored, value, setFieldValue, componentType, name])

  useEffect(() => {
    if (!validation || !requiredField) return
    validation.registerField(name, requiredRules, () => value)
    return () => validation.unregisterField(name)
  }, [validation, name, requiredField, value])

  const resetValue = !reactiveTarget && reactiveProp != null ? reactiveProp as T : defaultValue
  useEffect(() => {
    if (!registerFormReset) return
    // Keep reset handlers for fields hidden behind tabs and collapsible panels.
    registerFormReset(name, () => {
      if (reactiveTarget) {
        void triggerAction('', formName, { steps: [{ type: 'reset', targets: [reactiveTarget] }] })
        const restored = (getFieldValue(undefined, reactiveTarget) as T | undefined) ?? resetValue
        setFieldValue(formName, componentType, name, restored, false)
      } else {
        setFieldValue(formName, componentType, name, resetValue, false)
      }
      validation?.clearFieldError(name)
    })
  }, [registerFormReset, name, reactiveTarget, resetValue, triggerAction, formName, getFieldValue, setFieldValue, componentType, validation])

  const error = validation?.getFieldError(name)

  function setValue(next: T) {
    if (reactiveTarget) stateField.setValue(next as Parameters<typeof stateField.setValue>[0])
    setFieldValue(formName, componentType, name, next, true)
    if (validation && requiredField) {
      validation.validateField(name, next, requiredRules)
    }
  }

  return { value, setValue, streaming, error, label: fieldInfo?.label, required: requiredField }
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
    const uiText = useUI()
    const validation = useCreateFormValidation()
    const triggerAction = useTriggerAction()
    const streaming = useIsStreaming()
    const canSubmit = useContext(OpenUICanSubmit)
    const resetFields = useRef(new Map<string, () => void>())
    const registerFormReset = useCallback((name: string, reset: () => void) => {
      resetFields.current.set(name, reset)
    }, [])

    function handleSubmit(e: React.FormEvent) {
      e.preventDefault()
      if (!canSubmit) return
      if (!validation.validateForm()) return
      triggerAction(props.submitMessage || props.submitLabel || `提交表单：${props.title || props.name}`, props.name)
    }

    function handleReset(event: React.FormEvent) {
      event.preventDefault()
      if (!streaming) for (const reset of resetFields.current.values()) reset()
    }

    return (
      <FormNameContext.Provider value={props.name}>
        <FormValidationContext.Provider value={validation}>
          <RegisterFormReset.Provider value={registerFormReset}>
            <form
              onSubmit={handleSubmit}
              onReset={handleReset}
              className="flex min-w-0 flex-col gap-3.5 rounded-xl border border-border/80 bg-card p-4 shadow-xs"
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
              <FieldGroup className="min-w-0 gap-3">
                {(props.children ?? []).map((child, idx) => (
                  <div key={idx} className="min-w-0">
                    {renderNode(child)}
                  </div>
                ))}
              </FieldGroup>
              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border/60 pt-3">
                {props.resetLabel && (
                  <Button type="reset" variant="outline" size="sm" disabled={streaming}>
                    {props.resetLabel}
                  </Button>
                )}
                <Button type="submit" size="sm" disabled={!canSubmit}>
                  {props.submitLabel || uiText('openui_submit')}
                </Button>
              </div>
            </form>
          </RegisterFormReset.Provider>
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
    <Field className="min-w-0 gap-1.5">
      <div className="flex items-center gap-1 text-xs font-medium text-foreground">
        <span>{props.label}</span>
        {props.required && <span className="text-destructive">*</span>}
      </div>
      <FormFieldInfo.Provider value={{ label: props.label, required: props.required }}>
        {renderNode(props.input)}
      </FormFieldInfo.Provider>
      {props.hint && <p className="text-[11px] leading-relaxed text-muted-foreground">{props.hint}</p>}
    </Field>
  ),
})

export const TextInputComponent = defineComponent({
  name: 'TextInput',
  description: 'Single-line text, number, email, url, or date input bound to form state or $var.',
  props: z.object({
    name: z.string(),
    placeholder: z.string().optional(),
    type: z.enum(['text', 'number', 'email', 'url', 'date']).optional(),
    value: reactive(z.string().optional()),
    required: z.boolean().optional(),
    icon: z.string().optional(),
  }),
  component: function TextInputView({ props }) {
    const id = useId()
    const { value, setValue, streaming, error, label, required } = useFieldBinding<string>(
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
            aria-label={label || props.placeholder || props.name}
            aria-required={required}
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
    value: reactive(z.string().optional()),
    required: z.boolean().optional(),
  }),
  component: function TextAreaView({ props }) {
    const { value, setValue, streaming, error, label, required } = useFieldBinding<string>(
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
          aria-label={label || props.placeholder || props.name}
          aria-required={required}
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
    value: reactive(z.union([z.string(), z.array(z.string())]).optional()),
    required: z.boolean().optional(),
  }),
  component: function SelectFieldView({ props }) {
    const uiText = useUI()
    const multiple = Boolean(props.multiple)
    const { value, setValue, streaming, error, label } = useFieldBinding<string | string[]>(
      props.name,
      'SelectField',
      props.value,
      multiple ? noSelection : '',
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
          label={label || props.placeholder || props.name}
          placeholder={props.placeholder || uiText('openui_choose')}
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
    value: reactive(z.boolean().optional()),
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
    value: reactive(z.array(z.string()).optional()),
    required: z.boolean().optional(),
  }),
  component: function CheckboxGroupView({ props }) {
    const baseId = useId()
    const { value, setValue, streaming, error, label } = useFieldBinding<string[]>(
      props.name,
      'CheckboxGroup',
      props.value,
      noSelection,
      props.required,
    )
    const selected = Array.isArray(value) ? value : []

    function toggle(optValue: string) {
      setValue(selected.includes(optValue) ? selected.filter(v => v !== optValue) : [...selected, optValue])
    }

    return (
      <div className="space-y-1.5">
        <div className="space-y-1.5" role="group" aria-label={label || props.name}>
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
    value: reactive(z.string().optional()),
    layout: z.enum(['list', 'cards']).optional(),
    required: z.boolean().optional(),
  }),
  component: function RadioGroupView({ props }) {
    const { value, setValue, streaming, error, label, required } = useFieldBinding<string>(
      props.name,
      'RadioGroup',
      props.value,
      '',
      props.required,
    )
    const isCards = props.layout === 'cards'
    const groupId = useId()
    return (
      <div className="flex flex-col gap-1.5">
        <RadioGroup
          aria-label={label || props.name}
          value={value}
          aria-required={required}
          disabled={streaming}
          onValueChange={setValue}
          className={isCards ? 'grid' : 'flex flex-col'}
          style={isCards ? { gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 11rem), 1fr))' } : undefined}
        >
          {(props.options ?? []).map((opt, index) => {
            const id = `${groupId}-${index}`
            return (
              <label key={opt.value} htmlFor={id}
                className={cn('flex items-start gap-2.5 rounded-lg border border-border/70 bg-card px-3 py-2 text-xs',
                  !streaming && 'cursor-pointer hover:bg-muted/35', value === opt.value && 'border-primary bg-primary/6')}>
                <RadioGroupItem id={id} value={opt.value} className="mt-0.5" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 font-medium text-foreground">
                    {opt.icon && <OpenUIIcon name={opt.icon} className="size-3.5" />}
                    <span>{opt.label}</span>
                  </span>
                  {opt.description && <span className="mt-0.5 block text-[11px] text-muted-foreground">{opt.description}</span>}
                </span>
              </label>
            )
          })}
        </RadioGroup>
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
    value: reactive(z.string().optional()),
  }),
  component: function SegmentedFieldView({ props }) {
    const firstValue = props.options?.[0]?.value ?? ''
    const { value, setValue, streaming } = useFieldBinding<string>(props.name, 'SegmentedField', props.value, firstValue)
    return (
      <ChoiceTabs
        aria-label={props.name}
        value={value || firstValue}
        disabled={streaming}
        onValueChange={next => {
          if (next) setValue(next)
        }}
      >
        {(props.options ?? []).map(opt => (
          <TabsTrigger key={opt.value} value={opt.value}>
            {opt.icon && <OpenUIIcon name={opt.icon} className="size-3.5" />}
            <span>{opt.label}</span>
          </TabsTrigger>
        ))}
      </ChoiceTabs>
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
    value: reactive(z.number().optional()),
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
    value: reactive(z.number().optional()),
  }),
  component: function RatingFieldView({ props }) {
    const uiText = useUI()
    const max = props.max ?? 5
    const { value, setValue, streaming } = useFieldBinding<number>(props.name, 'RatingField', props.value, 0)
    const score = typeof value === 'number' ? value : 0
    return (
      <RadioGroup className="flex items-center gap-1" aria-label={props.name}
        value={score ? String(score) : ''} disabled={streaming} onValueChange={next => setValue(Number(next))}>
        {Array.from({ length: max }, (_, idx) => {
          const star = idx + 1
          return (
            <RadioGroupItem key={star} value={String(star)} aria-label={uiText('openui_stars', { n: String(star) })}
              className="size-6 rounded border-0 text-muted-foreground hover:text-primary">
              <Star className={cn('size-4', star <= score && 'fill-primary text-primary')} />
            </RadioGroupItem>
          )
        })}
        {score > 0 && <span className="ml-1.5 font-mono text-xs text-muted-foreground tabular-nums">{score}/{max}</span>}
      </RadioGroup>
    )
  },
})

export const TagInputComponent = defineComponent({
  name: 'TagInput',
  description: 'Interactive keyword/tag chip input supporting adding and removing items.',
  props: z.object({
    name: z.string(),
    placeholder: z.string().optional(),
    value: reactive(z.array(z.string()).optional()),
  }),
  component: function TagInputView({ props }) {
    const uiText = useUI()
    const [draft, setDraft] = useState('')
    const { value, setValue, streaming } = useFieldBinding<string[]>(props.name, 'TagInput', props.value, noSelection)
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
            placeholder={props.placeholder || uiText('openui_tagHint')}
            aria-label={props.placeholder || props.name}
            onChange={e => setDraft(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                e.preventDefault()
                addTag()
              }
            }}
          />
          <Button type="button" variant="outline" size="sm" aria-label={uiText('openui_tag')} disabled={streaming || !draft.trim()} onClick={addTag}>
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
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  disabled={streaming}
                  aria-label={uiText('chatMsg_remove', { name: tag })}
                  onClick={() => setValue(tags.filter(t => t !== tag))}
                  className="rounded-full p-0.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3" />
                </Button>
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
    const canSubmit = useContext(OpenUICanSubmit)
    const validation = useFormValidation()
    const action = props.action as Parameters<typeof triggerAction>[2]
    const steps = action && 'steps' in action ? action.steps : undefined
    const sends = !action || ('steps' in action
      ? action.steps.some(step => step.type === 'continue_conversation')
      : !action.type || action.type === 'continue_conversation')
    const local = steps?.some(step => step.type !== 'continue_conversation')

    return (
      <Button
        type="button"
        variant={props.variant ?? 'default'}
        size={props.size ?? 'sm'}
        disabled={streaming || (sends && !local && !canSubmit)}
        onClick={() => {
          if (sends && canSubmit && validation && !validation.validateForm()) return
          void triggerAction(props.label, formName, action)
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
