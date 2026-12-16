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
    const { container, unmount } = render(<App client={client} />)
    try {
      expect(await screen.findByText('工程与架构')).toBeInTheDocument()
      expect(screen.getByText('设计与排版')).toBeInTheDocument()
      expect(container.querySelector('.demo-mac-traffic-lights')).not.toBeNull()
    } finally {
      unmount()
      client.clear()
    }
  })

  it.each([
    { widget: 'today', query: 'widget=today', expected: /今天|工作台|今日消化/ },
    { widget: 'reader', query: 'widget=reader', expected: /Local-First Reading Engines/ },
    { widget: 'category', query: 'widget=category', expected: /工程与架构/ },
    { widget: 'articles', query: 'widget=articles', expected: /全部文章/ },
    { widget: 'chat', query: 'widget=chat', expected: /已为你检索今日订阅库/ },
    { widget: 'settings', query: 'widget=settings&settingsTab=about', expected: /当前版本/ },
  ])('独立组件模式 $widget 跳过 Shell 与侧栏并直接挂载核心组件', async ({ query, expected }) => {
    window.history.replaceState({}, '', `/?demo=1&${query}`)
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const { container, unmount } = render(<App client={client} />)
    try {
      expect((await screen.findAllByText(expected)).length).toBeGreaterThan(0)
      expect(container.querySelector('.demo-widget-root')).not.toBeNull()
      expect(container.querySelector('.app-shell')).toBeNull()
      expect(container.querySelector('#workspace-sidebar')).toBeNull()
      expect(container.querySelector('.demo-mac-traffic-lights')).toBeNull()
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
