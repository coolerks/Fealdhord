import { useUI } from '@/i18n'
import { Suspense, createContext, lazy, memo, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Markdown from 'react-markdown'
import type { Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { CodeToolbar } from '@/components/code-toolbar'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'
import type { highlightText } from '@/features/reader/highlight-code'
import { animateReplyFragment, revealMarkdown } from './stream-reveal'
import type { RevealBatch } from './stream-reveal'
import { ChatMermaid } from './ChatMermaid'
import { chatMarkdownLinks, FileLinkHandler, safeMarkdownURL } from './markdown-links'
import type { OpenUIActionPayload } from './openui/actions'

const LazyChatOpenUI = lazy(() => import('./openui/ChatOpenUI').then(module => ({ default: module.ChatOpenUI })))
const Streaming = createContext(false)
const OpenUIActionHandler = createContext<((event: OpenUIActionPayload) => void) | undefined>(undefined)
const OpenUISubmitDisabled = createContext(false)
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

const components: Components = {
  span: ({ node, children }) => {
    const revealAt = node?.properties.dataChatRevealAt
    const offset = node?.properties.dataChatRevealKey
    return typeof revealAt === 'number' && typeof offset === 'number'
      ? <RevealFragment at={revealAt} offset={offset}>{children}</RevealFragment>
      : <span>{children}</span>
  },
  ...chatMarkdownLinks,
  table: ({ children }) => <div className="chat-table-wrap"><table>{children}</table></div>,
  input: function TaskInput({ type, checked }) {
    const t = useUI()
    return type === 'checkbox'
      ? <Checkbox aria-label={checked ? t('brief_done') : t('runtime_todo')} checked={checked} disabled />
      : null
  },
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
  const submitDisabled = useContext(OpenUISubmitDisabled)
  return (
    <Suspense fallback={<Skeleton className="my-3 h-24 w-full rounded-xl" />}>
      <LazyChatOpenUI code={code} streaming={streaming} onAction={onAction} submitDisabled={submitDisabled} />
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

export const ChatMarkdown = memo(function ChatMarkdown({ text, streaming, reveal, onOpenFileLink, onOpenUIAction, openUISubmitDisabled = false }: {
  text: string
  streaming: boolean
  reveal?: readonly RevealBatch[]
  onOpenFileLink?: (href: string) => void
  onOpenUIAction?: (event: OpenUIActionPayload) => void
  openUISubmitDisabled?: boolean
}) {
  const rehypePlugins = useMemo(() => streaming && reveal?.length ? [revealMarkdown(text, reveal)] : [], [text, streaming, reveal])
  return <div className="reader-prose chat-answer">
    <Streaming.Provider value={streaming}>
      <FileLinkHandler.Provider value={onOpenFileLink}>
        <OpenUIActionHandler.Provider value={onOpenUIAction}>
          <OpenUISubmitDisabled.Provider value={openUISubmitDisabled}>
            <Markdown skipHtml urlTransform={safeMarkdownURL} remarkPlugins={remarkPlugins} rehypePlugins={rehypePlugins} components={components}>
              {text}
            </Markdown>
          </OpenUISubmitDisabled.Provider>
        </OpenUIActionHandler.Provider>
      </FileLinkHandler.Provider>
    </Streaming.Provider>
  </div>
})
