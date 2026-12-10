import { Suspense, createContext, lazy, memo, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Markdown from 'react-markdown'
import type { Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { CodeToolbar } from '@/components/code-toolbar'
import { FileTypeIcon } from '@/components/FileTypeIcon'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'
import { native } from '@/lib/native'
import { notify } from '@/lib/notifications'
import type { highlightText } from '@/features/reader/highlight-code'
import { animateReplyFragment, revealMarkdown } from './stream-reveal'
import type { RevealBatch } from './stream-reveal'
import { ChatMermaid } from './ChatMermaid'
import type { OpenUIActionPayload } from './openui/actions'

const LazyChatOpenUI = lazy(() => import('./openui/ChatOpenUI').then(module => ({ default: module.ChatOpenUI })))
const Streaming = createContext(false)
const FileLinkHandler = createContext<((href: string) => void) | undefined>(undefined)
const OpenUIActionHandler = createContext<((event: OpenUIActionPayload) => void) | undefined>(undefined)
const remarkPlugins = [remarkGfm]

const ChatCode = memo(function ChatCode({ text, hint }: { text: string; hint?: string }) {
  const streaming = useContext(Streaming)
  const [snapshot, setSnapshot] = useState<{ text: string; hint?: string; result: ReturnType<typeof highlightText> }>()
  const result = snapshot?.text === text && snapshot.hint === hint ? snapshot.result : undefined
  useEffect(() => {
    if (streaming || !text.trim() || text.length > 8_000) return
    let current = true
    void import('@/features/reader/highlight-code').then(({ highlightText }) => {
      if (current) setSnapshot({ text, hint, result: highlightText(text, hint) })
    }).catch(() => { /* 保留纯文本代码。 */ })
    return () => { current = false }
  }, [streaming, text, hint])

  return <div className="reader-code-block hljs">
    <div className="reader-code-toolbar"><CodeToolbar text={text} language={result?.language ?? hint} /></div>
    <pre>{result?.html
      ? <code className={`language-${result.id}`} dangerouslySetInnerHTML={{ __html: result.html }} />
      : <code>{text}</code>}</pre>
  </div>
})

function externalURL(url: string) {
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

function safeMarkdownURL(url: string): string {
  const ext = externalURL(url)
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
      <a
        href={href}
        className="chat-file-link"
        title={targetName.replace(/^file:\/\//i, '')}
        onClick={event => {
          event.preventDefault()
          if (onOpenFileLink) {
            onOpenFileLink(href)
          } else {
            void notify('请在全局对话中打开本地文件链接', undefined, true)
          }
        }}
      >
        <FileTypeIcon name={targetName} className="chat-file-link-icon" />
        <span>{children}</span>
      </a>
    )
  }

  return (
    <a href={href} onClick={event => {
      event.preventDefault()
      void native.openURL(href).catch(() => notify('无法打开链接', undefined, true))
    }}>{children}</a>
  )
}

const components: Components = {
  span: ({ node, children }) => {
    const revealAt = node?.properties.dataChatRevealAt
    const offset = node?.properties.dataChatRevealKey
    return typeof revealAt === 'number' && typeof offset === 'number'
      ? <RevealFragment at={revealAt} offset={offset}>{children}</RevealFragment>
      : <span>{children}</span>
  },
  a: ({ href, children }) => <MarkdownAnchor href={href}>{children}</MarkdownAnchor>,
  img: ({ src, alt }) => {
    const safe = src ? externalURL(src) : ''
    if (!safe) return alt ? <span>{alt}</span> : null
    return <a href={safe} onClick={event => {
      event.preventDefault()
      void native.openURL(safe).catch(() => notify('无法打开链接', undefined, true))
    }}>{alt || '图片链接'}</a>
  },
  table: ({ children }) => <div className="chat-table-wrap"><table>{children}</table></div>,
  input: ({ type, checked }) => type === 'checkbox'
    ? <Checkbox aria-label={checked ? '已完成' : '未完成'} checked={checked} disabled />
    : null,
  pre: ({ node, children }) => {
    const code = node?.children.find(child => child.type === 'element' && child.tagName === 'code')
    if (!code || code.type !== 'element') return <pre>{children}</pre>
    const className = code.properties.className
    const hint = Array.isArray(className)
      ? className.join(' ').match(/(?:^|\s)language-([\w+-]+)/)?.[1].toLowerCase()
      : undefined
    const text = code.children.map(child => child.type === 'text' ? child.value : '').join('').replace(/\n$/, '')
    if (hint === 'mermaid') return <MermaidFence code={text} />
    if (hint === 'openui') return <OpenUIFence code={text} />
    return <ChatCode text={text} hint={hint} />
  },
}

function MermaidFence({ code }: { code: string }) {
  const streaming = useContext(Streaming)
  return <ChatMermaid code={code} streaming={streaming} />
}

function OpenUIFence({ code }: { code: string }) {
  const streaming = useContext(Streaming)
  const onAction = useContext(OpenUIActionHandler)
  return (
    <Suspense fallback={<Skeleton className="my-3 h-24 w-full rounded-xl" />}>
      <LazyChatOpenUI code={code} streaming={streaming} onAction={onAction} />
    </Suspense>
  )
}

function RevealFragment({ at, offset, children }: { at: number; offset: number; children: React.ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    if (ref.current) return animateReplyFragment(ref.current, at)
  }, [at, offset])
  return <span ref={ref} data-chat-reveal="">{children}</span>
}

export const ChatMarkdown = memo(function ChatMarkdown({ text, streaming, reveal, onOpenFileLink, onOpenUIAction }: {
  text: string
  streaming: boolean
  reveal?: readonly RevealBatch[]
  onOpenFileLink?: (href: string) => void
  onOpenUIAction?: (event: OpenUIActionPayload) => void
}) {
  const rehypePlugins = useMemo(() => streaming && reveal?.length ? [revealMarkdown(text, reveal)] : [], [text, streaming, reveal])
  return <div className="reader-prose chat-answer">
    <Streaming.Provider value={streaming}>
      <FileLinkHandler.Provider value={onOpenFileLink}>
        <OpenUIActionHandler.Provider value={onOpenUIAction}>
          <Markdown skipHtml urlTransform={safeMarkdownURL} remarkPlugins={remarkPlugins} rehypePlugins={rehypePlugins} components={components}>
            {text}
          </Markdown>
        </OpenUIActionHandler.Provider>
      </FileLinkHandler.Provider>
    </Streaming.Provider>
  </div>
})
