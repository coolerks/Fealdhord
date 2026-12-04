import type { HighlightAnchorInput } from './highlight-anchor'

export type AnchorRect = {
  left: number
  top: number
  right: number
  bottom: number
}

export type HighlightHitSummary = {
  id: string
  hasNote: boolean
  anchorRect: AnchorRect
}

export type ReaderHighlightAction =
  | {
    articleId: string
    mode: 'highlight' | 'annotate'
    anchor: HighlightAnchorInput
    anchorRect?: AnchorRect
  }
  | {
    articleId: string
    mode: 'edit'
    highlightIds: string[]
    anchorRect: AnchorRect
  }
  | {
    articleId: string
    mode: 'remove'
    highlightIds: string[]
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

type HitTestProvider = {
  articleId: string
  hitPoint: (x: number, y: number) => HighlightHitSummary[]
  hitRange: (range: Range) => HighlightHitSummary[]
}

let activeProvider: HitTestProvider | null = null

export function registerReaderHighlightProvider(provider: HitTestProvider) {
  activeProvider = provider
  return () => {
    if (activeProvider === provider) activeProvider = null
  }
}

export function hitTestReaderHighlights(articleId: string, x: number, y: number): HighlightHitSummary[] {
  if (!activeProvider || activeProvider.articleId !== articleId) return []
  return activeProvider.hitPoint(x, y)
}

export function findOverlappingReaderHighlights(articleId: string, range: Range): HighlightHitSummary[] {
  if (!activeProvider || activeProvider.articleId !== articleId) return []
  return activeProvider.hitRange(range)
}
