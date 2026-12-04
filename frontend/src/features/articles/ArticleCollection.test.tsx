import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { articleFixtures, preferencesFixture } from '@/test/fixtures'
import { installGeometry } from '@/test/geometry'
import { ArticleCollection } from './ArticleCollection'
import { ArticleItem } from './ArticleItem'
import { columnCount, coverHeight, findAnchor } from './layout'

let geometry: ReturnType<typeof installGeometry>
beforeEach(() => { geometry = installGeometry() })
afterEach(() => { geometry.cleanup(); vi.restoreAllMocks() })

describe('真实虚拟双视图', () => {
  it('一万条数据仅挂载可见范围，切换多列后 DOM 仍为逻辑顺序', async () => {
    const articles = articleFixtures(10000)
    articles[0].feedID = 'source'
    const icon = 'data:image/png;base64,AA=='
    const feedIcons = new Map([['source', icon]])
    const actions = { onOpen: vi.fn(), onFavorite: vi.fn(), onRead: vi.fn(), onAnchor: vi.fn() }
    const { container, rerender } = render(<TooltipProvider><ArticleCollection feedIcons={feedIcons} articles={articles} preferences={preferencesFixture()} queryKey="all||newest" selectedID="" {...actions} /></TooltipProvider>)
    await waitFor(() => { expect(container.querySelectorAll('li').length).toBeGreaterThan(0) })
    expect(container.querySelector('[data-article-id="a-0"] .article-source img')).toHaveAttribute('src', icon)
    expect(container.querySelector('[data-article-id="a-0"] .article-meta time svg')).toBeInTheDocument()
    const row = container.querySelector('[data-article-id="a-0"]')
    expect(row?.querySelector('.article-summary')).toHaveTextContent(articles[0].summary)
    expect(row?.querySelector('.article-body + .article-cover img')).toHaveAttribute('src', articles[0].cover?.url)
    expect(container.querySelectorAll('li').length).toBeLessThan(100)
    await act(async () => { rerender(<TooltipProvider><ArticleCollection feedIcons={feedIcons} articles={articles} preferences={preferencesFixture({ article_view_mode: 'masonry' })} queryKey="all||newest" selectedID="a-0" {...actions} /></TooltipProvider>) })
    await waitFor(() => { expect(container.querySelector('.masonry-scroll')).toBeInTheDocument() })
    await act(async () => { geometry.resize() })
    await waitFor(() => { expect(Array.from(container.querySelectorAll('li')).some(item => !item.style.transform.startsWith('translate(0px,'))).toBe(true) })
    expect(container.querySelector('[data-article-id="a-0"] .article-source img')).toHaveAttribute('src', icon)
    expect(container.querySelector('[data-article-id="a-0"] .article-meta time svg')).toBeInTheDocument()
    const items = Array.from(container.querySelectorAll('li'))
    expect(items.length).toBeLessThan(100)
    const indexes = items.map(item => Number(item.dataset.index))
    expect(indexes).toEqual([...indexes].sort((a,b) => a-b))
    expect(items.slice(0, 3).map(item => item.querySelector('.article-card')?.getAttribute('data-masonry-color'))).toEqual(['0', '1', '2'])
    expect(items.some(item => !item.style.transform.startsWith('translate(0px,'))).toBe(true)
    expect(screen.getByRole('button', { name: '打开文章：测试文章 0' })).toHaveAttribute('aria-current', 'true')
  })

  it('快速切换前冲刷尚未到防抖时限的 ID 锚点，重挂载恢复位置', async () => {
    const articles = articleFixtures(1000)
    const actions = { onOpen: vi.fn(), onFavorite: vi.fn(), onRead: vi.fn(), onAnchor: vi.fn() }
    const { container, unmount } = render(<TooltipProvider><ArticleCollection articles={articles} preferences={preferencesFixture()} queryKey="all||newest" selectedID="" {...actions} /></TooltipProvider>)
    await waitFor(() => expect(container.querySelectorAll('li').length).toBeGreaterThan(0))
    await new Promise(resolve => setTimeout(resolve, 40))
    const scroller = container.querySelector<HTMLElement>('.article-scroll')!
    act(() => { scroller.scrollTop = 980; fireEvent.scroll(scroller) })
    unmount()
    expect(actions.onAnchor).toHaveBeenCalledWith('all||newest|list', { article_id: 'a-10', offset: 20 })
    const restored = render(<TooltipProvider><ArticleCollection articles={articles} preferences={preferencesFixture({ scroll_anchors: { 'all||newest|list': { article_id: 'a-10', offset: 20 } } })} queryKey="all||newest" selectedID="" {...actions} /></TooltipProvider>)
    await waitFor(() => expect(restored.container.querySelector('.article-scroll')?.scrollTop).toBe(980))
  })

  it('连续拖动跨过列数阈值时保持当前列宽，停下后提交最终宽度', async () => {
    let width = 750
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('masonry-scroll') ? width : 360
    })
    const { container } = render(<TooltipProvider><ArticleCollection articles={articleFixtures(50)}
      preferences={preferencesFixture({ article_view_mode: 'masonry' })} queryKey="all" selectedID=""
      onOpen={vi.fn()} onFavorite={vi.fn()} onRead={vi.fn()} onAnchor={vi.fn()} /></TooltipProvider>)
    const first = () => container.querySelector<HTMLLIElement>('li[data-card-id="a-0"]')
    await waitFor(() => expect(first()?.style.width).toBe('369px'))
    for (const next of [810, 825, 800, 900]) {
      width = next
      act(() => geometry.resize())
      expect(first()?.style.width).toBe('369px')
    }
    await waitFor(() => expect(first()?.style.width).toBe('292px'))
  })

  it('深滚动换列时，重排前后的重叠文章继续使用原卡片节点', async () => {
    let width = 920
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('masonry-scroll') ? width : 360
    })
    const { container } = render(<TooltipProvider><ArticleCollection articles={articleFixtures(500)}
      preferences={preferencesFixture({ article_view_mode: 'masonry' })} queryKey="all" selectedID=""
      onOpen={vi.fn()} onFavorite={vi.fn()} onRead={vi.fn()} onAnchor={vi.fn()} /></TooltipProvider>)
    const viewport = container.querySelector<HTMLElement>('.masonry-scroll')!
    const cards = () => Array.from(viewport.querySelectorAll<HTMLLIElement>('li[data-card-id]'))
    act(() => { viewport.scrollTop = 7050; fireEvent.scroll(viewport) })
    await waitFor(() => expect(Number(cards()[0]?.dataset.index)).toBeGreaterThan(20))
    const previous = new Map(cards().map(card => [card.dataset.cardId, card]))

    width = 690
    act(() => geometry.resize())
    await waitFor(() => expect(cards()[0]?.style.width).toBe('339px'))
    await act(async () => { await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))) })
    const overlapping = cards().filter(card => previous.has(card.dataset.cardId))
    expect(overlapping.length).toBeGreaterThan(0)
    for (const card of overlapping) expect(previous.get(card.dataset.cardId)).toBe(card)
    for (const card of cards()) {
      expect(card.querySelector('.article-card')).toHaveAttribute('data-masonry-color', String(Number(card.dataset.index) % 3))
    }
  })

  it('区分当前打开的文章和批量勾选项', () => {
    const articles = articleFixtures(3)
    render(<TooltipProvider><ArticleCollection articles={articles}
      preferences={preferencesFixture({ article_view_mode: 'list' })} queryKey="all"
      selectedID={articles[0].id} selectionMode selectedIDs={new Set([articles[1].id])}
      onOpen={vi.fn()} onFavorite={vi.fn()} onRead={vi.fn()} onAnchor={vi.fn()} /></TooltipProvider>)

    const opened = screen.getByRole('button', { name: '打开文章：测试文章 0' })
    expect(opened).toHaveAttribute('aria-current', 'true')
    expect(opened.closest('.article-row')).toHaveClass('is-selected')
    expect(opened.closest('.article-row')).not.toHaveAttribute('data-batch-selected')
    const checked = screen.getByRole('checkbox', { name: '选择文章：测试文章 1' })
    expect(checked).toBeChecked()
    expect(checked.closest('.article-row')).toHaveAttribute('data-batch-selected', 'true')
  })

  it('坏图回退为文字卡，标题和操作仍可用', () => {
    const article = articleFixtures(1)[0]
    const onOpen = vi.fn()
    render(<TooltipProvider><ArticleItem article={article} mode="masonry" selected={false} width={300} imageMode="original_ratio" onOpen={onOpen} onFavorite={vi.fn()} onRead={vi.fn()} /></TooltipProvider>)
    fireEvent.error(screen.getByRole('img',{name:'测试首图'}))
    expect(screen.queryByRole('img',{name:'测试首图'})).not.toBeInTheDocument()
    expect(screen.getByRole('img',{name:'已收藏'})).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '打开文章：测试文章 0' }))
    expect(onOpen).toHaveBeenCalledWith('a-0')
  })

  it('窄容器降为单列，极长图有上限，锚点绑定文章 ID', () => {
    expect(columnCount(180,'masonry')).toBe(1)
    expect(columnCount(820,'masonry')).toBe(3)
    const article = articleFixtures(1)[0]
    expect(coverHeight({ ...article, cover: { url: '/media/tall', width: 10, height: 10000 } }, 300, 'original_ratio')).toBe(320)
    expect(coverHeight({ ...article, cover: { url: 'https://external/image' } }, 300, 'cropped')).toBe(0)
    expect(findAnchor([{index:0,start:0,end:76},{index:1,start:76,end:152}],articleFixtures(2),91)).toEqual({article_id:'a-1',offset:15})
  })
})
