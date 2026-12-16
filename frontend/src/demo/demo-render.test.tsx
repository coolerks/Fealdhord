import { render, screen } from '@testing-library/react'
import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { dispatchDemoCall, onDemoEvent, resetDemoState } from './demo-runtime'

vi.mock('@wailsio/runtime', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@wailsio/runtime')>()
  return {
    ...actual,
    Call: {
      ...actual.Call,
      ByID: (id: number, ...args: unknown[]) => {
        const p = dispatchDemoCall(id, ...args) as Promise<unknown> & { cancel: () => void }
        p.cancel = () => {}
        return p
      },
    },
    Events: {
      ...actual.Events,
      On: (name: string, cb: (ev: { name: string; data: unknown }) => void) => onDemoEvent(name, cb),
    },
  }
})

import App from '@/App'

describe('Demo 沙箱模式真实应用渲染', () => {
  afterEach(() => {
    window.history.replaceState({}, '', '/')
    resetDemoState()
  })

  it('以 demo=1 启动 today 场景并渲染侧栏与主工作区零报错', async () => {
    window.history.replaceState({}, '', '/?demo=1&scene=today')
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const { unmount } = render(<App client={client} />)
    try {
      expect(await screen.findByText('工程与架构')).toBeInTheDocument()
      expect(screen.getByText('设计与排版')).toBeInTheDocument()
    } finally {
      unmount()
      client.clear()
    }
  })

  it('以 demo=1 启动 settings 场景并渲染设置面板零报错', async () => {
    window.history.replaceState({}, '', '/?demo=1&scene=settings&settingsTab=about')
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const { unmount } = render(<App client={client} />)
    try {
      expect(await screen.findByText(/当前版本/)).toBeInTheDocument()
    } finally {
      unmount()
      client.clear()
    }
  })

  it.each(['articles', 'reader', 'category', 'chat'] as const)('以 demo=1 启动 %s 场景零报错', async (scene) => {
    window.history.replaceState({}, '', `/?demo=1&scene=${scene}`)
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const { unmount } = render(<App client={client} />)
    try {
      if (scene === 'chat') {
        expect((await screen.findAllByText(/本周高分技术文章五维精选总结/)).length).toBeGreaterThan(0)
      } else {
        expect((await screen.findAllByText('工程与架构')).length).toBeGreaterThan(0)
      }
    } finally {
      unmount()
      client.clear()
    }
  })
})
