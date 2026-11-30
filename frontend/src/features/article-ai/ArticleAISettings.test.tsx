import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ArticleAISettings } from './ArticleAISettings'

const api = vi.hoisted(() => ({
  settings: vi.fn(),
  save: vi.fn(),
  getProviderConfig: vi.fn(),
  saveProviderConfig: vi.fn(),
  testProvider: vi.fn(),
}))
vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/articleai/api', () => ({
  Evaluate: vi.fn(), Settings: api.settings, Save: api.save,
}))
vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/translation/api', () => ({
  Get: vi.fn(), Translate: vi.fn(), Cancel: vi.fn(), Clear: vi.fn(), Languages: vi.fn(), Providers: vi.fn(),
  GetProviderConfig: api.getProviderConfig,
  SaveProviderConfig: api.saveProviderConfig,
  TestProvider: api.testProvider,
}))

beforeEach(() => {
  vi.clearAllMocks()
})

it('其他设置项自动保存且拒绝非法数值，不显示顶部全局保存按钮', async () => {
  const initial = {
    classification: false, featured: false, prompt: '', revision: 1,
    requestsPerHour: 100, tokensPerHour: 200000, minimumImportance: 0.7, minimumRelevance: 0.6,
    autoTranslate: false, autoTranslateScope: 'summary', translateOnOpen: false, translationTargetLang: 'zh-CN',
    translationPrompt: '', summary: { onOpen: false, hanLimit: 600, englishLimit: 350 },
  }
  let revision = 1
  api.settings.mockResolvedValue(initial)
  api.save.mockImplementation(async value => ({ ...value, revision: ++revision }))
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><TooltipProvider><ArticleAISettings /></TooltipProvider></QueryClientProvider>)

  const han = await screen.findByRole('spinbutton', { name: '中文短文阈值（字）' })
  const english = screen.getByRole('spinbutton', { name: '英文短文阈值（词）' })
  const automatic = screen.getByRole('switch', { name: '打开文章时自动生成摘要' })
  const batch = screen.getByRole('spinbutton', { name: '单批正文上限（KiB）' })
  expect(han).toHaveValue(600)
  expect(english).toHaveValue(350)
  expect(automatic).not.toBeChecked()
  expect(batch).toHaveValue(null)
  expect(screen.queryByRole('button', { name: '保存文章 AI 设置' })).toBeNull()
  expect(screen.queryByRole('button', { name: '保存' })).toBeNull()
  expect(screen.queryByRole('button', { name: '放弃更改' })).toBeNull()

  await userEvent.clear(han)
  await userEvent.tab()
  expect(han).toHaveAttribute('aria-invalid', 'true')
  expect(api.save).not.toHaveBeenCalled()

  await userEvent.type(han, '900')
  await userEvent.tab()
  await waitFor(() => expect(api.save).toHaveBeenLastCalledWith(expect.objectContaining({
    summary: { onOpen: false, hanLimit: 900, englishLimit: 350 },
  })))

  await userEvent.clear(english)
  await userEvent.type(english, '450')
  await userEvent.tab()
  await waitFor(() => expect(api.save).toHaveBeenLastCalledWith(expect.objectContaining({
    summary: { onOpen: false, hanLimit: 900, englishLimit: 450 },
  })))

  await userEvent.click(automatic)
  await waitFor(() => expect(api.save).toHaveBeenLastCalledWith(expect.objectContaining({
    summary: { onOpen: true, hanLimit: 900, englishLimit: 450 },
  })))

  const callsBeforeInvalidBatch = api.save.mock.calls.length
  await userEvent.type(batch, '1025')
  await userEvent.tab()
  expect(batch).toHaveAttribute('aria-invalid', 'true')
  expect(api.save).toHaveBeenCalledTimes(callsBeforeInvalidBatch)

  await userEvent.clear(batch)
  await userEvent.type(batch, '32')
  await userEvent.tab()
  await waitFor(() => expect(api.save).toHaveBeenLastCalledWith(expect.objectContaining({
    translationBatchKiB: 32,
  })))

  await userEvent.clear(batch)
  await userEvent.tab()
  await waitFor(() => expect(api.save).toHaveBeenLastCalledWith(expect.objectContaining({
    translationBatchKiB: 0,
  })))

  expect(screen.queryByRole('button', { name: '保存文章 AI 设置' })).toBeNull()
})

it('仅翻译提示词在内容变更后于输入框下方显示放弃更改和保存按钮，且不干扰其他设置自动保存', async () => {
  const initial = {
    classification: false, featured: false, prompt: '', revision: 1,
    requestsPerHour: 100, tokensPerHour: 200000, minimumImportance: 0.7, minimumRelevance: 0.6,
    autoTranslate: false, autoTranslateScope: 'summary', translateOnOpen: false, translationTargetLang: 'zh-CN',
    translationPrompt: '保留专有名词', summary: { onOpen: false, hanLimit: 600, englishLimit: 350 },
  }
  let revision = 1
  api.settings.mockResolvedValue(initial)
  api.save.mockImplementation(async value => ({ ...value, revision: ++revision }))
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><TooltipProvider><ArticleAISettings /></TooltipProvider></QueryClientProvider>)

  const promptInput = await screen.findByLabelText('翻译提示词')
  const translateOnOpen = screen.getByRole('switch', { name: '打开文章时自动翻译正文' })
  expect(promptInput).toHaveValue('保留专有名词')
  expect(screen.queryByRole('button', { name: '放弃更改' })).toBeNull()
  expect(screen.queryByRole('button', { name: '保存' })).toBeNull()

  await userEvent.type(promptInput, '，语气自然')
  expect(api.save).not.toHaveBeenCalled()
  expect(screen.getByRole('button', { name: '放弃更改' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '保存' })).toBeInTheDocument()

  await userEvent.click(translateOnOpen)
  await waitFor(() => expect(api.save).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
    translateOnOpen: true,
    translationPrompt: '保留专有名词',
    revision: 1,
  })))
  expect(promptInput).toHaveValue('保留专有名词，语气自然')
  expect(screen.getByRole('button', { name: '保存' })).toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: '放弃更改' }))
  expect(promptInput).toHaveValue('保留专有名词')
  expect(screen.queryByRole('button', { name: '放弃更改' })).toBeNull()
  expect(screen.queryByRole('button', { name: '保存' })).toBeNull()

  await userEvent.clear(promptInput)
  await userEvent.type(promptInput, '技术术语保留英文')
  await userEvent.click(screen.getByRole('button', { name: '保存' }))
  await waitFor(() => expect(api.save).toHaveBeenLastCalledWith(expect.objectContaining({
    translateOnOpen: true,
    translationPrompt: '技术术语保留英文',
    revision: 2,
  })))
  await waitFor(() => expect(screen.queryByRole('button', { name: '保存' })).toBeNull())
  expect(screen.queryByRole('button', { name: '放弃更改' })).toBeNull()
})

it('切换翻译方式为百度翻译时隐藏 AI 提示词并可打开带操作步骤的配置弹窗', async () => {
  const initial = {
    classification: false, featured: false, prompt: '', revision: 1,
    requestsPerHour: 100, tokensPerHour: 200000, minimumImportance: 0.7, minimumRelevance: 0.6,
    autoTranslate: false, autoTranslateScope: 'summary', translateOnOpen: false, translationTargetLang: 'zh-CN',
    translationPrompt: '', translationEngine: 'baidu',
    summary: { onOpen: false, hanLimit: 600, englishLimit: 350 },
  }
  api.settings.mockResolvedValue(initial)
  api.getProviderConfig.mockResolvedValue({
    id: 'baidu', appId: '', region: '', endpoint: '', edition: 'standard', hasSecret: false, secretMasked: '',
  })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><TooltipProvider><ArticleAISettings /></TooltipProvider></QueryClientProvider>)

  const configButton = await screen.findByRole('button', { name: '配置凭据' })
  expect(screen.queryByLabelText('翻译提示词')).toBeNull()
  expect(screen.queryByLabelText('单批正文上限（KiB）')).toBeNull()

  await userEvent.click(configButton)
  expect(await screen.findByText('配置 百度翻译开放平台')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '操作步骤' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: '查看官方文档' })).toBeInTheDocument()
  expect(screen.getByLabelText('APP ID')).toBeInTheDocument()
  expect(screen.getByLabelText('密钥（Secret Key）')).toBeInTheDocument()
})
