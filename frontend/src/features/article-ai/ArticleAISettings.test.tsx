import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ArticleAISettings } from './ArticleAISettings'

const api = vi.hoisted(() => ({
  settings: vi.fn(),
  save: vi.fn(),
}))
vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/articleai/api', () => ({
  Evaluate: vi.fn(), Settings: api.settings, Save: api.save,
}))

beforeEach(() => {
  vi.clearAllMocks()
})

it('文章摘要与自动评估设置自动保存且拒绝非法数值，不包含翻译设置', async () => {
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
  expect(han).toHaveValue(600)
  expect(english).toHaveValue(350)
  expect(automatic).not.toBeChecked()
  expect(screen.queryByText('文章翻译')).toBeNull()
  expect(screen.queryByRole('button', { name: '保存文章 AI 设置' })).toBeNull()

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
})
