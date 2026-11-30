import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { TranslationSettings } from './TranslationSettings'

const api = vi.hoisted(() => ({
  settings: vi.fn(),
  save: vi.fn(),
  listProviderConfigs: vi.fn(),
  saveProviderConfig: vi.fn(),
  deleteProviderConfig: vi.fn(),
  testProvider: vi.fn(),
  aiList: vi.fn(),
  aiAssign: vi.fn(),
}))

vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/articleai/api', () => ({
  Evaluate: vi.fn(),
  Settings: api.settings,
  Save: api.save,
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
  Assign: api.aiAssign,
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
  vi.clearAllMocks()
  api.aiList.mockResolvedValue(baseAIConfig)
  api.aiAssign.mockResolvedValue(undefined)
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
  await waitFor(() => expect(api.aiAssign).toHaveBeenCalledWith('translation', 'model-claude'))

  // 切换到已添加的百度翻译
  await user.click(engineSelect)
  await user.click(screen.getByRole('option', { name: '百度翻译' }))
  await waitFor(() => expect(api.save).toHaveBeenLastCalledWith(expect.objectContaining({
    translationEngine: 'baidu',
  })))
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
  render(<QueryClientProvider client={client}><TooltipProvider><TranslationSettings /></TooltipProvider></QueryClientProvider>)

  const promptInput = await screen.findByLabelText('翻译提示词')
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
})
