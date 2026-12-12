import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { articleFixtures, preferencesFixture } from '@/test/fixtures'
import { libraryAPI } from '@/lib/library-api'
import { articleDetailCacheKey } from '@/lib/library-query'
import { useWorkspace } from '@/stores/workspace'
import { TooltipProvider } from '@/components/ui/tooltip'
import { SelectionToolbar } from '@/components/SelectionToolbar'
import { ReaderToolbarActions } from '@/features/reader/ReaderToolbarActions'
import { FealdhordChatUpdate } from '../../../bindings/events'
import type { UpdateEvent } from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/models'
import { InlineChatPanel } from './InlineChatPanel'
import { GlobalChat } from './ChatDialog'
import { useChatQueue } from './chat-queue'
import { useChatActivityTracker } from './useChatActivityTracker'
import {
  closeInlineChat,
  contextKey,
  markConversationRunning,
  openChat,
  askOverviewAI,
  registerContextConversations,
  requestChatFind,
  useChatTarget,
} from './chat-scope'

const chatAPI = vi.hoisted(() => ({
  ListContextConversations: vi.fn().mockResolvedValue([]),
  CreateWithContext: vi.fn(),
  ActiveConversationIDs: vi.fn().mockResolvedValue([]),
  List: vi.fn().mockResolvedValue([]),
  Messages: vi.fn().mockResolvedValue([]),
  Send: vi.fn().mockResolvedValue(undefined),
  Steer: vi.fn().mockResolvedValue(undefined),
  Cancel: vi.fn().mockResolvedValue(undefined),
  SetRunApprovalMode: vi.fn().mockResolvedValue(undefined),
  Branch: vi.fn(),
  Groups: vi.fn().mockResolvedValue([]),
  ContextStatus: vi.fn().mockResolvedValue({
    budget: { context: 32768, inputLimit: 24064, outputReserve: 8192, estimated: true },
    history: 0, used: 0, contextAfter: 0, summary: '', pins: [], lastInput: 0, autoCompact: false, lastModel: '',
  }),
}))
vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/chat/api', () => chatAPI)
vi.mock('./ScheduledTasks', () => ({
  ScheduledTasks: ({ onOpenConversation }: { onOpenConversation: (conversation: unknown, task: unknown) => void }) => (
    <button onClick={() => onOpenConversation({ id: 'scheduled-conversation', title: '定时简报' }, { id: 'task-1' })}>
      查看定时会话
    </button>
  ),
}))

const listModels = vi.hoisted(() => vi.fn())
vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/aiconfig/api', () => ({
  List: listModels,
}))

const articleContext = { kind: 'article', id: 'art-42', label: '测试文章' } as const
const conversationID = 'linked-conversation'
const runningReply = { id: 'reply', role: 'assistant', text: '', status: 'running', modelName: '模型', errorCode: '', createdAt: 0 }
const finishedReply = { ...runningReply, text: '已完成回复', status: 'complete' }
const generatedReply = (program: string) => ({ ...finishedReply, text: ['```openui', program, '```'].join('\n') })

function ChatPanelHarness() {
  useChatActivityTracker()
  return <TooltipProvider><InlineChatPanel containerRef={{ current: null }} motionMode="off" /></TooltipProvider>
}

function openPanel(selection?: string) {
  openChat({ ...articleContext, selection })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}><ChatPanelHarness /></QueryClientProvider>)
}

function openGlobalChat() {
  openChat({ kind: 'global', id: '', label: 'AI 助手' })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><TooltipProvider>
    <GlobalChat sidebar={null} collapsed theme="app" motionMode="off" onReady={vi.fn()} suspended={false} />
  </TooltipProvider></QueryClientProvider>)
  return client
}

function finishReply() {
  chatAPI.Messages.mockResolvedValue([finishedReply])
  const runtime: { dispatchWailsEvent: (event: { name: string; data: UpdateEvent }) => void } = Reflect.get(window, '_wails')
  const event = { name: FealdhordChatUpdate, data: { conversationId: conversationID, messageId: runningReply.id, offset: 0, delta: '', done: true } }
  act(() => {
    runtime.dispatchWailsEvent(event)
    runtime.dispatchWailsEvent(event)
  })
}

async function submitToPanel(action: string, text = '解释这段话') {
  const button = await screen.findByRole('button', { name: action })
  fireEvent.change(screen.getByRole('textbox', { name: '消息' }), { target: { value: text } })
  await waitFor(() => expect(button).toBeEnabled())
  fireEvent.click(button)
}

describe('inline chat status and selection toolbar', () => {
  beforeEach(() => {
    if (typeof document.elementFromPoint !== 'function') {
      document.elementFromPoint = vi.fn(() => null)
    }
    useWorkspace.setState({ preferences: preferencesFixture(), revision: 1 })
    useChatQueue.setState({ queues: {} })
    chatAPI.ListContextConversations.mockResolvedValue([{ id: conversationID, title: '文章会话' }])
    chatAPI.List.mockResolvedValue([])
    chatAPI.Messages.mockReset().mockResolvedValue([runningReply])
    chatAPI.Send.mockReset().mockResolvedValue(undefined)
    chatAPI.Steer.mockReset().mockResolvedValue(undefined)
    listModels.mockResolvedValue({
      providers: [{ id: 'provider', name: '本地服务', enabled: true }],
      models: [{ id: 'model', providerId: 'provider', name: 'model', displayName: '模型', enabled: true }],
      assignments: [],
    })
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

  it('概览追问在匹配的内嵌会话发送一次，并携带简报引用', async () => {
    chatAPI.CreateWithContext.mockResolvedValueOnce({ id: 'overview-chat', title: '追问' })
    openPanel()
    act(() => askOverviewAI(articleContext, '有什么变化？', '本期简报与引用'))
    await waitFor(() => expect(chatAPI.Send).toHaveBeenCalledWith(expect.objectContaining({
      conversationId: 'overview-chat', text: '有什么变化？', selection: '本期简报与引用',
    })))
    expect(chatAPI.Send).toHaveBeenCalledTimes(1)
    expect(useChatTarget.getState().pendingPrompt).toBeNull()
  })

  it.each(['立即发送', '引导', '排队'])('生成式回发（%s）独立于编辑中的草稿、图片和引用', async mode => {
    const active = mode !== '立即发送'
    useWorkspace.setState({ preferences: preferencesFixture({ chat_busy_send_mode: mode === '引导' ? 'steer' : 'queue' }) })
    listModels.mockResolvedValue({
      providers: [{ id: 'provider', enabled: true }],
      models: [{ id: 'model', providerId: 'provider', name: 'model', enabled: true, metadata: { modalities: ['image'] } }],
      assignments: [],
    })
    const reply = generatedReply('root = Stack([Button("查看摘要", @ToAssistant("请给我摘要"))])')
    chatAPI.Messages.mockResolvedValue(active ? [reply, { ...runningReply, id: 'next-reply' }] : [reply])
    openPanel('下条消息的引用')
    const composer = await screen.findByRole('textbox', { name: '消息' })
    await screen.findByRole('button', { name: '移除引用' })
    fireEvent.change(composer, { target: { value: '下条消息草稿' } })
    const image = new File(['fixture'], 'draft-image.png', { type: 'image/png' })
    fireEvent.paste(composer, { clipboardData: { getData: () => '', items: [{ kind: 'file', type: image.type, getAsFile: () => image }] } })
    await screen.findByRole('button', { name: '移除 draft-image.png' })
    fireEvent.click(await screen.findByRole('button', { name: '查看摘要' }, { timeout: 4000 }))
    if (mode === '引导') {
      await waitFor(() => expect(chatAPI.Steer).toHaveBeenCalledExactlyOnceWith({ conversationId: conversationID, text: '请给我摘要', fromOpenUI: true }))
    } else {
      if (mode === '排队') {
        expect(await screen.findByRole('region', { name: '待发送队列' })).toHaveTextContent('请给我摘要')
        expect(chatAPI.Send).not.toHaveBeenCalled()
        finishReply()
      }
      await waitFor(() => expect(chatAPI.Send).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
        conversationId: conversationID, text: '请给我摘要', fromOpenUI: true, selection: '',
      })))
      expect(chatAPI.Send.mock.calls[0][0].attachments ?? []).toEqual([])
      expect(chatAPI.Send.mock.calls[0][0].skills ?? []).toEqual([])
    }
    expect(composer).toHaveValue('下条消息草稿')
    expect(screen.getByRole('button', { name: '移除引用' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '移除 draft-image.png' })).toBeInTheDocument()
  })

  it('定时会话禁用生成式回发，保留本地表单交互', async () => {
    chatAPI.Messages.mockResolvedValue([generatedReply('root = Stack([Form("f", [TextInput("topic", "主题")]), Button("继续查看")])')])
    openGlobalChat()
    fireEvent.click(await screen.findByRole('button', { name: '定时任务' }))
    fireEvent.click(await screen.findByRole('button', { name: '查看定时会话' }))
    expect(await screen.findByRole('button', { name: '继续查看' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '提交' })).toBeDisabled()
    expect(screen.getByRole('textbox', { name: '主题' })).toBeEnabled()
    expect(chatAPI.Send).not.toHaveBeenCalled()
    expect(chatAPI.Steer).not.toHaveBeenCalled()
  })

  it('全局对话运行中可更新当前回复的审批方式', async () => {
    chatAPI.List.mockResolvedValue([{ id: conversationID, title: '运行中会话' }])
    chatAPI.Messages.mockResolvedValue([runningReply])
    openGlobalChat()
    const approval = await screen.findByRole('button', { name: '审批方式' })
    expect(approval).toBeEnabled()
    await userEvent.click(approval)
    await userEvent.click(await screen.findByRole('option', { name: '自定义权限' }))
    await waitFor(() => expect(chatAPI.SetRunApprovalMode).toHaveBeenCalledWith(conversationID, runningReply.id, 'custom'))
    expect(chatAPI.Cancel).not.toHaveBeenCalled()
  })

  it('从全局对话打开未缓存文章并退出 AI 工作区', async () => {
    const article = articleFixtures(1)[0]
    const lookup = vi.spyOn(libraryAPI, 'article').mockResolvedValue(article)
    try {
      chatAPI.List.mockResolvedValue([{ id: conversationID, title: '阅读会话' }])
      chatAPI.Messages.mockResolvedValue([generatedReply(`root = Stack([ArticleCard("打开旧文章", "${article.id}")])`)])
      const client = openGlobalChat()
      fireEvent.click(await screen.findByRole('button', { name: '打开旧文章' }))
      await waitFor(() => expect(useChatTarget.getState().target).toBeNull())
      expect(lookup).toHaveBeenCalledExactlyOnceWith(article.id)
      expect(client.getQueryData(articleDetailCacheKey(article.id))).toEqual(article)
      expect(useWorkspace.getState().preferences).toMatchObject({ selected_article_id: article.id, reader_open: true })
    } finally {
      lookup.mockRestore()
    }
  })

  it('从全局对话打开订阅后返回阅读工作区', async () => {
    chatAPI.List.mockResolvedValue([{ id: conversationID, title: '阅读会话' }])
    chatAPI.Messages.mockResolvedValue([generatedReply('root = Stack([FeedCard("示例订阅", "feed-42")])')])
    openGlobalChat()
    fireEvent.click(await screen.findByRole('button', { name: '示例订阅' }))
    expect(useChatTarget.getState().target).toBeNull()
    expect(useWorkspace.getState().preferences).toMatchObject({ selected_scope: 'feed', selected_scope_id: 'feed-42' })
  })

  it('关闭查找或收起面板后，重新打开文章 AI 时只响应新的查找请求', async () => {
    openPanel()
    await screen.findByRole('textbox', { name: '消息' })
    act(() => requestChatFind('global'))
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
    act(() => requestChatFind('inline'))
    expect(await screen.findByRole('searchbox')).toHaveFocus()
    fireEvent.click(screen.getByRole('button', { name: '关闭查找' }))
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()

    for (const closeWithSearchOpen of [false, true]) {
      if (closeWithSearchOpen) {
        act(() => requestChatFind('inline'))
        expect(await screen.findByRole('searchbox')).toHaveFocus()
      }
      fireEvent.click(screen.getByRole('button', { name: '收起 AI 面板' }))
      act(() => openChat(articleContext))
      await screen.findByRole('textbox', { name: '消息' })
      expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
    }

    act(() => requestChatFind('inline'))
    expect(await screen.findByRole('searchbox')).toHaveFocus()
  })

  it.each([true, false])('内嵌面板显示正文后的思考提示时遵循用户滚动位置（跟随最新 %s）', async following => {
    const text = '原文已完整读取。现在制作学习页面。'
    chatAPI.Messages.mockResolvedValue([{ ...runningReply, text }])
    openPanel()
    const note = await screen.findByText(text)
    const timeline = screen.getByRole('region', { name: '对话消息' })
    let scrollHeight = 900
    Object.defineProperties(timeline, {
      scrollHeight: { get: () => scrollHeight },
      clientHeight: { value: 300 },
    })
    timeline.scrollTop = following ? 600 : 150
    fireEvent.scroll(timeline)
    scrollHeight = 940

    const thinking = await screen.findByText('正在思考')
    expect(note.compareDocumentPosition(thinking) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.getByRole('button', { name: '停止回复' })).toBeInTheDocument()
    expect(timeline.scrollTop).toBe(following ? 940 : 150)
  })

  it('收起面板后只发送一次排队消息，并保留正文与引用', async () => {
    openPanel('这是文章选段')
    await screen.findByRole('button', { name: '移除引用' })
    await submitToPanel('加入排队')
    expect(await screen.findByRole('region', { name: '待发送队列' })).toHaveTextContent('解释这段话')
    fireEvent.click(screen.getByRole('button', { name: '收起 AI 面板' }))
    expect(screen.queryByRole('textbox', { name: '消息' })).toBeNull()
    expect(chatAPI.Send).not.toHaveBeenCalled()

    finishReply()
    await waitFor(() => expect(chatAPI.Send).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      conversationId: conversationID, text: '解释这段话', selection: '这是文章选段', modelId: 'model',
    })))
    await waitFor(() => expect(useChatQueue.getState().queues[conversationID]).toBeUndefined())
  })

  it('错过完成事件时仍会检查后台队列，取消后保留原消息供重试', async () => {
    openPanel('只发选段')
    await screen.findByRole('button', { name: '移除引用' })
    await submitToPanel('加入排队', '')
    fireEvent.click(screen.getByRole('button', { name: '收起 AI 面板' }))
    chatAPI.Messages.mockResolvedValue([{ ...finishedReply, status: 'cancelled' }])
    await waitFor(() => expect(useChatQueue.getState().queues[conversationID]?.failure).toBeDefined(), { timeout: 2500 })
    expect(chatAPI.Send).not.toHaveBeenCalled()

    act(() => openChat(articleContext))
    const retry = await screen.findByRole('button', { name: '重试发送' })
    await waitFor(() => expect(retry).toBeEnabled())
    fireEvent.click(retry)
    await waitFor(() => expect(chatAPI.Send).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      conversationId: conversationID, text: '', selection: '只发选段',
    })))
  })

  it('直接引导发送正文与引用，失败后保留输入供重试', async () => {
    useWorkspace.setState({ preferences: preferencesFixture({ chat_busy_send_mode: 'steer' }) })
    chatAPI.Steer.mockRejectedValueOnce(new Error('NoActiveRun'))
    openPanel('引导引用')
    await screen.findByRole('button', { name: '移除引用' })
    await submitToPanel('发送引导')
    const send = screen.getByRole('button', { name: '发送引导' })
    await waitFor(() => expect(send).toBeEnabled())
    expect(screen.getByRole('textbox', { name: '消息' })).toHaveValue('解释这段话')
    expect(screen.getByRole('button', { name: '移除引用' })).toBeInTheDocument()
    fireEvent.click(send)
    await waitFor(() => expect(screen.queryByRole('button', { name: '移除引用' })).toBeNull())
    expect(chatAPI.Steer).toHaveBeenNthCalledWith(2, { conversationId: conversationID, text: '解释这段话', selection: '引导引用' })
  })

  it('发送被拒后保留草稿，收起时也不会显示正在生成', async () => {
    chatAPI.Messages.mockResolvedValue([finishedReply])
    chatAPI.Send.mockRejectedValueOnce(new Error('ChatModelUnavailable'))
    openPanel()
    await submitToPanel('发送')
    expect(await screen.findByRole('alert')).toHaveTextContent('模型')
    expect(screen.getByRole('textbox', { name: '消息' })).toHaveValue('解释这段话')
    fireEvent.click(screen.getByRole('button', { name: '收起 AI 面板' }))
    expect(useChatTarget.getState().runningConversations[conversationID]).toBeUndefined()
  })

  it('回复先结束时等候引导结果，未送达则保留输入', async () => {
    useWorkspace.setState({ preferences: preferencesFixture({ chat_busy_send_mode: 'steer' }) })
    let rejectSteer: (error: Error) => void = () => {}
    chatAPI.Steer.mockImplementationOnce(() => new Promise<void>((_resolve, reject) => { rejectSteer = reject }))
    openPanel('引导引用')
    await screen.findByRole('button', { name: '移除引用' })
    await submitToPanel('发送引导')
    await waitFor(() => expect(chatAPI.Steer).toHaveBeenCalledTimes(1))
    finishReply()
    const send = await screen.findByRole('button', { name: /^发送$/ })
    expect(send).toBeDisabled()
    expect(screen.getByRole('textbox', { name: '消息' })).toHaveValue('解释这段话')
    act(() => rejectSteer(new Error('NoActiveRun')))
    await waitFor(() => expect(send).toBeEnabled())
    expect(screen.getByRole('textbox', { name: '消息' })).toHaveValue('解释这段话')
    expect(screen.getByRole('button', { name: '移除引用' })).toBeInTheDocument()
    expect(chatAPI.Send).not.toHaveBeenCalled()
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
