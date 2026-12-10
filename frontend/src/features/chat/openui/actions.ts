import { defineAction } from '@openuidev/react-lang'
import { z } from 'zod/v4'

export const openArticleAction = defineAction({
  name: 'OpenArticle',
  description: 'Open an article inside Fealdhord reader by article ID.',
  params: z.object({
    articleId: z.string().describe('Target article ID'),
    title: z.string().optional().describe('Optional article title for display'),
  }),
})

export const openFeedAction = defineAction({
  name: 'OpenFeed',
  description: 'Navigate to a subscription feed in Fealdhord.',
  params: z.object({
    feedId: z.string().describe('Target feed ID'),
    title: z.string().optional(),
  }),
})

export const openCategoryAction = defineAction({
  name: 'OpenCategory',
  description: 'Navigate to a category view in Fealdhord.',
  params: z.object({
    categoryId: z.string().describe('Target category ID'),
    title: z.string().optional(),
  }),
})

export const openFileAction = defineAction({
  name: 'OpenFile',
  description: 'Preview a local workspace file in the right-hand workspace files panel.',
  params: z.object({
    path: z.string().describe('Relative or absolute workspace file path'),
  }),
})

export const copyTextAction = defineAction({
  name: 'CopyText',
  description: 'Copy text to the system clipboard.',
  params: z.object({
    text: z.string().describe('Text to copy'),
    label: z.string().optional().describe('Optional toast description'),
  }),
})

export const openuiActions = [
  openArticleAction,
  openFeedAction,
  openCategoryAction,
  openFileAction,
  copyTextAction,
]

export interface OpenUIActionPayload {
  type: string
  params?: Record<string, unknown>
  humanFriendlyMessage?: string
  formState?: Record<string, unknown>
  formName?: string
}

function unwrapFieldValue(entry: unknown): unknown {
  if (entry && typeof entry === 'object' && 'value' in entry) {
    return (entry as { value: unknown }).value
  }
  return entry
}

function formatFieldValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return ''
  if (typeof value === 'boolean') return value ? '是' : '否'
  if (Array.isArray(value)) return value.map(item => String(item)).filter(Boolean).join('、')
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

export function formatOpenUIAssistantMessage(event: OpenUIActionPayload): string {
  const headline = (event.humanFriendlyMessage || '').trim() || '已提交交互选择'
  const lines: string[] = [headline]

  const formFields: Record<string, unknown> = {}
  if (event.formState && typeof event.formState === 'object') {
    const raw =
      event.formName && event.formState[event.formName] && typeof event.formState[event.formName] === 'object'
        ? (event.formState[event.formName] as Record<string, unknown>)
        : event.formState
    for (const [key, val] of Object.entries(raw)) {
      if (key.startsWith('$')) continue
      const unwrapped = unwrapFieldValue(val)
      if (unwrapped && typeof unwrapped === 'object' && !Array.isArray(unwrapped)) {
        // Nested form map when formName wasn't matched directly
        for (const [subKey, subVal] of Object.entries(unwrapped as Record<string, unknown>)) {
          const formatted = formatFieldValue(unwrapFieldValue(subVal))
          if (formatted) formFields[subKey] = formatted
        }
      } else {
        const formatted = formatFieldValue(unwrapped)
        if (formatted) formFields[key] = formatted
      }
    }
  }

  const fieldEntries = Object.entries(formFields)
  if (fieldEntries.length > 0) {
    lines.push('')
    for (const [k, v] of fieldEntries) {
      lines.push(`- ${k}: ${String(v)}`)
    }
  }

  if (event.params && Object.keys(event.params).length > 0) {
    const filteredParams = Object.entries(event.params).filter(([, v]) => v !== undefined && v !== null && v !== '')
    if (filteredParams.length > 0) {
      lines.push('')
      for (const [k, v] of filteredParams) {
        if (!(k in formFields)) {
          lines.push(`- ${k}: ${formatFieldValue(v)}`)
        }
      }
    }
  }

  return lines.join('\n').trim()
}
