import { MotionGlobalConfig, processFrame } from 'motion/react'
import { newTracking, useTracking } from '@/features/categories/tracking'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { TooltipProvider } from '@/components/ui/tooltip'
import { articleFixtures, preferencesFixture } from '@/test/fixtures'
import { installGeometry } from '@/test/geometry'
import * as workspaceMotion from '@/lib/workspace-motion'
import { useWorkspace } from '@/stores/workspace'
import { initialLibraryData,libraryArticles } from '@/lib/library-query'
import type { LibraryData } from '@/lib/library-query'
import { articleQueryKey } from '@/lib/library'
import { feedsQueryKey, rssAPI } from '@/lib/rss-api'
import type { Feed } from '@/lib/rss-api'
import type { LibraryPage } from '@/lib/library'
import type { Detail } from '@/lib/reader-api'
import { useChatTarget } from '@/features/chat/chat-scope'
import { MCPSettings } from '@/features/settings/AIPlatformSettings'
import { FealdhordChatUpdate } from '../bindings/events'
import type { Message, SendInput, UpdateEvent } from '../bindings/github.com/coolerks/Fealdhord/internal/chat/models'

import { BUILTIN_INBOX_CHANNEL_ID } from '@/lib/notifications'
import type { Task } from '../bindings/github.com/coolerks/Fealdhord/internal/notification/models'
import * as libraryService from '../bindings/github.com/coolerks/Fealdhord/internal/library/service'

const host = vi.hoisted(()=>({isMac:vi.fn(()=>false),isWindows:vi.fn(()=>false),isLinux:vi.fn(()=>false),isMaximized:vi.fn(async()=>false),onMaximizeChange:vi.fn<(_listener: (value: boolean) => void) => () => void>(()=>()=>{}),onCommand:vi.fn<(_listener: (id: string) => void) => () => void>(()=>()=>{}),copy:vi.fn(async()=>{}),paste:vi.fn(async()=>'粘贴文本'),close:vi.fn(async()=>{}),minimize:vi.fn(async()=>{}),maximize:vi.fn(async()=>{}),fullscreen:vi.fn(),openURL:vi.fn(async()=>{}),openDevTools:vi.fn(async()=>{}),quit:vi.fn()}))
vi.mock('@/lib/native',()=>({native:host}))
const authorize = vi.hoisted(() => vi.fn<() => Promise<boolean>>())
vi.mock('../bindings/github.com/coolerks/Fealdhord/internal/desktop/notifier', () => ({ Authorize: authorize, Send: vi.fn() }))
const api = vi.hoisted(() => ({ get: vi.fn(), update: vi.fn() }))
vi.mock(import('@wailsio/runtime'), async importOriginal => {
  const runtime = await importOriginal()
  return { ...runtime, Events: { ...runtime.Events, Emit: vi.fn(runtime.Events.Emit) } }
})
vi.mock('@/lib/preferences', () => ({ preferencesAPI: api }))
const library=vi.hoisted(()=>({list:vi.fn<() => Promise<LibraryPage>>(async()=>({items:[],hasMore:false})),article:vi.fn(),text:vi.fn(async()=>''),setRead:vi.fn<(id: string, value: boolean) => Promise<void>>(async()=>{}),setFavorite:vi.fn<(id: string, value: boolean) => Promise<void>>(async()=>{})}))
vi.mock('@/lib/library-api',()=>({libraryAPI:library}))
vi.mock('@/lib/api', () => ({ desktopAPI: { info: vi.fn(async () => ({ name: '折栈', version: '0.1.0-alpha.15', platform: 'windows', architecture: 'amd64', wails_version: '3.0.0' })), subscribe: vi.fn(() => () => {}), start: vi.fn(), cancel: vi.fn(), snapshot: vi.fn() } }))
vi.mock('@/lib/rss-api',()=>({feedsQueryKey:['rss','feeds'],rssAPI:{list:vi.fn(async()=>({items:[],categories:[]})),current:vi.fn(async()=>({generation:0,operation_id:'',status:'completed',completed:0,total:0,sequence:0,results:[]})),subscribeRefresh:vi.fn(()=>()=>{}),subscribeLibrary:vi.fn(()=>()=>{}),subscribeCovers:vi.fn(()=>()=>{})}}))
vi.mock('@/lib/navigation-api',()=>({navigationQueryKey:['navigation'],navigationAPI:{list:vi.fn(async()=>({categories:[],feeds:[],totals:{total:0,unread:0,favorites:0}}))}}))
const reader=vi.hoisted(()=>({get:vi.fn(),extract:vi.fn(),open:vi.fn()}))
vi.mock('@/lib/reader-api',()=>({readerAPI:reader}))
const chat = vi.hoisted(() => ({
  ActiveConversationIDs: vi.fn().mockResolvedValue([]),
  List: vi.fn(), Create: vi.fn(), Branch: vi.fn(), Messages: vi.fn(), Send: vi.fn(), Cancel: vi.fn(), Model: vi.fn(), ListScheduledConversations: vi.fn(),
  Groups: vi.fn(), GroupConversations: vi.fn(), CreateInGroup: vi.fn(), SaveGroup: vi.fn(), PickGroupFolders: vi.fn(), SetGroupArchived: vi.fn(), ArchivedGroups: vi.fn(),
  PickAttachments: vi.fn(), InspectClipboardFiles: vi.fn(), SaveMermaidImage: vi.fn(), Steer: vi.fn(),
  ContextStatus: vi.fn(), GenerateContextSummary: vi.fn(), SaveContext: vi.fn(), Rename: vi.fn(), SetPinned: vi.fn(), SetArchived: vi.fn(), Archived: vi.fn(), Delete: vi.fn(),
  DefaultWorkspaceDir: vi.fn(), OpenDefaultWorkspaceDir: vi.fn(), PickDefaultWorkspaceDir: vi.fn(),
}))
vi.mock('../bindings/github.com/coolerks/Fealdhord/internal/chat/api', () => chat)
const listAIConfiguration = vi.hoisted(() => vi.fn())
const saveAIModel = vi.hoisted(() => vi.fn())
vi.mock('../bindings/github.com/coolerks/Fealdhord/internal/aiconfig/api', () => ({
  List: listAIConfiguration, SaveModel: saveAIModel, Brands: async () => [],
  FetchModels: () => Object.assign(Promise.resolve([]), { cancel: vi.fn() }),
}))
const notificationAPI = vi.hoisted(() => ({
  ListLocalNotices: vi.fn().mockResolvedValue([]),
  ListChannels: vi.fn().mockResolvedValue([]),
  ListExternalChannels: vi.fn().mockResolvedValue([]),
  ListRules: vi.fn().mockResolvedValue([]),
  ListTasks: vi.fn().mockResolvedValue([]),
  ListTaskSessionsPage: vi.fn().mockResolvedValue({ sessions: [], has_more: false }),
  ListTaskSessionTurns: vi.fn().mockResolvedValue({ turns: [], has_more: false }),
  SaveTask: vi.fn(),
  DeleteTask: vi.fn(),
  SaveRule: vi.fn().mockResolvedValue(undefined),
  SaveChannel: vi.fn().mockImplementation(async input => ({
    ...input, id: 'saved-channel', revision: 1,
    recipients: (input.targets ?? []).map((target: string, index: number) => ({ id: `recipient-${index}`, target, verified: false })),
  })),
  SendRecipientVerification: vi.fn().mockResolvedValue(undefined),
  ConfirmRecipientVerification: vi.fn().mockResolvedValue(undefined),
  SendArticle: vi.fn().mockResolvedValue(undefined),
  StartWeChatBinding: vi.fn(),
  PollWeChatBinding: vi.fn(),
  CancelWeChatBinding: vi.fn(),
  StartRecipientPairing: vi.fn(),
  RecipientPairingStatus: vi.fn(),
  CancelRecipientPairing: vi.fn(),
}))
vi.mock('../bindings/github.com/coolerks/Fealdhord/internal/notification/api', () => notificationAPI)
const listSkills = vi.hoisted(() => vi.fn())
const importSkill = vi.hoisted(() => vi.fn())
const saveSkillPackage = vi.hoisted(() => vi.fn())
const openSkillDir = vi.hoisted(() => vi.fn())
const pendingActions = vi.hoisted(() => vi.fn())
const decideAction = vi.hoisted(() => vi.fn())
const toolPermissions = vi.hoisted(() => ({
  ToolPermissions: vi.fn(), SaveToolPermission: vi.fn(), SaveToolPermissions: vi.fn(),
  ShellSettings: vi.fn(), SaveDefaultShell: vi.fn(), SaveCustomShell: vi.fn(),
}))
const mcpConnections = vi.hoisted(() => ({
  MCPClients: vi.fn(), ConnectMCP: vi.fn(), MCPClientLogs: vi.fn(),
  MCPOAuthStatus: vi.fn(), CancelMCPConnect: vi.fn(),
}))
const mcpGrants = vi.hoisted(() => ({
  ToolList: vi.fn().mockResolvedValue([]),
  SaveMCPServer: vi.fn().mockResolvedValue(undefined),
  Grants: vi.fn().mockResolvedValue([]),
  MCPServer: vi.fn().mockResolvedValue({ url: '', config: { port: 8769, tools: [] } }),
  SaveGrant: vi.fn(),
  UpdateGrant: vi.fn().mockResolvedValue(undefined),
  RotateGrantToken: vi.fn(),
}))
vi.mock('../bindings/github.com/coolerks/Fealdhord/internal/appagent/api', () => ({
  PendingActions: pendingActions, DecideAction: decideAction, PendingQuestions: async () => [], AnswerQuestion: async () => true, PendingPlans: async () => [], ResolvePlan: async () => true, Skills: listSkills,
  ...mcpGrants,
  ...toolPermissions,
  ...mcpConnections,
  ImportSkill: importSkill,
  SaveSkillPackage: saveSkillPackage,
  OpenSkillDir: openSkillDir,
}))
const copyImage = vi.hoisted(() => vi.fn())
vi.mock('../bindings/github.com/coolerks/Fealdhord/internal/media/api', () => ({ CopyInlineImage: copyImage }))
import App from './App'

let geometry: ReturnType<typeof installGeometry>
beforeEach(() => {
  vi.clearAllMocks()
  chat.Groups.mockReset().mockResolvedValue([])
  chat.GroupConversations.mockReset().mockResolvedValue([])
  chat.ListScheduledConversations.mockReset().mockResolvedValue([])
  chat.PickAttachments.mockReset().mockResolvedValue([])
  chat.InspectClipboardFiles.mockReset().mockResolvedValue([])
  chat.SaveMermaidImage.mockReset().mockResolvedValue(true)
  chat.Steer.mockReset().mockResolvedValue(undefined)
  chat.DefaultWorkspaceDir.mockReset().mockResolvedValue('~/.Fealdhord/会话文件')
  chat.OpenDefaultWorkspaceDir.mockReset().mockResolvedValue(undefined)
  chat.PickDefaultWorkspaceDir.mockReset().mockResolvedValue('')
  pendingActions.mockResolvedValue([])
  decideAction.mockResolvedValue(true)
  toolPermissions.ToolPermissions.mockResolvedValue([])
  toolPermissions.SaveToolPermission.mockResolvedValue(undefined)
  toolPermissions.SaveToolPermissions.mockResolvedValue(undefined)
  toolPermissions.ShellSettings.mockResolvedValue({ defaultShell: 'auto', options: [{ id: 'auto', label: 'sh', path: '/bin/sh' }] })
  mcpConnections.MCPClients.mockReset().mockResolvedValue([])
  mcpConnections.ConnectMCP.mockReset().mockResolvedValue(undefined)
  mcpConnections.MCPClientLogs.mockReset().mockResolvedValue([])
  notificationAPI.ListChannels.mockResolvedValue([])
  notificationAPI.ListExternalChannels.mockResolvedValue([])
  notificationAPI.ListTasks.mockResolvedValue([])
  notificationAPI.ListTaskSessionsPage.mockResolvedValue({ sessions: [], has_more: false })
  notificationAPI.ListTaskSessionTurns.mockResolvedValue({ turns: [], has_more: false })
  mcpGrants.Grants.mockResolvedValue([])
  mcpGrants.ToolList.mockResolvedValue([])
  mcpGrants.MCPServer.mockResolvedValue({ url: '', config: { port: 8769, tools: [] } })
  useChatTarget.setState({ target: null })
  listSkills.mockResolvedValue([])
  importSkill.mockReset()
  saveSkillPackage.mockReset().mockResolvedValue(undefined)
  chat.ContextStatus.mockResolvedValue({
    budget: { context: 32768, inputLimit: 24064, outputReserve: 8192, estimated: true },
    history: 0, used: 0, contextAfter: 0, summary: '', pins: [], lastInput: 0, autoCompact: false, lastModel: '',
  })
  listAIConfiguration.mockResolvedValue({ providers: [], models: [], assignments: [] })
  host.isMac.mockReturnValue(false)
  host.isWindows.mockReturnValue(false)
  host.isLinux.mockReturnValue(false)
  geometry = installGeometry()
  useWorkspace.setState({ preferences: null, revision: 0, version: 0, savedVersion: 0, saveError: null, saveStatus: 'saved', search: '', sort: 'newest',readFilter:'all',favoriteFilter:'all', readerFindRequest: null, settingsOpen: false, settingsTab: 'general', archivesTab: 'articles', paletteOpen: false, searchOpen: false, aiOpen: false, helpOpen:false,diagnosticsOpen:false,commandError:null })
  reader.get.mockResolvedValue({article_id:'a-0',html:'',text:'',mode:'feed',has_cached:false,has_original:false})
  api.get.mockResolvedValue({ preferences: preferencesFixture(), revision: 0 })
  api.update.mockImplementation(async (preferences, revision) => ({ preferences, revision: revision + 1 }))
})
afterEach(() => { geometry.cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals() })

function setup(withArticles = false) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  client.setQueryData(articleQueryKey, initialLibraryData({items:withArticles ? articleFixtures(20) : [],hasMore:false}))
  return { client, ...render(<App client={client} />) }
}

function renderMCPSettings() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><TooltipProvider><MCPSettings initialTab="server" /></TooltipProvider></QueryClientProvider>)
}

describe('Phase 1 阅读 Shell', () => {
  it('单订阅可切换概览，重新进入遵循订阅默认页', async () => {
    const user = userEvent.setup()
    const {client}=setup(true)
    await screen.findByRole('button',{name:'打开文章：测试文章 0'})
    act(()=>{client.setQueryData(['navigation'],{categories:[],feeds:[{id:'only',title:'订阅一',unread:1}],totals:{total:20,unread:10,favorites:3}})})
    const enter=await screen.findByRole('button',{name:'浏览订阅 订阅一'})
    await user.click(enter)
    await user.click(within(screen.getByRole('tablist',{name:'订阅视图'})).getByRole('tab',{name:'概览'}))
    expect(await screen.findByRole('region',{name:'订阅概览'})).toBeInTheDocument()
    await user.click(enter)
    expect(screen.getByRole('region',{name:'文章浏览'})).toBeInTheDocument()
  })

  it('分类按首页偏好重新进入，手动切换不覆盖偏好', async () => {
    const user = userEvent.setup()
    const { client } = setup(true)
    await screen.findByRole('button', { name: '打开文章：测试文章 0' })
    act(() => {
      useTracking.getState().save('track', newTracking)
      client.setQueryData(['navigation'], {
        categories: [{ id: 'track', parent_id: '', name: '科技', icon: 'folder', unread: 1 }],
        feeds: [], totals: { total: 20, unread: 10, favorites: 3 },
      })
    })
    try {
      const enter = await screen.findByRole('button', { name: '浏览分类 科技' })
      await user.click(enter)
      expect(await screen.findByRole('region', { name: '分类概览' })).toBeInTheDocument()
      await user.click(within(screen.getByRole('tablist', { name: '分类视图' })).getByRole('tab', { name: '文章' }))
      expect(screen.getByRole('region', { name: '文章浏览' })).toBeInTheDocument()
      await user.click(enter)
      expect(within(screen.getByRole('tablist', { name: '分类视图' })).getByRole('tab', { name: '概览' })).toHaveAttribute('aria-selected', 'true')
      act(() => useTracking.getState().setLanding('articles'))
      expect(within(screen.getByRole('tablist', { name: '分类视图' })).getByRole('tab', { name: '文章' })).toHaveAttribute('aria-selected', 'true')
      act(() => useTracking.getState().save('track', { ...newTracking, landing: 'overview' }))
      expect(within(screen.getByRole('tablist', { name: '分类视图' })).getByRole('tab', { name: '概览' })).toHaveAttribute('aria-selected', 'true')
    } finally {
      act(() => {
        useTracking.getState().save('track')
        useTracking.getState().setLanding('overview')
      })
    }
  })

  it('通过统计日明细打开尚未加载到文章列表的文章', { timeout: 15000 }, async () => {
    const user = userEvent.setup()
    const day = '2026-12-07'
    const oldArticle = { ...articleFixtures(1)[0], id: 'old-article', title: '首屏以外的旧文章' }
    api.get.mockResolvedValue({ preferences: preferencesFixture({ settings_open_mode: 'dialog', settings_sidebar_collapsed: false }), revision: 0 })
    library.article.mockResolvedValueOnce(oldArticle)
    vi.spyOn(libraryService, 'GetReadingStats').mockResolvedValue({
      ok: true, request_id: 'stats',
      data: {
        range: '30d', heatmap_year: 0, heatmap_start: day, heatmap_end: day, available_years: [2026],
        overview: {
          total_reading_seconds: 15, daily_average_seconds: 1, articles_read: 1, total_sessions: 1,
          reread_count: 0, reread_articles: 0, current_streak_days: 1, longest_streak_days: 1, active_days: 1,
        },
        heatmap: [{ day_key: day, reading_seconds: 15, articles_read: 1, articles_added: 0, ai_calls: 0 }],
        categories: [], feeds: [], reread_articles: [], hourly_distribution: [],
        ai: {
          total_calls: 0, input_tokens: 0, output_tokens: 0, chat_turns: 0, tool_calls: 0,
          translation_count: 0, summary_count: 0, evaluation_count: 0, by_feature: [], by_model: [],
        },
      },
    })
    vi.spyOn(libraryService, 'GetReadingDayDetail').mockResolvedValue({
      ok: true, request_id: 'day', data: {
        day_key: day, reading_seconds: 15, articles_read: 1, articles_added: 0, ai_calls: 0,
        articles: [{ article_id: oldArticle.id, title: oldArticle.title, feed_title: '', reading_seconds: 15, sessions: 1, has_reread: false }],
      },
    })
    setup()
    await user.click(await screen.findByRole('button', { name: '打开设置' }))
    const nav = await screen.findByRole('navigation', { name: '设置分区' }, { timeout: 3500 })
    await user.click(within(nav).getByRole('button', { name: '统计' }))
    const dayLabel = new Intl.DateTimeFormat('zh-Hans', { dateStyle: 'medium' }).format(new Date(day + 'T00:00:00'))
    await user.click(await screen.findByRole('button', { name: name => name.startsWith(dayLabel) }))
    await user.click(await screen.findByRole('button', { name: oldArticle.title }))
    expect(library.article.mock.calls[0]?.[0]).toBe(oldArticle.id)
    await waitFor(() => expect(useWorkspace.getState().settingsOpen).toBe(false))
    expect(await screen.findByRole('heading', { name: oldArticle.title })).toBeInTheDocument()
  })

  it('设置侧栏在弹窗模式可独立调宽和收起', async () => {
    const user = userEvent.setup()
    api.get.mockResolvedValue({ preferences: preferencesFixture({ settings_open_mode: 'dialog' }), revision: 0 })
    setup()
    await user.click(await screen.findByRole('button', { name: '打开设置' }))
    const dialogSplitter = await screen.findByRole('separator', { name: '调整设置侧栏宽度' }, { timeout: 3000 })
    dialogSplitter.focus()
    await user.keyboard('{ArrowRight}')
    expect(dialogSplitter).toHaveAttribute('aria-valuenow', '228')
    await user.click(screen.getByRole('button', { name: '收起设置侧栏' }))
    expect(screen.queryByRole('navigation', { name: '设置分区' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '展开设置侧栏' }))
    expect(screen.getByRole('separator', { name: '调整设置侧栏宽度' })).toHaveAttribute('aria-valuenow', '228')
    await waitFor(() => expect(api.update).toHaveBeenLastCalledWith(expect.objectContaining({
      settings_sidebar_width: 228, settings_sidebar_collapsed: false, sidebar_width: 248,
    }), expect.any(Number)))
  })

  it('切换文章视图时清除旧视图中的批量选择', async () => {
    const user = userEvent.setup()
    setup(true)
    await user.click(await screen.findByRole('button', { name: '筛选与更多选项' }))
    await user.click(await screen.findByRole('menuitem', { name: '进入选择' }))
    await user.click(await screen.findByRole('checkbox', { name: '选择文章：测试文章 0' }))
    expect(screen.getByRole('toolbar', { name: '批量选择操作' })).toHaveTextContent('已选 1')
    const sidebar = within(screen.getByRole('complementary', { name: '主导航' }))
    await user.click(sidebar.getByRole('button', { name: '未读' }))
    await user.click(screen.getByRole('button', { name: '筛选与更多选项' }))
    await user.click(await screen.findByRole('menuitem', { name: '进入选择' }))
    expect(within(screen.getByRole('toolbar', { name: '批量选择操作' })).getByRole('button', { name: '永久删除' })).toBeDisabled()
  })

  it('全屏设置侧栏复用文章和 AI 的宽度与收起状态，收起后顶栏不显示返回行', async () => {
    const user = userEvent.setup()
    api.get.mockResolvedValue({ preferences: preferencesFixture({ settings_open_mode: 'full', sidebar_width: 260 }), revision: 0 })
    setup()
    await user.click(await screen.findByRole('button', { name: '打开设置' }))
    const fullSplitter = await screen.findByRole('separator', { name: '调整侧栏宽度' })
    expect(fullSplitter).toHaveAttribute('aria-valuenow', '260')
    fullSplitter.focus()
    await user.keyboard('{ArrowRight}')
    expect(fullSplitter).toHaveAttribute('aria-valuenow', '268')
    await user.click(screen.getByRole('button', { name: '折叠侧栏' }))
    expect(screen.queryByRole('navigation', { name: '设置分区' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /返回/ })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '展开侧栏' }))
    expect(screen.getByRole('separator', { name: '调整侧栏宽度' })).toHaveAttribute('aria-valuenow', '268')
    await waitFor(() => expect(api.update).toHaveBeenLastCalledWith(expect.objectContaining({
      sidebar_width: 268, sidebar_collapsed: false,
    }), expect.any(Number)))
  })

  it('通过会话菜单重命名、置顶和分支', async () => {
    const user = userEvent.setup()
    let entry = { id: 'menu-chat', title: '会话原名', pinned: false }
    let branch: { id: string; title: string; pinned: boolean } | undefined
    chat.List.mockImplementation(async () => branch ? [entry, branch] : [entry])
    chat.Messages.mockResolvedValue([])
    chat.Rename.mockImplementation(async (_id: string, title: string) => {
      entry = { ...entry, title }
      return entry
    })
    chat.SetPinned.mockImplementation(async (_id: string, pinned: boolean) => {
      entry = { ...entry, pinned }
      return entry
    })
    chat.Branch.mockImplementation(async () => {
      branch = { id: 'menu-branch', title: '分支聊天', pinned: false }
      return branch
    })
    setup()
    await user.click(await screen.findByRole('tab', { name: 'AI' }))
    const source = await screen.findByRole('button', { name: '会话原名' })
    source.focus()
    await user.keyboard('{Shift>}{F10}{/Shift}')
    await user.click(await screen.findByRole('menuitem', { name: '重命名' }))
    const rename = within(await screen.findByRole('dialog', { name: '重命名会话' }))
    fireEvent.change(rename.getByRole('textbox', { name: '会话名称' }), { target: { value: '新的会话名' } })
    await user.click(rename.getByRole('button', { name: '保存' }))
    expect(chat.Rename).toHaveBeenCalledWith(entry.id, '新的会话名')
    const renamed = await screen.findByRole('button', { name: '新的会话名' })
    fireEvent.contextMenu(renamed)
    await user.click(await screen.findByRole('menuitem', { name: '置顶' }))
    await waitFor(() => expect(renamed).toHaveAccessibleDescription('已置顶'))
    fireEvent.contextMenu(renamed)
    expect(await screen.findByRole('menuitem', { name: '取消置顶' })).toBeInTheDocument()
    await user.click(screen.getByRole('menuitem', { name: '分支到新聊天' }))
    expect(chat.Branch).toHaveBeenCalledWith(entry.id, '')
    expect(await screen.findByRole('heading', { name: '分支聊天' })).toBeInTheDocument()
  }, 12000)

  it('从会话右键归档，并在设置恢复或确认删除', async () => {
    const user = userEvent.setup()
    const entry = { id: 'archive-target', title: '周末阅读' }
    let archived = false
    let deleted = false
    chat.List.mockImplementation(async () => archived || deleted ? [] : [entry])
    chat.Messages.mockResolvedValue([])
    chat.Archived.mockImplementation(async () => ({ items: archived && !deleted ? [entry] : [], hasMore: false }))
    chat.SetArchived.mockImplementation(async (_id: string, value: boolean) => { archived = value })
    chat.Delete.mockImplementation(async () => { deleted = true })
    setup()
    await user.click(await screen.findByRole('tab', { name: 'AI' }))
    const archiveFromMenu = async () => {
      fireEvent.contextMenu(await screen.findByRole('button', { name: '周末阅读' }))
      await user.click(await screen.findByRole('menuitem', { name: '归档' }))
      return within(await screen.findByRole('dialog', { name: '归档“周末阅读”？' }))
    }
    const first = await archiveFromMenu()
    await user.click(first.getByRole('button', { name: '取消' }))
    expect(chat.SetArchived).not.toHaveBeenCalled()
    const second = await archiveFromMenu()
    await user.click(second.getByRole('button', { name: '确认归档' }))
    await waitFor(() => expect(screen.queryByRole('button', { name: '周末阅读' })).not.toBeInTheDocument())
    expect(chat.SetArchived).toHaveBeenCalledWith(entry.id, true)
    const openArchived = async () => {
      await user.click(screen.getByRole('button', { name: 'AI 设置' }))
      await user.click(await screen.findByRole('button', { name: '归档管理' }, { timeout: 4000 }))
      await user.click(await screen.findByRole('tab', { name: '会话' }))
    }
    await openArchived()
    await user.click(await screen.findByRole('button', { name: '恢复 周末阅读' }))
    expect(await screen.findByText('暂无已归档会话')).toBeInTheDocument()
    expect(chat.SetArchived).toHaveBeenCalledWith(entry.id, false)
    await user.keyboard('{Escape}')
    const again = await archiveFromMenu()
    await user.click(again.getByRole('button', { name: '确认归档' }))
    await waitFor(() => expect(screen.queryByRole('button', { name: '周末阅读' })).not.toBeInTheDocument())
    await openArchived()
    await user.click(await screen.findByRole('button', { name: '删除 周末阅读' }))
    const removal = within(await screen.findByRole('dialog', { name: '删除“周末阅读”？' }))
    expect(chat.Delete).not.toHaveBeenCalled()
    await user.click(removal.getByRole('button', { name: '确认删除' }))
    expect(await screen.findByText('暂无已归档会话')).toBeInTheDocument()
    expect(chat.Delete).toHaveBeenCalledWith(entry.id, true)
  }, 12000)

  it('桌面切换同步菜单，Web 切换仅更新本地界面', async () => {
    const { Events } = await import('@wailsio/runtime')
    const { status } = await import('@/lib/access')
    const { choose } = await import('@/i18n')
    const emit = vi.mocked(Events.Emit).mockResolvedValue(true)
    let web = false
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ web, authenticated: true, configured: true })))
    vi.stubEnv('MODE', 'development')
    try {
      await status()
      const desktop = setup()
      act(() => choose('ja'))
      expect(emit).toHaveBeenCalledWith('fealdhord:ui-language', 'ja')
      desktop.unmount()
      web = true
      await status()
      emit.mockClear()
      const browser = setup()
      act(() => choose('de'))
      expect(document.documentElement.lang).toBe('de')
      expect(emit.mock.calls.filter(([name]) => name === 'fealdhord:ui-language')).toHaveLength(0)
      browser.unmount()
    } finally {
      web = false
      await status()
      vi.unstubAllEnvs()
      act(() => choose('zh-Hans'))
      localStorage.removeItem('fealdhord.ui-language')
    }
  })

  it('界面语言按英文别名搜索，键盘切换繁体并恢复简体', async () => {
    const user = userEvent.setup()
    api.get.mockResolvedValue({ preferences: preferencesFixture({ settings_open_mode: 'full' }), revision: 0 })
    setup(true)
    await screen.findByRole("button", { name: "打开文章：测试文章 0" })
    await user.click(await screen.findByRole('button', { name: '打开设置' }))
    await user.click(await screen.findByRole('button', { name: '界面语言' }, { timeout: 5000 }))
    const input = await screen.findByRole('combobox', { name: '搜索界面语言' })
    await user.type(input, 'Traditional')
    await user.keyboard('{Enter}')
    expect(await screen.findByRole('main', { name: '設定' })).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('zh-Hant')
    await user.click(screen.getByRole('button', { name: '介面語言' }))
    await user.click(await screen.findByRole('option', { name: '简体中文' }))
    expect(await screen.findByRole('main', { name: '设置' })).toBeInTheDocument()
    localStorage.removeItem('fealdhord.ui-language')
  })

  it('全屏设置替换两栏并返回阅读，保存对话框为下次打开方式', async () => {
    const animate = vi.spyOn(workspaceMotion, 'animateWorkspaceEntry')
    const user = userEvent.setup()
    host.isWindows.mockReturnValue(true)
    api.get.mockResolvedValue({ preferences: preferencesFixture({ settings_open_mode: 'full' }), revision: 0 })
    setup(true)
    await user.click(await screen.findByRole('button', { name: '打开文章：测试文章 0' }))
    const trigger = screen.getByRole('button', { name: '打开设置' })
    await user.click(trigger)
    const sidebar = await screen.findByRole('complementary', { name: '设置侧栏' }, { timeout: 3000 })
    const workspace = screen.getByRole('main', { name: '设置' })
    expect(animate).toHaveBeenLastCalledWith([sidebar, workspace], 'full', 6)
    expect(screen.getByRole('group', { name: '窗口控制' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: '设置' })).not.toBeInTheDocument()
    expect(screen.queryByRole('complementary', { name: '主导航' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: '测试文章 0' })).not.toBeInTheDocument()
    const back = within(sidebar).getByRole('button', { name: '返回' })
    expect(back).toHaveFocus()
    const modes = within(workspace).getByRole('tablist', { name: '设置打开方式' })
    expect(within(modes).getByRole('tab', { name: '全屏' })).toHaveAttribute('aria-selected', 'true')
    await user.click(within(modes).getByRole('tab', { name: '对话框' }))
    await waitFor(() => expect(api.update).toHaveBeenLastCalledWith(
      expect.objectContaining({ settings_open_mode: 'dialog' }), expect.any(Number),
    ))
    expect(workspace).toBeInTheDocument()
    await user.click(back)
    expect(screen.getByRole('heading', { name: '测试文章 0' })).toBeInTheDocument()
    expect(animate).toHaveBeenLastCalledWith([
      screen.getByRole('complementary', { name: '主导航' }), screen.getByRole('main'),
    ], 'full', -6)
    await waitFor(() => expect(trigger).toHaveFocus())
    await user.click(trigger)
    expect(await screen.findByRole('dialog', { name: '设置' })).toBeInTheDocument()
    expect(animate).toHaveBeenCalledTimes(2)
  })

  it('从对话框展开设置时保留正在编辑的内容，退出后恢复 AI 草稿', async () => {
    const animate = vi.spyOn(workspaceMotion, 'animateWorkspaceEntry')
    const user = userEvent.setup()
    api.get.mockResolvedValue({ preferences: preferencesFixture({ animation: 'subtle' }), revision: 0 })
    setup()
    chat.List.mockResolvedValue([])
    await user.click(await screen.findByRole('tab', { name: 'AI' }))
    const chatInput = await screen.findByRole('textbox', { name: '消息' })
    await user.type(chatInput, '未发送草稿')
    const { choose } = await import('@/i18n')
    try {
      act(() => choose('en'))
      const translated = await screen.findByRole('textbox', { name: 'Message' })
      expect(translated).toBe(chatInput)
      expect(translated).toHaveValue('未发送草稿')
    } finally {
      act(() => choose('zh-Hans'))
      localStorage.removeItem('fealdhord.ui-language')
    }
    await user.click(screen.getByRole('button', { name: 'AI 设置' }))
    const dialog = await screen.findByRole('dialog', { name: '设置' })
    expect(animate).not.toHaveBeenCalled()
    await user.click(within(dialog).getByRole('button', { name: '订阅' }))
    await user.type(await within(dialog).findByRole('textbox', { name: '订阅或网页地址' }), 'https://draft.example')
    await user.click(within(dialog).getByRole('button', { name: '全屏设置' }))
    const sidebar = await screen.findByRole('complementary', { name: '设置侧栏' })
    const workspace = screen.getByRole('main', { name: '设置' })
    expect(animate).toHaveBeenLastCalledWith([sidebar, workspace], 'subtle', 6)
    expect(within(sidebar).getByRole('button', { name: '订阅' })).toHaveAttribute('aria-current', 'page')
    expect(within(workspace).getByRole('textbox', { name: '订阅或网页地址' })).toHaveValue('https://draft.example')
    expect(screen.queryByRole('main', { name: 'AI 助手工作区' })).not.toBeInTheDocument()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('main', { name: '设置' })).not.toBeInTheDocument())
    expect(screen.getByRole('textbox', { name: '消息' })).toHaveValue('未发送草稿')
    expect(animate).toHaveBeenLastCalledWith([
      screen.getByRole('complementary', { name: 'AI 会话导航' }), screen.getByRole('main', { name: 'AI 助手工作区' }),
    ], 'subtle', -6)
    expect(useWorkspace.getState().preferences?.settings_open_mode).toBe('dialog')
  })

  it.each(['full', 'dialog'] as const)('键盘关闭添加服务弹窗后，焦点回到触发按钮（%s）', async settings_open_mode => {
    const user = userEvent.setup()
    api.get.mockResolvedValue({ preferences: preferencesFixture({ settings_open_mode }), revision: 0 })
    setup()
    await user.click(await screen.findByRole('button', { name: '打开设置' }))
    const nav = await screen.findByRole('navigation', { name: '设置分区' })
    await user.click(within(nav).getByRole('button', { name: '服务与模型' }))
    const trigger = await screen.findByRole('button', { name: '添加服务' })
    trigger.focus()
    await user.keyboard('{Enter}')
    await screen.findByRole('dialog', { name: '添加服务' })
    await user.keyboard('{Escape}')
    await waitFor(() => expect(trigger).toHaveFocus())
  })

  it('最后一个订阅恢复后仍可切回全部订阅', async () => {
    const feed = { id: 'f', title: '测试订阅', url: 'https://example.org/feed', last_error: '请求失败', archived: false } as Feed
    const list = vi.spyOn(rssAPI, 'list').mockResolvedValue({ items: [feed], categories: [] })
    const user = userEvent.setup()
    api.get.mockResolvedValue({ preferences: preferencesFixture({ settings_open_mode: 'full' }), revision: 0 })
    const { client } = setup()
    await user.click(await screen.findByRole('button', { name: '打开设置' }))
    const sidebar = await screen.findByRole('complementary', { name: '设置侧栏' })
    await user.click(within(sidebar).getByRole('button', { name: '订阅' }))
    await user.click(await screen.findByRole('tab', { name: '异常' }))
    list.mockResolvedValue({ items: [{ ...feed, last_error: '' }], categories: [] })
    await act(async () => { await client.invalidateQueries({ queryKey: feedsQueryKey }) })
    await screen.findByText('没有匹配的订阅')
    await user.click(screen.getByRole('tab', { name: '全部' }))
    expect(screen.getByText('测试订阅')).toBeInTheDocument()
  })

  it('MCP 公开工具显示中文名并支持按中文或协议 ID 搜索，保存时使用协议 ID', async () => {
    mcpGrants.ToolList.mockResolvedValue([{ name: 'notification.channel.list' }, { name: 'schedule.list' }])
    const user = userEvent.setup()
    renderMCPSettings()
    await user.click(await screen.findByRole('button', { name: '公开工具' }))
    const search = await screen.findByPlaceholderText('输入文字搜索…')
    await user.type(search, '通知渠道')
    expect(screen.getByRole('option', { name: '列出通知渠道' })).toBeVisible()
    expect(screen.queryByRole('option', { name: '列出定时任务' })).not.toBeInTheDocument()
    await user.clear(search)
    await user.type(search, 'schedule.list')
    await user.click(screen.getByRole('option', { name: '列出定时任务' }))
    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: '保存服务端' }))
    await waitFor(() => expect(mcpGrants.SaveMCPServer).toHaveBeenCalledWith(expect.objectContaining({ tools: ['schedule.list'] })))
  })

  it('编辑 MCP 授权仅保存权限，确认更换后才显示该客户端的新令牌', async () => {
    const grant = { name: 'Reader', scope: { kind: '', id: '' }, tools: ['article.get'] }
    mcpGrants.Grants.mockResolvedValue([grant])
    mcpGrants.MCPServer.mockResolvedValue({ url: '', config: { port: 8769, tools: grant.tools } })
    mcpGrants.RotateGrantToken.mockResolvedValue('test-replacement')
    const user = userEvent.setup()
    renderMCPSettings()
    await user.click(await screen.findByRole('button', { name: '编辑' }))
    const editor = await screen.findByRole('dialog', { name: '编辑客户端授权' })
    await user.click(within(editor).getByRole('button', { name: '允许的工具' }))
    expect(await screen.findByRole('option', { name: '读取文章正文' })).toBeVisible()
    await user.keyboard('{Escape}')
    await user.click(await within(editor).findByRole('button', { name: '保存授权' }))
    await waitFor(() => expect(editor).not.toBeInTheDocument())
    expect(mcpGrants.UpdateGrant).toHaveBeenCalledWith(grant)
    expect(mcpGrants.SaveGrant).not.toHaveBeenCalled()
    expect(mcpGrants.RotateGrantToken).not.toHaveBeenCalled()
    const rotate = await screen.findByRole('button', { name: '更换令牌' })
    await user.click(rotate)
    const confirm = await screen.findByRole('dialog', { name: '更换“Reader”的令牌？' })
    expect(mcpGrants.RotateGrantToken).not.toHaveBeenCalled()
    await user.click(within(confirm).getByRole('button', { name: '确认更换' }))
    expect(await screen.findByRole('textbox', { name: 'Reader的客户端令牌' })).toHaveValue('test-replacement')
    expect(mcpGrants.RotateGrantToken).toHaveBeenCalledWith('Reader')
  })

  it('在设置保存新会话默认模式并分别修改内置与外部工具权限', async () => {
    const user = userEvent.setup()
    setup()
    const stored = [
      { id: 'builtin:article.search', name: 'article.search', available: true, requiresApproval: false, mode: '' },
      { id: 'mcp:one', name: 'lookup', connection: 'Alpha', available: true, requiresApproval: true, mode: '' },
      { id: 'mcp:two', name: 'lookup', connection: 'Beta', available: true, requiresApproval: true, mode: '' },
    ]
    toolPermissions.ToolPermissions.mockImplementation(async () => stored.map(tool => ({ ...tool })))
    toolPermissions.SaveToolPermission.mockImplementation(async (id: string, mode: string) => {
      const tool = stored.find(entry => entry.id === id)
      if (tool) tool.mode = mode
    })

    await user.click(await screen.findByRole('button', { name: '打开设置' }))
    await user.click(await screen.findByRole('button', { name: '权限与终端' }, { timeout: 4000 }))
    await user.click(await screen.findByRole('button', { name: '默认审批方式' }))
    await user.click(screen.getByRole('option', { name: '自定义权限' }))
    await waitFor(() => expect(api.update).toHaveBeenCalledWith(expect.objectContaining({ chat_approval_mode: 'custom' }), expect.any(Number)))

    const builtinSection = within(await screen.findByRole('region', { name: '内置工具' }))
    const articleGroup = await builtinSection.findByRole('button', { name: /^文章/ })
    await user.click(articleGroup)
    const searchControl = screen.getByRole('tablist', { name: '搜索文章 调用权限' })
    await user.click(within(searchControl).getByRole('tab', { name: '审批' }))
    await waitFor(() => expect(toolPermissions.SaveToolPermission).toHaveBeenCalledWith('builtin:article.search', 'ask'))

    await user.type(screen.getByRole('textbox', { name: '筛选工具' }), 'beta')
    const { choose } = await import('@/i18n')
    try {
      act(() => choose('en'))
      expect(screen.getByRole('textbox', { name: 'Filter tools' })).toHaveValue('beta')
      expect(await screen.findByRole('tablist', { name: 'Permission to call lookup' })).toBeVisible()
      expect(toolPermissions.SaveToolPermission).toHaveBeenCalledTimes(1)
    } finally {
      act(() => choose('zh-Hans'))
      localStorage.removeItem('fealdhord.ui-language')
    }
    const betaControl = await screen.findByRole('tablist', { name: 'lookup 调用权限' })
    await user.click(within(betaControl).getByRole('tab', { name: '拒绝' }))
    await waitFor(() => expect(toolPermissions.SaveToolPermission).toHaveBeenLastCalledWith('mcp:two', 'deny'))
    expect(stored[1].mode).toBe('')
  })

  it('工具要求重新授权时，编辑器新建交互尝试，终止只针对当前尝试', async () => {
    const user = userEvent.setup()
    const config = { id: 'demo', name: 'Demo', endpoint: 'https://mock.invalid/mcp', command: '', args: [], authMode: 'oauth' }
    mcpConnections.MCPClients.mockResolvedValue([{ id: config.id, name: config.name, connected: true, config }])
    mcpConnections.MCPOAuthStatus.mockResolvedValue({ status: 'waiting', authUrl: 'https://mock.invalid/authorize' })
    let stop!: () => void
    mcpConnections.ConnectMCP.mockImplementationOnce(() => new Promise((_, reject) => {
      stop = () => reject(new Error('Cancelled'))
    }))
    mcpConnections.CancelMCPConnect.mockImplementationOnce(async () => { stop(); return true })
    renderMCPSettings()
    await user.click(await screen.findByRole('tab', { name: /外部连接/ }))
    await user.click(await screen.findByRole('button', { name: '编辑' }))
    const dialog = within(await screen.findByRole('dialog', { name: '编辑 MCP 连接' }))
    expect(dialog.getByText('需要重新在浏览器中完成 OAuth 授权。')).toBeInTheDocument()
    await user.click(dialog.getByRole('button', { name: '重新授权' }))
    await waitFor(() => expect(host.openURL).toHaveBeenCalledWith('https://mock.invalid/authorize'))
    const request = mcpConnections.ConnectMCP.mock.lastCall?.[0]
    expect(request).toMatchObject({ id: 'demo', oauthForceLogin: true, attemptId: expect.stringMatching(/^[a-f0-9]{32}$/) })
    expect(mcpConnections.MCPOAuthStatus).toHaveBeenCalledWith(request.attemptId)
    await user.click(dialog.getByRole('button', { name: '终止' }))
    expect(mcpConnections.CancelMCPConnect).toHaveBeenCalledWith(request.attemptId)
    expect(await dialog.findByRole('button', { name: '重新授权' })).toBeEnabled()
  })

  it('编辑 MCP 请求头、高级连接选项及 STDIO 启动日志', async () => {
    const user = userEvent.setup()
    setup()
    await user.click(await screen.findByRole('button', { name: '打开设置' }))
    await user.click(await screen.findByRole('button', { name: 'MCP' }, { timeout: 4000 }))
    await user.click(await screen.findByRole('tab', { name: /外部连接/ }))
    await user.click(await screen.findByRole('button', { name: '添加连接' }))
    const dialog = within(await screen.findByRole('dialog', { name: '添加 MCP 连接' }))
    expect(dialog.queryByRole('spinbutton', { name: '连接超时（秒）' })).not.toBeInTheDocument()
    fireEvent.change(dialog.getByRole('textbox', { name: '连接名称' }), { target: { value: '投资经理' } })
    fireEvent.change(dialog.getByRole('textbox', { name: 'URL' }), { target: { value: 'http://localhost:8080/mcp' } })
    await user.click(dialog.getByRole('button', { name: '高级设置' }))
    expect(dialog.queryByRole('switch', { name: 'TLS 证书验证' })).not.toBeInTheDocument()
    fireEvent.change(dialog.getByRole('textbox', { name: 'URL' }), { target: { value: '${MCP_URL}' } })
    expect(dialog.getByRole('switch', { name: 'TLS 证书验证' })).toBeChecked()
    await user.click(dialog.getByRole('button', { name: '添加请求头' }))
    fireEvent.change(dialog.getByLabelText('请求头名称 1'), { target: { value: 'Authorization' } })
    fireEvent.change(dialog.getByLabelText('请求头值 1'), { target: { value: 'Bearer ${MCP_KEY}' } })
    fireEvent.change(dialog.getByRole('spinbutton', { name: '连接重试次数' }), { target: { value: '0' } })
    await user.click(dialog.getByRole('button', { name: '连接' }))
    await waitFor(() => expect(mcpConnections.ConnectMCP).toHaveBeenCalledWith(expect.objectContaining({
      name: '投资经理', endpoint: '${MCP_URL}', connectionRetries: 0, newConnection: true,
      headers: [{ name: 'Authorization', value: 'Bearer ${MCP_KEY}', stored: false }],
    })))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '添加 MCP 连接' })).not.toBeInTheDocument())

    mcpConnections.ConnectMCP.mockRejectedValueOnce(new Error('MCPConnectionFailed'))
    mcpConnections.MCPClientLogs.mockResolvedValue([{ time: '2026-11-24T12:00:00Z', source: 'stderr', message: '测试进程退出' }])
    await user.click(screen.getByRole('button', { name: '添加连接' }))
    const stdio = within(await screen.findByRole('dialog', { name: '添加 MCP 连接' }))
    await user.click(stdio.getByRole('button', { name: '传输方式' }))
    await user.click(screen.getByRole('option', { name: 'STDIO' }))
    fireEvent.change(stdio.getByRole('textbox', { name: '连接名称' }), { target: { value: '启动测试' } })
    fireEvent.change(stdio.getByRole('textbox', { name: '命令' }), { target: { value: 'test-command' } })
    fireEvent.change(stdio.getByRole('textbox', { name: '工作目录' }), { target: { value: '${MCP_DIR}' } })
    await user.click(stdio.getByRole('button', { name: '连接' }))
    await stdio.findByText('无法连接 MCP 服务，请检查连接配置。')
    await user.click(stdio.getByRole('button', { name: '查看启动日志' }))
    expect(await stdio.findByText(/测试进程退出/u)).toBeInTheDocument()
    const attempt = mcpConnections.ConnectMCP.mock.lastCall?.[0].attemptId
    expect(attempt).toMatch(/^[a-f0-9]{32}$/u)
    expect(mcpConnections.MCPClientLogs).toHaveBeenCalledWith(attempt, true)
  })

  it('从 AI 侧栏管理定时任务，返回后保留聊天草稿', async () => {
    const user = userEvent.setup()
    let tasks: Task[] = []
    notificationAPI.ListTasks.mockImplementation(async () => tasks)
    notificationAPI.SaveTask.mockImplementation(async (task: Task) => {
      const saved = { ...task, id: 'daily', revision: task.revision + 1, next_at: Date.now() + 60_000 }
      tasks = [saved]
      return saved
    })
    const occurrence = 1700000000000
    notificationAPI.ListTaskSessionsPage.mockResolvedValue({ has_more: false, sessions: [{
      task_id: 'daily', session_id: 'task:daily', title: '晚间阅读', mode: 'same',
      latest_occurrence: occurrence, run_count: 1, latest_state: 'complete', preview: '已完成一次阅读提醒',
    }] })
    chat.ListScheduledConversations.mockResolvedValue([{
      id: 'task:daily', title: '晚间阅读', scheduledTaskId: 'daily', updatedAt: occurrence,
    }])
    chat.Messages.mockResolvedValue([{
      id: 'task-reply', role: 'assistant', text: '已完成一次阅读提醒', status: 'complete', modelName: '测试模型', tools: [],
    }])
    notificationAPI.DeleteTask.mockImplementation(async () => { tasks = [] })

    setup()
    chat.List.mockResolvedValue([])
    await user.click(await screen.findByRole('tab', { name: 'AI' }))
    await user.type(await screen.findByRole('textbox', { name: '消息' }), '未发送的草稿')
    const sidebar = within(await screen.findByRole('complementary', { name: 'AI 会话导航' }))
    const taskEntry = sidebar.getByRole('button', { name: '定时任务' })
    await user.click(taskEntry)
    expect(taskEntry).toHaveAttribute('aria-current', 'page')
    let manager = within(await screen.findByRole('region', { name: '定时任务' }))
    expect(screen.queryByRole('textbox', { name: '消息' })).not.toBeInTheDocument()
    await user.click(manager.getByRole('button', { name: '添加任务' }))
    const create = within(await screen.findByRole('dialog', { name: '添加定时任务' }))
    await user.type(create.getByRole('textbox', { name: '任务名称' }), '阅读提醒')
    await user.type(create.getByRole('textbox', { name: '任务指令（Prompt）' }), '读一篇文章')
    await user.click(create.getByRole('button', { name: '创建任务' }))
    expect(await manager.findByRole('heading', { name: '阅读提醒' })).toBeInTheDocument()

    await user.click(manager.getByRole('button', { name: '暂停' }))
    expect(await manager.findByRole('button', { name: '恢复' })).toBeInTheDocument()
    expect(notificationAPI.SaveTask).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'daily', enabled: false, revision: 1 }))
    await user.click(manager.getByRole('button', { name: '恢复' }))
    expect(await manager.findByRole('button', { name: '暂停' })).toBeInTheDocument()
    await user.click(manager.getByRole('button', { name: '编辑' }))
    const edit = within(await screen.findByRole('dialog', { name: '编辑定时任务' }))
    const name = edit.getByRole('textbox', { name: '任务名称' })
    await user.clear(name)
    await user.type(name, '晚间阅读')
    await user.click(edit.getByRole('button', { name: '保存修改' }))
    expect(await manager.findByRole('heading', { name: '晚间阅读' })).toBeInTheDocument()
    await user.click(manager.getByRole('button', { name: '会话列表' }))
    await user.click(await manager.findByRole('button', { name: /晚间阅读/ }))
    const timeline = within(await screen.findByRole('region', { name: '对话消息' }))
    expect(await timeline.findByText('已完成一次阅读提醒')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '返回定时任务' }))
    manager = within(await screen.findByRole('region', { name: '定时任务' }))
    await user.click(manager.getByRole('button', { name: '删除' }))
    const confirmation = within(await screen.findByRole('dialog', { name: '删除 晚间阅读？' }))
    await user.click(confirmation.getByRole('button', { name: '删除任务' }))
    expect(await manager.findByText('还没有定时任务')).toBeInTheDocument()
    expect(notificationAPI.DeleteTask).toHaveBeenCalledWith('daily', 4)
    await user.click(manager.getByRole('button', { name: '返回对话' }))
    const input = screen.getByRole('textbox', { name: '消息' })
    expect(input).toHaveValue('未发送的草稿')
    await user.clear(input)
    await user.type(input, '/schedule')
    await user.keyboard('{Enter}')
    expect(await screen.findByRole('region', { name: '定时任务' })).toBeInTheDocument()
    expect(chat.Send).not.toHaveBeenCalled()
  })

  it('新建 Skill 提供可保存的正文，并提示空正文错误', async () => {
    const user = userEvent.setup()
    setup()
    listSkills.mockResolvedValue([{ name: 'my-skill', description: '已有技能', enabled: true }])
    saveSkillPackage.mockRejectedValueOnce(new Error('SkillBodyRequired'))
    await user.click(await screen.findByRole('button', { name: '打开设置' }))
    await user.click(await screen.findByRole('button', { name: 'Skills' }, { timeout: 4000 }))
    await user.click(await screen.findByRole('tab', { name: /已安装/ }))
    const add = await screen.findByRole('button', { name: '添加 Skill' })
    await waitFor(() => expect(add).toBeEnabled())
    await user.click(add)
    const editor = await screen.findByRole('dialog', { name: '编辑 Skill' })
    const field = within(editor).getByRole<HTMLTextAreaElement>('textbox', { name: 'SKILL.md' })
    const template = field.value
    expect(template).toContain('name: my-skill-2')
    expect(template.split('\n---\n')[1].trim()).toContain('用简洁的中文列出主要观点')
    fireEvent.change(field, { target: { value: template.split('\n---\n')[0] + '\n---\n' } })
    await user.click(within(editor).getByRole('button', { name: '保存 Skill' }))
    expect(await within(editor).findByText('请在第二条 --- 下方填写 Skill 的正文。')).toBeInTheDocument()
    fireEvent.change(field, { target: { value: template } })
    await user.click(within(editor).getByRole('button', { name: '保存 Skill' }))
    await waitFor(() => expect(editor).not.toBeInTheDocument())
    expect(saveSkillPackage).toHaveBeenLastCalledWith(expect.objectContaining({ markdown: template, enabled: true }))
  })

  it('提示 Skill 解包超限，重新导入后通过预览 ID 保存', async () => {
    const user = userEvent.setup()
    setup()
    const markdown = '---\nname: faq\ndescription: 查阅常见问题\n---\n先阅读参考资料。'
    const resources = [{ path: 'references/faq.md', size: 12 }]
    importSkill.mockRejectedValueOnce(new Error('SkillArchiveExpandedTooLarge')).mockResolvedValueOnce({ markdown, resources, enabled: false, importId: 'preview' })
    await user.click(await screen.findByRole('button', { name: '打开设置' }))
    await user.click(await screen.findByRole('button', { name: 'Skills' }, { timeout: 4000 }))
    await user.click(await screen.findByRole('tab', { name: /已安装/ }))
    const importButton = await screen.findByRole('button', { name: '导入 Skill' })
    await user.click(importButton)
    expect(await screen.findByText(/ZIP 解压后超过 256 MiB/)).toBeInTheDocument()
    await user.click(importButton)
    const editor = within(await screen.findByRole('dialog', { name: '编辑 Skill' }))
    expect(editor.getByText('references')).toBeInTheDocument()
    expect(editor.getByText('faq.md')).toBeInTheDocument()
    expect(saveSkillPackage).not.toHaveBeenCalled()
    await user.click(editor.getByRole('button', { name: '保存 Skill' }))
    await waitFor(() => expect(saveSkillPackage).toHaveBeenCalledWith(expect.objectContaining({ markdown, importId: 'preview' })))
  })

  it('仅对非内置 Skill 显示在文件管理器中打开按钮并调用 OpenSkillDir', async () => {
    const user = userEvent.setup()
    setup()
    listSkills.mockResolvedValue([
      { name: 'theme-designer', description: '内置主题设计', enabled: true, builtin: true },
      { name: 'custom-skill', description: '自定义技能', enabled: true, builtin: false },
    ])
    openSkillDir.mockResolvedValue(undefined)
    await user.click(await screen.findByRole('button', { name: '打开设置' }))
    await user.click(await screen.findByRole('button', { name: 'Skills' }, { timeout: 4000 }))
    await user.click(await screen.findByRole('tab', { name: /已安装/ }))
    const revealButtons = await screen.findAllByRole('button', { name: '在文件管理器中显示' })
    expect(revealButtons).toHaveLength(1)
    await user.click(revealButtons[0])
    await waitFor(() => expect(openSkillDir).toHaveBeenCalledWith('custom-skill'))
  })

  it('用斜杠选择技能和模型，不将命令或路径误当成对方', async () => {
    const user = userEvent.setup()
    setup()
    chat.List.mockResolvedValue([{ id: 'slash-chat', title: '命令测试' }])
    chat.Messages.mockResolvedValue([])
    chat.Send.mockResolvedValue(undefined)
    listSkills.mockResolvedValue([{ name: 'reading-notes', description: '整理阅读笔记', enabled: true }])
    listAIConfiguration.mockResolvedValue({
      providers: [{ id: 'provider', name: '本地服务', enabled: true }],
      models: [
        { id: 'first', providerId: 'provider', name: 'first-model', displayName: '默认模型', enabled: true },
        { id: 'second', providerId: 'provider', name: 'second-model', displayName: '备用模型', enabled: true },
      ],
      assignments: [],
    })
    await user.click(await screen.findByRole('tab', { name: 'AI' }))
    const input = await screen.findByRole('textbox', { name: '消息' })
    await user.type(input, '/')
    expect(screen.getByRole('option', { name: '技能' }).querySelector('[data-meaning="blocks"]')).toBeInTheDocument()
    expect(screen.getByRole('option', { name: '计划模式' }).querySelector('[data-meaning="clipboard-check"]')).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: '关闭工具调用' })).not.toBeInTheDocument()
    const { choose } = await import('@/i18n')
    try {
      act(() => choose('en'))
      expect(screen.getByRole('listbox', { name: 'Slash commands' })).toBeVisible()
      await user.type(input, 'skills')
      expect(screen.getByRole('option', { name: 'Skills' })).toBeVisible()
      await user.keyboard('{Enter}')
      expect(await screen.findByRole('option', { name: 'reading-notes' })).toBeVisible()
      await user.keyboard('{Escape}')
    } finally {
      act(() => choose('zh-Hans'))
    }
    await user.type(input, 'skills')
    expect(screen.getByRole('option', { name: '技能' })).toBeInTheDocument()
    await user.keyboard('{Enter}')
    const skill = await screen.findByRole('option', { name: 'reading-notes' })
    expect(input).toHaveFocus()
    expect(document.getElementById(input.getAttribute('aria-controls')!)).toBeInTheDocument()
    await user.click(skill)
    expect(screen.getByRole('button', { name: '移除技能 reading-notes' })).toBeInTheDocument()
    expect(input).toHaveValue('')
    expect(chat.Send).not.toHaveBeenCalled()

    await user.type(input, '/model')
    await user.keyboard('{Enter}')
    await user.keyboard('{ArrowDown}')
    const highlighted = document.getElementById(input.getAttribute('aria-activedescendant')!)
    expect(highlighted).toHaveAccessibleName('备用模型')
    await user.keyboard('{Enter}')
    expect(screen.getByRole('button', { name: '聊天模型' })).toHaveTextContent('备用模型')
    await user.type(input, '/tmp/article.txt')
    expect(screen.queryByRole('listbox', { name: '斜杠命令' })).not.toBeInTheDocument()
    chat.Send.mockImplementationOnce(async () => {
      chat.Messages.mockResolvedValue([{ id: 'user-first', role: 'user', text: '/tmp/article.txt', status: 'complete',
        skills: [{ name: 'reading-notes', icon: 'book-text', color: '#112233' }] }])
    })
    await user.keyboard('{Enter}')
    await waitFor(() => expect(chat.Send).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      conversationId: 'slash-chat', modelId: 'second', text: '/tmp/article.txt', skills: ['reading-notes'],
    })))
    expect(await screen.findByRole('list', { name: '已应用技能' })).toHaveTextContent('reading-notes')
    await waitFor(() => expect(screen.queryByRole('button', { name: '移除技能 reading-notes' })).not.toBeInTheDocument())
    await user.type(input, '下一条消息{Enter}')
    await waitFor(() => expect(chat.Send).toHaveBeenCalledTimes(2))
    expect(chat.Send.mock.calls[1][0]).not.toHaveProperty('skills')
  })

  it('新建会话分组可关联多个目录并独立收起侧栏层级', async () => {
    const user = userEvent.setup()
    setup()
    chat.PickGroupFolders.mockResolvedValue(['/work/one', '/work/two'])
    chat.SaveGroup.mockImplementation(async () => {
      const group = { id: 'work', name: '工作' }
      chat.Groups.mockResolvedValue([group])
      return group
    })
    chat.GroupConversations.mockResolvedValue([{ id: 'grouped', groupId: 'work', title: '组内会话' }])
    chat.List.mockResolvedValue([{ id: 'ungrouped', title: '普通会话' }])
    chat.Messages.mockResolvedValue([])
    await user.click(await screen.findByRole('tab', { name: 'AI' }))
    await user.click(await screen.findByRole('button', { name: '新建分组' }))
    const dialog = within(await screen.findByRole('dialog', { name: '新建会话分组' }))
    await user.type(dialog.getByRole('textbox', { name: '分组名称' }), '工作')
    await user.click(dialog.getByRole('button', { name: '添加文件夹' }))
    expect(await dialog.findByText('/work/two')).toBeVisible()
    await user.click(dialog.getByRole('button', { name: '创建分组' }))
    expect(chat.SaveGroup).toHaveBeenCalledWith(expect.objectContaining({ name: '工作', folders: ['/work/one', '/work/two'] }))
    const group = await screen.findByRole('button', { name: '工作' })
    expect(group.querySelectorAll('svg')).toHaveLength(1)
    expect(group.querySelector('[data-meaning="folder"] svg')).toBeInTheDocument()
    const grouped = await screen.findByRole('button', { name: '组内会话' })
    const ungrouped = await screen.findByRole('button', { name: '普通会话' })
    expect(grouped.querySelector('svg')).toBeNull()
    expect(ungrouped.querySelector('svg')).toBeNull()
    const groups = screen.getByRole('button', { name: '分组' })
    expect(groups.lastElementChild).toHaveClass('lucide-chevron-right')
    await user.click(grouped)
    await user.keyboard('{ArrowUp}')
    expect(group).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(group).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('button', { name: '组内会话' })).not.toBeInTheDocument()
    const history = screen.getByRole('button', { name: '会话' })
    expect(history.lastElementChild).toHaveClass('lucide-chevron-right')
    await user.click(history)
    expect(history).toHaveAttribute('aria-expanded', 'false')
    await user.click(groups)
    expect(screen.queryByRole('button', { name: '工作' })).not.toBeInTheDocument()
    await user.click(history)
    await user.click(groups)
    await user.click(screen.getByRole('button', { name: '工作' }))
    await user.click(await screen.findByRole('button', { name: '组内会话' }))
    await user.click(screen.getByRole('button', { name: '新对话' }))
    const groupContext = screen.getByRole('group', { name: '新对话分组' })
    expect(groupContext).toHaveTextContent('工作')
    const composer = screen.getByRole('textbox', { name: '消息' })
    await user.type(composer, '保留草稿')
    await user.click(within(groupContext).getByRole('button', { name: '取消新对话的分组' }))
    expect(groupContext).not.toBeInTheDocument()
    expect(composer).toHaveValue('保留草稿')
    expect(composer).toHaveFocus()
    chat.SetGroupArchived.mockImplementation(async (_id: string, archived: boolean) => {
      const work = { id: 'work', name: '工作' }
      chat.Groups.mockResolvedValue(archived ? [] : [work])
      chat.ArchivedGroups.mockResolvedValue(archived ? [work] : [])
    })
    fireEvent.contextMenu(screen.getByRole('button', { name: '工作' }))
    await user.click(await screen.findByRole('menuitem', { name: '归档分组' }))
    await waitFor(() => expect(screen.queryByRole('button', { name: '工作' })).not.toBeInTheDocument())
    expect(chat.SetGroupArchived).toHaveBeenCalledWith('work', true)
    await user.click(screen.getByRole('button', { name: 'AI 设置' }))
    await user.click(await screen.findByRole('button', { name: '归档管理' }, { timeout: 4000 }))
    await user.click(await screen.findByRole('tab', { name: '分组' }))
    await user.click(await screen.findByRole('button', { name: '恢复分组 工作' }))
    expect(await screen.findByText('暂无已归档分组')).toBeInTheDocument()
    expect(chat.SetGroupArchived).toHaveBeenLastCalledWith('work', false)
  })

  it('显示本轮生效的工具上限，并从提示打开独立的聊天限额设置', async () => {
    const user = userEvent.setup()
    setup()
    chat.List.mockResolvedValue([{ id: 'limited', title: '上限测试' }])
    chat.Messages.mockResolvedValue([{ id: 'limited-reply', role: 'assistant', text: '已有回复', status: 'failed', modelName: '测试模型',
      errorCode: 'AgentLimitExceeded', details: { durationMs: 100, rounds: 1, limit: { kind: 'tool_calls', value: 42 } } }])
    await user.click(await screen.findByRole('tab', { name: 'AI' }))
    expect(await screen.findByText(/工具调用上限（42 次）/)).toBeVisible()
    expect(screen.getByText('已有回复')).toBeVisible()
    await user.click(screen.getByRole('button', { name: '在设置中修改上限' }))
    const rounds = await screen.findByRole('spinbutton', { name: '模型轮次上限' })
    expect(rounds).toHaveValue(200)
    expect(screen.getByRole('spinbutton', { name: '工具调用次数上限' })).toHaveValue(300)
    await user.clear(rounds)
    await user.type(rounds, '125{Enter}')
    await waitFor(() => expect(api.update).toHaveBeenCalledWith(expect.objectContaining({
      chat_max_model_rounds: 125, chat_max_tool_calls: 300,
    }), expect.any(Number)))
  })

  it('会话列表读取失败时不添加提示或触发再次读取', async () => {
    const { client } = setup()
    chat.List.mockRejectedValue(new Error('StorageError'))
    await userEvent.click(await screen.findByRole('tab', { name: 'AI' }))
    const sidebar = await screen.findByRole('complementary', { name: 'AI 会话导航' })
    await waitFor(() => expect(client.getQueryState(['chat', 'conversations', 'global', ''])?.status).toBe('error'))
    expect(sidebar).not.toHaveTextContent('会话暂时无法读取')
    expect(within(sidebar).queryByRole('button', { name: '重新读取历史' })).not.toBeInTheDocument()
    expect(chat.List).toHaveBeenCalledTimes(1)
  })

  it('悬停上下文圆环查看用量并在回复结束后更新', async () => {
    const user = userEvent.setup()
    setup()
    chat.List.mockResolvedValue([{ id: 'context-chat', title: '会话记录' }])
    chat.Messages.mockResolvedValue([])
    const status = {
      budget: { context: 2048, inputLimit: 1500, outputReserve: 500, estimated: false },
      history: 1, used: 375, contextAfter: 0, summary: '', pins: [], lastInput: 0, autoCompact: false, lastModel: '',
    }
    chat.ContextStatus.mockResolvedValue(status)
    listAIConfiguration.mockResolvedValue({
      providers: [{ id: 'provider', name: '本地服务', enabled: true }],
      models: [{ id: 'model', providerId: 'provider', name: 'model', displayName: '模型', enabled: true }],
      assignments: [],
    })
    await user.click(await screen.findByRole('tab', { name: 'AI' }))
    const sidebar = await screen.findByRole('complementary', { name: 'AI 会话导航' })
    expect(await within(sidebar).findByRole('button', { name: '会话记录' })).toBeInTheDocument()
    expect(within(sidebar).queryByRole('button', { name: '重新读取历史' })).not.toBeInTheDocument()
    const ring = screen.getByRole('button', { name: '会话上下文' })
    await waitFor(() => expect(ring).toHaveAccessibleDescription('已占用输入预算 25%（估算）'))
    expect(ring).toHaveTextContent(/^$/)
    expect(ring.querySelector('circle[pathLength]')).toHaveAttribute('stroke-dasharray', '25 100')
    await user.hover(ring)
    expect(await screen.findByText('375 / 1,500')).toBeInTheDocument()
    chat.ContextStatus.mockResolvedValue({ ...status, used: 750 })
    const runtime: { dispatchWailsEvent: (event: { name: string; data: UpdateEvent }) => void } = Reflect.get(window, '_wails')
    act(() => runtime.dispatchWailsEvent({ name: FealdhordChatUpdate, data: { conversationId: 'context-chat', messageId: 'reply', offset: 0, delta: '', done: true } }))
    expect(await screen.findByText('750 / 1,500')).toBeInTheDocument()
    expect(ring.querySelector('circle[pathLength]')).toHaveAttribute('stroke-dasharray', '50 100')
    await user.click(ring)
    expect(await screen.findByRole('dialog', { name: '会话上下文' })).toBeInTheDocument()
    expect(screen.queryByText('750 / 1,500')).not.toBeInTheDocument()
    const dialog = screen.getByRole('dialog', { name: '会话上下文' })
    const draft = within(dialog).getByLabelText('保留给模型的摘要（可选）')
    const generate = within(dialog).getByRole('button', { name: '用当前模型生成摘要' })
    await user.type(draft, '自己整理的摘要')
    const { choose } = await import('@/i18n')
    try {
      act(() => choose('de'))
      expect(within(dialog).getByText('1.500')).toBeInTheDocument()
      expect(within(dialog).getByLabelText('Zusammenfassung für das Modell (optional)')).toHaveValue('自己整理的摘要')
    } finally {
      act(() => choose('zh-Hans'))
      localStorage.removeItem('fealdhord.ui-language')
    }
    chat.GenerateContextSummary.mockRejectedValueOnce(new Error('ContextSummaryInvalid'))
    await user.click(generate)
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('模型返回的内容无法用作摘要')
    expect(draft).toHaveValue('自己整理的摘要')
    expect(chat.SaveContext).not.toHaveBeenCalled()
    chat.GenerateContextSummary.mockResolvedValueOnce('已整理的摘要')
    await user.click(generate)
    await waitFor(() => expect(draft).toHaveValue('已整理的摘要'))
  })

  it('失败后保留正文处理期间的自动重试次数', async () => {
    const user = userEvent.setup()
    setup()
    chat.List.mockResolvedValue([{ id: 'retry-history', title: '重试记录' }])
    chat.Messages.mockResolvedValue([{
      id: 'failed-reply', role: 'assistant', text: '已查找文章。', modelName: '模型',
      status: 'failed', errorCode: 'ProviderProtocolError',
      details: {
        durationMs: 1200, rounds: 2, reasoningEffort: '',
        work: { durationMs: 1100, reasoningObserved: false, retryCount: 2 },
      },
    }])
    await user.click(await screen.findByRole('tab', { name: 'AI' }))
    expect(await screen.findByText(/回复失败.*已自动重试 2 次/)).toBeInTheDocument()
    expect(screen.queryByText(/正在重试/)).not.toBeInTheDocument()
  })

  it('全局 AI 工作区切换会话和本轮模型，停止后返回原阅读位置', { timeout: 15000 }, async () => {
    const user = userEvent.setup()
    api.get.mockResolvedValue({ preferences: preferencesFixture({ chat_approval_mode: 'custom' }), revision: 0 })
    const { client, container } = setup(true)
    await user.click(await screen.findByRole('button', { name: '打开文章：测试文章 0' }))
    const prose = container.querySelector<HTMLElement>('.reader-content')!
    prose.scrollTop = 430
    fireEvent.scroll(prose)
    const opener = screen.getByRole('tab', { name: 'AI' })
    const rows: Message[] = []
    const publish = (data: UpdateEvent) => {
      const runtime: { dispatchWailsEvent: (event: { name: string; data: UpdateEvent }) => void } = Reflect.get(window, '_wails')
      act(() => runtime.dispatchWailsEvent({ name: FealdhordChatUpdate, data }))
    }
    chat.List.mockResolvedValue([{ id: 'history', title: '已有会话' }])
    chat.Create.mockImplementation(async () => {
      const created = { id: 'new', title: '第一条' }
      chat.List.mockResolvedValue([{ id: 'history', title: '已有会话' }, created])
      return created
    })
    chat.Messages.mockImplementation(async (id: string) => id === 'new' ? [...rows] : [{
      id: 'old', role: 'assistant', text: '历史回复', modelName: '默认模型', status: 'complete',
    }])
    chat.Send.mockImplementation(async ({ modelId, text }: SendInput) => {
      const base = { errorCode: '', createdAt: 0, tools: [] }
      rows.push({ ...base, id: text, role: 'user', text, modelName: '', status: 'complete' })
      rows.push({ ...base, id: `${text}-reply`, role: 'assistant', text: `${text}回复`, modelName: modelId ?? '', status: 'running' })
    })
    chat.Cancel.mockImplementation(async () => { rows[3] = { ...rows[3], status: 'cancelled' } })
    listAIConfiguration.mockResolvedValue({
      providers: [{ id: 'provider', name: '本地服务', enabled: true }],
      models: [
        { id: 'first', providerId: 'provider', name: 'default-model', displayName: '默认模型', enabled: true,
          reasoningLevels: [{ label: '推理增强', value: 'deep-custom' }] },
        { id: 'second', providerId: 'provider', name: 'alternate-model', displayName: '备用模型', enabled: true,
          reasoningLevels: [{ label: '轻量', value: 'lite' }] },
        { id: 'third', providerId: 'provider', name: 'simple-model', displayName: '基础模型', enabled: true },
      ],
      assignments: [{ task: 'chat', modelId: 'first' }],
    })

    await user.click(opener)
    const sidebar = await screen.findByRole('complementary', { name: 'AI 会话导航' })
    expect(screen.queryByRole('complementary', { name: '主导航' })).not.toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'AI 助手' })).not.toBeInTheDocument()
    expect(await screen.findByText('历史回复')).toBeInTheDocument()
    expect(within(sidebar).getByRole('button', { name: '新对话' }))
      .toHaveAttribute('aria-keyshortcuts', 'Control+Shift+N')
    await user.keyboard('{Control>}{Shift>}N{/Shift}{/Control}')
    expect(screen.queryByText('历史回复')).not.toBeInTheDocument()
    expect(chat.Create).not.toHaveBeenCalled()
    const input = screen.getByRole('textbox', { name: '消息' })
    expect(input).toHaveFocus()
    const model = screen.getByRole('button', { name: '聊天模型' })
    expect(model).toHaveTextContent('默认模型')
    expect(model).not.toHaveTextContent('本地服务')
    expect(screen.queryByRole('button', { name: '思考强度' })).not.toBeInTheDocument()
    await user.click(model)
    const modelPanel = screen.getByRole('dialog', { name: '模型与推理等级' })
    const reasoningButton = within(modelPanel).getByRole('button', { name: '推理等级' })
    await user.click(reasoningButton)
    await user.click(screen.getByRole('option', { name: '推理增强' }))
    await user.keyboard('{Escape}')
    expect(model).toHaveTextContent('默认模型推理增强')
    await user.type(input, '第一条')
    const send = screen.getByRole('button', { name: '发送' })
    const approval = screen.getByRole('button', { name: '审批方式' })
    expect(approval).toHaveAccessibleDescription('自定义权限')
    expect(screen.queryByRole('button', { name: '可调用工具' })).not.toBeInTheDocument()
    await user.click(approval)
    expect(screen.getByRole('combobox', { name: '搜索审批方式' })).toHaveFocus()
    for (const [label, meaning] of [['需要审批', 'clipboard-check'], ['绕过审批', 'key'], ['拒绝审批', 'x'], ['自定义权限', 'sliders-horizontal']]) {
      expect(screen.getByRole('option', { name: label }).firstElementChild).toHaveAttribute('data-meaning', meaning)
    }
    await user.click(screen.getByRole('option', { name: '绕过审批' }))
    expect(approval).toHaveAccessibleDescription(/绕过审批/)
    expect(send).toHaveClass('rounded-full')
    expect(send).toHaveTextContent(/^$/)
    expect(send.parentElement).toBe(model.parentElement)
    await user.click(send)
    const firstReply = (await screen.findByText('第一条回复')).closest('section')!
    expect(within(firstReply).queryByRole('group', { name: '回复操作' })).not.toBeInTheDocument()
    expect(chat.Send).toHaveBeenLastCalledWith(expect.objectContaining({ conversationId: 'new', modelId: 'first', reasoningEffort: 'deep-custom', text: '第一条', approvalMode: 'bypass' }))
    rows[1] = { ...rows[1], status: 'complete' }
    publish({ conversationId: 'new', messageId: rows[1].id, offset: rows[1].text.length, delta: '', done: true })
    await waitFor(() => expect(screen.queryByRole('button', { name: '停止回复' })).not.toBeInTheDocument())
    expect(within(firstReply).getByRole('group', { name: '回复操作' })).toBeInTheDocument()

    await user.click(model)
    const switchPanel = screen.getByRole('dialog', { name: '模型与推理等级' })
    await user.click(within(switchPanel).getByRole('button', { name: '选择模型' }))
    await user.paste('alternate-model')
    const alternate = screen.getByRole('option', { name: '备用模型 · 本地服务 · alternate-model' })
    expect(alternate).toHaveTextContent('备用模型')
    await user.click(alternate)
    expect(within(switchPanel).getByRole('button', { name: '推理等级' })).toHaveTextContent('使用服务默认')
    await user.keyboard('{Escape}')
    expect(model).toHaveTextContent(/^备用模型$/)
    await user.type(input, '第二条{Enter}')
    expect(await screen.findByText('第二条回复')).toBeInTheDocument()
    expect(screen.queryByText('正在回复…')).not.toBeInTheDocument()
    const timeline = screen.getByRole('region', { name: '对话消息' })
    Object.defineProperties(timeline, { scrollHeight: { value: 900 }, clientHeight: { value: 300 } })
    timeline.scrollTop = 100
    fireEvent.scroll(timeline)
    await user.click(screen.getByRole('button', { name: '回到最新' }))
    expect(timeline.scrollTop).toBe(900)
    expect(timeline).toHaveFocus()
    expect(screen.queryByRole('button', { name: '回到最新' })).not.toBeInTheDocument()
    const reply = rows[3]
    const secondReply = screen.getByText('第二条回复').closest('section')!
    const update = { conversationId: 'new', messageId: reply.id, offset: reply.text.length, delta: '🙂继续', done: false }
    publish({ ...update, conversationId: 'history' })
    expect(screen.queryByText('第二条回复🙂继续')).not.toBeInTheDocument()
    publish(update)
    expect(secondReply).toHaveTextContent('第二条回复🙂继续')
    publish(update)
    act(() => client.setQueryData(['chat', 'messages', 'new'], [...rows]))
    expect(secondReply).toHaveTextContent('第二条回复🙂继续')
    rows[3] = { ...reply, text: reply.text + update.delta + '输出' }
    // Recover a dropped event from a snapshot, then apply an overlapping event.
    const outputOffset = rows[3].text.length
    publish({ ...update, offset: outputOffset, delta: '完成' })
    expect(secondReply).not.toHaveTextContent('输出完成')
    act(() => client.setQueryData(['chat', 'messages', 'new'], [...rows]))
    publish({ ...update, offset: outputOffset - 2, delta: '输出完成' })
    expect(secondReply).toHaveTextContent('第二条回复🙂继续输出完成')
    expect(chat.Send).toHaveBeenLastCalledWith(expect.objectContaining({ conversationId: 'new', modelId: 'second', text: '第二条' }))
    expect(chat.Send.mock.lastCall?.[0]).not.toHaveProperty('reasoningEffort')
    expect(chat.Create).toHaveBeenCalledExactlyOnceWith({ kind: 'global', id: '' }, '第一条')
    await user.click(screen.getByRole('button', { name: '停止回复' }))
    expect(await screen.findByText('已取消')).toBeInTheDocument()
    expect(chat.Cancel).toHaveBeenCalledExactlyOnceWith('new')
    await user.click(model)
    const simplePanel = screen.getByRole('dialog', { name: '模型与推理等级' })
    await user.click(within(simplePanel).getByRole('button', { name: '选择模型' }))
    await user.click(screen.getByRole('option', { name: '基础模型 · 本地服务 · simple-model' }))
    expect(within(simplePanel).getByRole('button', { name: '推理等级' })).toBeDisabled()
    await user.keyboard('{Escape}')
    expect(model).toHaveTextContent(/^基础模型$/)
    await waitFor(() => expect(api.update).toHaveBeenLastCalledWith(expect.objectContaining({ chat_model_id: 'third' }), expect.any(Number)))
    expect(screen.queryByRole('dialog', { name: '模型与推理等级' })).not.toBeInTheDocument()
    await user.click(within(sidebar).getByRole('button', { name: '已有会话' }))
    expect(await screen.findByText('历史回复')).toBeInTheDocument()
    expect(within(sidebar).queryByRole('button', { name: '阅读' })).not.toBeInTheDocument()
    const reading = screen.getByRole('tab', { name: '文章' })
    await user.click(reading)
    await waitFor(() => expect(reading).toHaveFocus())
    expect(container.querySelector('.reader-content')).toBe(prose)
    expect(prose.scrollTop).toBe(430)

    await user.click(opener)
    const workspace = await screen.findByRole('main', { name: 'AI 助手工作区' })
    expect(await within(workspace).findByRole('button', { name: '聊天模型' })).toHaveTextContent(/^基础模型$/)
    await user.click(screen.getByRole('button', { name: '折叠侧栏' }))
    expect(screen.queryByRole('complementary', { name: 'AI 会话导航' })).not.toBeInTheDocument()
    expect(within(workspace).queryByRole('button', { name: '阅读' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '展开侧栏' }))
    await user.click(screen.getByRole('tab', { name: '文章' }))
    expect(screen.queryByRole('main', { name: 'AI 助手工作区' })).not.toBeInTheDocument()
  })

  it('工作区 Tab 支持方向键切换焦点，并保留生成中的会话和草稿', async () => {
    const user = userEvent.setup()
    chat.List.mockResolvedValue([{ id: 'first', title: '第一个会话' }, { id: 'running', title: '正在生成的会话' }])
    chat.Messages.mockImplementation(async (id: string) => id === 'running' ? [{
      id: 'reply', role: 'assistant', status: 'running', text: '正在生成的回复', modelName: '测试模型', errorCode: '',
    }] : [])
    setup()
    const tabList = await screen.findByRole('tablist', { name: '工作区' })
    const footer = within(tabList.closest('footer')!)
    expect(footer.getByRole('button', { name: '打开设置' })).toBeVisible()
    const articles = within(tabList).getByRole('tab', { name: '文章', selected: true })
    const aiTab = within(tabList).getByRole('tab', { name: 'AI', selected: false })
    expect(within(tabList).getAllByRole('tab')).toEqual([articles, aiTab])
    expect(articles.querySelector('.animated-glyph')).toHaveAttribute('data-meaning', 'book')
    expect(aiTab.querySelector('.animated-glyph')).toHaveAttribute('data-meaning', 'bot-message-square')
    expect(tabList).toHaveTextContent(/^$/)
    await user.hover(articles)
    expect(await screen.findByRole('tooltip', { name: '文章' })).toBeVisible()
    await user.unhover(articles)
    articles.focus()
    await user.keyboard('{ArrowRight}')
    await waitFor(() => expect(aiTab).toHaveFocus())
    await user.keyboard('{Enter}')
    expect(aiTab).toHaveAttribute('aria-selected', 'true')
    expect(await screen.findByRole('main', { name: 'AI 助手工作区' })).toBeVisible()
    expect(footer.getByRole('button', { name: 'AI 设置' })).toBeVisible()
    expect(aiTab).toHaveFocus()
    await user.click(await screen.findByRole('button', { name: '正在生成的会话' }))
    const composer = screen.getByRole('textbox', { name: '消息' })
    expect(await screen.findByText('正在生成的回复')).toBeVisible()
    await user.type(composer, '保留草稿')
    await user.click(articles)
    expect(articles).toHaveAttribute('aria-selected', 'true')
    expect(screen.queryByRole('main', { name: 'AI 助手工作区' })).not.toBeInTheDocument()
    await user.click(aiTab)
    expect(await screen.findByText('正在生成的回复')).toBeVisible()
    expect(screen.getByRole('textbox', { name: '消息' })).toHaveValue('保留草稿')
    expect(chat.Cancel).not.toHaveBeenCalled()
  })

  it('阅读和 AI 双向切换时两栏同步淡入淡出', async () => {
    api.get.mockResolvedValue({ preferences: preferencesFixture({ animation: 'full' }), revision: 0 })
    chat.List.mockResolvedValue([{ id: 'history', title: '已有会话' }])
    chat.Messages.mockResolvedValue([])
    const { container } = setup()
    const readingMain = await screen.findByRole('region', { name: '文章浏览' })
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'AI' }), { button: 0 })

    const main = await screen.findByRole('main', { name: 'AI 助手工作区' })
    const sidebar = screen.getByRole('complementary', { name: 'AI 会话导航' })
    const expectIntermediateOpacity = () => {
      for (const pane of [main, sidebar]) {
        expect(Number(pane.style.opacity)).toBeGreaterThan(0)
        expect(Number(pane.style.opacity)).toBeLessThan(1)
        expect(pane.style.getPropertyValue('--workspace-mode-offset')).toBe('')
      }
    }
    await waitFor(expectIntermediateOpacity, { interval: 10 })
    expect(readingMain.closest('main')).toHaveAttribute('inert')
    await waitFor(() => expect(sidebar.style.opacity).toBe('1'))

    expect(await within(sidebar).findByRole('button', { name: '已有会话' })).toBeVisible()

    fireEvent.mouseDown(screen.getByRole('tab', { name: '文章' }), { button: 0 })
    expect(main).toHaveAttribute('inert')
    expect(sidebar).toHaveAttribute('inert')
    expect(readingMain.closest('main')).not.toHaveAttribute('inert')
    await waitFor(expectIntermediateOpacity, { interval: 10 })
    await waitFor(() => expect(main.style.opacity).toBe('0'))
    expect(container.querySelector('.chat-workspace')).toBe(main)
    expect(screen.queryByRole('complementary', { name: 'AI 会话导航' })).not.toBeInTheDocument()
  })

  it('新模型预填四档，删掉一档并添加自定义档位后可以重新编辑', async () => {
    const user = userEvent.setup()
    const providers = [{ id: 'provider', name: '本地服务', protocol: 'chat_completions', enabled: true, revision: 0 }]
    listAIConfiguration.mockResolvedValue({ providers, models: [], assignments: [] })
    saveAIModel.mockImplementation(async input => {
      const saved = { ...input, id: 'saved', revision: 1,
        metadata: { context: 256000, modalities: ['text', 'image'], source: 'Pi', promptPrice: 0, referencePrice: true },
      }
      listAIConfiguration.mockResolvedValue({ providers, models: [saved], assignments: [] })
      return saved
    })
    setup()
    await user.click(await screen.findByRole('button', { name: '打开设置' }))
    await user.click(await screen.findByRole('button', { name: '服务与模型' }, { timeout: 4000 }))
    await user.click(await screen.findByRole('button', { name: '添加模型' }))
    const levels = within(screen.getByRole('group', { name: '思考档位' }))
    expect(levels.getAllByRole('textbox', { name: '参数值' }).map(input => (input as HTMLInputElement).value))
      .toEqual(['low', 'medium', 'high', 'xhigh'])
    await user.type(screen.getByRole('textbox', { name: '模型 ID' }), 'example-model')
    await user.type(screen.getByLabelText('显示名称', { selector: '#ai-model-display' }), '实验模型')
    await user.click(levels.getByRole('button', { name: '删除档位 中' }))
    await user.click(levels.getByRole('button', { name: '添加档位' }))
    await user.type(levels.getAllByRole('textbox', { name: '显示名称' }).at(-1)!, '深度')
    await user.type(levels.getAllByRole('textbox', { name: '参数值' }).at(-1)!, 'custom_max')
    const { choose } = await import('@/i18n')
    try {
      act(() => choose('en'))
      expect(levels.getAllByRole('textbox', { name: 'Display name' }).map(input => (input as HTMLInputElement).value))
        .toEqual(['Low', 'High', 'Extra high', '深度'])
      expect(levels.getAllByRole('textbox', { name: 'Parameter value' }).map(input => (input as HTMLInputElement).value))
        .toEqual(['low', 'high', 'xhigh', 'custom_max'])
      expect(saveAIModel).not.toHaveBeenCalled()
    } finally {
      act(() => choose('zh-Hans'))
      localStorage.removeItem('fealdhord.ui-language')
    }
    await user.click(screen.getByRole('button', { name: '保存模型' }))
    expect(saveAIModel).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      reasoningLevels: [{ label: '低', value: 'low' }, { label: '高', value: 'high' },
        { label: '超高', value: 'xhigh' }, { label: '深度', value: 'custom_max' }],
    }))
    expect(screen.queryByText('已保存', { exact: true })).not.toBeInTheDocument()
    const models = screen.getByRole('region', { name: '模型' })
    expect(await within(models).findByText('实验模型')).toBeInTheDocument()
    const inputCapability = within(models).getByRole('img', { name: '图片' })
    expect(screen.queryByText('目录参考价 / 百万令牌')).not.toBeInTheDocument()
    await user.hover(inputCapability)
    expect(await screen.findByText('目录参考价 / 百万令牌')).toBeInTheDocument()
    expect(screen.getByText('Pi')).toBeInTheDocument()
    await user.click(await within(models).findByRole('button', { name: '编辑' }))
    expect(screen.getByRole('button', { name: '删除档位 深度' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '删除档位 中' })).not.toBeInTheDocument()
  })

  it('回复操作复制正文、按消息分支并在弹窗显示详情', async () => {
    const user = userEvent.setup()
    chat.List.mockResolvedValue([{ id: 'source', title: '原始会话' }])
    chat.Messages.mockImplementation(async (id: string) => [{
      id: id === 'source' ? 'reply' : 'branch-reply', role: 'assistant', status: 'complete', modelName: '测试 DeepSeek',
      text: id === 'source' ? '**回复内容**' : '分支内容',
      details: { durationMs: 1234, rounds: 2, reasoningEffort: '低', inputTokens: 3500, cachedInputTokens: 0, outputTokens: 27,
        firstTokenMs: 320, outputTokensPerSecond: 29.54 },
    }])
    chat.Branch.mockResolvedValue({ id: 'branch', title: '分支会话' })
    setup()
    await user.click(await screen.findByRole('tab', { name: 'AI' }))
    expect(await screen.findByText('回复内容')).toBeInTheDocument()
    expect(screen.queryByText('测试 DeepSeek')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '复制回复' }))
    expect(host.copy).toHaveBeenCalledWith('**回复内容**')
    await user.click(screen.getByRole('button', { name: '查看回复详情' }))
    const details = within(await screen.findByRole('dialog', { name: '回复详情' }))
    for (const value of ['测试 DeepSeek', '1.23 秒', '0.32 秒', '29.54 token/s', '2', '低', '3,500', '0', '27']) {
      expect(details.getByText(value)).toBeInTheDocument()
    }
    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: '分支到新聊天' }))
    expect(chat.Branch).toHaveBeenCalledWith('source', 'reply')
    expect(await screen.findByText('分支内容')).toBeInTheDocument()
  })

  it('流式回复在首字前显示思考和工具步骤，结束后折叠工作过程', async () => {
    const user = userEvent.setup()
    const running: Message = { id: 'reply', role: 'assistant', text: '', modelName: '模型', status: 'running', errorCode: '', createdAt: 0 }
    chat.List.mockResolvedValue([{ id: 'history', title: '历史会话' }])
    chat.Messages.mockResolvedValue([running])
    const { client } = setup()
    await user.click(await screen.findByRole('tab', { name: 'AI' }))
    const timeline = await screen.findByRole('region', { name: '对话消息' })
    expect(await within(timeline).findByRole('status')).toHaveTextContent('正在思考')

    const work = { durationMs: 1450, reasoningObserved: true, reasoningSummary: '查找相关报道。', reasoningText: '先检索本地文章库。',
      tools: [{ name: 'article_search', status: 'running' }] }
    const details = { durationMs: 0, rounds: 0, reasoningEffort: '', work }
    act(() => client.setQueryData(['chat', 'messages', 'history'], [{ ...running, details }]))
    expect(await screen.findByRole('button', { name: '搜索文章中' })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('list', { name: '工具活动' })).toHaveTextContent('搜索文章中')

    act(() => client.setQueryData(['chat', 'messages', 'history'], [{
      ...running, text: '这是搜索结果。', status: 'complete',
      details: { ...details, work: { ...work, durationMs: 3_664_500,
        tools: [{ name: 'article_search', status: 'completed', arguments: '{"query":"科技"}', result: '找到 3 篇报道' }] } },
    }]))
    const process = await screen.findByRole('button', { name: '用时 1 小时 1 分钟 5 秒' })
    expect(process).toHaveAttribute('aria-expanded', 'false')
    expect(within(timeline).queryByRole('status')).not.toBeInTheDocument()
    expect(screen.queryByRole('list', { name: '工具活动' })).not.toBeInTheDocument()
    process.focus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('list', { name: '工具活动' })).toHaveTextContent('搜索文章已完成')
    expect(screen.getByText('查找相关报道。')).toBeVisible()
    expect(screen.getByText('先检索本地文章库。')).toBeVisible()
    const tool = screen.getByRole('button', { name: '搜索文章 已完成' })
    expect(tool).toHaveAttribute('aria-expanded', 'false')
    await user.click(tool)
    expect(screen.getByText('{"query":"科技"}')).toBeVisible()
    expect(screen.getByText('找到 3 篇报道')).toBeVisible()
  })

  it('历史回复默认折叠总耗时，展开后按位置穿插正文与活动摘要', async () => {
    const user = userEvent.setup()
    const introduction = '先搜索🙂。'
    const conclusion = '这是搜索结果。'
    chat.List.mockResolvedValue([{ id: 'history', title: '历史会话' }])
    chat.Messages.mockResolvedValue([{
      id: 'reply', role: 'assistant', text: introduction + conclusion, modelName: '模型', status: 'complete',
      details: { durationMs: 2000, rounds: 2, reasoningEffort: '', work: {
        durationMs: 1500, reasoningObserved: true, reasoningText: '调用前的推理调用后的推理',
        positions: [
          { offset: introduction.length, summaryEnd: 0, reasoningEnd: 6, toolEnd: 0, durationMs: 100 },
          { offset: introduction.length, summaryEnd: 0, reasoningEnd: 6, toolEnd: 1, durationMs: 1000 },
          { offset: introduction.length, summaryEnd: 0, reasoningEnd: 12, toolEnd: 1, durationMs: 1500 },
        ],
        tools: [{ name: 'article_search', status: 'completed' }],
      } },
    }])
    setup()
    await user.click(await screen.findByRole('tab', { name: 'AI' }))
    const process = await screen.findByRole('button', { name: '用时 2 秒' })
    expect(process).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByText(conclusion)).toBeVisible()
    expect(screen.queryByText(introduction)).not.toBeInTheDocument()
    await user.click(process)
    const activity = screen.getByRole('button', { name: '搜索了文章' })
    expect(screen.getByText(introduction).compareDocumentPosition(activity) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(activity.compareDocumentPosition(screen.getByText(conclusion)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    await user.click(activity)
    const tools = screen.getByRole('list', { name: '工具活动' })
    expect(tools).toHaveTextContent('搜索文章已完成')
    expect(screen.getByText('调用前的推理').compareDocumentPosition(tools) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(tools.compareDocumentPosition(screen.getByText('调用后的推理')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it.each(['composer', 'dialog'] as const)('按偏好在 %s 中显示命令审批并保留草稿', async presentation => {
    const user = userEvent.setup()
    api.get.mockResolvedValue({ preferences: preferencesFixture({ chat_approval_presentation: presentation }), revision: 0 })
    chat.List.mockResolvedValue([{ id: 'history', title: '历史会话' }])
    chat.Messages.mockResolvedValue([])
    const { client } = setup()
    await user.click(await screen.findByRole('tab', { name: 'AI' }))
    const textarea = await screen.findByRole('textbox', { name: '消息' })
    await user.type(textarea, '保留这份草稿')
    expect(screen.getByRole('button', { name: '审批方式' })).toHaveTextContent('需要审批')
    const command = 'printf "%s" "保留完整命令"\nprintf "第二行"'
    const action = { id: 'action', principal: '会话 history', conversationId: 'history', tool: 'shell',
      arguments: JSON.stringify({ command, workdir: '/work/session', shell: '/bin/zsh' }) }
    act(() => client.setQueryData(['ai-platform', 'pending'], [action]))
    const prompt = presentation === 'composer'
      ? await screen.findByRole('region', { name: '工具审批' })
      : await screen.findByRole('dialog', { name: '允许 AI 调用工具？' })
    if (presentation === 'composer') expect(screen.queryByRole('textbox', { name: '消息' })).not.toBeInTheDocument()
    expect(within(prompt).getByText('/work/session')).toBeVisible()
    expect(within(prompt).getByText('/bin/zsh')).toBeVisible()
    expect(prompt.querySelector('pre')?.textContent?.trim()).toBe(command)
    await user.click(within(prompt).getByRole('button', { name: '允许本次调用' }))
    expect(decideAction).toHaveBeenCalledWith('action', true)
    expect(await screen.findByRole('textbox', { name: '消息' })).toHaveValue('保留这份草稿')
  })

  it('停止回复收起待答问题并恢复草稿，无需跳过问题', async () => {
    const user = userEvent.setup()
    chat.List.mockResolvedValue([{ id: 'asking', title: '正在提问的会话' }])
    const reply = { id: 'reply', role: 'assistant', text: '', modelName: '模型', status: 'running' }
    chat.Messages.mockResolvedValue([reply])
    chat.Cancel.mockResolvedValue(undefined)
    const { client } = setup()
    await user.click(await screen.findByRole('tab', { name: 'AI' }))
    await user.type(await screen.findByRole('textbox', { name: '消息' }), '原草稿')
    await screen.findByRole('button', { name: '停止回复' })
    const key = ['ai-platform', 'questions']
    const questions = [{ header: '范围', question: '想看什么？', options: [{ label: '全部' }] }]
    const elsewhere = { id: 'question-elsewhere', conversationId: 'elsewhere', questions }
    act(() => client.setQueryData(key, [{ id: 'question', conversationId: 'asking', questions }, elsewhere]))
    const prompt = await screen.findByRole('region', { name: 'AI 提问' })
    await user.click(within(prompt).getByRole('button', { name: '停止回复' }))
    expect(chat.Cancel).toHaveBeenCalledExactlyOnceWith('asking')
    expect(await screen.findByRole('textbox', { name: '消息' })).toHaveValue('原草稿')
    expect(screen.queryByRole('region', { name: 'AI 提问' })).not.toBeInTheDocument()
    expect(client.getQueryData(key)).toEqual([elsewhere])

    act(() => {
      client.setQueryData(['chat', 'messages', 'asking'], [{ ...reply, status: 'cancelled' }])
      client.setQueryData(key, [{ id: 'stale', conversationId: 'asking', questions }])
    })
    expect(await screen.findByText('已取消')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'AI 提问' })).not.toBeInTheDocument()
  })

  it('点击新对话会清空上一个会话的文字选区', async () => {
    const user = userEvent.setup()
    chat.List.mockResolvedValue([{ id: 'history', title: '历史会话' }])
    chat.Messages.mockResolvedValue([{
      id: 'request', role: 'user', text: '切换前选中的问题', modelName: '', status: 'complete', errorCode: '',
    }])
    setup()
    await user.click(await screen.findByRole('tab', { name: 'AI' }))
    const text = await screen.findByText('切换前选中的问题')
    const range = document.createRange()
    range.selectNodeContents(text)
    const selection = window.getSelection()!
    selection.removeAllRanges()
    selection.addRange(range)
    try {
      expect(selection.toString()).toBe('切换前选中的问题')
      fireEvent.click(screen.getByRole('button', { name: '新对话' }))
      expect(selection.toString()).toBe('')
      expect(screen.queryByText('切换前选中的问题')).not.toBeInTheDocument()
      expect(document.querySelector('.text-selection > span')).not.toBeInTheDocument()
    } finally {
      selection.removeAllRanges()
    }
  })

  it('全局回复安全渲染 Markdown，聊天代码主题和文章主题独立保存', async () => {
    const user = userEvent.setup()
    api.get.mockResolvedValue({ preferences: preferencesFixture({ reader_code_theme: 'base16/monokai' }), revision: 0 })
    chat.List.mockResolvedValue([{ id: 'history', title: '历史会话' }])
    chat.Messages.mockResolvedValue([{
      id: 'reply', role: 'assistant', status: 'complete', modelName: '模型',
      text: ['## 小结', '', '| 输入 | 输出 |', '| --- | --- |', '| A | B |', '',
        '[文档](https://example.test/) [无效](javascript:alert%281%29)', '', '![配图](https://example.test/picture.png)',
        '', '<script>bad()</script>', '', '```js', 'const value = "<tag>";', '```'].join('\n'),
    }])
    const { container } = setup()
    await user.click(await screen.findByRole('tab', { name: 'AI' }))
    expect(await screen.findByRole('heading', { name: '小结' })).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: 'B' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: '无效' })).not.toBeInTheDocument()
    expect(screen.queryByRole('img', { name: '配图' })).not.toBeInTheDocument()
    expect(container.querySelector('.chat-answer script')).toBeNull()
    await user.click(screen.getByRole('link', { name: '文档' }))
    expect(host.openURL).toHaveBeenCalledExactlyOnceWith('https://example.test/')
    await user.click(screen.getByRole('button', { name: '复制代码' }))
    expect(host.copy).toHaveBeenCalledExactlyOnceWith('const value = "<tag>";')
    await user.click(screen.getByRole('button', { name: 'AI 设置' }))
    await user.click(await screen.findByRole('button', { name: 'AI 助手' }))
    await user.click(await screen.findByRole('button', { name: '聊天代码块主题' }))
    await user.type(screen.getByRole('combobox'), 'github-dark')
    await user.click(screen.getByRole('option', { name: 'Github Dark' }))
    await waitFor(() => expect(api.update).toHaveBeenLastCalledWith(expect.objectContaining({
      reader_code_theme: 'base16/monokai', chat_code_theme: 'github-dark',
    }), expect.any(Number)))
    await waitFor(() => expect(container.querySelector('.chat-session')).toHaveAttribute('data-code-theme', 'github-dark'))
  })

  it.each([['list', 'fill'], ['masonry', 'fill'], ['masonry', 'drawer']] as const)(
    '%s / %s 打开文章时从右侧推入，返回时向右推出并恢复焦点', async (article_view_mode, reader_layout) => {
    api.get.mockResolvedValue({ preferences: preferencesFixture({ article_view_mode, reader_layout, animation: 'full' }), revision: 0 })
    const { container } = setup(true)
    const trigger = await screen.findByRole('button', { name: '打开文章：测试文章 0' })
    const previousTiming = MotionGlobalConfig.useManualTiming
    onTestFinished(() => { MotionGlobalConfig.useManualTiming = previousTiming })
    MotionGlobalConfig.useManualTiming = true
    let now = performance.now()
    const advance = async (ms: number) => {
      await act(async () => { processFrame(now += ms) })
    }
    await advance(0)
    fireEvent.click(trigger)
    const layer = container.querySelector<HTMLElement>(article_view_mode === 'list' ? '.reader-slot-content' : '.reader-overlay')!
    const offset = () => Number(layer.style.transform.match(/translateX\(([^)]+)%\)/)?.[1] ?? 0)
    const expectIntermediateFrame = () => {
      expect(offset()).toBeGreaterThan(0)
      expect(offset()).toBeLessThan(100)
      expect(layer.style.opacity).toBe('1')
    }
    expect(offset()).toBe(100)
    await advance(0)
    await advance(50)
    expectIntermediateFrame()
    await advance(500)
    const widthGetter = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth')!.get!
    expect(vi.mocked(widthGetter).mock.contexts).toContain(layer)
    await waitFor(() => expect(offset()).toBe(0))
    const measure = vi.fn(() => article_view_mode === 'list' ? 400 : reader_layout === 'drawer' ? 800 : 1200)
    Object.defineProperty(layer, 'offsetWidth', { get: measure })
    fireEvent.click(within(layer).getByRole('button', { name: article_view_mode === 'list' ? '收起阅读面板' : '返回文章浏览' }))
    expect(layer).toHaveAttribute('inert')
    await advance(0)
    await advance(50)
    expectIntermediateFrame()
    await advance(500)
    expect(measure).toHaveBeenCalled()
    await waitFor(() => expect(layer).not.toBeInTheDocument())
    expect(trigger).toHaveFocus()
  })

  it('精简空态保留导航与双视图的可访问操作，不混入示例文章', async () => {
    setup()
    expect(await screen.findByRole('heading', { name: '全部文章' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: '阅读视图' })).toBeInTheDocument()
    expect(screen.getByRole('complementary',{name:'阅读面板'})).toHaveTextContent('选择文章')
    expect(screen.getByRole('heading',{name:'订阅'})).toBeInTheDocument()
    expect(screen.getByRole('button',{name:'添加订阅'})).toBeInTheDocument()
    expect(screen.queryByText('测试文章 0')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: '瀑布流视图' }))
    expect(screen.getByRole('tab',{name:'瀑布流视图'})).toHaveAttribute('aria-selected','true')
    expect(screen.queryByText('一目了然，快速浏览')).not.toBeInTheDocument()
    expect(screen.queryByText('本地优先，安心阅读')).not.toBeInTheDocument()
    expect(api.update).toHaveBeenCalledWith(expect.objectContaining({ article_view_mode: 'masonry' }), expect.any(Number))
  })

  it('视图切换保留选择与共享收藏状态，搜索不会标记文章已读', async () => {
    api.get.mockResolvedValue({preferences:preferencesFixture({reader_layout:'split'}),revision:0})
    const { client } = setup(true)
    await screen.findByRole('button', { name: '打开文章：测试文章 0' })
    await userEvent.click(screen.getByRole('button', { name: '打开文章：测试文章 0' }))
    expect(screen.getByRole('heading', { name: '测试文章 0' })).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'f' })
    expect(libraryArticles(client.getQueryData<LibraryData>(articleQueryKey))[0].isFavorite).toBe(false)
    await userEvent.click(screen.getByRole('tab', { name: '瀑布流视图' }))
    await act(async () => { geometry.resize() })
    expect(useWorkspace.getState().preferences?.selected_article_id).toBe('a-0')
    expect(screen.getByRole('heading', { name: '测试文章 0' })).toBeInTheDocument()
    fireEvent.keyDown(window, { key: '/' })
    const search = await screen.findByRole('textbox', { name: '搜索全部文章' })
    await userEvent.type(search, '不存在')
    expect(await screen.findByText('没有找到匹配文章')).toBeInTheDocument()
    fireEvent.keyDown(search, { key: 'm' })
    expect(libraryArticles(client.getQueryData<LibraryData>(articleQueryKey))[0].isRead).toBe(true)
  })

  it('主题和动画即时生效，设置关闭后恢复触发点焦点', async () => {
    setup()
    const trigger = await screen.findByRole('button', { name: '打开设置' })
    await userEvent.click(trigger)
    await screen.findByRole('dialog', { name: '设置' })
    await userEvent.click(screen.getByRole('button', { name: '外观与主题' }))
    const themeTabs = within(screen.getByRole('tablist', { name: '主题' }))
    await userEvent.click(themeTabs.getByRole('tab', { name: '深色' }))
    expect(themeTabs.getByRole('tab', { name: '深色', selected: true })).toBeInTheDocument()
    expect(document.documentElement).toHaveClass('dark')
    const animationTabs = within(screen.getByRole('tablist', { name: '动画' }))
    animationTabs.getByRole('tab', { selected: true }).focus()
    await userEvent.keyboard('{End}')
    await waitFor(() => expect(animationTabs.getByRole('tab', { name: '关闭' })).toHaveFocus())
    expect(document.documentElement.dataset.motion).not.toBe('off')
    await userEvent.keyboard('{Enter}')
    expect(animationTabs.getByRole('tab', { name: '关闭', selected: true })).toBeInTheDocument()
    expect(document.documentElement.dataset.motion).toBe('off')
    await userEvent.click(screen.getByRole('button', { name: /^关闭$/ }))
    await waitFor(() => { expect(trigger).toHaveFocus() })
  })

  it('默认在后台运行，可保存退出应用或恢复后台运行', async () => {
    const user = userEvent.setup()
    setup()
    await user.click(await screen.findByRole('button', { name: '打开设置' }))
    const behavior = within(screen.getByRole('tablist', { name: '关闭窗口时' }))
    const background = behavior.getByRole('tab', { name: '在后台运行' })
    expect(background).toHaveAttribute('aria-selected', 'true')
    await user.click(behavior.getByRole('tab', { name: '退出应用' }))
    await waitFor(() => expect(api.update).toHaveBeenLastCalledWith(
      expect.objectContaining({ quit_on_window_close: true }), expect.any(Number),
    ))
    await user.click(background)
    await waitFor(() => expect(api.update).toHaveBeenLastCalledWith(
      expect.objectContaining({ quit_on_window_close: false }), expect.any(Number),
    ))
  })

  it('阅读排版滑块具备名称，并按原步长响应方向键', async () => {
    setup()
    await userEvent.click(await screen.findByRole('button', { name: '打开设置' }))
    await userEvent.click(screen.getByRole('button', { name: '浏览与阅读' }))
    for (const [label, previous, next] of [
      ['正文字号', '17', '18'], ['行高', '1.7', '1.8'], ['正文宽度', '720', '740'],
    ]) {
      const slider = screen.getByRole('slider', { name: label })
      expect(slider).toHaveAttribute('aria-valuenow', previous)
      fireEvent.keyDown(slider, { key: 'ArrowRight' })
      expect(slider).toHaveAttribute('aria-valuenow', next)
    }
  })

  it('阅读排版保存看图操作与目录显示方式', async () => {
    const user = userEvent.setup()
    setup()
    await user.click(await screen.findByRole('button', { name: '打开设置' }))
    await user.click(screen.getByRole('button', { name: '浏览与阅读' }))
    const wheel = within(screen.getByRole('tablist', { name: '看图时滚动鼠标' }))
    const outline = within(screen.getByRole('tablist', { name: '文章目录' }))
    const backdropClose = screen.getByRole('switch', { name: '点击空白处退出看图' })
    expect(wheel.getByRole('tab', { name: '缩放' })).toHaveAttribute('aria-selected', 'true')
    expect(outline.getByRole('tab', { name: '刻度' })).toHaveAttribute('aria-selected', 'true')
    expect(backdropClose).toBeChecked()
    await user.click(wheel.getByRole('tab', { name: '切换图片' }))
    await user.click(outline.getByRole('tab', { name: '自适应' }))
    await user.click(backdropClose)
    await waitFor(() => expect(api.update).toHaveBeenLastCalledWith(expect.objectContaining({
      reader_image_wheel: 'navigate', reader_image_backdrop_close: false, reader_outline: 'auto',
    }), expect.any(Number)))
  })

  it('阅读排版可搜索并保存 Base16 代码主题', async () => {
    const user = userEvent.setup()
    setup()
    await user.click(await screen.findByRole('button', { name: '打开设置' }))
    await user.click(screen.getByRole('button', { name: '浏览与阅读' }))
    const theme = screen.getByRole('button', { name: '代码块主题' })
    expect(theme).toHaveTextContent('跟随应用')
    await user.click(theme)
    await user.type(screen.getByRole('combobox'), 'base16/monokai')
    await user.click(screen.getByRole('option', { name: 'Base16 · Monokai' }))
    expect(theme).toHaveTextContent('Base16 · Monokai')
    await waitFor(() => expect(api.update).toHaveBeenLastCalledWith(
      expect.objectContaining({ reader_code_theme: 'base16/monokai' }), expect.any(Number),
    ))
  })

  it('隐藏侧栏后保留标题栏按钮和键盘焦点', async () => {
    setup()
    const toggle = await screen.findByRole('button', { name: '折叠侧栏' })
    await userEvent.click(toggle)
    expect(screen.queryByRole('complementary', { name: '主导航' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '展开侧栏', expanded: false })).toBe(toggle)
    expect(toggle).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    expect(screen.getByRole('complementary', { name: '主导航' })).toBeVisible()
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
  })

  it('分类与订阅滚过固定导航的边缘时才显示分隔线', async () => {
    const { container } = setup()
    await screen.findByRole('navigation', { name: '阅读视图' })
    const scroller = container.querySelector<HTMLElement>('.sidebar-organize')!
    const edge = scroller.parentElement
    expect(edge).toHaveAttribute('data-scrolled', 'false')
    scroller.scrollTop = 12
    fireEvent.scroll(scroller)
    expect(edge).toHaveAttribute('data-scrolled', 'true')
    scroller.scrollTop = 0
    fireEvent.scroll(scroller)
    expect(edge).toHaveAttribute('data-scrolled', 'false')
  })

  it('分隔条可用键盘调整并保存，命令面板可打开设置', async () => {
    setup()
    const separator = await screen.findByRole('separator', { name: '调整侧栏宽度' })
    fireEvent.keyDown(separator, { key: 'ArrowRight' })
    expect(useWorkspace.getState().preferences?.sidebar_width).toBe(256)
    fireEvent.keyDown(separator, { key: 'End' })
    expect(useWorkspace.getState().preferences?.sidebar_width).toBe(360)
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    expect(await screen.findByRole('dialog', { name: '命令面板' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('option', { name: '打开设置' }))
    expect(await screen.findByRole('dialog', { name: '设置' })).toBeInTheDocument()
  })

  it('列表可保存 760 像素，缩窄窗口时适配可用宽度', async () => {
    let width = 1400
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function(this: HTMLElement) {
      return this.classList.contains('reading-workspace') ? width : 360
    })
    setup()
    const separator = await screen.findByRole('separator', { name: '调整文章列表宽度' })
    expect(separator).toHaveAttribute('aria-valuemax', '760')
    fireEvent.keyDown(separator, { key: 'End' })
    expect(separator).toHaveAttribute('aria-valuenow', '760')
    await waitFor(() => expect(api.update).toHaveBeenCalledWith(expect.objectContaining({ list_width: 760 }), expect.any(Number)))

    width = 1000
    act(() => geometry.resize())
    expect(separator).toHaveAttribute('aria-valuenow', '620')
    expect(useWorkspace.getState().preferences?.list_width).toBe(760)

    width = 450
    act(() => geometry.resize())
    expect(separator).toHaveAttribute('aria-disabled', 'true')
    fireEvent.keyDown(separator, { key: 'End' })
    expect(useWorkspace.getState().preferences?.list_width).toBe(760)
  })

  it('侧栏拖到最小宽度后继续向左可收起，取消拖动不保存', async () => {
    setup()
    const separator = await screen.findByRole('separator', { name: '调整侧栏宽度' })
    const start = { pointerId: 1, button: 0, clientX: 248 }
    fireEvent.pointerDown(separator, start)
    fireEvent.pointerMove(separator, { pointerId: 1, clientX: 220 })
    expect(separator).toHaveAttribute('aria-valuenow', '220')
    fireEvent.pointerCancel(separator, { pointerId: 1 })
    expect(separator).toHaveAttribute('aria-valuenow', '248')
    fireEvent.pointerDown(separator, start)
    fireEvent.pointerMove(separator, { pointerId: 1, clientX: 185 })
    fireEvent.pointerUp(separator, { pointerId: 1, clientX: 185 })
    expect(screen.getByRole('button', { name: '展开侧栏' })).toHaveFocus()
    expect(useWorkspace.getState().preferences?.sidebar_width).toBe(248)
    await userEvent.keyboard('{Enter}')
    expect(screen.getByRole('separator', { name: '调整侧栏宽度' })).toHaveAttribute('aria-valuenow', '248')
  })

  it('Reader 保存滚动位置，抽屉搜索返回浏览区，J/K 同步焦点', async () => {
    api.get.mockResolvedValue({preferences:preferencesFixture({reader_layout:'split'}),revision:0})
    const { container } = setup(true)
    const first = await screen.findByRole('button', { name: '打开文章：测试文章 0' })
    await userEvent.click(first)
    const reader = container.querySelector<HTMLElement>('.reader-content')!
    reader.scrollTop = 430
    fireEvent.scroll(reader)
    fireEvent.keyDown(window, { key: 'j' })
    await waitFor(() => expect(screen.getByRole('button', { name: '打开文章：测试文章 1' })).toHaveFocus())
    expect(useWorkspace.getState().preferences?.scroll_anchors?.['reader|a-0']?.offset).toBe(430)
    await userEvent.click(first)
    expect(container.querySelector('.reader-content')?.scrollTop).toBe(430)
    await userEvent.click(screen.getByRole('tab', { name: '瀑布流视图' }))
    expect(container.querySelector('.reader-content')?.scrollTop).toBe(430)
    fireEvent.keyDown(window, { key: '/' })
    await waitFor(() => expect(screen.getByRole('textbox', { name: '搜索全部文章' })).toHaveFocus())
    expect(useWorkspace.getState().preferences?.reader_open).toBe(false)
  })

  it.each(['windows', 'linux'])('%s 窗口栏与全局右键菜单执行共享命令', async(platform)=>{
    host.isWindows.mockReturnValue(platform === 'windows')
    host.isLinux.mockReturnValue(platform === 'linux')
    setup()
    await screen.findByRole('heading',{name:'全部文章'})
    const menu=screen.getByRole('menubar',{name:'应用菜单栏'})
    const bar = menu.closest('.application-menu') as HTMLElement
    const toggle = within(bar).getByRole('button', { name: '折叠侧栏' })
    await userEvent.click(toggle)
    expect(toggle).toHaveAccessibleName('展开侧栏')
    const controls = within(bar).getByRole('group', { name: '窗口控制' })
    await userEvent.click(within(controls).getByRole('button', { name: '最小化窗口' }))
    await userEvent.click(within(controls).getByRole('button', { name: '最大化窗口' }))
    await userEvent.click(within(controls).getByRole('button', { name: '关闭窗口' }))
    expect(host.minimize).toHaveBeenCalledOnce()
    expect(host.maximize).toHaveBeenCalledOnce()
    const onMaximizeChange = host.onMaximizeChange.mock.calls[0]?.[0]
    act(() => onMaximizeChange?.(true))
    expect(within(controls).getByRole('button', { name: '还原窗口' })).toBeInTheDocument()
    await userEvent.dblClick(bar.querySelector('.window-drag-area') as HTMLElement)
    expect(host.maximize).toHaveBeenCalledTimes(2)
    act(() => onMaximizeChange?.(false))
    expect(within(controls).getByRole('button', { name: '最大化窗口' })).toBeInTheDocument()
    expect(host.close).toHaveBeenCalledOnce()
    await userEvent.click(within(menu).getByRole('menuitem',{name:'显示'}))
    await userEvent.click(await screen.findByRole('menuitem',{name:'瀑布流视图'}))
    expect(useWorkspace.getState().preferences?.article_view_mode).toBe('masonry')
    const event=new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:200,clientY:200})
    act(()=>screen.getByRole('heading',{name:'全部文章'}).dispatchEvent(event))
    expect(event.defaultPrevented).toBe(true)
    await userEvent.click(await screen.findByRole('menuitem',{name:'列表视图'}))
    expect(useWorkspace.getState().preferences?.article_view_mode).toBe('list')
  })

  it('macOS 使用主机菜单事件，默认 Reader 为聚焦面板；图标只在完整动态交互时启动', async()=>{
    host.isMac.mockReturnValue(true)
    api.get.mockResolvedValue({preferences:preferencesFixture(),revision:0})
    const {container}=setup(true)
    await userEvent.click(await screen.findByRole('tab',{name:'瀑布流视图'}))
    const trigger=await screen.findByRole('button',{name:'打开文章：测试文章 0'})
    expect(screen.queryByRole('menubar')).not.toBeInTheDocument()
    await userEvent.click(trigger)
    expect(container.querySelector('.reader-fill')).toBeInTheDocument()
    expect(screen.queryByRole('region',{name:'文章浏览'})).not.toBeInTheDocument()
    act(()=>useWorkspace.getState().patch({reader_layout:'drawer'}))
    expect(container.querySelector('.reader-drawer')).toBeInTheDocument()
    const settings=screen.getByRole('button',{name:'打开设置'})
    await userEvent.hover(settings)
    expect(settings.querySelector('[data-animating=true]')).toBeInTheDocument()
    const workspaceTabs = within(screen.getByRole('tablist', { name: '工作区' })).getAllByRole('tab')
    for (const tab of workspaceTabs) {
      await userEvent.hover(tab)
      expect(tab.querySelector('[data-animating=true]')).toBeInTheDocument()
    }
    act(()=>useWorkspace.getState().patch({animation:'off'}))
    expect(settings.querySelector('[data-animating=true]')).not.toBeInTheDocument()
    for (const tab of workspaceTabs) expect(tab.querySelector('[data-animating=true]')).not.toBeInTheDocument()
    host.isMac.mockReturnValue(false)
  })

  it.each([
    { button: '浏览分类 科技', heading: '科技', kind: 'category', id: 'tech' },
    { button: '浏览订阅 博客', heading: '博客', kind: 'feed', id: 'blog' },
    { button: '未读', heading: '未读', kind: 'unread', id: '' },
  ])('瀑布流铺满阅读时点击 $button 返回目标范围', async ({ button, heading, kind, id }) => {
    const user = userEvent.setup()
    api.get.mockResolvedValue({
      preferences: preferencesFixture({ article_view_mode: 'masonry', reader_layout: 'fill', reader_auto_read: false }),
      revision: 0,
    })
    const { client, container } = setup(true)
    client.setQueryData(['navigation'], {
      categories: [{ id: 'tech', parent_id: '', name: '科技', icon: 'folder', unread: 1 }],
      feeds: [{ id: 'blog', title: '博客', unread: 1 }],
      totals: { total: 20, unread: 10, favorites: 3 },
    })
    library.list.mockResolvedValueOnce({
      items: [{ ...articleFixtures(1)[0], id: 'target', title: '目标范围的文章', isRead: false }],
      hasMore: false,
    })

    await user.click(await screen.findByRole('button', { name: '打开文章：测试文章 0' }))
    expect(container.querySelector('.reader-fill')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: '文章浏览' })).not.toBeInTheDocument()

    const destination = within(screen.getByRole('complementary', { name: '主导航' })).getByRole('button', { name: button })
    await user.click(destination)
    if (kind === 'category') {
      expect(await screen.findByRole('region', { name: '分类概览' })).toBeInTheDocument()
      await user.click(within(screen.getByRole('tablist', { name: '分类视图' })).getByRole('tab', { name: '文章' }))
    }
    const browse = screen.getByRole('region', { name: '文章浏览' })
    expect(within(browse).getByRole('heading', { name: heading })).toBeInTheDocument()
    expect(await within(browse).findByRole('button', { name: '打开文章：目标范围的文章' })).toBeInTheDocument()
    await waitFor(() => expect(container.querySelector('.reader-fill')).not.toBeInTheDocument())
    expect(destination).toHaveAttribute('aria-current', 'page')
    expect(library.list).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      scope: id ? { kind, id } : { kind },
    }), expect.any(AbortSignal))
    await waitFor(() => expect(api.update).toHaveBeenLastCalledWith(expect.objectContaining({
      selected_scope: kind, selected_scope_id: id, reader_open: false,
    }), expect.any(Number)))
  })

  it('工具栏重新提取时显示骨架屏，失败后恢复已提取正文', async () => {
    let complete!: (detail: Detail) => void
    let fail!: (error: Error) => void
    reader.extract
      .mockReturnValueOnce(new Promise<Detail>(resolve => { complete = resolve }))
      .mockReturnValueOnce(new Promise<Detail>((_resolve, reject) => { fail = reject }))
    reader.get.mockResolvedValue({article_id:'a-0',html:'',text:'订阅正文',mode:'feed',has_cached:false,has_original:true})
    const {client} = setup(true)
    const items = articleFixtures(20).map(article => ({...article, contentText:'', url:'https://example.test/article'}))
    client.setQueryData(articleQueryKey, initialLibraryData({items, hasMore:false}))
    await userEvent.click(await screen.findByRole('button',{name:'打开文章：测试文章 0'}))
    const panel = screen.getByRole('complementary',{name:'阅读面板'})
    const refresh = within(panel).getByRole('button',{name:'重新提取正文'})
    await within(panel).findByText('订阅正文')
    await userEvent.click(refresh)
    expect(refresh).toBeDisabled()
    expect(panel.querySelector('[data-slot="skeleton"]')).toHaveClass('ui-skeleton')
    expect(within(panel).queryByText('订阅正文')).not.toBeInTheDocument()
    complete({article_id:'a-0',html:'',text:'已提取正文',mode:'reader',has_cached:true,has_original:true})
    expect(await within(panel).findByText('已提取正文')).toBeInTheDocument()

    await userEvent.click(refresh)
    expect(panel.querySelector('[data-slot="skeleton"]')).toBeInTheDocument()
    expect(within(panel).queryByText('已提取正文')).not.toBeInTheDocument()
    fail(new Error('untranslated transport error'))
    expect(await within(panel).findByRole('alert')).toHaveTextContent('重新提取失败')
    expect(within(panel).getByText('已提取正文')).toBeInTheDocument()
    expect(panel.querySelector('[data-slot="skeleton"]')).not.toBeInTheDocument()
    expect(refresh).toBeEnabled()
    expect(reader.extract).toHaveBeenCalledTimes(2)
  })

  it('正文和看图模式使用各自的右键菜单，均可复制当前图片', async () => {
    const user = userEvent.setup()
    const id = 'a'.repeat(64)
    reader.get.mockResolvedValue({
      article_id: 'a-0', html: `<img src="/media/inline/${id}" alt="文章配图">`, text: '', mode: 'feed',
      has_cached: false, has_original: false,
    })
    copyImage.mockResolvedValue({ ok: true })
    const { client } = setup()
    const articles = articleFixtures(1).map(article => ({ ...article, contentText: '' }))
    act(() => client.setQueryData(articleQueryKey, initialLibraryData({ items: articles, hasMore: false })))
    await user.click(await screen.findByRole('button', { name: '打开文章：测试文章 0' }))
    const image = await screen.findByRole('button', { name: '查看图片：文章配图' })
    fireEvent.contextMenu(image)
    const articleMenu = await screen.findByRole('menu', { name: '阅读上下文菜单' })
    await user.click(within(articleMenu).getByRole('menuitem', { name: '复制图片' }))
    expect(copyImage).toHaveBeenCalledWith(id)
    await user.click(image)
    const viewer = screen.getByRole('region', { name: '看图模式' })
    fireEvent.contextMenu(viewer)
    const imageMenu = await screen.findByRole('menu', { name: '看图操作' })
    expect(screen.queryByRole('menu', { name: '阅读上下文菜单' })).not.toBeInTheDocument()
    await user.click(within(imageMenu).getByRole('menuitem', { name: '复制图片' }))
    expect(copyImage.mock.calls).toEqual([[id], [id]])
    await user.click(within(viewer).getByRole('button', { name: '退出看图' }))
    expect(viewer).not.toBeInTheDocument()
    expect(screen.getByRole('complementary', { name: '阅读面板' })).toContainElement(image)
  })

  it('通知设置使用分段选择，授权通过后保存方式，独立保存订阅通知自动收起', async () => {
    const user = userEvent.setup()
    authorize.mockResolvedValue(true)
    setup()
    await user.click(await screen.findByRole('button', { name: '打开设置' }))
    const dialog = within(screen.getByRole('dialog', { name: '设置' }))
    await user.click(dialog.getByRole('button', { name: '通知' }))
    const mode = within(dialog.getByRole('tablist', { name: '系统原生通知' }))
    expect(mode.getByRole('tab', { name: '仅后台 / 失焦' })).toHaveAttribute('aria-selected', 'true')
    const refreshToggle = dialog.getByRole('switch', { name: '刷新完成提醒' })
    expect(refreshToggle).not.toBeChecked()
    expect(dialog.queryByRole('switch', { name: '自动收起刷新异常弹窗' })).not.toBeInTheDocument()

    await user.click(refreshToggle)
    expect(refreshToggle).toBeChecked()
    const autoDismiss = dialog.getByRole('switch', { name: '自动收起刷新异常弹窗' })
    expect(autoDismiss).not.toBeChecked()

    await user.click(autoDismiss)
    expect(autoDismiss).toBeChecked()
    await user.click(mode.getByRole('tab', { name: '始终发送' }))
    expect(authorize).toHaveBeenCalledTimes(1)
    expect(mode.getByRole('tab', { name: '始终发送' })).toHaveAttribute('aria-selected', 'true')
    await waitFor(() => expect(api.update).toHaveBeenLastCalledWith(expect.objectContaining({
      system_notification_mode: 'always',
      notification_mode: 'native',
      refresh_notifications_enabled: true,
      refresh_toast_auto_dismiss: true,
    }), expect.any(Number)))

    await user.click(dialog.getByRole('button', { name: '订阅' }))
    expect(dialog.queryByRole('tablist', { name: '系统原生通知' })).not.toBeInTheDocument()
  })

  it('文章推送规则可同时选择多个已验证渠道', async () => {
    const user = userEvent.setup()
    notificationAPI.ListChannels.mockResolvedValue([
      { id: BUILTIN_INBOX_CHANNEL_ID, builtin: true, name: '通知中心', enabled: true, verified: true },
      { id: 'telegram', name: 'Telegram 测试', enabled: true, verified: true },
      { id: 'slack', name: 'Slack 测试', enabled: true, verified: true },
    ])
    setup()
    await user.click(await screen.findByRole('button', { name: '打开设置' }))
    await user.click(await screen.findByRole('button', { name: '通知' }, { timeout: 5000 }))
    const add = await screen.findByRole('button', { name: '添加规则' })
    expect(screen.queryByRole('region', { name: '定时任务' })).not.toBeInTheDocument()
    await waitFor(() => expect(add).toBeEnabled())
    await user.click(add)
    await user.type(screen.getByRole('textbox', { name: '规则名称' }), '科技文章')
    await user.click(screen.getByRole('button', { name: '接收渠道' }))
    await user.click(await screen.findByText('Telegram 测试', { selector: '[cmdk-item] span.truncate' }))
    await user.click(await screen.findByText('Slack 测试', { selector: '[cmdk-item] span.truncate' }))
    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: '保存规则' }))
    await waitFor(() => expect(notificationAPI.SaveRule).toHaveBeenCalledWith(expect.objectContaining({
      name: '科技文章', mode: 'instant', channels: [BUILTIN_INBOX_CHANNEL_ID, 'telegram', 'slack'],
    })))
  })

  it('通知渠道的操作步骤和官方文档随平台与接入方式切换', async () => {
    const user = userEvent.setup()
    setup()
    await user.click(await screen.findByRole('button', { name: '打开设置' }))
    await user.click(await screen.findByRole('button', { name: '通知' }))
    await user.click(await screen.findByRole('button', { name: '添加渠道' }))
    const dialog = within(screen.getByRole('dialog', { name: '添加渠道' }))
    const docs = () => dialog.getByRole('link', { name: '查看官方文档' })
    const showSteps = async (platform: string, instructions: RegExp) => {
      const trigger = dialog.getByRole('button', { name: '操作步骤' })
      await user.click(trigger)
      const guide = await screen.findByRole('dialog', { name: `${platform}操作步骤` })
      expect(guide).toHaveAccessibleDescription(instructions)
      expect(guide).toHaveAccessibleDescription(/四位校验码/)
      await user.keyboard('{Escape}')
      await waitFor(() => expect(guide).not.toBeInTheDocument())
      await waitFor(() => expect(trigger).toHaveFocus())
    }

    expect(docs()).toHaveAttribute('href', 'https://core.telegram.org/bots/tutorial#obtain-your-bot-token')
    expect(docs().querySelector('svg')).toBeNull()
    docs().focus()
    await user.keyboard('{Enter}')
    expect(host.openURL).toHaveBeenLastCalledWith('https://core.telegram.org/bots/tutorial#obtain-your-bot-token')

    await user.click(dialog.getByRole('button', { name: '操作步骤' }))
    const telegramGuide = await screen.findByRole('dialog', { name: 'Telegram操作步骤' })
    const botFatherCopy = within(telegramGuide).getByRole('button', { name: '复制 @BotFather' })
    expect(botFatherCopy.querySelector('kbd')).toHaveTextContent('@BotFather')
    await user.click(botFatherCopy)
    expect(host.copy).toHaveBeenCalledWith('@BotFather')
    await user.keyboard('{Escape}')
    await waitFor(() => expect(telegramGuide).not.toBeInTheDocument())

    await user.click(dialog.getByRole('button', { name: '平台' }))
    await user.click(await screen.findByRole('option', { name: 'Slack' }))
    await user.type(dialog.getByRole('textbox', { name: '渠道名称' }), '文章通知')
    await user.click(docs())
    expect(host.openURL).toHaveBeenLastCalledWith('https://docs.slack.dev/apis/events-api/using-socket-mode/')
    expect(dialog.getByLabelText('Slack Bot Token')).toBeInTheDocument()
    await showSteps('Slack', /Socket Mode/)
    await user.click(dialog.getByRole('button', { name: '接入方式' }))
    await user.click(await screen.findByRole('option', { name: '群或频道 Webhook' }))
    expect(docs()).toHaveAttribute('href', 'https://docs.slack.dev/messaging/sending-messages-using-incoming-webhooks/')
    expect(dialog.getByLabelText('Webhook URL')).toBeInTheDocument()
    await showSteps('Slack', /Incoming Webhooks/)
    expect(dialog.getByRole('textbox', { name: '渠道名称' })).toHaveValue('文章通知')

    await user.click(dialog.getByRole('button', { name: '平台' }))
    await user.click(await screen.findByRole('option', { name: 'QQ' }))
    expect(docs()).toHaveAttribute('href', 'https://bot.qq.com/')
    await user.click(dialog.getByRole('button', { name: 'QQ 接入环境' }))
    await user.click(await screen.findByRole('option', { name: '沙箱（未上线测试）' }))
    expect(docs()).toHaveAttribute('href', 'https://bot.qq.com/')
    await showSteps('QQ', /WebSocket/)
    await user.click(dialog.getByRole('button', { name: '操作步骤' }))
    const qqGuide = await screen.findByRole('dialog', { name: 'QQ操作步骤' })
    const qqPortal = within(qqGuide).getByRole('link', { name: 'QQ 开放平台' })
    expect(qqPortal).toHaveAttribute('href', 'https://q.qq.com/')
    await user.click(qqPortal)
    expect(host.openURL).toHaveBeenLastCalledWith('https://q.qq.com/')
    await user.keyboard('{Escape}')

    await user.click(dialog.getByRole('button', { name: '平台' }))
    await user.click(await screen.findByRole('option', { name: '微信' }))
    expect(dialog.queryByRole('link', { name: '查看官方文档' })).not.toBeInTheDocument()
    await showSteps('微信', /生成微信二维码.*微信 ClawBot/)
  })

  it('Telegram 通知可同时保存用户 ID 和群会话 ID', async () => {
    const user = userEvent.setup()
    setup()
    await user.click(await screen.findByRole('button', { name: '打开设置' }))
    await user.click(await screen.findByRole('button', { name: '通知' }))
    await user.click(await screen.findByRole('button', { name: '添加渠道' }))
    await user.type(screen.getByRole('textbox', { name: '渠道名称' }), 'Telegram 私聊')
    await user.type(screen.getByLabelText('Bot Token'), '1234:local-test')
    await user.click(screen.getByRole('button', { name: '下一步' }))
    await user.click(screen.getByRole('button', { name: '跳过配对' }))
    await user.type(screen.getByRole('textbox', { name: 'Telegram 用户 ID 或会话 ID' }), '123456{Enter}-100123456')
    await user.click(screen.getByRole('button', { name: '保存渠道' }))
    await waitFor(() => expect(notificationAPI.SaveChannel).toHaveBeenCalledWith(expect.objectContaining({
      platform: 'telegram', targets: ['123456', '-100123456'],
    })))
  })

  it('钉钉应用机器人使用最新凭据标签，并说明收发配置', async () => {
    const user = userEvent.setup()
    setup()
    await user.click(await screen.findByRole('button', { name: '打开设置' }))
    await user.click(await screen.findByRole('button', { name: '通知' }))
    await user.click(await screen.findByRole('button', { name: '添加渠道' }))
    const dialog = within(screen.getByRole('dialog', { name: '添加渠道' }))
    await user.click(dialog.getByRole('button', { name: '平台' }))
    await user.click(await screen.findByRole('option', { name: '钉钉' }))
    expect(dialog.getByLabelText('Client ID')).toBeInTheDocument()
    await user.click(dialog.getByRole('button', { name: '接入方式' }))
    await user.click(await screen.findByRole('option', { name: '群或频道 Webhook' }))
    expect(dialog.getByLabelText('Webhook URL')).toBeInTheDocument()
    expect(dialog.getByLabelText('加签密钥（可选）')).toBeInTheDocument()
    await user.click(dialog.getByRole('button', { name: '接入方式' }))
    await user.click(await screen.findByRole('option', { name: '应用机器人私发' }))
    expect(dialog.getByLabelText('Client ID')).toBeInTheDocument()
    expect(dialog.getByLabelText('Client Secret')).toHaveAttribute('type', 'password')
    await user.click(dialog.getByRole('button', { name: '操作步骤' }))
    const guide = await screen.findByRole('dialog', { name: '钉钉操作步骤' })
    expect(guide).toHaveAccessibleDescription(/Stream 模式.*企业内机器人发送消息权限.*Client ID.*Client Secret/)
    await user.keyboard('{Escape}')
    await user.click(dialog.getByRole('button', { name: '下一步' }))
    expect(dialog.getByText(/Client ID 和 Client Secret.*Stream 模式/)).toBeInTheDocument()
  })

  it('企业微信默认使用智能机器人并在进入确认页时结束配对连接', async () => {
    const pair = { id: 'wecom-pair', state: 'listening', received_message: true, targets: ['employee'] }
    notificationAPI.StartRecipientPairing.mockResolvedValue(pair)
    notificationAPI.RecipientPairingStatus.mockResolvedValue(pair)
    const user = userEvent.setup()
    setup()
    await user.click(await screen.findByRole('button', { name: '打开设置' }))
    await user.click(await screen.findByRole('button', { name: '通知' }))
    await user.click(await screen.findByRole('button', { name: '添加渠道' }))
    const dialog = within(screen.getByRole('dialog', { name: '添加渠道' }))
    await user.click(dialog.getByRole('button', { name: '平台' }))
    await user.click(await screen.findByRole('option', { name: '企业微信' }))
    expect(dialog.getByRole('button', { name: '接入方式' })).toHaveTextContent('智能机器人（长连接）')
    expect(dialog.getByRole('link', { name: '查看官方文档' }))
      .toHaveAttribute('href', 'https://open.work.weixin.qq.com/help2/pc/cat?doc_id=21657')
    await user.type(dialog.getByLabelText('Bot ID'), 'bot_fixture')
    await user.type(dialog.getByLabelText('Secret'), 'fixture-secret')
    await user.click(dialog.getByRole('button', { name: '下一步' }))
    await user.click(dialog.getByRole('button', { name: '开始配对' }))
    expect(notificationAPI.StartRecipientPairing).toHaveBeenCalledWith(expect.objectContaining({
      platform: 'wecom', mode: 'bot', address: 'bot_fixture', signing: 'fixture-secret',
    }), '')
    await user.click(await dialog.findByRole('checkbox', { name: 'employee' }))
    await user.click(dialog.getByRole('button', { name: '下一步' }))
    expect(dialog.getByLabelText('企业微信成员 UserID')).toHaveValue('employee')
    await waitFor(() => expect(notificationAPI.CancelRecipientPairing).toHaveBeenCalledWith(pair.id))
  })

  it('飞书配对区分长连接就绪、收到私聊和识别配对', async () => {
    const waiting = { id: 'feishu-pair', state: 'listening', targets: [] }
    notificationAPI.StartRecipientPairing.mockResolvedValue(waiting)
    notificationAPI.RecipientPairingStatus.mockResolvedValue(waiting)
    const user = userEvent.setup()
    setup()
    await user.click(await screen.findByRole('button', { name: '打开设置' }))
    await user.click(await screen.findByRole('button', { name: '通知' }))
    await user.click(await screen.findByRole('button', { name: '添加渠道' }))
    await user.click(screen.getByRole('button', { name: '平台' }))
    await user.click(await screen.findByRole('option', { name: '飞书' }))
    expect(screen.getByRole('button', { name: '接入方式' })).toHaveTextContent('应用机器人私发')
    await user.type(screen.getByLabelText('AppID'), 'cli_fixture')
    await user.type(screen.getByLabelText('AppSecret'), 'example-secret')
    await user.click(screen.getByRole('button', { name: '下一步' }))
    await user.click(screen.getByRole('button', { name: '开始配对' }))
    expect(await screen.findByText('长连接已建立，尚未收到私聊消息。')).toBeInTheDocument()
    expect(screen.getByText(/获取用户发给机器人的单聊消息/)).toBeInTheDocument()

    notificationAPI.RecipientPairingStatus.mockResolvedValue({ ...waiting, received_message: true })
    expect(await screen.findByText('已收到私聊消息，请单独发送「配对」。', {}, { timeout: 2000 })).toBeInTheDocument()
    notificationAPI.RecipientPairingStatus.mockResolvedValue({ ...waiting, received_message: true, targets: ['ou_member'] })
    expect(await screen.findByRole('checkbox', { name: 'ou_member' }, { timeout: 2000 })).not.toBeChecked()
    expect(notificationAPI.SaveChannel).not.toHaveBeenCalled()
  })

  it('QQ 配对需要确认收件目标，最后才保存渠道', async () => {
    const pair = { id: 'qq-pair', state: 'listening', bot_name: '文章通知机器人', targets: ['c2c:friend', 'group:team', 'channel:42'] }
    const waiting = { ...pair, targets: [] }
    notificationAPI.StartRecipientPairing.mockResolvedValue(waiting)
    notificationAPI.RecipientPairingStatus.mockResolvedValue(waiting)
    const user = userEvent.setup()
    setup()
    await user.click(await screen.findByRole('button', { name: '打开设置' }))
    await user.click(await screen.findByRole('button', { name: '通知' }))
    await user.click(await screen.findByRole('button', { name: '添加渠道' }))
    await user.type(screen.getByRole('textbox', { name: '渠道名称' }), 'QQ 通知')
    await user.click(screen.getByRole('button', { name: '平台' }))
    await user.click(await screen.findByRole('option', { name: 'QQ' }))
    await user.click(screen.getByRole('button', { name: 'QQ 接入环境' }))
    await user.click(await screen.findByRole('option', { name: '沙箱（未上线测试）' }))
    await user.type(screen.getByLabelText('AppID'), '1234')
    await user.type(screen.getByLabelText('AppSecret'), 'example-secret')
    await user.click(screen.getByRole('button', { name: '下一步' }))
    await user.click(screen.getByRole('button', { name: '开始配对' }))
    expect(notificationAPI.StartRecipientPairing).toHaveBeenCalledWith(expect.objectContaining({ mode: 'sandbox' }), '')
    expect(await screen.findByText('QQ 网关已连接，尚未收到聊天消息')).toBeInTheDocument()
    expect(screen.getByText('QQ 机器人 · 文章通知机器人')).toBeInTheDocument()
    notificationAPI.RecipientPairingStatus.mockResolvedValue({ ...waiting, received_message: true })
    expect(await screen.findByText('已收到 QQ 消息。请单独发送「配对」。', {}, { timeout: 2000 })).toBeInTheDocument()
    notificationAPI.RecipientPairingStatus.mockResolvedValue({ ...pair, received_message: true })
    const group = await screen.findByRole('checkbox', { name: 'group:team' }, { timeout: 2000 })
    expect(group).not.toBeChecked()
    await user.click(group)
    await user.click(screen.getByRole('button', { name: '下一步' }))
    expect(notificationAPI.CancelRecipientPairing).not.toHaveBeenCalled()
    expect(notificationAPI.SaveChannel).not.toHaveBeenCalled()
    expect(screen.getByRole('textbox', { name: 'QQ 私聊 OpenID、群 OpenID 或子频道 ID' })).toHaveValue('group:team')
    await user.click(screen.getByRole('button', { name: '保存渠道' }))
    await waitFor(() => expect(notificationAPI.SaveChannel).toHaveBeenCalledWith(expect.objectContaining({
      platform: 'qq', mode: 'sandbox', targets: ['group:team'],
    })))
    const verify = within(await screen.findByRole('dialog', { name: '验证收件' }))
    const code = await verify.findByRole('textbox', { name: '四位校验码' })
    expect(notificationAPI.SendRecipientVerification).toHaveBeenCalledWith('saved-channel', 1, 'recipient-0', pair.id, false)
    await user.type(code, '0421')
    await user.click(verify.getByRole('button', { name: '验证' }))
    expect(notificationAPI.ConfirmRecipientVerification).toHaveBeenCalledWith('saved-channel', 1, 'recipient-0', '0421')
    expect(await verify.findByText('已验证')).toBeInTheDocument()
    await user.click(verify.getByRole('button', { name: '完成' }))
    expect(notificationAPI.CancelRecipientPairing).toHaveBeenCalledWith(pair.id)

  })

  it('从文章列表和阅读菜单发送，渠道标签与全部渠道双向联动', async () => {
    const user = userEvent.setup()
    notificationAPI.ListExternalChannels.mockResolvedValue([
      { id: 'telegram', name: 'Telegram 通知', enabled: true, verified: true },
      { id: 'wechat', name: '微信通知', enabled: true, verified: true },
      { id: 'unverified', name: '待测试渠道', enabled: true, verified: false },
    ])
    const { client } = setup(true)
    client.setQueryData(articleQueryKey, initialLibraryData({
      items: [{ ...articleFixtures(1)[0], url: 'https://example.com/story' }], hasMore: false,
    }))
    const openArticle = await screen.findByRole('button', { name: '打开文章：测试文章 0' })
    const listSend = screen.getByRole('button', { name: '发送到' })
    await user.click(listSend)
    const first = await screen.findByRole('dialog', { name: '发送到' })
    const dialog = within(first)
    const picker = await dialog.findByRole('combobox', { name: '通知渠道' })
    const allChannels = dialog.getByRole('checkbox', { name: '全部渠道' })
    expect(allChannels).toHaveAttribute('aria-checked', 'false')
    await user.click(picker)
    expect(screen.queryByRole('option', { name: '待测试渠道' })).not.toBeInTheDocument()
    await user.type(picker, '微信')
    expect(await screen.findByRole('option', { name: '微信通知' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'Telegram 通知' })).not.toBeInTheDocument()
    await user.keyboard('{Enter}')
    expect(dialog.getByRole('button', { name: '移除 微信通知' })).toBeInTheDocument()
    expect(allChannels).toHaveAttribute('aria-checked', 'false')
    await user.click(picker)
    await user.click(await screen.findByRole('option', { name: 'Telegram 通知' }))
    expect(allChannels).toBeChecked()
    await user.click(picker)
    await user.keyboard('{Escape}')
    expect(picker).toHaveAttribute('aria-expanded', 'false')
    await user.click(dialog.getByRole('button', { name: '移除 Telegram 通知' }))
    expect(allChannels).toHaveAttribute('aria-checked', 'false')
    expect(dialog.getByRole('checkbox', { name: '摘要' })).toBeChecked()
    await user.click(dialog.getByRole('button', { name: '发送' }))
    await waitFor(() => expect(listSend).toHaveFocus())
    expect(notificationAPI.SendArticle).toHaveBeenLastCalledWith({
      article_id: 'a-0', channel_ids: ['wechat'], title: true, summary: true, link: true, full_text: false, summary_limit: 50, message_limit: 1500, split_articles: false,
    })

    await user.click(openArticle)
    const more = within(await screen.findByRole('complementary', { name: '阅读面板' })).getByRole('button', { name: '更多' })
    await user.click(more)
    await user.click(await screen.findByRole('menuitem', { name: '发送到…' }))
    const second = within(await screen.findByRole('dialog', { name: '发送到' }))
    const all = await second.findByRole('checkbox', { name: '全部渠道' })
    await user.click(all)
    expect(second.getByRole('button', { name: '移除 微信通知' })).toBeInTheDocument()
    expect(second.getByRole('button', { name: '移除 Telegram 通知' })).toBeInTheDocument()
    await user.click(all)
    expect(second.queryByRole('button', { name: /^移除/ })).not.toBeInTheDocument()
    expect(second.getByRole('button', { name: '发送' })).toBeDisabled()
    await user.click(all)
    await user.click(second.getByRole('checkbox', { name: '标题' }))
    await user.click(second.getByRole('checkbox', { name: '链接' }))
    await user.click(second.getByRole('checkbox', { name: '摘要' }))
    await user.click(second.getByRole('checkbox', { name: '全文' }))
    await user.click(second.getByRole('button', { name: '发送' }))
    await waitFor(() => expect(more).toHaveFocus())
    expect(notificationAPI.SendArticle).toHaveBeenLastCalledWith({
      article_id: 'a-0', channel_ids: ['telegram', 'wechat'], title: false, summary: false, link: false, full_text: true, summary_limit: 50, message_limit: 1500, split_articles: false,
    })
  })

  it('列表工具栏按当前顺序发送前几篇并使用通知设置的摘要字数', async () => {
    const user = userEvent.setup()
    notificationAPI.ListExternalChannels.mockResolvedValue([{ id: 'wechat', name: '微信通知', enabled: true, verified: true }])
    setup(true)
    const toolbar = within(await screen.findByRole('group', { name: '文章操作' }))
    const trigger = toolbar.getByRole('button', { name: '筛选与更多选项' })
    await user.click(trigger)
    await user.click(await screen.findByRole('menuitem', { name: '发送列表文章' }))
    const defaultDialog = within(await screen.findByRole('dialog', { name: '发送到' }))
    expect(defaultDialog.getByRole('spinbutton', { name: '发送前几篇' })).toHaveValue(10)
    await user.keyboard('{Escape}')
    await waitFor(() => expect(trigger).toHaveFocus())
    const settingsTrigger = screen.getByRole('button', { name: '打开设置' })
    await act(async () => {
      await user.click(settingsTrigger)
      await import('@/features/settings/SettingsDialog')
    })
    const settings = within(await screen.findByRole('dialog', { name: '设置' }))
    await user.click(settings.getByRole('button', { name: '通知' }))
    const count = await screen.findByRole('spinbutton', { name: '默认发送条数' })
    const summary = screen.getByRole('spinbutton', { name: '默认摘要字数' })
    expect(summary).toHaveValue(50)
    await user.clear(count)
    await user.type(count, '3')
    await user.clear(summary)
    await user.type(summary, '25{Enter}')
    await waitFor(() => expect(api.update).toHaveBeenLastCalledWith(expect.objectContaining({
      article_share_count: 3, article_share_summary_limit: 25,
    }), expect.any(Number)))
    await user.keyboard('{Escape}')
    await waitFor(() => expect(settingsTrigger).toHaveFocus())
    await user.click(trigger)
    await user.click(await screen.findByRole('menuitem', { name: '发送列表文章' }))
    const share = within(await screen.findByRole('dialog', { name: '发送到' }))
    expect(share.getByRole('spinbutton', { name: '发送前几篇' })).toHaveValue(3)
    for (const field of ['标题', '链接', '摘要']) {
      expect(share.getByRole('checkbox', { name: field })).toBeChecked()
    }
    const split = share.getByRole('switch', { name: '逐篇发送' })
    const limit = share.getByRole('spinbutton', { name: '单条消息字数上限' })
    expect(split).not.toBeChecked()
    expect(limit).toHaveValue(1500)
    await user.click(split)
    await user.clear(limit)
    await user.type(limit, '900')
    await user.click(await share.findByRole('checkbox', { name: '全部渠道' }))
    await user.click(share.getByRole('button', { name: '发送' }))
    await waitFor(() => expect(notificationAPI.SendArticle).toHaveBeenLastCalledWith({
      article_ids: ['a-0', 'a-1', 'a-2'], channel_ids: ['wechat'],
      title: true, link: true, summary: true, full_text: false, summary_limit: 25, message_limit: 900, split_articles: true,
    }))
  })

  it('微信绑定失败后显示具体原因，并停止自动轮询', async () => {
    notificationAPI.StartWeChatBinding.mockResolvedValue({ id: 'wechat-qr', status: 'wait' })
    notificationAPI.PollWeChatBinding.mockImplementation(() => Object.assign(
      Promise.reject(new Error('无法读取微信私聊消息')), { cancel: vi.fn() },
    ))
    const user = userEvent.setup()
    setup()
    await user.click(await screen.findByRole('button', { name: '打开设置' }))
    await user.click(await screen.findByRole('button', { name: '通知' }))
    await user.click(await screen.findByRole('button', { name: '添加渠道' }))
    await user.type(screen.getByRole('textbox', { name: '渠道名称' }), '微信测试')
    await user.click(screen.getByRole('button', { name: '平台' }))
    await user.click(await screen.findByRole('option', { name: '微信' }))
    await user.click(screen.getByRole('button', { name: '生成微信二维码' }))
    expect(await screen.findByText('无法读取微信私聊消息')).toBeInTheDocument()
    expect(screen.queryByText('用微信扫描二维码')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '重新生成二维码' })).toBeEnabled()
    await act(() => new Promise(resolve => window.setTimeout(resolve, 1350)))
    expect(notificationAPI.PollWeChatBinding).toHaveBeenCalledTimes(1)
  })

  it('通过更多打开工具栏设置，搜索并保存常驻操作', async () => {
    const user = userEvent.setup()
    setup(true)
    await user.click(await screen.findByRole('button',{name:'打开文章：测试文章 0'}))
    const pane = within(screen.getByRole('complementary',{name:'阅读面板'}))
    await user.click(pane.getByRole('button',{name:'更多'}))
    const menuCategory = await screen.findByRole('menuitem', { name: '归类' })
    expect(menuCategory.querySelector('[data-meaning=folder]')).toBeInTheDocument()
    await user.click(await screen.findByRole('menuitem',{name:'工具栏设置…'}))
    const settings = await screen.findByRole('dialog',{name:'设置'})
    await user.click(within(settings).getByRole('button',{name:'常驻工具栏按钮'}))
    await user.keyboard('文章分类')
    const categoryOption = screen.getByRole('option', { name: '归类' })
    expect(categoryOption.querySelector('[data-meaning=folder]')).toBeInTheDocument()
    expect(categoryOption).toHaveAttribute('aria-checked', 'false')
    await user.click(categoryOption)
    expect(categoryOption).toHaveAttribute('aria-checked', 'true')
    await user.clear(screen.getByRole('combobox'))
    await user.keyboard('收藏')
    await user.click(screen.getByRole('option',{name:'收藏'}))
    await user.keyboard('{Escape}')
    await user.keyboard('{Escape}')
    expect(pane.getByRole('button',{name:'归类'}).querySelector('[data-meaning=folder]')).toBeInTheDocument()
    expect(pane.queryByRole('button',{name:'收藏'})).not.toBeInTheDocument()
    await waitFor(() => expect(api.update).toHaveBeenLastCalledWith(expect.objectContaining({
      reader_toolbar_pinned: ['refresh', 'translate', 'summary', 'ai', 'categories'],
    }), expect.any(Number)))
  })

  it.each(['full', 'off'] as const)('从瀑布流阅读返回时清除所选正文（%s）', async animation => {
    const user = userEvent.setup()
    api.get.mockResolvedValue({ preferences: preferencesFixture({ article_view_mode: 'masonry', reader_layout: 'fill', animation }), revision: 0 })
    reader.get.mockResolvedValue({ article_id: 'a-0', html: '<p>返回前选中的正文文字</p>', text: '返回前选中的正文文字', mode: 'feed',
      has_cached: false, has_original: false })
    const { client } = setup()
    const articles = articleFixtures(1).map(article => ({ ...article, contentText: '' }))
    act(() => client.setQueryData(articleQueryKey, initialLibraryData({ items: articles, hasMore: false })))
    await user.click(await screen.findByRole('button', { name: '打开文章：测试文章 0' }))
    const text = await screen.findByText('返回前选中的正文文字')
    const selection = window.getSelection()!
    const range = document.createRange()
    range.selectNodeContents(text)
    const previousRects = Object.getOwnPropertyDescriptor(Range.prototype, 'getClientRects')
    Object.defineProperty(Range.prototype, 'getClientRects', { configurable: true, value: () => [new DOMRect(30, 40, 50, 16)] })
    const prose = text.closest('.reader-content')!
    Object.defineProperties(prose, { clientWidth: { value: 100 }, clientHeight: { value: 100 } })
    try {
      selection.removeAllRanges()
      selection.addRange(range)
      fireEvent(document, new Event('selectionchange'))
      await waitFor(() => expect(document.querySelector('.text-selection > span')).toBeInTheDocument())
      fireEvent.click(screen.getByRole('button', { name: '返回文章浏览' }))
      expect(selection.isCollapsed).toBe(true)
      expect(document.querySelector('.text-selection > span')).not.toBeInTheDocument()
      expect(document.documentElement).not.toHaveAttribute('data-text-selection-painted')
    } finally {
      selection.removeAllRanges()
      if (previousRects) Object.defineProperty(Range.prototype, 'getClientRects', previousRects)
      else Reflect.deleteProperty(Range.prototype, 'getClientRects')
    }
  })

  it('正文右键在浏览器清除选区后仍保留底色和复制内容', async () => {
    const user = userEvent.setup()
    reader.get.mockResolvedValue({ article_id: 'a-0', html: '<p>用于验证的正文文字</p>', text: '用于验证的正文文字', mode: 'feed',
      has_cached: false, has_original: false })
    const { client } = setup()
    const articles = articleFixtures(1).map(article => ({ ...article, contentText: '' }))
    act(() => client.setQueryData(articleQueryKey, initialLibraryData({ items: articles, hasMore: false })))
    await user.click(await screen.findByRole('button', { name: '打开文章：测试文章 0' }))
    const paragraph = await screen.findByText('用于验证的正文文字')
    const selection = window.getSelection()!
    const range = document.createRange()
    range.setStart(paragraph.firstChild!, 2)
    range.setEnd(paragraph.firstChild!, 4)
    selection.removeAllRanges()
    selection.addRange(range)
    const previousRects = Object.getOwnPropertyDescriptor(Range.prototype, 'getClientRects')
    const previousRect = Object.getOwnPropertyDescriptor(Range.prototype, 'getBoundingClientRect')
    Object.defineProperty(Range.prototype, 'getBoundingClientRect', { configurable: true, value: () => new DOMRect(10, 40, 70, 40) })
    const previousHitTest = Object.getOwnPropertyDescriptor(document, 'elementFromPoint')
    Object.defineProperty(Range.prototype, 'getClientRects', {
      configurable: true, value: () => [new DOMRect(30, 40, 50, 16), new DOMRect(10, 64, 35, 16)],
    })
    Object.defineProperty(document, 'elementFromPoint', { configurable: true, value: () => paragraph })
    try {
      const prose = paragraph.closest('.reader-content')!
      Object.defineProperties(prose, { clientWidth: { value: 100 }, clientHeight: { value: 100 } })
      const painted = () => [...document.querySelectorAll('.text-selection > span')]
      fireEvent(document, new Event('selectionchange'))
      await waitFor(() => expect(painted()).toHaveLength(2))
      expect(painted()[0]).toHaveStyle({ top: '40px', height: '20px' })
      expect(painted()[1]).toHaveStyle({ top: '60px', height: '20px' })
      const beforeMenu = painted().map(line => line.getAttribute('style'))
      fireEvent.contextMenu(paragraph)
      selection.removeAllRanges()
      fireEvent(document, new Event('selectionchange'))
      const copy = await screen.findByRole('menuitem', { name: '复制' })
      expect(painted().map(line => line.getAttribute('style'))).toEqual(beforeMenu)
      await user.click(copy)
      expect(host.copy).toHaveBeenCalledWith('验证')
      expect(painted()).toHaveLength(0)
    } finally {
      selection.removeAllRanges()
      if (previousRects) Object.defineProperty(Range.prototype, 'getClientRects', previousRects)
      else Reflect.deleteProperty(Range.prototype, 'getClientRects')
      if (previousRect) Object.defineProperty(Range.prototype, 'getBoundingClientRect', previousRect)
      else Reflect.deleteProperty(Range.prototype, 'getBoundingClientRect')
      if (previousHitTest) Object.defineProperty(document, 'elementFromPoint', previousHitTest)
      else Reflect.deleteProperty(document, 'elementFromPoint')
    }
  })

  it.each([
    { mac: true, shortcut: 'Meta+F', keys: '{Meta>}f{/Meta}' },
    { mac: false, shortcut: 'Control+F', keys: '{Control>}f{/Control}' },
  ])('文章查找共用选区和焦点，支持 $shortcut', async ({ mac, shortcut, keys }) => {
    const user = userEvent.setup()
    host.isMac.mockReturnValue(mac)
    api.get.mockResolvedValue({ preferences: preferencesFixture({ animation: 'off' }), revision: 0 })
    setup(true)
    await user.click(await screen.findByRole('button', { name: '打开文章：测试文章 0' }))
    const paragraph = await screen.findByText('这是一段用于组件测试的正文。')
    const otherParagraph = screen.getByText('第二段保留段落顺序。')
    const selection = window.getSelection()!
    const previousRect = Object.getOwnPropertyDescriptor(Range.prototype, 'getBoundingClientRect')
    const previousRects = Object.getOwnPropertyDescriptor(Range.prototype, 'getClientRects')
    Object.defineProperty(Range.prototype, 'getBoundingClientRect', { configurable: true, value: () => new DOMRect() })
    Object.defineProperty(Range.prototype, 'getClientRects', { configurable: true, value: () => [] })
    try {
      selection.setBaseAndExtent(paragraph.firstChild!, 6, paragraph.firstChild!, 10)
      fireEvent.contextMenu(paragraph)
      selection.removeAllRanges()
      const menu = await screen.findByRole('menu', { name: '阅读上下文菜单' })
      const find = within(menu).getByRole('menuitem', { name: '查找' })
      expect(find).toHaveAttribute('aria-keyshortcuts', shortcut)
      expect(find.lastElementChild).toHaveTextContent(mac ? '⌘+F' : 'Ctrl+F')
      expect(within(menu).queryByRole('menuitem', { name: '搜索文章' })).not.toBeInTheDocument()
      await user.click(find)
      const input = await screen.findByRole('searchbox', { name: '查找文章内容' })
      expect(input).toHaveFocus()
      expect(input).toHaveValue('组件测试')
      expect(within(screen.getByRole('search', { name: '在文章内查找' })).getByRole('status')).toHaveTextContent('1 / 1')

      await user.keyboard('{Escape}')
      expect(input).not.toBeInTheDocument()
      selection.setBaseAndExtent(otherParagraph.firstChild!, 3, otherParagraph.firstChild!, 5)
      const more = within(screen.getByRole('complementary', { name: '阅读面板' })).getByRole('button', { name: '更多' })
      await user.click(more)
      selection.removeAllRanges()
      const menuFind = await screen.findByRole('menuitem', { name: '查找' })
      expect(menuFind).toHaveAttribute('aria-keyshortcuts', shortcut)
      menuFind.focus()
      await user.keyboard('{Enter}')
      const reopened = await screen.findByRole('searchbox', { name: '查找文章内容' })
      expect(reopened).toHaveFocus()
      expect(reopened).toHaveValue('保留')

      screen.getByRole('heading', { name: '测试文章 0' }).focus()
      selection.setBaseAndExtent(paragraph.firstChild!, 11, paragraph.firstChild!, 14)
      await user.keyboard(keys)
      expect(reopened).toHaveFocus()
      expect(reopened).toHaveValue('正文。')
      expect(screen.queryByRole('textbox', { name: '搜索全部文章' })).not.toBeInTheDocument()

      if (mac) {
        screen.getByRole('heading', { name: '测试文章 0' }).focus()
        selection.setBaseAndExtent(otherParagraph.firstChild!, 0, otherParagraph.firstChild!, 3)
        act(() => host.onCommand.mock.lastCall![0]('search'))
        expect(reopened).toHaveValue('第二段')
        expect(reopened).toHaveFocus()
      }

      selection.removeAllRanges()
      await user.click(more)
      await user.keyboard('{Escape}')
      expect(screen.queryByRole('menuitem', { name: '查找' })).not.toBeInTheDocument()
      expect(reopened).toBeInTheDocument()

      selection.removeAllRanges()
      fireEvent.contextMenu(screen.getByRole('heading', { name: '全部文章' }))
      const libraryMenu = await screen.findByRole('menu', { name: '阅读上下文菜单' })
      const search = within(libraryMenu).getByRole('menuitem', { name: '搜索文章' })
      expect(search).toHaveAttribute('aria-keyshortcuts', '/')
      await user.click(search)
      expect(await screen.findByRole('textbox', { name: '搜索全部文章' })).toBeInTheDocument()
    } finally {
      selection.removeAllRanges()
      if (previousRect) Object.defineProperty(Range.prototype, 'getBoundingClientRect', previousRect)
      else Reflect.deleteProperty(Range.prototype, 'getBoundingClientRect')
      if (previousRects) Object.defineProperty(Range.prototype, 'getClientRects', previousRects)
      else Reflect.deleteProperty(Range.prototype, 'getClientRects')
    }
  })

  it('输入框右键保留剪切与粘贴，受控搜索状态随编辑更新', async()=>{
    setup()
    await userEvent.click(await screen.findByRole('button',{name:'搜索文章'}))
    const field=screen.getByRole('textbox',{name:'搜索全部文章'}) as HTMLInputElement
    await userEvent.type(field,'abcdef')
    field.setSelectionRange(1,3)
    await act(async()=>{fireEvent.contextMenu(field);await new Promise(resolve=>setTimeout(resolve,0))})
    expect(document.querySelector('.field-selection mark')).toHaveTextContent('bc')
    let copied:()=>void=()=>{}
    host.copy.mockImplementationOnce(()=>new Promise<void>(resolve=>{copied=resolve}))
    await userEvent.click(await screen.findByRole('menuitem',{name:'剪切'}))
    await act(async()=>{copied();await new Promise(resolve=>setTimeout(resolve,0))})
    expect(host.copy).toHaveBeenCalledWith('bc')
    expect(document.querySelector('.field-selection')).toBeNull()
    await waitFor(()=>expect(useWorkspace.getState().search).toBe('adef'))
    field.setSelectionRange(1,1)
    await act(async()=>{fireEvent.contextMenu(field);await new Promise(resolve=>setTimeout(resolve,0))})
    let pasted:(text:string)=>void=()=>{}
    host.paste.mockImplementationOnce(()=>new Promise<string>(resolve=>{pasted=resolve}))
    await userEvent.click(await screen.findByRole('menuitem',{name:'粘贴'}))
    await act(async()=>{pasted('粘贴文本');await new Promise(resolve=>setTimeout(resolve,0))})
    await waitFor(()=>expect(useWorkspace.getState().search).toBe('a粘贴文本def'))
  })

  it('真实数据读取失败提供重试，正文按选择单独读取',async()=>{
    library.list.mockRejectedValueOnce(new Error('数据库不可读'))
    const client=new QueryClient({defaultOptions:{queries:{retry:false}}})
    render(<App client={client}/>)
    expect(await screen.findByText('暂时无法读取文章')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button',{name:'重新读取文章'}))
    expect(await screen.findByText('暂无文章')).toBeInTheDocument()
    const articles=articleFixtures(1).map(article=>({...article,contentText:''}))
    act(()=>client.setQueryData(articleQueryKey,initialLibraryData({items:articles,hasMore:false})))
    reader.get.mockResolvedValueOnce({article_id:'a-0',html:'<p>按需读取的完整正文</p><pre><code class="language-python">def hello(): return &quot;&lt;script&gt;&quot;</code></pre>',text:'按需读取的完整正文',mode:'feed',has_cached:false,has_original:false})
    await userEvent.click(await screen.findByRole('button',{name:'打开文章：测试文章 0'}))
    expect(await screen.findByText('按需读取的完整正文')).toBeInTheDocument()
    expect(reader.get).toHaveBeenCalledWith('a-0','feed',expect.any(AbortSignal))
    await waitFor(() => expect(document.querySelector('code .hljs-keyword')).toHaveTextContent('def'))
    expect(document.querySelector('code')).toHaveTextContent('<script>')
    expect(document.querySelector('code script')).toBeNull()
  })

  it('命令面板打开期间切换英文，保留中文命令搜索别名', async () => {
    const { choose } = await import('@/i18n')
    const user = userEvent.setup()
    setup()
    await user.click(await screen.findByRole('button', { name: '命令面板' }))
    const dialog = await screen.findByRole('dialog', { name: '命令面板' })
    try {
      act(() => choose('en'))
      const search = await within(dialog).findByRole('combobox', { name: 'Search commands' })
      expect(within(dialog).getByRole('listbox', { name: 'Search results' })).toBeInTheDocument()
      await user.type(search, '打开设置')
      expect(await within(dialog).findByRole('option', { name: 'Settings…' })).toBeInTheDocument()
    } finally {
      act(() => choose('zh-Hans'))
      localStorage.removeItem('fealdhord.ui-language')
    }
  })

  it('命令面板名称与行为一致，精简设置仍保留功能状态和焦点', async()=>{
    setup()
    const trigger=await screen.findByRole('button',{name:'命令面板'})
    expect(trigger).toHaveAttribute('aria-keyshortcuts','Control+K')
    await userEvent.click(trigger)
    const dialog=await screen.findByRole('dialog',{name:'命令面板'})
    expect(within(dialog).getByRole('combobox',{name:'搜索命令'})).toBeInTheDocument()
    const settingsCommand = within(dialog).getByRole('option', { name: '打开设置' })
    const shortcut = settingsCommand.querySelector('[data-slot="command-shortcut"]')
    expect(shortcut).toHaveTextContent('Ctrl+,')
    expect(shortcut?.querySelectorAll('kbd')).toHaveLength(2)
    expect(settingsCommand.querySelector('[data-meaning="check"]')).toBeNull()

    await userEvent.click(screen.getByRole('option',{name:'订阅管理…'}))
    const settingsDialog = within(await screen.findByRole('dialog', { name: '设置' }))
    expect(await settingsDialog.findByRole('textbox', { name: '订阅或网页地址' })).toBeInTheDocument()
    expect(screen.queryByText(/RSS 阶段/)).not.toBeInTheDocument()
    // 刷新状态也可能有同名关闭按钮，定位 Dialog 自带的关闭文本。
    await userEvent.click(settingsDialog.getByText('关闭', { selector: 'button > .sr-only' }))
    await waitFor(()=>expect(screen.getByRole('button',{name:'打开设置'})).toHaveFocus())
  })

  it('命令面板无匹配时显示询问 AI 选项，点击后将输入内容发送给 AI', async () => {
    const user = userEvent.setup()
    listAIConfiguration.mockResolvedValue({
      providers: [{ id: 'p-1', name: 'OpenAI', protocol: 'responses', endpoint: 'https://api.example.com', enabled: true }],
      models: [{ id: 'm-1', providerId: 'p-1', name: 'gpt-4o', displayName: 'GPT-4o', enabled: true, reasoningLevels: [] }],
      assignments: [{ task: 'chat', modelId: 'm-1' }],
    })
    chat.List.mockResolvedValue([])
    chat.Create.mockResolvedValue({ id: 'conv-ask', title: '大地方', pinned: false, archived: false })
    chat.Messages.mockResolvedValue([])
    chat.Send.mockResolvedValue(undefined)
    setup()

    await user.click(await screen.findByRole('button', { name: '命令面板' }))
    const dialog = await screen.findByRole('dialog', { name: '命令面板' })
    await user.type(within(dialog).getByRole('combobox', { name: '搜索命令' }), '大地方')

    const askButton = await within(dialog).findByRole('button', { name: /询问 AI：“大地方”/ })
    await user.click(askButton)

    await waitFor(() => expect(chat.Create).toHaveBeenCalledWith({ kind: 'global', id: '' }, '大地方'))
    await waitFor(() => expect(chat.Send).toHaveBeenCalledWith(expect.objectContaining({
      conversationId: 'conv-ask',
      text: '大地方',
      modelId: 'm-1',
    })))
  })

  it.each(['list', 'masonry'] as const)('%s 接近底部自动载入，跳过空页，失败后可重试', async mode => {
    const observations: { root: Element | Document | null | undefined; target: Element; intersect: (visible: boolean) => void }[] = []
    vi.stubGlobal('IntersectionObserver', class {
      constructor(private callback: IntersectionObserverCallback, private options: IntersectionObserverInit) {}
      observe(target: Element) {
        observations.push({
          root: this.options.root, target,
          intersect: visible => this.callback([{ target, isIntersecting: visible } as IntersectionObserverEntry], this as unknown as IntersectionObserver),
        })
      }
      disconnect() {}
    })
    api.get.mockResolvedValue({ preferences: preferencesFixture({ article_view_mode: mode }), revision: 0 })
    library.list
      .mockResolvedValueOnce({ items: [], hasMore: true, nextCursor: 'third' })
      .mockRejectedValueOnce(new Error('读取失败'))
      .mockResolvedValueOnce({ items: [{ ...articleFixtures(1)[0], id: 'last' }], hasMore: false })

    const { client, container } = setup()
    await screen.findByRole('heading',{name:'全部文章'})
    act(() => client.setQueryData(articleQueryKey, initialLibraryData({ items: articleFixtures(20), hasMore: true, nextCursor: 'second' })))
    await waitFor(() => expect(observations).toHaveLength(1))
    const viewport = container.querySelector('.article-scroll')
    const first = observations[0]
    expect(first.root).toBe(viewport)
    expect(first.target.previousElementSibling).toBe(viewport?.querySelector('.virtual-articles'))
    expect(screen.queryByRole('button', { name: '载入更多文章' })).not.toBeInTheDocument()
    act(() => first.intersect(false))
    expect(library.list).not.toHaveBeenCalled()
    act(() => { first.intersect(true); first.intersect(true) })
    await waitFor(() => expect(observations).toHaveLength(2))
    expect(library.list).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ cursor: 'second' }), expect.any(AbortSignal))

    act(() => observations[1].intersect(true))
    const retry = await screen.findByRole('button', { name: '重试' })
    expect(library.list).toHaveBeenLastCalledWith(expect.objectContaining({ cursor: 'third' }), expect.any(AbortSignal))
    expect(observations).toHaveLength(2)
    await userEvent.click(retry)
    await waitFor(() => expect(libraryArticles(client.getQueryData<LibraryData>(articleQueryKey))).toHaveLength(21))
    expect(library.list).toHaveBeenCalledTimes(3)
    expect(screen.queryByRole('button', { name: '重试' })).not.toBeInTheDocument()
  })

  it('偏好保存失败仍然可见',async()=>{
    setup()
    await screen.findByRole('heading',{name:'全部文章'})
    act(()=>useWorkspace.setState({saveStatus:'error',saveError:'保存失败'}))
    expect(await screen.findByText('偏好保存失败')).toBeInTheDocument()
  })

  it('启动备份失败时显示原因，重启应用而非重复查询设置', async () => {
    const { Events } = await import('@wailsio/runtime')
    const emit = vi.mocked(Events.Emit).mockResolvedValue(true)
    api.get.mockRejectedValueOnce(Object.assign(new Error('Database error'), { code: 'StartupBackup' }))
    setup()
    expect(await screen.findByText('升级前备份失败，请检查可用磁盘空间和写入权限。')).toBeInTheDocument()
    const retry = screen.getByRole('button', { name: '重启并重试' })
    await userEvent.click(retry)
    expect(emit).toHaveBeenCalledWith('fealdhord:retry-startup')
    expect(retry).toBeDisabled()
    expect(api.get).toHaveBeenCalledTimes(1)
  })

  it('设置载入失败显示重试，不能冒充已恢复成功', async () => {
    api.get.mockRejectedValueOnce(new Error('数据库不可用'))
    setup()
    expect(await screen.findByText('暂时无法读取本地设置')).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: '阅读视图' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: '重新载入' }))
    expect(await screen.findByRole('heading', { name: '全部文章' })).toBeInTheDocument()
  })
})

describe('菜单图标与快捷键',()=>{
 it('关于显示真实版本和源码入口，开发者模式控制帮助菜单', async () => {
  const user = userEvent.setup()
  host.isWindows.mockReturnValue(true)
  setup()
  const help = await screen.findByRole('menuitem', { name: '帮助' })
  await user.click(help)
  expect(screen.queryByRole('menuitem', { name: '开发者工具' })).not.toBeInTheDocument()
  await user.click(await screen.findByRole('menuitem', { name: '关于折栈' }))
  const settings = within(await screen.findByRole('dialog', { name: '设置' }))
  expect(await settings.findByRole('heading', { name: '折栈' })).toBeInTheDocument()
  expect(await settings.findByText('0.1.0-alpha.15')).toBeInTheDocument()
  await user.click(settings.getByRole('button', { name: '复制版本' }))
  expect(host.copy).toHaveBeenCalledWith('折栈 0.1.0-alpha.15')
  const versionToast = (await screen.findByText('已复制版本信息')).closest<HTMLElement>('[data-slot="toast"]')!
  // JSDOM 不加载应用样式，显式模拟 Toast 卡片的 pointer-events-auto。
  versionToast.style.pointerEvents = 'auto'
  await user.hover(versionToast)
  await user.click(within(versionToast).getByRole('button', { name: '关闭通知' }))
  await waitFor(() => expect(screen.queryByText('已复制版本信息')).not.toBeInTheDocument())
  expect(screen.getByRole('dialog', { name: '设置' })).toBeInTheDocument()
  expect(host.openURL).not.toHaveBeenCalled()
  await user.click(settings.getByRole('link', { name: '查看源码' }))
  expect(host.openURL).toHaveBeenCalledWith('https://github.com/coolerks/Fealdhord')
  const developerMode = settings.getByRole('switch', { name: '开发者模式' })
  expect(developerMode).not.toBeChecked()
  await user.click(developerMode)
  await waitFor(() => expect(api.update).toHaveBeenCalledWith(expect.objectContaining({ developer_mode: true }), expect.any(Number)))
  await user.keyboard('{Escape}')
  await waitFor(() => expect(screen.getByRole('button', { name: '打开设置' })).toHaveFocus())

  await user.click(help)
  await user.click(await screen.findByRole('menuitem', { name: '开发者工具' }))
  expect(host.openDevTools).toHaveBeenCalledOnce()
  await user.click(help)
  await user.click(await screen.findByRole('menuitem', { name: '连接诊断…' }))
  expect(await screen.findByRole('dialog', { name: '连接诊断' })).toBeInTheDocument()
  expect(await screen.findByText('桌面服务已连接')).toBeInTheDocument()
 })
 it('右键按上下文分组，快捷键不冒充另一个文章目标，菜单整行播放图标',async()=>{
  const {client}=setup(true)
  const article=await screen.findByRole('button',{name:'打开文章：测试文章 1'})
  act(()=>useWorkspace.getState().patch({selected_article_id:'a-0',reader_open:false}))
  await act(async()=>{fireEvent.contextMenu(article);await new Promise(resolve=>setTimeout(resolve,0))})
  const menu=screen.getByRole('menu',{name:'阅读上下文菜单'})
  expect(within(menu).getAllByRole('group',{name:'文章操作'})).toHaveLength(2)
  expect(within(menu).getByRole('menuitem',{name:'在浏览器打开原文'})).toBeInTheDocument()
  expect(within(menu).getByRole('menuitem',{name:'永久删除'})).toBeInTheDocument()
  expect(within(menu).queryByRole('group',{name:'视图'})).not.toBeInTheDocument()
  expect(within(menu).queryByRole('group',{name:'应用'})).not.toBeInTheDocument()
  expect(within(menu).queryByRole('group',{name:'文本编辑'})).not.toBeInTheDocument()
  expect(menu.querySelectorAll('[role=separator]')).toHaveLength(1)
  for(const item of within(menu).getAllByRole('menuitem')) expect(item.querySelector('.animated-glyph svg')).toBeInTheDocument()
  const favorite=within(menu).getByRole('menuitem',{name:'收藏/取消收藏'})
  expect(favorite).not.toHaveAttribute('aria-keyshortcuts')
  await userEvent.hover(favorite)
  expect(favorite.querySelector('[data-animating=true]')).toBeInTheDocument()
  await userEvent.click(favorite)
  await waitFor(()=>expect(libraryArticles(client.getQueryData<LibraryData>(articleQueryKey))[1].isFavorite).toBe(true))
  expect(useWorkspace.getState().preferences?.selected_article_id).toBe('a-0')
 })
 it('输入框、设置空白区与笔记导航不弹出无关全局右键菜单',async()=>{
  const user=userEvent.setup()
  setup()
  await screen.findByRole('heading',{name:'全部文章'})
  await user.click(screen.getByRole('button',{name:'搜索文章'}))
  const field=screen.getByRole('textbox',{name:'搜索全部文章'})
  await act(async()=>{fireEvent.contextMenu(field);await new Promise(resolve=>setTimeout(resolve,0))})
  const textMenu=screen.getByRole('menu',{name:'阅读上下文菜单'})
  expect(within(textMenu).getByRole('group',{name:'文本编辑'})).toBeInTheDocument()
  expect(within(textMenu).queryByRole('group',{name:'视图'})).not.toBeInTheDocument()
  expect(within(textMenu).queryByRole('group',{name:'应用'})).not.toBeInTheDocument()
  await user.keyboard('{Escape}')

  const notesNav=screen.getByRole('button',{name:'笔记'})
  await act(async()=>{fireEvent.contextMenu(notesNav);await new Promise(resolve=>setTimeout(resolve,0))})
  expect(screen.queryByRole('menu')).not.toBeInTheDocument()

  await user.click(screen.getByRole('button',{name:'打开设置'}))
  const settingsHeading=await screen.findByRole('heading',{name:'界面与交互'})
  await act(async()=>{fireEvent.contextMenu(settingsHeading);await new Promise(resolve=>setTimeout(resolve,0))})
  expect(screen.queryByRole('menu')).not.toBeInTheDocument()
 })
 it('侧栏分类与订阅右键可直接打开编辑弹窗',async()=>{
  const user=userEvent.setup()
  const {client}=setup()
  await screen.findByRole('heading',{name:'全部文章'})
  vi.mocked(rssAPI.list).mockResolvedValueOnce({
   items:[{id:'feed-1',revision:1,title:'订阅一',url:'https://example.com/rss.xml',archived:false,category_ids:['cat-1']} as Feed],
   categories:[{id:'cat-1',name:'科技',parent_id:''}],
  })
  act(()=>{
   client.setQueryData(['navigation'],{
    categories:[{id:'cat-1',revision:1,parent_id:'',name:'科技',icon:'folder',color:'',description:'',sort_position:0,total:5,unread:2}],
    feeds:[{id:'feed-1',title:'订阅一',unread:3,total:10}],
    totals:{total:10,unread:5,favorites:0},
   })
  })

  const catBtn=await screen.findByRole('button',{name:'浏览分类 科技'})
  await act(async()=>{fireEvent.contextMenu(catBtn);await new Promise(resolve=>setTimeout(resolve,0))})
  await user.click(await screen.findByRole('menuitem',{name:'编辑分类'}))
  const catDialog=await screen.findByRole('dialog',{name:'编辑分类'})
  expect(within(catDialog).getByLabelText('名称')).toHaveValue('科技')
  await user.click(within(catDialog).getByRole('button',{name:'取消'}))
  expect(screen.queryByRole('dialog',{name:'编辑分类'})).not.toBeInTheDocument()

  const feedBtn=await screen.findByRole('button',{name:'浏览订阅 订阅一'})
  await act(async()=>{fireEvent.contextMenu(feedBtn);await new Promise(resolve=>setTimeout(resolve,0))})
  await user.click(await screen.findByRole('menuitem',{name:'编辑订阅'}))
  const feedDialog=await screen.findByRole('dialog',{name:'编辑订阅'})
  expect(await within(feedDialog).findByLabelText('名称')).toHaveValue('订阅一')
  expect(within(feedDialog).getByLabelText('订阅地址')).toHaveValue('https://example.com/rss.xml')
  await user.click(within(feedDialog).getByRole('button',{name:'取消'}))
  expect(screen.queryByRole('dialog',{name:'编辑订阅'})).not.toBeInTheDocument()
 })
 it('macOS 右键显示系统格式，关闭动态时 Portal 也保持静态',async()=>{
  host.isMac.mockReturnValue(true)
  api.get.mockResolvedValue({preferences:preferencesFixture({animation:'off'}),revision:0})
  setup()
  const heading=await screen.findByRole('heading',{name:'全部文章'})
  await act(async()=>{fireEvent.contextMenu(heading);await new Promise(resolve=>setTimeout(resolve,0))})
  const menu=screen.getByRole('menu',{name:'阅读上下文菜单'})
  expect(within(menu).getAllByRole('group')).toHaveLength(2)
  const settings=within(menu).getByRole('menuitem',{name:'设置…'})
  expect(settings.lastElementChild).toHaveTextContent('⌘+,')
  expect(settings).toHaveAttribute('aria-keyshortcuts','Meta+,')
  await userEvent.hover(settings)
  expect(menu.querySelector('[data-animating=true]')).not.toBeInTheDocument()
 })
 it('只读文本菜单保留复制和全选，禁用修改项；Windows 编辑菜单有相同快捷键',async()=>{
  setup()
  await userEvent.click(await screen.findByRole('button',{name:'搜索文章'}))
  const field=screen.getByRole('textbox',{name:'搜索全部文章'}) as HTMLInputElement
  await userEvent.type(field,'abcdef')
  field.readOnly=true;field.setSelectionRange(0,2)
  await act(async()=>{fireEvent.contextMenu(field);await new Promise(resolve=>setTimeout(resolve,0))})
  const group=screen.getByRole('group',{name:'文本编辑'})
  expect(within(group).getByRole('menuitem',{name:'剪切'})).toHaveAttribute('data-disabled')
  expect(within(group).getByRole('menuitem',{name:'粘贴'})).toHaveAttribute('data-disabled')
  const copy=within(group).getByRole('menuitem',{name:'复制'})
  expect(copy).toHaveAttribute('aria-keyshortcuts','Control+C')
  expect(copy.lastElementChild).toHaveTextContent('Ctrl+C')
  await userEvent.click(copy)
  expect(host.copy).toHaveBeenCalledWith('ab')
  await userEvent.click(screen.getByRole('menuitem',{name:'编辑'}))
  const menu=await screen.findByRole('menu',{name:'编辑'})
  const paste=within(menu).getByRole('menuitem',{name:'粘贴'})
  expect(paste.querySelector('.animated-glyph svg')).toBeInTheDocument()
  expect(paste.lastElementChild).toHaveTextContent('Ctrl+V')
 })
})


it('从不加载图片时立即隐藏已有封面，不等待后端 Query 重取', async()=>{
  const prefs=preferencesFixture();prefs.remote_images='never'
  api.get.mockResolvedValue({preferences:prefs,revision:0})
  setup(true)
  await screen.findByRole('button',{name:'打开文章：测试文章 0'})
  expect(document.querySelector('.article-cover img')).toBeNull()
})

it('首次直接进入未读页面打开文章并自动标为已读后，阅读面板保持打开且可继续操作', async()=>{
  const unreadItems = articleFixtures(2).map(article => ({ ...article, isRead: false, isFavorite: false }))
  const readIDs = new Set<string>()
  library.list.mockImplementation(async () => ({
    items: unreadItems.filter(article => !readIDs.has(article.id)),
    hasMore: false,
  }))
  library.setRead.mockImplementation(async (id: string, value: boolean) => {
    if (value) readIDs.add(id)
    else readIDs.delete(id)
  })
  api.get.mockResolvedValue({
    preferences: preferencesFixture({
      selected_scope: 'unread',
      article_view_mode: 'masonry',
      reader_open: false,
      reader_auto_read: true,
      animation: 'off',
    }),
    revision: 0,
  })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<App client={client} />)

  const firstCard = await screen.findByRole('button', { name: '打开文章：测试文章 0' })
  await userEvent.click(firstCard)

  await waitFor(() => expect(library.setRead).toHaveBeenCalledWith('a-0', true))
  // 未读列表重取完成，第一篇文章已不在未读列表中
  await waitFor(() => expect(screen.queryByRole('button', { name: '打开文章：测试文章 0' })).not.toBeInTheDocument())

  // 阅读面板必须仍然保持打开，显示文章标题与正文
  const readerPane = screen.getByRole('complementary', { name: '阅读面板' })
  expect(within(readerPane).getByRole('heading', { name: '测试文章 0' })).toBeInTheDocument()

  // 仍可在阅读面板内继续收藏文章，状态即时更新
  const favoriteBtn = within(readerPane).getByRole('button', { name: '收藏' })
  await userEvent.click(favoriteBtn)
  await waitFor(() => expect(library.setFavorite).toHaveBeenCalledWith('a-0', true))
  expect(favoriteBtn).toHaveAttribute('aria-pressed', 'true')
})

describe('命令面板跨工作区跳转', () => {
  it.each(['today', 'category'])('在 %s 打开全库检索的文章', async scope => {
    const user = userEvent.setup()
    const { client } = setup(true)
    await screen.findByRole('button', { name: '打开文章：测试文章 0' })
    if (scope === 'category') {
      act(() => client.setQueryData(['navigation'], {
        categories: [{ id: 'track', parent_id: '', name: '科技', icon: 'folder', unread: 1 }],
        feeds: [], totals: { total: 20, unread: 10, favorites: 3 },
      }))
      await user.click(await screen.findByRole('button', { name: '浏览分类 科技' }))
      await screen.findByRole('region', { name: '分类概览' })
    } else {
      act(() => useWorkspace.getState().selectScope('today'))
    }
    await user.keyboard('{Control>}k{/Control}')
    const input = await screen.findByRole('combobox', { name: '搜索命令' })
    fireEvent.keyDown(input, { key: 'k', ctrlKey: true })
    await waitFor(() => expect(useWorkspace.getState().paletteOpen).toBe(false))
    await user.keyboard('{Control>}k{/Control}')
    const dialog = await screen.findByRole('dialog', { name: '命令面板' })
    await user.click(within(dialog).getByRole('tab', { name: '文章' }))
    library.list.mockResolvedValueOnce({ items: [{ ...articleFixtures(1)[0], id: 'outside', title: '跨范围检索' }], hasMore: false })
    await user.type(within(dialog).getByRole('combobox'), '跨范围检索')
    await user.click(await within(dialog).findByRole('option', { name: /跨范围检索/ }))
    expect(await screen.findByRole('heading', { name: '跨范围检索' })).toBeInTheDocument()
  })

  it('按稳定 ID 定位设置行，消费定位请求后仍保留高亮', async () => {
    setup()
    await screen.findByRole('button', { name: '命令面板' })
    act(() => useWorkspace.getState().showSettings('general', { settingId: 'general:command-palette-tabs' }))
    const row = (await screen.findByText('命令面板显示分类标签栏')).closest('[data-setting-id]')
    expect(row).toHaveAttribute('data-setting-id', 'general:command-palette-tabs')
    await waitFor(() => expect(useWorkspace.getState().settingsHighlight).toBeNull())
    expect(row).toHaveClass('setting-search-flash')
  })

  it('连续快捷加入四个 Skill，输入框保留前三个且不发送', async () => {
    const user = userEvent.setup()
    const names = ['alpha', 'beta', 'gamma', 'delta']
    listSkills.mockResolvedValue(names.map(name => ({ name, description: name, enabled: true })))
    chat.List.mockResolvedValue([])
    chat.Messages.mockResolvedValue([])
    setup()
    await screen.findByRole('button', { name: '命令面板' })
    for (const name of names) {
      await user.keyboard('{Control>}k{/Control}')
      const dialog = await screen.findByRole('dialog', { name: '命令面板' })
      await user.click(within(dialog).getByRole('tab', { name: 'AI' }))
      const option = await within(dialog).findByRole('option', { name: new RegExp(name) })
      fireEvent.pointerMove(option)
      fireEvent.keyDown(within(dialog).getByRole('combobox'), { key: 'Enter', ctrlKey: true })
      await waitFor(() => expect(useWorkspace.getState().paletteOpen).toBe(false))
      await waitFor(() => expect(useChatTarget.getState().pendingSkill).toBeNull())
      if (name !== 'delta') await screen.findByRole('button', { name: '移除技能 ' + name })
    }
    // 状态先关闭，退场结束后对话区才恢复到无障碍树。
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '命令面板' })).not.toBeInTheDocument())
    expect(screen.getAllByRole('button', { name: /移除技能/ }).map(el => el.getAttribute('aria-label')))
      .toEqual(['移除技能 alpha', '移除技能 beta', '移除技能 gamma'])
    expect(chat.Send).not.toHaveBeenCalled()
  })
})
