import { useLocale, useUI } from '@/i18n'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { TabsTrigger } from '@/components/ui/tabs'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatedGlyph } from '@/components/animated-glyph'
import type { IconMeaning } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { FieldError } from '@/components/ui/field'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group'
import { builtinToolCategories, getToolMeta } from '@/features/chat/tool-meta'
import type { BuiltinToolCategory } from '@/features/chat/tool-meta'
import { ConfirmDialog, SettingCard, SettingEmpty, SettingRow, SettingSection, StatusBadge } from './settings-primitives'
import { DefaultShellSetting } from './DefaultShellSetting'
import * as api from '../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/api'
import type { ToolPermission, ToolPermissionChange } from '../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/models'

export const toolPermissionsKey = ['ai-platform', 'tool-permissions'] as const

type SourceFilter = 'all' | 'builtin' | 'external'
type StatusFilter = 'all' | 'customized'
type PermissionValue = 'default' | 'bypass' | 'ask' | 'deny'

type ToolEntry = {
  tool: ToolPermission
  isExternal: boolean
  displayName: string
  icon: IconMeaning
  category: BuiltinToolCategory
  searchText: string
}

type ToolGroup = {
  id: string
  title: string
  icon: IconMeaning
  isExternal: boolean
  entries: ToolEntry[]
  customizedCount: number
  availableCount: number
}

const categoryOrder = new Map<BuiltinToolCategory, number>(
  builtinToolCategories.map((item, index) => [item.id, index]),
)
const categoryInfo = new Map(builtinToolCategories.map(item => [item.id, item]))

function buildGroups(t: ReturnType<typeof useUI>, items: readonly ToolPermission[], query: string, source: SourceFilter, status: StatusFilter) {
  const term = query.trim().toLowerCase()
  const groupMap = new Map<string, ToolGroup>()

  for (const tool of items) {
    const isExternal = Boolean(tool.connection)
    if (source === 'builtin' && isExternal) continue
    if (source === 'external' && !isExternal) continue
    if (status === 'customized' && !tool.mode) continue

    const meta = getToolMeta(tool.name, t)
    const displayName = isExternal ? tool.name : meta.label
    const category: BuiltinToolCategory = meta.category ?? 'app'
    const searchText = [displayName, tool.name, tool.connection ?? '', tool.description ?? ''].join(' ').toLowerCase()
    if (term && !searchText.includes(term)) continue

    const groupId = isExternal ? `external:${tool.connection}` : `builtin:${category}`
    let group = groupMap.get(groupId)
    if (!group) {
      const cat = categoryInfo.get(category)
      group = {
        id: groupId,
        title: isExternal ? (tool.connection ?? t('toolCategory_external')) : t(cat?.labelKey ?? 'toolCategory_app'),
        icon: isExternal ? 'webhook' : (cat?.icon ?? 'sliders-horizontal'),
        isExternal,
        entries: [],
        customizedCount: 0,
        availableCount: 0,
      }
      groupMap.set(groupId, group)
    }
    group.entries.push({
      tool,
      isExternal,
      displayName,
      icon: isExternal ? 'wrench' : meta.icon,
      category,
      searchText,
    })
    if (tool.mode) group.customizedCount += 1
    if (tool.available) group.availableCount += 1
  }

  const builtin: ToolGroup[] = []
  const external: ToolGroup[] = []
  for (const group of groupMap.values()) {
    if (group.isExternal) external.push(group)
    else builtin.push(group)
  }
  builtin.sort((a, b) => {
    const aCat = a.id.replace('builtin:', '') as BuiltinToolCategory
    const bCat = b.id.replace('builtin:', '') as BuiltinToolCategory
    return (categoryOrder.get(aCat) ?? 99) - (categoryOrder.get(bCat) ?? 99)
  })
  external.sort((a, b) => a.title.localeCompare(b.title))
  return { builtin, external }
}

function ToolGroupCard({
  group,
  expanded,
  pendingIds,
  onToggle,
  onChangeOne,
  onChangeGroup,
}: {
  group: ToolGroup
  expanded: boolean
  pendingIds: ReadonlySet<string>
  onToggle: () => void
  onChangeOne: (id: string, mode: PermissionValue) => void
  onChangeGroup: (group: ToolGroup, mode: PermissionValue) => void
}) {
  const uiText = useUI()
  const locale = useLocale()
  const permissionSegments: readonly { value: PermissionValue; label: string }[] = [
    { value: 'default', label: uiText('look_default') },
    { value: 'bypass', label: uiText('permission_allow') },
    { value: 'ask', label: uiText('permission_ask') },
    { value: 'deny', label: uiText('approval_deny') },
  ]
  const groupPending = group.entries.some(entry => pendingIds.has(entry.tool.id))
  const allDisconnected = group.availableCount === 0

  return (
    <div className="divide-y divide-border">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={onToggle}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-md py-0.5 text-left transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="inline-flex shrink-0 text-muted-foreground transition-transform duration-150" style={{ rotate: expanded ? '90deg' : undefined }}>
            <AnimatedGlyph meaning="chevron-right" className="size-3.5 [&_svg]:size-3.5" />
          </span>
          <AnimatedGlyph meaning={group.icon} className="size-3.5 shrink-0 text-muted-foreground [&_svg]:size-3.5" />
          <span className="truncate text-[13px] font-medium">{group.title}</span>
          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{uiText('permission_count', { n: group.entries.length.toLocaleString(locale) })}</span>
          {group.customizedCount > 0 && (
            <StatusBadge tone="active">{uiText('permission_changed', { n: group.customizedCount.toLocaleString(locale) })}</StatusBadge>
          )}
          {allDisconnected && (
            <StatusBadge tone="muted">{uiText('permission_offline')}</StatusBadge>
          )}
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              size="xs"
              variant="ghost"
              disabled={groupPending || (allDisconnected && group.customizedCount === 0)}
              aria-label={uiText('permission_batchGroup', { name: group.title })}
            >
              {uiText('permission_batch')}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              disabled={allDisconnected}
              onSelect={() => onChangeGroup(group, 'bypass')}
            >
              <AnimatedGlyph meaning="key" />
              {uiText('permission_allAllow')}
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={allDisconnected}
              onSelect={() => onChangeGroup(group, 'ask')}
            >
              <AnimatedGlyph meaning="clipboard-check" />
              {uiText('permission_allAsk')}
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={allDisconnected}
              onSelect={() => onChangeGroup(group, 'deny')}
            >
              <AnimatedGlyph meaning="x" />
              {uiText('permission_allDeny')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              disabled={group.customizedCount === 0}
              onSelect={() => onChangeGroup(group, 'default')}
            >
              <AnimatedGlyph meaning="undo" />
              {uiText('permission_allDefault')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {expanded && (
        <ul className="divide-y divide-border bg-background/40">
          {group.entries.map(({ tool, displayName, icon }) => {
            const value: PermissionValue = (tool.mode as PermissionValue) || 'default'
            const rowPending = pendingIds.has(tool.id)
            const tooltip = [tool.name !== displayName ? tool.name : '', tool.description ?? ''].filter(Boolean).join('\n')
            return (
              <li
                key={tool.id}
                className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3.5 py-2 pl-9"
              >
                <SimpleTooltip content={tooltip || undefined} className="whitespace-pre-line">
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <AnimatedGlyph meaning={icon} className="size-4 shrink-0 text-muted-foreground [&_svg]:size-4" />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="truncate text-[13px] font-medium leading-snug">{displayName}</span>
                        {!tool.available && <StatusBadge tone="muted">{uiText('files_unavailable')}</StatusBadge>}
                        {tool.available && !tool.mode && tool.requiresApproval && (
                          <StatusBadge tone="muted">{uiText('permission_required')}</StatusBadge>
                        )}
                      </div>
                      {tool.description && (
                        <p className="truncate text-xs leading-snug text-muted-foreground">{tool.description}</p>
                      )}
                    </div>
                  </div>
                </SimpleTooltip>

                <ChoiceTabs
                  aria-label={uiText('permission_call', { name: displayName })}
                  value={value}
                  disabled={rowPending}
                  onValueChange={next => {
                    if (next === 'default' || next === 'bypass' || next === 'ask' || next === 'deny') {
                      if (next !== value) onChangeOne(tool.id, next)
                    }
                  }}
                >
                  {permissionSegments.map(segment => (
                    <SimpleTooltip
                      key={segment.value}
                      content={
                        segment.value === 'default'
                          ? (tool.requiresApproval ? uiText('permission_defaultAsk') : uiText('permission_defaultAllow'))
                          : undefined
                      }
                    >
                      <TabsTrigger
                        value={segment.value}
                        disabled={rowPending || (segment.value !== 'default' && !tool.available) || (tool.id === 'builtin:shell' && segment.value === 'bypass')}
                      >
                        {segment.label}
                      </TabsTrigger>
                    </SimpleTooltip>
                  ))}
                </ChoiceTabs>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export function ToolPermissionsSettings() {
  const uiText = useUI()
  const locale = useLocale()
  const cache = useQueryClient()
  const permissions = useQuery({ queryKey: toolPermissionsKey, queryFn: api.ToolPermissions, retry: false })
  const [query, setQuery] = useState('')
  const [source, setSource] = useState<SourceFilter>('all')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => new Set())
  const [pendingIds, setPendingIds] = useState<Set<string>>(() => new Set())
  const [confirmResetAll, setConfirmResetAll] = useState(false)
  const [failed, setSaveError] = useState(false)
  const saveError = failed ? uiText('permission_save') : ''

  const items = useMemo(() => permissions.data ?? [], [permissions.data])
  const hasExternal = useMemo(() => items.some(tool => Boolean(tool.connection)), [items])
  const customizedItems = useMemo(() => items.filter(tool => Boolean(tool.mode)), [items])
  const activeSource: SourceFilter = hasExternal ? source : 'all'
  const autoExpand = Boolean(query.trim()) || status === 'customized'

  const { builtin, external } = useMemo(
    () => buildGroups(uiText, items, query, activeSource, status),
    [uiText, items, query, activeSource, status],
  )
  const hasVisibleGroups = builtin.length > 0 || external.length > 0

  const batchSave = useMutation({
    mutationFn: async (changes: ToolPermissionChange[]) => {
      if (changes.length === 1) {
        await api.SaveToolPermission(changes[0].id, changes[0].mode)
      } else {
        await api.SaveToolPermissions(changes)
      }
    },
    onMutate: async changes => {
      setSaveError(false)
      const ids = changes.map(item => item.id)
      setPendingIds(current => {
        const next = new Set(current)
        for (const id of ids) next.add(id)
        return next
      })
      await cache.cancelQueries({ queryKey: toolPermissionsKey })
      const modeByID = new Map(changes.map(item => [item.id, item.mode]))
      cache.setQueryData<ToolPermission[] | null>(toolPermissionsKey, current => {
        if (!current) return current
        return current
          .map(tool => (modeByID.has(tool.id) ? { ...tool, mode: modeByID.get(tool.id)! } : tool))
          .filter(tool => tool.available || Boolean(tool.mode))
      })
      return { ids }
    },
    onError: () => {
      setSaveError(true)
      void cache.invalidateQueries({ queryKey: toolPermissionsKey })
    },
    onSettled: (_data, _error, _variables, context) => {
      if (context?.ids) {
        setPendingIds(current => {
          const next = new Set(current)
          for (const id of context.ids) next.delete(id)
          return next
        })
      }
      void cache.invalidateQueries({ queryKey: toolPermissionsKey })
    },
  })

  function toggleGroup(id: string) {
    setExpandedGroups(current => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function handleChangeOne(id: string, mode: PermissionValue) {
    batchSave.mutate([{ id, mode: mode === 'default' ? '' : mode }])
  }

  function handleChangeGroup(group: ToolGroup, mode: PermissionValue) {
    const wireMode = mode === 'default' ? '' : mode
    const changes: ToolPermissionChange[] = []
    for (const { tool } of group.entries) {
      if (wireMode === '') {
        if (tool.mode) changes.push({ id: tool.id, mode: '' })
      } else if (tool.available && tool.mode !== wireMode && !(tool.id === 'builtin:shell' && wireMode === 'bypass')) {
        changes.push({ id: tool.id, mode: wireMode })
      }
    }
    if (changes.length > 0) batchSave.mutate(changes)
  }

  function handleResetAll() {
    const changes = customizedItems.map(tool => ({ id: tool.id, mode: '' }))
    if (changes.length === 0) {
      setConfirmResetAll(false)
      return
    }
    batchSave.mutate(changes, {
      onSuccess: () => setConfirmResetAll(false),
    })
  }

  function renderSection(title: string, groups: ToolGroup[]) {
    if (groups.length === 0) return null
    return (
      <SettingSection title={title}>
        <SettingCard>
          {groups.map(group => (
            <ToolGroupCard
              key={group.id}
              group={group}
              expanded={autoExpand || expandedGroups.has(group.id)}
              pendingIds={pendingIds}
              onToggle={() => toggleGroup(group.id)}
              onChangeOne={handleChangeOne}
              onChangeGroup={handleChangeGroup}
            />
          ))}
        </SettingCard>
      </SettingSection>
    )
  }

  return (
    <div className="space-y-5">
      <DefaultShellSetting />
      {permissions.isError ? (
        <SettingSection
          title={uiText('permission_title')}
          actions={<Button size="sm" variant="outline" onClick={() => void permissions.refetch()}>{uiText('reader_retry')}</Button>}
        >
          <SettingCard>
            <SettingRow><FieldError>{uiText('permission_load')}</FieldError></SettingRow>
          </SettingCard>
        </SettingSection>
      ) : (
        <>
          <div className="space-y-3">
            <InputGroup data-animated-trigger>
              <InputGroupAddon>
                <AnimatedGlyph meaning="search" className="size-3.5 [&_svg]:size-3.5" />
              </InputGroupAddon>
              <InputGroupInput
                aria-label={uiText('permission_filter')}
                placeholder={uiText('permission_search')}
                value={query}
                onChange={event => setQuery(event.target.value)}
              />
              {query && (
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    size="icon-xs"
                    aria-label={uiText('permission_clear')}
                    onClick={() => setQuery('')}
                  >
                    <AnimatedGlyph meaning="x" className="size-3.5 [&_svg]:size-3.5" />
                  </InputGroupButton>
                </InputGroupAddon>
              )}
            </InputGroup>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {hasExternal && (
                  <ChoiceTabs
                    aria-label={uiText('permission_source')}
                    value={activeSource}
                    onValueChange={next => {
                      if (next === 'all' || next === 'builtin' || next === 'external') setSource(next)
                    }}
                  >
                    <TabsTrigger value="all">{uiText('nav_shortAll')}</TabsTrigger>
                    <TabsTrigger value="builtin">{uiText('common_builtin')}</TabsTrigger>
                    <TabsTrigger value="external">{uiText('permission_external')}</TabsTrigger>
                  </ChoiceTabs>
                )}

                <ChoiceTabs
                  aria-label={uiText('permission_status')}
                  value={status}
                  onValueChange={next => {
                    if (next === 'all' || next === 'customized') setStatus(next)
                  }}
                >
                  <TabsTrigger value="all">{uiText('nav_shortAll')}</TabsTrigger>
                  <TabsTrigger value="customized">
                    {uiText('permission_custom')}{customizedItems.length > 0 ? ` ${customizedItems.length.toLocaleString(locale)}` : ''}
                  </TabsTrigger>
                </ChoiceTabs>
              </div>

              {customizedItems.length > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="tab-row-action"
                  disabled={batchSave.isPending}
                  onClick={() => setConfirmResetAll(true)}
                >
                  <AnimatedGlyph meaning="undo" />
                  {uiText('permission_reset')}
                </Button>
              )}
            </div>
          </div>

          {saveError && <FieldError>{saveError}</FieldError>}

          {permissions.isPending ? (
            <SettingCard>
              <SettingRow><span role="status" className="text-[13px] text-muted-foreground">{uiText('permission_loading')}</span></SettingRow>
            </SettingCard>
          ) : !hasVisibleGroups ? (
            <SettingCard>
              <SettingEmpty
                icon={<AnimatedGlyph meaning="sliders-horizontal" />}
                title={
                  query.trim()
                    ? uiText('permission_noMatch')
                    : status === 'customized'
                      ? uiText('permission_noRules')
                      : uiText('permission_empty')
                }
              />
            </SettingCard>
          ) : (
            <div className="space-y-5">
              {renderSection(uiText('permission_builtins'), builtin)}
              {renderSection(uiText('permission_mcp'), external)}
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={confirmResetAll}
        title={uiText('permission_confirm')}
        description={uiText('permission_warning', { n: customizedItems.length.toLocaleString(locale) })}
        confirmLabel={uiText('permission_restore')}
        busy={batchSave.isPending}
        error={confirmResetAll && saveError ? saveError : undefined}
        onOpenChange={open => { if (!open) setConfirmResetAll(false) }}
        onConfirm={handleResetAll}
      />
    </div>
  )
}
