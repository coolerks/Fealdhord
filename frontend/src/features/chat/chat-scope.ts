import { create } from 'zustand'
import type { Scope } from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/models'

export type InlineChatContext = {
  kind: 'article' | 'category'
  id: string
  label: string
}

export type ChatTarget = Scope & {
  label: string
  selection?: string
  conversationId?: string
}

export type PendingPrompt = { id: number; text: string; inlineKey?: string; evidence?: string }
export type PendingQuote = { id: number; text: string; target: 'inline' | 'global' }
export type PendingSkill = { id: number; name: string }
export type ChatFindTarget = 'inline' | 'global'
type ChatFindRequest = { id: number; query: string; target: ChatFindTarget }

export function contextKey(kind: 'article' | 'category', id: string) {
  return `${kind}:${id}`
}

let nextPromptId = 1
let nextQuoteId = 1
let nextFindId = 1
let nextNewConversationId = 1
let nextSkillId = 1

function clearInlineFind(request: ChatFindRequest | null) {
  return request?.target === 'inline' ? null : request
}

export const useChatTarget = create<{
  target: ChatTarget | null
  pendingPrompt: PendingPrompt | null
  inlineOpen: boolean
  inlineContext: InlineChatContext | null
  pendingQuote: PendingQuote | null
  pendingSkill: PendingSkill | null
  newConversationRequestId: number
  chatFindRequest: ChatFindRequest | null
  readerGalleryOpen: boolean
  runningConversations: Record<string, boolean>
  activeGlobalConversationId: string
  activeInlineConversationId: string
  conversationContextMap: Record<string, string>
  contextConversationMap: Record<string, string[]>
  completedContexts: Record<string, boolean>
}>(() => ({
  target: null,
  pendingPrompt: null,
  inlineOpen: false,
  inlineContext: null,
  pendingQuote: null,
  pendingSkill: null,
  newConversationRequestId: 0,
  chatFindRequest: null,
  readerGalleryOpen: false,
  runningConversations: {},
  activeGlobalConversationId: '',
  activeInlineConversationId: '',
  conversationContextMap: {},
  contextConversationMap: {},
  completedContexts: {},
}))

export function openChat(target: ChatTarget) {
  if (target.kind === 'global') {
    useChatTarget.setState({
      target,
      ...(target.selection?.trim()
        ? { pendingQuote: { id: nextQuoteId++, text: target.selection.trim(), target: 'global' } }
        : {}),
    })
    return
  }
  const key = contextKey(target.kind as 'article' | 'category', target.id)
  useChatTarget.setState(state => {
    const nextCompleted = { ...state.completedContexts }
    delete nextCompleted[key]
    return {
      inlineOpen: true,
      pendingPrompt: state.pendingPrompt?.inlineKey ? null : state.pendingPrompt,
      inlineContext: { kind: target.kind as 'article' | 'category', id: target.id, label: target.label },
      chatFindRequest: state.inlineOpen && state.inlineContext?.kind === target.kind && state.inlineContext.id === target.id
        ? state.chatFindRequest : clearInlineFind(state.chatFindRequest),
      completedContexts: nextCompleted,
      ...(target.selection?.trim()
        ? { pendingQuote: { id: nextQuoteId++, text: target.selection.trim(), target: 'inline' } }
        : {}),
    }
  })
}

export function toggleInlineChat(context: InlineChatContext, selection?: string) {
  const trimmed = selection?.trim() ?? ''
  const state = useChatTarget.getState()
  const sameContext = state.inlineContext?.kind === context.kind && state.inlineContext?.id === context.id
  if (state.inlineOpen && sameContext && !trimmed) {
    closeInlineChat()
    return
  }
  openChat({ kind: context.kind, id: context.id, label: context.label, selection: trimmed || undefined })
}

export function closeInlineChat() {
  useChatTarget.setState(state => ({ inlineOpen: false, pendingPrompt: state.pendingPrompt?.inlineKey ? null : state.pendingPrompt, chatFindRequest: clearInlineFind(state.chatFindRequest) }))
}

export function syncInlineContext(context: InlineChatContext | null) {
  useChatTarget.setState(state => {
    if (!state.inlineOpen) return state
    if (!context) {
      // 离开文章回到非分类页时自动收起文章嵌入式面板
      if (state.inlineContext?.kind === 'article') {
        return { inlineOpen: false, chatFindRequest: clearInlineFind(state.chatFindRequest) }
      }
      return state
    }
    if (state.inlineContext?.kind === context.kind && state.inlineContext?.id === context.id && state.inlineContext?.label === context.label) {
      return state
    }
    const key = contextKey(context.kind, context.id)
    const nextCompleted = { ...state.completedContexts }
    delete nextCompleted[key]
    return {
      inlineContext: context,
      completedContexts: nextCompleted,
      chatFindRequest: state.inlineContext?.kind === context.kind && state.inlineContext.id === context.id
        ? state.chatFindRequest : clearInlineFind(state.chatFindRequest),
    }
  })
}

export function openGlobalConversation(conversationId?: string) {
  useChatTarget.setState(state => ({
    inlineOpen: false,
    chatFindRequest: clearInlineFind(state.chatFindRequest),
    target: { kind: 'global', id: '', label: 'AI 助手', conversationId },
  }))
}

export function startNewGlobalConversation() {
  useChatTarget.setState(state => ({
    inlineOpen: false,
    chatFindRequest: clearInlineFind(state.chatFindRequest),
    target: { kind: 'global', id: '', label: 'AI 助手' },
    newConversationRequestId: nextNewConversationId++,
  }))
}

export function addChatSkill(current: string[], name: string) {
  return current.includes(name) || current.length >= 3 ? current : [...current, name]
}

export function openGlobalChatWithSkill(skillName: string) {
  const name = skillName.trim()
  if (!name) return
  useChatTarget.setState(state => ({
    inlineOpen: false,
    chatFindRequest: clearInlineFind(state.chatFindRequest),
    target: { kind: 'global', id: '', label: 'AI 助手' },
    pendingSkill: { id: nextSkillId++, name },
  }))
}

export function sendQuoteToChat(
  text: string,
  source: { target: 'global' } | { target: 'inline'; context: InlineChatContext },
) {
  const trimmed = Array.from(text.trim()).slice(0, 6000).join('')
  if (!trimmed) return
  if (source.target === 'global') {
    useChatTarget.setState({
      pendingQuote: { id: nextQuoteId++, text: trimmed, target: 'global' },
    })
    return
  }
  openChat({
    kind: source.context.kind,
    id: source.context.id,
    label: source.context.label,
    selection: trimmed,
  })
}

export function requestChatFind(target: ChatFindTarget, query = '') {
  const normalized = query.replace(/\r\n?|\n/g, ' ').trim()
  useChatTarget.setState(state => target === 'inline' && !state.inlineOpen ? state : {
    chatFindRequest: { id: nextFindId++, target, query: normalized },
  })
}

export function dismissChatFind(id: number) {
  useChatTarget.setState(state => state.chatFindRequest?.id === id ? { chatFindRequest: null } : state)
}

export function askOverviewAI(context: InlineChatContext, text: string, evidence: string) {
  openChat(context)
  useChatTarget.setState({ pendingPrompt: { id: nextPromptId++, text, inlineKey: contextKey(context.kind, context.id), evidence: Array.from(evidence).slice(0, 5400).join('') } })
}

export function askGlobalAI(text: string) {
  const trimmed = text.trim()
  if (!trimmed) return
  useChatTarget.setState({
    target: { kind: 'global', id: '', label: 'AI 助手' },
    pendingPrompt: { id: nextPromptId++, text: trimmed },
  })
}

export function registerContextConversations(ctxKey: string, conversationIds: string[]) {
  useChatTarget.setState(state => {
    const nextConvToCtx = { ...state.conversationContextMap }
    for (const id of conversationIds) {
      nextConvToCtx[id] = ctxKey
    }
    return {
      conversationContextMap: nextConvToCtx,
      contextConversationMap: { ...state.contextConversationMap, [ctxKey]: conversationIds },
    }
  })
}

export function markConversationRunning(conversationId: string, running: boolean, ctxKey?: string) {
  if (!conversationId) return
  useChatTarget.setState(state => {
    const wasRunning = Boolean(state.runningConversations[conversationId])
    const resolvedCtxKey = ctxKey ?? state.conversationContextMap[conversationId]
    const nextRunning = { ...state.runningConversations }
    if (running) nextRunning[conversationId] = true
    else delete nextRunning[conversationId]

    const nextConvToCtx = resolvedCtxKey
      ? { ...state.conversationContextMap, [conversationId]: resolvedCtxKey }
      : state.conversationContextMap

    const nextCompleted = { ...state.completedContexts }
    if (wasRunning && !running && resolvedCtxKey) {
      const viewingThisContext =
        state.inlineOpen &&
        state.inlineContext !== null &&
        contextKey(state.inlineContext.kind, state.inlineContext.id) === resolvedCtxKey
      const inGlobalChat = state.target?.kind === 'global'
      if (!viewingThisContext && !inGlobalChat) {
        nextCompleted[resolvedCtxKey] = true
      }
    }
    return {
      runningConversations: nextRunning,
      conversationContextMap: nextConvToCtx,
      completedContexts: nextCompleted,
    }
  })
}

export function useContextAIStatus(kind: 'article' | 'category', id: string): 'idle' | 'running' | 'done' {
  return useChatTarget(state => {
    if (!id) return 'idle'
    const key = contextKey(kind, id)
    const viewingThis =
      state.inlineOpen &&
      state.inlineContext?.kind === kind &&
      state.inlineContext?.id === id
    if (viewingThis) return 'idle'
    const ids = state.contextConversationMap[key]
    if (ids?.some(convId => state.runningConversations[convId])) return 'running'
    // 也检查通过 conversationContextMap 刚注册的会话
    for (const [convId, isRunning] of Object.entries(state.runningConversations)) {
      if (isRunning && state.conversationContextMap[convId] === key) return 'running'
    }
    if (state.completedContexts[key]) return 'done'
    return 'idle'
  })
}
