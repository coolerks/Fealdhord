import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { preferencesAPI, type SystemFont } from '@/lib/preferences'
import { ReaderFontSelect } from './ReaderFontSelect'

afterEach(() => vi.restoreAllMocks())

function setup(value: string) {
  const client = new QueryClient()
  const onChange = vi.fn()
  const view = render(<QueryClientProvider client={client}>
    <TooltipProvider><ReaderFontSelect value={value} onChange={onChange} /></TooltipProvider>
  </QueryClientProvider>)
  return { onChange, close: () => { view.unmount(); client.clear() } }
}

it('加载期间保留已选字体，并能用其他语言的名称搜索', async () => {
  let resolve!: (fonts: SystemFont[]) => void
  vi.spyOn(preferencesAPI, 'listSystemFonts').mockReturnValue(new Promise<SystemFont[]>(complete => { resolve = complete }))
  const { onChange, close } = setup('家族繁體')
  try {
    const picker = screen.getByRole('button', { name: '阅读字体' })
    expect(picker).toHaveTextContent('家族繁體')
    expect(screen.getByRole('status')).toHaveTextContent('正在读取系统字体')
    expect(picker).not.toHaveTextContent('未安装')
    resolve([{ family: 'Family', displayName: '家族简体', aliases: ['家族繁體', 'Alpha alias'] }])
    await screen.findByText('家族简体（Family）')
    expect(onChange).not.toHaveBeenCalled()

    const user = userEvent.setup()
    await user.click(picker)
    await user.type(screen.getByRole('combobox'), 'Alpha alias')
    await user.click(screen.getByRole('option', { name: /家族简体/ }))
    expect(onChange).toHaveBeenCalledWith('Family')
  } finally {
    close()
  }
})

it('读取失败后允许重试，只有成功返回的目录才能确认字体缺失', async () => {
  vi.spyOn(preferencesAPI, 'listSystemFonts').mockRejectedValueOnce(new Error('读取失败')).mockResolvedValueOnce([])
  const { close } = setup('Old Family')
  try {
    await screen.findByText('无法读取系统字体')
    expect(screen.getByRole('button', { name: '阅读字体' })).toHaveTextContent(/^Old Family$/)
    await userEvent.click(screen.getByRole('button', { name: '重试' }))
    expect(await screen.findByText('Old Family（当前系统未安装）')).toBeInTheDocument()
  } finally {
    close()
  }
})
