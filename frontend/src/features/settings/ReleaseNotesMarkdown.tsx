import Markdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { native } from '@/lib/native'
import { cn } from '@/lib/utils'

const markdownComponents: Components = {
  h1: ({ children }) => <h4 className="mt-2.5 mb-1 text-[13px] font-semibold text-foreground first:mt-0">{children}</h4>,
  h2: ({ children }) => <h4 className="mt-2.5 mb-1 text-[13px] font-semibold text-foreground first:mt-0">{children}</h4>,
  h3: ({ children }) => <h5 className="mt-2 mb-1 text-xs font-semibold text-foreground first:mt-0">{children}</h5>,
  h4: ({ children }) => <h6 className="mt-2 mb-1 text-xs font-medium text-foreground first:mt-0">{children}</h6>,
  p: ({ children }) => <p className="my-1 leading-relaxed first:mt-0 last:mb-0">{children}</p>,
  ul: ({ children }) => <ul className="my-1 list-disc space-y-0.5 pl-4 first:mt-0 last:mb-0">{children}</ul>,
  ol: ({ children }) => <ol className="my-1 list-decimal space-y-0.5 pl-4 first:mt-0 last:mb-0">{children}</ol>,
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
  code: ({ children, className }) => {
    const isBlock = Boolean(className)
    if (isBlock) {
      return <code className={cn('font-mono text-[11px]', className)}>{children}</code>
    }
    return (
      <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px] text-foreground">
        {children}
      </code>
    )
  },
  pre: ({ children }) => (
    <pre className="my-1.5 overflow-x-auto rounded-md border border-border bg-background/80 p-2 font-mono text-[11px] leading-relaxed">
      {children}
    </pre>
  ),
  blockquote: ({ children }) => (
    <blockquote className="my-1.5 border-l-2 border-border pl-2.5 text-muted-foreground/90">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-2 border-border" />,
  a: ({ href, children }) => (
    <a
      href={href}
      rel="noreferrer"
      className="text-primary underline underline-offset-2 hover:opacity-80"
      onClick={(e) => {
        if (href && /^https?:\/\//i.test(href)) {
          e.preventDefault()
          void native.openURL(href)
        }
      }}
    >
      {children}
    </a>
  ),
}

export function ReleaseNotesMarkdown({
  notes,
  className,
}: {
  notes: string
  className?: string
}) {
  const trimmed = notes.trim()
  if (!trimmed) return null

  return (
    <div
      className={cn(
        'max-h-40 overflow-y-auto rounded-lg border border-border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground',
        className,
      )}
    >
      <Markdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
        {trimmed}
      </Markdown>
    </div>
  )
}
