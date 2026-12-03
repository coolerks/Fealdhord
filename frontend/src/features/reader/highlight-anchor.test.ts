// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { captureSelectionAnchor, locateHighlightRange, mergeLineBounds } from './highlight-anchor'

describe('highlight-anchor', () => {
  it('captures and locates original text via TextPosition and TextQuote fallback', () => {
    const container = document.createElement('div')
    container.innerHTML = '<p data-tr-block="b0">Hello world, this is a <strong>test</strong> sentence for anchoring.</p>'
    document.body.appendChild(container)
    try {
      const strong = container.querySelector('strong')!
      const range = document.createRange()
      range.setStart(strong.firstChild!, 0)
      range.setEnd(strong.firstChild!, 4)

      const anchor = captureSelectionAnchor(range, container)
      expect(anchor).not.toBeNull()
      expect(anchor?.targetSide).toBe('original')
      expect(anchor?.blockId).toBe('b0')
      expect(anchor?.exact).toBe('test')

      // 原偏移精准定位
      const located = locateHighlightRange(container, {
        id: 'h1',
        target_side: anchor!.targetSide,
        block_id: anchor!.blockId,
        exact: anchor!.exact,
        prefix: anchor!.prefix,
        suffix: anchor!.suffix,
        start_offset: anchor!.startOffset,
        color: '#fde68a',
        note: '',
      })
      expect(located?.toString()).toBe('test')

      // 正文前置插入新文字导致偏移变化，仍能通过 TextQuote 模糊定位
      const p = container.querySelector('p')!
      p.firstChild!.textContent = 'Inserted prefix! ' + p.firstChild!.textContent
      const fallback = locateHighlightRange(container, {
        id: 'h1',
        target_side: anchor!.targetSide,
        block_id: anchor!.blockId,
        exact: anchor!.exact,
        prefix: anchor!.prefix,
        suffix: anchor!.suffix,
        start_offset: anchor!.startOffset,
        color: '#fde68a',
        note: '',
      })
      expect(fallback?.toString()).toBe('test')
    } finally {
      container.remove()
    }
  })

  it('distinguishes translation blocks from original blocks', () => {
    const container = document.createElement('div')
    container.innerHTML = '<p data-tr-block="b1">Original text</p><div class="reader-tr-block" data-tr-for="b1">翻译后的正文内容</div>'
    document.body.appendChild(container)
    try {
      const tr = container.querySelector('.reader-tr-block')!
      const range = document.createRange()
      range.setStart(tr.firstChild!, 4)
      range.setEnd(tr.firstChild!, 6)

      const anchor = captureSelectionAnchor(range, container)
      expect(anchor?.targetSide).toBe('translation')
      expect(anchor?.blockId).toBe('b1')
      expect(anchor?.exact).toBe('正文')

      const located = locateHighlightRange(container, {
        id: 'h2',
        target_side: 'translation',
        block_id: 'b1',
        exact: '正文',
        prefix: anchor!.prefix,
        suffix: anchor!.suffix,
        start_offset: anchor!.startOffset,
        color: '#bbf7d0',
        note: '批注',
      })
      expect(located?.toString()).toBe('正文')
    } finally {
      container.remove()
    }
  })

  it('merges same-line inline code and text fragments and bridges small line gaps', () => {
    const merged = mergeLineBounds([
      { left: 0, top: 0, right: 80, bottom: 24 },
      { left: 82, top: 2, right: 160, bottom: 22 },
      { left: 162, top: 0, right: 240, bottom: 24 },
      { left: 0, top: 28, right: 120, bottom: 52 },
    ], 24)
    expect(merged).toHaveLength(2)
    expect(merged[0]).toEqual({ left: 0, top: 0, width: 240, height: 26 })
    expect(merged[1]).toEqual({ left: 0, top: 26, width: 120, height: 26 })
  })
})
