import { choose } from '@/i18n'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { IconPicker } from './icon-picker'

it('切换图标面板时保留搜索，并可选择静态图标', async () => {
  const user = userEvent.setup()
  const onChange = vi.fn()
  render(<IconPicker value="" onChange={onChange} />)
  await user.click(screen.getByRole('button', { name: '选择图标' }))
  expect(screen.getByRole('tabpanel', { name: '动态图标' })).toBeVisible()
  const search = screen.getByRole('searchbox', { name: '搜索图标' })
  await user.type(search, 'book-open')
  await user.click(screen.getByRole('tab', { name: '静态图标' }))
  const panel = screen.getByRole('tabpanel', { name: '静态图标' })
  expect(search).toHaveValue('book-open')
  await user.click(await within(panel).findByRole('button', { name: 'book-open' }))
  expect(onChange).toHaveBeenCalledExactlyOnceWith('lucide:BookOpen')
})

it('动态图标按本地化名称搜索，选择时仍提交图标 ID', async () => {
  const user = userEvent.setup()
  const onChange = vi.fn()
  choose('de')
  const view = render(<IconPicker value="" onChange={onChange} />)
  try {
    await user.click(within(view.container).getByRole('button'))
    await user.type(screen.getByRole('searchbox'), 'Zwischenablage')
    await user.click(screen.getByRole('button', { name: 'Zwischenablage (clipboard-check)' }))
    expect(onChange).toHaveBeenCalledExactlyOnceWith('clipboard-check')
  } finally {
    view.unmount()
    choose('zh-Hans')
    localStorage.removeItem('fealdhord.ui-language')
  }
})
