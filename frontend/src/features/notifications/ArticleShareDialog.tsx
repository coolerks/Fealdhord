import { useUI } from '@/i18n'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { SearchableSelectChips } from '@/components/ui/combobox'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import type { Article } from '@/lib/library'
import { notify } from '@/lib/notifications'
import { ListExternalChannels, SendArticle } from '../../../bindings/github.com/coolerks/Fealdhord/internal/notification/api'

const contentFields = [
  ['title', 'share_title'],
  ['summary', 'reader_summaryTitle'],
  ['link', 'share_link'],
  ['full_text', 'share_full'],
] as const

type Props = {
  articles: Article[]
  batch: boolean
  defaultCount: number
  summaryLimit: number
  onClose: () => void
  onCloseAutoFocus: (event: Event) => void
}

export function ArticleShareDialog({ articles, batch, defaultCount, summaryLimit, onClose, onCloseAutoFocus }: Props) {
  const uiText = useUI()
  const client = useQueryClient()
  const channels = useQuery({ queryKey: ['notifications', 'external-channels'], queryFn: () => ListExternalChannels(), retry: false })
  const [destinations, setDestinations] = useState<string[]>([])
  const [channelPickerOpen, setChannelPickerOpen] = useState(false)
  const [content, setContent] = useState({ title: true, summary: true, link: true, full_text: false })
  const [count, setCount] = useState(String(batch ? Math.min(defaultCount, articles.length) : 1))
  const [splitArticles, setSplitArticles] = useState(false)
  const [messageLimit, setMessageLimit] = useState('1500')
  const articleCount = Number(count)
  const maxMessageChars = Number(messageLimit)
  const validCount = Number.isInteger(articleCount) && articleCount > 0 && articleCount <= articles.length
  const options = (channels.data ?? []).filter(channel => !channel.builtin && channel.enabled && channel.verified)
    .map(channel => ({ value: channel.id, label: channel.name }))
  const selected = destinations.filter(id => options.some(option => option.value === id))
  const allSelected = options.length > 0 && selected.length === options.length
  const send = useMutation({
    mutationFn: () => SendArticle({
      ...(batch ? { article_ids: articles.slice(0, articleCount).map(article => article.id) } : { article_id: articles[0].id }),
      channel_ids: selected,
      summary_limit: summaryLimit,
      message_limit: maxMessageChars,
      split_articles: splitArticles,
      ...content,
    }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['notifications', 'deliveries'] })
      void notify(uiText('share_queued'))
      onClose()
    },
  })
  const busy = send.isPending
  const validMessageLimit = Number.isInteger(maxMessageChars) && maxMessageChars >= 100 && maxMessageChars <= 2000
  const canSend = validCount && validMessageLimit && channels.isSuccess && selected.length > 0 && Object.values(content).some(Boolean)

  return <Dialog open onOpenChange={open => { if (!open && !busy) onClose() }}>
    <DialogContent className="sm:max-w-md" onCloseAutoFocus={onCloseAutoFocus} showCloseButton={!busy}
      onEscapeKeyDown={event => {
        if (!channelPickerOpen) return
        event.preventDefault()
        setChannelPickerOpen(false)
      }}>
      <DialogHeader>
        <DialogTitle>{uiText('article_send')}</DialogTitle>
        <DialogDescription className="wrap-anywhere">{batch ? uiText('share_order') : articles[0].title}</DialogDescription>
      </DialogHeader>
      <form className="flex min-h-0 flex-1 flex-col gap-4" onSubmit={event => { event.preventDefault(); if (canSend && !busy) send.mutate() }}>
        <DialogBody className="space-y-4">
        {batch && <div className="flex items-center justify-between gap-3">
          <FieldLabel htmlFor="article-share-count">{uiText('share_count')}</FieldLabel>
          <Input id="article-share-count" type="number" min={1} max={articles.length} step={1}
            value={count} onChange={event => setCount(event.target.value)} disabled={busy} className="w-24" />
        </div>}
        <fieldset className="space-y-2" disabled={busy}>
          <legend className="mb-2 text-sm font-medium">{uiText('share_content')}</legend>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {contentFields.map(([field, label]) => (
              <label key={field} className="flex items-center gap-2 text-sm">
                <Checkbox checked={content[field]} onCheckedChange={checked => setContent(previous => ({ ...previous, [field]: checked === true }))} />
                {uiText(label)}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="space-y-2" disabled={busy}>
          {batch && <div className="flex items-center justify-between gap-3">
            <FieldLabel htmlFor="article-share-split">{uiText('share_split')}</FieldLabel>
            <Switch id="article-share-split" checked={splitArticles} onCheckedChange={setSplitArticles} />
          </div>}
          <div className="flex items-center justify-between gap-3">
            <FieldLabel htmlFor="article-share-message-limit">{uiText('share_limit')}</FieldLabel>
            <Input id="article-share-message-limit" type="number" min={100} max={2000} step={1}
              value={messageLimit} onChange={event => setMessageLimit(event.target.value)} className="w-24" />
          </div>
          <p className="text-xs text-muted-foreground">{uiText('share_help')}</p>
        </fieldset>
        {channels.isPending ? <p role="status" className="text-sm text-muted-foreground">{uiText('share_loading')}</p>
          : channels.isError ? <FieldError>{uiText('share_failed')}</FieldError>
            : options.length === 0 ? <p className="text-sm text-muted-foreground">{uiText('share_setup')}</p>
              : <Field>
                <FieldLabel htmlFor="article-share-channels">{uiText('common_channels')}</FieldLabel>
                <SearchableSelectChips id="article-share-channels" options={options} value={selected} disabled={busy}
                  placeholder={uiText('share_choose')} open={channelPickerOpen} onOpenChange={setChannelPickerOpen} onValueChange={setDestinations} />
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox checked={allSelected} disabled={busy}
                    onCheckedChange={checked => setDestinations(checked === true ? options.map(option => option.value) : [])} />
                  {uiText('share_all')}
                </label>
              </Field>}
        {send.error && <FieldError>{send.error.message}</FieldError>}
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="outline" disabled={busy} onClick={onClose}>{uiText('list_cancel')}</Button>
          <Button type="submit" disabled={!canSend || busy}>{busy ? uiText('share_preparing') : uiText('share_send')}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
}
