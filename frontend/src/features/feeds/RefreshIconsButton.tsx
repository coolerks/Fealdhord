import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/features/settings/settings-primitives'
import { useUI } from '@/i18n'
import { invalidateRSS } from '@/lib/refresh'
import { rssAPI } from '@/lib/rss-api'

const key = ['feed-icon-refresh']
export function RefreshIconsButton({ disabled }: { disabled: boolean }) {
  const t = useUI()
  const client = useQueryClient()
  const [open, setOpen] = useState(false)
  const status = useQuery({
    queryKey: key,
    queryFn: () => rssAPI.refreshIcons('status'),
    refetchInterval: query => query.state.data?.running ? 500 : false,
    refetchOnMount: 'always',
  })
  const action = useMutation({
    mutationFn: (command: 'start' | 'cancel') => rssAPI.refreshIcons(command),
    onSuccess: async progress => {
      await client.cancelQueries({ queryKey: key })
      client.setQueryData(key, progress)
    },
  })
  const p = status.data
  useEffect(() => {
    if (p?.updated && !p.running) invalidateRSS(client)
  }, [client, p])
  return <>
    <Button variant="outline" size="sm" disabled={action.isPending || (!p?.running && disabled)}
      onClick={() => p?.running ? action.mutate('cancel') : setOpen(true)}>
      {p?.running ? t('list_cancel') : t('feed_refreshIcons')}
    </Button>
    <span role="status" className="text-xs text-muted-foreground">
      {(action.isError || status.isError || p?.failed) && t('feed_iconsFailed')}
      {p?.cancelled && t('feed_iconsCancelled')}
      {p && (p.total > 0 || p.running || action.isSuccess) && t('feed_iconsProgress', {
        done: p.updated + p.kept, total: p.total, updated: p.updated, kept: p.kept,
      })}
    </span>
    <ConfirmDialog open={open} onOpenChange={setOpen} title={t('feed_refreshIcons')}
      description={t('feed_iconsScope')} confirmLabel={t('feed_refreshIcons')}
      destructive={false} busy={action.isPending}
      onConfirm={() => { setOpen(false); action.mutate('start') }} />
  </>
}
