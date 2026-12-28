// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import { buildStandaloneHTML, htmlToMarkdown, prepareReaderExportHTML, sanitizeFilename } from './copy-export'

describe('copy-export', () => {
  it('converts rich HTML into clean Markdown', () => {
    const md = htmlToMarkdown('<h2>Title</h2><p>Hello <strong>world</strong> and <a href="https://example.com">link</a>.</p><pre><code class="language-ts">const x = 1</code></pre>')
    expect(md).toContain('## Title')
    expect(md).toContain('Hello **world** and [link](https://example.com).')
    expect(md).toContain('```ts\nconst x = 1\n```')
  })

  it('builds standalone HTML with inline CSS and sanitized filename', async () => {
    const html = await buildStandaloneHTML({
      locale: 'zh-Hant',
      title: 'Test <Article>',
      metaHTML: '来源：Feed',
      bodyHTML: '<p>Body</p>',
      imageMode: 'url',
    })
    expect(html).toContain('<html lang="zh-Hant">')
    expect(html).toContain('<style>')
    expect(html).toContain('Test &lt;Article&gt;')
    expect(html).toContain('<p>Body</p>')
    expect(sanitizeFilename('a/b:c*d?', 'md')).toBe('a_b_c_d_.md')
  })

  it('keeps angle brackets in theme font names inside the CSS value', async () => {
    const html = await buildStandaloneHTML({
      title: '字体', bodyHTML: '<p>正文</p>', imageMode: 'url', fontFamily: '"Book <Local>", serif',
    })
    const exported = new DOMParser().parseFromString(html, 'text/html')
    expect(exported.head.querySelector('style')?.textContent).toContain('Book \\3c Local>')
    expect(exported.querySelector('main')?.textContent).toContain('正文')
  })

  it('恢复阅读器登记的图片和链接，移除隐藏正文和应用控件', async () => {
    const imageID = 'a'.repeat(64)
    const html = `<p><span hidden>隐藏原文</span><a data-reader-link="link-id" href="#reader-link">链接</a>
      <img alt="图片" loading="lazy" src="/media/inline/${imageID}"><span data-highlight-marker="b1">批注按钮</span></p>`
    const urls = { 'link-id': 'https://example.com/post', [imageID]: 'https://example.com/image.png' }
    const exported = prepareReaderExportHTML(html, urls, 'url')
    expect(exported).toContain('href="https://example.com/post"')
    expect(exported).toContain('src="https://example.com/image.png"')
    expect(exported).not.toMatch(/data-reader-link|media\/inline|隐藏原文|批注按钮/)
    expect(htmlToMarkdown(exported)).toContain('[链接](https://example.com/post)')
    expect(htmlToMarkdown(exported)).toContain('![图片](https://example.com/image.png)')

    const fetchImage = vi.fn().mockResolvedValue({
      ok: true, blob: async () => new Blob(['image'], { type: 'image/png' }),
    })
    vi.stubGlobal('fetch', fetchImage)
    try {
      const offline = await buildStandaloneHTML({
        title: '文章', imageMode: 'base64', bodyHTML: prepareReaderExportHTML(html, urls, 'base64'),
      })
      expect(offline).toContain('src="data:image/png;base64,')
      expect(offline).not.toContain('/media/inline/')
      expect(fetchImage).toHaveBeenCalledWith(`/media/inline/${imageID}`)
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
