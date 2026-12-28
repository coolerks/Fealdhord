import { choose } from '@/i18n'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi, beforeEach } from 'vitest'

const mockApi = vi.hoisted(() => ({
  WorkspaceInfo: vi.fn(),
  ListWorkspaceDir: vi.fn(),
  ReadWorkspaceFile: vi.fn(),
  RevealWorkspacePath: vi.fn(),
  OpenWorkspacePath: vi.fn(),
  SaveWorkspaceFileAs: vi.fn(),
  WatchWorkspaceDir: vi.fn(),
  UnwatchWorkspaceDir: vi.fn(),
  ClearWorkspaceWatches: vi.fn(),
}))

type WorkspaceListener = (event: {
  data: { conversationId: string; rootIndex: number; relPath?: string; path: string; kind: 'dir' | 'file' }
}) => void

const mockEvents = vi.hoisted(() => ({
  On: vi.fn<(name: string, listener: WorkspaceListener) => () => void>(() => () => {}),
}))

vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/chat/api', () => mockApi)
vi.mock('@wailsio/runtime', async importOriginal => {
  const actual = await importOriginal<typeof import('@wailsio/runtime')>()
  return {
    ...actual,
    Events: { ...actual.Events, On: mockEvents.On },
  }
})

import type { WorkspaceDirPage } from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/models'
import { ChatWorkspacePanel } from './ChatWorkspacePanel'

function directoryPage(names: string[], total = names.length, hasMore = false): WorkspaceDirPage {
  return {
    rootIndex: 0,
    relPath: '',
    exists: true,
    entries: names.map(name => ({
      name,
      relPath: name,
      path: '/tmp/project/' + name,
      isDir: false,
      size: 1,
      modTime: 1,
    })),
    total,
    hasMore,
  }
}

function pendingPage() {
  let resolve!: (page: WorkspaceDirPage) => void
  const promise = new Promise<WorkspaceDirPage>(done => { resolve = done })
  return { promise, resolve }
}

function emitWorkspaceChange(data: Parameters<WorkspaceListener>[0]['data']) {
  const listener = mockEvents.On.mock.lastCall?.[1]
  expect(listener).toBeDefined()
  act(() => listener?.({ data }))
}

const panelProps = {
  conversationId: 'conv-1',
  open: true,
  previewTarget: null,
  codeTheme: 'app',
  refreshSignal: 0,
  onOpenPreview: vi.fn(),
  onClearPreview: vi.fn(),
  onClose: vi.fn(),
}

describe('ChatWorkspacePanel', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockApi.WatchWorkspaceDir.mockResolvedValue(undefined)
    mockApi.UnwatchWorkspaceDir.mockResolvedValue(undefined)
    mockApi.ClearWorkspaceWatches.mockResolvedValue(undefined)
    mockApi.WorkspaceInfo.mockResolvedValue({
      conversationId: 'conv-1',
      isGroup: true,
      roots: [{ index: 0, name: 'project', path: '/tmp/project', exists: true }],
    })
    mockApi.ListWorkspaceDir.mockImplementation((_cid: string, _idx: number, rel: string) => {
      if (rel === '') {
        return Promise.resolve({
          rootIndex: 0,
          relPath: '',
          exists: true,
          entries: [
            { name: 'src', relPath: 'src', path: '/tmp/project/src', isDir: true, size: 0, modTime: 1 },
            { name: 'README.md', relPath: 'README.md', path: '/tmp/project/README.md', isDir: false, size: 12, modTime: 1 },
          ],
          total: 2,
          hasMore: false,
        })
      }
      return Promise.resolve({
        rootIndex: 0,
        relPath: 'src',
        exists: true,
        entries: [
          { name: 'main.go', relPath: 'src/main.go', path: '/tmp/project/src/main.go', isDir: false, size: 20, modTime: 1 },
        ],
        total: 1,
        hasMore: false,
      })
    })
    mockApi.ReadWorkspaceFile.mockResolvedValue({
      name: 'main.go',
      path: '/tmp/project/src/main.go',
      relPath: 'src/main.go',
      kind: 'code',
      size: 20,
      modTime: 1,
      content: 'package main\nfunc main() {}',
      language: 'go',
    })
  })

  it('切换语言时更新已显示的错误且不重读工作区', async () => {
    mockApi.WorkspaceInfo.mockRejectedValueOnce(new Error('unavailable'))
    render(<ChatWorkspacePanel {...panelProps} />)
    expect(await screen.findByText('无法读取工作区信息')).toBeInTheDocument()
    try {
      act(() => choose('en'))
      expect(await screen.findByText('Couldn’t load workspace information')).toBeInTheDocument()
      expect(mockApi.WorkspaceInfo).toHaveBeenCalledTimes(1)
    } finally {
      act(() => choose('zh-Hans'))
    }
  })

  it('lazy loads nested folders on expand and opens file preview on click', async () => {
    const user = userEvent.setup()
    const onOpenPreview = vi.fn()

    render(
      <ChatWorkspacePanel
        conversationId="conv-1"
        open
        previewTarget={null}
        codeTheme="app"
        refreshSignal={0}
        onOpenPreview={onOpenPreview}
        onClearPreview={vi.fn()}
        onClose={vi.fn()}
      />,
    )

    expect(await screen.findByText('README.md')).toBeInTheDocument()
    expect(screen.queryByText('main.go')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'src' }))
    expect(await screen.findByText('main.go')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'main.go' }))
    expect(onOpenPreview).toHaveBeenCalledWith({ path: '/tmp/project/src/main.go' })
  })

  it('renders code preview with line numbers when previewTarget is set', async () => {
    render(
      <ChatWorkspacePanel
        conversationId="conv-1"
        open
        previewTarget={{ path: '/tmp/project/src/main.go', startLine: 2, endLine: 2 }}
        codeTheme="app"
        refreshSignal={0}
        onOpenPreview={vi.fn()}
        onClearPreview={vi.fn()}
        onClose={vi.fn()}
      />,
    )

    await waitFor(() => expect(mockApi.ReadWorkspaceFile).toHaveBeenCalledWith('conv-1', '/tmp/project/src/main.go'))
    const rows = await screen.findAllByRole('row')
    expect(rows[0]).toHaveTextContent('package main')
    expect(rows[1]).toHaveTextContent('func main() {}')
    expect(rows[1]).toHaveAttribute('data-highlighted-line', 'true')
  })
  it('refreshes a preview after coalesced directory changes and direct writes', async () => {
    render(<ChatWorkspacePanel {...panelProps} previewTarget={{ path: '/tmp/project/src/main.go' }} />)
    expect(await screen.findByText('func main() {}')).toBeInTheDocument()

    const previous = await mockApi.ReadWorkspaceFile.mock.results[0].value
    mockApi.ReadWorkspaceFile.mockResolvedValue({ ...previous, content: 'package main\n// saved by rename' })
    emitWorkspaceChange({ conversationId: 'conv-1', rootIndex: 0, path: '/tmp/project', kind: 'dir' })
    expect(await screen.findByText('// saved by rename')).toBeInTheDocument()

    mockApi.ReadWorkspaceFile.mockResolvedValue({ ...previous, content: 'package main\n// written in place' })
    emitWorkspaceChange({ conversationId: 'conv-1', rootIndex: 0, path: '/tmp/project-other', kind: 'dir' })
    expect(mockApi.ReadWorkspaceFile).toHaveBeenCalledTimes(2)
    emitWorkspaceChange({ conversationId: 'conv-1', rootIndex: 0, path: '/tmp/project/src/main.go', kind: 'file' })
    expect(await screen.findByText('// written in place')).toBeInTheDocument()
  })

  it('requests a page once and discards it when a refresh supersedes it', async () => {
    const user = userEvent.setup()
    const oldPage = pendingPage()
    const pendingRefresh = pendingPage()
    mockApi.ListWorkspaceDir
      .mockResolvedValueOnce(directoryPage(['first.txt'], 3, true))
      .mockReturnValueOnce(oldPage.promise)
      .mockReturnValueOnce(pendingRefresh.promise)
    render(<ChatWorkspacePanel {...panelProps} />)
    const loadMore = await screen.findByRole('button', { name: /加载更多/ })
    act(() => {
      fireEvent.click(loadMore)
      fireEvent.click(loadMore)
    })
    expect(mockApi.ListWorkspaceDir.mock.calls.map(call => call[3])).toEqual([0, 1])
    expect(loadMore).toBeDisabled()

    await user.click(screen.getByRole('button', { name: '刷新文件列表' }))
    expect(mockApi.ListWorkspaceDir.mock.calls.map(call => call[3])).toEqual([0, 1, 0])

    await act(async () => oldPage.resolve(directoryPage(['stale.txt'], 3, true)))
    expect(screen.queryByText('stale.txt')).toBeNull()
    expect(loadMore).toBeDisabled()

    await act(async () => pendingRefresh.resolve(directoryPage(['new.txt'], 1)))
    expect(screen.getByText('new.txt')).toBeInTheDocument()
    expect(screen.queryByText('stale.txt')).toBeNull()
    expect(screen.queryByRole('button', { name: /加载更多/ })).toBeNull()
  })

  it('deduplicates overlapping pages while advancing the server offset', async () => {
    const user = userEvent.setup()
    mockApi.ListWorkspaceDir
      .mockResolvedValueOnce(directoryPage(['first.txt'], 4, true))
      .mockResolvedValueOnce(directoryPage(['first.txt', 'second.txt'], 4, true))
      .mockResolvedValueOnce(directoryPage(['last.txt'], 4))
    render(<ChatWorkspacePanel {...panelProps} />)

    await user.click(await screen.findByRole('button', { name: /加载更多/ }))
    expect(await screen.findByText('second.txt')).toBeInTheDocument()
    expect(screen.getAllByText('first.txt')).toHaveLength(1)
    await user.click(screen.getByRole('button', { name: '加载更多（剩余 1 项）' }))
    expect(await screen.findByText('last.txt')).toBeInTheDocument()
    expect(mockApi.ListWorkspaceDir.mock.calls.map(call => call[3])).toEqual([0, 1, 3])
  })

  it('allows retrying a failed page at the same offset', async () => {
    const user = userEvent.setup()
    mockApi.ListWorkspaceDir
      .mockResolvedValueOnce(directoryPage(['first.txt'], 2, true))
      .mockRejectedValueOnce(new Error('directory changed'))
      .mockResolvedValueOnce(directoryPage(['last.txt'], 2))
    render(<ChatWorkspacePanel {...panelProps} />)
    const loadMore = await screen.findByRole('button', { name: /加载更多/ })
    await user.click(loadMore)
    await waitFor(() => expect(loadMore).toBeEnabled())
    expect(screen.getByText('first.txt')).toBeInTheDocument()
    await user.click(loadMore)
    expect(await screen.findByText('last.txt')).toBeInTheDocument()
    expect(mockApi.ListWorkspaceDir.mock.calls.map(call => call[3])).toEqual([0, 1, 1])
  })

  it('ignores a page from a conversation that has since been replaced', async () => {
    const firstConversationPage = pendingPage()
    mockApi.ListWorkspaceDir
      .mockReturnValueOnce(firstConversationPage.promise)
      .mockResolvedValueOnce(directoryPage(['current.txt']))
    const { rerender } = render(<ChatWorkspacePanel {...panelProps} />)
    await waitFor(() => expect(mockApi.ListWorkspaceDir).toHaveBeenCalledWith('conv-1', 0, '', 0, 500))

    rerender(<ChatWorkspacePanel {...panelProps} conversationId="conv-2" />)
    expect(await screen.findByText('current.txt')).toBeInTheDocument()
    await act(async () => firstConversationPage.resolve(directoryPage(['previous.txt'])))
    expect(screen.getByText('current.txt')).toBeInTheDocument()
    expect(screen.queryByText('previous.txt')).toBeNull()
  })
})
