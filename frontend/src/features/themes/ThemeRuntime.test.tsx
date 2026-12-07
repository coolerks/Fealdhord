import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { runCommand } from '@/lib/commands'
import { native } from '@/lib/native'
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

it('在同一次过渡中应用深浅色和主题 CSS，并取消过期回调', async () => {
  const isMac = vi.spyOn(native, 'isMac').mockReturnValue(true)
  const update = vi.spyOn(preferencesAPI, 'update').mockReturnValue(new Promise<Snapshot>(() => {}))
  const get = vi.spyOn(themesAPI, 'get').mockResolvedValue(detail('nord'))
  const oldDescriptor = Object.getOwnPropertyDescriptor(document, 'startViewTransition')
  const callbacks: ViewTransitionUpdateCallback[] = []
  const skipTransition = vi.fn()
  const startTransition = vi.fn((callback: ViewTransitionUpdateCallback) => {
    callbacks.push(callback)
    return { skipTransition }
  })
  Object.defineProperty(document, 'startViewTransition', { configurable: true, value: startTransition })
  const client = new QueryClient()
  const root = document.documentElement
  useWorkspace.getState().initialize({
    preferences: preferencesFixture({ theme: 'light', light_theme_id: 'default', dark_theme_id: 'nord' }),
    revision: 1,
  })
  const view = render(<QueryClientProvider client={client}><ThemeRuntime motionMode="full" /></QueryClientProvider>)
  try {
    expect(root).not.toHaveClass('dark')
    expect(root.style.colorScheme).toBe('light')
    expect(startTransition).not.toHaveBeenCalled()

    act(() => useWorkspace.getState().patch({ theme: 'dark' }))
    await waitFor(() => expect(startTransition).toHaveBeenCalledTimes(1))
    expect(root).not.toHaveClass('dark')
    expect(root.style.colorScheme).toBe('light')
    expect(root.dataset.colorTheme).toBe('default')
    expect(document.getElementById('fealdhord-theme')).toBeNull()
    await act(async () => { await callbacks[0]() })
    expect(root).toHaveClass('dark')
    expect(root.style.colorScheme).toBe('dark')
    expect(root.dataset.colorTheme).toBe('nord')
    expect(document.getElementById('fealdhord-theme')).toHaveTextContent('nord-dark')

    act(() => useWorkspace.getState().patch({ theme: 'light' }))
    expect(startTransition).toHaveBeenCalledTimes(2)
    act(() => useWorkspace.getState().patch({ theme: 'dark' }))
    expect(skipTransition).toHaveBeenCalledTimes(2)
    await act(async () => { await callbacks[1]() })
    expect(root.dataset.theme).toBe('dark')
    expect(document.getElementById('fealdhord-theme')).toHaveTextContent('nord-dark')

    view.rerender(<QueryClientProvider client={client}><ThemeRuntime motionMode="off" /></QueryClientProvider>)
    act(() => useWorkspace.getState().patch({ theme: 'light' }))
    expect(startTransition).toHaveBeenCalledTimes(2)
    expect(root.style.colorScheme).toBe('light')
    expect(root.dataset.colorTheme).toBe('default')
  } finally {
    view.unmount()
    client.clear()
    if (oldDescriptor) Object.defineProperty(document, 'startViewTransition', oldDescriptor)
    else Reflect.deleteProperty(document, 'startViewTransition')
    get.mockRestore()
    update.mockRestore()
    isMac.mockRestore()
  }
})
