import { useLocale, useUI } from '@/i18n'
import { webMode } from '@/lib/access'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldLabel } from '@/components/ui/field'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { notify } from '@/lib/notifications'
import {
  buildStandaloneHTML,
  escapeHTML,
  htmlToMarkdown,
  prepareReaderExportHTML,
  printStandaloneHTML,
  sanitizeFilename,
} from '@/lib/copy-export'
import type { ExportFormat, HTMLImageMode, ReaderResourceURLs } from '@/lib/copy-export'
import * as libraryAPI from '../../bindings/github.com/coolerks/Fealdhord/internal/library/service'
import type { Message } from '../../bindings/github.com/coolerks/Fealdhord/internal/chat/models'

export type ExportArticlePayload = {
  kind: 'article'
  title: string
  feedTitle?: string
  url?: string
  publishedAt?: string
  html: string
  text: string
  fontFamily?: string
  resourceURLs: ReaderResourceURLs
}

export type ExportChatPayload = {
  kind: 'chat'
  title: string
  messages: Message[]
}

export type ExportPayload = ExportArticlePayload | ExportChatPayload

const formatOptions = (uiText: ReturnType<typeof useUI>): Array<{ value: ExportFormat; label: string }> => [
  { value: 'markdown', label: 'Markdown (.md)' },
  { value: 'html', label: uiText('exportUI_html') },
  { value: 'pdf', label: uiText('exportUI_pdf') },
]

const imageModeOptions = (uiText: ReturnType<typeof useUI>): Array<{ value: HTMLImageMode; label: string }> => [
  { value: 'url', label: uiText('exportUI_online') },
  { value: 'base64', label: uiText('exportUI_offline') },
]

function buildArticleMarkdown(payload: ExportArticlePayload, uiText: ReturnType<typeof useUI>): string {
  const lines: string[] = [`# ${payload.title || uiText('notes_untitled')}`, '']
  const meta: string[] = []
  if (payload.feedTitle) meta.push(`- ${uiText('exportUI_source', { value: payload.feedTitle })}`)
  if (payload.publishedAt) meta.push(`- ${uiText('exportUI_time', { value: payload.publishedAt })}`)
  if (payload.url) meta.push(`- ${uiText('exportUI_link')}: ${payload.url}`)
  if (meta.length) lines.push(...meta, '')
  const body = payload.html ? htmlToMarkdown(prepareReaderExportHTML(payload.html, payload.resourceURLs, 'url')) : payload.text
  lines.push(body)
  return lines.join('\n')
}

function buildChatMarkdown(
  payload: ExportChatPayload,
  uiText: ReturnType<typeof useUI>,
  opts: { includeThinking: boolean; includeTools: boolean; includeQuotes: boolean },
): string {
  const lines: string[] = [`# ${payload.title || uiText('palette_chats')}`, '']
  for (const msg of payload.messages) {
    const roleLabel = msg.role === 'user' ? uiText('exportUI_user') : uiText('chat')
    lines.push(`## ${roleLabel}`, '')
    if (opts.includeQuotes && msg.quoteText?.trim()) {
      for (const q of msg.quoteText.trim().split('\n')) lines.push(`> ${q}`)
      lines.push('')
    }
    const thinking = msg.details?.work?.reasoningText?.trim() || msg.details?.work?.reasoningSummary?.trim() || ''
    if (opts.includeThinking && thinking) {
      lines.push(`<details><summary>${escapeHTML(uiText('common_thinking'))}</summary>`, '', thinking, '', '</details>', '')
    }
    if (opts.includeTools && msg.tools && msg.tools.length > 0) {
      lines.push(`**${uiText('exportUI_tools')}**: ` + msg.tools.map(t => `${t.name} (${t.status})`).join(', '), '')
    }
    if (msg.text?.trim()) {
      lines.push(msg.text.trim(), '')
    }
  }
  return lines.join('\n')
}

function buildChatBodyHTML(
  payload: ExportChatPayload,
  uiText: ReturnType<typeof useUI>,
  opts: { includeThinking: boolean; includeTools: boolean; includeQuotes: boolean },
): string {
  return payload.messages.map(msg => {
    const roleLabel = msg.role === 'user' ? uiText('exportUI_user') : uiText('chat')
    const parts: string[] = [`<div class="chat-role">${escapeHTML(roleLabel)}</div>`]
    if (opts.includeQuotes && msg.quoteText?.trim()) {
      parts.push(`<div class="chat-quote">${escapeHTML(msg.quoteText.trim()).replace(/\n/g, '<br/>')}</div>`)
    }
    const thinking = msg.details?.work?.reasoningText?.trim() || msg.details?.work?.reasoningSummary?.trim() || ''
    if (opts.includeThinking && thinking) {
      parts.push(`<div class="chat-extra"><strong>${escapeHTML(uiText('common_thinking'))}</strong><br/>${escapeHTML(thinking).replace(/\n/g, '<br/>')}</div>`)
    }
    if (opts.includeTools && msg.tools && msg.tools.length > 0) {
      parts.push(`<div class="chat-extra"><strong>${escapeHTML(uiText('exportUI_tools'))}</strong>: ${escapeHTML(msg.tools.map(t => `${t.name} (${t.status})`).join(', '))}</div>`)
    }
    if (msg.text?.trim()) {
      parts.push(`<div>${escapeHTML(msg.text.trim()).replace(/\n/g, '<br/>')}</div>`)
    }
    return `<section class="chat-msg">${parts.join('\n')}</section>`
  }).join('\n')
}

export function ExportDialog({
  payload,
  onClose,
}: {
  payload: ExportPayload | null
  onClose: () => void
}) {
  const uiText = useUI()
  const locale = useLocale()
  const [format, setFormat] = useState<ExportFormat>('markdown')
  const [imageMode, setImageMode] = useState<HTMLImageMode>('url')
  const [includeThinking, setIncludeThinking] = useState(false)
  const [includeTools, setIncludeTools] = useState(false)
  const [includeQuotes, setIncludeQuotes] = useState(true)
  const [busy, setBusy] = useState(false)

  async function runExport() {
    if (!payload || busy) return
    setBusy(true)
    try {
      const chatOpts = { includeThinking, includeTools, includeQuotes }
      if (format === 'markdown') {
        const content = payload.kind === 'article'
          ? buildArticleMarkdown(payload, uiText)
          : buildChatMarkdown(payload, uiText, chatOpts)
        const res = await saveExport({
          title: uiText('exportUI_markdownDialog'),
          filename: sanitizeFilename(payload.title, 'md'),
          filter_name: uiText('exportUI_markdownFile'),
          filter_pattern: '*.md',
          content,
        })
        if (!res.ok) {
          void notify(res.error?.message || uiText('notes_exportError'), undefined, true)
          return
        }
        if (!res.data?.cancelled) {
          void notify(uiText('exportUI_markdownDone'))
          onClose()
        }
        return
      }

      const metaHTML = payload.kind === 'article'
        ? [
          payload.feedTitle ? escapeHTML(uiText('exportUI_source', { value: payload.feedTitle })) : '',
          payload.publishedAt ? escapeHTML(uiText('exportUI_time', { value: payload.publishedAt })) : '',
          payload.url ? `<a href="${escapeHTML(payload.url)}">${escapeHTML(uiText('exportUI_link'))}</a>` : '',
        ].filter(Boolean).join(' · ')
        : uiText('exportUI_messages', { n: payload.messages.length.toLocaleString(locale) })

      const exportImageMode = format === 'pdf' ? 'base64' : imageMode
      const bodyHTML = payload.kind === 'article'
        ? (payload.html
          ? prepareReaderExportHTML(payload.html, payload.resourceURLs, exportImageMode)
          : `<p>${escapeHTML(payload.text).replace(/\n\n+/g, '</p><p>')}</p>`)
        : buildChatBodyHTML(payload, uiText, chatOpts)

      const fullHTML = await buildStandaloneHTML({
        locale,
        title: payload.title || (payload.kind === 'article' ? uiText('exportUI_article') : uiText('exportUI_chat')),
        metaHTML,
        bodyHTML,
        imageMode: exportImageMode,
        fontFamily: payload.kind === 'article' ? payload.fontFamily : undefined,
      })

      if (format === 'pdf') {
        onClose()
        printStandaloneHTML(fullHTML)
        return
      }

      const res = await saveExport({
        title: uiText('exportUI_htmlDialog'),
        filename: sanitizeFilename(payload.title, 'html'),
        filter_name: uiText('exportUI_htmlFile'),
        filter_pattern: '*.html',
        content: fullHTML,
      })
      if (!res.ok) {
        void notify(res.error?.message || uiText('notes_exportError'), undefined, true)
        return
      }
      if (!res.data?.cancelled) {
        void notify(uiText('exportUI_htmlDone'))
        onClose()
      }
    } catch (error) {
      void notify(error instanceof Error ? error.message : uiText('notes_exportError'), undefined, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={Boolean(payload)} onOpenChange={open => { if (!open && !busy) onClose() }}>
      {payload && (
        <DialogContent aria-describedby={undefined} className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{payload.kind === 'article' ? uiText('exportUI_exportArticle') : uiText('exportUI_exportChat')}</DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-4">
            <Field>
              <FieldLabel htmlFor="export-format">{uiText('common_export')}</FieldLabel>
              <SearchableSelect
                id="export-format"
                label={uiText('common_export')}
                className="w-full"
                disabled={busy}
                value={format}
                options={formatOptions(uiText)}
                onValueChange={val => {
                  if (val === 'markdown' || val === 'html' || val === 'pdf') setFormat(val)
                }}
              />
            </Field>
            {format === 'html' && (
              <Field>
                <FieldLabel htmlFor="export-html-image-mode">{uiText('exportUI_images')}</FieldLabel>
                <SearchableSelect
                  id="export-html-image-mode"
                  label={uiText('exportUI_images')}
                  className="w-full"
                  disabled={busy}
                  value={imageMode}
                  options={imageModeOptions(uiText)}
                  onValueChange={val => {
                    if (val === 'url' || val === 'base64') setImageMode(val)
                  }}
                />
              </Field>
            )}
            {payload.kind === 'chat' && (
              <fieldset className="space-y-2 rounded-lg border border-border/70 bg-muted/25 p-3" disabled={busy}>
                <legend className="px-1 text-xs font-medium text-muted-foreground">{uiText('exportUI_content')}</legend>
                <label className="flex items-center gap-2 text-xs">
                  <Checkbox checked={includeQuotes} onCheckedChange={v => setIncludeQuotes(v === true)} />
                  <span>{uiText('exportUI_quotes')}</span>
                </label>
                <label className="flex items-center gap-2 text-xs">
                  <Checkbox checked={includeThinking} onCheckedChange={v => setIncludeThinking(v === true)} />
                  <span>{uiText('exportUI_thinking')}</span>
                </label>
                <label className="flex items-center gap-2 text-xs">
                  <Checkbox checked={includeTools} onCheckedChange={v => setIncludeTools(v === true)} />
                  <span>{uiText('exportUI_calls')}</span>
                </label>
              </fieldset>
            )}
          </DialogBody>
          <DialogFooter>
            <Button type="button" size="sm" variant="outline" disabled={busy} onClick={onClose}>{uiText('list_cancel')}</Button>
            <Button type="button" size="sm" disabled={busy} onClick={() => { void runExport() }}>
              {busy ? uiText('exportUI_preparing') : format === 'pdf' ? uiText('exportUI_print') : uiText('exportUI_export')}
            </Button>
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  )
}

async function saveExport(input: Parameters<typeof libraryAPI.SaveExportFile>[0]): Promise<Awaited<ReturnType<typeof libraryAPI.SaveExportFile>>> {
  if (!webMode) return libraryAPI.SaveExportFile(input)
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([input.content], { type: 'application/octet-stream' }))
  link.download = input.filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  return { ok: true, request_id: '', data: { path: input.filename } }
}
