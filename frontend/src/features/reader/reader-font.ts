import type { CSSProperties } from 'react'

export function readerFontStyle(family: string | undefined): CSSProperties & { '--reader-font-override': string } {
  const font = family === 'serif' ? 'ui-serif, Georgia, "Songti SC", serif'
    : family === 'monospace' ? 'ui-monospace, SFMono-Regular, monospace'
      : 'var(--system-sans)'
  return { fontFamily: 'var(--reader-font-override)', '--reader-font-override': font }
}
