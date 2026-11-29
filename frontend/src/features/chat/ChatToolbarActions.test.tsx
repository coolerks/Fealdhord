import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ChatToolbarActions } from './ChatToolbarActions'

describe('ChatToolbarActions', () => {
  it('renders pinned actions inline and puts overflow actions in More menu', async () => {
    const user = userEvent.setup()
    const onAction = vi.fn()

    render(
      <TooltipProvider>
        <ChatToolbarActions
          pinned={['files']}
          hasConversation
          filesPanelOpen={false}
          busy={false}
          onAction={onAction}
        />
      </TooltipProvider>,
    )

    expect(screen.getByRole('button', { name: '工作区文件' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '打开工作目录' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '重命名会话' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '工作区文件' }))
    expect(onAction).toHaveBeenCalledWith('files')

    await user.click(screen.getByRole('button', { name: '更多会话操作' }))
    expect(await screen.findByRole('menuitem', { name: '打开工作目录' })).toBeInTheDocument()
    await user.click(screen.getByRole('menuitem', { name: '重命名会话' }))
    expect(onAction).toHaveBeenCalledWith('rename')
  })

  it('hides conversation-only actions when no active conversation', () => {
    render(
      <TooltipProvider>
        <ChatToolbarActions
          pinned={['files', 'open-folder', 'new-chat']}
          hasConversation={false}
          filesPanelOpen={false}
          busy={false}
          onAction={vi.fn()}
        />
      </TooltipProvider>,
    )

    expect(screen.queryByRole('button', { name: '工作区文件' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '新对话' })).toBeInTheDocument()
  })
})
