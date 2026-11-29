import {
  Archive,
  FolderOutput,
  FolderTree,
  GitBranch,
  Layers,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { IconMeaning } from '@/components/animated-glyph'

export type ChatToolbarAction =
  | 'files'
  | 'open-folder'
  | 'context'
  | 'new-chat'
  | 'branch'
  | 'rename'
  | 'archive'
  | 'delete'

export interface ChatToolbarOption {
  value: ChatToolbarAction
  label: string
  icon: LucideIcon
  meaning: IconMeaning
  requiresConversation?: boolean
  destructive?: boolean
}

export const chatToolbarOptions: readonly ChatToolbarOption[] = [
  { value: 'files', label: '工作区文件', icon: FolderTree, meaning: 'folder-tree', requiresConversation: true },
  { value: 'open-folder', label: '打开工作目录', icon: FolderOutput, meaning: 'folder-output', requiresConversation: true },
  { value: 'context', label: '会话上下文', icon: Layers, meaning: 'layers', requiresConversation: true },
  { value: 'new-chat', label: '新对话', icon: Plus, meaning: 'add' },
  { value: 'branch', label: '分支会话', icon: GitBranch, meaning: 'git-branch', requiresConversation: true },
  { value: 'rename', label: '重命名会话', icon: Pencil, meaning: 'square-pen', requiresConversation: true },
  { value: 'archive', label: '归档会话', icon: Archive, meaning: 'archive', requiresConversation: true },
  { value: 'delete', label: '删除会话', icon: Trash2, meaning: 'delete', requiresConversation: true, destructive: true },
]
