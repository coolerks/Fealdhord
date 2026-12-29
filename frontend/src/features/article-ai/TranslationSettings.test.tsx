import { StrictMode, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { TranslationSettings } from './TranslationSettings'
import { ArticleAISettings } from './ArticleAISettings'

const api = vi.hoisted(() => ({
  settings: vi.fn(),
  save: vi.fn(),
  listProviderConfigs: vi.fn(),
  saveProviderConfig: vi.fn(),
  deleteProviderConfig: vi.fn(),
  testProvider: vi.fn(),
  aiList: vi.fn(),
  setTranslationMethod: vi.fn(),
}))

vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/articleai/api', () => ({
  Evaluate: vi.fn(),
  Settings: api.settings,
  Save: api.save,
  SetTranslationMethod: api.setTranslationMethod,
}))

vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/translation/api', () => ({
  Get: vi.fn(),
  Translate: vi.fn(),
  Cancel: vi.fn(),
  Clear: vi.fn(),
  Languages: vi.fn(),
  Providers: vi.fn(),
  ListProviderConfigs: api.listProviderConfigs,
  GetProviderConfig: vi.fn(),
  SaveProviderConfig: api.saveProviderConfig,
  DeleteProviderConfig: api.deleteProviderConfig,
  TestProvider: api.testProvider,
}))

vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/aiconfig/api', () => ({
  List: api.aiList,
}))

const baseSettings = {
  classification: false,
  featured: false,
  prompt: '',
  revision: 1,
  requestsPerHour: 100,
  tokensPerHour: 200000,
  minimumImportance: 0.7,
  minimumRelevance: 0.6,
  autoTranslate: false,
  autoTranslateScope: 'summary',
  translateOnOpen: false,
  translationTargetLang: 'zh-CN',
  translationPrompt: '保留专有名词',
  translationEngine: 'ai',
  translationBatchKiB: 0,
  summary: { onOpen: false, hanLimit: 600, englishLimit: 350 },
}

const baseAIConfig = {
  providers: [
    { id: 'prov-1', revision: 1, name: 'OpenAI', protocol: 'responses', baseUrl: '', enabled: true, hasCredential: true },
    { id: 'prov-off', revision: 1, name: 'Disabled', protocol: 'responses', baseUrl: '', enabled: false, hasCredential: true },
  ],
  models: [
    { id: 'model-gpt', revision: 1, providerId: 'prov-1', name: 'gpt-4o-mini', displayName: 'GPT-4o mini', enabled: true },
    { id: 'model-claude', revision: 1, providerId: 'prov-1', name: 'claude-3-5', displayName: 'Claude 3.5', enabled: true },
    { id: 'model-off', revision: 1, providerId: 'prov-off', name: 'off-model', displayName: 'Off Model', enabled: true },
  ],
  assignments: [{ task: 'translation', modelId: 'model-gpt' }],
}

beforeEach(() => {
  vi.resetAllMocks()
  api.aiList.mockResolvedValue(baseAIConfig)
  api.setTranslationMethod.mockImplementation(async (engine, _modelID, revision) => ({
    ...baseSettings, translationEngine: engine, revision: revision + 1,
  }))
  api.listProviderConfigs.mockResolvedValue([])
})

it('翻译方式仅包含 2 个免费方式、已添加的 BYOK 供应商和所有已启用的 AI 模型', async () => {
  const user = userEvent.setup()
  let revision = 1
  api.settings.mockResolvedValue(baseSettings)
  api.save.mockImplementation(async value => ({ ...value, revision: ++revision }))
  api.listProviderConfigs.mockResolvedValue([
    { id: 'baidu', appId: '20240001', region: '', endpoint: '', edition: 'standard', hasSecret: true, secretMasked: 'baid****1234' },
  ])

  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><TooltipProvider><TranslationSettings /></TooltipProvider></QueryClientProvider>)

  const engineSelect = await screen.findByLabelText('翻译方式')
  await user.click(engineSelect)

  expect(screen.getByRole('option', { name: 'Microsoft Edge（免费）' })).toBeInTheDocument()
  expect(screen.getByRole('option', { name: 'Google 翻译（免费）' })).toBeInTheDocument()
  expect(screen.getByRole('option', { name: '百度翻译' })).toBeInTheDocument()
  expect(screen.getByRole('option', { name: 'GPT-4o mini · OpenAI' })).toBeInTheDocument()
  expect(screen.getByRole('option', { name: 'Claude 3.5 · OpenAI' })).toBeInTheDocument()

  // 未添加的 BYOK 供应商和已停用服务的 AI 模型不应出现在可选范围
  expect(screen.queryByRole('option', { name: '彩云小译' })).toBeNull()
  expect(screen.queryByRole('option', { name: 'Off Model · Disabled' })).toBeNull()

  // 切换到另一个 AI 模型
  await user.click(screen.getByRole('option', { name: 'Claude 3.5 · OpenAI' }))
  await waitFor(() => expect(api.setTranslationMethod).toHaveBeenCalledWith('ai', 'model-claude', 1))
  await waitFor(() => expect(engineSelect).toBeEnabled())

  // 切换到已添加的百度翻译
  await user.click(engineSelect)
  await user.click(screen.getByRole('option', { name: '百度翻译' }))
  await waitFor(() => expect(api.setTranslationMethod).toHaveBeenLastCalledWith('baidu', '', 2))
  await waitFor(() => expect(engineSelect).toHaveTextContent('百度翻译'))
  const { choose } = await import('@/i18n')
  try {
    act(() => choose('en'))
    expect(engineSelect).toHaveTextContent('Baidu Translate')
    expect(document.getElementById('translation-target-lang')).toHaveTextContent('简体中文')
    expect(api.setTranslationMethod).toHaveBeenCalledTimes(2)
    expect(api.save).not.toHaveBeenCalled()
  } finally {
    act(() => choose('zh-Hans'))
    localStorage.removeItem('fealdhord.ui-language')
  }
  expect(screen.queryByLabelText('翻译提示词')).toBeNull()
})

it('可先添加 BYOK 翻译供应商，随后即可在翻译方式中选择它', async () => {
  const user = userEvent.setup()
  api.settings.mockResolvedValue({ ...baseSettings, translationEngine: 'microsoft_edge' })
  api.save.mockImplementation(async value => ({ ...value, revision: 2 }))
  api.saveProviderConfig.mockResolvedValue({
    id: 'microsoft_azure', appId: '', region: 'eastasia', endpoint: '', edition: 'f0', hasSecret: true, secretMasked: 'secr****9876',
  })

  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><TooltipProvider><TranslationSettings /></TooltipProvider></QueryClientProvider>)

  expect(await screen.findByText('还没有添加翻译供应商')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: '添加供应商' }))
  expect(await screen.findByText('添加翻译供应商', { selector: 'h2' })).toBeInTheDocument()

  await user.type(screen.getByLabelText('订阅密钥（Subscription Key）'), 'secret-azure-9876')
  await user.type(screen.getByLabelText('资源区域（Region）'), 'eastasia')
  await user.click(screen.getAllByRole('button', { name: '添加供应商' }).at(-1)!)

  await waitFor(() => expect(api.saveProviderConfig).toHaveBeenCalledWith(expect.objectContaining({
    id: 'microsoft_azure',
    secret: 'secret-azure-9876',
    region: 'eastasia',
  })))

  expect(await screen.findByText('Microsoft Azure')).toBeInTheDocument()
  await user.click(screen.getByLabelText('翻译方式'))
  expect(screen.getByRole('option', { name: 'Microsoft Azure' })).toBeInTheDocument()
})

it('仅翻译提示词在输入框下方显示放弃更改和保存按钮，其他设置项自动保存', async () => {
  const user = userEvent.setup()
  let revision = 1
  api.settings.mockResolvedValue(baseSettings)
  api.save.mockImplementation(async value => ({ ...value, revision: ++revision }))

  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<StrictMode><QueryClientProvider client={client}><TooltipProvider><TranslationSettings /></TooltipProvider></QueryClientProvider></StrictMode>)

  const promptInput = await screen.findByLabelText('翻译提示词')
  const overview = screen.getByRole('switch', { name: '自动翻译概览中的「更多文章」' })
  await user.click(overview)
  expect(localStorage.getItem('overview.autoTranslate')).toBe('true')
  await user.click(overview)
  expect(localStorage.getItem('overview.autoTranslate')).toBe('false')
  localStorage.removeItem('overview.autoTranslate')
  const translateOnOpen = screen.getByRole('switch', { name: '打开文章时自动翻译正文' })
  expect(screen.queryByRole('button', { name: '放弃更改' })).toBeNull()
  expect(screen.queryByRole('button', { name: '保存' })).toBeNull()

  await user.type(promptInput, '，语气自然')
  expect(api.save).not.toHaveBeenCalled()
  expect(screen.getByRole('button', { name: '放弃更改' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '保存' })).toBeInTheDocument()

  await user.click(translateOnOpen)
  await waitFor(() => expect(api.save).toHaveBeenCalledWith(expect.objectContaining({
    translateOnOpen: true,
    translationPrompt: '保留专有名词',
  })))
  expect(promptInput).toHaveValue('保留专有名词，语气自然')

  await user.click(screen.getByRole('button', { name: '放弃更改' }))
  expect(promptInput).toHaveValue('保留专有名词')
  expect(screen.queryByRole('button', { name: '保存' })).toBeNull()

  await user.clear(promptInput)
  await user.type(promptInput, '技术术语保留英文')
  await user.click(screen.getByRole('button', { name: '保存' }))
  await waitFor(() => expect(api.save).toHaveBeenLastCalledWith(expect.objectContaining({
    translateOnOpen: true,
    translationPrompt: '技术术语保留英文',
  })))
  await waitFor(() => expect(screen.queryByRole('button', { name: '保存' })).toBeNull())
  expect(promptInput).toBeEnabled()
  await user.type(promptInput, '，统一大小写')
  await user.click(screen.getByRole('button', { name: '保存' }))
  await waitFor(() => expect(promptInput).toBeEnabled())
  expect(api.save).toHaveBeenLastCalledWith(expect.objectContaining({ translationPrompt: '技术术语保留英文，统一大小写' }))
})

it('从文章 AI 切到翻译时，保存继续使用第一笔成功返回的版本', async () => {
  const user = userEvent.setup()
  let finishFirstSave!: () => void
  const firstSaveDone = new Promise<void>(resolve => { finishFirstSave = resolve })
  api.settings.mockResolvedValue(baseSettings)
  api.save.mockImplementationOnce(async value => {
    await firstSaveDone
    return { ...value, revision: 2 }
  })
  api.save.mockImplementationOnce(async value => ({ ...value, revision: 3 }))
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const page = (content: ReactNode) =>
    <QueryClientProvider client={client}><TooltipProvider>{content}</TooltipProvider></QueryClientProvider>
  const { rerender } = render(page(<ArticleAISettings />))
  try {
    await user.click(await screen.findByRole('switch', { name: '自动分类' }))
    await waitFor(() => expect(api.save).toHaveBeenCalledTimes(1))
    rerender(page(<TranslationSettings />))
    await user.click(await screen.findByRole('switch', { name: '打开文章时自动翻译正文' }))
    expect(api.save).toHaveBeenCalledTimes(1)
  } finally {
    finishFirstSave()
  }
  await waitFor(() => expect(api.save).toHaveBeenLastCalledWith(expect.objectContaining({
    classification: true, translateOnOpen: true, revision: 2,
  })))
})

it('重读版本冲突的设置并保留后台保存的其他字段', async () => {
  const user = userEvent.setup()
  api.settings.mockResolvedValueOnce(baseSettings)
    .mockResolvedValue({ ...baseSettings, revision: 2, featured: true })
  api.save.mockRejectedValueOnce(new Error('Conflict'))
    .mockImplementationOnce(async value => ({ ...value, revision: 3 }))
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><TooltipProvider><TranslationSettings /></TooltipProvider></QueryClientProvider>)
  await user.click(await screen.findByRole('switch', { name: '打开文章时自动翻译正文' }))
  await waitFor(() => expect(api.save).toHaveBeenLastCalledWith(expect.objectContaining({
    revision: 2, featured: true, translateOnOpen: true,
  })))
})

it('切换翻译方式失败时保留原引擎', async () => {
  const user = userEvent.setup()
  api.settings.mockResolvedValue({ ...baseSettings, translationEngine: 'microsoft_edge' })
  api.setTranslationMethod.mockRejectedValue(new Error('ConfigurationError'))
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><TooltipProvider><TranslationSettings /></TooltipProvider></QueryClientProvider>)
  const selection = await screen.findByLabelText('翻译方式')
  await user.click(selection)
  await user.click(screen.getByRole('option', { name: 'Claude 3.5 · OpenAI' }))
  expect(await screen.findByText('切换翻译方式失败，请检查所选服务或模型后重试。')).toBeInTheDocument()
  expect(selection).toHaveTextContent('Microsoft Edge（免费）')
  expect(api.save).not.toHaveBeenCalled()
})

it('删除正在使用的供应商会提示不可用，且不会自动选择另一供应商', async () => {
  const user = userEvent.setup()
  api.settings.mockResolvedValue({ ...baseSettings, translationEngine: 'baidu', autoTranslate: true })
  api.listProviderConfigs.mockResolvedValue([
    { id: 'baidu', appId: 'test', hasSecret: true, edition: 'standard' },
  ])
  api.deleteProviderConfig.mockResolvedValue(undefined)
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><TooltipProvider><TranslationSettings /></TooltipProvider></QueryClientProvider>)
  await user.click(await screen.findByRole('button', { name: /^删除$/ }))
  const confirm = await screen.findByText(/自动翻译将暂停/)
  expect(confirm).toBeInTheDocument()
  await user.click(screen.getAllByRole('button', { name: /^删除$/ }).at(-1)!)
  expect(await screen.findByText('当前翻译供应商已移除。请选择可用的翻译方式。')).toBeInTheDocument()
  expect(api.deleteProviderConfig).toHaveBeenCalledWith('baidu')
  expect(api.setTranslationMethod).not.toHaveBeenCalled()
  expect(api.save).not.toHaveBeenCalled()
})

it('目标语言与界面十语一一对应，支持按中英文搜索并选择葡萄牙语', async () => {
  const { languageOptions } = await import('@/i18n')
  const { defaultTranslationLanguages, uiLocaleToTranslationLang } = await import('@/lib/translation-api')
  expect(defaultTranslationLanguages).toHaveLength(languageOptions.length)
  for (const option of languageOptions) {
    const mapped = uiLocaleToTranslationLang(option.value)
    expect(defaultTranslationLanguages.some(lang => lang.code === mapped)).toBe(true)
  }

  const user = userEvent.setup()
  api.settings.mockResolvedValue(baseSettings)
  api.save.mockImplementation(async value => ({ ...value, revision: 2 }))
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><TooltipProvider><TranslationSettings /></TooltipProvider></QueryClientProvider>)

  const langSelect = await screen.findByLabelText('目标语言')
  await user.click(langSelect)
  await user.type(screen.getByPlaceholderText('输入文字搜索…'), '葡萄牙语')
  await user.click(screen.getByRole('option', { name: 'Português' }))
  await waitFor(() => expect(api.save).toHaveBeenCalledWith(expect.objectContaining({
    translationTargetLang: 'pt',
  })))
})
