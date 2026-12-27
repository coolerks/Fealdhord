import { useUI } from '@/i18n'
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

const formatOptions: Array<{ value: ExportFormat; label: string }> = [
  { value: 'markdown', label: 'Markdown（.md）' },
  { value: 'html', label: '单文件 HTML（内联样式 .html）' },
  { value: 'pdf', label: 'PDF（通过系统打印另存为 PDF）' },
]

const imageModeOptions: Array<{ value: HTMLImageMode; label: string }> = [
  { value: 'url', label: '保留在线图片链接（默认）' },
  { value: 'base64', label: '内联为 Base64（完全离线）' },
]

function buildArticleMarkdown(payload: ExportArticlePayload): string {
  const lines: string[] = [`# ${payload.title || '无标题文章'}`, '']
  const meta: string[] = []
  if (payload.feedTitle) meta.push(`- 来源：${payload.feedTitle}`)
  if (payload.publishedAt) meta.push(`- 时间：${payload.publishedAt}`)
  if (payload.url) meta.push(`- 原文链接：${payload.url}`)
  if (meta.length) lines.push(...meta, '')
  const body = payload.html ? htmlToMarkdown(prepareReaderExportHTML(payload.html, payload.resourceURLs, 'url')) : payload.text
  lines.push(body)
  return lines.join('\n')
}

function buildChatMarkdown(
  payload: ExportChatPayload,
  opts: { includeThinking: boolean; includeTools: boolean; includeQuotes: boolean },
): string {
  const lines: string[] = [`# ${payload.title || 'AI 会话'}`, '']
  for (const msg of payload.messages) {
    const roleLabel = msg.role === 'user' ? '用户' : 'AI 助手'
    lines.push(`## ${roleLabel}`, '')
    if (opts.includeQuotes && msg.quoteText?.trim()) {
      for (const q of msg.quoteText.trim().split('\n')) lines.push(`> ${q}`)
      lines.push('')
    }
    const thinking = msg.details?.work?.reasoningText?.trim() || msg.details?.work?.reasoningSummary?.trim() || ''
    if (opts.includeThinking && thinking) {
      lines.push('<details><summary>思考过程</summary>', '', thinking, '', '</details>', '')
    }
    if (opts.includeTools && msg.tools && msg.tools.length > 0) {
      lines.push('**工具调用**：' + msg.tools.map(t => `${t.name}（${t.status}）`).join('、'), '')
    }
    if (msg.text?.trim()) {
      lines.push(msg.text.trim(), '')
    }
  }
  return lines.join('\n')
}

function buildChatBodyHTML(
  payload: ExportChatPayload,
  opts: { includeThinking: boolean; includeTools: boolean; includeQuotes: boolean },
): string {
  return payload.messages.map(msg => {
    const roleLabel = msg.role === 'user' ? '用户' : 'AI 助手'
    const parts: string[] = [`<div class="chat-role">${roleLabel}</div>`]
    if (opts.includeQuotes && msg.quoteText?.trim()) {
      parts.push(`<div class="chat-quote">${escapeHTML(msg.quoteText.trim()).replace(/\n/g, '<br/>')}</div>`)
    }
    const thinking = msg.details?.work?.reasoningText?.trim() || msg.details?.work?.reasoningSummary?.trim() || ''
    if (opts.includeThinking && thinking) {
      parts.push(`<div class="chat-extra"><strong>思考过程</strong><br/>${escapeHTML(thinking).replace(/\n/g, '<br/>')}</div>`)
    }
    if (opts.includeTools && msg.tools && msg.tools.length > 0) {
      parts.push(`<div class="chat-extra"><strong>工具调用</strong>：${escapeHTML(msg.tools.map(t => `${t.name} (${t.status})`).join('、'))}</div>`)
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
          ? buildArticleMarkdown(payload)
          : buildChatMarkdown(payload, chatOpts)
        const res = await saveExport({
          title: '导出为 Markdown',
          filename: sanitizeFilename(payload.title, 'md'),
          filter_name: 'Markdown 文件',
          filter_pattern: '*.md',
          content,
        })
        if (!res.ok) {
          void notify(res.error?.message || '导出失败', undefined, true)
          return
        }
        if (!res.data?.cancelled) {
          void notify('已导出 Markdown 文件')
          onClose()
        }
        return
      }

      const metaHTML = payload.kind === 'article'
        ? [
          payload.feedTitle ? `来源：${escapeHTML(payload.feedTitle)}` : '',
          payload.publishedAt ? `时间：${escapeHTML(payload.publishedAt)}` : '',
          payload.url ? `<a href="${escapeHTML(payload.url)}">原文链接</a>` : '',
        ].filter(Boolean).join(' · ')
        : `共 ${payload.messages.length} 条消息`

      const exportImageMode = format === 'pdf' ? 'base64' : imageMode
      const bodyHTML = payload.kind === 'article'
        ? (payload.html
          ? prepareReaderExportHTML(payload.html, payload.resourceURLs, exportImageMode)
          : `<p>${escapeHTML(payload.text).replace(/\n\n+/g, '</p><p>')}</p>`)
        : buildChatBodyHTML(payload, chatOpts)

      const fullHTML = await buildStandaloneHTML({
        title: payload.title || (payload.kind === 'article' ? '文章导出' : 'AI 会话导出'),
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
        title: '导出为单文件 HTML',
        filename: sanitizeFilename(payload.title, 'html'),
        filter_name: 'HTML 网页文件',
        filter_pattern: '*.html',
        content: fullHTML,
      })
      if (!res.ok) {
        void notify(res.error?.message || '导出失败', undefined, true)
        return
      }
      if (!res.data?.cancelled) {
        void notify('已导出单文件 HTML')
        onClose()
      }
    } catch (error) {
      void notify(error instanceof Error ? error.message : '导出失败', undefined, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={Boolean(payload)} onOpenChange={open => { if (!open && !busy) onClose() }}>
      {payload && (
        <DialogContent aria-describedby={undefined} className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{payload.kind === 'article' ? '导出文章' : '导出 AI 会话'}</DialogTitle>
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
                options={formatOptions}
                onValueChange={val => {
                  if (val === 'markdown' || val === 'html' || val === 'pdf') setFormat(val)
                }}
              />
            </Field>
            {format === 'html' && (
              <Field>
                <FieldLabel htmlFor="export-html-image-mode">图片处理方式</FieldLabel>
                <SearchableSelect
                  id="export-html-image-mode"
                  label="图片处理方式"
                  className="w-full"
                  disabled={busy}
                  value={imageMode}
                  options={imageModeOptions}
                  onValueChange={val => {
                    if (val === 'url' || val === 'base64') setImageMode(val)
                  }}
                />
              </Field>
            )}
            {payload.kind === 'chat' && (
              <fieldset className="space-y-2 rounded-lg border border-border/70 bg-muted/25 p-3" disabled={busy}>
                <legend className="px-1 text-xs font-medium text-muted-foreground">导出内容（默认包含用户消息与 AI 正文）</legend>
                <label className="flex items-center gap-2 text-xs">
                  <Checkbox checked={includeQuotes} onCheckedChange={v => setIncludeQuotes(v === true)} />
                  <span>包含划词引用胶囊</span>
                </label>
                <label className="flex items-center gap-2 text-xs">
                  <Checkbox checked={includeThinking} onCheckedChange={v => setIncludeThinking(v === true)} />
                  <span>包含思考过程</span>
                </label>
                <label className="flex items-center gap-2 text-xs">
                  <Checkbox checked={includeTools} onCheckedChange={v => setIncludeTools(v === true)} />
                  <span>包含工具调用摘要</span>
                </label>
              </fieldset>
            )}
          </DialogBody>
          <DialogFooter>
            <Button type="button" size="sm" variant="outline" disabled={busy} onClick={onClose}>{uiText('list_cancel')}</Button>
            <Button type="button" size="sm" disabled={busy} onClick={() => { void runExport() }}>
              {busy ? '正在准备…' : format === 'pdf' ? '打印 / 另存为 PDF' : '导出'}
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
