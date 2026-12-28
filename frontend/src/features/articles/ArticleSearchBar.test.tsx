import { describe, it, expect, beforeEach, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useWorkspace } from '@/stores/workspace'
import { preferencesFixture } from '@/test/fixtures'
import { ArticleSearchBar } from './ArticleSearchBar'
import { clearSearchHistory, extractPrimarySearchTerm, loadSearchHistory, pushSearchHistory, removeSearchHistory } from '@/lib/search-history'
import { requestReaderSearchJump } from '@/lib/reader-find'

vi.mock('@/features/categories/use-navigation', () => ({
  useNavigation: () => ({
    data: {
      categories: [{ id: 'cat-1', name: '科技' }],
      feeds: [{ id: 'feed-1', title: 'Flavio Copes' }],
    },
  }),
}))

function renderSearchBar(scopeTitle = '科技') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <TooltipProvider>
        <ArticleSearchBar scopeTitle={scopeTitle} />
      </TooltipProvider>
    </QueryClientProvider>,
  )
}

describe('search-history utilities', () => {
  beforeEach(() => {
    clearSearchHistory()
  })

  it('deduplicates, removes, and clears search history', () => {
    pushSearchHistory('AGI')
    pushSearchHistory('Claude Code')
    pushSearchHistory('agi')
    expect(loadSearchHistory()).toEqual(['agi', 'Claude Code'])
    removeSearchHistory('agi')
    expect(loadSearchHistory()).toEqual(['Claude Code'])
    clearSearchHistory()
    expect(loadSearchHistory()).toEqual([])
  })

  it('extracts primary search term while stripping operators', () => {
    expect(extractPrimarySearchTerm('-OpenAI "Claude Code"')).toBe('Claude Code')
    expect(extractPrimarySearchTerm('title:AGI -spam')).toBe('AGI')
    expect(extractPrimarySearchTerm('author:Flavio agent')).toBe('Flavio')
    expect(extractPrimarySearchTerm('-onlyneg')).toBe('')
  })

  it('respects search_jump_to_match preference when requesting pulse jump', () => {
    useWorkspace.setState({
      preferences: { ...preferencesFixture(), search_jump_to_match: false },
      readerFindRequest: null,
    })
    requestReaderSearchJump('art-1', 'title:"Claude Code"')
    expect(useWorkspace.getState().readerFindRequest).toBeNull()

    useWorkspace.setState({
      preferences: { ...preferencesFixture(), search_jump_to_match: true },
      readerFindRequest: null,
    })
    requestReaderSearchJump('art-1', 'title:"Claude Code" -OpenAI')
    expect(useWorkspace.getState().readerFindRequest).toMatchObject({
      articleID: 'art-1',
      query: 'Claude Code',
      mode: 'pulse',
    })
  })
})

describe('ArticleSearchBar', () => {
  beforeEach(() => {
    clearSearchHistory()
    useWorkspace.setState({
      preferences: { ...preferencesFixture(), selected_scope: 'category', selected_scope_id: 'cat-1' },
      search: '',
      searchOpen: true,
      searchScopeOverride: 'current',
      searchTimeRange: 'all',
      searchSourceFilter: null,
      readFilter: 'all',
      favoriteFilter: 'all',
      sort: 'relevance',
    })
  })

  it('separates clear input from close search and supports Escape sequence', () => {
    renderSearchBar('科技')
    const input = screen.getByRole('textbox')
    fireEvent.change(input, { target: { value: '智能体' } })
    expect(useWorkspace.getState().search).toBe('智能体')

    fireEvent.click(screen.getByRole('button', { name: '清空搜索词' }))
    expect(useWorkspace.getState().search).toBe('')
    expect(useWorkspace.getState().searchOpen).toBe(true)

    fireEvent.change(input, { target: { value: 'AGI' } })
    fireEvent.keyDown(input, { key: 'Escape' })
    expect(useWorkspace.getState().search).toBe('')
    expect(useWorkspace.getState().searchOpen).toBe(true)

    fireEvent.keyDown(input, { key: 'Escape' })
    expect(useWorkspace.getState().searchOpen).toBe(false)
  })

  it('expands sub-scope to all articles and toggles quick filters', () => {
    renderSearchBar('科技')
    const scopeBtn = screen.getByRole('button', { name: /仅当前：科技/ })
    fireEvent.click(scopeBtn)
    expect(useWorkspace.getState().searchScopeOverride).toBe('all')

    fireEvent.click(screen.getByRole('button', { name: '仅未读' }))
    expect(useWorkspace.getState().readFilter).toBe('unread')

    fireEvent.click(screen.getByRole('button', { name: '仅收藏' }))
    expect(useWorkspace.getState().favoriteFilter).toBe('favorites')

    fireEvent.click(screen.getByRole('button', { name: '重置筛选' }))
    expect(useWorkspace.getState().searchScopeOverride).toBe('current')
    expect(useWorkspace.getState().readFilter).toBe('all')
    expect(useWorkspace.getState().favoriteFilter).toBe('all')
  })

  it('shows recent search history on empty focus and applies item on click', () => {
    pushSearchHistory('Pocketdive')
    renderSearchBar('科技')
    const input = screen.getByRole('textbox')
    fireEvent.focus(input)
    const item = screen.getByRole('button', { name: 'Pocketdive' })
    fireEvent.click(item)
    expect(useWorkspace.getState().search).toBe('Pocketdive')
  })
})
