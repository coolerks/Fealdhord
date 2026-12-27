import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { AccessGate } from './Access'

afterEach(() => vi.unstubAllGlobals())

it('首次设密只需两次输入，密码不一致时阻止提交', async () => {
  const user = userEvent.setup()
  const fetch = vi.fn().mockResolvedValue(Response.json({ web: true, authenticated: false, configured: false }))
  vi.stubGlobal('fetch', fetch)
  render(<AccessGate>文章内容</AccessGate>)
  await user.type(await screen.findByLabelText('新密码'), 'a')
  await user.type(screen.getByLabelText('确认密码'), 'b')
  await user.click(screen.getByRole('button', { name: '设置密码' }))
  expect(screen.getByRole('alert')).toHaveTextContent('不一致')
  expect(screen.queryByText('文章内容')).toBeNull()
  expect(fetch.mock.calls.every(([url]) => url === '/auth/status')).toBe(true)
})

it('桌面未启用保护时直接加载内容', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ web: false, authenticated: true, configured: false })))
  render(<AccessGate>文章内容</AccessGate>)
  expect(await screen.findByText('文章内容')).toBeInTheDocument()
})

it('登录错误在切换语言后重新显示且不重复提交密码', async () => {
  const { choose } = await import('@/i18n')
  const { act } = await import('@testing-library/react')
  const user = userEvent.setup()
  const fetch = vi.fn().mockResolvedValueOnce(Response.json({web:true, authenticated:false, configured:true}))
    .mockResolvedValue(new Response(null, {status:401}))
  vi.stubGlobal('fetch', fetch)
  const screenRoot = render(<AccessGate>内容</AccessGate>)
  try {
    await user.type(await screen.findByLabelText('密码'), 'example')
    await user.click(screen.getByRole('button', {name:'登录'}))
    expect(await screen.findByRole('alert')).toHaveTextContent('密码错误')
    act(() => choose('en'))
    expect(screen.getByRole('alert')).toHaveTextContent('Incorrect password')
    expect(screen.getByLabelText('Password')).toHaveValue('example')
    expect(fetch).toHaveBeenCalledTimes(2)
  } finally {
    screenRoot.unmount()
    choose('zh-Hans')
    localStorage.removeItem('fealdhord.ui-language')
  }
})
