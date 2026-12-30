import { useEffect, useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { MCPSettings, SkillsSettings } from '../AIPlatformSettings'
import { MCPMarketDetailView } from './MCPInstallDialog'
import {
  SettingsDetailOverlay,
  SettingsOverlayContext,
  closeActiveSettingsOverlay,
  createOverlayStackManager,
  registerGlobalOverlayCloser,
} from '../settings-header-context'
import { TranslatedMarketText, setMarketTranslationMode, useMarketAutoTranslate } from './useMarketTranslation'

const mocks = vi.hoisted(() => ({
  notify: vi.fn(),
  list: vi.fn(),
  getMCPDetail: vi.fn(),
  check: vi.fn(),
  saveSkill: vi.fn(),
  details: vi.fn(),
  translate: vi.fn(),
  settings: undefined as { translationEngine: string; translationTargetLang: string } | undefined,
}))
const translateKey = (key: string) => key
vi.mock('@/lib/notifications', () => ({ notify: mocks.notify }))
vi.mock('@/i18n', async original => ({
  ...await original<typeof import('@/i18n')>(),
  useUI: () => translateKey,
  useLocale: () => 'zh-CN',
}))
vi.mock('@/features/article-ai/settings-query', () => ({ useArticleAISettings: () => ({ data: mocks.settings }) }))
vi.mock('../../../../bindings/github.com/coolerks/Fealdhord/internal/translation/api', () => ({ TranslateTexts: mocks.translate }))
vi.mock('../../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/api', () => ({
  ListMCPMarket: mocks.list,
  GetMCPMarketServer: mocks.getMCPDetail,
  CheckSkillUpdates: mocks.check,
  Skills: async () => [{ name: 'demo', description: 'sample', markdown: 'x', source: { id: 'a/b/c' }, enabled: true }],
  SkillDetails: async () => mocks.details() ?? ({ name: 'demo', description: 'sample', markdown: '# Original', enabled: true, builtin: false }),
  SaveSkillPackage: mocks.saveSkill,
  MCPClients: async () => [],
  MCPServer: async () => ({ url: '', config: { port: 8769, tools: [] } }),
  RecentAudit: async () => [],
  ToolList: async () => [],
  Grants: async () => [],
}))

afterEach(() => {
  cleanup()
  setMarketTranslationMode('off')
  mocks.settings = undefined
  vi.resetAllMocks()
})

it('更新检查按本次结果提示，检查失败保留更新标志，确认最新后清除', async () => {
  render(<QueryClientProvider client={new QueryClient()}><SkillsSettings initialTab="installed" /></QueryClientProvider>)
  const latest = { name: 'demo', sourceId: 'a/b/c', hasUpdate: false }
  const update = { ...latest, hasUpdate: true }
  const failed = { ...latest, error: 'offline' }
  async function check(result: unknown[], key: string, badge: boolean) {
    mocks.check.mockResolvedValueOnce(result)
    fireEvent.click(await screen.findByText('market_checkUpdates'))
    await waitFor(() => expect(mocks.notify.mock.lastCall?.[0]).toBe(key))
    expect(Boolean(screen.queryByText('market_update'))).toBe(badge)
  }
  await check([update], 'market_updatesFound', true)
  await check([failed], 'market_updatesFailed', true)
  await check([update, { ...failed, name: 'other' }], 'market_updatesPartialFailed', true)
  await check([failed, { ...latest, name: 'other' }], 'market_updatesOnlyFailed', true)
  await check([latest], 'market_noUpdates', false)
})

it('空页自动续查，刷新仅强制拉取一次', async () => {
  mocks.list
    .mockResolvedValueOnce({ items: [], nextCursor: 'next' })
    .mockResolvedValue({ items: [], nextCursor: '' })
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TooltipProvider>
        <MCPSettings />
      </TooltipProvider>
    </QueryClientProvider>,
  )
  await waitFor(() => expect(mocks.list).toHaveBeenCalledTimes(2))
  const refreshBtn = screen.getByRole('button', { name: 'market_refresh' })
  await waitFor(() => expect(refreshBtn).not.toBeDisabled())
  fireEvent.click(refreshBtn)
  await waitFor(() => expect(mocks.list).toHaveBeenCalledTimes(3))
  fireEvent.change(screen.getByPlaceholderText('market_searchMCP'), { target: { value: 'demo' } })
  await waitFor(() => expect(mocks.list).toHaveBeenCalledTimes(4))
  expect(mocks.list.mock.calls.map(([q]) => q.forceRefresh)).toEqual([false, false, true, false])
})

function Descriptions({ texts }: { texts: string[] }) {
  useMarketAutoTranslate(texts)
  return <TranslatedMarketText text={texts[0]} allowManual />
}

function pendingTranslations() {
  const finish: ((engine: string, targetLang: string, text: string) => void)[] = []
  mocks.translate.mockImplementation(({ texts }) => new Promise(resolve => {
    finish.push((engine, targetLang, text) => resolve({ engine, targetLang, translations: texts.map(() => text) }))
  }))
  return finish
}

it('等待设置就绪并隔离目标语言和引擎，迟到的旧响应不会替换当前译文', async () => {
  const finish = pendingTranslations()
  setMarketTranslationMode('translated')
  const view = render(<Descriptions texts={['sample']} />)
  expect(mocks.translate).not.toHaveBeenCalled()
  function select(translationEngine: string, translationTargetLang: string) {
    mocks.settings = { translationEngine, translationTargetLang }
    view.rerender(<Descriptions texts={['sample']} />)
  }
  select('ai', 'ja')
  select('ai', 'pt')
  select('google_free', 'pt')
  expect(mocks.translate.mock.calls.map(([q]) => q.targetLang)).toEqual(['ja', 'pt', 'pt'])
  await act(async () => {
    finish[2]('google_free', 'pt', 'current')
    finish[1]('ai', 'pt', 'old engine')
    finish[0]('ai', 'ja', 'old language')
  })
  expect(screen.getByText('current')).toBeInTheDocument()
  select('ai', 'ja')
  expect(screen.getByText('old language')).toBeInTheDocument()
  expect(mocks.translate).toHaveBeenCalledTimes(3)
})

it('双语切译文保持同一批请求，关闭后停止后续批次', async () => {
  const finish = pendingTranslations()
  mocks.settings = { translationEngine: 'ai', translationTargetLang: 'pt' }
  const texts = Array.from({ length: 72 }, (_, i) => 'description ' + i)
  setMarketTranslationMode('bilingual')
  render(<Descriptions texts={texts} />)
  act(() => setMarketTranslationMode('translated'))
  expect(mocks.translate).toHaveBeenCalledTimes(1)
  await act(async () => finish[0]('ai', 'pt', 'first'))
  act(() => setMarketTranslationMode('off'))
  await act(async () => finish[1]('ai', 'pt', 'second'))
  expect(mocks.translate.mock.calls.map(([q]) => q.texts[0])).toEqual(['description 0', 'description 8'])
  expect(screen.getByText(texts[0])).toBeInTheDocument()
})

it('手动翻译失败允许重试，切换引擎后不沿用已展开的旧译文', async () => {
  mocks.settings = { translationEngine: 'ai', translationTargetLang: 'ja' }
  mocks.translate.mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce({ engine: 'ai', targetLang: 'ja', translations: ['manual result'] })
  const view = render(<TranslatedMarketText text="manual sample" allowManual />)
  fireEvent.click(screen.getByText('market_transBtn'))
  await waitFor(() => expect(mocks.notify).toHaveBeenCalledWith('market_transFailed', 'offline', true))
  fireEvent.click(screen.getByText('market_transBtn'))
  expect(await screen.findByText('manual result')).toBeInTheDocument()
  mocks.settings = { translationEngine: 'google_free', translationTargetLang: 'ja' }
  view.rerender(<TranslatedMarketText text="manual sample" allowManual />)
  expect(screen.queryByText('manual result')).toBeNull()
  expect(screen.getByText('manual sample')).toBeInTheDocument()
  expect(mocks.translate).toHaveBeenCalledTimes(2)
})

it('详情覆盖层激活期间锁定底层并在关闭时优先消费返回', () => {
  function Harness() {
    const [host, setHost] = useState<HTMLDivElement | null>(null)
    const [count, setCount] = useState(0)
    const [open, setOpen] = useState(false)
    const [manager] = useState(() => createOverlayStackManager(setCount))
    useEffect(() => registerGlobalOverlayCloser(manager.closeTopOverlay), [manager])
    return (
      <SettingsOverlayContext.Provider value={{
        overlayHost: host,
        fullscreen: true,
        hasOverlay: count > 0,
        registerOverlay: manager.registerOverlay,
        closeTopOverlay: manager.closeTopOverlay,
      }}>
        <input aria-label="settings-search" />
        <section data-testid="underlay" inert={count > 0} aria-hidden={count > 0 || undefined}>
          <button type="button" onClick={() => setOpen(true)}>open-detail</button>
        </section>
        <div ref={setHost} />
        <SettingsDetailOverlay open={open} detailKey="sample" onClose={() => setOpen(false)}>
          <button type="button">detail-action</button>
        </SettingsDetailOverlay>
      </SettingsOverlayContext.Provider>
    )
  }
  const view = render(<div role="dialog"><Harness /></div>)
  const openBtn = screen.getByText('open-detail')
  openBtn.focus()
  expect(document.activeElement).toBe(openBtn)
  expect(view.getByTestId('underlay')).not.toHaveAttribute('aria-hidden')
  fireEvent.click(openBtn)
  expect(view.getByTestId('underlay')).toHaveAttribute('aria-hidden', 'true')
  const detailAction = screen.getByText('detail-action')
  expect(detailAction).toBeInTheDocument()
  // 焦点移入覆盖层容器而非直接聚焦首个按钮，防止顶部图标按钮的 Tooltip 自动弹出
  expect(document.activeElement).not.toBe(openBtn)
  expect(document.activeElement).not.toBe(detailAction)
  expect(document.activeElement?.contains(detailAction)).toBe(true)
  act(() => {
    expect(closeActiveSettingsOverlay()).toBe(true)
  })
  expect(view.getByTestId('underlay')).not.toHaveAttribute('aria-hidden')
  expect(document.activeElement).toBe(openBtn)
  expect(closeActiveSettingsOverlay()).toBe(false)

  fireEvent.click(openBtn)
  const search = screen.getByLabelText('settings-search')
  search.focus()
  act(() => { closeActiveSettingsOverlay() })
  expect(search).toHaveFocus()
})

it('Skill 编辑修改内容后关闭会提示放弃确认，未修改则直接关闭', async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TooltipProvider>
        <SkillsSettings initialTab="installed" />
      </TooltipProvider>
    </QueryClientProvider>,
  )
  const editBtn = await screen.findByRole('button', { name: 'menu_edit' })
  fireEvent.click(editBtn)
  await screen.findByLabelText('SKILL.md')
  fireEvent.click(screen.getByText('list_cancel'))
  await waitFor(() => expect(screen.queryByLabelText('SKILL.md')).toBeNull())

  fireEvent.click(editBtn)
  const dirtyTextarea = await screen.findByLabelText('SKILL.md')
  fireEvent.change(dirtyTextarea, { target: { value: '# Original\nunsaved paragraph' } })
  fireEvent.click(screen.getByText('list_cancel'))
  expect(await screen.findByText('skillUI_discardDesc')).toBeInTheDocument()
  expect(screen.getByLabelText('SKILL.md')).toBeInTheDocument()
  fireEvent.click(screen.getByText('translateUI_discard'))
  await waitFor(() => expect(screen.queryByLabelText('SKILL.md')).toBeNull())
})

it('MCP 详情加载中或加载失败不误报模板无效，并提供原地重试', async () => {
  let rejectDetail: ((err: Error) => void) | undefined
  mocks.getMCPDetail.mockImplementationOnce(() => new Promise((_resolve, reject) => {
    rejectDetail = reject
  }))
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TooltipProvider>
        <MCPMarketDetailView
          target={{
            provider: 'featured',
            serverId: 'review-sample',
            item: {
              id: 'review-sample',
              provider: 'featured',
              canonicalId: 'review-sample',
              name: 'Review Sample',
              description: 'Offline sample',
              transports: ['stdio'],
              installations: [],
            } as never,
          }}
        />
      </TooltipProvider>
    </QueryClientProvider>,
  )
  // 加载中显示加载提示而非模板无效
  expect(screen.getByText('market_loading')).toBeInTheDocument()
  expect(screen.queryByText('market_mcpInvalidTemplate')).toBeNull()

  // 加载失败显示失败提示与重试按钮，不误报模板无效
  await act(async () => {
    rejectDetail?.(new Error('offline'))
  })
  expect(await screen.findByText('market_loadFailed')).toBeInTheDocument()
  expect(screen.queryByText('market_mcpInvalidTemplate')).toBeNull()

  // 重试返回空模板后才提示模板无效
  mocks.getMCPDetail.mockResolvedValueOnce({
    id: 'review-sample',
    provider: 'featured',
    canonicalId: 'review-sample',
    name: 'Review Sample',
    description: 'Offline sample',
    transports: ['stdio'],
    installations: [],
  })
  fireEvent.click(screen.getByText('reader_retry'))
  expect(await screen.findByText('market_mcpInvalidTemplate')).toBeInTheDocument()
})

it('Skill 保存期间禁止修改正文，保存成功后自动将焦点归还触发按钮', async () => {
  let resolveSave: (() => void) | undefined
  mocks.saveSkill.mockImplementationOnce(() => new Promise<void>(resolve => {
    resolveSave = resolve
  }))
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TooltipProvider>
        <SkillsSettings initialTab="installed" />
      </TooltipProvider>
    </QueryClientProvider>,
  )
  const editBtn = await screen.findByRole('button', { name: 'menu_edit' })
  editBtn.focus()
  fireEvent.click(editBtn)
  const textarea = await screen.findByLabelText('SKILL.md')
  fireEvent.change(textarea, { target: { value: 'DRAFT ONE' } })
  fireEvent.click(screen.getByText('skillUI_save'))

  // 保存期间文本框处于只读禁用态，拒绝后续修改
  await waitFor(() => expect(textarea).toBeDisabled())
  expect(textarea).toHaveAttribute('readonly')
  fireEvent.keyDown(document, { key: 'Escape' })
  fireEvent.pointerDown(document.body, { button: 0, pointerType: 'mouse' })
  expect(screen.queryByText('skillUI_discardDesc')).toBeNull()
  expect(screen.getByText('list_cancel')).toBeDisabled()
  expect(editBtn).toBeDisabled()
  expect(mocks.saveSkill).toHaveBeenCalledTimes(1)

  await act(async () => {
    resolveSave?.()
  })
  await waitFor(() => expect(screen.queryByLabelText('SKILL.md')).toBeNull())
  await waitFor(() => expect(document.activeElement).toBe(editBtn))
})

it('MCP 市场来源标签支持左右方向键切换', async () => {
  mocks.list.mockResolvedValue({ items: [], nextCursor: '' })
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TooltipProvider>
        <MCPSettings />
      </TooltipProvider>
    </QueryClientProvider>,
  )
  const featuredTab = await screen.findByRole('tab', { name: 'market_featuredTab' })
  const officialTab = screen.getByRole('tab', { name: 'market_officialTab' })
  featuredTab.focus()
  expect(featuredTab).toHaveAttribute('aria-selected', 'true')
  fireEvent.keyDown(featuredTab, { key: 'ArrowRight' })
  await waitFor(() => expect(officialTab).toHaveAttribute('aria-selected', 'true'))
})

it('多文件 Skill 取消放弃后焦点回到正文并保留草稿', async () => {
  mocks.details.mockReturnValueOnce({
    name: 'demo', markdown: '# Original', enabled: true, resources: [{ path: 'notes.txt', size: 5 }],
  })
  render(<QueryClientProvider client={new QueryClient()}>
    <TooltipProvider><SkillsSettings initialTab="installed" /></TooltipProvider>
  </QueryClientProvider>)
  fireEvent.click(await screen.findByRole('button', { name: 'menu_edit' }))
  const editor = await screen.findByRole('textbox', { name: 'SKILL.md' })
  fireEvent.change(editor, { target: { value: '保留这段草稿' } })
  fireEvent.click(screen.getByText('list_cancel'))
  await screen.findByText('skillUI_discardDesc')
  fireEvent.keyDown(document, { key: 'Escape' })
  await waitFor(() => expect(editor).toHaveFocus())
  expect(editor).toHaveValue('保留这段草稿')
})

it('Skill 保存后的列表刷新结束时保留用户已经选择的搜索框', async () => {
  const client = new QueryClient()
  render(<QueryClientProvider client={client}>
    <TooltipProvider>
      <input aria-label="settings-search" />
      <SkillsSettings initialTab="installed" />
    </TooltipProvider>
  </QueryClientProvider>)
  const edit = await screen.findByRole('button', { name: 'menu_edit' })
  fireEvent.click(edit)
  const editor = await screen.findByLabelText('SKILL.md')
  await waitFor(() => expect(editor).toBeEnabled())
  let finishRefresh!: () => void
  const refresh = new Promise<void>(resolve => { finishRefresh = resolve })
  vi.spyOn(client, 'invalidateQueries').mockReturnValueOnce(refresh)
  fireEvent.change(editor, { target: { value: 'draft' } })
  fireEvent.click(screen.getByText('skillUI_save'))
  await waitFor(() => expect(editor).not.toBeInTheDocument())
  expect(edit).toBeDisabled()
  const search = screen.getByLabelText('settings-search')
  search.focus()
  await act(async () => { finishRefresh() })
  await waitFor(() => expect(edit).toBeEnabled())
  expect(search).toHaveFocus()
})
