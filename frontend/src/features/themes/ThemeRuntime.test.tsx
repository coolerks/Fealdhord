import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { runCommand } from '@/lib/commands'
import { preferencesAPI, type Snapshot } from '@/lib/preferences'
import { themesAPI, type ThemeDetail } from '@/lib/themes'
import { useWorkspace } from '@/stores/workspace'
import { preferencesFixture } from '@/test/fixtures'
import { ThemeRuntime } from './ThemeRuntime'

function detail(id: string): ThemeDetail {
  return {
    summary: {
      manifest: { id, name: id, codeTheme: { light: 'light-code', dark: 'dark-code' } },
      builtin: true, source: 'builtin', hasLight: true, hasDark: true, hasReadme: false, revision: 'one',
    },
    lightCss: `:root { --sample: ${id}-light }`,
    darkCss: `:root { --sample: ${id}-dark }`,
  }
}

it('按所选 ID 取样式，忽略迟到结果，并即时恢复默认', async () => {
  const initial = { preferences: preferencesFixture({ theme: 'light', dark_theme_id: 'nord', default_theme_accent: 'cobalt' }), revision: 1 }
  const update = vi.spyOn(preferencesAPI, 'update').mockReturnValue(new Promise<Snapshot>(() => {}))
  let resolveOld!: (detail: ThemeDetail) => void
  const old = new Promise<ThemeDetail>(resolve => { resolveOld = resolve })
  const get = vi.spyOn(themesAPI, 'get').mockImplementation(id => id === 'paper' ? old : Promise.resolve(detail(id)))
  const client = new QueryClient()
  useWorkspace.getState().initialize(initial)
  const view = render(<QueryClientProvider client={client}><ThemeRuntime /></QueryClientProvider>)
  try {
    expect(document.documentElement.dataset.defaultAccent).toBe('cobalt')
    act(() => useWorkspace.getState().patch({ light_theme_id: 'paper' }))
    await waitFor(() => expect(get).toHaveBeenCalledWith('paper'))
    act(() => useWorkspace.getState().patch({ light_theme_id: 'sage' }))
    await waitFor(() => expect(document.getElementById('fealdhord-theme')).toHaveTextContent('sage-light'))
    await act(async () => { resolveOld(detail('paper')); await old })
    expect(document.documentElement.dataset.colorTheme).toBe('sage')
    expect(document.documentElement.dataset.themeCodeTheme).toBe('light-code')
    expect(document.documentElement.dataset.defaultAccent).toBeUndefined()

    act(() => useWorkspace.getState().patch({ theme: 'dark' }))
    await waitFor(() => expect(document.getElementById('fealdhord-theme')).toHaveTextContent('nord-dark'))
    expect(document.documentElement.dataset.themeCodeTheme).toBe('dark-code')

    act(() => runCommand('theme-reset', client))
    expect(document.documentElement.dataset.colorTheme).toBe('default')
    expect(document.documentElement.dataset.themeCodeTheme).toBeUndefined()
    expect(document.documentElement.dataset.defaultAccent).toBe('cobalt')
    expect(document.getElementById('fealdhord-theme')).toBeNull()
    expect(get).not.toHaveBeenCalledWith('default')
    expect(update).toHaveBeenCalledTimes(1)
  } finally {
    view.unmount()
    client.clear()
    update.mockRestore()
    get.mockRestore()
  }
})
