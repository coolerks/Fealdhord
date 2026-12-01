import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Events } from '@wailsio/runtime'
import { FealdhordChatUpdate } from '../../../bindings/events'
import * as api from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/api'
import type { UpdateEvent } from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/models'
import { useChatTarget } from './chat-scope'
import { processChatQueue, useChatQueue } from './chat-queue'
import { observeChatTurn } from './chat-turn'

export function useChatActivityTracker() {
  const cache = useQueryClient()
  useEffect(() => {
    let active = true
    let observed: Set<string> | undefined = new Set()
    const previous = useChatTarget.getState().runningConversations

    const unsubscribe = Events.On(FealdhordChatUpdate, event => {
      const raw = (event as { data?: unknown })?.data
      const payload = (Array.isArray(raw) ? raw[0] : raw) as UpdateEvent | undefined
      if (!payload?.conversationId) return
      observed?.add(payload.conversationId)
      observeChatTurn(payload)
      if (payload.done) void processChatQueue(cache, payload.conversationId)
    })
    void api.ActiveConversationIDs().then(ids => {
      if (!active) return
      const snapshot = new Set(ids)
      useChatTarget.setState(state => {
        const current = state.runningConversations
        const next = { ...current }
        for (const id of new Set([...Object.keys(previous), ...snapshot])) {
          if (observed?.has(id) || current[id] !== previous[id]) continue
          if (snapshot.has(id)) next[id] = true
          else delete next[id]
        }
        return { runningConversations: next }
      })
    }).catch(() => undefined).finally(() => { observed = undefined })

    // Reconcile queued turns even if a completion event was missed during a view change.
    const timer = window.setInterval(() => {
      for (const id of Object.keys(useChatQueue.getState().queues)) void processChatQueue(cache, id)
    }, 1000)

    return () => {
      active = false
      window.clearInterval(timer)
      if (typeof unsubscribe === 'function') unsubscribe()
    }
  }, [cache])
}
