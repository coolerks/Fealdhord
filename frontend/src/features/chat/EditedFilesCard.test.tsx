import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { ReplyToolStep } from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/models'
import { ChatMarkdown } from './ChatMarkdown'
import { EditedFilesCard, extractEditedFiles } from './EditedFilesCard'

describe('EditedFilesCard', () => {
  const sampleTools: ReplyToolStep[] = [
    { name: 'write', status: 'completed', filePath: '/repo/src/a.go' },
    { name: 'edit', status: 'completed', filePath: '/repo/src/a.go' },
    { name: 'write', status: 'completed', filePath: '/repo/src/b.ts' },
    { name: 'edit', status: 'completed', filePath: '/repo/src/c.py' },
    { name: 'write', status: 'completed', filePath: '/repo/docs/d.md' },
    { name: 'read', status: 'completed', filePath: '/repo/ignored.txt' },
    { name: 'write', status: 'failed', filePath: '/repo/failed.txt' },
    { name: 'edit', status: 'completed', result: '{"path":"/repo/unverified.txt"}' },
  ]

  it('deduplicates completed write/edit files and ignores read/failed tools', () => {
    const files = extractEditedFiles(sampleTools)
    expect(files.map(f => f.name)).toEqual(['a.go', 'b.ts', 'c.py', 'd.md'])
  })

  it('shows first 3 files by default, expands remaining, and opens file on click', async () => {
    const user = userEvent.setup()
    const onOpenFile = vi.fn()
    render(<EditedFilesCard tools={sampleTools} onOpenFile={onOpenFile} />)

    expect(screen.getByText('已编辑 4 个文件')).toBeInTheDocument()
    expect(screen.getByText('a.go')).toBeInTheDocument()
    expect(screen.getByText('b.ts')).toBeInTheDocument()
    expect(screen.getByText('c.py')).toBeInTheDocument()
    expect(screen.queryByText('d.md')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /展开全部 4 个文件/ }))
    expect(screen.getByText('d.md')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /d\.md/ }))
    expect(onOpenFile).toHaveBeenCalledWith('/repo/docs/d.md')
  })

  it('renders Material file icon before local file links in ChatMarkdown and triggers handler', async () => {
    const user = userEvent.setup()
    const onOpenFileLink = vi.fn()
    render(
      <ChatMarkdown
        text="查看 [groups.go](file:///repo/internal/chat/groups.go#L10-L20)"
        streaming={false}
        onOpenFileLink={onOpenFileLink}
      />,
    )

    const link = screen.getByRole('link', { name: 'groups.go' })
    const icon = link.querySelector('img')
    expect(icon).toHaveAttribute('src', '/material-icons/go.svg')

    await user.click(link)
    expect(onOpenFileLink).toHaveBeenCalledWith('file:///repo/internal/chat/groups.go#L10-L20')
  })
})
