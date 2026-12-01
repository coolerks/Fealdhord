import { useEffect } from 'react'
import { Events } from '@wailsio/runtime'
import * as api from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/api'
import type { UpdateEvent } from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/models'
import { markConversationRunning, useChatTarget } from './chat-scope'

const CHAT_UPDATE_EVENT = 'fealdhord:chat-update'

export function useChatActivityTracker() {
  useEffect(() => {
    let active = true
    if (typeof api.ActiveConversationIDs === 'function') {
      void api.ActiveConversationIDs().then(ids => {
        if (!active || !Array.isArray(ids)) return
        const next: Record<string, boolean> = {}
        for (const id of ids) {
          if (id) next[id] = true
        }
        useChatTarget.setState({ runningConversations: next })
      }).catch(() => undefined)
    }

    const unsubscribe = Events.On(CHAT_UPDATE_EVENT, event => {
      const raw = (event as { data?: unknown })?.data
      const payload = (Array.isArray(raw) ? raw[0] : raw) as UpdateEvent | undefined
      if (!payload?.conversationId) return
      markConversationRunning(payload.conversationId, !payload.done)
    })

    return () => {
      active = false
      if (typeof unsubscribe === 'function') unsubscribe()
    }
  }, [])
}
