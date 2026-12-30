import { render, screen, waitFor } from '@testing-library/react'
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
    window.history.replaceState({}, '', '/?demo=1&embeddedPreview=1&scene=today&previewTheme=default&previewMode=light')
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const { container, unmount } = render(<App client={client} />)
    try {
      expect(await screen.findByText('工程与架构')).toBeInTheDocument()
      expect(screen.getByText('设计与排版')).toBeInTheDocument()
      expect(await screen.findByText(/今日订阅重点集中在/)).toBeInTheDocument()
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

  it.each([
    { tab: 'general', expected: /通用/ },
    { tab: 'appearance', expected: /外观与主题/ },
    { tab: 'notifications', expected: /通知中心与系统提醒/ },
    { tab: 'reader', expected: /浏览与阅读/ },
    { tab: 'feeds', expected: /订阅/ },
    { tab: 'categories', expected: /分类/ },
    { tab: 'ai', expected: /服务与模型/ },
    { tab: 'chat', expected: /AI 助手/ },
    { tab: 'article-ai', expected: /文章 AI/ },
    { tab: 'translation', expected: /翻译/ },
    { tab: 'tool-permissions', expected: /工具审批/ },
    { tab: 'mcp', expected: /MCP 市场/ },
    { tab: 'skills', expected: /Skills/ },
    { tab: 'data', expected: /数据与存储/ },
    { tab: 'backup', expected: /备份加密密码/ },
    { tab: 'archives', expected: /归档管理/ },
    { tab: 'stats', expected: /总阅读时长/ },
    { tab: 'logs', expected: /日志/ },
    { tab: 'about', expected: /当前版本/ },
  ])('设置独立组件模式 tab=$tab 完整渲染且零报错', async ({ tab, expected }) => {
    window.history.replaceState({}, '', `/?demo=1&widget=settings&settingsTab=${tab}`)
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const { container, unmount } = render(<App client={client} />)
    try {
      expect((await screen.findAllByText(expected)).length).toBeGreaterThan(0)
      expect(screen.queryByText(/Cannot read properties of undefined/)).toBeNull()
      expect(container.querySelector('.settings-workspace')).not.toBeNull()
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

  it('AI 助手异步图标加载结束后仍显示两张推荐卡片', async () => {
    window.history.replaceState({}, '', '/?demo=1&embeddedPreview=1&scene=chat')
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const errors = vi.fn()
    window.addEventListener('error', errors)
    const { unmount } = render(<App client={client} />)
    try {
      await waitFor(() => {
        const icons = client.getQueryCache().findAll({ queryKey: ['rss', 'favicon'] })
        expect(icons.map((q) => q.state.data)).toEqual(['', ''])
      })
      expect(await screen.findByText('Ink & Switch Research')).toBeInTheDocument()
      expect(screen.getByText('Typography Notes')).toBeInTheDocument()
      expect(errors).not.toHaveBeenCalled()
    } finally {
      window.removeEventListener('error', errors)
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
        expect((await screen.findAllByText(/今日订阅深度简报/)).length).toBeGreaterThan(0)
        expect(screen.queryByText(/部分生成式 UI 语法无法解析/)).toBeNull()
        expect(screen.getByText('领域卡片')).toBeInTheDocument()
        expect(screen.getByText('8 类数据图表')).toBeInTheDocument()
        expect(screen.getByText('对比与表格')).toBeInTheDocument()
        expect(screen.getByText('流程与结构')).toBeInTheDocument()
        expect(screen.getByText('交互表单')).toBeInTheDocument()
      } else if (scene === 'category') {
        expect((await screen.findAllByText(/SQLite WAL \+ FTS5 本地优先检索引擎/)).length).toBeGreaterThan(0)
      } else {
        expect((await screen.findAllByText('工程与架构')).length).toBeGreaterThan(0)
      }
    } finally {
      unmount()
      client.clear()
    }
  })
})
