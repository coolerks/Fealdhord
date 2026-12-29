import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { MCPSettings, SkillsSettings } from '../AIPlatformSettings'
import { TranslatedMarketText, setMarketTranslationMode, useMarketAutoTranslate } from './useMarketTranslation'

const mocks = vi.hoisted(() => ({
  notify: vi.fn(),
  list: vi.fn(),
  check: vi.fn(),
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
  CheckSkillUpdates: mocks.check,
  Skills: async () => [{ name: 'demo', description: 'sample', markdown: 'x', source: { id: 'a/b/c' }, enabled: true }],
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
