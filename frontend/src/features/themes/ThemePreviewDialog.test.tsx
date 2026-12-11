import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { native } from '@/lib/native'
import { themesAPI, type ThemeDetail } from '@/lib/themes'
import { ThemePreviewDialog } from './ThemePreviewDialog'

afterEach(() => vi.restoreAllMocks())

it.each([
  { platform: 'mac', hasMenu: false },
  { platform: 'windows', hasMenu: true },
  { platform: 'linux', hasMenu: true },
])('按 $platform 的窗口结构预览主题并隔离代码高亮', async ({ platform, hasMenu }) => {
  vi.spyOn(native, 'isMac').mockReturnValue(platform === 'mac')
  vi.spyOn(native, 'isWindows').mockReturnValue(platform === 'windows')
  vi.spyOn(native, 'isLinux').mockReturnValue(platform === 'linux')
  const detail: ThemeDetail = {
    summary: {
      manifest: { id: 'builtin:retro-os', name: '经典桌面', codeTheme: { light: 'github', dark: 'nord' } },
      builtin: true, source: 'builtin', hasLight: true, hasDark: true, hasReadme: false, revision: 'one',
    },
  }
  vi.spyOn(themesAPI, 'get').mockResolvedValue(detail)
  const client = new QueryClient()
  const view = render(<QueryClientProvider client={client}>
    <ThemePreviewDialog themeId={detail.summary.manifest.id} initialMode="light"
      activeLightThemeId="default" activeDarkThemeId="default" onApply={vi.fn()} onClose={vi.fn()} />
  </QueryClientProvider>)
  try {
    const frame = await screen.findByTitle<HTMLIFrameElement>('主题预览内容')
    const target = frame.contentDocument!
    target.documentElement.setAttribute('data-theme-preview', '')
    fireEvent.load(frame)

    expect(target.querySelector('.theme-preview-scope')).toHaveAttribute('data-platform', platform)
    expect(Boolean(target.querySelector('.application-menu'))).toBe(hasMenu)
    expect(Boolean(target.querySelector('.window-controls'))).toBe(hasMenu)
    expect(Array.from(target.querySelectorAll('.article-card'), card => card.getAttribute('data-masonry-color'))).toEqual(['0', '1'])
    expect(target.querySelector('pre .hljs-attr')).toHaveTextContent('--titlebar-bg')
    await waitFor(() => expect(target.querySelector('style[data-code-theme-scope]')).toHaveTextContent('.reader-html[data-code-theme="github"]'))
    expect(target.querySelector('.reader-html')).toHaveAttribute('data-code-theme', 'github')

    fireEvent.mouseDown(screen.getByRole('tab', { name: '深色' }))
    await waitFor(() => expect(target.querySelector('.reader-html')).toHaveAttribute('data-code-theme', 'nord'))
    expect(target.querySelector('style[data-code-theme-scope]')).toHaveTextContent('.reader-html[data-code-theme="nord"]')
    expect(document.head.querySelector('style[data-code-theme-scope]')).toBeNull()

    fireEvent.mouseDown(screen.getByRole('tab', { name: '组件样式' }), { button: 0 })
    expect(screen.getByRole('tabpanel', { name: '组件样式' })).toBeVisible()
    expect(target.querySelector('.article-pane')).not.toBeInTheDocument()
    fireEvent.mouseDown(screen.getByRole('tab', { name: '页面场景' }), { button: 0 })
    expect(target.querySelector('.article-pane')).toBeInTheDocument()
  } finally {
    view.unmount()
    client.clear()
  }
})
