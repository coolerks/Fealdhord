import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Channel, StatusSnapshot, UpdaterClient } from '@/lib/updater'
import { UpdateSection } from './UpdateSection'

const ALPHA = 'alpha' as Channel

function createMockClient(overrides?: Partial<StatusSnapshot>): UpdaterClient {
  let state: StatusSnapshot = {
    current_version: '0.1.0-alpha.54',
    install_kind: 'portable',
    default_base_url: 'https://fealdhord.vercel.app',
    platform: 'windows',
    arch: 'amd64',
    can_self_replace: true,
    config: {
      channel: ALPHA,
      auto_check: true,
      auto_download: true,
      custom_base_url: '',
      ignored_version: '',
      last_checked_at: '',
    },
    progress: {
      phase: 'idle',
      downloaded_bytes: 0,
      total_bytes: 0,
      percent: 0,
      can_self_replace: true,
    },
    ...overrides,
  }

  return {
    getStatus: vi.fn(async () => state),
    getConfig: vi.fn(async () => state.config),
    saveConfig: vi.fn(async (input) => {
      state = {
        ...state,
        config: {
          ...state.config,
          channel: input.channel,
          auto_check: input.auto_check,
          auto_download: input.auto_download,
          custom_base_url: input.custom_base_url,
        },
      }
      return state.config
    }),
    check: vi.fn(async () => {
      const result = {
        has_update: true,
        current_version: '0.1.0-alpha.54',
        latest_version: '0.2.0-alpha.1',
        tag: 'v0.2.0-alpha.1',
        channel: ALPHA,
        release_channel: ALPHA,
        install_kind: 'portable',
        can_self_replace: true,
        published_at: '2026-12-16T00:00:00Z',
        release_url: 'https://github.com/coolerks/Fealdhord/releases/tag/v0.2.0-alpha.1',
        notes: '### 新增\n- 支持自动更新与自定义源',
        asset: {
          name: 'Fealdhord-v0.2.0-alpha.1-windows-amd64-portable.zip',
          platform: 'windows',
          arch: 'amd64',
          format: 'portable_zip',
          install_kind: 'portable',
          url: 'https://example.com/pkg.zip',
          size: 10 * 1024 * 1024,
          sha256: 'abc123',
        },
        source_url: 'https://fealdhord.vercel.app/updates/alpha.json',
        fallback_used: false,
        ignored: false,
        checked_at: '2026-12-16T01:00:00Z',
      }
      state = { ...state, last_check: result }
      return result
    }),
    download: vi.fn(async () => {
      state = {
        ...state,
        progress: {
          phase: 'ready',
          version: '0.2.0-alpha.1',
          downloaded_bytes: 10 * 1024 * 1024,
          total_bytes: 10 * 1024 * 1024,
          percent: 100,
          file_path: '/tmp/pkg.zip',
          can_self_replace: true,
        },
      }
      return {
        version: '0.2.0-alpha.1',
        file_path: '/tmp/pkg.zip',
        sha256: 'abc123',
        size: 10 * 1024 * 1024,
        can_self_replace: true,
      }
    }),
    cancelDownload: vi.fn(async () => undefined),
    apply: vi.fn(async () => ({
      mode: 'restarting',
      message: '已替换为新版本，正在重启折栈…',
    })),
    ignoreVersion: vi.fn(async (version) => {
      state = {
        ...state,
        config: { ...state.config, ignored_version: version },
      }
      return state.config
    }),
    onProgress: vi.fn(() => () => undefined),
  }
}

describe('UpdateSection', () => {
  it('支持自定义更新源、检查更新与下载重启', async () => {
    const user = userEvent.setup()
    const client = createMockClient()
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    render(
      <QueryClientProvider client={qc}>
        <UpdateSection client={client} />
      </QueryClientProvider>,
    )

    expect(await screen.findByText(/当前版本 0\.1\.0-alpha\.54/)).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: '自定义' }))
    const input = await screen.findByLabelText('自定义更新源域名')
    await user.type(input, 'https://dl.example.com')
    await user.click(screen.getByRole('button', { name: '保存' }))
    await waitFor(() => {
      expect(client.saveConfig).toHaveBeenCalledWith({
        channel: 'alpha',
        auto_check: true,
        auto_download: true,
        custom_base_url: 'https://dl.example.com',
      })
    })

    const autoDownloadSwitch = screen.getByRole('switch', { name: '自动下载更新' })
    expect(autoDownloadSwitch).toBeChecked()
    await user.click(autoDownloadSwitch)
    await waitFor(() => {
      expect(client.saveConfig).toHaveBeenCalledWith({
        channel: 'alpha',
        auto_check: true,
        auto_download: false,
        custom_base_url: 'https://dl.example.com',
      })
    })

    await user.click(screen.getByRole('button', { name: '检查更新' }))
    expect(await screen.findByText(/可用新版本 v0\.2\.0-alpha\.1/)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '新增' })).toBeInTheDocument()
    expect(screen.getByText('支持自动更新与自定义源')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '下载并校验' }))
    const applyBtn = await screen.findByRole('button', { name: '立即重启更新' })
    await user.click(applyBtn)
    await waitFor(() => {
      expect(client.apply).toHaveBeenCalledTimes(1)
    })
  })
})
