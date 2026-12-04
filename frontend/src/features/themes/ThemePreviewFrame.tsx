import { useLayoutEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { DEFAULT_THEME_ID } from '@/lib/themes'
import { applyDefaultThemeAttributes, useDefaultThemeAttributes } from './defaultThemeAttributes'

const previewDocument = `<!doctype html>
<html lang="zh-CN" data-theme-preview>
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self'; font-src 'self'">
</head>
<body style="margin:0;height:auto;min-height:100vh;overflow:auto;background:var(--background)"></body>
</html>`

function copyApplicationStyles(target: Document) {
  for (const node of document.head.querySelectorAll<HTMLLinkElement | HTMLStyleElement>(
    'link[rel="stylesheet"], style[data-vite-dev-id]',
  )) {
    const copy = target.importNode(node, true)
    if (node instanceof HTMLLinkElement) copy.setAttribute('href', node.href)
    target.head.append(copy)
  }
}

export function ThemePreviewFrame({ themeID, mode, css, onEscape, children }: {
  themeID: string
  mode: 'light' | 'dark'
  css: string
  onEscape: () => void
  children: (container: HTMLElement) => ReactNode
}) {
  const [frame, setFrame] = useState<{ document: Document; mount: HTMLElement } | 'unavailable' | null>(null)
  const defaultAttributes = useDefaultThemeAttributes()

  useLayoutEffect(() => {
    if (!frame || frame === 'unavailable') return
    const root = frame.document.documentElement
    root.classList.toggle('dark', mode === 'dark')
    root.setAttribute('data-theme', mode)
    root.setAttribute('data-color-theme', themeID)
    root.style.setProperty('color-scheme', mode)
    applyDefaultThemeAttributes(root, themeID === DEFAULT_THEME_ID ? defaultAttributes : undefined)
  }, [frame, mode, themeID, defaultAttributes])

  useLayoutEffect(() => {
    if (!frame || frame === 'unavailable' || !css) return
    const style = frame.document.createElement('style')
    style.textContent = css
    frame.document.head.append(style)
    return () => style.remove()
  }, [frame, css])

  useLayoutEffect(() => {
    if (!frame || frame === 'unavailable') return
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing) {
        event.preventDefault()
        onEscape()
      }
    }
    frame.document.addEventListener('keydown', escape)
    return () => frame.document.removeEventListener('keydown', escape)
  }, [frame, onEscape])

  return <>
    <iframe
      title="主题预览内容"
      className="block size-full min-h-0 rounded-xl border-0 bg-background"
      hidden={frame === 'unavailable'}
      sandbox="allow-same-origin"
      srcDoc={previewDocument}
      onLoad={event => {
        const target = event.currentTarget.contentDocument
        if (!target?.documentElement.hasAttribute('data-theme-preview')) {
          setFrame('unavailable')
          return
        }
        copyApplicationStyles(target)
        const mount = target.body.appendChild(target.createElement('div'))
        setFrame({ document: target, mount })
      }}
    />
    {frame === 'unavailable' && <p role="status" className="p-4 text-muted-foreground">无法加载主题预览。</p>}
    {frame && frame !== 'unavailable' && createPortal(children(frame.mount), frame.mount)}
  </>
}
