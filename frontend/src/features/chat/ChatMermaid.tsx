import { useUI } from '@/i18n'
import { memo, useEffect, useId, useState } from 'react'
import { Check, Code2, Copy, Download, Eye } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { native } from '@/lib/native'
import { notify } from '@/lib/notifications'
import { SaveMermaidImage } from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/api'

function isDarkTheme(): boolean {
  if (typeof document === 'undefined') return false
  const root = document.documentElement
  if (root.classList.contains('dark') || root.dataset.theme === 'dark') return true
  if (root.classList.contains('light') || root.dataset.theme === 'light') return false
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches
}

function parseSvgSize(svg: string): { width: number; height: number } {
  const parser = new DOMParser()
  const doc = parser.parseFromString(svg, 'image/svg+xml')
  const el = doc.querySelector('svg')
  const viewBox = el?.getAttribute('viewBox')?.trim().split(/[\s,]+/).map(Number)
  if (viewBox && viewBox.length === 4 && viewBox[2] > 0 && viewBox[3] > 0) {
    return { width: Math.ceil(viewBox[2]), height: Math.ceil(viewBox[3]) }
  }
  const w = Number.parseFloat(el?.getAttribute('width') ?? '')
  const h = Number.parseFloat(el?.getAttribute('height') ?? '')
  return {
    width: Number.isFinite(w) && w > 0 ? Math.ceil(w) : 800,
    height: Number.isFinite(h) && h > 0 ? Math.ceil(h) : 600,
  }
}

async function svgToPngDataUrl(svg: string, dark: boolean): Promise<string> {
  const { width, height } = parseSvgSize(svg)
  const scale = 2
  const padding = 24
  const canvas = document.createElement('canvas')
  canvas.width = (width + padding * 2) * scale
  canvas.height = (height + padding * 2) * scale
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('CanvasUnavailable')
  ctx.fillStyle = dark ? '#18181b' : '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // Ensure explicit width/height and xmlns on the SVG for clean Image decoding.
  const normalized = svg.includes('xmlns=')
    ? svg
    : svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"')
  const svgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(normalized)}`
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('SVGDecodeFailed'))
    image.src = svgUrl
  })
  ctx.scale(scale, scale)
  ctx.drawImage(img, padding, padding, width, height)
  return canvas.toDataURL('image/png')
}

function triggerBrowserDownload(filename: string, url: string) {
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
}

export const ChatMermaid = memo(function ChatMermaid({ code, streaming }: { code: string; streaming: boolean }) {
  const uiText = useUI()
  const rawId = useId()
  const renderId = `mermaid-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const [dark, setDark] = useState(() => isDarkTheme())
  const [svg, setSvg] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [showSource, setShowSource] = useState(false)
  const [copied, setCopied] = useState(false)
  const [exporting, setExporting] = useState<'svg' | 'png' | null>(null)

  useEffect(() => {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return
    const observer = new MutationObserver(() => setDark(isDarkTheme()))
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] })
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 1600)
    return () => window.clearTimeout(timer)
  }, [copied])

  useEffect(() => {
    if (streaming || !code.trim()) return
    let cancelled = false
    void import('mermaid').then(async ({ default: mermaid }) => {
      mermaid.initialize({
        startOnLoad: false,
        theme: dark ? 'dark' : 'default',
        securityLevel: 'strict',
      })
      const result = await mermaid.render(`${renderId}-${dark ? 'd' : 'l'}`, code)
      if (!cancelled) {
        setSvg(result.svg)
        setError(null)
      }
    }).catch((err: unknown) => {
      if (!cancelled) {
        setSvg('')
        setError(err instanceof Error ? err.message : '')
      }
    })
    return () => { cancelled = true }
  }, [code, streaming, dark, renderId])

  async function copySource() {
    try {
      await native.copy(code)
      setCopied(true)
      void notify(uiText('diagram_copied'))
    } catch {
      void notify(uiText('diagram_failed'), undefined, true)
    }
  }

  async function download(format: 'svg' | 'png') {
    if (!svg || exporting) return
    setExporting(format)
    try {
      const filename = `mermaid-${Date.now()}.${format}`
      const payload = format === 'svg' ? svg : await svgToPngDataUrl(svg, dark)
      try {
        const saved = await SaveMermaidImage(filename, format, payload)
        if (saved) void notify(uiText('diagram_saved', { format: format.toUpperCase() }))
      } catch (err) {
        const message = err instanceof Error ? err.message : ''
        if (message.includes('Unavailable') || message.includes('Wails')) {
          const url = format === 'svg'
            ? URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }))
            : payload
          triggerBrowserDownload(filename, url)
          if (format === 'svg') window.setTimeout(() => URL.revokeObjectURL(url), 1000)
          void notify(uiText('diagram_downloaded', { format: format.toUpperCase() }))
        } else {
          throw err
        }
      }
    } catch {
      void notify(uiText('diagram_export', { format: format.toUpperCase() }), undefined, true)
    } finally {
      setExporting(null)
    }
  }

  return <div className="chat-mermaid-block">
    <div className="chat-mermaid-toolbar">
      <span className="text-xs font-medium text-muted-foreground">Mermaid</span>
      <div className="ml-auto flex items-center gap-1">
        {svg && !streaming && <>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button type="button" variant="ghost" size="xs" className="h-6 gap-1 px-2 text-xs"
                aria-label={showSource ? uiText('diagram_view') : uiText('diagram_source')} onClick={() => setShowSource(value => !value)}>
                {showSource ? <Eye className="size-3.5" /> : <Code2 className="size-3.5" />}
                <span>{showSource ? uiText('diagram_title') : uiText('files_source')}</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>{showSource ? uiText('diagram_preview') : uiText('diagram_mermaid')}</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button type="button" variant="ghost" size="xs" className="h-6 gap-1 px-2 text-xs"
                aria-label={uiText('diagram_svg')} disabled={exporting !== null} onClick={() => void download('svg')}>
                <Download className="size-3.5" />
                <span>SVG</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>{uiText('diagram_vector')}</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button type="button" variant="ghost" size="xs" className="h-6 gap-1 px-2 text-xs"
                aria-label={uiText('diagram_png')} disabled={exporting !== null} onClick={() => void download('png')}>
                <Download className="size-3.5" />
                <span>PNG</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>{uiText('diagram_image')}</TooltipContent>
          </Tooltip>
        </>}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button type="button" variant="ghost" size="icon-xs" aria-label={uiText('diagram_copy')} onClick={() => void copySource()}>
              {copied ? <Check /> : <Copy />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{copied ? uiText('reader_copied') : uiText('diagram_copySource')}</TooltipContent>
        </Tooltip>
      </div>
    </div>
    {streaming ? (
      <div className="chat-mermaid-source">
        <p className="mb-1.5 text-xs text-muted-foreground">{uiText('diagram_generating')}</p>
        <pre><code>{code}</code></pre>
      </div>
    ) : error !== null || showSource || !svg ? (
      <div className="chat-mermaid-source">
        {error !== null && <p role="alert" className="mb-1.5 text-xs text-destructive">{error ? uiText('diagram_error', { error }) : uiText('diagram_syntax')}</p>}
        <pre><code>{code}</code></pre>
      </div>
    ) : (
      <div className="chat-mermaid-canvas" dangerouslySetInnerHTML={{ __html: svg }} />
    )}
  </div>
})
