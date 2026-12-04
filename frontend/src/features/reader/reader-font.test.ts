import { describe, expect, it } from 'vitest'
import { readerFontStyle, resolveExportFontFamily, resolveReaderFontCSS } from './reader-font'
import { buildStandaloneHTML } from '@/lib/copy-export'

describe('reader-font', () => {
  it('supports default, builtin generic families and installed system fonts', () => {
    expect(resolveReaderFontCSS('default')).toBeUndefined()
    expect(readerFontStyle('default')).toEqual({})

    expect(resolveReaderFontCSS('sans')).toBe('var(--system-sans)')
    expect(resolveReaderFontCSS('serif')).toContain('Songti SC')
    expect(resolveReaderFontCSS('monospace')).toContain('monospace')

    expect(resolveReaderFontCSS('LXGW WenKai')).toBe('"LXGW WenKai", var(--system-sans), sans-serif')
    expect(readerFontStyle('PingFang SC')).toEqual({
      fontFamily: 'var(--reader-font-override)',
      '--reader-font-override': '"PingFang SC", var(--system-sans), sans-serif',
    })
  })

  it('builds portable font-family fallback stacks for HTML and PDF export', async () => {
    const fontFamily = resolveExportFontFamily('LXGW WenKai')
    expect(fontFamily).toContain('"LXGW WenKai"')
    expect(fontFamily).not.toContain('var(')

    const html = await buildStandaloneHTML({
      title: '字体导出测试',
      bodyHTML: '<p>正文内容</p>',
      imageMode: 'url',
      fontFamily,
    })
    expect(html).toContain(`body { font-family: ${fontFamily}; }`)
  })

  it('uses the rendered theme font when following the theme', async () => {
    const fontFamily = resolveExportFontFamily('default', 'ui-monospace, Menlo, monospace')
    const html = await buildStandaloneHTML({ title: '终端阅读', bodyHTML: '<p>正文</p>', imageMode: 'url', fontFamily })
    expect(html).toContain('body { font-family: ui-monospace, Menlo, monospace; }')
  })
})
