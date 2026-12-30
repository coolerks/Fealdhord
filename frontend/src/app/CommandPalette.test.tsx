import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { APIError } from '@/lib/api'
import { CommandPalette } from './CommandPalette'
import { useWorkspace } from '@/stores/workspace'
import { addChatSkill, useChatTarget } from '@/features/chat/chat-scope'
import { getRecentPaletteEntries, clearRecentPaletteEntries, recordPaletteUsage } from '@/lib/command-history'
import { preferencesFixture } from '@/test/fixtures'

const mocks = vi.hoisted(() => ({
  navList: vi.fn(),
  open: vi.fn(),
  article: vi.fn(),
  applyCSS: vi.fn(),
  articlesList: vi.fn(),
  highlightsList: vi.fn(),
  chatList: vi.fn(),
  tasksList: vi.fn(),
  skillsList: vi.fn(),
  themesList: vi.fn(),
  themeGet: vi.fn(),
  themeActiveCSS: vi.fn(),
}))

vi.mock('@/lib/reader-api', () => ({ readerAPI: { open: mocks.open } }))
vi.mock('@/lib/notifications', () => ({ toastFeedback: vi.fn() }))

vi.mock('@/lib/navigation-api', () => ({
  navigationQueryKey: ['navigation'],
  navigationAPI: { list: mocks.navList },
}))

vi.mock('@/lib/library-api', () => ({
  libraryAPI: {
    list: mocks.articlesList,
    article: mocks.article,
  },
}))

vi.mock('../../bindings/github.com/coolerks/Fealdhord/internal/library/service', () => ({
  ListHighlights: mocks.highlightsList,
}))

vi.mock('../../bindings/github.com/coolerks/Fealdhord/internal/chat/api', () => ({
  List: mocks.chatList,
  ListScheduledConversations: vi.fn().mockResolvedValue([]),
}))

vi.mock('../../bindings/github.com/coolerks/Fealdhord/internal/notification/api', () => ({
  ListTasks: mocks.tasksList,
}))

vi.mock('../../bindings/github.com/coolerks/Fealdhord/internal/appagent/api', () => ({
  Skills: mocks.skillsList,
}))

vi.mock('@/lib/themes', () => ({
  themesAPI: {
    list: mocks.themesList,
    get: mocks.themeGet,
    activeCSS: mocks.themeActiveCSS,
  },
  applyActiveThemeCSS: mocks.applyCSS,
}))

function renderPalette(prefPatch: Partial<ReturnType<typeof preferencesFixture>> = {}) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  useWorkspace.setState({
    preferences: preferencesFixture(prefPatch),
    paletteOpen: true,
    paletteInitialTab: 'all',
    settingsOpen: false,
    settingsHighlight: null,
    openArticleRequest: null,
  })
  useChatTarget.setState({
    target: null,
    pendingPrompt: null,
    pendingSkill: null,
    newConversationRequestId: 0,
  })
  return render(
    <QueryClientProvider client={client}>
      <CommandPalette />
    </QueryClientProvider>,
  )
}

describe('CommandPalette regressions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearRecentPaletteEntries()
    mocks.navList.mockResolvedValue({ categories: [], feeds: [], totals: { total: 0, unread: 0, favorites: 0 } })
    mocks.articlesList.mockResolvedValue({ items: [], hasMore: false, nextCursor: '', snapshotID: '', searchLimited: false })
    mocks.highlightsList.mockResolvedValue({ ok: true, data: { items: [], total: 0 } })
    mocks.chatList.mockResolvedValue([])
    mocks.tasksList.mockResolvedValue([])
    mocks.skillsList.mockResolvedValue([
      { name: 'weekly-highlight-review', description: '回顾本周高亮', markdown: '', enabled: true, tools: [] },
    ])
    mocks.themesList.mockResolvedValue([
      { manifest: { id: 'default', name: '默认' }, builtin: true, source: 'builtin', hasLight: true, hasDark: true, hasReadme: false, revision: '1' },
    ])
    mocks.themeGet.mockResolvedValue({ lightCss: '', darkCss: '' })
    mocks.themeActiveCSS.mockResolvedValue({ lightThemeId: 'default', darkThemeId: 'default', lightCss: '', darkCss: '' })
  })

  afterEach(() => {
    cleanup()
    clearRecentPaletteEntries()
  })

  it('skips preview counts and opens all matches with relevance ordering', async () => {
    mocks.articlesList.mockResolvedValue({ items: [{ id: 'a', title: 'Palette match' }], hasMore: true })
    renderPalette()
    useWorkspace.setState({ searchTimeRange: 'today', readFilter: 'unread', favoriteFilter: 'favorites',
      searchSourceFilter: { kind: 'feed', id: 'old' }, sort: 'oldest' })
    try {
      fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Palette' } })
      await waitFor(() => expect(mocks.articlesList.mock.calls.some(([q]) => q.search === 'Palette' && q.limit === 5 && q.skip_total)).toBe(true))
      await userEvent.click(await screen.findByText('在主列表中查看全部结果'))
      expect(useWorkspace.getState()).toMatchObject({ search: 'Palette', searchOpen: true, searchTimeRange: 'all',
        searchScopeOverride: 'all', searchSourceFilter: null, sort: 'relevance', readFilter: 'all', favoriteFilter: 'all' })
    } finally {
      useWorkspace.getState().resetSearchFilters()
      useWorkspace.setState({ searchOpen: false, search: '', sort: 'relevance' })
    }
  })

  it('carries the article result query even when the list has another search', async () => {
    mocks.articlesList.mockResolvedValue({ items: [{ id: 'a', title: 'Palette match' }], hasMore: false })
    renderPalette()
    useWorkspace.setState({ searchOpen: true, search: 'old list' })
    try {
      await userEvent.click(screen.getByRole('tab', { name: '文章' }))
      fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Palette' } })
      await userEvent.click(await screen.findByRole('option', { name: /Palette/ }))
      expect(useWorkspace.getState().openArticleRequest).toMatchObject({ articleId: 'a', searchQuery: 'Palette' })
    } finally {
      useWorkspace.setState({ searchOpen: false, search: '', openArticleRequest: null })
    }
  })

  it('does not consume Ctrl+K inside cmdk input so global toggle can close palette (P2-1)', () => {
    renderPalette()
    const input = screen.getByRole('combobox', { name: '搜索命令' })
    const event = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true, cancelable: true })
    input.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
  })

  it('exits submenu on first Escape without closing the entire palette (P2-2)', async () => {
    const user = userEvent.setup()
    renderPalette()

    await user.click(screen.getByRole('option', { name: '切换 Today 风格…' }))
    expect(screen.getByText('Bento 工作台')).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(useWorkspace.getState().paletteOpen).toBe(true)
    expect(screen.queryByText('Bento 工作台')).not.toBeInTheDocument()
  })

  it('opens concrete sub-setting recorded in recent entries (P2-3)', async () => {
    const user = userEvent.setup()
    recordPaletteUsage({
      key: 'setting:general:network-proxy',
      kind: 'setting',
      id: 'general:network-proxy',
      title: '网络代理',
      subtitle: '设置',
    })
    renderPalette()

    await user.click(screen.getByRole('option', { name: /网络代理/ }))
    expect(useWorkspace.getState().paletteOpen).toBe(false)
    expect(useWorkspace.getState().settingsOpen).toBe(true)
    expect(useWorkspace.getState().settingsTab).toBe('general')
    expect(useWorkspace.getState().settingsHighlight?.settingId).toBe('general:network-proxy')
  })

  it('does not trigger askGlobalAI when pressing Enter while async article search is still pending (P1-2)', async () => {
    const user = userEvent.setup()
    mocks.articlesList.mockImplementation(() => new Promise(() => {}))
    renderPalette()

    const dialog = screen.getByRole('dialog', { name: '命令面板' })
    const tab = within(dialog).getByRole('tab', { name: '文章' })
    await user.click(tab)
    expect(tab).toHaveAttribute('aria-selected', 'true')
    await waitFor(() => expect(screen.getByRole('combobox')).toHaveFocus())
    const input = within(dialog).getByRole('combobox', { name: '搜索命令' })
    await user.type(input, '未完成搜索的私有关键词')
    await waitFor(() => expect(mocks.articlesList).toHaveBeenCalled())
    await user.keyboard('{Enter}')

    expect(useChatTarget.getState().pendingPrompt).toBeNull()
    expect(useWorkspace.getState().paletteOpen).toBe(true)
  })

  it('switches tab via prefix and respects command_palette_show_tabs=false', async () => {
    const user = userEvent.setup()
    renderPalette({ command_palette_show_tabs: false })

    expect(screen.queryByRole('tab', { name: '命令' })).not.toBeInTheDocument()
    const input = screen.getByRole('combobox', { name: '搜索命令' })
    await user.type(input, '>')
    expect(screen.getByRole('button', { name: '命令' })).toBeInTheDocument()
    await user.keyboard('{Backspace}')
    expect(screen.queryByRole('button', { name: '命令' })).not.toBeInTheDocument()
  })

  it('selects Skill chip instead of auto-sending prompt on Ctrl+Enter (P2-7)', async () => {
    const user = userEvent.setup()
    renderPalette()

    const dialog = screen.getByRole('dialog', { name: '命令面板' })
    const tab = within(dialog).getByRole('tab', { name: 'AI' })
    await user.click(tab)
    expect(tab).toHaveAttribute('aria-selected', 'true')
    await waitFor(() => expect(screen.getByRole('combobox')).toHaveFocus())
    const input = within(dialog).getByRole('combobox', { name: '搜索命令' })
    await user.type(input, 'weekly')

    await waitFor(() => {
      expect(screen.getByRole('option', { name: /weekly-highlight-review/ })).toBeInTheDocument()
    })

    fireEvent.keyDown(input, { key: 'Enter', ctrlKey: true })
    expect(useChatTarget.getState().pendingPrompt).toBeNull()
    expect(useChatTarget.getState().pendingSkill?.name).toBe('weekly-highlight-review')
  })

  it.each(['文章', '笔记'])('%s 仍显示占位结果时，回车和扩展快捷键均不执行旧项', async tab => {
    const articles = tab === '文章'
    const list = articles ? mocks.articlesList : mocks.highlightsList
    const items = [{ id: 'old', title: '旧结果', note: '旧结果', article_id: 'a' }]
    list.mockImplementation(({ search }) => {
      if (search === '新搜索') return new Promise(() => {})
      const page = { items: search ? items : [] }
      return Promise.resolve(articles ? page : { data: page })
    })
    renderPalette()
    await userEvent.click(screen.getByRole('tab', { name: tab }))
    const input = screen.getByRole('combobox')
    fireEvent.change(input, { target: { value: '旧结果' } })
    const old = await screen.findByRole('option', { name: /旧结果/ })
    expect(old.querySelector('mark')).toHaveTextContent('旧结果')
    fireEvent.pointerMove(old)
    fireEvent.change(input, { target: { value: '新搜索' } })
    await waitFor(() => expect(list.mock.calls.some(([q]) => q.search === '新搜索')).toBe(true))
    expect(old).toHaveAttribute('aria-selected', 'true')
    for (const modifier of [{}, { ctrlKey: true }, { metaKey: true }]) {
      fireEvent.keyDown(input, { key: 'Enter', ...modifier })
      expect(useWorkspace.getState().paletteOpen).toBe(true)
      expect(useChatTarget.getState().pendingPrompt).toBeNull()
    }
    expect(mocks.open).not.toHaveBeenCalled()
    expect(mocks.article).not.toHaveBeenCalled()
  })

  it.each(['pending', 'failed', 'missing'])('仅在任务列表确认不存在后移除历史：%s', async state => {
    if (state === 'pending') mocks.tasksList.mockImplementation(() => new Promise(() => {}))
    if (state === 'failed') mocks.tasksList.mockRejectedValue(new Error('busy'))
    recordPaletteUsage({ key: 'task:t', kind: 'task', id: 't', title: '历史任务' })
    renderPalette()
    const item = screen.getByRole('option', { name: /历史任务/ })
    await waitFor(() => expect(mocks.tasksList).toHaveBeenCalled())
    await userEvent.click(item)
    expect(getRecentPaletteEntries()).toHaveLength(state === 'missing' ? 0 : 1)
    expect(useChatTarget.getState().target).toBeNull()
  })

  it('已选择三项 Skill 时保留原有选择', () => {
    const full = ['a', 'b', 'c']
    expect(addChatSkill(full, 'd')).toEqual(['a', 'b', 'c'])
    expect(addChatSkill(['a'], 'a')).toEqual(['a'])
    expect(addChatSkill(['a'], 'b')).toEqual(['a', 'b'])
  })

  it('禁用 Skill 不能快捷加入，也不触发 AI 发送', async () => {
    mocks.skillsList.mockResolvedValue([{ name: 'disabled-skill', enabled: false }])
    renderPalette()
    await userEvent.click(screen.getByRole('tab', { name: 'AI' }))
    const option = await screen.findByRole('option', { name: /disabled-skill/ })
    fireEvent.pointerMove(option)
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Enter', metaKey: true })
    expect(useChatTarget.getState().pendingSkill).toBeNull()
    expect(useChatTarget.getState().pendingPrompt).toBeNull()
    expect(useWorkspace.getState().paletteOpen).toBe(true)
  })

  it('上一次还原请求晚返回时不覆盖新预览', async () => {
    let resolve!: (value: object) => void
    mocks.themeActiveCSS.mockReturnValueOnce(new Promise(done => { resolve = done }))
    renderPalette()
    const preview = async () => {
      await userEvent.click(screen.getByRole('option', { name: '切换主题…' }))
      fireEvent.pointerMove(await screen.findByRole('option', { name: /默认/ }))
      await waitFor(() => expect(mocks.applyCSS).toHaveBeenCalledWith('default', ''))
    }
    await preview()
    await userEvent.keyboard('{Escape}')
    expect(mocks.themeActiveCSS).toHaveBeenCalled()
    mocks.applyCSS.mockClear()
    await preview()
    await act(async () => resolve({ lightThemeId: 'old', darkThemeId: 'old' }))
    expect(mocks.applyCSS).toHaveBeenLastCalledWith('default', '')
  })

  it.each(['NotFound', 'TransportError'])('文章读取失败仅对明确不存在的记录清理历史：%s', async code => {
    mocks.article.mockRejectedValue(new APIError({ code, message: '读取失败', retryable: false }))
    recordPaletteUsage({ key: 'article:a', kind: 'article', id: 'a', title: '历史文章' })
    renderPalette()
    await userEvent.click(screen.getByRole('option', { name: /历史文章/ }))
    expect(mocks.article).toHaveBeenCalledWith('a')
    expect(getRecentPaletteEntries()).toHaveLength(code === 'NotFound' ? 0 : 1)
  })

  it('没有选中旧结果时仍可主动询问 AI', async () => {
    renderPalette()
    const input = screen.getByRole('combobox')
    fireEvent.change(input, { target: { value: '主动提问' } })
    fireEvent.keyDown(input, { key: 'Enter', ctrlKey: true })
    expect(useChatTarget.getState().pendingPrompt?.text).toBe('主动提问')
  })

  it('在 Portal 节点挂载平台标识且不在面板上残留 filter 内联样式', () => {
    renderPalette()
    const overlay = document.querySelector<HTMLElement>('.command-dialog-overlay')
    const dialog = document.querySelector<HTMLElement>('.command-dialog')
    expect(overlay).toHaveAttribute('data-platform')
    expect(dialog).toHaveAttribute('data-platform')
    expect(dialog?.style.filter ?? '').toBe('')
  })
})
