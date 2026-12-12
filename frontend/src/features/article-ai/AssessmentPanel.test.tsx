import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AssessmentPanel } from './AssessmentPanel'

const api = vi.hoisted(() => ({ queue: vi.fn(), save: vi.fn() }))
vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/articleai/api', () => ({
  AssessmentOverview: async (filter: { ids?: string[] }) => ({
    counts: filter.ids?.length ? { done: 1 } : { missing: 4, done: 2, running: 1 },
    items: [{ id: 'a', title: 'Go 调度器', evaluated: 1000, state: 'done', score: 86, reason: '工程实践' }],
    batches: [], feeds: {}, blocked: '', requests: 12, tokens: 1024,
  }),
  AssessmentRules: async () => ({ preference: '关注 Go', categories: [] }),
  ControlAssessment: vi.fn(), QueueAssessment: api.queue, SaveAssessmentRule: api.save,
}))

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><TooltipProvider><AssessmentPanel requests={100} tokens={200000} /></TooltipProvider></QueryClientProvider>)
  return userEvent.setup()
}

it('按已完成状态重评时不扩大到未评估或正在运行的文章', async () => {
  const user = mount()
  await user.click(await screen.findByRole('button', { name: '已完成 2' }))
  expect(await screen.findByText(/86 分 工程实践/)).toBeVisible()
  await user.click(screen.getByRole('button', { name: '发起评估' }))
  expect(api.queue).not.toHaveBeenCalled()
  await user.click(await screen.findByRole('button', { name: '开始评估 2 篇' }))
  await waitFor(() => expect(api.queue).toHaveBeenCalledWith(expect.objectContaining({ task: 'featured', state: 'done' }), 2))
})

it('编辑阅读偏好只保存规则', async () => {
  const user = mount()
  await user.click(screen.getByRole('button', { name: '评估规则' }))
  const input = await screen.findByRole('textbox', { name: '阅读偏好' })
  expect(input).toHaveValue('关注 Go')
  await user.type(input, ' 和 SQLite')
  await user.click(screen.getByRole('button', { name: '保存规则' }))
  await waitFor(() => expect(api.save).toHaveBeenCalledWith(expect.objectContaining({ id: '', inclusion: '关注 Go 和 SQLite' })))
})

it('勾选后仅提交选中的文章 ID', async () => {
  api.queue.mockClear()
  const user = mount()
  await user.click(await screen.findByRole('button', { name: '已完成 2' }))
  await user.click(await screen.findByRole('checkbox', { name: '选择 Go 调度器' }))
  await user.click(screen.getByRole('button', { name: '评估勾选的 1 篇' }))
  await user.click(await screen.findByRole('button', { name: '开始评估 1 篇' }))
  await waitFor(() => expect(api.queue).toHaveBeenCalledWith(expect.objectContaining({ ids: ['a'] }), 1))
})
