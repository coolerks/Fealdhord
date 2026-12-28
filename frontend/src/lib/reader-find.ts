import { useWorkspace } from '@/stores/workspace'
import { extractPrimarySearchTerm } from './search-history'

export function readReaderSelection(content: Element | null | undefined) {
  const selection = window.getSelection()
  if (!selection?.anchorNode || !selection.focusNode ||
    !content?.contains(selection.anchorNode) || !content.contains(selection.focusNode)) return ''
  return selection.toString()
}

export function requestReaderFind(articleID: string, selection: string) {
  const query = selection.replace(/\r\n?|\n/g, ' ').trim()
  useWorkspace.setState({ readerFindRequest: { articleID, query, mode: 'bar', nonce: Date.now() + Math.random() } })
}

export function requestReaderSearchJump(articleID: string, rawQuery: string) {
  const state = useWorkspace.getState()
  if (!(state.preferences?.search_jump_to_match ?? true)) return
  const query = extractPrimarySearchTerm(rawQuery)
  if (!query) return
  useWorkspace.setState({
    readerFindRequest: { articleID, query, mode: 'pulse', nonce: Date.now() + Math.random() },
  })
}
