import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { themesAPI, type ThemeSummary } from '@/lib/themes'
import { THEME_LIST_QUERY_KEY } from './ThemeRuntime'
import { ThemeSettingsSection } from './ThemeSettingsSection'

it('删除最后一个自定义主题后回到全部，重新导入时保留全部', async () => {
  const shared = { hasLight: true, hasDark: true, hasReadme: false, revision: 'one' }
  const builtins: ThemeSummary[] = [
    { ...shared, manifest: { id: 'default', name: '默认主题' }, builtin: true, source: 'builtin' },
    { ...shared, manifest: { id: 'builtin:stealth', name: '办公主题', category: 'stealth' }, builtin: true, source: 'builtin' },
  ]
  const custom: ThemeSummary = { ...shared, manifest: { id: 'custom', name: '用户主题' }, builtin: false, source: 'user' }
  const list = vi.spyOn(themesAPI, 'list').mockResolvedValue([...builtins, custom])
  const deleteTheme = vi.spyOn(themesAPI, 'delete').mockImplementation(async () => {
    list.mockResolvedValue(builtins)
  })
  const client = new QueryClient()
  const view = render(<QueryClientProvider client={client}>
    <TooltipProvider>
      <ThemeSettingsSection appearance="light" lightThemeId="default" darkThemeId="default" onSelectThemes={vi.fn()} />
    </TooltipProvider>
  </QueryClientProvider>)
  try {
    fireEvent.mouseDown(await screen.findByRole('tab', { name: '自定义' }))
    expect(screen.queryByRole('button', { name: '应用主题 默认主题' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '删除主题 用户主题' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: '确认删除' }))

    expect(await screen.findByRole('button', { name: '应用主题 默认主题' })).toBeInTheDocument()
    expect(deleteTheme).toHaveBeenCalledWith('custom')
    expect(screen.getByRole('tab', { name: '全部' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.queryByRole('tab', { name: '自定义' })).not.toBeInTheDocument()

    list.mockResolvedValue([...builtins, custom])
    await act(() => client.invalidateQueries({ queryKey: THEME_LIST_QUERY_KEY }))
    expect(screen.getByRole('tab', { name: '全部' })).toHaveAttribute('aria-selected', 'true')
    expect(await screen.findByRole('button', { name: '应用主题 用户主题' })).toBeInTheDocument()
  } finally {
    view.unmount()
    client.clear()
    list.mockRestore()
    deleteTheme.mockRestore()
  }
})
