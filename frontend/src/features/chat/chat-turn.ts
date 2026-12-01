import { Send } from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/api'
import type { SendInput, UpdateEvent } from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/models'
import { markConversationRunning } from './chat-scope'

const starting = new Map<string, { ended: boolean }>()

export async function sendChatTurn(input: SendInput) {
  const id = input.conversationId
  if (starting.has(id)) throw new Error('Conflict')
  const attempt = { ended: false }
  starting.set(id, attempt)
  try {
    await Send(input)
    if (!attempt.ended) markConversationRunning(id, true)
  } finally {
    starting.delete(id)
  }
}

export function observeChatTurn(update: UpdateEvent) {
  const attempt = starting.get(update.conversationId)
  if (attempt && update.done) attempt.ended = true
  markConversationRunning(update.conversationId, !update.done)
}
