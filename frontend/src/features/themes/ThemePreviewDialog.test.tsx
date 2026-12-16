import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { themesAPI, type ThemeDetail } from '@/lib/themes'
import { ThemePreviewDialog } from './ThemePreviewDialog'

afterEach(() => vi.restoreAllMocks())

it('真实界面主题预览支持场景切换、深浅色切换及组件样式隔离预览', async () => {
  const detail: ThemeDetail = {
    summary: {
      manifest: { id: 'builtin:retro-os', name: '经典桌面', codeTheme: { light: 'github', dark: 'nord' } },
      builtin: true,
      source: 'builtin',
      hasLight: true,
      hasDark: true,
      hasReadme: false,
      revision: 'one',
    },
    lightCss: ':root { --primary: #112233; }',
    darkCss: ':root { --primary: #ccddee; }',
  }
  vi.spyOn(themesAPI, 'get').mockResolvedValue(detail)
  const client = new QueryClient()
  const view = render(
    <QueryClientProvider client={client}>
      <ThemePreviewDialog
        themeId={detail.summary.manifest.id}
        initialMode="light"
        activeLightThemeId="default"
        activeDarkThemeId="default"
        onApply={vi.fn()}
        onClose={vi.fn()}
      />
    </QueryClientProvider>,
  )

  try {
    const realFrame = await screen.findByTitle<HTMLIFrameElement>('真实界面主题预览')
    expect(realFrame.getAttribute('src')).toContain('demo=1')
    expect(realFrame.getAttribute('src')).toContain('scene=today')
    expect(realFrame.getAttribute('src')).toContain('previewTheme=builtin%3Aretro-os')
    expect(realFrame.getAttribute('src')).toContain('previewMode=light')

    fireEvent.mouseDown(screen.getByRole('tab', { name: '文章与阅读' }))
    expect(realFrame.getAttribute('src')).toContain('scene=reader')

    fireEvent.mouseDown(screen.getByRole('tab', { name: '深色' }))
    expect(realFrame.getAttribute('src')).toContain('previewMode=dark')

    fireEvent.mouseDown(screen.getByRole('tab', { name: '组件样式' }), { button: 0 })
    const compFrame = await screen.findByTitle<HTMLIFrameElement>('主题预览内容')
    expect(compFrame).toBeInTheDocument()
  } finally {
    view.unmount()
    client.clear()
  }
})
