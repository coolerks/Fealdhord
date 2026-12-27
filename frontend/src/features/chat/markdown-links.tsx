import { translateUI, useUI } from '@/i18n'
import { createContext, useContext } from 'react'
import type { Components } from 'react-markdown'
import { FileTypeIcon } from '@/components/FileTypeIcon'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { native } from '@/lib/native'
import { notify } from '@/lib/notifications'

export const FileLinkHandler = createContext<((href: string) => void) | undefined>(undefined)

export function safeExternalURL(url: unknown) {
  if (typeof url !== 'string') return ''
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : ''
  } catch {
    return ''
  }
}

function isLocalFileHref(url: string): boolean {
  const trimmed = url.trim()
  if (!trimmed) return false
  if (/^file:\/\//i.test(trimmed)) return true
  // 排除显式协议（http/https/mailto/javascript/data 等）与纯页内锚点
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed) || trimmed.startsWith('#')) return false
  return true
}

export function safeMarkdownURL(url: string): string {
  const ext = safeExternalURL(url)
  if (ext) return ext
  if (isLocalFileHref(url)) return url.trim()
  return ''
}

function localLinkFileName(href: string): string {
  const withoutHash = href.replace(/#.*$/, '').replace(/\?.*$/, '')
  try {
    return decodeURIComponent(withoutHash)
  } catch {
    return withoutHash
  }
}

function MarkdownAnchor({ href, children }: { href?: string; children?: React.ReactNode }) {
  const onOpenFileLink = useContext(FileLinkHandler)
  if (!href) return <span>{children}</span>

  if (isLocalFileHref(href)) {
    const targetName = localLinkFileName(href)
    return (
      <SimpleTooltip content={targetName.replace(/^file:\/\//i, '')}>
        <a
          href={href}
          className="chat-file-link"
          onClick={event => {
            event.preventDefault()
            if (onOpenFileLink) {
              onOpenFileLink(href)
            } else {
              void notify(translateUI('diagram_local'), undefined, true)
            }
          }}
        >
          <FileTypeIcon name={targetName} className="chat-file-link-icon" />
          <span>{children}</span>
        </a>
      </SimpleTooltip>
    )
  }

  return (
    <a href={href} onClick={event => {
      event.preventDefault()
      void native.openURL(href).catch(() => notify(translateUI('reader_openError'), undefined, true))
    }}>{children}</a>
  )
}

export const chatMarkdownLinks = {
  a: ({ href, children }) => <MarkdownAnchor href={href}>{children}</MarkdownAnchor>,
  img: function MarkdownImage({ src, alt }) {
    const uiText = useUI()
    const safe = safeExternalURL(src)
    if (!safe) return alt ? <span>{alt}</span> : null
    return <a href={safe} onClick={event => {
      event.preventDefault()
      void native.openURL(safe).catch(() => notify(translateUI('reader_openError'), undefined, true))
    }}>{alt || uiText('diagram_link')}</a>
  },
} satisfies Pick<Components, 'a' | 'img'>
