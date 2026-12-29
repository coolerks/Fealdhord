import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { TooltipProvider } from '@/components/ui/tooltip'
import { preferencesFixture } from '@/test/fixtures'
import { useWorkspace } from '@/stores/workspace'
import { OnboardingDialog } from './OnboardingDialog'
import { clearOnboardingCelebration } from './confetti'
import { AboutPanel } from '@/features/settings/AboutPanel'

const mockTestS3 = vi.fn()
const mockSaveAIProvider = vi.fn()
const mockSaveAIModel = vi.fn()
const mockTestAIConnection = vi.fn()
const mockFetchAIModels = vi.fn()
const mockArticleAISettings = vi.fn()
const mockArticleAISave = vi.fn()

vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/backup/service', () => ({
  GetConfig: vi.fn().mockResolvedValue({
    device_id: 'dev-1',
    device_name: 'MacBook',
    local_restore_keep_count: 3,
    has_s3_secret: false,
    has_backup_password: false,
    keyring_available: true,
    s3: { enabled: false, endpoint: '', bucket: '', prefix: '', region: '', access_key: '', path_style: false, schedule_time: '03:00', keep_count: 7, include_media: false, notify_on_failure: false },
    status: {},
  }),
  PickRestorePath: vi.fn().mockResolvedValue(''),
  PreviewLocalBackup: vi.fn(),
  RestoreLocalBackup: vi.fn(),
  PreviewRemoteBackup: vi.fn(),
  RestoreRemoteBackup: vi.fn(),
  RestartApp: vi.fn(),
  SaveConfig: vi.fn(),
  TestS3Connection: (...args: unknown[]) => mockTestS3(...args),
  ListRemoteBackups: vi.fn().mockResolvedValue([]),
}))

vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/aiconfig/api', () => ({
  List: vi.fn().mockResolvedValue({ providers: [], models: [], assignments: [] }),
  SaveProvider: (...args: unknown[]) => mockSaveAIProvider(...args),
  SaveModel: (...args: unknown[]) => mockSaveAIModel(...args),
  TestConnection: (...args: unknown[]) => mockTestAIConnection(...args),
  FetchModels: (...args: unknown[]) => mockFetchAIModels(...args),
  Assign: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/articleai/api', () => ({
  Settings: (...args: unknown[]) => mockArticleAISettings(...args),
  Save: (...args: unknown[]) => mockArticleAISave(...args),
  SetTranslationMethod: vi.fn(),
}))

vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/theme/api', () => ({
  List: vi.fn().mockResolvedValue([
    {
      manifest: { id: 'default', name: '默认主题', preview: { light: { background: '#ffffff' }, dark: { background: '#111111' } } },
      builtin: true,
      source: 'builtin',
      hasLight: true,
      hasDark: true,
      hasReadme: false,
      revision: '1',
    },
  ]),
}))

vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/netproxy/service', () => ({
  Get: vi.fn().mockResolvedValue({ mode: 'system', scheme: 'http', host: '', port: '', username: '', has_password: false, system_detected: '' }),
  Update: vi.fn().mockResolvedValue({ mode: 'system', scheme: 'http', host: '', port: '', username: '', has_password: false, system_detected: '' }),
  Test: vi.fn(),
}))

vi.mock('@/lib/rss-api', () => ({
  feedsQueryKey: ['rss', 'feeds'],
  rssAPI: {
    list: vi.fn().mockResolvedValue({ items: [] }),
    discover: vi.fn().mockResolvedValue([]),
    add: vi.fn(),
  },
}))

vi.mock('@/lib/preferences', () => ({
  preferencesAPI: {
    get: vi.fn(),
    update: vi.fn().mockImplementation(async (preferences: unknown, revision: number) => ({ preferences, revision: revision + 1 })),
    listSystemFonts: vi.fn().mockResolvedValue([]),
  },
}))

vi.mock('@/lib/api', () => ({
  desktopAPI: {
    info: vi.fn().mockResolvedValue({ name: '折栈', version: '2.0.0' }),
  },
}))

vi.mock('@/features/settings/UpdateSection', () => ({
  UpdateSection: () => null,
}))

function renderWithProviders(node: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <TooltipProvider>{node}</TooltipProvider>
    </QueryClientProvider>,
  )
}

describe('OnboardingDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearOnboardingCelebration()
    mockArticleAISettings.mockResolvedValue({
      classification: false,
      featured: false,
      prompt: '',
      revision: 0,
      requestsPerHour: 100,
      tokensPerHour: 200000,
      minimumImportance: 0.7,
      minimumRelevance: 0.6,
      autoTranslate: false,
      autoTranslateScope: 'summary',
      translateOnOpen: false,
      translationTargetLang: 'zh-CN',
      translationPrompt: '',
      translationEngine: 'ai',
      translationBatchKiB: 0,
      summary: { onOpen: false, hanLimit: 600, englishLimit: 350 },
    })
    mockArticleAISave.mockImplementation(async (value: Record<string, unknown>) => ({
      ...value,
      revision: Number(value.revision ?? 0) + 1,
    }))
    useWorkspace.setState({
      preferences: preferencesFixture({ onboarding_completed: false, default_startup_scope: 'today', list_show_translated: true }),
      revision: 0,
      version: 0,
      savedVersion: 0,
      saveError: null,
      saveStatus: 'saved',
      onboardingOpen: true,
      settingsOpen: false,
    })
  })

  it('可走完 6 步并在完成后标记 onboarding_completed 并应用启动视图', async () => {
    const user = userEvent.setup()
    renderWithProviders(<OnboardingDialog />)

    expect(await screen.findByText('欢迎使用折栈')).toBeInTheDocument()

    // 第 1 -> 2 步：外观与主题
    await user.click(screen.getByRole('button', { name: '下一步' }))
    expect(await screen.findByText('外观模式')).toBeInTheDocument()

    // 第 2 -> 3 步：阅读偏好，切换「文章列表显示译文」开关
    await user.click(screen.getByRole('button', { name: '下一步' }))
    expect(await screen.findByText('排版与译文预览')).toBeInTheDocument()
    const listTranslateSwitch = screen.getByLabelText('列表显示译文标题与摘要')
    await user.click(listTranslateSwitch)
    expect(useWorkspace.getState().preferences?.list_show_translated).toBe(false)

    // 第 3 -> 4 -> 5 -> 6 步
    await user.click(screen.getByRole('button', { name: '下一步' }))
    expect(await screen.findByPlaceholderText('输入 RSS、Atom 或网站地址')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '下一步' }))
    expect(await screen.findByRole('tab', { name: /AI 服务/ })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '下一步' }))
    expect(await screen.findByText('准备就绪')).toBeInTheDocument()

    // 点击「开始使用」
    await user.click(screen.getByRole('button', { name: '开始使用' }))
    expect(useWorkspace.getState().onboardingOpen).toBe(false)
    expect(useWorkspace.getState().preferences?.onboarding_completed).toBe(true)
    expect(useWorkspace.getState().preferences?.selected_scope).toBe('today')
    expect(document.querySelector('[data-onboarding-celebration="splash"]')).not.toBeNull()
  })

  it('跳过引导时弹出二次确认提示，确认后标记已完成且保留此前步骤修改的偏好', async () => {
    const user = userEvent.setup()
    renderWithProviders(<OnboardingDialog />)

    await user.click(screen.getByRole('button', { name: /阅读偏好/ }))
    await user.click(screen.getByLabelText('列表显示译文标题与摘要'))
    await user.click(screen.getByRole('button', { name: '跳过引导' }))

    // 应先弹出关闭确认提示，说明可在设置-关于中重新打开
    expect(await screen.findByText('关闭新手引导？')).toBeInTheDocument()
    expect(screen.getByText(/设置 → 关于/)).toBeInTheDocument()
    expect(useWorkspace.getState().onboardingOpen).toBe(true)

    await user.click(screen.getByRole('button', { name: '确认关闭' }))
    expect(useWorkspace.getState().onboardingOpen).toBe(false)
    expect(useWorkspace.getState().preferences?.onboarding_completed).toBe(true)
    expect(useWorkspace.getState().preferences?.list_show_translated).toBe(false)
  })

  it('S3 恢复表单展示与设置页一致的说明气泡，且连接失败时提供配置网络代理快捷入口', async () => {
    mockTestS3.mockResolvedValue({ connected: false, can_write: false, can_delete: false, message: 'dial tcp timeout' })
    const user = userEvent.setup()
    renderWithProviders(<OnboardingDialog />)

    await user.click(screen.getByRole('button', { name: '恢复备份' }))
    await user.click(screen.getByRole('tab', { name: /S3 云端备份/ }))
    expect(screen.getByRole('button', { name: '接口地址说明' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '前缀说明' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '访问方式说明' })).toBeInTheDocument()

    await user.type(screen.getByLabelText('接口地址'), 'https://s3.example.com')
    await user.type(screen.getByLabelText('存储桶'), 'demo-bucket')
    await user.type(screen.getByLabelText('Access Key'), 'AKIA123')
    await user.click(screen.getByRole('button', { name: '连接并获取备份列表' }))

    expect(await screen.findByText('dial tcp timeout')).toBeInTheDocument()
    const proxyBtn = screen.getByRole('button', { name: '配置网络代理' })
    await user.click(proxyBtn)
    expect(await screen.findByRole('dialog', { name: '网络代理' })).toBeInTheDocument()
  })

  it('AI 表单默认不预填，支持拉取可选模型下拉，且连接测试失败时显示配置网络代理快捷入口', async () => {
    mockSaveAIProvider.mockResolvedValue({ id: 'prov-1', revision: 1, name: 'OpenAI', protocol: 'responses', baseUrl: 'https://api.openai.com/v1', enabled: true, hasCredential: true })
    mockFetchAIModels.mockResolvedValue([{ id: 'gpt-4o-mini', displayName: 'GPT-4o mini' }])
    mockSaveAIModel.mockResolvedValue({ id: 'model-1' })
    mockTestAIConnection.mockRejectedValue(new Error('Timeout'))
    const user = userEvent.setup()
    renderWithProviders(<OnboardingDialog />)

    await user.click(screen.getByRole('button', { name: /AI 与翻译/ }))
    expect(screen.getByLabelText('服务商名称')).toHaveValue('')
    expect(screen.getByLabelText('默认模型 ID')).toHaveValue('')

    await user.type(screen.getByLabelText('服务商名称'), 'OpenAI')
    await user.type(screen.getByLabelText('接口地址'), 'https://api.openai.com/v1')
    await user.type(screen.getByLabelText('API Key'), 'sk-test')
    await user.click(screen.getByRole('button', { name: '刷新服务模型' }))
    await waitFor(() => {
      expect(mockFetchAIModels).toHaveBeenCalledWith('prov-1')
    })

    await user.type(screen.getByLabelText('默认模型 ID'), 'gpt-4o-mini')
    await user.click(screen.getByRole('button', { name: '保存并测试' }))

    await waitFor(() => {
      expect(screen.getByRole('button', { name: '配置网络代理' })).toBeInTheDocument()
    })
  })

  it('在设置-关于中点击重新打开可以再次打开新手引导', async () => {
    useWorkspace.setState({ onboardingOpen: false, settingsOpen: true })
    const user = userEvent.setup()
    renderWithProviders(<AboutPanel developerMode={false} onDeveloperModeChange={() => {}} />)

    await user.click(screen.getByRole('button', { name: /重新打开/ }))
    expect(useWorkspace.getState().onboardingOpen).toBe(true)
    expect(useWorkspace.getState().settingsOpen).toBe(false)
  })

  it('点击遮罩空白区域不会误关闭新手引导', async () => {
    const user = userEvent.setup()
    renderWithProviders(<OnboardingDialog />)

    expect(await screen.findByText('欢迎使用折栈')).toBeInTheDocument()
    const overlay = document.querySelector('[data-slot="dialog-overlay"]')
    expect(overlay).not.toBeNull()
    await user.click(overlay!)

    expect(useWorkspace.getState().onboardingOpen).toBe(true)
    expect(useWorkspace.getState().preferences?.onboarding_completed).toBe(false)
  })

  it('首次引导在第 1 步切换界面语言后，进入翻译步骤会自动预选对应目标语言', async () => {
    const { choose } = await import('@/i18n')
    const user = userEvent.setup()
    renderWithProviders(<OnboardingDialog />)
    try {
      await user.click(await screen.findByRole('button', { name: 'Português' }))
      await user.click(screen.getByRole('button', { name: /IA e tradução/ }))
      await waitFor(() => expect(mockArticleAISave).toHaveBeenCalledWith(expect.objectContaining({
        translationTargetLang: 'pt',
      })))
    } finally {
      choose('zh-Hans')
      localStorage.removeItem('fealdhord.ui-language')
    }
  })

  it('重新打开新手引导时不会覆盖已有翻译目标语言', async () => {
    const { choose } = await import('@/i18n')
    useWorkspace.setState({
      preferences: preferencesFixture({ onboarding_completed: true }),
      onboardingOpen: true,
    })
    const user = userEvent.setup()
    renderWithProviders(<OnboardingDialog />)
    try {
      await user.click(await screen.findByRole('button', { name: 'Português' }))
      await user.click(screen.getByRole('button', { name: /IA e tradução/ }))
      await waitFor(() => expect(mockArticleAISettings).toHaveBeenCalled())
      expect(mockArticleAISave).not.toHaveBeenCalled()
    } finally {
      choose('zh-Hans')
      localStorage.removeItem('fealdhord.ui-language')
    }
  })
})
