import { useUI } from '@/i18n'
import { RotateCcw, SlidersHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { useNavigation } from '@/features/categories/use-navigation'
import { useWorkspace } from '@/stores/workspace'
import { briefingOptions, TODAY_MODULES, type TodayModuleId } from './today-types'

export function TodayCustomizeDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const t = useUI()
  const preferences = useWorkspace(s => s.preferences)
  const patch = useWorkspace(s => s.patch)
  const nav = useNavigation().data

  if (!preferences) return null

  const hiddenSet = new Set<string>(preferences.today_hidden_modules ?? [])
  const excludedCategories = preferences.today_excluded_categories ?? []
  const excludedFeeds = preferences.today_excluded_feeds ?? []
  const refreshHours = String(preferences.today_briefing_refresh_hours ?? 0)

  const toggleModule = (id: TodayModuleId, visible: boolean) => {
    const next = new Set(hiddenSet)
    if (visible) next.delete(id)
    else next.add(id)
    patch({ today_hidden_modules: Array.from(next) })
  }

  const categoryOptions = (nav?.categories ?? []).map(cat => ({
    value: cat.id,
    label: cat.name,
  }))

  const feedOptions = (nav?.feeds ?? []).map(feed => ({
    value: feed.id,
    label: feed.title,
  }))

  const toggleExclusion = (current: string[], id: string, key: 'today_excluded_categories' | 'today_excluded_feeds') => {
    const next = current.includes(id) ? current.filter(item => item !== id) : [...current, id]
    patch({ [key]: next })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <SlidersHorizontal className="size-4 text-primary" />
            <span>自定义 Today</span>
          </DialogTitle>
        </DialogHeader>
        <DialogBody className="space-y-5 pt-1">
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">显示模块</h3>
              {hiddenSet.size > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1 px-2 text-xs text-muted-foreground"
                  onClick={() => patch({ today_hidden_modules: [] })}
                >
                  <RotateCcw className="size-3" />
                  全部显示
                </Button>
              )}
            </div>
            <div className="divide-y divide-border/50 rounded-xl border border-border/70 bg-card/50">
              {TODAY_MODULES.map(mod => {
                const visible = !hiddenSet.has(mod.id)
                return (
                  <label
                    key={mod.id}
                    className="flex cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 transition-colors hover:bg-muted/40"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-foreground">{mod.label}</div>
                      <div className="text-xs text-muted-foreground">{mod.description}</div>
                    </div>
                    <Switch
                      checked={visible}
                      aria-label={`显示${mod.label}`}
                      onCheckedChange={checked => toggleModule(mod.id, checked)}
                    />
                  </label>
                )
              })}
            </div>
          </section>

          <Separator />

          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">简报与内容过滤</h3>

            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-sm font-medium text-foreground">AI 简报自动刷新</div>
                <div className="text-xs text-muted-foreground">查看今天且有新文章时按小时自动更新</div>
              </div>
              <div className="w-44 shrink-0">
                <SearchableSelect
                  label="AI 简报自动刷新频率"
                  value={refreshHours}
                  options={briefingOptions(t)}
                  onValueChange={v => patch({ today_briefing_refresh_hours: Number(v) || 0 })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-sm font-medium text-foreground">排除分类</div>
              <SearchableSelect
                label="排除不进入 Today 的分类"
                multipleDisplay="tags"
                placeholder="选择不参与 Today 的分类"
                value={excludedCategories}
                options={categoryOptions}
                onValueChange={id => toggleExclusion(excludedCategories, id, 'today_excluded_categories')}
              />
            </div>

            <div className="space-y-1.5">
              <div className="text-sm font-medium text-foreground">排除订阅源</div>
              <SearchableSelect
                label="排除不进入 Today 的订阅源"
                multipleDisplay="tags"
                placeholder="选择不参与 Today 的订阅源"
                value={excludedFeeds}
                options={feedOptions}
                onValueChange={id => toggleExclusion(excludedFeeds, id, 'today_excluded_feeds')}
              />
            </div>
          </section>
        </DialogBody>
      </DialogContent>
    </Dialog>
  )
}
