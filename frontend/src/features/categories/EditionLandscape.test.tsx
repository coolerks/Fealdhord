import { StrictMode } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it } from 'vitest'
import { EditionLandscape } from './EditionLandscape'

beforeEach(() => localStorage.removeItem('fealdhord.overview.next-scene'))

it('30 幅插画各不相同，键盘切换一轮后回到首幅', async () => {
  const user = userEvent.setup()
  const { container } = render(<EditionLandscape/>)
  const button = screen.getByRole('button', { name: '切换插画' })
  const first = button.title
  const drawings = new Set()
  button.focus()
  for (let i = 0; i < 30; i++) {
    drawings.add(container.querySelector('.edition-landscape > g')?.innerHTML)
    await user.keyboard('{Enter}')
  }
  expect(drawings.size).toBe(30)
  expect(button.title).toBe(first)
  expect(button).toHaveFocus()
})

it('概览重绘不改变插画，离开后从下一幅继续，严格模式不跳号', () => {
  const component = <StrictMode><EditionLandscape/></StrictMode>
  const view = render(component)
  const title = () => screen.getByRole('button', { name: '切换插画' }).title
  expect(title()).toContain('1/30')
  view.rerender(<StrictMode><EditionLandscape/></StrictMode>)
  expect(title()).toContain('1/30')
  view.unmount()
  render(component)
  expect(title()).toContain('2/30')
})
