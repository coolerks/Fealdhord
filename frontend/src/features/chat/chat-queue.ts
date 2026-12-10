import type { QueryClient } from '@tanstack/react-query'
import { create } from 'zustand'
import { Messages } from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/api'
import type { SendAttachment, SendInput } from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/models'
import { sendChatTurn } from './chat-turn'
import { chatMessagesKey } from './useChatMessages'

type TurnOptions = Pick<SendInput, 'modelId' | 'reasoningEffort' | 'approvalMode'>
export type QueuedChatMessage = TurnOptions & Pick<SendInput, 'text' | 'selection' | 'fromOpenUI'> & {
  id: string
  attachments: SendAttachment[]
  planMode: boolean
  skills?: string[]
}

type ConversationQueue = {
  items: QueuedChatMessage[]
  pendingID?: string
  failure?: { id: string; error?: unknown }
}

export const useChatQueue = create<{ queues: Record<string, ConversationQueue> }>(() => ({ queues: {} }))

function updateQueue(id: string, update: (queue: ConversationQueue) => ConversationQueue | undefined) {
  useChatQueue.setState(state => {
    const current = state.queues[id]
    const next = update(current ?? { items: [] })
    if (next === current) return state
    const queues = { ...state.queues }
    if (next?.items.length) queues[id] = next
    else delete queues[id]
    return { queues }
  })
}

export function enqueueChatMessage(id: string, item: QueuedChatMessage) {
  updateQueue(id, queue => ({ ...queue, items: [...queue.items, item] }))
}

export function editQueuedChatMessage(id: string, itemID: string, text: string) {
  updateQueue(id, queue => queue.pendingID === itemID ? queue : {
    ...queue,
    items: queue.items.map(item => item.id === itemID ? { ...item, text } : item),
  })
}

export function removeQueuedChatMessage(id: string, itemID: string) {
  updateQueue(id, queue => queue.pendingID === itemID ? queue : withoutItem(queue, itemID))
}

function withoutItem(queue: ConversationQueue, itemID: string): ConversationQueue {
  return {
    ...queue,
    items: queue.items.filter(item => item.id !== itemID),
    failure: queue.failure?.id === itemID ? undefined : queue.failure,
  }
}

export function clearChatQueue(id: string) {
  updateQueue(id, () => undefined)
}

export function claimQueuedChatMessage(id: string, itemID: string) {
  const queue = useChatQueue.getState().queues[id]
  const item = queue?.items.find(candidate => candidate.id === itemID)
  if (!item || queue.pendingID) return
  updateQueue(id, current => ({ ...current, pendingID: itemID }))
  return item
}

export function settleQueuedChatMessage(id: string, itemID: string, outcome: 'sent' | 'released' | 'failed', error?: unknown) {
  updateQueue(id, queue => {
    if (queue.pendingID !== itemID) return queue
    const next = { ...queue, pendingID: undefined }
    if (outcome === 'sent') return withoutItem(next, itemID)
    if (outcome === 'failed') return { ...next, failure: { id: itemID, error } }
    return next
  })
}

export async function sendQueuedChatMessage(cache: QueryClient, id: string, itemID: string, options?: TurnOptions) {
  const item = claimQueuedChatMessage(id, itemID)
  if (!item) return
  const { text, selection, attachments, skills, planMode, modelId, reasoningEffort, approvalMode, fromOpenUI } = item
  try {
    await sendChatTurn({
      text, selection, attachments, skills, planMode, modelId, reasoningEffort, approvalMode,
      ...options, conversationId: id,
      includeContext: false, allowArticleReads: false, articleIds: [],
      ...(fromOpenUI && { fromOpenUI }),
    })
  } catch (error) {
    settleQueuedChatMessage(id, itemID, String(error).includes('Conflict') ? 'released' : 'failed', error)
    return
  }
  settleQueuedChatMessage(id, itemID, 'sent')
  void cache.invalidateQueries({ queryKey: chatMessagesKey(id) })
  void cache.invalidateQueries({ queryKey: ['chat', 'conversations'] })
  void cache.invalidateQueries({ queryKey: ['chat', 'group-conversations'] })
}

const checking = new Set<string>()

export async function processChatQueue(cache: QueryClient, id: string) {
  const queue = useChatQueue.getState().queues[id]
  if (!queue || queue.pendingID || queue.failure || checking.has(id)) return
  checking.add(id)
  try {
    const messages = await cache.fetchQuery({ queryKey: chatMessagesKey(id), queryFn: () => Messages(id), retry: false })
    const latest = messages?.at(-1)
    const current = useChatQueue.getState().queues[id]
    const next = current?.items[0]
    if (!next || current.pendingID || current.failure || latest?.status === 'running') return
    if (latest?.role === 'assistant' && latest.status === 'complete') {
      await sendQueuedChatMessage(cache, id, next.id)
    } else {
      updateQueue(id, value => ({ ...value, failure: { id: next.id } }))
    }
  } catch {
    // The next check can recover from an unavailable message snapshot.
  } finally {
    checking.delete(id)
  }
}
