import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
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

  view.rerender(<ThemePreviewFrame themeID="paper" mode="dark" css="" onEscape={close}>{sample}</ThemePreviewFrame>)
  expect(target.documentElement).toHaveClass('dark')
  expect(target.head.querySelector('style')).toBeNull()
  fireEvent.keyDown(target.body, { key: 'Escape' })
  expect(close).toHaveBeenCalledOnce()
})
