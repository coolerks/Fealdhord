import { useUI } from '@/i18n'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { TabsTrigger } from '@/components/ui/tabs'
import { useId, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { MorphingContent, ShakeContainer } from '@/components/ui/morphing-state'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { notify } from '@/lib/notifications'
import { invalidateRSS } from '@/lib/refresh'
import { feedsQueryKey, rssAPI } from '@/lib/rss-api'
import { useWorkspace } from '@/stores/workspace'
import type { CategorySummary } from '../../../bindings/github.com/coolerks/Fealdhord/internal/database/models'
import { FeedIconField } from './FeedIcon'

export type FeedReaderOpenMode = 'global' | 'full' | 'feed'
export type FeedAutoTranslateMode = 'global' | 'on' | 'off'

export function normalizeFeedReaderOpenMode(value?: string): FeedReaderOpenMode {
  return value === 'full' || value === 'feed' ? value : 'global'
}

export function normalizeFeedAutoTranslateMode(value?: string): FeedAutoTranslateMode {
  return value === 'on' || value === 'off' ? value : 'global'
}

export function FeedAutoTranslateModeField({ value, onChange, disabled }: {
  value: FeedAutoTranslateMode; onChange: (mode: FeedAutoTranslateMode) => void; disabled: boolean
}) {
  const uiText = useUI()
  const labelID = useId()
  return (
    <Field>
      <FieldLabel id={labelID}>{uiText('feed_auto')}</FieldLabel>
      <ChoiceTabs
        aria-labelledby={labelID}
        disabled={disabled}
        value={value}
        onValueChange={next => { if (next === 'global' || next === 'on' || next === 'off') onChange(next) }}
      >
        <TabsTrigger value="global"><AnimatedGlyph meaning="settings" />{uiText('common_inherit')}</TabsTrigger>
        <TabsTrigger value="on"><AnimatedGlyph meaning="languages" />{uiText('feed_on')}</TabsTrigger>
        <TabsTrigger value="off"><AnimatedGlyph meaning="x" />{uiText('common_close')}</TabsTrigger>
      </ChoiceTabs>
    </Field>
  )
}

export function FeedReaderOpenModeField({ value, onChange, disabled }: {
  value: FeedReaderOpenMode; onChange: (mode: FeedReaderOpenMode) => void; disabled: boolean
}) {
  const uiText = useUI()
  const labelID = useId()
  return (
    <Field>
      <FieldLabel id={labelID}>{uiText('layout_click')}</FieldLabel>
      <ChoiceTabs
        aria-labelledby={labelID}
        disabled={disabled}
        value={value}
        onValueChange={next => { if (next === 'global' || next === 'full' || next === 'feed') onChange(next) }}
      >
        <TabsTrigger value="global"><AnimatedGlyph meaning="settings" />{uiText('common_inherit')}</TabsTrigger>
        <TabsTrigger value="full"><AnimatedGlyph meaning="scan-text" />{uiText('action_reader')}</TabsTrigger>
        <TabsTrigger value="feed"><AnimatedGlyph meaning="book-text" />{uiText('action_feed')}</TabsTrigger>
      </ChoiceTabs>
    </Field>
  )
}

export function FeedCategoriesField({ items, value, onChange, disabled }: {
  items: CategorySummary[]; value: string[]; onChange: (ids: string[]) => void; disabled: boolean
}) {
  const uiText = useUI()
  if (!items.length) return null
  return (
    <Field>
      <FieldLabel>{uiText('feed_category')}</FieldLabel>
      <SearchableSelect
        label={uiText('feed_category')}
        className="w-full"
        disabled={disabled}
        value={value}
        placeholder={uiText('feed_pick')}
        options={items.map(item => ({ value: item.id, label: item.name }))}
        onValueChange={id => onChange(value.includes(id) ? value.filter(item => item !== id) : [...value, id])}
      />
    </Field>
  )
}

export interface AddFeedInitial {
  url: string
  title?: string
  category?: string
}

function matchCategoryIDs(categories: CategorySummary[], raw?: string): string[] {
  const needle = raw?.trim().toLowerCase()
  if (!needle) return []
  const found = categories.find(
    item => item.id.toLowerCase() === needle || item.name.trim().toLowerCase() === needle,
  )
  return found ? [found.id] : []
}

function AddFeedDialogForm({ initial, categories, onClose, onAdded }: {
  initial: AddFeedInitial
  categories: CategorySummary[]
  onClose: () => void
  onAdded?: (url: string) => void
}) {
  const uiText = useUI()
  const client = useQueryClient()
  const prefs = useWorkspace(state => state.preferences)
  const allowIcons = prefs?.remote_images !== 'never'

  const [url, setURL] = useState(initial.url)
  const [title, setTitle] = useState(initial.title ?? '')
  const [categoryTouched, setCategoryTouched] = useState(false)
  const [pickedCategoryIDs, setPickedCategoryIDs] = useState<string[]>([])
  const categoryIDs = categoryTouched ? pickedCategoryIDs : matchCategoryIDs(categories, initial.category)
  const [useDefaultIcon, setUseDefaultIcon] = useState(false)
  const [selectedIcon, setSelectedIcon] = useState('')
  const [selectedIconColor, setSelectedIconColor] = useState('')
  const [customIconURL, setCustomIconURL] = useState<string>()
  const [readerOpenMode, setReaderOpenMode] = useState<FeedReaderOpenMode>('global')
  const [autoTranslateMode, setAutoTranslateMode] = useState<FeedAutoTranslateMode>('global')

  const trimmedURL = url.trim()
  const iconQuery = useQuery({
    queryKey: ['rss', 'favicon', trimmedURL],
    queryFn: ({ signal }) => rssAPI.previewIcon(trimmedURL, signal),
    enabled: allowIcons && Boolean(trimmedURL),
    staleTime: 5 * 60 * 1000,
    retry: false,
  })
  const previewIcon = allowIcons ? iconQuery.data : undefined

  const addMutation = useMutation({
    mutationFn: async () => {
      await rssAPI.add({
        url: trimmedURL,
        title: title.trim(),
        category_ids: categoryIDs,
        reader_open_mode: readerOpenMode,
        ...(autoTranslateMode !== 'global' ? { auto_translate_mode: autoTranslateMode } : {}),
        ...(allowIcons && customIconURL
          ? { custom_icon_url: customIconURL }
          : (selectedIcon || selectedIconColor)
            ? { icon: selectedIcon || 'radio-tower', icon_color: selectedIconColor, use_default_icon: true }
            : useDefaultIcon
              ? { use_default_icon: true }
              : {}),
      })
    },
    onSuccess: () => {
      invalidateRSS(client)
      void notify(uiText('feed_added', { name: title.trim() || trimmedURL }))
      onAdded?.(trimmedURL)
      onClose()
    },
  })

  const busy = addMutation.isPending

  return (
    <form
      className="flex min-h-0 flex-1 flex-col gap-4"
      onSubmit={event => {
        event.preventDefault()
        if (!trimmedURL || busy) return
        addMutation.mutate()
      }}
    >
      <DialogBody>
        <ShakeContainer trigger={addMutation.failureCount}>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="add-feed-dialog-title">{uiText('feed_name')}</FieldLabel>
            <Input
              id="add-feed-dialog-title"
              maxLength={512}
              value={title}
              disabled={busy}
              placeholder={uiText('feed_fallback')}
              onChange={event => setTitle(event.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="add-feed-dialog-url">{uiText('feed_url')}</FieldLabel>
            <Input
              id="add-feed-dialog-url"
              type="url"
              required
              maxLength={4096}
              value={url}
              disabled={busy}
              placeholder="https://example.com/feed.xml"
              onChange={event => setURL(event.target.value)}
            />
          </Field>
          {trimmedURL && (
            <FeedIconField
              data={previewIcon}
              useDefault={useDefaultIcon || !previewIcon}
              onChange={value => {
                setCustomIconURL(undefined)
                setUseDefaultIcon(value)
                if (!value) {
                  setSelectedIcon('')
                  setSelectedIconColor('')
                }
              }}
              disabled={busy}
              siteAvailable={Boolean(previewIcon)}
              customAllowed={allowIcons}
              customURL={customIconURL}
              onCustomURLChange={setCustomIconURL}
              icon={selectedIcon}
              onIconChange={icon => {
                setCustomIconURL(undefined)
                setUseDefaultIcon(true)
                setSelectedIcon(icon)
              }}
              iconColor={selectedIconColor}
              onIconColorChange={color => {
                setCustomIconURL(undefined)
                setUseDefaultIcon(true)
                setSelectedIconColor(color)
              }}
            />
          )}
          <FeedReaderOpenModeField value={readerOpenMode} onChange={setReaderOpenMode} disabled={busy} />
          <FeedAutoTranslateModeField value={autoTranslateMode} onChange={setAutoTranslateMode} disabled={busy} />
          <FeedCategoriesField
            items={categories}
            value={categoryIDs}
            onChange={ids => {
              setCategoryTouched(true)
              setPickedCategoryIDs(ids)
            }}
            disabled={busy}
          />
          {addMutation.error && <FieldError>{addMutation.error.message}</FieldError>}
        </FieldGroup>
        </ShakeContainer>
      </DialogBody>
      <DialogFooter>
        <Button type="button" size="sm" variant="outline" disabled={busy} onClick={onClose}>{uiText('list_cancel')}</Button>
        <Button type="submit" size="sm" disabled={busy || !trimmedURL}>
          <MorphingContent stateKey={busy ? 'adding' : 'idle'}>
            <AnimatedGlyph meaning="plus" />
            {busy ? uiText('feed_adding') : uiText('common_subscribe')}
          </MorphingContent>
        </Button>
      </DialogFooter>
    </form>
  )
}

export function AddFeedDialog({ open, initial, onOpenChange, onAdded }: {
  open: boolean
  initial: AddFeedInitial | null
  onOpenChange: (open: boolean) => void
  onAdded?: (url: string) => void
}) {
  const uiText = useUI()
  const feedsQuery = useQuery({
    queryKey: feedsQueryKey,
    queryFn: rssAPI.list,
    enabled: open,
    retry: false,
  })
  const categories = feedsQuery.data?.categories ?? []

  return (
    <Dialog open={open && Boolean(initial)} onOpenChange={onOpenChange}>
      {initial && (
        <DialogContent aria-describedby={undefined} className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{uiText('common_subscribe')}</DialogTitle>
          </DialogHeader>
          <AddFeedDialogForm
            key={`${initial.url}::${initial.title ?? ''}::${initial.category ?? ''}`}
            initial={initial}
            categories={categories}
            onClose={() => onOpenChange(false)}
            onAdded={onAdded}
          />
        </DialogContent>
      )}
    </Dialog>
  )
}
