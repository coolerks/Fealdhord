import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { CommandPalette } from './CommandPalette'
import { useWorkspace } from '@/stores/workspace'
import { useChatTarget } from '@/features/chat/chat-scope'
import { clearRecentPaletteEntries, recordPaletteUsage } from '@/lib/command-history'
import { preferencesFixture } from '@/test/fixtures'

const mocks = vi.hoisted(() => ({
  navList: vi.fn(),
  articlesList: vi.fn(),
  highlightsList: vi.fn(),
  chatList: vi.fn(),
  tasksList: vi.fn(),
  skillsList: vi.fn(),
  themesList: vi.fn(),
  themeGet: vi.fn(),
  themeActiveCSS: vi.fn(),
}))

vi.mock('@/lib/navigation-api', () => ({
  navigationQueryKey: ['navigation'],
  navigationAPI: { list: mocks.navList },
}))

vi.mock('@/lib/library-api', () => ({
  libraryAPI: {
    list: mocks.articlesList,
    article: vi.fn(),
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
  applyActiveThemeCSS: vi.fn(),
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
    await user.click(within(dialog).getByRole('tab', { name: '文章' }))
    const input = within(dialog).getByRole('combobox', { name: '搜索命令' })
    await user.type(input, '未完成搜索的私有关键词')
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
    await user.click(within(dialog).getByRole('tab', { name: 'AI' }))
    const input = within(dialog).getByRole('combobox', { name: '搜索命令' })
    await user.type(input, 'weekly')

    await waitFor(() => {
      expect(screen.getByRole('option', { name: /weekly-highlight-review/ })).toBeInTheDocument()
    })

    fireEvent.keyDown(input, { key: 'Enter', ctrlKey: true })
    expect(useChatTarget.getState().pendingPrompt).toBeNull()
    expect(useChatTarget.getState().pendingSkill?.name).toBe('weekly-highlight-review')
  })
})
