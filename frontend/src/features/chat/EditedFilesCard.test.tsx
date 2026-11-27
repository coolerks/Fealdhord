import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ChatMarkdown } from './ChatMarkdown'
import { EditedFilesCard, extractEditedFiles } from './EditedFilesCard'

describe('EditedFilesCard', () => {
  const sampleTools = [
    { name: 'write', status: 'completed', result: JSON.stringify({ path: '/repo/src/a.go', bytes: 10 }) },
    { name: 'edit', status: 'completed', result: JSON.stringify({ path: '/repo/src/a.go', replacements: 1 }) },
    { name: 'write', status: 'completed', result: JSON.stringify({ path: '/repo/src/b.ts', bytes: 20 }) },
    { name: 'edit', status: 'completed', result: JSON.stringify({ path: '/repo/src/c.py', replacements: 1 }) },
    { name: 'write', status: 'completed', result: JSON.stringify({ path: '/repo/docs/d.md', bytes: 30 }) },
    { name: 'read', status: 'completed', result: JSON.stringify({ path: '/repo/ignored.txt' }) },
    { name: 'write', status: 'failed', result: JSON.stringify({ path: '/repo/failed.txt' }) },
  ]

  it('deduplicates completed write/edit files and ignores read/failed tools', () => {
    const files = extractEditedFiles(sampleTools as never)
    expect(files.map(f => f.name)).toEqual(['a.go', 'b.ts', 'c.py', 'd.md'])
  })

  it('shows first 3 files by default, expands remaining, and opens file on click', async () => {
    const user = userEvent.setup()
    const onOpenFile = vi.fn()
    render(<EditedFilesCard tools={sampleTools as never} onOpenFile={onOpenFile} />)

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
