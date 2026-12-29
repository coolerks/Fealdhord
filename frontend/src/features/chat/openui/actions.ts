import { defineAction } from '@openuidev/react-lang'
import { createContext } from 'react'
import { z } from 'zod/v4'
import { translateUI } from '@/i18n'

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

export const addFeedAction = defineAction({
  name: 'AddFeed',
  description: 'Open Add Feed dialog for a candidate feed URL.',
  params: z.object({
    url: z.string(),
    title: z.string().optional(),
    category: z.string().optional(),
  }),
})

export const installMCPAction = defineAction({
  name: 'InstallMCP',
  description: 'Open MCP review & install dialog for a marketplace MCP server.',
  params: z.object({
    provider: z.string().describe('featured or official'),
    serverId: z.string().describe('Marketplace server ID'),
    name: z.string().optional(),
  }),
})

export const installSkillAction = defineAction({
  name: 'InstallSkill',
  description: 'Open Skill review & install dialog for a skills.sh skill.',
  params: z.object({
    source: z.string().describe('Repository owner/repo'),
    skillId: z.string().describe('Skill ID'),
    name: z.string().optional(),
  }),
})

export const openuiActions = [
  openArticleAction,
  openFeedAction,
  openCategoryAction,
  openFileAction,
  copyTextAction,
  addFeedAction,
  installMCPAction,
  installSkillAction,
]

export interface OpenUIActionPayload {
  type: string
  params?: Record<string, unknown>
  humanFriendlyMessage?: string
  formState?: Record<string, unknown>
  formName?: string
}

export const OpenUICanSubmit = createContext(false)

function unwrapFieldValue(entry: unknown): unknown {
  if (entry && typeof entry === 'object' && 'value' in entry) {
    return (entry as { value: unknown }).value
  }
  return entry
}

function formatFieldValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return ''
  if (typeof value === 'boolean') return translateUI(value ? 'openui_yes' : 'openui_no')
  if (Array.isArray(value)) return value.map(item => String(item)).filter(Boolean).join(translateUI('openui_listSep'))
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

export function formatOpenUIAssistantMessage(event: OpenUIActionPayload): string {
  const headline = (event.humanFriendlyMessage || '').trim() || translateUI('openui_submitted')
  const lines: string[] = [headline]

  const formFields = new Map<string, string>()
  if (event.formState && typeof event.formState === 'object') {
    const raw = event.formName
      ? (Object.hasOwn(event.formState, event.formName) ? event.formState[event.formName] : undefined)
      : event.formState
    for (const [key, val] of Object.entries(raw ?? {})) {
      if (key.startsWith('$')) continue
      if (!event.formName && (!val || typeof val !== 'object' || !Object.hasOwn(val, 'value'))) continue
      formFields.set(key, formatFieldValue(unwrapFieldValue(val)))
    }
  }

  if (formFields.size > 0) {
    lines.push('')
    for (const [k, v] of formFields) {
      lines.push(`- ${k}: ${v || translateUI('openui_blank')}`)
    }
  }

  if (event.params && Object.keys(event.params).length > 0) {
    const filteredParams = Object.entries(event.params).filter(([, v]) => v !== undefined && v !== null && v !== '')
    if (filteredParams.length > 0) {
      lines.push('')
      for (const [k, v] of filteredParams) {
        if (!formFields.has(k)) {
          lines.push(`- ${k}: ${formatFieldValue(v)}`)
        }
      }
    }
  }

  return lines.join('\n').trim()
}
