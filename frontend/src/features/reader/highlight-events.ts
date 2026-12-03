import type { HighlightAnchorInput } from './highlight-anchor'

export type AnchorRect = {
  left: number
  top: number
  right: number
  bottom: number
}

export type ReaderHighlightAction = {
  articleId: string
  mode: 'highlight' | 'annotate'
  anchor: HighlightAnchorInput
  anchorRect?: AnchorRect
}

type Listener = (action: ReaderHighlightAction) => void
const listeners = new Set<Listener>()

export function subscribeReaderHighlightAction(listener: Listener) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function requestReaderHighlightAction(action: ReaderHighlightAction) {
  for (const listener of listeners) listener(action)
}
