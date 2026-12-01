import { act, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { preferencesFixture } from '@/test/fixtures'
import { useWorkspace } from '@/stores/workspace'
import { TooltipProvider } from '@/components/ui/tooltip'
import { SelectionToolbar } from '@/components/SelectionToolbar'
import { ReaderToolbarActions } from '@/features/reader/ReaderToolbarActions'
import {
  closeInlineChat,
  contextKey,
  markConversationRunning,
  openChat,
  registerContextConversations,
  useChatTarget,
} from './chat-scope'

vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/chat/api', () => ({
  ListContextConversations: vi.fn().mockResolvedValue([]),
  CreateWithContext: vi.fn(),
  ActiveConversationIDs: vi.fn().mockResolvedValue([]),
  List: vi.fn().mockResolvedValue([]),
  Messages: vi.fn().mockResolvedValue([]),
  Send: vi.fn().mockResolvedValue(undefined),
  Cancel: vi.fn().mockResolvedValue(undefined),
  Branch: vi.fn(),
  Groups: vi.fn().mockResolvedValue([]),
}))

vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/aiconfig/api', () => ({
  List: vi.fn().mockResolvedValue({ providers: [], models: [], assignments: [] }),
}))

describe('inline chat status and selection toolbar', () => {
  beforeEach(() => {
    if (typeof document.elementFromPoint !== 'function') {
      document.elementFromPoint = vi.fn(() => null)
    }
    useWorkspace.setState({ preferences: preferencesFixture(), revision: 1 })
    useChatTarget.setState({
      target: null,
      pendingPrompt: null,
      inlineOpen: false,
      inlineContext: null,
      pendingQuote: null,
      chatFindRequest: null,
      readerGalleryOpen: false,
      runningConversations: {},
      conversationContextMap: {},
      contextConversationMap: {},
      completedContexts: {},
    })
  })

  it('tracks collapsed running and done status on AI trigger and overflow More button', () => {
    const key = contextKey('article', 'art-1')
    registerContextConversations(key, ['conv-1'])

    // 收起态开始运行 -> running
    act(() => {
      markConversationRunning('conv-1', true, key)
    })

    const client = new QueryClient()
    const { rerender } = render(
      <QueryClientProvider client={client}>
        <TooltipProvider>
          <ReaderToolbarActions
            articleID="art-1"
            pinned={['refresh', 'favorite', 'ai']}
            view="reader"
            isFavorite={false}
            isRead={false}
            extracting={false}
            hasOriginal={true}
            aiStatus="running"
            onViewChange={() => {}}
            onRefresh={() => {}}
            onFavorite={() => {}}
            onRead={() => {}}
            onOriginal={() => {}}
            readSelection={() => ''}
            onAI={() => {}}
          />
        </TooltipProvider>
      </QueryClientProvider>,
    )

    const aiButton = screen.getByRole('button', { name: 'AI 助手' })
    expect(aiButton).toHaveAttribute('data-ai-status', 'running')

    // 当 AI 按钮收起到「更多」菜单时，彩虹流光与状态点转移到「更多」按钮
    rerender(
      <QueryClientProvider client={client}>
        <TooltipProvider>
          <ReaderToolbarActions
            articleID="art-1"
            pinned={['refresh', 'favorite']}
            view="reader"
            isFavorite={false}
            isRead={false}
            extracting={false}
            hasOriginal={true}
            aiStatus="done"
            onViewChange={() => {}}
            onRefresh={() => {}}
            onFavorite={() => {}}
            onRead={() => {}}
            onOriginal={() => {}}
            readSelection={() => ''}
            onAI={() => {}}
          />
        </TooltipProvider>
      </QueryClientProvider>,
    )
    const moreButton = screen.getByRole('button', { name: '更多' })
    expect(moreButton).toHaveAttribute('data-ai-status', 'done')

    // 后台完成后记录 completedContexts，打开面板时自动清除
    act(() => {
      markConversationRunning('conv-1', false, key)
    })
    expect(useChatTarget.getState().completedContexts[key]).toBe(true)

    act(() => {
      openChat({ kind: 'article', id: 'art-1', label: '测试文章' })
    })
    expect(useChatTarget.getState().inlineOpen).toBe(true)
    expect(useChatTarget.getState().completedContexts[key]).toBeUndefined()

    act(() => {
      closeInlineChat()
    })
    expect(useChatTarget.getState().inlineOpen).toBe(false)
  })

  it('respects selection_toolbar_enabled setting and hides on contextmenu', async () => {
    const { container } = render(
      <div>
        <aside className="reader-pane" data-article-id="art-42">
          <div className="reader-content">
            <h1>测试标题</h1>
            <p id="sel-text">构建强大的本地 AI 助手体验</p>
          </div>
        </aside>
        <SelectionToolbar />
      </div>,
    )

    const p = container.querySelector('#sel-text')!
    const textNode = p.firstChild!
    const range = document.createRange()
    range.setStart(textNode, 0)
    range.setEnd(textNode, 6)
    range.getBoundingClientRect = () => ({ left: 100, top: 100, right: 200, bottom: 120, width: 100, height: 20, x: 100, y: 100, toJSON: () => ({}) })
    range.getClientRects = () => [range.getBoundingClientRect()] as unknown as DOMRectList

    const sel = window.getSelection()!
    sel.removeAllRanges()
    sel.addRange(range)

    // 开启设置时弹出划词悬浮栏
    await act(async () => {
      fireEvent.mouseUp(p, { button: 0 })
      await new Promise(resolve => requestAnimationFrame(resolve))
    })
    expect(screen.getByRole('toolbar', { name: '选中文本快捷操作' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '询问 AI' })).toBeInTheDocument()

    // 右键时立即隐藏悬浮工具栏
    act(() => {
      fireEvent.contextMenu(p)
    })
    expect(screen.queryByRole('toolbar', { name: '选中文本快捷操作' })).not.toBeInTheDocument()

    // 在设置中关闭划词悬浮工具栏后，划词不再弹出
    act(() => {
      useWorkspace.setState({ preferences: preferencesFixture({ selection_toolbar_enabled: false }) })
    })
    await act(async () => {
      fireEvent.mouseUp(p, { button: 0 })
      await new Promise(resolve => requestAnimationFrame(resolve))
    })
    expect(screen.queryByRole('toolbar', { name: '选中文本快捷操作' })).not.toBeInTheDocument()
  })
})
