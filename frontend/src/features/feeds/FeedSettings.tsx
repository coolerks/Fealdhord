import { RefreshIconsBanner, RefreshIconsButton, useIconRefresh } from './RefreshIconsButton'
import { useLocale, useUI } from '@/i18n'
import { TrackingFields } from '../categories/TrackingFields'
import { newTracking, useTracking } from '../categories/tracking'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { TabsTrigger } from '@/components/ui/tabs'
import { useId, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { GripVertical } from 'lucide-react'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { parseFeedBuiltinIcon } from '@/components/custom-icon'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { Switch } from '@/components/ui/switch'
import { useNavigation } from '@/features/categories/use-navigation'
import { ConfirmDialog, SettingCard, SettingEmpty, SettingRow, SettingSection, StatusBadge } from '@/features/settings/settings-primitives'
import { invalidateRSS, startRefresh } from '@/lib/refresh'
import { feedsQueryKey, rssAPI } from '@/lib/rss-api'
import type { Candidate, Feed, UpdateRequest } from '@/lib/rss-api'
import { useRefresh } from '@/stores/refresh'
import { useWorkspace } from '@/stores/workspace'
import { FeedIcon, FeedIconField } from './FeedIcon'
import {
  FeedAutoTranslateModeField,
  FeedCategoriesField,
  FeedReaderOpenModeField,
  normalizeFeedAutoTranslateMode,
  normalizeFeedReaderOpenMode,
  type FeedAutoTranslateMode,
  type FeedReaderOpenMode,
} from './AddFeedDialog'

function FeedAutoReadField({ mode, days, basis, skipFavorites, onChange, disabled }: {
  mode: 'global' | 'off' | 'custom'
  days: number
  basis: 'fetched_at' | 'sort_at'
  skipFavorites: boolean
  onChange: (patch: { auto_read_mode?: string; auto_read_days?: number; auto_read_basis?: string; auto_read_skip_favorites?: boolean }) => void
  disabled: boolean
}) {
  const uiText = useUI()
  const labelID = useId()
  return (
    <div className="space-y-2.5">
      <Field>
        <FieldLabel id={labelID}>{uiText('prefs_auto')}</FieldLabel>
        <ChoiceTabs
          aria-labelledby={labelID}
          disabled={disabled}
          value={mode}
          onValueChange={next => {
            if (next === 'global' || next === 'off' || next === 'custom') {
              onChange({ auto_read_mode: next, auto_read_days: next === 'custom' ? (days || 7) : days })
            }
          }}
        >
          <TabsTrigger value="global"><AnimatedGlyph meaning="settings" />{uiText('common_inherit')}</TabsTrigger>
          <TabsTrigger value="off"><AnimatedGlyph meaning="x" />{uiText('common_close')}</TabsTrigger>
          <TabsTrigger value="custom"><AnimatedGlyph meaning="clock" />{uiText('common_custom')}</TabsTrigger>
        </ChoiceTabs>
      </Field>
      {mode === 'custom' && (
        <div className="space-y-2.5 rounded-lg border border-border/80 bg-muted/25 p-3">
          <div className="grid gap-2.5 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="feed-auto-read-days">{uiText('feed_days')}</FieldLabel>
              <Input
                id="feed-auto-read-days"
                type="number"
                min={1}
                max={3650}
                disabled={disabled}
                value={days}
                onChange={event => {
                  const n = Math.floor(Number(event.target.value))
                  if (Number.isFinite(n) && n >= 1 && n <= 3650) onChange({ auto_read_days: n })
                }}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="feed-auto-read-basis">{uiText('common_basis')}</FieldLabel>
              <SearchableSelect
                id="feed-auto-read-basis"
                label={uiText('common_basis')}
                className="w-full"
                disabled={disabled}
                value={basis}
                options={[
                  { value: 'fetched_at', label: uiText('feed_fetched') },
                  { value: 'sort_at', label: uiText('prefs_published') },
                ]}
                onValueChange={value => {
                  if (value === 'fetched_at' || value === 'sort_at') onChange({ auto_read_basis: value })
                }}
              />
            </Field>
          </div>
          <Field orientation="horizontal">
            <FieldLabel htmlFor="feed-auto-read-skip-fav" className="font-normal">{uiText('prefs_skip')}</FieldLabel>
            <Switch id="feed-auto-read-skip-fav" checked={skipFavorites} disabled={disabled}
              onCheckedChange={checked => onChange({ auto_read_skip_favorites: checked })} />
          </Field>
        </div>
      )}
    </div>
  )
}

export function FeedSettings() {
  const locale = useLocale()
  const uiText = useUI()
  const client = useQueryClient()
  const navigation = useNavigation()
  const editController = useRef<AbortController | null>(null)
  const [initialCategories, setInitialCategories] = useState<string[]>([])
  const query = useQuery({ queryKey: feedsQueryKey, queryFn: rssAPI.list, retry: false })
  const [url, setURL] = useState('')
  const [title, setTitle] = useState('')
  const [ids, setIDs] = useState<string[]>([])
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [selected, setSelected] = useState('')
  const [archived, setArchived] = useState(false)
  const [filter, setFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'error'>('all')
  const [removing, setRemoving] = useState<Feed | null>(null)
  const [useDefaultIcon, setUseDefaultIcon] = useState(false)
  const [selectedIcon, setSelectedIcon] = useState('')
  const [selectedIconColor, setSelectedIconColor] = useState('')
  const [customIconURL, setCustomIconURL] = useState<string>()
  const [readerOpenMode, setReaderOpenMode] = useState<FeedReaderOpenMode>('global')
  const [autoTranslateMode, setAutoTranslateMode] = useState<FeedAutoTranslateMode>('global')
  const [tracking, setTracking] = useState(newTracking)
  const [editing, setEditing] = useState<UpdateRequest | null>(null)
  const [refreshedSiteIcon, setRefreshedSiteIcon] = useState<string | undefined>()
  const [refreshingSiteIcon, setRefreshingSiteIcon] = useState(false)
  const [siteIconNote, setSiteIconNote] = useState<string | undefined>()
  const siteIconController = useRef<AbortController | null>(null)
  const [dragFeedId, setDragFeedId] = useState<string | null>(null)
  const [dropFeed, setDropFeed] = useState<{ id: string; position: 'before' | 'after' } | null>(null)
  const iconRefresh = useIconRefresh()
  const prefs = useWorkspace(state => state.preferences)!
  const originalFeed = query.data?.items?.find(feed => feed.id === editing?.id)
  const editURLChanged = Boolean(editing && originalFeed && editing.url !== originalFeed.url)
  const storedIcon = originalFeed?.custom_icon_url || parseFeedBuiltinIcon(originalFeed?.icon_data) ? undefined : originalFeed?.icon_data
  const previewURL = editing ? (!editURLChanged && !storedIcon ? editing.url : '') : selected
  const allowIcons = prefs.remote_images !== 'never'
  const iconQuery = useQuery({
    queryKey: ['rss', 'favicon', previewURL],
    queryFn: ({ signal }) => rssAPI.previewIcon(previewURL, signal),
    enabled: allowIcons && Boolean(previewURL),
    staleTime: 5 * 60 * 1000,
    retry: false,
  })
  const previewIcon = allowIcons ? iconQuery.data : undefined
  const refreshPending = useRefresh(state => state.pending)
  const action = useMutation({ mutationFn: async (run: () => Promise<unknown>) => run(), onSuccess: () => invalidateRSS(client) })
  const discovery = useMutation({
    mutationFn: rssAPI.discover,
    onSuccess: items => {
      setCandidates(items)
      setSelected(items.length === 1 ? items[0].url : '')
      setTitle(items.length === 1 ? items[0].title : '')
    },
  })
  const busy = action.isPending || discovery.isPending
  const categories = query.data?.categories ?? []
  const allItems = useMemo(() => query.data?.items ?? [], [query.data?.items])
  const hasErrors = useMemo(() => allItems.some(feed => !feed.archived && Boolean(feed.last_error)), [allItems])
  const visibleFeeds = useMemo(() => {
    const term = filter.trim().toLowerCase()
    return allItems.filter(feed => {
      if (!archived && feed.archived) return false
      if (statusFilter === 'error' && !feed.last_error) return false
      if (!term) return true
      return feed.title.toLowerCase().includes(term) || feed.url.toLowerCase().includes(term)
    })
  }, [allItems, archived, statusFilter, filter])

  function selectCandidate(value: string) {
    setCustomIconURL(undefined)
    setUseDefaultIcon(false)
    setSelected(value)
    setTitle(candidates.find(item => item.url === value)?.title ?? '')
  }

  function discover() {
    setCustomIconURL(undefined)
    setUseDefaultIcon(false)
    setReaderOpenMode('global')
    setCandidates([])
    setSelected('')
    action.reset()
    discovery.mutate(url.trim())
  }

  function closeEditDialog() {
    siteIconController.current?.abort()
    siteIconController.current = null
    setRefreshingSiteIcon(false)
    setRefreshedSiteIcon(undefined)
    setSiteIconNote(undefined)
    setEditing(null)
  }

  async function refetchEditingSiteIcon() {
    if (!editing || !allowIcons || refreshingSiteIcon) return
    siteIconController.current?.abort()
    const controller = new AbortController()
    siteIconController.current = controller
    setRefreshingSiteIcon(true)
    setSiteIconNote(undefined)
    try {
      const icon = await rssAPI.previewIcon(editing.url, controller.signal)
      if (controller.signal.aborted) return
      if (icon) {
        setRefreshedSiteIcon(icon)
        setEditing(curr => curr ? {
          ...curr,
          refresh_site_icon: true,
          use_default_icon: false,
          custom_icon_url: undefined,
          icon: '',
          icon_color: '',
        } : null)
        setSiteIconNote(uiText('feed_refetchIconSuccess'))
      } else {
        setSiteIconNote(uiText('feed_refetchIconEmpty'))
      }
    } catch {
      if (!controller.signal.aborted) setSiteIconNote(uiText('feed_refetchIconEmpty'))
    } finally {
      if (siteIconController.current === controller) {
        siteIconController.current = null
        setRefreshingSiteIcon(false)
      }
    }
  }

  return <div className="space-y-6">
    <SettingSection title={uiText('common_subscribe')}>
      <SettingCard>
        <form
          className="flex flex-wrap items-end gap-2 p-3.5"
          onSubmit={event => { event.preventDefault(); discover() }}
        >
          <Field className="min-w-0 flex-1">
            <FieldLabel htmlFor="feed-url">{uiText('feed_address')}</FieldLabel>
            <Input
              id="feed-url"
              type="url"
              required
              maxLength={4096}
              disabled={busy}
              placeholder="https://example.com/feed.xml"
              value={url}
              onChange={event => {
                setURL(event.target.value)
                setCandidates([])
                setSelected('')
                discovery.reset()
              }}
            />
          </Field>
          <Button type="submit" disabled={busy || !url.trim()}>
            <AnimatedGlyph meaning="search" />
            {discovery.isPending ? uiText('feed_finding') : uiText('feed_find')}
          </Button>
        </form>
        {discovery.error && <div className="px-3.5 py-2.5"><FieldError>{discovery.error.message}</FieldError></div>}
        {discovery.isSuccess && !candidates.length && (
          <p role="status" className="px-3.5 py-2.5 text-[13px] text-muted-foreground">{uiText('feed_notFound')}</p>
        )}
        {candidates.length > 0 && (
          <form
            className="space-y-4 bg-muted/20 p-3.5"
            onSubmit={event => {
              event.preventDefault()
              if (!selected) return
              action.mutate(async () => {
                await rssAPI.add({
                  url: selected,
                  title,
                  category_ids: ids,
                  reader_open_mode: readerOpenMode,
                  ...(autoTranslateMode !== 'global' ? { auto_translate_mode: autoTranslateMode } : {}),
                  ...(allowIcons && customIconURL ? { custom_icon_url: customIconURL } : (selectedIcon || selectedIconColor) ? { icon: selectedIcon || 'radio-tower', icon_color: selectedIconColor, use_default_icon: true } : useDefaultIcon ? { use_default_icon: true } : {}),
                })
                setURL('')
                setCandidates([])
                setSelected('')
                setTitle('')
                setIDs([])
                setSelectedIcon('')
                setSelectedIconColor('')
                setReaderOpenMode('global')
                setAutoTranslateMode('global')
              })
            }}
          >
            <Field>
              <FieldLabel id="feed-candidates-label">{uiText('feed_choose')}</FieldLabel>
              <ChoiceTabs
                orientation="vertical"
                className="flex w-full flex-col items-stretch gap-1.5"
                aria-labelledby="feed-candidates-label"
                value={selected}
                disabled={busy}
                onValueChange={selectCandidate}
              >
                {candidates.map(item => (
                  <TabsTrigger key={item.url} value={item.url} className="feed-candidate h-auto w-full justify-start px-3 py-2"
                    onMouseDown={event => {
                      if (event.button !== 0 || event.ctrlKey || selected !== item.url) return
                      event.preventDefault()
                      selectCandidate('')
                    }}
                    onKeyDown={event => {
                      if ((event.key !== 'Enter' && event.key !== ' ') || selected !== item.url) return
                      event.preventDefault()
                      selectCandidate('')
                    }}>
                    <span className="font-medium">{item.title || item.type}</span>
                    <small className="text-xs text-muted-foreground">{item.url}</small>
                  </TabsTrigger>
                ))}
              </ChoiceTabs>
            </Field>
            <Field>
              <FieldLabel htmlFor="feed-title">{uiText('feed_name')}</FieldLabel>
              <Input id="feed-title" value={title} maxLength={512} disabled={busy} onChange={event => setTitle(event.target.value)} />
            </Field>
            {selected && (
              <FeedIconField
                data={previewIcon}
                useDefault={useDefaultIcon || !previewIcon}
                onChange={value => { setCustomIconURL(undefined); setUseDefaultIcon(value); if (!value) { setSelectedIcon(''); setSelectedIconColor('') } }}
                disabled={busy}
                siteAvailable={Boolean(previewIcon)}
                customAllowed={allowIcons}
                customURL={customIconURL}
                onCustomURLChange={setCustomIconURL}
                icon={selectedIcon}
                onIconChange={icon => { setCustomIconURL(undefined); setUseDefaultIcon(true); setSelectedIcon(icon) }}
                iconColor={selectedIconColor}
                onIconColorChange={color => { setCustomIconURL(undefined); setUseDefaultIcon(true); setSelectedIconColor(color) }}
              />
            )}
            <FeedReaderOpenModeField value={readerOpenMode} onChange={setReaderOpenMode} disabled={busy} />
            <FeedAutoTranslateModeField value={autoTranslateMode} onChange={setAutoTranslateMode} disabled={busy} />
            <FeedCategoriesField items={categories} value={ids} onChange={setIDs} disabled={busy} />
            {action.error && !editing && !removing && <FieldError>{action.error.message}</FieldError>}
            <div className="flex justify-end gap-2">
              <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => { setCandidates([]); setSelected('') }}>{uiText('list_cancel')}</Button>
              <Button type="submit" size="sm" disabled={busy || !selected}>
                <AnimatedGlyph meaning="plus" />{uiText('common_subscribe')}
              </Button>
            </div>
          </form>
        )}
      </SettingCard>
    </SettingSection>

    <SettingSection
      title={uiText('feed_subscribed')}
      actions={
        <div className="flex flex-wrap items-center gap-3">
          <RefreshIconsButton
            controller={iconRefresh}
            feeds={allItems}
            disabled={busy}
            iconsBlocked={!allowIcons}
          />
          {(hasErrors || statusFilter === 'error') && (
            <ChoiceTabs
              aria-label={uiText('feed_status')}
              value={statusFilter}
              onValueChange={value => { if (value === 'all' || value === 'error') setStatusFilter(value) }}
            >
              <TabsTrigger value="all">{uiText('nav_shortAll')}</TabsTrigger>
              <TabsTrigger value="error">{uiText('feed_error')}</TabsTrigger>
            </ChoiceTabs>
          )}
          <div className="flex items-center gap-2">
            <FieldLabel htmlFor="archived-feeds" className="text-xs font-normal text-muted-foreground">{uiText('feed_show')}</FieldLabel>
            <Switch id="archived-feeds" checked={archived} onCheckedChange={setArchived} />
          </div>
        </div>
      }
    >
      <RefreshIconsBanner controller={iconRefresh} />
      {allItems.length > 0 && (
        <InputGroup data-animated-trigger>
          <InputGroupAddon><AnimatedGlyph meaning="search" className="size-3.5 [&_svg]:size-3.5" /></InputGroupAddon>
          <InputGroupInput
            aria-label={uiText('feed_filter')}
            placeholder={uiText('feed_search')}
            value={filter}
            onChange={event => setFilter(event.target.value)}
          />
        </InputGroup>
      )}

      {action.error && !candidates.length && !editing && !removing && <FieldError>{action.error.message}</FieldError>}

      <SettingCard>
        {query.isPending && <p role="status" className="px-3.5 py-4 text-[13px] text-muted-foreground">{uiText('feed_loading')}</p>}
        {query.isError && (
          <SettingRow>
            <FieldError>{uiText('feed_failed')}</FieldError>
            <Button size="sm" variant="outline" onClick={() => { void query.refetch() }}>{uiText('reader_retry')}</Button>
          </SettingRow>
        )}
        {query.isSuccess && visibleFeeds.length === 0 && (
          <SettingEmpty
            icon={<AnimatedGlyph meaning="radio-tower" />}
            title={filter.trim() || statusFilter === 'error' ? uiText('feed_unmatched') : uiText('feed_none')}
          />
        )}
        {visibleFeeds.length > 0 && (() => {
          const canReorder = !archived && statusFilter === 'all' && !filter.trim() && visibleFeeds.length > 1
          function handleFeedDrop(targetId: string, position: 'before' | 'after') {
            if (!dragFeedId || dragFeedId === targetId || busy) return
            const activeIds = allItems.filter(item => !item.archived).map(item => item.id)
            const fromIndex = activeIds.indexOf(dragFeedId)
            const toIndex = activeIds.indexOf(targetId)
            setDragFeedId(null)
            setDropFeed(null)
            if (fromIndex === -1 || toIndex === -1) return
            const nextIds = [...activeIds]
            nextIds.splice(fromIndex, 1)
            const insertAt = nextIds.indexOf(targetId) + (position === 'after' ? 1 : 0)
            nextIds.splice(insertAt, 0, dragFeedId)
            if (nextIds.every((id, index) => id === activeIds[index])) return
            action.reset()
            action.mutate(() => rssAPI.reorder(nextIds))
          }
          return (
          <ul className="divide-y divide-border">
            {visibleFeeds.map(feed => {
              const isDragging = dragFeedId === feed.id
              const indicator = dropFeed?.id === feed.id ? dropFeed.position : null
              return (
              <li
                key={feed.id}
                draggable={canReorder && !busy}
                onDragStart={event => {
                  if (!canReorder || busy) return
                  setDragFeedId(feed.id)
                  event.dataTransfer.effectAllowed = 'move'
                  event.dataTransfer.setData('text/plain', feed.id)
                }}
                onDragOver={event => {
                  if (!canReorder || !dragFeedId || dragFeedId === feed.id || busy) return
                  const rect = event.currentTarget.getBoundingClientRect()
                  const position: 'before' | 'after' = event.clientY - rect.top < rect.height / 2 ? 'before' : 'after'
                  event.preventDefault()
                  event.dataTransfer.dropEffect = 'move'
                  setDropFeed(current => (current?.id === feed.id && current.position === position ? current : { id: feed.id, position }))
                }}
                onDragLeave={event => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                    setDropFeed(current => (current?.id === feed.id ? null : current))
                  }
                }}
                onDrop={event => {
                  event.preventDefault()
                  if (dropFeed?.id === feed.id) handleFeedDrop(feed.id, dropFeed.position)
                  else { setDragFeedId(null); setDropFeed(null) }
                }}
                onDragEnd={() => { setDragFeedId(null); setDropFeed(null) }}
                className={cn(
                  'relative px-3.5 py-2.5 transition-colors',
                  isDragging && 'opacity-40',
                  indicator === 'before' && 'before:pointer-events-none before:absolute before:inset-x-3 before:top-0 before:h-0.5 before:rounded-full before:bg-primary',
                  indicator === 'after' && 'after:pointer-events-none after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary',
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                  <div className="flex min-w-0 flex-1 items-center gap-2" data-animated-trigger>
                    {canReorder && (
                      <span className="inline-flex shrink-0 cursor-grab text-muted-foreground/60 hover:text-muted-foreground active:cursor-grabbing" aria-hidden="true">
                        <GripVertical className="size-4" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <FeedIcon data={allowIcons || parseFeedBuiltinIcon(feed.icon_data) ? feed.icon_data : undefined} />
                      <strong className="min-w-0 font-medium [overflow-wrap:anywhere]">{feed.title}</strong>
                      {feed.archived && <StatusBadge tone="muted">{uiText('feed_archived')}</StatusBadge>}
                      {!feed.archived && feed.last_error && <StatusBadge tone="error">{uiText('feed_error')}</StatusBadge>}
                    </div>
                    <p className="truncate text-xs text-muted-foreground">{feed.url}</p>
                    {feed.last_error && (
                      <p className="text-xs text-destructive">
                        {feed.last_error}
                        {feed.next_check_at && ' · ' + uiText('reply_next', {time:new Date(feed.next_check_at).toLocaleString(locale)})}
                      </p>
                    )}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-1">
                    {feed.archived ? (
                      <Button size="sm" variant="outline" disabled={busy}
                        onClick={() => action.mutate(() => rssAPI.restore({ id: feed.id, revision: feed.revision }))}>
                        {uiText('feed_restore')}
                      </Button>
                    ) : (
                      <>
                        <Button size="sm" variant="ghost" disabled={busy || refreshPending} aria-label={uiText('feed_refreshName', { name: feed.title })}
                          onClick={() => { void startRefresh([feed.id]) }}>
                          <AnimatedGlyph meaning="refresh" />{uiText('common_refresh')}
                        </Button>
                        <Button size="sm" variant="ghost" disabled={busy} aria-label={uiText('feed_editName', { name: feed.title })} onClick={() => {
                          action.reset()
                          siteIconController.current?.abort()
                          setRefreshedSiteIcon(undefined)
                          setRefreshingSiteIcon(false)
                          setSiteIconNote(undefined)
                          setTracking(useTracking.getState().entries['feed:' + feed.id] ?? newTracking)
                          setInitialCategories(feed.category_ids ?? [])
                          const builtinIcon = parseFeedBuiltinIcon(feed.icon_data)
                          setEditing({
                            apply_existing: true,
                            id: feed.id,
                            revision: feed.revision,
                            url: feed.url,
                            title: feed.title,
                            custom_icon_url: feed.custom_icon_url,
                            icon: builtinIcon?.icon ?? '',
                            icon_color: builtinIcon?.color ?? '',
                            reader_open_mode: normalizeFeedReaderOpenMode(feed.reader_open_mode),
                            auto_translate_mode: normalizeFeedAutoTranslateMode(feed.auto_translate_mode),
                            auto_read_mode: feed.auto_read_mode === 'off' || feed.auto_read_mode === 'custom' ? feed.auto_read_mode : 'global',
                            auto_read_days: feed.auto_read_days ?? 7,
                            auto_read_basis: feed.auto_read_basis === 'sort_at' ? 'sort_at' : 'fetched_at',
                            auto_read_skip_favorites: feed.auto_read_skip_favorites !== false,
                            category_ids: feed.category_ids ?? [],
                          })
                        }}>{uiText('menu_edit')}</Button>
                        <Button size="sm" variant="ghost" disabled={busy} aria-label={uiText('feed_archiveName', { name: feed.title })} onClick={() => {
                          action.reset()
                          setRemoving(feed)
                        }}>{uiText('common_archive')}</Button>
                      </>
                    )}
                  </div>
                </div>
              </li>
              )
            })}
          </ul>
          )
        })()}
      </SettingCard>
    </SettingSection>

    <Dialog open={Boolean(editing)} onOpenChange={open => { if (!open && !action.isPending) closeEditDialog() }}>
      {editing && (
        <DialogContent aria-describedby={undefined} className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{uiText('feed_edit')}</DialogTitle>
          </DialogHeader>
          <form className="flex min-h-0 flex-1 flex-col gap-4" onSubmit={event => {
            event.preventDefault()
            action.mutate(async () => {
              editController.current = new AbortController()
              try {
                await rssAPI.update(
                  editURLChanged && editing.use_default_icon === undefined && !editing.custom_icon_url
                    ? { ...editing, use_default_icon: !storedIcon }
                    : editing,
                  editController.current.signal,
                )
                useTracking.getState().save('feed:' + editing.id, tracking)
                closeEditDialog()
              } catch (error) {
                invalidateRSS(client)
                throw error
              } finally {
                editController.current = null
              }
            })
          }}>
            <DialogBody>
              <FieldGroup>
              <Field>
                <FieldLabel htmlFor="edit-feed-title">{uiText('common_name')}</FieldLabel>
                <Input id="edit-feed-title" required maxLength={512} value={editing.title} disabled={busy}
                  onChange={event => setEditing({ ...editing, title: event.target.value })} />
              </Field>
              <Field>
                <FieldLabel htmlFor="edit-feed-url">{uiText('feed_url')}</FieldLabel>
                <Input id="edit-feed-url" type="url" required maxLength={4096} value={editing.url} disabled={busy}
                  onChange={event => {
                    setRefreshedSiteIcon(undefined)
                    setSiteIconNote(undefined)
                    setEditing({ ...editing, url: event.target.value, refresh_site_icon: false })
                  }} />
              </Field>
              <FeedIconField
                data={allowIcons ? (refreshedSiteIcon ?? (!editURLChanged ? storedIcon || previewIcon : undefined)) : undefined}
                useDefault={!allowIcons || (editing.use_default_icon ?? !(refreshedSiteIcon || storedIcon))}
                siteAvailable={allowIcons && Boolean(refreshedSiteIcon || storedIcon || previewIcon || editURLChanged)}
                disabled={busy}
                onChange={use_default_icon => setEditing({ ...editing, use_default_icon, refresh_site_icon: use_default_icon ? false : editing.refresh_site_icon, custom_icon_url: undefined, icon: use_default_icon ? editing.icon : '', icon_color: use_default_icon ? editing.icon_color : '' })}
                customAllowed={allowIcons}
                customURL={editing.custom_icon_url}
                customData={allowIcons && editing.custom_icon_url === originalFeed?.custom_icon_url && originalFeed?.custom_icon_url ? originalFeed.icon_data : undefined}
                onCustomURLChange={custom_icon_url => setEditing({ ...editing, custom_icon_url, use_default_icon: undefined, refresh_site_icon: false, icon: '', icon_color: '' })}
                icon={editing.icon ?? ''}
                onIconChange={icon => setEditing({ ...editing, icon, use_default_icon: true, refresh_site_icon: false, custom_icon_url: undefined })}
                iconColor={editing.icon_color ?? ''}
                onIconColorChange={icon_color => setEditing({ ...editing, icon_color, use_default_icon: true, refresh_site_icon: false, custom_icon_url: undefined })}
                onRefreshSiteIcon={() => { void refetchEditingSiteIcon() }}
                refreshingSiteIcon={refreshingSiteIcon}
                siteRefreshNote={siteIconNote}
              />
              <FeedReaderOpenModeField
                value={normalizeFeedReaderOpenMode(editing.reader_open_mode)}
                onChange={next => setEditing({ ...editing, reader_open_mode: next })}
                disabled={busy}
              />
              <FeedAutoTranslateModeField
                value={normalizeFeedAutoTranslateMode(editing.auto_translate_mode)}
                onChange={next => setEditing({ ...editing, auto_translate_mode: next })}
                disabled={busy}
              />
              <FeedAutoReadField
                mode={editing.auto_read_mode === 'off' || editing.auto_read_mode === 'custom' ? editing.auto_read_mode : 'global'}
                days={editing.auto_read_days ?? 7}
                basis={editing.auto_read_basis === 'sort_at' ? 'sort_at' : 'fetched_at'}
                skipFavorites={editing.auto_read_skip_favorites !== false}
                disabled={busy}
                onChange={patch => setEditing({ ...editing, ...patch })}
              />
              <FeedCategoriesField items={categories} value={editing.category_ids ?? []} disabled={busy}
                onChange={category_ids => setEditing({ ...editing, category_ids })} />
              {JSON.stringify([...(editing.category_ids ?? [])].sort()) !== JSON.stringify([...initialCategories].sort()) && (
                <Field orientation="horizontal">
                  <FieldLabel htmlFor="apply-existing-categories" className="font-normal">
                    {uiText('feed_apply', { n: navigation.data?.feeds?.find(feed => feed.id === editing.id)?.total?.toLocaleString(locale) ?? '…' })}
                  </FieldLabel>
                  <Switch id="apply-existing-categories" checked={editing.apply_existing !== false} disabled={busy}
                    onCheckedChange={value => setEditing({ ...editing, apply_existing: value })} />
                </Field>
              )}
              {action.error && <FieldError>{action.error.message}</FieldError>}
              <TrackingFields feed config={tracking} change={setTracking} busy={busy}/>
              </FieldGroup>
            </DialogBody>
            <DialogFooter>
              {action.isPending && editController.current && (
                <Button type="button" size="sm" variant="ghost" onClick={() => editController.current?.abort()}>{uiText('feed_cancelSave')}</Button>
              )}
              <Button disabled={busy} size="sm" type="button" variant="outline" onClick={closeEditDialog}>{uiText('list_cancel')}</Button>
              <Button disabled={busy} size="sm" type="submit">{uiText('feed_save')}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      )}
    </Dialog>

    <ConfirmDialog
      open={Boolean(removing)}
      title={removing ? uiText('feed_ask', { name: removing.title }) : ''}
      description={uiText('feed_info')}
      confirmLabel={uiText('shell_confirmArchive')}
      destructive={false}
      busy={busy}
      error={removing && action.error ? action.error.message : undefined}
      onOpenChange={open => { if (!open) setRemoving(null) }}
      onConfirm={() => {
        if (!removing) return
        action.mutate(async () => {
          await rssAPI.archive({ id: removing.id, revision: removing.revision })
          setRemoving(null)
        })
      }}
    />
  </div>
}

function feedToUpdateRequest(feed: Feed): UpdateRequest {
  const builtinIcon = parseFeedBuiltinIcon(feed.icon_data)
  return {
    apply_existing: true,
    id: feed.id,
    revision: feed.revision,
    url: feed.url,
    title: feed.title,
    custom_icon_url: feed.custom_icon_url,
    icon: builtinIcon?.icon ?? '',
    icon_color: builtinIcon?.color ?? '',
    reader_open_mode: normalizeFeedReaderOpenMode(feed.reader_open_mode),
    auto_translate_mode: normalizeFeedAutoTranslateMode(feed.auto_translate_mode),
    auto_read_mode: feed.auto_read_mode === 'off' || feed.auto_read_mode === 'custom' ? feed.auto_read_mode : 'global',
    auto_read_days: feed.auto_read_days ?? 7,
    auto_read_basis: feed.auto_read_basis === 'sort_at' ? 'sort_at' : 'fetched_at',
    auto_read_skip_favorites: feed.auto_read_skip_favorites !== false,
    category_ids: feed.category_ids ?? [],
  }
}

function FeedEditDialogBody({
  feed,
  categories,
  onClose,
}: {
  feed: Feed
  categories: { id: string; name: string; parent_id?: string | null }[]
  onClose: () => void
}) {
  const locale = useLocale()
  const uiText = useUI()
  const client = useQueryClient()
  const navigation = useNavigation()
  const prefs = useWorkspace(state => state.preferences)!
  const editController = useRef<AbortController | null>(null)
  const initialCategories = useMemo(() => feed.category_ids ?? [], [feed.category_ids])
  const [editing, setEditing] = useState<UpdateRequest>(() => feedToUpdateRequest(feed))
  const [refreshedSiteIcon, setRefreshedSiteIcon] = useState<string | undefined>()
  const [refreshingSiteIcon, setRefreshingSiteIcon] = useState(false)
  const [siteIconNote, setSiteIconNote] = useState<string | undefined>()
  const siteIconController = useRef<AbortController | null>(null)
  const [tracking, setTracking] = useState(() => useTracking.getState().entries['feed:' + feed.id] ?? newTracking)
  const editURLChanged = editing.url !== feed.url
  const storedIcon = feed.custom_icon_url || parseFeedBuiltinIcon(feed.icon_data) ? undefined : feed.icon_data
  const previewURL = !editURLChanged && !storedIcon ? editing.url : ''
  const allowIcons = prefs.remote_images !== 'never'
  const iconQuery = useQuery({
    queryKey: ['rss', 'favicon', previewURL],
    queryFn: ({ signal }) => rssAPI.previewIcon(previewURL, signal),
    enabled: allowIcons && Boolean(previewURL),
    staleTime: 5 * 60 * 1000,
    retry: false,
  })
  const previewIcon = allowIcons ? iconQuery.data : undefined
  const action = useMutation({
    mutationFn: async () => {
      editController.current = new AbortController()
      try {
        await rssAPI.update(
          editURLChanged && editing.use_default_icon === undefined && !editing.custom_icon_url
            ? { ...editing, use_default_icon: !storedIcon }
            : editing,
          editController.current.signal,
        )
        useTracking.getState().save('feed:' + editing.id, tracking)
      } catch (error) {
        invalidateRSS(client)
        throw error
      } finally {
        editController.current = null
      }
    },
    onSuccess: () => {
      invalidateRSS(client)
      onClose()
    },
  })
  const busy = action.isPending

  async function refetchSiteIcon() {
    if (!allowIcons || refreshingSiteIcon) return
    siteIconController.current?.abort()
    const controller = new AbortController()
    siteIconController.current = controller
    setRefreshingSiteIcon(true)
    setSiteIconNote(undefined)
    try {
      const icon = await rssAPI.previewIcon(editing.url, controller.signal)
      if (controller.signal.aborted) return
      if (icon) {
        setRefreshedSiteIcon(icon)
        setEditing(curr => ({
          ...curr,
          refresh_site_icon: true,
          use_default_icon: false,
          custom_icon_url: undefined,
          icon: '',
          icon_color: '',
        }))
        setSiteIconNote(uiText('feed_refetchIconSuccess'))
      } else {
        setSiteIconNote(uiText('feed_refetchIconEmpty'))
      }
    } catch {
      if (!controller.signal.aborted) setSiteIconNote(uiText('feed_refetchIconEmpty'))
    } finally {
      if (siteIconController.current === controller) {
        siteIconController.current = null
        setRefreshingSiteIcon(false)
      }
    }
  }

  return (
    <Dialog open onOpenChange={open => { if (!open && !busy) onClose() }}>
      <DialogContent aria-describedby={undefined} className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{uiText('feed_edit')}</DialogTitle>
        </DialogHeader>
        <form className="flex min-h-0 flex-1 flex-col gap-4" onSubmit={event => {
          event.preventDefault()
          action.mutate()
        }}>
          <DialogBody>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="sidebar-edit-feed-title">{uiText('common_name')}</FieldLabel>
                <Input id="sidebar-edit-feed-title" required maxLength={512} value={editing.title} disabled={busy}
                  onChange={event => setEditing({ ...editing, title: event.target.value })} />
              </Field>
              <Field>
                <FieldLabel htmlFor="sidebar-edit-feed-url">{uiText('feed_url')}</FieldLabel>
                <Input id="sidebar-edit-feed-url" type="url" required maxLength={4096} value={editing.url} disabled={busy}
                  onChange={event => {
                    setRefreshedSiteIcon(undefined)
                    setSiteIconNote(undefined)
                    setEditing({ ...editing, url: event.target.value, refresh_site_icon: false })
                  }} />
              </Field>
              <FeedIconField
                data={allowIcons ? (refreshedSiteIcon ?? (!editURLChanged ? storedIcon || previewIcon : undefined)) : undefined}
                useDefault={!allowIcons || (editing.use_default_icon ?? !(refreshedSiteIcon || storedIcon))}
                siteAvailable={allowIcons && Boolean(refreshedSiteIcon || storedIcon || previewIcon || editURLChanged)}
                disabled={busy}
                onChange={use_default_icon => setEditing({ ...editing, use_default_icon, refresh_site_icon: use_default_icon ? false : editing.refresh_site_icon, custom_icon_url: undefined, icon: use_default_icon ? editing.icon : '', icon_color: use_default_icon ? editing.icon_color : '' })}
                customAllowed={allowIcons}
                customURL={editing.custom_icon_url}
                customData={allowIcons && editing.custom_icon_url === feed.custom_icon_url && feed.custom_icon_url ? feed.icon_data : undefined}
                onCustomURLChange={custom_icon_url => setEditing({ ...editing, custom_icon_url, use_default_icon: undefined, refresh_site_icon: false, icon: '', icon_color: '' })}
                icon={editing.icon ?? ''}
                onIconChange={icon => setEditing({ ...editing, icon, use_default_icon: true, refresh_site_icon: false, custom_icon_url: undefined })}
                iconColor={editing.icon_color ?? ''}
                onIconColorChange={icon_color => setEditing({ ...editing, icon_color, use_default_icon: true, refresh_site_icon: false, custom_icon_url: undefined })}
                onRefreshSiteIcon={() => { void refetchSiteIcon() }}
                refreshingSiteIcon={refreshingSiteIcon}
                siteRefreshNote={siteIconNote}
              />
              <FeedReaderOpenModeField
                value={normalizeFeedReaderOpenMode(editing.reader_open_mode)}
                onChange={next => setEditing({ ...editing, reader_open_mode: next })}
                disabled={busy}
              />
              <FeedAutoTranslateModeField
                value={normalizeFeedAutoTranslateMode(editing.auto_translate_mode)}
                onChange={next => setEditing({ ...editing, auto_translate_mode: next })}
                disabled={busy}
              />
              <FeedAutoReadField
                mode={editing.auto_read_mode === 'off' || editing.auto_read_mode === 'custom' ? editing.auto_read_mode : 'global'}
                days={editing.auto_read_days ?? 7}
                basis={editing.auto_read_basis === 'sort_at' ? 'sort_at' : 'fetched_at'}
                skipFavorites={editing.auto_read_skip_favorites !== false}
                disabled={busy}
                onChange={patch => setEditing({ ...editing, ...patch })}
              />
              <FeedCategoriesField items={categories} value={editing.category_ids ?? []} disabled={busy}
                onChange={category_ids => setEditing({ ...editing, category_ids })} />
              {JSON.stringify([...(editing.category_ids ?? [])].sort()) !== JSON.stringify([...initialCategories].sort()) && (
                <Field orientation="horizontal">
                  <FieldLabel htmlFor="sidebar-apply-existing-categories" className="font-normal">
                    {uiText('feed_apply', { n: navigation.data?.feeds?.find(item => item.id === editing.id)?.total?.toLocaleString(locale) ?? '…' })}
                  </FieldLabel>
                  <Switch id="sidebar-apply-existing-categories" checked={editing.apply_existing !== false} disabled={busy}
                    onCheckedChange={value => setEditing({ ...editing, apply_existing: value })} />
                </Field>
              )}
              {action.error && <FieldError>{action.error.message}</FieldError>}
              <TrackingFields feed config={tracking} change={setTracking} busy={busy} />
            </FieldGroup>
          </DialogBody>
          <DialogFooter>
            {busy && editController.current && (
              <Button type="button" size="sm" variant="ghost" onClick={() => editController.current?.abort()}>{uiText('feed_cancelSave')}</Button>
            )}
            <Button disabled={busy} size="sm" type="button" variant="outline" onClick={onClose}>{uiText('list_cancel')}</Button>
            <Button disabled={busy} size="sm" type="submit">{uiText('feed_save')}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function FeedEditDialog({ feedId, onClose }: { feedId: string | null; onClose: () => void }) {
  const uiText = useUI()
  const query = useQuery({
    queryKey: feedsQueryKey,
    queryFn: rssAPI.list,
    enabled: Boolean(feedId),
    retry: false,
  })
  if (!feedId) return null
  const feed = query.data?.items?.find(item => item.id === feedId)
  if (feed) {
    return <FeedEditDialogBody key={feed.id} feed={feed} categories={query.data?.categories ?? []} onClose={onClose} />
  }
  return (
    <Dialog open onOpenChange={open => { if (!open) onClose() }}>
      <DialogContent aria-describedby={undefined} className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{uiText('feed_edit')}</DialogTitle>
        </DialogHeader>
        {query.isError ? (
          <FieldError>{query.error instanceof Error ? query.error.message : uiText('nav_retry')}</FieldError>
        ) : (
          <p className="text-sm text-muted-foreground">{uiText('common_loading')}</p>
        )}
        <DialogFooter>
          <Button type="button" size="sm" variant="outline" onClick={onClose}>{uiText('list_cancel')}</Button>
          {query.isError && <Button type="button" size="sm" onClick={() => void query.refetch()}>{uiText('reader_retry')}</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
