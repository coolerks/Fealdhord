import { splitHighlightSegments } from '@/lib/fuzzy-search'
import type { MatchRange } from '@/lib/fuzzy-search'

export function HighlightText({
  text,
  ranges,
  className,
}: {
  text: string
  ranges?: readonly MatchRange[]
  className?: string
}) {
  if (!ranges || ranges.length === 0) {
    return <span className={className}>{text}</span>
  }
  const segments = splitHighlightSegments(text, ranges)
  return (
    <span className={className}>
      {segments.map((seg, index) =>
        seg.highlighted ? (
          <mark
            key={index}
            className="rounded-[2px] bg-primary/15 px-0 text-primary font-medium"
          >
            {seg.text}
          </mark>
        ) : (
          <span key={index}>{seg.text}</span>
        ),
      )}
    </span>
  )
}
