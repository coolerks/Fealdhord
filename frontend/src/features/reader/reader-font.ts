import type { CSSProperties } from 'react'

export const BUILTIN_READER_FONTS = [
  {
    value: 'default',
    label: '跟随主题 / 系统默认',
    keywords: ['default', 'theme', 'system', '默认', '跟随主题'],
  },
  {
    value: 'sans',
    label: '系统无衬线',
    keywords: ['sans', 'sans-serif', 'system', '无衬线', '黑体'],
  },
  {
    value: 'serif',
    label: '系统衬线',
    keywords: ['serif', 'songti', 'georgia', '衬线', '宋体'],
  },
  {
    value: 'monospace',
    label: '系统等宽',
    keywords: ['mono', 'monospace', 'code', '等宽'],
  },
] as const

const EXPORT_FALLBACK_SANS = '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif'
const EXPORT_FALLBACK_SERIF = 'ui-serif, Georgia, "Songti SC", "Noto Serif SC", "SimSun", serif'
const EXPORT_FALLBACK_MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'

function quoteCSSFontFamily(name: string): string {
  const escaped = name.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
  return `"${escaped}"`
}

export function resolveReaderFontCSS(family: string | undefined): string | undefined {
  const value = family?.trim()
  if (!value || value === 'default') return undefined
  if (value === 'sans') return 'var(--system-sans)'
  if (value === 'serif') return 'ui-serif, Georgia, "Songti SC", serif'
  if (value === 'monospace') return 'ui-monospace, SFMono-Regular, monospace'
  return `${quoteCSSFontFamily(value)}, var(--system-sans), sans-serif`
}

export function resolveExportFontFamily(family: string | undefined, rendered?: string): string {
  if (rendered?.trim() && !rendered.includes('var(')) return rendered
  const value = family?.trim()
  if (!value || value === 'default' || value === 'sans') return EXPORT_FALLBACK_SANS
  if (value === 'serif') return EXPORT_FALLBACK_SERIF
  if (value === 'monospace') return EXPORT_FALLBACK_MONO
  return `${quoteCSSFontFamily(value)}, ${EXPORT_FALLBACK_SANS}`
}

export function readerFontStyle(family: string | undefined): CSSProperties & { '--reader-font-override'?: string } {
  const font = resolveReaderFontCSS(family)
  if (!font) {
    return {}
  }
  return { fontFamily: 'var(--reader-font-override)', '--reader-font-override': font }
}
