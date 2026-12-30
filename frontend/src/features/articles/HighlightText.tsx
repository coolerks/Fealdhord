import type { ReactNode } from 'react'
import type { TextMatchRange } from '@/lib/library'

export function HighlightText({ text, ranges }: { text: string; ranges?: readonly TextMatchRange[] }) {
  if (!ranges || ranges.length === 0) return <>{text}</>
  const parts: ReactNode[] = []
  let previous = 0
  for (let index = 0; index < ranges.length; index++) {
    const range = ranges[index]
    const start = Math.max(previous, Math.min(range.start, text.length))
    const end = Math.max(start, Math.min(range.end, text.length))
    if (start > previous) parts.push(text.slice(previous, start))
    if (end > start) {
      parts.push(
        <mark
          key={index}
          className="rounded-[3px] bg-primary/18 px-0.5 font-medium text-foreground"
        >
          {text.slice(start, end)}
        </mark>,
      )
    }
    previous = end
  }
  if (previous < text.length) parts.push(text.slice(previous))
  return <>{parts}</>
}
