import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as netproxyAPI from '../../../bindings/github.com/coolerks/Fealdhord/internal/netproxy/service'
import { NetworkProxySettings } from './NetworkProxySettings'

vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/netproxy/service', () => ({
  Get: vi.fn(),
  Save: vi.fn(),
}))

function renderComponent() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <NetworkProxySettings />
    </QueryClientProvider>,
  )
}

describe('NetworkProxySettings', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })
  afterEach(() => {
    cleanup()
  })

  it('defaults to system mode and saves immediately when switching to off', async () => {
    vi.mocked(netproxyAPI.Get).mockResolvedValue({ mode: 'system', scheme: 'http' })
    vi.mocked(netproxyAPI.Save).mockResolvedValue({ mode: 'off', scheme: 'http' })

    const user = userEvent.setup()
    renderComponent()

    const offTab = await screen.findByRole('tab', { name: '关闭' })
    await user.click(offTab)

    await waitFor(() => {
      expect(netproxyAPI.Save).toHaveBeenCalledWith(expect.objectContaining({ mode: 'off' }))
    })
  })

  it('parses pasted socks5h url and saves custom proxy configuration', async () => {
    vi.mocked(netproxyAPI.Get).mockResolvedValue({ mode: 'system', scheme: 'http' })
    vi.mocked(netproxyAPI.Save).mockResolvedValue({
      mode: 'custom',
      scheme: 'socks5',
      host: '127.0.0.1',
      port: '7891',
      username: 'alice',
      passwordSet: true,
    })

    const user = userEvent.setup()
    renderComponent()

    await user.click(await screen.findByRole('tab', { name: '启用代理' }))

    const hostInput = screen.getByLabelText('地址')
    await user.click(hostInput)
    await user.paste('socks5h://127.0.0.1:7891')

    expect(hostInput).toHaveValue('127.0.0.1')
    expect(screen.getByLabelText('端口')).toHaveValue('7891')

    await user.type(screen.getByLabelText('用户名（选填）'), 'alice')
    await user.type(screen.getByLabelText('密码（选填）'), 'secret')
    await user.click(screen.getByRole('button', { name: '保存' }))

    await waitFor(() => {
      expect(netproxyAPI.Save).toHaveBeenCalledWith({
        mode: 'custom',
        scheme: 'socks5',
        host: '127.0.0.1',
        port: '7891',
        username: 'alice',
        password: 'secret',
        clearPassword: false,
      })
    })
  })

  it('supports clearing an already saved password', async () => {
    vi.mocked(netproxyAPI.Get).mockResolvedValue({
      mode: 'custom',
      scheme: 'http',
      host: '127.0.0.1',
      port: '7890',
      username: 'alice',
      passwordSet: true,
    })
    vi.mocked(netproxyAPI.Save).mockResolvedValue({
      mode: 'custom',
      scheme: 'http',
      host: '127.0.0.1',
      port: '7890',
      username: 'alice',
      passwordSet: false,
    })

    const user = userEvent.setup()
    renderComponent()

    const clearBtn = await screen.findByRole('button', { name: '清除已保存密码' })
    await user.click(clearBtn)
    await user.click(screen.getByRole('button', { name: '保存' }))

    await waitFor(() => {
      expect(netproxyAPI.Save).toHaveBeenCalledWith(expect.objectContaining({
        mode: 'custom',
        clearPassword: true,
      }))
    })
  })
})
