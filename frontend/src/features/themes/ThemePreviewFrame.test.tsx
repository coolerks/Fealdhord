import { choose } from '@/i18n'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { useWorkspace } from '@/stores/workspace'
import { preferencesFixture } from '@/test/fixtures'
import { ThemePreviewFrame } from './ThemePreviewFrame'

it('只在独立预览文档安装样式和控件，且能够切换外观及退出', () => {
  const close = vi.fn()
  const click = vi.fn()
  const css = '@layer preview { body { color: blue } }'
  const sample = () => <button onClick={click}>预览按钮</button>
  const view = render(<ThemePreviewFrame themeID="paper" mode="light" css={css} onEscape={close}>{sample}</ThemePreviewFrame>)
  const frame = screen.getByTitle('主题预览内容') as HTMLIFrameElement
  const target = frame.contentDocument!
  target.documentElement.setAttribute('data-theme-preview', '')
  fireEvent.load(frame)

  expect(frame).toHaveAttribute('sandbox', 'allow-same-origin')
  expect(target.head.querySelector('style')).toHaveTextContent(css)
  expect(document.documentElement.textContent).not.toContain(css)
  expect(screen.queryByRole('button', { name: '预览按钮' })).not.toBeInTheDocument()
  fireEvent.click(within(target.body).getByRole('button', { name: '预览按钮' }))
  expect(click).toHaveBeenCalledOnce()
  const button = target.querySelector('button')
  try {
    act(() => choose('en'))
    expect(frame).toHaveAttribute('title', 'Theme preview content')
    expect(target.documentElement.lang).toBe('en')
    expect(target.querySelector('button')).toBe(button)
  } finally {
    act(() => choose('zh-Hans'))
    localStorage.removeItem('fealdhord.ui-language')
  }

  view.rerender(<ThemePreviewFrame themeID="paper" mode="dark" css="" onEscape={close}>{sample}</ThemePreviewFrame>)
  expect(target.documentElement).toHaveClass('dark')
  expect(target.head.querySelector('style')).toBeNull()
  fireEvent.keyDown(target.body, { key: 'Escape' })
  expect(close).toHaveBeenCalledOnce()
})

it('默认主题预览实时应用个性化设置，切换到其他主题时清除预览属性', () => {
  const previous = useWorkspace.getState().preferences
  const preferences = preferencesFixture({
    light_theme_id: 'builtin:sujian',
    window_translucent_material: false,
    default_theme_radius: 'pill',
    default_theme_accent: 'cobalt',
    default_theme_surface: 'outlined',
    default_theme_nav_style: 'solid',
    default_theme_density: 'compact',
  })
  useWorkspace.setState({ preferences })
  const onEscape = vi.fn()
  const sample = () => <button>预览按钮</button>
  const view = render(<ThemePreviewFrame themeID="default" mode="light" css="" onEscape={onEscape}>{sample}</ThemePreviewFrame>)
  try {
    const frame = screen.getByTitle<HTMLIFrameElement>('主题预览内容')
    const root = frame.contentDocument!.documentElement
    root.setAttribute('data-theme-preview', '')
    fireEvent.load(frame)

    const attributes = {
      'data-window-material': 'opaque',
      'data-default-radius': 'pill',
      'data-default-accent': 'cobalt',
      'data-default-surface': 'outlined',
      'data-default-nav-style': 'solid',
      'data-default-density': 'compact',
    }
    for (const [name, value] of Object.entries(attributes)) {
      expect(root).toHaveAttribute(name, value)
      expect(document.documentElement).not.toHaveAttribute(name)
    }

    act(() => useWorkspace.setState({
      preferences: { ...preferences, default_theme_accent: 'amber', default_theme_density: 'default', window_translucent_material: true },
    }))
    view.rerender(<ThemePreviewFrame themeID="default" mode="dark" css="" onEscape={onEscape}>{sample}</ThemePreviewFrame>)
    expect(root).toHaveClass('dark')
    expect(root).toHaveAttribute('data-default-accent', 'amber')
    expect(root).not.toHaveAttribute('data-default-density')
    expect(root).not.toHaveAttribute('data-window-material')

    view.rerender(<ThemePreviewFrame themeID="builtin:sujian" mode="dark" css="" onEscape={onEscape}>{sample}</ThemePreviewFrame>)
    for (const name of Object.keys(attributes)) {
      expect(root).not.toHaveAttribute(name)
    }
  } finally {
    view.unmount()
    useWorkspace.setState({ preferences: previous })
  }
})
