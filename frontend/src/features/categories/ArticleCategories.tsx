import { useUI } from '@/i18n'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { TabsTrigger } from '@/components/ui/tabs'
import type { ComponentProps } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FieldError } from '@/components/ui/field'
import { SettingCard, SettingEmpty, SettingRow, StatusBadge } from '@/features/settings/settings-primitives'
import { articleQueryKey } from '@/lib/library'
import { navigationAPI, navigationQueryKey } from '@/lib/navigation-api'
import { categoryIcons } from './category-icons'
import { useNavigation } from './use-navigation'

type Props = {
  articleID: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onCloseAutoFocus?: ComponentProps<typeof DialogContent>['onCloseAutoFocus']
}

export function ArticleCategories({ articleID, open, onOpenChange, onCloseAutoFocus }: Props) {
  const uiText = useUI()
  const client = useQueryClient()
  const navigation = useNavigation()
  const key = ['article-memberships', articleID]
  const query = useQuery({ queryKey: key, queryFn: () => navigationAPI.memberships(articleID), enabled: open, retry: false })
  const mutation = useMutation({
    mutationFn: ({ id, state }: { id: string; state: string }) => navigationAPI.setMembership(articleID, id, state),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: key })
      void client.invalidateQueries({ queryKey: navigationQueryKey })
      void client.invalidateQueries({ queryKey: articleQueryKey })
    },
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined} onCloseAutoFocus={onCloseAutoFocus} className="flex max-h-[75dvh] flex-col sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{uiText('cat_article')}</DialogTitle>
        </DialogHeader>
        {query.isPending && <p role="status" className="text-[13px] text-muted-foreground">{uiText('cat_loading')}</p>}
        {query.isError && (
          <div className="flex items-center justify-between gap-2">
            <FieldError>{uiText('cat_failed')}</FieldError>
            <Button size="sm" variant="outline" onClick={() => { void query.refetch() }}>{uiText('reader_retry')}</Button>
          </div>
        )}
        {query.data && query.data.length > 0 && (
          <DialogBody>
            <SettingCard>
              {query.data.map(item => {
                const category = navigation.data?.categories?.find(entry => entry.id === item.category_id)
                const icon = categoryIcons.find(name => name === category?.icon) ?? 'folder'
                const color = category?.color && /^#[a-f0-9]{6}$/i.test(category.color) ? category.color : undefined
                return (
                  <SettingRow key={item.category_id} className="px-3 py-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="inline-flex shrink-0 text-muted-foreground" style={{ color }}>
                        <AnimatedGlyph meaning={icon} className="size-4 [&_svg]:size-4" />
                      </span>
                      <span id={`membership-${item.category_id}`} className="truncate text-[13px] font-medium">
                        {category?.name ?? uiText('categories')}
                      </span>
                      {item.effective && <StatusBadge tone="active">{uiText('cat_included')}</StatusBadge>}
                    </div>
                    <ChoiceTabs
                      disabled={mutation.isPending}
                      aria-labelledby={`membership-${item.category_id}`}
                      value={item.manual}
                      onValueChange={state => { if (state) mutation.mutate({ id: item.category_id, state }) }}
                    >
                      <TabsTrigger value="auto"><AnimatedGlyph meaning="refresh" />{uiText('hub_auto')}</TabsTrigger>
                      <TabsTrigger value="included"><AnimatedGlyph meaning="plus" />{uiText('cat_include')}</TabsTrigger>
                      <TabsTrigger value="excluded"><AnimatedGlyph meaning="x" />{uiText('cat_exclude')}</TabsTrigger>
                    </ChoiceTabs>
                  </SettingRow>
                )
              })}
            </SettingCard>
          </DialogBody>
        )}
        {query.isSuccess && !query.data.length && <SettingEmpty icon={<AnimatedGlyph meaning="folder-tree" />} title={uiText('cat_none')} />}
        {mutation.error && <FieldError>{mutation.error.message}</FieldError>}
      </DialogContent>
    </Dialog>
  )
}
