import { canInstallMarketSkill } from '@/features/settings/marketplace/skill-source'
import { revealInFileManagerErrorKey } from '@/lib/environment'
import { effortLabel } from '@/features/settings/effort-label'
import { useUI } from '@/i18n'
import { useLocale } from '@/i18n'
import { SkillIcon, SkillMarks } from '@/components/skill-mark'
import { clearSelectionWithin } from '@/app/TextSelection'
import { ChatSlashMenu } from './ChatSlashMenu'
import type { SlashItem, SlashPage } from './ChatSlashMenu'
import { AppMark, pickGreetingKey } from './ChatGreeting'
import { ChatContext } from './ChatContext'
import { ScheduledTasks } from './ScheduledTasks'
import { ModelBrand, ModelDetails } from '@/features/settings/ModelMetadata'
import { skillsKey } from '@/features/settings/AIPlatformSettings'
import { Skills } from '../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/api'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { ChatModelMenu } from './ChatModelMenu'
import { ChatTimelineRail } from './ChatTimelineRail'
import { ChatToolbarActions } from './ChatToolbarActions'
import type { ChatToolbarAction } from './toolbar-actions'
import { ChatWorkspacePanel } from './ChatWorkspacePanel'
import type { FilePreviewTarget } from './ChatWorkspacePanel'
import { Splitter } from '@/components/splitter'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { SimpleTooltip, Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import type { ClipboardEvent, CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowDown, ArrowUp, CalendarClock, Check, ChevronLeft, ClipboardList, Copy, CornerDownRight, ExternalLink, File as FileIcon, Folder, History, Image as ImageIcon, MessageSquareText, PanelRight, PictureInPicture2, Pin, Plus, Square, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { MorphingContent } from '@/components/ui/morphing-state'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { SemanticButton } from '@/components/semantic-button'
import { SidebarAction } from '@/components/sidebar-action'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { ReaderFindBar } from '@/features/reader/ReaderFindBar'
import { useWorkspace } from '@/stores/workspace'
import { cn } from '@/lib/utils'
import { DURATION_FAST, EASE_STANDARD, EASE_STANDARD_CSS, durationSec, readMotionMode } from '@/lib/motion-tokens'
import { native } from '@/lib/native'
import { moveSidebarFocus } from '@/lib/sidebar-navigation'
import { libraryAPI } from '@/lib/library-api'
import { cacheArticle } from '@/lib/library-query'
import { addChatSkill, contextKey, dismissChatFind, registerContextConversations, useChatTarget } from './chat-scope'
import { chatErrorLabel, errorText } from './chat-errors'
import { sendChatTurn } from './chat-turn'
import { aiConfigurationKey } from '@/lib/ai-configuration'
import { useReaderCodeTheme } from '@/features/reader/code-themes'
import { chatMessagesKey, useChatMessages } from './useChatMessages'
import { formatOpenUIAssistantMessage } from './openui/actions'
import type { OpenUIActionPayload } from './openui/actions'
import { safeExternalURL } from './markdown-links'
import { AddFeedDialog } from '@/features/feeds/AddFeedDialog'
import type { AddFeedInitial } from '@/features/feeds/AddFeedDialog'
import { MCPInstallDialog, type MCPInstallTarget } from '@/features/settings/marketplace/MCPInstallDialog'
import { SkillInstallDialog, type SkillInstallTarget } from '@/features/settings/marketplace/SkillInstallDialog'
import { ReplyActions } from './ReplyActions'
import { ExportDialog } from '@/components/ExportDialog'
import { applyCustomCopyEvent, normalizeCopyFormat } from '@/lib/copy-export'
import { ReplyBody } from './ReplyProgress'
import { pendingActionsKey, ToolApproval, useInlineApproval } from './AIApprovals'
import { pendingQuestionsKey, UserQuestionPrompt, useInlineQuestion } from './UserQuestionPrompt'
import { pendingPlansKey, PlanConfirmPrompt, useInlinePlan } from './PlanConfirmPrompt'
import { ChatQueueBar } from './ChatQueueBar'
import { claimQueuedChatMessage, clearChatQueue, editQueuedChatMessage, enqueueChatMessage, removeQueuedChatMessage, sendQueuedChatMessage, settleQueuedChatMessage, useChatQueue } from './chat-queue'
import { formatMessageTime, formatMessageTimeTitle } from './format-time'
import { localizedApprovals } from './approval-options'
import { ConversationConfirmation, ConversationMenu, RenameConversationDialog, archivedConversationsKey, conversationActionError } from './ConversationMenu'
import type { ConversationAction } from './ConversationMenu'
import { archivedGroupsKey, ConversationGroupDialog, GroupDisclosure, GroupIcon, GroupMenu, groupActionError, groupHistoryKey, groupKey, useConversationFolds } from './ConversationGroups'
import type { GroupAction } from './ConversationGroups'
import { ConfirmDialog } from '@/features/settings/settings-primitives'
import { notify } from '@/lib/notifications'
import * as api from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/api'
import type { Conversation, Group, SendAttachment } from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/models'
import type { Task as ScheduledTask } from '../../../bindings/github.com/coolerks/Fealdhord/internal/notification/models'
import { List as listAIConfiguration } from '../../../bindings/github.com/coolerks/Fealdhord/internal/aiconfig/api'
import './chat-workspace.css'

type ComposerAttachment = SendAttachment & { id: string; preview?: string }

function prepareSendAttachments(attachments: ComposerAttachment[]): SendAttachment[] {
  return attachments.map(({ kind, name, path, mimeType, data }) => ({
    kind, name, ...(path ? { path } : {}), ...(mimeType ? { mimeType } : {}), ...(data ? { data } : {}),
  }))
}

const slashCommand = /^\/([^\s/\\]*)$/u
type WorkspaceView = {
  sidebar: HTMLElement | null; collapsed: boolean; theme: string
  motionMode: 'full' | 'subtle' | 'off'; present: boolean
}

export type InlineChatView = {
  kind: 'article' | 'category'
  id: string
  label: string
  mode: 'floating' | 'docked'
  theme: string
  motionMode: 'full' | 'subtle' | 'off'
  panelWidth: number
  onToggleMode: () => void
  onOpenInWorkspace: (conversationId?: string) => void
  onClose: () => void
}

function chatTransition(mode: WorkspaceView['motionMode'], active: boolean) {
  return {
    initial: mode === 'off' ? false as const : { opacity: 0 },
    animate: { opacity: active ? 1 : 0 },
    transition: { duration: durationSec(mode, DURATION_FAST), ease: EASE_STANDARD },
  }
}

export function InlineChatSession({ inline }: { inline: InlineChatView }) {
  const target = { kind: inline.kind, id: inline.id, label: inline.label }
  return <ChatSession key={`inline:${inline.kind}:${inline.id}`} target={target} close={inline.onClose} inline={inline} />
}

export function GlobalChat({ sidebar, collapsed, theme, motionMode, onReady, suspended, active = true }: Omit<WorkspaceView, 'present'> & {
  onReady: (ready: boolean) => void
  suspended: boolean
  active?: boolean
}) {
  const uiText = useUI()
  const present = active && !suspended
  const surface = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    if (!present && surface.current) clearSelectionWithin(surface.current)
  }, [present])
  useLayoutEffect(() => {
    onReady(true)
    return () => onReady(false)
  }, [onReady])
  function returnToReading() {
    useChatTarget.setState({ target: null })
    requestAnimationFrame(() => {
      if (useChatTarget.getState().target?.kind === 'global') return
      const trigger = collapsed ? document.getElementById('sidebar-toggle')
        : document.querySelector<HTMLElement>('.workspace-tabs [role=tab][aria-selected=true]')
      trigger?.focus({ preventScroll: true })
    })
  }
  return <motion.main ref={surface} hidden={suspended} className={cn('reading-workspace chat-workspace', suspended && 'settings-obscured')} aria-label={uiText('slash_workspace')}
    inert={!present} aria-hidden={!present || undefined} {...chatTransition(motionMode, active)}>
    <ChatSession target={{ kind: 'global', id: '', label: uiText('chat') }} close={returnToReading} workspace={{ sidebar, collapsed, theme, motionMode, present }} />
  </motion.main>
}

const draftLimit = 2700

function ChatSession({ target, close, workspace, inline }: {
  target: NonNullable<ReturnType<typeof useChatTarget.getState>['target']>; close: () => void; workspace?: WorkspaceView; inline?: InlineChatView
}) {
  const uiText = useUI()
  const locale = useLocale()
  const statusLabels: Record<string, string> = {
    failed: uiText('chatMsg_failed'),
    cancelled: uiText('delivery_cancelled'),
    interrupted: uiText('chatMsg_interrupted'),
  }
  const rich = Boolean(workspace || inline)
  const cache = useQueryClient()
  const showSettings = useWorkspace(state => state.showSettings)
  const rememberedModelID = useWorkspace(state => state.preferences?.chat_model_id)
  const defaultApprovalMode = useWorkspace(state => state.preferences?.chat_approval_mode) ?? 'ask'
  const approvalPresentation = useWorkspace(state => state.preferences?.chat_approval_presentation) ?? 'composer'
  const busySendMode = useWorkspace(state => state.preferences?.chat_busy_send_mode) ?? 'queue'
  const chatToolbarPinned = useWorkspace(state => state.preferences?.chat_toolbar_pinned) ?? ['files']
  const showModelProvider = useWorkspace(state => state.preferences?.chat_show_model_provider) ?? false
  const filePreviewCodeTheme = useWorkspace(state => state.preferences?.chat_file_preview_code_theme) ?? 'app'
  const savedFilesPanelWidth = useWorkspace(state => state.preferences?.chat_files_panel_width) ?? 400
  const patchPreferences = useWorkspace(state => state.patch)
  const [filesPanelOpen, setFilesPanelOpen] = useState(false)
  const [previewState, setPreviewState] = useState<{ conversationId: string; target: FilePreviewTarget } | null>(null)
  const [filesPanelWidthDraft, setFilesPanelWidthDraft] = useState<number | null>(null)
  const [chosen, setChosen] = useState<string | null>(null)
  const [greeting, setGreeting] = useState(() => pickGreetingKey())
  const [draft, setDraft] = useState('')
  const [composerFocused, setComposerFocused] = useState(false)
  const [slashDismissed, setSlashDismissed] = useState(false)
  const [slashPage, setSlashPage] = useState<SlashPage>('actions')
  const [highlightedSlash, setHighlightedSlash] = useState('')
  const [contextOpen, setContextOpen] = useState(false)
  const [exportChatOpen, setExportChatOpen] = useState(false)
  const [tasksOpen, setTasksOpen] = useState(false)
  const [scheduledContext, setScheduledContext] = useState<{ task: ScheduledTask; conversation: Conversation } | null>(null)
  const [approvalChoices, setApprovalChoices] = useState<Record<string, string>>({})
  const [inlineHistoryOpen, setInlineHistoryOpen] = useState(false)
  const slashQuery = rich && composerFocused && !slashDismissed ? slashCommand.exec(draft)?.[1] : undefined
  const [selection, setSelection] = useState(target.selection ?? '')
  const [attachments, setAttachments] = useState<ComposerAttachment[]>([])
  const [planMode, setPlanMode] = useState(false)
  const [selectedSkills, setSelectedSkills] = useState<string[]>([])
  const [effortChoices, setEffortChoices] = useState<Record<string, string>>({})
  const [following, setFollowing] = useState(true)
  const [conversationsScrolled, setConversationsScrolled] = useState(false)
  const [draftGroup, setDraftGroup] = useState('')
  const [groupEditor, setGroupEditor] = useState<{ id?: string } | null>(null)
  const [removingGroup, setRemovingGroup] = useState<Group | null>(null)
  const { closed, toggle } = useConversationFolds()
  const [conversationDialog, setConversationDialog] = useState<{ action: 'rename' | 'archive' | 'delete'; item: Conversation } | null>(null)
  const [conversationTitle, setConversationTitle] = useState('')
  const sessionRef = useRef<HTMLDivElement>(null)
  const chatContent = useRef<HTMLDivElement>(null)
  const composer = useRef<HTMLTextAreaElement>(null)
  const timeline = useRef<HTMLDivElement>(null)
  const follow = useRef(true)
  const scope = { kind: target.kind, id: target.id }
  const globalListKey = ['chat', 'conversations', 'global', ''] as const
  const listKey = ['chat', 'conversations', scope.kind, scope.id] as const
  const inlineCtxKey = inline ? contextKey(inline.kind, inline.id) : undefined
  const history = useQuery({
    queryKey: listKey,
    queryFn: () => inline ? api.ListContextConversations(inline.kind, inline.id) : api.List(scope),
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
  const groups = useQuery({ queryKey: groupKey, queryFn: () => api.Groups(), enabled: Boolean(workspace), retry: false })
  const groupItems = groups.data ?? []
  const groupedLists = useQueries({ queries: groupItems.map(group => ({
    queryKey: [...groupHistoryKey, group.id],
    queryFn: () => api.GroupConversations(group.id),
    enabled: Boolean(workspace) && (draftGroup === group.id || (!closed.groups && !closed[group.id])),
    retry: false,
  })) })
  const configuration = useQuery({ queryKey: aiConfigurationKey, queryFn: listAIConfiguration, enabled: rich, retry: false })
  const skills = useQuery({ queryKey: skillsKey, queryFn: () => Skills(), enabled: Boolean(rich && slashQuery !== undefined), retry: false })
  const providers = configuration.data?.providers ?? []
  const modelOptions = (configuration.data?.models ?? []).flatMap(item => {
    const provider = providers.find(service => service.id === item.providerId && service.enabled)
    return item.enabled && provider ? [{
      value: item.id,
      label: item.displayName,
      providerName: provider.name,
      keywords: [item.name, provider.name],
      accessibleLabel: `${item.displayName} · ${provider.name} · ${item.name}`,
      graphic: <ModelBrand brand={item.metadata?.brand} override={item.metadata?.brandOverride} />,
      hoverContent: (
        <div className="flex flex-col gap-2">
          <p className="wrap-anywhere font-medium">{item.displayName}</p>
          <ModelDetails metadata={item.metadata} providerName={provider.name} />
        </div>
      ),
      reasoningLevels: item.reasoningLevels ?? [],
    }] : []
  })
  const assigned = configuration.data?.assignments?.find(item => item.task === 'chat')?.modelId
  const selectedModel = modelOptions.find(option => option.value === rememberedModelID) ??
    modelOptions.find(option => option.value === assigned) ?? modelOptions[0]
  const modelID = selectedModel?.value
  const modelReady = Boolean(selectedModel)
  const selectedConfig = configuration.data?.models?.find(item => item.id === modelID)
  const modelSupportsImage = Boolean(selectedConfig?.metadata?.modalities?.includes('image'))
  const hasImageAttachment = attachments.some(item => item.kind === 'image')
  const imageBlocked = Boolean(rich && hasImageAttachment && !modelSupportsImage)
  const effortLevels = (selectedConfig?.reasoningLevels ?? []).map(level => ({ ...level, label: effortLabel(level, uiText) }))
  const reasoningEffort = modelID ? effortChoices[modelID] : undefined
  const selectedEffortLabel = effortLevels.find(level => level.value === reasoningEffort)?.label
  const invalidEffort = Boolean(reasoningEffort && !effortLevels.some(option => option.value === reasoningEffort))
  const conversationId = chosen ?? history.data?.[0]?.id ?? ''
  const runningConversations = useChatTarget(state => state.runningConversations)
  useEffect(() => {
    if (!inlineCtxKey || !history.data) return
    registerContextConversations(inlineCtxKey, history.data.map(item => item.id))
  }, [inlineCtxKey, history.data])
  const selectedGroup = groupItems.find(group => group.id === draftGroup)
  const groupChange = useMutation({
    mutationFn: ({ group, archive }: { group: Group; archive: boolean }) => archive
      ? api.SetGroupArchived(group.id, true) : api.DeleteGroup(group.id, false),
    onSuccess: async (_result, { group, archive }) => {
      if (draftGroup === group.id) {
        if (archive && conversationId) choose('')
        else if (!archive) setDraftGroup('')
      }
      setRemovingGroup(null)
      cache.setQueryData<Group[]>(groupKey, current => (current ?? []).filter(item => item.id !== group.id))
      await Promise.all([
        cache.invalidateQueries({ queryKey: groupKey }), cache.invalidateQueries({ queryKey: groupHistoryKey }),
        cache.invalidateQueries({ queryKey: archivedGroupsKey }), cache.invalidateQueries({ queryKey: listKey }),
      ])
    },
    onError: (error, { archive }) => { if (archive) void notify(groupActionError(error), undefined, true) },
  })
  const queue = useChatQueue(state => state.queues[conversationId])
  const activeConversation = (draftGroup ? groupedLists[groupItems.findIndex(group => group.id === draftGroup)]?.data : history.data)
    ?.find(item => item.id === conversationId)
  const isReadOnlyConversation = Boolean(activeConversation?.readOnly)
  const isScheduledConversation = scheduledContext?.conversation.id === conversationId || Boolean(activeConversation?.scheduledTaskId)
  const openUINavigation = useRef(0)
  const [addFeedTarget, setAddFeedTarget] = useState<AddFeedInitial | null>(null)
  const [installMCPTarget, setInstallMCPTarget] = useState<MCPInstallTarget | null>(null)
  const [installSkillTarget, setInstallSkillTarget] = useState<SkillInstallTarget | null>(null)
  useLayoutEffect(() => () => { openUINavigation.current++ }, [conversationId, workspace?.present])
  const readOnlyReason = activeConversation?.readOnlyReason ?? ''
  const isBackupRestoredConversation = readOnlyReason === 'backup_restored'
  const approvalMode = approvalChoices[conversationId] ?? defaultApprovalMode
  const turnOptions = { modelId: modelID, reasoningEffort, approvalMode }
  const inlineApproval = useInlineApproval(conversationId,
    approvalPresentation === 'composer' && !tasksOpen && (!workspace || workspace.present))
  const messages = useChatMessages(conversationId)
  const mountedConversationRef = useRef(conversationId)
  const seenMessagesRef = useRef<{ conv: string; ids: Set<string> }>({ conv: conversationId, ids: new Set() })
  // 切换会话时消息区做 120ms 纯淡入（不做位移）
  useLayoutEffect(() => {
    if (mountedConversationRef.current === conversationId) return
    mountedConversationRef.current = conversationId
    const motionMode = readMotionMode()
    const el = timeline.current
    if (motionMode === 'off' || !el?.animate) return
    const anim = el.animate(
      [{ opacity: 0.35 }, { opacity: 1 }],
      { duration: motionMode === 'subtle' ? 80 : 120, easing: EASE_STANDARD_CSS },
    )
    return () => anim.cancel()
  }, [conversationId])
  // 同一会话内新发送的用户消息气泡平滑上移淡入（不触发多余 re-render）
  useLayoutEffect(() => {
    const list = messages.data ?? []
    const currentIds = new Set(list.map(m => m.id))
    const prev = seenMessagesRef.current
    seenMessagesRef.current = { conv: conversationId, ids: currentIds }
    if (prev.conv !== conversationId) return
    const motionMode = readMotionMode()
    const root = timeline.current
    if (motionMode === 'off' || !root || (prev.ids.size === 0 && list.length === 0)) return
    const animations: Animation[] = []
    const offset = motionMode === 'full' ? 8 : 0
    for (const m of list) {
      if (m.role !== 'user' || prev.ids.has(m.id)) continue
      const bubble = root.querySelector<HTMLElement>(`[data-message-id="${CSS.escape(m.id)}"] .chat-user-stack`)
      if (!bubble?.animate) continue
      animations.push(bubble.animate(
        [
          { opacity: 0, ...(offset ? { translate: `0 ${offset}px` } : {}) },
          { opacity: 1, ...(offset ? { translate: '0 0' } : {}) },
        ],
        { duration: motionMode === 'subtle' ? 100 : 180, easing: EASE_STANDARD_CSS },
      ))
    }
    if (animations.length === 0) return
    return () => animations.forEach(a => a.cancel())
  }, [conversationId, messages.data])
  const activeMessage = messages.data?.find(message => message.status === 'running')
  const active = Boolean(activeMessage)
  const inlineQuestion = useInlineQuestion(conversationId, active && !tasksOpen && (!workspace || workspace.present))
  const inlinePlan = useInlinePlan(conversationId, !tasksOpen && (!workspace || workspace.present), active)
  const theme = useReaderCodeTheme((workspace?.theme ?? inline?.theme) ?? 'app', Boolean(rich && messages.data?.some(message => message.role === 'assistant')))
  const send = useMutation({
    mutationFn: async (override?: { text: string; newConversation: boolean; fromOpenUI?: boolean; evidence?: string }) => {
      const messageText = override?.text ?? draft
      const messageSelection = override ? (override.evidence ?? '') : selection
      const sendAttachments = override?.fromOpenUI || override?.evidence ? [] : prepareSendAttachments(attachments)
      const sendSkills = override?.newConversation || override?.fromOpenUI ? [] : selectedSkills
      let id = override?.newConversation ? '' : conversationId
      let createdConversation: Conversation | null = null
      let createdGroup = ''
      if (!id) {
        const titleSource = messageText.trim() || messageSelection.trim() || sendAttachments[0]?.name || uiText('chatPref_new-chat')
        const title = Array.from(titleSource).slice(0, 64).join('')
        createdGroup = override?.newConversation || inline ? '' : draftGroup
        createdConversation = inline
          ? await api.CreateWithContext(title, { kind: inline.kind, id: inline.id, title: inline.label })
          : createdGroup
            ? await api.CreateInGroup(createdGroup, title)
            : await api.Create(scope, title)
        id = createdConversation.id
        setApprovalChoices(current => {
          const { '': draftMode, ...existing } = current
          return draftMode ? { ...existing, [id]: draftMode } : current
        })
      }
      try {
        await sendChatTurn({
          conversationId: id, text: messageText, includeContext: false, selection: messageSelection, allowArticleReads: false,
          articleIds: [], ...(rich && modelID ? { modelId: modelID } : {}),
          ...(rich && sendSkills.length ? { skills: sendSkills } : {}),
          ...(rich && reasoningEffort ? { reasoningEffort } : {}),
          ...(rich ? { approvalMode } : {}),
          ...(rich && sendAttachments.length ? { attachments: sendAttachments } : {}),
          ...(rich && planMode ? { planMode: true } : {}),
          ...(override?.fromOpenUI && { fromOpenUI: true }),
        })
      } finally {
        if (createdConversation) {
          setChosen(id)
          setDraftGroup(createdGroup)
          if (inlineCtxKey) {
            registerContextConversations(inlineCtxKey, [id, ...(history.data ?? []).map(item => item.id)])
          }
          if (createdGroup) {
            cache.setQueryData<Conversation[]>([...groupHistoryKey, createdGroup], items => [createdConversation!, ...(items ?? [])])
          } else {
            cache.setQueryData<Conversation[]>(listKey, items => [createdConversation!, ...(items ?? []).filter(item => item.id !== id)])
          }
        }
      }
      await Promise.all([
        cache.refetchQueries({ queryKey: chatMessagesKey(id), exact: true }, { cancelRefetch: true }),
        rich && cache.invalidateQueries({ queryKey: listKey }),
        inline && cache.invalidateQueries({ queryKey: globalListKey }),
        workspace && cache.invalidateQueries({ queryKey: groupHistoryKey }),
      ])
      return id
    },
    onError: () => {
      if (rich) void cache.invalidateQueries({ queryKey: aiConfigurationKey })
    },
    onSuccess: (_id, override) => {
      follow.current = true
      setFollowing(true)
      if (!override) {
        setDraft('')
        setAttachments([])
        setSelectedSkills([])
      }
      if (!override?.fromOpenUI) setSelection('')
    },
  })
  const changeApproval = useMutation({
    mutationFn: async ({ id, messageId, mode }: { id: string; messageId?: string; mode: string }) => {
      if (messageId) await api.SetRunApprovalMode(id, messageId, mode)
    },
    onSuccess: (_, { id, mode }) => setApprovalChoices(current => ({ ...current, [id]: mode })),
    onError: error => { void notify(errorText(error), undefined, true) },
  })
  const approvalSelect = <SearchableSelect
    label={uiText('chatPref_label')} className="chat-toolbar-select chat-approval-select" value={approvalMode} options={localizedApprovals(uiText)} variant="ghost"
    announceSelection showSelectedIcon
    triggerTooltip={uiText('chatPref_tooltip', {name: localizedApprovals(uiText).find(item => item.value === approvalMode)?.label ?? approvalMode})}
    disabled={send.isPending || changeApproval.isPending}
    onValueChange={mode => changeApproval.mutate({ id: conversationId, messageId: activeMessage?.id, mode })}
  />
  const steer = useMutation({
    mutationFn: async (payload: { conversationId: string; text: string; selection: string; attachments: SendAttachment[]; skills?: string[]; fromOpenUI?: boolean; queuedID?: string; composerDraft?: { text: string; selection: string; attachments: ComposerAttachment[]; skills: string[] } }) => {
      await api.Steer({
        conversationId: payload.conversationId,
        text: payload.text,
        ...(payload.selection ? { selection: payload.selection } : {}),
        ...(payload.attachments?.length ? { attachments: payload.attachments } : {}),
        ...(payload.skills?.length ? { skills: payload.skills } : {}),
        ...(payload.fromOpenUI && { fromOpenUI: true }),
      })
      await cache.invalidateQueries({ queryKey: chatMessagesKey(payload.conversationId) })
    },
    onSuccess: (_result, payload) => {
      if (payload.queuedID) settleQueuedChatMessage(payload.conversationId, payload.queuedID, 'sent')
      const sent = payload.composerDraft
      if (sent && payload.conversationId === conversationId) {
        setDraft(current => current === sent.text ? '' : current)
        setSelection(current => current === sent.selection ? '' : current)
        setAttachments(current => current === sent.attachments ? [] : current)
        setSelectedSkills(current => current === sent.skills ? [] : current)
      }
      void notify(uiText('queue_steered'))
    },
    onError: (error, payload) => {
      if (payload.queuedID) settleQueuedChatMessage(payload.conversationId, payload.queuedID, 'released')
      void notify(errorText(error), undefined, true)
    },
  })
  const cancel = useMutation({
    mutationFn: (id: string) => api.Cancel(id),
    onSuccess: async (_result, id) => {
      const pendingKeys = [pendingActionsKey, pendingQuestionsKey, pendingPlansKey]
      await Promise.all(pendingKeys.map(queryKey => cache.cancelQueries({ queryKey })))
      for (const queryKey of pendingKeys) {
        cache.setQueryData<{ conversationId?: string }[]>(queryKey, current => current?.filter(item => item.conversationId !== id))
      }
      await cache.invalidateQueries({ queryKey: chatMessagesKey(id) })
    },
  })
  const branch = useMutation({
    mutationFn: ({ id, messageId }: { id: string; messageId: string }) => api.Branch(id, messageId),
    onSuccess: (created, { id }) => {
      void cache.invalidateQueries({ queryKey: listKey })
      if (inline) void cache.invalidateQueries({ queryKey: globalListKey })
      void cache.invalidateQueries({ queryKey: groupHistoryKey })
      if (conversationId === id) {
        choose(created.id, created.groupId)
        composer.current?.focus({ preventScroll: true })
      }
    },
    onError: () => { void notify(uiText('chatMsg_branch'), undefined, true) },
  })
  const manageConversation = useMutation({
    mutationFn: async ({ action, item }: { action: ConversationAction; item: Conversation }) => {
      switch (action) {
        case 'rename': return api.Rename(item.id, conversationTitle.trim())
        case 'pin': return api.SetPinned(item.id, !item.pinned)
        case 'branch': return api.Branch(item.id, '')
        case 'archive': await api.SetArchived(item.id, true); break
        case 'delete': await api.Delete(item.id, false); break
      }
    },
    onSuccess: (result, { action, item }) => {
      setConversationDialog(null)
      if (action === 'branch' && result) choose(result.id, result.groupId)
      if (action === 'archive' || action === 'delete') {
        clearChatQueue(item.id)
        if (conversationId === item.id) {
          const remaining = (history.data ?? []).filter(entry => entry.id !== item.id)
          choose(inline ? (remaining[0]?.id ?? '') : '')
        }
        cache.setQueryData<Conversation[]>(listKey, current => current?.filter(entry => entry.id !== item.id))
        if (inline) cache.setQueryData<Conversation[]>(globalListKey, current => current?.filter(entry => entry.id !== item.id))
        cache.removeQueries({ queryKey: chatMessagesKey(item.id) })
        void cache.invalidateQueries({ queryKey: archivedConversationsKey })
      }
      void cache.invalidateQueries({ queryKey: listKey })
      if (inline) void cache.invalidateQueries({ queryKey: globalListKey })
      void cache.invalidateQueries({ queryKey: groupHistoryKey })
    },
    onError: (error, { action }) => {
      if (action === 'pin' || action === 'branch') void notify(conversationActionError(error), undefined, true)
    },
  })
  function openConversationFolder(convId: string) {
    if (!convId) return
    void api.WorkspaceInfo(convId).then(info => {
      const target = (info.roots ?? []).find(r => r.exists)
      if (!target) {
        void notify(info.isGroup ? uiText('group_directory') : uiText('group_noFiles'))
        return
      }
      return api.OpenWorkspacePath(convId, target.path)
    }).catch(() => notify(uiText('chatMsg_folder'), undefined, true))
  }
  function openGroupFolder(group: Group) {
    void api.GroupDetails(group.id).then(details => {
      const folder = details.folders?.[0]
      if (!folder) {
        void notify(uiText('group_noFolder'))
        return
      }
      return api.OpenGroupFolder(group.id, folder)
    }).catch(() => notify(uiText('group_openFailed'), undefined, true))
  }
  function openFilePreview(target: FilePreviewTarget) {
    if (!conversationId) return
    setFilesPanelOpen(true)
    setPreviewState({ conversationId, target })
  }
  function openFileLink(href: string) {
    if (!conversationId) return
    void api.ResolveWorkspaceLink(conversationId, href).then(resolved => {
      if (!resolved.exists) {
        void notify(uiText('attach_missing'), undefined, true)
        return
      }
      if (resolved.isDir) {
        setFilesPanelOpen(true)
        setPreviewState(null)
        return
      }
      openFilePreview({
        path: resolved.path,
        startLine: resolved.startLine || undefined,
        endLine: resolved.endLine || undefined,
      })
    }).catch(() => notify(uiText('attach_outside'), undefined, true))
  }
  function revealWorkspaceFile(path: string) {
    if (!conversationId) return
    void api.RevealWorkspacePath(conversationId, path).catch(() => notify(uiText(revealInFileManagerErrorKey()), undefined, true))
  }
  function openExternalWorkspaceFile(path: string) {
    if (!conversationId) return
    void api.OpenWorkspacePath(conversationId, path).catch(() => notify(uiText('files_open'), undefined, true))
  }
  function saveWorkspaceFileAs(path: string) {
    if (!conversationId) return
    void api.SaveWorkspaceFileAs(conversationId, path).then(saved => {
      if (saved) void notify(uiText('files_saved'))
    }).catch(() => notify(uiText('files_saveFail'), undefined, true))
  }
  function handleToolbarAction(action: ChatToolbarAction) {
    if (action === 'files') {
      setFilesPanelOpen(open => !open)
      return
    }
    if (action === 'open-folder') {
      openConversationFolder(conversationId)
      return
    }
    if (action === 'context') {
      setContextOpen(true)
      return
    }
    if (action === 'new-chat') {
      newConversation()
      return
    }
    if (!activeConversation) return
    if (action === 'branch' && isReadOnlyConversation) return
    if (action === 'branch' || action === 'rename' || action === 'archive' || action === 'delete') {
      openConversationAction(action, activeConversation)
    }
  }
  function openConversationAction(action: ConversationAction, item: Conversation) {
    if (action === 'open-folder') {
      openConversationFolder(item.id)
      return
    }
    manageConversation.reset()
    if (action === 'pin' || action === 'branch') {
      manageConversation.mutate({ action, item })
      return
    }
    setConversationTitle(item.title)
    setConversationDialog({ action, item })
  }
  function closeConversationAction() {
    setConversationDialog(null)
    manageConversation.reset()
  }
  function selectModel(id: string) {
    if (id !== rememberedModelID) patchPreferences({ chat_model_id: id })
    send.reset()
  }
  const scrollToLatestIfFollowing = useCallback(() => {
    const element = timeline.current
    if (element && follow.current) element.scrollTop = element.scrollHeight
  }, [])
  useLayoutEffect(() => {
    scrollToLatestIfFollowing()
  }, [scrollToLatestIfFollowing, messages.data, conversationId, theme, following, tasksOpen, inlineApproval?.id, inlineQuestion?.id, inlinePlan?.id])
  const inWorkspace = Boolean(workspace?.present)
  useLayoutEffect(() => {
    if ((inWorkspace || Boolean(inline)) && !tasksOpen && !document.activeElement?.closest('.workspace-tabs')) {
      composer.current?.focus({ preventScroll: true })
    }
  }, [inWorkspace, inline, tasksOpen])
  function openTasks() {
    if (chatContent.current) clearSelectionWithin(chatContent.current)
    setScheduledContext(null)
    setTasksOpen(true)
  }
  function openScheduledConversation(conversation: Conversation, task: ScheduledTask) {
    if (timeline.current) clearSelectionWithin(timeline.current)
    setTasksOpen(false)
    setScheduledContext({ task, conversation })
    follow.current = true
    setFollowing(true)
    setChosen(conversation.id)
    setDraftGroup(conversation.groupId ?? '')
    setApprovalChoices(current => ({ ...current, [conversation.id]: 'bypass' }))
  }
  function choose(id: string, group = '') {
    if (id !== conversationId && timeline.current) clearSelectionWithin(timeline.current)
    setScheduledContext(null)
    setTasksOpen(false)
    setInlineHistoryOpen(false)
    follow.current = true
    setFollowing(true)
    setChosen(id)
    setDraftGroup(group)
    if (!id && approvalChoices['']) setApprovalChoices(current => {
      const existing = { ...current }
      delete existing['']
      return existing
    })
    if (rich && (id !== conversationId || group !== draftGroup)) {
      setSelectedSkills([])
      setSlashPage('actions')
      setHighlightedSlash('')
      setDraft('')
      setAttachments([])
      setPlanMode(false)
      send.reset()
      cancel.reset()
    }
    if (!id && (conversationId !== '' || tasksOpen)) setGreeting(pickGreetingKey())
    if (rich && !id) composer.current?.focus({ preventScroll: true })
  }
  function newConversation() {
    if (!send.isPending) choose('', workspace ? selectedGroup?.id : undefined)
  }
  const jumpConversationId = useChatTarget(state => workspace ? state.target?.conversationId : undefined)
  const applyJumpConversation = useEffectEvent((id: string) => {
    choose(id)
  })
  useEffect(() => {
    if (!workspace?.present || !jumpConversationId) return
    useChatTarget.setState(state => state.target?.conversationId === jumpConversationId
      ? { target: { ...state.target, conversationId: undefined } }
      : state)
    applyJumpConversation(jumpConversationId)
  }, [workspace, jumpConversationId])

  const pendingQuote = useChatTarget(state => state.pendingQuote)
  const applyPendingQuote = useEffectEvent((text: string) => {
    setSelection(text)
    setInlineHistoryOpen(false)
    requestAnimationFrame(() => composer.current?.focus({ preventScroll: true }))
  })
  useEffect(() => {
    if (!pendingQuote) return
    const matches = (workspace?.present && pendingQuote.target === 'global') || (inline && pendingQuote.target === 'inline')
    if (!matches) return
    useChatTarget.setState(state => state.pendingQuote?.id === pendingQuote.id ? { pendingQuote: null } : state)
    applyPendingQuote(pendingQuote.text)
  }, [workspace, inline, pendingQuote])

  const rawChatFindRequest = useChatTarget(state => state.chatFindRequest)
  const findTarget = workspace?.present && !tasksOpen ? 'global' : inline && !inlineHistoryOpen ? 'inline' : undefined
  useEffect(() => {
    if (workspace) {
      const activeId = workspace.present && !tasksOpen ? conversationId : ''
      useChatTarget.setState({ activeGlobalConversationId: activeId })
      return () => {
        if (useChatTarget.getState().activeGlobalConversationId === activeId) {
          useChatTarget.setState({ activeGlobalConversationId: '' })
        }
      }
    }
    if (inline) {
      const activeId = !inlineHistoryOpen ? conversationId : ''
      useChatTarget.setState({ activeInlineConversationId: activeId })
      return () => {
        if (useChatTarget.getState().activeInlineConversationId === activeId) {
          useChatTarget.setState({ activeInlineConversationId: '' })
        }
      }
    }
  }, [workspace, workspace?.present, tasksOpen, inline, inlineHistoryOpen, conversationId])
  const activeFindRequest = rawChatFindRequest?.target === findTarget ? rawChatFindRequest : null
  function manageGroup(group: Group, action: GroupAction) {
    if (action === 'open-folder') {
      openGroupFolder(group)
      return
    }
    if (action === 'edit') setGroupEditor({ id: group.id })
    if (action === 'archive') groupChange.mutate({ group, archive: true })
    if (action === 'remove') {
      groupChange.reset()
      setRemovingGroup(group)
    }
  }
  const openNewConversation = useEffectEvent(newConversation)
  const newConversationRequestId = useChatTarget(state => workspace ? state.newConversationRequestId : 0)
  useEffect(() => {
    if (!workspace?.present || !newConversationRequestId) return
    useChatTarget.setState(state => state.newConversationRequestId === newConversationRequestId ? { newConversationRequestId: 0 } : state)
    openNewConversation()
  }, [workspace, newConversationRequestId])

  const pendingSkill = useChatTarget(state => workspace ? state.pendingSkill : null)
  const applyPendingSkill = useEffectEvent((name: string) => {
    if (selectedSkills.length >= 3 && !selectedSkills.includes(name)) {
      void notify(uiText('chatMsg_skillLimit'))
      return
    }
    setSelectedSkills(current => addChatSkill(current, name))
    requestAnimationFrame(() => composer.current?.focus({ preventScroll: true }))
  })
  useEffect(() => {
    if (!workspace?.present || !pendingSkill) return
    useChatTarget.setState(state => state.pendingSkill?.id === pendingSkill.id ? { pendingSkill: null } : state)
    applyPendingSkill(pendingSkill.name)
  }, [workspace, pendingSkill])

  const pendingPrompt = useChatTarget(state => state.pendingPrompt)
  const submitPendingPrompt = useEffectEvent((text: string, evidence?: string) => {
    choose('')
    if (modelReady && !invalidEffort) {
      send.mutate({ text, newConversation: true, evidence })
    } else {
      if (evidence) setSelection(evidence)
      setDraft(text)
    }
  })
  useEffect(() => {
    if (!pendingPrompt || configuration.isPending || useChatTarget.getState().pendingPrompt?.id !== pendingPrompt.id) return
    if (pendingPrompt.inlineKey ? pendingPrompt.inlineKey !== inlineCtxKey : !workspace?.present) return
    useChatTarget.setState(current => (current.pendingPrompt?.id === pendingPrompt.id ? { pendingPrompt: null } : current))
    submitPendingPrompt(pendingPrompt.text, pendingPrompt.evidence)
  }, [workspace, inlineCtxKey, pendingPrompt, configuration.isPending])
  useEffect(() => {
    if (!inWorkspace) return
    function onKeyDown(event: KeyboardEvent) {
      const modifier = native.isMac() ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey
      if (event.defaultPrevented || event.isComposing || event.repeat || !modifier || !event.shiftKey ||
        event.altKey || event.key.toLowerCase() !== 'n') return
      const { settingsOpen, helpOpen, diagnosticsOpen, paletteOpen } = useWorkspace.getState()
      if (settingsOpen || helpOpen || diagnosticsOpen || paletteOpen ||
        (event.target instanceof Element && event.target.closest('[role=dialog], [role=menu]'))) return
      event.preventDefault()
      openNewConversation()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [inWorkspace])
  function toggleSkill(name: string) {
    setSelectedSkills(current => current.includes(name) ? current.filter(item => item !== name) :
      addChatSkill(current, name))
  }
  const skillCommands: SlashItem[] = (skills.data ?? []).filter(skill => skill.enabled)
    .filter(skill => selectedSkills.length < 3 || selectedSkills.includes(skill.name))
    .map(skill => ({
      key: `skill:${skill.name}`, label: skill.name, icon: 'blocks', graphic: <SkillIcon {...skill} />,
      detail: selectedSkills.includes(skill.name) ? uiText('slash_remove') : skill.description,
      action: 'skill', value: skill.name,
    }))
  const actions: SlashItem[] = [
    { key: 'skills', label: uiText('slash_skills'), icon: 'blocks', detail: uiText('slash_apply'), aliases: ['skill'], page: 'skills' },
    { key: 'new', label: uiText('chatPref_new-chat'), icon: 'plus', detail: uiText('slash_blank'), aliases: ['new-chat'], action: 'new' },
    { key: 'plan', label: uiText('slash_plan'), icon: 'clipboard-check', detail: planMode ? uiText('slash_off') : uiText('slash_planHint'), aliases: ['plan', '计划'], action: 'plan' },
    ...(modelOptions.length ? [{ key: 'model', label: uiText('reply_model'), icon: 'box', page: 'models' } satisfies SlashItem] : []),
    ...(effortLevels.length ? [{ key: 'reasoning', label: uiText('common_effort'), icon: 'brain', detail: selectedEffortLabel,
      aliases: ['effort', '推理'], page: 'effort' } satisfies SlashItem] : []),
    ...(modelReady ? [{ key: 'context', label: uiText('slash_context'), icon: 'gauge', detail: uiText('slash_usage'),
      aliases: ['status', 'compact', '压缩', '整理'], action: 'context' } satisfies SlashItem] : []),
    { key: 'tasks', label: uiText('common_tasks'), icon: 'calendar-days', detail: uiText('slash_schedule'), aliases: ['schedule'], action: 'tasks' },
    { key: 'settings', label: uiText('shell_ai'), icon: 'settings', action: 'settings' },
    ...skillCommands,
  ]
  const defaultEffortOption = { value: ':default', label: uiText('slash_default') }
  const pages: Record<SlashPage, SlashItem[]> = {
    actions,
    skills: [...skillCommands, { key: 'manage-skills', label: uiText('slash_manage'), icon: 'settings', action: 'settings' }],
    models: modelOptions.map(option => ({ key: option.value, label: option.label, aliases: option.keywords, icon: 'box',
      detail: option.value === modelID ? uiText('slash_model') : undefined, action: 'model', value: option.value })),
    effort: modelID ? [defaultEffortOption, ...effortLevels].map(level => ({
      key: level.value, label: level.label, icon: 'brain',
      detail: (reasoningEffort || defaultEffortOption.value) === level.value ? uiText('slash_level') : undefined,
      action: 'effort', value: level.value,
    })) : [],
  }
  const slashItems = slashQuery === undefined ? [] : pages[slashPage].filter(item =>
    [item.key, item.label, item.detail ?? '', ...(item.aliases ?? [])].some(text => text.toLowerCase().includes(slashQuery.toLowerCase())),
  )
  const slashActive = slashItems.find(item => item.key === highlightedSlash) ?? slashItems[0]
  const slashOpen = slashQuery !== undefined && !send.isPending &&
    (slashQuery === '' || slashItems.length > 0 || slashPage !== 'actions')
  const slashLabel = { actions: uiText('slash_title'), skills: uiText('slash_choose'), models: uiText('slash_switch'), effort: uiText('slash_effort') }[slashPage]
  function chooseSlash(item: SlashItem) {
    setHighlightedSlash('')
    if ('page' in item) {
      setSlashPage(item.page)
      setDraft('/')
      return
    }
    setDraft('')
    setSlashPage('actions')
    switch (item.action) {
      case 'new': newConversation(); break
      case 'plan': setPlanMode(current => !current); break
      case 'context': setContextOpen(true); break
      case 'settings': showSettings(item.key === 'manage-skills' ? 'skills' : 'ai'); break
      case 'tasks': openTasks(); break
      case 'skill': toggleSkill(item.value); break
      case 'model': selectModel(item.value); break
      case 'effort':
        if (modelID) setEffortChoices(current => ({ ...current, [modelID]: item.value === defaultEffortOption.value ? '' : item.value }))
        break
    }
  }
  const newConversationShortcut = native.isMac() ? 'Meta+Shift+N' : 'Control+Shift+N'
  const hasInput = Boolean(draft.trim()) || Boolean(selection.trim()) || (rich && attachments.length > 0)
  const steerPending = steer.isPending && steer.variables?.conversationId === conversationId
  const canSend = !slashOpen && !active && hasInput && modelReady && !invalidEffort && !imageBlocked && !send.isPending && !changeApproval.isPending && !steerPending && !history.isPending &&
    !(conversationId && messages.isPending) && (!queue || (Boolean(queue.failure) && !queue.pendingID))
  const canBusySend = Boolean(rich && active && !slashOpen && hasInput && !imageBlocked && !changeApproval.isPending && !steerPending &&
    (busySendMode === 'steer' || (modelReady && !invalidEffort)))
  const isEmptyWorkspace = Boolean(rich && !tasksOpen && !inlineHistoryOpen && (!conversationId || (!messages.isPending && !messages.isError && (messages.data?.length ?? 0) === 0)))
  const hasComposerChips = Boolean(rich && (planMode || selectedSkills.length > 0 || attachments.length > 0 || Boolean(selection.trim())))

  function addAttachments(incoming: ComposerAttachment[]) {
    if (incoming.length === 0) return
    if (incoming.some(item => item.kind === 'image') && !modelSupportsImage) {
      void notify(uiText('attach_unsupported'), uiText('attach_remove'), true)
    }
    setAttachments(current => {
      const next = [...current]
      for (const item of incoming) {
        if (next.length >= 10) break
        if (item.path && next.some(existing => existing.path === item.path)) continue
        next.push(item)
      }
      return next
    })
  }

  async function pickAttachments(kind: 'files' | 'folders') {
    try {
      const items = await api.PickAttachments(kind)
      if (!items?.length) return
      addAttachments(items.map((item, idx) => ({
        id: `${item.path}-${Date.now()}-${idx}`,
        kind: item.kind,
        name: item.name,
        path: item.path,
        mimeType: item.mimeType,
        preview: item.preview,
      })))
    } catch {
      void notify(uiText('attach_pick'), undefined, true)
    }
  }

  async function handleComposerPaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    if (!rich) return
    const items = Array.from(event.clipboardData?.items ?? [])
    const imageFiles = items
      .filter(item => item.kind === 'file' && item.type.startsWith('image/'))
      .map(item => item.getAsFile())
      .filter((file): file is File => Boolean(file))
    const hasPlainText = Boolean(event.clipboardData?.getData('text/plain'))
    if (imageFiles.length > 0) {
      if (!hasPlainText) event.preventDefault()
      const converted: ComposerAttachment[] = []
      for (const file of imageFiles) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(String(reader.result ?? ''))
          reader.onerror = () => reject(new Error('read'))
          reader.readAsDataURL(file)
        }).catch(() => '')
        const comma = dataUrl.indexOf(',')
        if (comma > 0) {
          converted.push({
            id: `paste-img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            kind: 'image',
            name: file.name || uiText('attach_pasted'),
            mimeType: file.type || 'image/png',
            data: dataUrl.slice(comma + 1),
            preview: dataUrl,
          })
        }
      }
      if (converted.length > 0) {
        addAttachments(converted)
        return
      }
    }
    if (!hasPlainText && typeof api.InspectClipboardFiles === 'function') {
      try {
        const nativeFiles = await api.InspectClipboardFiles()
        if (nativeFiles?.length) {
          event.preventDefault()
          addAttachments(nativeFiles.map((item, idx) => ({
            id: `paste-path-${Date.now()}-${idx}`,
            kind: item.kind,
            name: item.name,
            path: item.path,
            mimeType: item.mimeType,
            preview: item.preview,
          })))
        }
      } catch {
        /* 忽略非桌面环境剪贴板查询失败 */
      }
    }
  }

  function submitComposer() {
    if (imageBlocked) {
      void notify(uiText('attach_unsupported'), uiText('attach_remove'), true)
      return
    }
    if (rich && active) {
      if (!canBusySend) return
      const payload = { text: draft.trim(), selection: selection.trim(), attachments: prepareSendAttachments(attachments), skills: selectedSkills }
      if (busySendMode === 'steer') {
        steer.mutate({ conversationId, ...payload, composerDraft: { text: draft, selection, attachments, skills: selectedSkills } })
        return
      }
      enqueueChatMessage(conversationId, {
        id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        ...payload, ...turnOptions, planMode,
      })
      setDraft('')
      setSelection('')
      setAttachments([])
      setSelectedSkills([])
      return
    }
    if (canSend) send.mutate()
  }

  function handleOpenUIAction(event: OpenUIActionPayload) {
    if (event.type === 'OpenArticle') {
      const articleId = typeof event.params?.articleId === 'string' ? event.params.articleId.trim() : ''
      if (!articleId) return
      const navigation = ++openUINavigation.current
      void libraryAPI.article(articleId).then(article => {
        if (navigation !== openUINavigation.current) return
        cacheArticle(cache, article)
        useWorkspace.getState().patch({ selected_article_id: article.id, reader_open: true })
        if (workspace) close()
      }).catch(() => {
        if (navigation === openUINavigation.current) void notify(uiText('chatMsg_article'), undefined, true)
      })
      return
    }
    if (event.type === 'OpenFeed') {
      const feedId = typeof event.params?.feedId === 'string' ? event.params.feedId.trim() : ''
      if (!feedId) return
      openUINavigation.current++
      useWorkspace.getState().selectScope('feed', feedId)
      if (workspace) close()
      return
    }
    if (event.type === 'OpenCategory') {
      const categoryId = typeof event.params?.categoryId === 'string' ? event.params.categoryId.trim() : ''
      if (!categoryId) return
      openUINavigation.current++
      useWorkspace.getState().selectScope('category', categoryId)
      if (workspace) close()
      return
    }
    if (event.type === 'OpenFile') {
      if (isBackupRestoredConversation) {
        void notify(uiText('attach_backup'), uiText('attach_detail'), true)
        return
      }
      const filePath = typeof event.params?.path === 'string' ? event.params.path.trim() : ''
      if (!filePath) return
      if (workspace) {
        openFileLink(filePath)
      } else {
        void notify(uiText('attach_global'), undefined, true)
      }
      return
    }
    if (event.type === 'AddFeed') {
      const rawUrl = typeof event.params?.url === 'string' ? event.params.url : ''
      const safeUrl = safeExternalURL(rawUrl)
      if (!safeUrl) {
        void notify(uiText('chatMsg_feed'), undefined, true)
        return
      }
      const title = typeof event.params?.title === 'string' ? event.params.title.trim() : undefined
      const category = typeof event.params?.category === 'string' ? event.params.category.trim() : undefined
      setAddFeedTarget({ url: safeUrl, title: title || undefined, category: category || undefined })
      return
    }
    if (event.type === 'InstallMCP') {
      const serverId = typeof event.params?.serverId === 'string' ? event.params.serverId.trim() : ''
      const provider = typeof event.params?.provider === 'string' ? event.params.provider.trim() : 'featured'
      if (serverId) {
        setInstallMCPTarget({ provider: provider || 'featured', serverId })
      }
      return
    }
    if (event.type === 'InstallSkill') {
      const source = typeof event.params?.source === 'string' ? event.params.source.trim() : ''
      const skillId = typeof event.params?.skillId === 'string' ? event.params.skillId.trim() : ''
      const name = typeof event.params?.name === 'string' ? event.params.name.trim() : undefined
      if (canInstallMarketSkill(source) && skillId) {
        setInstallSkillTarget({ source, skillId, name })
      }
      return
    }
    if (event.type !== 'continue_conversation') return
    if (!conversationId || isReadOnlyConversation || isScheduledConversation) {
      void notify(uiText('attach_readonly'), undefined, true)
      return
    }
    if (send.isPending || changeApproval.isPending || steerPending) return
    const text = formatOpenUIAssistantMessage(event)
    if (!text) return
    if (active && busySendMode === 'steer') {
      steer.mutate({ conversationId, text, selection: '', attachments: [], fromOpenUI: true })
      return
    }
    if (!modelReady || invalidEffort) {
      void notify(invalidEffort ? uiText('chatError_ChatReasoningUnavailable') : uiText('chatError_ConfigurationError'), undefined, true)
      return
    }
    if (active || queue?.items.length) {
      enqueueChatMessage(conversationId, {
        id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        text,
        selection: '',
        attachments: [],
        ...turnOptions,
        planMode,
        fromOpenUI: true,
      })
      void notify(uiText('queue_added'))
      return
    }
    send.mutate({ text, newConversation: false, fromOpenUI: true })
  }
  function conversationRows(items: Conversation[] | null | undefined) {
    return items?.map(item => {
      const current = !tasksOpen && item.id === conversationId
      return <li key={item.id} className="chat-sidebar-row">
        <ConversationMenu item={item} active={item.id === conversationId && active} busy={send.isPending || manageConversation.isPending}
          onAction={openConversationAction}>
          <Button type="button" data-navigation={item.id} variant={current ? 'secondary' : 'ghost'} className={cn('nav-item', current && 'is-current')}
            aria-description={item.pinned ? uiText('group_pinned') : undefined} aria-current={current ? 'page' : undefined} disabled={send.isPending}
            onClick={() => choose(item.id, item.groupId)}>
            <SimpleTooltip content={item.title} side="right">
              <span className="nav-node-label">{item.title}</span>
            </SimpleTooltip>
            {item.pinned && <Pin className="ml-auto" aria-hidden="true" />}
          </Button>
        </ConversationMenu>
      </li>
    })
  }
  const currentPreviewTarget = previewState?.conversationId === conversationId ? previewState.target : null
  const workspaceRefreshSignal = (messages.data ?? []).reduce((sum, msg) => {
    const completedTools = (msg.details?.work?.tools ?? []).filter(t => t.status === 'completed').length
    return sum + (msg.status === 'complete' ? 1 : 0) + completedTools
  }, 0)

  const effectiveFilesPanelWidth = filesPanelWidthDraft ?? savedFilesPanelWidth
  const showFilesPanel = Boolean(workspace && filesPanelOpen && conversationId && !tasksOpen && !isBackupRestoredConversation)
  const useInlineDrawer = Boolean(inline && inline.panelWidth >= 520)
  const showInlineHistoryView = Boolean(inline && inlineHistoryOpen && !useInlineDrawer)
  // 同步消息区真实滚动条宽度到 CSS 变量，保证常驻滚动条下输入框与消息列左右严格对齐
  useLayoutEffect(() => {
    const host = sessionRef.current
    const el = timeline.current
    if (!host || !el) return
    const sync = () => {
      const inset = Math.max(0, el.offsetWidth - el.clientWidth)
      host.style.setProperty('--chat-scrollbar-inset', `${inset}px`)
    }
    sync()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(sync)
    observer.observe(el)
    return () => observer.disconnect()
  }, [conversationId, messages.data?.length, showInlineHistoryView, tasksOpen])
  const showInlineHistoryDrawer = Boolean(inline && inlineHistoryOpen && useInlineDrawer)

  function inlineHistoryList() {
    const items = history.data ?? []
    return <div className="inline-chat-history-list">
      <div className="inline-chat-history-header">
        <div className="flex items-center gap-1.5 min-w-0">
          {!useInlineDrawer && <Button type="button" variant="ghost" size="icon-xs" aria-label={uiText('history_back')} onClick={() => setInlineHistoryOpen(false)}>
            <ChevronLeft className="size-4" />
          </Button>}
          <span className="truncate text-xs font-medium text-muted-foreground">{uiText('history_linked', { n: items.length.toLocaleString(locale) })}</span>
        </div>
        <Button type="button" variant="ghost" size="xs" disabled={send.isPending} onClick={() => { newConversation(); setInlineHistoryOpen(false) }}>
          <Plus className="size-3.5" />{uiText('history_new')}
        </Button>
      </div>
      <div className="inline-chat-history-body">
        {history.isPending && <p className="px-3 py-4 text-xs text-muted-foreground" role="status">{uiText('history_loading')}</p>}
        {!history.isPending && items.length === 0 && (
          <div className="px-3 py-8 text-center text-xs text-muted-foreground">
            <p>{uiText('history_none')}</p>
            <p className="mt-1 opacity-75">{uiText(inline?.kind === 'article' ? 'history_article' : 'history_category')}</p>
          </div>
        )}
        {items.length > 0 && <ul className="space-y-0.5 p-1.5">
          {items.map(item => {
            const current = item.id === conversationId
            const itemRunning = Boolean(runningConversations[item.id]) || (current && active)
            return <li key={item.id}>
              <ConversationMenu item={item} active={itemRunning} busy={send.isPending || manageConversation.isPending}
                onAction={openConversationAction}>
                <button
                  type="button"
                  className={cn('inline-chat-history-item', current && 'is-current')}
                  aria-current={current ? 'page' : undefined}
                  disabled={send.isPending}
                  onClick={() => choose(item.id, item.groupId)}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-1.5">
                    {itemRunning && <span className="inline-chat-running-dot" aria-label={uiText('history_running')} />}
                    <span className="truncate">{item.title}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1 text-[11px] text-muted-foreground">
                    {item.pinned && <Pin className="size-3" aria-hidden="true" />}
                    {formatMessageTime(item.updatedAt, undefined, locale) && <time className="tabular-nums">{formatMessageTime(item.updatedAt, undefined, locale)}</time>}
                  </div>
                </button>
              </ConversationMenu>
            </li>
          })}
        </ul>}
      </div>
    </div>
  }

  const sessionContent = <div ref={sessionRef} className={cn('chat-session reader-html', inline && 'chat-session-inline')} data-code-theme={theme} data-empty={isEmptyWorkspace ? 'true' : undefined}>
    {workspace?.sidebar && createPortal(
      <motion.aside id={workspace.present ? 'workspace-sidebar' : undefined} className="glass-sidebar chat-sidebar"
        aria-label={uiText('history_nav')} inert={workspace.collapsed || !workspace.present}
        aria-hidden={workspace.collapsed || !workspace.present || undefined} {...chatTransition(workspace.motionMode, workspace.present)}>
        <div className="sidebar-titlebar" />
        <div className="system-nav">
          <SidebarAction label={uiText('chatPref_new-chat')} meaning="add" shortcut={newConversationShortcut} disabled={send.isPending} onClick={newConversation} />
          <Button variant={tasksOpen || Boolean(scheduledContext) ? 'secondary' : 'ghost'} className={cn('nav-item', (tasksOpen || Boolean(scheduledContext)) && 'is-current')}
            aria-current={tasksOpen || Boolean(scheduledContext) ? 'page' : undefined} onClick={openTasks}>
            {(tasksOpen || Boolean(scheduledContext)) && <span className="nav-selected-surface" />}
            <AnimatedGlyph icon={CalendarClock} meaning="calendar-days" />{uiText('common_tasks')}
          </Button>
        </div>
        <div className="sidebar-organize-wrap" data-scrolled={conversationsScrolled}>
        <nav className="sidebar-organize" aria-label={uiText('common_conversation')} onKeyDown={moveSidebarFocus}
          onScroll={event => setConversationsScrolled(event.currentTarget.scrollTop > 0)}>
          <div className="chat-sidebar-row">
            <GroupDisclosure label={uiText('group_list')} open={!closed.groups} controls="chat-groups" onToggle={() => toggle('groups')} />
            <SimpleTooltip content={uiText('group_new')}>
              <Button type="button" variant="ghost" size="icon-sm" aria-label={uiText('group_new')}
                onClick={() => setGroupEditor({})}><Plus aria-hidden="true" /></Button>
            </SimpleTooltip>
          </div>
          <ul id="chat-groups" hidden={closed.groups} inert={closed.groups}>
            {!closed.groups && groupItems.map((group, index) => <li key={group.id}>
              <GroupMenu disabled={groupChange.isPending || send.isPending} onAction={action => manageGroup(group, action)}>
                <div className="chat-sidebar-row">
                  <GroupDisclosure label={group.name} group={group} open={!closed[group.id]} controls={`chat-group-${group.id}`} onToggle={() => toggle(group.id)} />
                  <Button type="button" variant="ghost" size="icon-sm" aria-label={uiText('history_inGroup', { name: group.name })} disabled={send.isPending}
                    onClick={() => choose('', group.id)}><Plus aria-hidden="true" /></Button>
                </div>
              </GroupMenu>
              <ul id={`chat-group-${group.id}`} className="feed-nav chat-group-conversations" hidden={closed[group.id]} inert={closed[group.id]}>
                {!closed[group.id] && conversationRows(groupedLists[index]?.data)}
              </ul>
            </li>)}
          </ul>
          <div className="chat-sidebar-row"><GroupDisclosure label={uiText('common_conversation')} open={!closed.history} controls="chat-history" onToggle={() => toggle('history')} /></div>
          <div id="chat-history" hidden={closed.history} inert={closed.history}>
            {!closed.history && history.isPending && <p role="status">{uiText('history_loading')}</p>}
            {!closed.history && !history.isPending && !history.isError && history.data?.length === 0 && <p className="px-2 py-1.5 text-xs text-muted-foreground">{uiText('history_empty')}</p>}
            <ul className="feed-nav">{!closed.history && conversationRows(history.data)}</ul>
          </div>
        </nav>
        </div>
      </motion.aside>, workspace.sidebar)}
    {workspace?.present && groupEditor && <ConversationGroupDialog groupID={groupEditor.id} onClose={() => setGroupEditor(null)} onSaved={group => {
      setGroupEditor(null)
      if (closed.groups) toggle('groups')
      const { folders, ...item } = group
      cache.setQueryData([...groupKey, group.id], { ...item, folders })
      cache.setQueryData<Group[]>(groupKey, current => groupEditor.id
        ? (current ?? []).map(existing => existing.id === item.id ? item : existing)
        : [item, ...(current ?? [])])
      void cache.invalidateQueries({ queryKey: groupKey, exact: true })
    }} />}
    {workspace?.present && removingGroup && <ConfirmDialog open title={uiText('group_confirm', { name: removingGroup.name })}
      description={uiText('group_keep')} confirmLabel={uiText('group_remove')}
      busy={groupChange.isPending} error={groupChange.isError ? groupActionError(groupChange.error) : undefined}
      onOpenChange={open => { if (!open) setRemovingGroup(null) }}
      onConfirm={() => groupChange.mutate({ group: removingGroup, archive: false })} />}
    {rich && (!workspace || workspace.present) && conversationDialog && (conversationDialog.action === 'rename'
      ? <RenameConversationDialog item={conversationDialog.item} title={conversationTitle} onChange={setConversationTitle}
        busy={manageConversation.isPending} error={manageConversation.isError ? conversationActionError(manageConversation.error) : undefined}
        onClose={closeConversationAction} onConfirm={() => manageConversation.mutate(conversationDialog)} />
      : <ConversationConfirmation item={conversationDialog.item} action={conversationDialog.action}
        busy={manageConversation.isPending} error={manageConversation.isError ? conversationActionError(manageConversation.error) : undefined}
        onClose={closeConversationAction} onConfirm={() => manageConversation.mutate(conversationDialog)} />)}
    {workspace && tasksOpen && <ScheduledTasks collapsed={workspace.collapsed} onBack={() => setTasksOpen(false)} onOpenConversation={openScheduledConversation} />}
    <div ref={chatContent} hidden={tasksOpen} className={tasksOpen ? undefined : 'contents'}>
    {workspace ? <header className="workspace-toolbar chat-header" data-sidebar-collapsed={workspace.collapsed}>
      {scheduledContext && <SemanticButton icon={CornerDownRight} meaning="chevron-left" label={uiText('slash_back')} onClick={openTasks} />}
      <h1>{scheduledContext?.conversation.title ?? activeConversation?.title ?? (conversationId ? uiText('chat') : draftGroup ? (groupItems.find(group => group.id === draftGroup)?.name ?? uiText('chatPref_new-chat')) : uiText('chatPref_new-chat'))}</h1>
      {workspace.collapsed && <SemanticButton icon={CalendarClock} meaning="calendar-days" label={uiText('common_tasks')} onClick={openTasks} />}
      {workspace.collapsed && <SemanticButton icon={Plus} meaning="add" label={uiText('chatPref_new-chat')} aria-keyshortcuts={newConversationShortcut}
        disabled={send.isPending} onClick={newConversation} />}
      <ChatToolbarActions
        pinned={chatToolbarPinned}
        hasConversation={Boolean(conversationId)}
        filesPanelOpen={filesPanelOpen}
        busy={send.isPending || active || manageConversation.isPending}
        onAction={handleToolbarAction}
        onExport={() => setExportChatOpen(true)}
      />
    </header> : inline && <header className="inline-chat-header">
      <div className="flex min-w-0 flex-1 items-center gap-1">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button type="button" variant={inlineHistoryOpen ? 'secondary' : 'ghost'} size="icon-xs"
              aria-label={uiText('common_conversations')} aria-pressed={inlineHistoryOpen}
              onClick={() => setInlineHistoryOpen(open => !open)}>
              <History className="size-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{uiText('common_conversations')}</TooltipContent>
        </Tooltip>
        <h2 className="min-w-0 flex-1 truncate text-[13px] font-semibold" title={activeConversation?.title ?? inline.label}>
          {activeConversation?.title ?? uiText('chatPref_new-chat')}
        </h2>
      </div>
      <div className="flex shrink-0 items-center gap-0.5">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button type="button" variant="ghost" size="icon-xs" aria-label={uiText('history_create')} disabled={send.isPending} onClick={newConversation}>
              <Plus className="size-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{uiText('history_create')}</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button type="button" variant="ghost" size="icon-xs"
              aria-label={inline.mode === 'floating' ? uiText('history_side') : uiText('history_float')}
              onClick={inline.onToggleMode}>
              {inline.mode === 'floating' ? <PanelRight className="size-3.5" /> : <PictureInPicture2 className="size-3.5" />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{inline.mode === 'floating' ? uiText('history_side') : uiText('history_float')}</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button type="button" variant="ghost" size="icon-xs" aria-label={uiText('history_open')}
              onClick={() => inline.onOpenInWorkspace(conversationId || undefined)}>
              <ExternalLink className="size-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{uiText('history_open')}</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button type="button" variant="ghost" size="icon-xs" aria-label={uiText('history_collapse')} onClick={inline.onClose}>
              <X className="size-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{uiText('inbox_collapse')}</TooltipContent>
        </Tooltip>
      </div>
    </header>}
    {showInlineHistoryView ? (
      <div className="inline-chat-history-view">{inlineHistoryList()}</div>
    ) : (
    <>
    <div className="chat-find-host">
      <ReaderFindBar
        open={Boolean(activeFindRequest)}
        request={activeFindRequest}
        containerRef={timeline}
        viewportRef={timeline}
        contentKey={`${conversationId}:${messages.data?.length ?? 0}:${messages.data?.at(-1)?.text?.length ?? 0}`}
        onClose={() => {
          if (activeFindRequest) dismissChatFind(activeFindRequest.id)
          composer.current?.focus({ preventScroll: true })
        }}
      />
    </div>
    <div className="chat-timeline-viewport">
    <div className="chat-timeline"
      ref={timeline} role="region" aria-label={uiText('history_messages')} tabIndex={-1}
      onCopy={event => applyCustomCopyEvent(event.nativeEvent, normalizeCopyFormat(useWorkspace.getState().preferences?.chat_copy_format))}
      onScroll={event => {
      const { scrollHeight, scrollTop, clientHeight } = event.currentTarget
      follow.current = scrollHeight - scrollTop - clientHeight < 32
      setFollowing(follow.current)
    }}>
      {conversationId && messages.isPending && <div className="chat-message space-y-4 py-2" aria-busy="true">
        <Skeleton className="ml-auto h-10 w-2/5 rounded-2xl" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      </div>}
      {messages.isError && (
        <div className="chat-message flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm">
          <span className="text-destructive">{uiText('history_failed')}</span>
          <Button size="sm" variant="outline" onClick={() => void messages.refetch()}>{uiText('history_retry')}</Button>
        </div>
      )}
      {isEmptyWorkspace && <div className="chat-empty-state">
        <AppMark className={inline ? 'size-10' : 'size-14'} />
        <p className={cn('font-medium text-foreground', inline ? 'text-base' : 'text-lg')}>{uiText(greeting)}</p>
      </div>}
      {messages.data?.map(message => <section key={message.id} data-message-id={message.id} className="chat-message group/message" data-role={message.role}>
        {message.role === 'assistant'
          ? <ReplyBody
              message={message}
              markdown={true}
              reveal={(workspace?.motionMode ?? inline?.motionMode) === 'off' ? undefined : message.reveal}
              onProgressShown={scrollToLatestIfFollowing}
              onOpenFile={workspace && !isBackupRestoredConversation ? path => openFilePreview({ path }) : undefined}
              onOpenFileLink={workspace && !isBackupRestoredConversation ? openFileLink : undefined}
              onRevealFile={isBackupRestoredConversation ? undefined : revealWorkspaceFile}
              onOpenExternalFile={isBackupRestoredConversation ? undefined : openExternalWorkspaceFile}
              onSaveFileAs={isBackupRestoredConversation ? undefined : saveWorkspaceFileAs}
              onOpenUIAction={handleOpenUIAction}
              openUISubmitDisabled={isReadOnlyConversation || isScheduledConversation || send.isPending || steerPending}
            />
          : (message.text || message.quoteText || (message.attachments?.length ?? 0) > 0) && (
            <div className="chat-user-stack">
              {message.quoteText && <UserQuotePill text={message.quoteText} />}
              <SkillMarks skills={message.skills} />
              {message.attachments && message.attachments.length > 0 && <div className="chat-user-attachments">
                {message.attachments.map((att, idx) => att.kind === 'image' && att.preview
                  ? <img key={`${att.name}-${idx}`} src={att.preview} alt={att.name} className="chat-user-image" />
                  : <SimpleTooltip key={`${att.path ?? att.name}-${idx}`} content={isBackupRestoredConversation ? uiText('history_file', { name: att.name }) : (att.path || att.name)}>
                      <span className="chat-chip max-w-64 pr-2">
                        {att.kind === 'folder' ? <Folder className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />
                          : att.kind === 'image' ? <ImageIcon className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />
                            : <FileIcon className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />}
                        <span className="truncate">{att.name}</span>
                        {isBackupRestoredConversation && <span className="shrink-0 text-[11px] text-muted-foreground">{uiText('history_excluded')}</span>}
                      </span>
                    </SimpleTooltip>)}
              </div>}
              {message.text && <p className="whitespace-pre-wrap break-words">{message.text}</p>}
              <div className="chat-user-meta">
                {formatMessageTime(message.createdAt, undefined, locale) && <SimpleTooltip content={formatMessageTimeTitle(message.createdAt, locale)}><time className="text-xs tabular-nums text-muted-foreground/80">
                  {formatMessageTime(message.createdAt, undefined, locale)}
                </time></SimpleTooltip>}
                {(message.text || message.quoteText) && <UserCopyButton text={message.text || message.quoteText || ''} />}
              </div>
            </div>
          )}
        {statusLabels[message.status] && <p className={cn('mt-1 text-sm', message.status === 'failed' ? 'text-destructive' : 'text-muted-foreground')}>
          {statusLabels[message.status]}{message.details?.limit
            ? <> · {uiText(message.details.limit.kind === 'model_rounds' ? 'chatMsg_rounds' : 'chatMsg_tools', { n: message.details.limit.value.toLocaleString(locale) })}</>
            : chatErrorLabel(message.errorCode) && ` · ${chatErrorLabel(message.errorCode)}`}
          {rich && message.details?.limit && <Button type="button" size="xs" variant="link"
            onClick={() => showSettings('chat')}>{uiText('chatMsg_settings')}</Button>}
          {message.status === 'failed' && Boolean(message.details?.work?.retryCount) && <> · {uiText('chatMsg_retries', { n: (message.details?.work?.retryCount ?? 0).toLocaleString(locale) })}</>}
        </p>}
        {message.role === 'assistant' && message.status !== 'running' && <ReplyActions message={message} branchDisabled={branch.isPending || send.isPending || isReadOnlyConversation}
          onBranch={() => branch.mutate({ id: conversationId, messageId: message.id })} />}
      </section>)}
    </div>
    </div>
    {workspace && !isEmptyWorkspace && <ChatTimelineRail messages={messages.data} viewport={timeline} />}
    {!following && <Button className="chat-latest" variant="outline" size="icon" aria-label={uiText('history_latest')} onClick={() => {
      timeline.current?.focus({ preventScroll: true })
      follow.current = true
      setFollowing(true)
    }}><ArrowDown /></Button>}
    <div className="chat-composer">
      {queue && <ChatQueueBar
        items={queue.items}
        busySteer={!active || steerPending}
        pendingID={queue.pendingID}
        failedID={queue.failure?.id}
        error={queue.failure?.error ? errorText(queue.failure.error) : undefined}
        retryDisabled={active || !modelReady || invalidEffort || send.isPending}
        onRetry={item => {
          if (item.attachments.some(att => att.kind === 'image') && !modelSupportsImage) {
            void notify(uiText('attach_unsupported'), uiText('attach_retry'), true)
            return
          }
          void sendQueuedChatMessage(cache, conversationId, item.id, turnOptions)
        }}
        onSteer={item => {
          if (item.attachments.some(att => att.kind === 'image') && !modelSupportsImage) {
            void notify(uiText('attach_unsupported'), uiText('attach_steer'), true)
            return
          }
          const claimed = claimQueuedChatMessage(conversationId, item.id)
          if (claimed) steer.mutate({ ...claimed, conversationId, queuedID: item.id })
        }}
        onEdit={(itemId, nextText) => editQueuedChatMessage(conversationId, itemId, nextText)}
        onDelete={itemId => removeQueuedChatMessage(conversationId, itemId)}
      />}
      {isReadOnlyConversation ? (
        <section aria-label={uiText('attach_notice')} className="chat-composer-form flex items-center justify-between gap-3 px-4 py-3 text-xs text-muted-foreground">
          <span>
            {readOnlyReason === 'backup_restored'
              ? uiText('attach_restored')
              : readOnlyReason === 'article_archived'
                ? uiText('attach_archived')
                : uiText('attach_deleted')}
          </span>
          {readOnlyReason === 'article_archived' && (
            <Button type="button" size="xs" variant="outline" onClick={() => useWorkspace.getState().showSettings('archived-articles')}>
              {uiText('attach_view')}
            </Button>
          )}
        </section>
      ) : inlinePlan ? <section aria-label={uiText('chatMsg_plan')} className="chat-composer-form chat-composer-approval flex flex-col gap-3 px-4 py-3">
        {rich && <div className="flex">{approvalSelect}</div>}
        <PlanConfirmPrompt key={inlinePlan.id} pending={inlinePlan}
          onDecision={decision => { if (decision === 'approve' || decision === 'reject') setPlanMode(false) }}
          onStop={() => cancel.mutate(conversationId)} stopping={cancel.isPending} />
      </section> : inlineQuestion ? <section aria-label={uiText('chatMsg_question')} className="chat-composer-form chat-composer-approval flex flex-col gap-3 px-4 py-3">
        {rich && <div className="flex">{approvalSelect}</div>}
        <UserQuestionPrompt key={inlineQuestion.id} pending={inlineQuestion}
          onStop={() => cancel.mutate(conversationId)} stopping={cancel.isPending} />
      </section> : inlineApproval ? <section aria-label={uiText('chatPref_approvals')} className="chat-composer-form chat-composer-approval flex flex-col gap-3 px-4 py-3">
        {rich && <div className="flex">{approvalSelect}</div>}
        <ToolApproval key={inlineApproval.id} action={inlineApproval} inline
          onStop={() => cancel.mutate(conversationId)} stopping={cancel.isPending} />
      </section> : <form className="chat-composer-form" onSubmit={event => {
        event.preventDefault()
        submitComposer()
      }}>
        {slashOpen && <ChatSlashMenu composer={composer} label={slashLabel} active={slashActive} items={slashItems}
          onHighlight={setHighlightedSlash} onChoose={chooseSlash}
          onBack={slashPage !== 'actions' ? () => { setSlashPage('actions'); setHighlightedSlash(''); setDraft('/') } : undefined} />}
        {hasComposerChips && <div className="chat-composer-chips">
          {selection.trim() && <div className="chat-chip max-w-full border-border/80 bg-muted/60">
            <MessageSquareText className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />
            <SimpleTooltip content={selection}><span className="truncate">{selection.replace(/\s+/g, ' ').trim()}</span></SimpleTooltip>
            <Button type="button" size="icon-xs" variant="ghost" className="size-5 rounded-full" aria-label={uiText('chatMsg_unquote')} disabled={send.isPending}
              onClick={() => setSelection('')}><X /></Button>
          </div>}
          {planMode && <div className="chat-chip border-primary/40 bg-primary/10 text-primary">
            <ClipboardList className="size-3 shrink-0" aria-hidden="true" />
            <span>{uiText('slash_plan')}</span>
            <Button type="button" size="icon-xs" variant="ghost" className="size-5 rounded-full" aria-label={uiText('slash_off')} disabled={send.isPending} onClick={() => setPlanMode(false)}><X /></Button>
          </div>}
          {selectedSkills.map(name => <div key={name} className="chat-chip">
            <SkillIcon {...skills.data?.find(skill => skill.name === name)} />
            <span className="truncate">{name}</span>
            <Button type="button" size="icon-xs" variant="ghost" className="size-5 rounded-full" aria-label={uiText('slash_removeName', { name })} disabled={send.isPending} onClick={() => toggleSkill(name)}><X /></Button>
          </div>)}
          {attachments.map(item => <div key={item.id} className={cn('chat-chip max-w-56', item.kind === 'image' && !modelSupportsImage && 'border-destructive/60 text-destructive')}>
            {item.kind === 'image' && item.preview
              ? <img src={item.preview} alt="" className="chat-attachment-thumb" />
              : item.kind === 'folder'
                ? <Folder className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />
                : item.kind === 'image'
                  ? <ImageIcon className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />
                  : <FileIcon className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />}
            <SimpleTooltip content={item.path || item.name}><span className="truncate">{item.name}</span></SimpleTooltip>
            <Button type="button" size="icon-xs" variant="ghost" className="size-5 rounded-full" aria-label={uiText('chatMsg_remove', { name: item.name })} disabled={send.isPending}
              onClick={() => setAttachments(current => current.filter(entry => entry.id !== item.id))}><X /></Button>
          </div>)}
        </div>}
        <Textarea ref={composer} className="chat-input" aria-label={uiText('chatMsg_message')}
          placeholder={active ? (busySendMode === 'steer' ? uiText('queue_guideInput') : uiText('queue_input')) : inline ? uiText('queue_inline') : uiText('queue_message')}
          value={draft}
          onPaste={event => void handleComposerPaste(event)}
          onFocus={() => setComposerFocused(true)}
          onBlur={() => setComposerFocused(false)}
          onChange={event => {
            const next = event.target.value
            setDraft(next)
            setSlashDismissed(false)
            setHighlightedSlash('')
            if (!slashCommand.test(next)) setSlashPage('actions')
          }} maxLength={draftLimit}
          readOnly={send.isPending}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing || event.keyCode === 229) return
            if (slashOpen && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
              event.preventDefault()
              const current = slashActive ? slashItems.indexOf(slashActive) : -1
              const next = current + (event.key === 'ArrowDown' ? 1 : -1)
              if (slashItems.length) setHighlightedSlash(slashItems[(next + slashItems.length) % slashItems.length].key)
              return
            }
            if (slashOpen && (event.key === 'Escape' || event.key === 'Backspace' && slashPage !== 'actions' && draft === '/')) {
              event.preventDefault()
              event.stopPropagation()
              if (slashPage === 'actions') setSlashDismissed(true)
              else {
                setSlashPage('actions')
                setHighlightedSlash('')
                setDraft('/')
              }
              return
            }
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault()
              if (slashOpen) {
                if (slashActive) chooseSlash(slashActive)
              } else {
                submitComposer()
              }
            }
          }} />
        <div className="chat-composer-toolbar">
          <div className="flex min-w-0 items-center gap-1">
            <DropdownMenu>
              <Tooltip>
                <TooltipTrigger asChild>
                  <DropdownMenuTrigger asChild>
                    <Button size="icon-sm" type="button" variant="ghost" aria-label={uiText('attach_add')} disabled={send.isPending}><Plus /></Button>
                  </DropdownMenuTrigger>
                </TooltipTrigger>
                <TooltipContent>{uiText('attach_hint')}</TooltipContent>
              </Tooltip>
              <DropdownMenuContent align="start" side="top">
                <DropdownMenuItem onSelect={() => void pickAttachments('files')}>
                  <FileIcon className="size-4" />{uiText('attach_add')}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => void pickAttachments('folders')}>
                  <Folder className="size-4" />{uiText('group_add')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            {approvalSelect}
          </div>
          <div className="chat-composer-actions">
            {draft.length >= 2400 && <span className={cn('px-1 text-xs tabular-nums', draft.length >= draftLimit ? 'text-destructive' : 'text-muted-foreground')}>
              {draft.length.toLocaleString(locale)} / {draftLimit.toLocaleString(locale)}
            </span>}
            {selectedConfig && modelID && <ChatContext id={conversationId} modelId={modelID} modelRevision={selectedConfig.revision}
              disabled={active || send.isPending} attachments={[]} open={contextOpen} onOpenChange={setContextOpen} />}
            {modelOptions.length ? <ChatModelMenu
              modelOptions={modelOptions}
              selectedModel={selectedModel}
              effortOptions={effortLevels}
              selectedEffort={reasoningEffort}
              selectedEffortLabel={selectedEffortLabel}
              defaultEffortValue={defaultEffortOption.value}
              showProviderInTrigger={showModelProvider}
              showTooltip
              disabled={send.isPending}
              onSelectModel={selectModel}
              onSelectEffort={effort => {
                if (modelID) setEffortChoices(current => ({ ...current, [modelID]: effort === defaultEffortOption.value ? '' : effort }))
              }}
            />
              : configuration.isError ? <Button type="button" size="sm" variant="ghost" onClick={() => void configuration.refetch()}>{uiText('slash_reload')}</Button>
                : configuration.isPending ? <span role="status" className="px-2 text-xs text-muted-foreground">{uiText('slash_loading')}</span>
                  : <Button type="button" size="sm" variant="ghost" onClick={() => showSettings('ai')}>{uiText('reader_configure')}</Button>}
            <AnimatePresence initial={false}>
              {active && (
                <motion.span
                  key="busy-send-btn"
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  transition={{ duration: 0.14, ease: EASE_STANDARD }}
                  className="inline-flex"
                >
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button type="submit" size="icon-sm" variant="secondary" className="rounded-full"
                        aria-label={busySendMode === 'steer' ? uiText('queue_send') : uiText('queue_add')} disabled={!canBusySend}>
                        <MorphingContent stateKey={busySendMode}>
                          {busySendMode === 'steer' ? <CornerDownRight /> : <ArrowUp />}
                        </MorphingContent>
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>{busySendMode === 'steer' ? uiText('queue_next') : uiText('queue_after')}</TooltipContent>
                  </Tooltip>
                </motion.span>
              )}
            </AnimatePresence>
            {active
              ? <Tooltip>
                  <TooltipTrigger asChild>
                    <Button type="button" size="icon-sm" className="rounded-full" aria-label={uiText('common_stop')} disabled={cancel.isPending} onClick={() => cancel.mutate(conversationId)}>
                      <MorphingContent stateKey="stop"><Square className="size-2.5" fill="currentColor" /></MorphingContent>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>{uiText('common_stop')}</TooltipContent>
                </Tooltip>
              : <Tooltip>
                  <TooltipTrigger asChild>
                    <Button type="submit" size="icon-sm" className="rounded-full" aria-label={uiText('share_send')} disabled={!canSend}>
                      <MorphingContent stateKey="send"><ArrowUp /></MorphingContent>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>{uiText('share_send')}</TooltipContent>
                </Tooltip>}
          </div>
        </div>
      </form>}
      {workspace && !conversationId && draftGroup && <div className="chat-group-context" role="group" aria-label={uiText('group_draft')}>
        {selectedGroup && <GroupIcon group={selectedGroup} />}
        <SimpleTooltip content={selectedGroup?.name}><span className="min-w-0 flex-1 truncate">{selectedGroup?.name ?? uiText('group_unavailable')}</span></SimpleTooltip>
        <Button type="button" variant="ghost" size="icon-xs" aria-label={uiText('group_clear')} disabled={send.isPending}
          onClick={() => { setDraftGroup(''); composer.current?.focus({ preventScroll: true }) }}><X /></Button>
      </div>}
      {imageBlocked && <p role="alert">{uiText('chatError_ModelImageUnsupported')}</p>}
      {invalidEffort && !send.isError && <p role="alert">{uiText('chatError_ChatReasoningUnavailable')}</p>}
      {(send.isError || cancel.isError) && <p role="alert">{errorText(send.error ?? cancel.error)}</p>}
    </div>
    </>
    )}
    {showInlineHistoryDrawer && (
      <div className="inline-chat-drawer-backdrop" onClick={() => setInlineHistoryOpen(false)}>
        <div className="inline-chat-drawer" onClick={event => event.stopPropagation()}>
          {inlineHistoryList()}
        </div>
      </div>
    )}
      <ExportDialog
        payload={exportChatOpen && conversationId && (!workspace || workspace.present) ? {
          kind: 'chat',
          title: scheduledContext?.conversation.title ?? activeConversation?.title ?? uiText('palette_chats'),
          messages: messages.data ?? [],
        } : null}
        onClose={() => setExportChatOpen(false)}
      />
    </div>
  </div>

  if (!workspace) return sessionContent

  return (
    <div
      className="relative flex min-h-0 min-w-0 flex-1"
      style={{ '--chat-files-panel-width': `${effectiveFilesPanelWidth}px` } as CSSProperties}
    >
      {sessionContent}
      {showFilesPanel && (
        <>
          <Splitter
            reverse
            label={uiText('attach_resize')}
            value={effectiveFilesPanelWidth}
            min={280}
            max={720}
            onResize={setFilesPanelWidthDraft}
            onCommit={next => {
              patchPreferences({ chat_files_panel_width: next })
              setFilesPanelWidthDraft(null)
            }}
            onCollapse={() => {
              setFilesPanelWidthDraft(null)
              setFilesPanelOpen(false)
            }}
          />
          <ChatWorkspacePanel
            conversationId={conversationId}
            open={showFilesPanel}
            previewTarget={currentPreviewTarget}
            codeTheme={filePreviewCodeTheme}
            refreshSignal={workspaceRefreshSignal}
            onOpenPreview={openFilePreview}
            onClearPreview={() => setPreviewState(null)}
            onClose={() => setFilesPanelOpen(false)}
          />
        </>
      )}
      <AddFeedDialog
        open={workspace.present && Boolean(addFeedTarget)}
        initial={addFeedTarget}
        onOpenChange={open => { if (!open) setAddFeedTarget(null) }}
      />
      <MCPInstallDialog
        target={workspace.present ? installMCPTarget : null}
        onClose={() => setInstallMCPTarget(null)}
      />
      <SkillInstallDialog
        target={workspace.present ? installSkillTarget : null}
        onClose={() => setInstallSkillTarget(null)}
      />
    </div>
  )
}

function UserQuotePill({ text }: { text: string }) {
  const uiText = useUI()
  const preview = text.replace(/\s+/g, ' ').trim()
  if (!preview) return null
  return <HoverCard openDelay={180} closeDelay={120}>
    <HoverCardTrigger asChild>
      <button type="button" className="chat-user-quote-pill" aria-label={uiText('chatMsg_quoteName', { text: preview })}>
        <MessageSquareText className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="truncate">{preview}</span>
      </button>
    </HoverCardTrigger>
    <HoverCardContent align="end" side="top" className="w-80 max-w-[min(85vw,380px)] p-3">
      <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <MessageSquareText className="size-3.5" aria-hidden="true" />
        <span>{uiText('chatMsg_quote')}</span>
      </div>
      <p className="max-h-60 overflow-y-auto whitespace-pre-wrap break-words text-xs leading-relaxed text-foreground">{text}</p>
    </HoverCardContent>
  </HoverCard>
}

function UserCopyButton({ text }: { text: string }) {
  const uiText = useUI()
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 1600)
    return () => window.clearTimeout(timer)
  }, [copied])
  async function copy() {
    try {
      await native.copy(text)
      setCopied(true)
      void notify(uiText('chatMsg_copied'))
    } catch {
      void notify(uiText('chatMsg_copyFail'), undefined, true)
    }
  }
  return <Tooltip>
    <TooltipTrigger asChild>
      <Button type="button" variant="ghost" size="icon-xs" className="chat-user-copy" aria-label={uiText('chatMsg_copy')} onClick={() => void copy()}>
        {copied ? <Check /> : <Copy />}
      </Button>
    </TooltipTrigger>
    <TooltipContent>{copied ? uiText('reader_copied') : uiText('menu_copy')}</TooltipContent>
  </Tooltip>
}
