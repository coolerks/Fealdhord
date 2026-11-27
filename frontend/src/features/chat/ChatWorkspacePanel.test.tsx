import { render, screen, waitFor } from '@testing-library/react'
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

vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/chat/api', () => mockApi)
vi.mock('@wailsio/runtime', async importOriginal => {
  const actual = await importOriginal<typeof import('@wailsio/runtime')>()
  return {
    ...actual,
    Events: { ...actual.Events, On: vi.fn(() => () => {}) },
  }
})

import { ChatWorkspacePanel } from './ChatWorkspacePanel'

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
    expect(await screen.findByText('package main')).toBeInTheDocument()
    expect(screen.getByText('func main() {}')).toBeInTheDocument()
  })
})
