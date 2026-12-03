// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { buildStandaloneHTML, htmlToMarkdown, sanitizeFilename } from './copy-export'

describe('copy-export', () => {
  it('converts rich HTML into clean Markdown', () => {
    const md = htmlToMarkdown('<h2>Title</h2><p>Hello <strong>world</strong> and <a href="https://example.com">link</a>.</p><pre><code class="language-ts">const x = 1</code></pre>')
    expect(md).toContain('## Title')
    expect(md).toContain('Hello **world** and [link](https://example.com).')
    expect(md).toContain('```ts\nconst x = 1\n```')
  })

  it('builds standalone HTML with inline CSS and sanitized filename', async () => {
    const html = await buildStandaloneHTML({
      title: 'Test <Article>',
      metaHTML: '来源：Feed',
      bodyHTML: '<p>Body</p>',
      imageMode: 'url',
    })
    expect(html).toContain('<style>')
    expect(html).toContain('Test &lt;Article&gt;')
    expect(html).toContain('<p>Body</p>')
    expect(sanitizeFilename('a/b:c*d?', 'md')).toBe('a_b_c_d_.md')
  })
})
