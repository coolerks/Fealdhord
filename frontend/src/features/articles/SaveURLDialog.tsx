import { useUI } from '@/i18n'
import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useNavigation } from '@/features/categories/use-navigation'
import { invalidateRSS } from '@/lib/refresh'
import { notify } from '@/lib/notifications'
import * as libraryAPI from '../../../bindings/github.com/coolerks/Fealdhord/internal/library/service'

export function SaveURLDialog({
  open,
  initialURL = '',
  onClose,
  onSaved,
}: {
  open: boolean
  initialURL?: string
  onClose: () => void
  onSaved?: (articleId: string, feedId: string) => void
}) {
  const uiText = useUI()
  const client = useQueryClient()
  const navigation = useNavigation()
  const [url, setUrl] = useState(initialURL)
  const [title, setTitle] = useState('')
  const [feedId, setFeedId] = useState(':read_later')
  const [publishedAt, setPublishedAt] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const feedOptions = [
    { value: ':read_later', label: '稍后读（默认）' },
    ...(navigation.data?.feeds ?? []).map(f => ({ value: f.id, label: f.title })),
  ]

  async function handleSubmit() {
    const trimmed = url.trim()
    if (!trimmed || busy) return
    setBusy(true)
    setError('')
    try {
      const res = await libraryAPI.SaveWebURL({
        url: trimmed,
        title: title.trim() || undefined,
        feed_id: feedId === ':read_later' ? '' : feedId,
        published_at: publishedAt.trim() || undefined,
      })
      if (!res.ok || !res.data) {
        setError(res.error?.message || '保存网页失败，请检查链接。')
        return
      }
      const first = res.data.results?.[0]
      if (!first?.article_id) {
        setError(first?.error || '无法提取该网页正文。')
        return
      }
      invalidateRSS(client)
      void notify(`已保存到${feedId === ':read_later' ? '稍后读' : '指定订阅'}：${first.title || trimmed}`)
      onClose()
      onSaved?.(first.article_id, res.data.feed_id)
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存网页失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={next => { if (!next && !busy) onClose() }}>
      <DialogContent aria-describedby={undefined} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>保存网页</DialogTitle>
        </DialogHeader>
        <form className="flex min-h-0 flex-1 flex-col gap-4" onSubmit={event => {
          event.preventDefault()
          void handleSubmit()
        }}>
          <DialogBody className="space-y-3">
            <Field>
              <FieldLabel htmlFor="save-web-url">网页链接</FieldLabel>
              <Input
                id="save-web-url"
                type="url"
                required
                placeholder="https://example.com/article"
                disabled={busy}
                value={url}
                onChange={event => setUrl(event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="save-web-feed">保存到订阅</FieldLabel>
              <SearchableSelect
                id="save-web-feed"
                label="保存到订阅"
                className="w-full"
                disabled={busy}
                value={feedId}
                options={feedOptions}
                onValueChange={setFeedId}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="save-web-title">自定义标题（可选，留空自动提取）</FieldLabel>
              <Input
                id="save-web-title"
                disabled={busy}
                value={title}
                onChange={event => setTitle(event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="save-web-date">发布日期（可选，默认当前日期）</FieldLabel>
              <Input
                id="save-web-date"
                type="date"
                disabled={busy}
                value={publishedAt}
                onChange={event => setPublishedAt(event.target.value)}
              />
            </Field>
            {error && <FieldError>{error}</FieldError>}
          </DialogBody>
          <DialogFooter>
            <Button type="button" size="sm" variant="outline" disabled={busy} onClick={onClose}>{uiText('list_cancel')}</Button>
            <Button type="submit" size="sm" disabled={busy || !url.trim()}>{busy ? '正在抓取…' : '保存'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
