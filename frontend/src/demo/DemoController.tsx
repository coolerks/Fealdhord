import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { openGlobalConversation, useChatTarget } from '@/features/chat/chat-scope'
import { useWorkspace } from '@/stores/workspace'
import { isDemoMode, readDemoParams } from './mode'
import { setDemoThemeOverride } from './demo-runtime'

interface DemoControlMessage {
  type: 'fealdhord:demo-control'
  scene?: 'today' | 'articles' | 'reader' | 'category' | 'chat' | 'settings' | 'notes'
  todayStyle?: 'bento' | 'editorial' | 'digest' | 'focus'
  settingsTab?: string
  themeId?: string
  mode?: 'light' | 'dark'
  css?: string
  articleId?: string
  categoryId?: string
}

function applyScene(
  scene: DemoControlMessage['scene'],
  opts: { todayStyle?: string; settingsTab?: string; articleId?: string; categoryId?: string },
) {
  const ws = useWorkspace.getState()
  if (!ws.preferences) return

  if (scene === 'chat') {
    ws.closeSettings()
    openGlobalConversation('conv-demo-1')
    return
  }

  useChatTarget.setState({ target: null })

  if (scene === 'settings') {
    ws.showSettings((opts.settingsTab || 'themes') as Parameters<typeof ws.showSettings>[0])
    return
  }

  ws.closeSettings()

  if (scene === 'today') {
    ws.patch({
      selected_scope: 'today',
      selected_scope_id: '',
      reader_open: false,
      ...(opts.todayStyle ? { today_style: opts.todayStyle } : {}),
    })
  } else if (scene === 'category') {
    ws.patch({
      selected_scope: 'category',
      selected_scope_id: opts.categoryId || 'cat-arch',
      reader_open: false,
    })
  } else if (scene === 'notes') {
    ws.patch({
      selected_scope: 'notes',
      selected_scope_id: '',
      reader_open: false,
    })
  } else if (scene === 'articles') {
    ws.patch({
      selected_scope: 'all',
      selected_scope_id: '',
      reader_open: false,
    })
  } else if (scene === 'reader') {
    ws.patch({
      selected_scope: 'all',
      selected_scope_id: '',
      selected_article_id: opts.articleId || 'demo-art-1',
      reader_open: true,
    })
  }
}

export function DemoController() {
  const queryClient = useQueryClient()
  const ready = useWorkspace((s) => Boolean(s.preferences))

  useEffect(() => {
    if (!isDemoMode() || !ready) return
    const params = readDemoParams()
    applyScene(params.scene, {
      todayStyle: params.todayStyle,
      settingsTab: params.settingsTab,
      articleId: params.articleId,
      categoryId: params.categoryId,
    })
  }, [ready])

  useEffect(() => {
    if (!isDemoMode()) return

    const onMessage = (event: MessageEvent<DemoControlMessage>) => {
      const msg = event.data
      if (!msg || msg.type !== 'fealdhord:demo-control') return

      if (msg.themeId || msg.mode || typeof msg.css === 'string') {
        const ws = useWorkspace.getState()
        const currentMode: 'light' | 'dark' =
          msg.mode ?? (ws.preferences?.theme === 'dark' ? 'dark' : 'light')
        const targetTheme =
          msg.themeId ??
          (currentMode === 'dark'
            ? ws.preferences?.dark_theme_id
            : ws.preferences?.light_theme_id) ??
          'default'

        if (typeof msg.css === 'string') {
          setDemoThemeOverride({ themeId: targetTheme, mode: currentMode, css: msg.css })
        } else {
          setDemoThemeOverride(null)
        }

        ws.patch({
          theme: currentMode,
          light_theme_id: currentMode === 'light' ? targetTheme : ws.preferences?.light_theme_id,
          dark_theme_id: currentMode === 'dark' ? targetTheme : ws.preferences?.dark_theme_id,
        })
        void queryClient.invalidateQueries({ queryKey: ['themes'] })
      }

      if (msg.scene || msg.todayStyle || msg.settingsTab) {
        applyScene(msg.scene ?? (msg.todayStyle ? 'today' : msg.settingsTab ? 'settings' : undefined), {
          todayStyle: msg.todayStyle,
          settingsTab: msg.settingsTab,
          articleId: msg.articleId,
          categoryId: msg.categoryId,
        })
      }
    }

    window.addEventListener('message', onMessage)
    // 通知宿主：沙箱应用已就绪，可接收实时主题/场景同步
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'fealdhord:demo-ready' }, '*')
    }
    return () => window.removeEventListener('message', onMessage)
  }, [queryClient])

  return null
}
