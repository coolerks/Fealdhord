import { translateUI } from '@/i18n'
import { native } from './native'
import * as libraryAPI from '../../bindings/github.com/coolerks/Fealdhord/internal/library/service'

export type CopyFormat = 'default' | 'plain' | 'rich' | 'markdown'
export type ExportFormat = 'markdown' | 'html' | 'pdf'
export type HTMLImageMode = 'url' | 'base64'
export type ReaderResourceURLs = Readonly<Partial<Record<string, string>>>

const readerResourceURLs = new WeakMap<Element, ReaderResourceURLs>()
const inlineImagePath = /^\/media\/inline\/([a-f0-9]{64})$/

export function registerReaderExportResources(reader: Element, urls: ReaderResourceURLs) {
  readerResourceURLs.set(reader, urls)
  return () => { readerResourceURLs.delete(reader) }
}

function restoreReaderResources(root: ParentNode, urls: ReaderResourceURLs, imageMode: HTMLImageMode) {
  for (const control of root.querySelectorAll('[hidden], .reader-code-toolbar, [data-highlight-marker]')) control.remove()
  for (const link of root.querySelectorAll('a[data-reader-link], a[href="#reader-link"]')) {
    const url = urls[link.getAttribute('data-reader-link') ?? '']
    if (url && /^https?:\/\//i.test(url)) link.setAttribute('href', url)
    else link.removeAttribute('href')
    link.removeAttribute('data-reader-link')
  }
  for (const image of root.querySelectorAll('img')) {
    const id = inlineImagePath.exec(image.getAttribute('src') ?? '')?.[1]
    if (!id) continue
    const url = urls[id]
    if (!url || !/^https?:\/\//i.test(url)) image.removeAttribute('src')
    else if (imageMode === 'url') image.setAttribute('src', url)
    for (const attribute of ['loading', 'decoding', 'role', 'tabindex', 'aria-label']) image.removeAttribute(attribute)
  }
}

export function prepareReaderExportHTML(html: string, urls: ReaderResourceURLs, imageMode: HTMLImageMode): string {
  const template = document.createElement('template')
  template.innerHTML = html
  restoreReaderResources(template.content, urls, imageMode)
  return template.innerHTML
}

export function normalizeCopyFormat(value?: string): CopyFormat {
  if (value === 'plain' || value === 'rich' || value === 'markdown') return value
  return 'default'
}

function escapeMDInline(text: string): string {
  return text.replace(/([\\`*_{}[\]()#+\-.!])/g, '\\$1')
}

function nodeToMarkdown(node: Node, listDepth = 0): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent ?? ''
  }
  if (!(node instanceof Element)) return ''
  const tag = node.tagName.toLowerCase()
  if (tag === 'script' || tag === 'style' || node.hasAttribute('hidden') || node.getAttribute('aria-hidden') === 'true') {
    return ''
  }
  if (node.classList.contains('reader-code-toolbar') || node.hasAttribute('data-highlight-marker')) {
    return ''
  }

  const children = () => Array.from(node.childNodes).map(child => nodeToMarkdown(child, listDepth)).join('')

  switch (tag) {
    case 'br':
      return '\n'
    case 'hr':
      return '\n\n---\n\n'
    case 'h1':
    case 'h2':
    case 'h3':
    case 'h4':
    case 'h5':
    case 'h6': {
      const level = Number(tag[1])
      return `\n\n${'#'.repeat(level)} ${children().trim()}\n\n`
    }
    case 'p':
      return `\n\n${children().trim()}\n\n`
    case 'strong':
    case 'b': {
      const inner = children().trim()
      return inner ? `**${inner}**` : ''
    }
    case 'em':
    case 'i': {
      const inner = children().trim()
      return inner ? `*${inner}*` : ''
    }
    case 'del':
    case 's': {
      const inner = children().trim()
      return inner ? `~~${inner}~~` : ''
    }
    case 'code': {
      if (node.parentElement?.tagName.toLowerCase() === 'pre') {
        return node.textContent ?? ''
      }
      const text = node.textContent ?? ''
      return text ? `\`${text.replace(/`/g, '\\`')}\`` : ''
    }
    case 'pre': {
      const codeEl = node.querySelector('code')
      const langMatch = `${codeEl?.className ?? ''} ${node.className}`.match(/(?:language|lang)-([\w+-]+)/)
      const lang = langMatch?.[1] ?? ''
      const content = (codeEl?.textContent ?? node.textContent ?? '').replace(/\n$/, '')
      return `\n\n\`\`\`${lang}\n${content}\n\`\`\`\n\n`
    }
    case 'a': {
      const href = node.getAttribute('data-reader-link') ? '' : node.getAttribute('href') || ''
      const label = children().trim() || href
      if (!href) return label
      return `[${label}](${href})`
    }
    case 'img': {
      const src = node.getAttribute('data-origin-src') || node.getAttribute('src') || ''
      const alt = (node.getAttribute('alt') || '').trim()
      if (!src) return alt ? escapeMDInline(alt) : ''
      return `![${alt}](${src})`
    }
    case 'blockquote': {
      const inner = children().trim()
      if (!inner) return ''
      return '\n\n' + inner.split('\n').map(line => `> ${line}`).join('\n') + '\n\n'
    }
    case 'ul': {
      const indent = '  '.repeat(listDepth)
      const items = Array.from(node.children)
        .filter(c => c.tagName.toLowerCase() === 'li')
        .map(li => `${indent}- ${Array.from(li.childNodes).map(child => nodeToMarkdown(child, listDepth + 1)).join('').trim().replace(/\n+/g, `\n${indent}  `)}`)
      return `\n\n${items.join('\n')}\n\n`
    }
    case 'ol': {
      const indent = '  '.repeat(listDepth)
      const items = Array.from(node.children)
        .filter(c => c.tagName.toLowerCase() === 'li')
        .map((li, i) => `${indent}${i + 1}. ${Array.from(li.childNodes).map(child => nodeToMarkdown(child, listDepth + 1)).join('').trim().replace(/\n+/g, `\n${indent}   `)}`)
      return `\n\n${items.join('\n')}\n\n`
    }
    case 'table': {
      const rows = Array.from(node.querySelectorAll('tr')).map(tr =>
        Array.from(tr.children).map(cell => nodeToMarkdown(cell, listDepth).trim().replace(/\n+/g, ' ').replace(/\|/g, '\\|'))
      ).filter(r => r.length > 0)
      if (rows.length === 0) return ''
      const header = `| ${rows[0].join(' | ')} |`
      const sep = `| ${rows[0].map(() => '---').join(' | ')} |`
      const body = rows.slice(1).map(r => `| ${r.join(' | ')} |`)
      return `\n\n${[header, sep, ...body].join('\n')}\n\n`
    }
    default:
      return children()
  }
}

export function htmlToMarkdown(htmlOrElement: string | Element | DocumentFragment): string {
  let root: Node
  if (typeof htmlOrElement === 'string') {
    const template = document.createElement('template')
    template.innerHTML = htmlOrElement
    root = template.content
  } else {
    root = htmlOrElement
  }
  const raw = Array.from(root.childNodes).map(child => nodeToMarkdown(child, 0)).join('')
  return raw.replace(/\n{3,}/g, '\n\n').trim()
}

export function rangeToHTML(range: Range): string {
  const template = document.createElement('template')
  template.content.appendChild(range.cloneContents())
  const parent = range.commonAncestorContainer instanceof Element
    ? range.commonAncestorContainer : range.commonAncestorContainer.parentElement
  const reader = parent?.closest('.reader-prose')
  if (reader) restoreReaderResources(template.content, readerResourceURLs.get(reader) ?? {}, 'url')
  return template.innerHTML
}

export async function copyWithFormat(format: CopyFormat, range: Range | null, plainFallback: string): Promise<void> {
  if (format === 'plain' || format === 'default' || !range) {
    await native.copy(plainFallback)
    return
  }
  const html = rangeToHTML(range)
  if (format === 'markdown') {
    const md = htmlToMarkdown(html) || plainFallback
    await native.copy(md)
    return
  }
  // rich: 写入 text/html 与 text/plain
  if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
    try {
      const item = new ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }),
        'text/plain': new Blob([plainFallback], { type: 'text/plain' }),
      })
      await navigator.clipboard.write([item])
      return
    } catch {
      // 回退到纯文本
    }
  }
  await native.copy(plainFallback)
}

export function applyCustomCopyEvent(event: ClipboardEvent, format: CopyFormat) {
  if (format === 'default') return
  const sel = window.getSelection()
  if (!sel || sel.isCollapsed || sel.rangeCount === 0) return
  const text = sel.toString()
  if (!text) return
  const range = sel.getRangeAt(0)
  if (format === 'plain') {
    event.preventDefault()
    event.clipboardData?.setData('text/plain', text)
    return
  }
  const html = rangeToHTML(range)
  if (format === 'markdown') {
    event.preventDefault()
    const md = htmlToMarkdown(html) || text
    event.clipboardData?.setData('text/plain', md)
    return
  }
  if (format === 'rich') {
    event.preventDefault()
    event.clipboardData?.setData('text/html', html)
    event.clipboardData?.setData('text/plain', text)
  }
}

export function escapeHTML(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

const STANDALONE_HTML_CSS = `
:root { color-scheme: light dark; }
* { box-sizing: border-box; }
body {
  margin: 0;
  padding: 32px 20px 64px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  line-height: 1.75;
  color: #1f2328;
  background: #ffffff;
}
@media (prefers-color-scheme: dark) {
  body { color: #e6edf3; background: #0d1117; }
  a { color: #58a6ff; }
  blockquote { border-left-color: #30363d; color: #8b949e; }
  pre, code { background: #161b22; }
  .meta, .chat-meta { color: #8b949e; border-color: #30363d; }
  .chat-msg { border-color: #30363d; background: #161b22; }
}
main { max-width: 780px; margin: 0 auto; }
h1 { font-size: 1.85rem; line-height: 1.3; margin: 0 0 12px; }
h2 { font-size: 1.4rem; margin-top: 1.8em; }
h3 { font-size: 1.15rem; margin-top: 1.4em; }
.meta { font-size: 0.875rem; color: #57606a; border-bottom: 1px solid #d8dee4; padding-bottom: 14px; margin-bottom: 24px; }
.meta a { color: inherit; }
img { max-width: 100%; height: auto; border-radius: 8px; }
blockquote { margin: 1em 0; padding: 0.25em 1em; border-left: 3px solid #d0d7de; color: #57606a; }
pre { padding: 14px 16px; border-radius: 8px; overflow-x: auto; background: #f6f8fa; font-size: 0.875rem; line-height: 1.55; }
code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 0.875em; background: #f6f8fa; padding: 0.15em 0.35em; border-radius: 4px; }
pre code { background: transparent; padding: 0; }
table { width: 100%; border-collapse: collapse; margin: 1em 0; }
th, td { border: 1px solid #d0d7de; padding: 6px 10px; text-align: left; }
.chat-msg { border: 1px solid #d8dee4; border-radius: 12px; padding: 16px 18px; margin-bottom: 16px; background: #f8fafc; }
.chat-role { font-size: 0.8rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: #57606a; margin-bottom: 8px; }
.chat-quote { border-left: 3px solid #94a3b8; padding-left: 10px; margin-bottom: 10px; font-size: 0.875rem; color: #57606a; }
.chat-extra { margin-top: 10px; padding: 10px 12px; border-radius: 8px; background: rgba(127,127,127,0.08); font-size: 0.82rem; }
@media print {
  body { background: #fff !important; color: #000 !important; padding: 0; }
  a { color: #000; text-decoration: underline; }
  .chat-msg { break-inside: avoid; }
}
`

async function inlineImagesAsBase64(html: string): Promise<string> {
  const template = document.createElement('template')
  template.innerHTML = html
  const imgs = template.content.querySelectorAll('img')
  for (const img of imgs) {
    const src = img.getAttribute('src') || ''
    if (!src || src.startsWith('data:')) continue
    let dataURI = ''
    if (inlineImagePath.test(src)) {
      const resp = await fetch(src)
      if (resp.ok) {
        const blob = await resp.blob()
        if (blob.type.startsWith('image/')) {
          dataURI = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader()
            reader.onload = () => resolve(String(reader.result || ''))
            reader.onerror = () => reject(reader.error)
            reader.readAsDataURL(blob)
          })
        }
      }
    } else if (/^https?:\/\//i.test(src)) {
      const res = await libraryAPI.FetchImageDataURI({ url: src })
      if (res.ok) dataURI = res.data?.data_uri ?? ''
    }
    if (!dataURI) throw new Error(translateUI('exportUI_inlineFailed'))
    img.setAttribute('src', dataURI)
  }
  return template.innerHTML
}

export async function buildStandaloneHTML(options: {
  locale?: string
  title: string
  metaHTML?: string
  bodyHTML: string
  imageMode: HTMLImageMode
  fontFamily?: string
}): Promise<string> {
  const processedBody = options.imageMode === 'base64'
    ? await inlineImagesAsBase64(options.bodyHTML)
    : options.bodyHTML
  let fontOverrideCSS = ''
  if (options.fontFamily) {
    const style = document.createElement('span').style
    style.fontFamily = options.fontFamily
    // A font name may come from a theme. A CSS string does not escape HTML raw text.
    if (style.fontFamily) fontOverrideCSS = `\nbody { ${style.cssText.replace(/</g, '\\3c ')} }`
  }
  return `<!doctype html>
<html lang="${escapeHTML(options.locale || document.documentElement.lang || 'en')}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHTML(options.title)}</title>
<style>${STANDALONE_HTML_CSS}${fontOverrideCSS}</style>
</head>
<body>
<main>
<h1>${escapeHTML(options.title)}</h1>
${options.metaHTML ? `<div class="meta">${options.metaHTML}</div>` : ''}
${processedBody}
</main>
</body>
</html>`
}

export function printStandaloneHTML(fullHTML: string) {
  const iframe = document.createElement('iframe')
  iframe.style.position = 'fixed'
  iframe.style.right = '0'
  iframe.style.bottom = '0'
  iframe.style.width = '0'
  iframe.style.height = '0'
  iframe.style.border = '0'
  document.body.appendChild(iframe)

  const cleanup = () => {
    setTimeout(() => iframe.remove(), 500)
  }

  const doc = iframe.contentDocument
  const win = iframe.contentWindow
  if (!doc || !win) {
    cleanup()
    window.print()
    return
  }
  doc.open()
  doc.write(fullHTML)
  doc.close()
  win.onafterprint = cleanup
  setTimeout(() => {
    win.focus()
    win.print()
  }, 150)
}

export function sanitizeFilename(name: string, ext: string): string {
  const base = (name || 'export')
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80) || 'export'
  return `${base}.${ext}`
}
