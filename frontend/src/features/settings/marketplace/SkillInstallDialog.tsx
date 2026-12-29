import { useLocale, useUI } from '@/i18n'
import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, CheckCircle2, ExternalLink, ShieldAlert, ShieldCheck, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FieldError } from '@/components/ui/field'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { native } from '@/lib/native'
import { notify } from '@/lib/notifications'
import { cn } from '@/lib/utils'
import { StatusBadge } from '../settings-primitives'
import { SkillFileTreeViewer } from './SkillFileTreeViewer'
import { MarketTranslationModeSwitch, TranslatedMarketText, useMarketAutoTranslate } from './useMarketTranslation'
import * as api from '../../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/api'

export interface SkillInstallTarget {
  source: string
  skillId: string
  name?: string
  repoUrl?: string
  marketUrl?: string
}

const AVATAR_TONES = [
  'bg-sky-500/12 text-sky-700 dark:text-sky-300',
  'bg-violet-500/12 text-violet-700 dark:text-violet-300',
  'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  'bg-amber-500/12 text-amber-700 dark:text-amber-300',
  'bg-rose-500/12 text-rose-700 dark:text-rose-300',
]

function avatarTone(seed: string) {
  let hash = 0
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  return AVATAR_TONES[hash % AVATAR_TONES.length]
}

export function SkillInstallDialog({
  target,
  onClose,
  onInstalled,
}: {
  target: SkillInstallTarget | null
  onClose: () => void
  onInstalled?: (name: string, isUpdate: boolean) => void
}) {
  const uiText = useUI()
  const locale = useLocale()
  const cache = useQueryClient()

  const preview = useQuery({
    queryKey: ['market-skill-preview', target?.source, target?.skillId],
    queryFn: () => api.PreviewMarketSkill(target!.source, target!.skillId),
    enabled: Boolean(target),
    retry: false,
    gcTime: 0,
    staleTime: 0,
  })

  const importId = preview.data?.skill.importId

  // 关闭时清理未提交的临时导入目录
  useEffect(() => {
    return () => {
      if (importId) {
        void api.CancelSkillImport(importId)
      }
    }
  }, [importId])

  const install = useMutation({
    mutationFn: async () => {
      if (!preview.data) return
      const saved = await api.SaveSkillPackage(preview.data.skill)
      return { saved, isUpdate: Boolean(preview.data.isUpdate) }
    },
    onSuccess: result => {
      if (!result) return
      void cache.invalidateQueries({ queryKey: ['ai-platform'] })
      void notify(
        result.isUpdate
          ? uiText('market_skillUpdated', { name: result.saved.name })
          : uiText('market_skillInstalled', { name: result.saved.name }),
      )
      onInstalled?.(result.saved.name, result.isUpdate)
      onClose()
    },
  })

  function handleClose() {
    if (install.isPending) return
    if (importId && !install.isSuccess) {
      void api.CancelSkillImport(importId)
    }
    install.reset()
    onClose()
  }

  const files = preview.data
    ? [
        { path: 'SKILL.md', size: preview.data.skill.markdown?.length ?? 0 },
        ...(preview.data.skill.resources ?? []).map(r => ({ path: r.path, size: r.size ?? 0 })),
      ]
    : []

  const audits = preview.data?.audit?.audits ?? []
  useMarketAutoTranslate([
    preview.data?.skill.description ?? '',
    ...audits.map(a => a.summary ?? ''),
  ])
  const repoUrl = preview.data?.repoUrl || target?.repoUrl
  const marketUrl = preview.data?.marketUrl || target?.marketUrl
  const displayName = preview.data?.skill.name || target?.name || target?.skillId || ''
  const letter = (displayName.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '')[0] || 'S').toUpperCase()

  return (
    <Dialog open={Boolean(target)} onOpenChange={open => { if (!open) handleClose() }}>
      {target && (
        <DialogContent aria-describedby={undefined} className="flex h-[min(86dvh,760px)] flex-col sm:max-w-4xl">
          <DialogHeader className="shrink-0 space-y-2 pb-1">
            <div className="flex items-start justify-between gap-3 pr-7">
              <div className="flex min-w-0 items-center gap-3">
                <span
                  aria-hidden="true"
                  className={cn(
                    'flex size-10 shrink-0 items-center justify-center rounded-xl text-sm font-semibold',
                    avatarTone(`${target.source}/${target.skillId}`),
                  )}
                >
                  {letter}
                </span>
                <div className="min-w-0 space-y-0.5">
                  <DialogTitle className="flex flex-wrap items-center gap-2 text-base">
                    <span className="truncate">{displayName}</span>
                    {preview.data?.isUpdate && (
                      <StatusBadge tone="active">{uiText('market_hasUpdate')}</StatusBadge>
                    )}
                    {preview.data?.hash && (
                      <span className="font-mono text-[11px] font-normal text-muted-foreground/80">
                        #{preview.data.hash.slice(0, 10)}
                      </span>
                    )}
                  </DialogTitle>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-muted-foreground">
                    <span className="font-mono">{target.source}</span>
                    {repoUrl && (
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
                        onClick={() => void native.openURL(repoUrl)}
                      >
                        <ExternalLink className="size-3" />
                        <span>{uiText('market_openRepo')}</span>
                      </button>
                    )}
                    {marketUrl && (
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
                        onClick={() => void native.openURL(marketUrl)}
                      >
                        <ExternalLink className="size-3" />
                        <span>{uiText('market_openMarketPage')}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <MarketTranslationModeSwitch />
            </div>

            {preview.data?.skill.description && (
              <TranslatedMarketText
                text={preview.data.skill.description}
                allowManual
                className="line-clamp-2 text-xs leading-relaxed text-muted-foreground"
                originalClassName="line-clamp-2"
              />
            )}
          </DialogHeader>

          <DialogBody className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden py-1">
            {preview.isPending ? (
              <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
                {uiText('market_loading')}
              </div>
            ) : preview.isError ? (
              <div className="rounded-lg border border-destructive/30 bg-destructive/8 p-4 text-sm text-destructive">
                {uiText('market_loadFailed')}
              </div>
            ) : preview.data ? (
              <>
                {/* 紧凑的一行第三方安全审计条（悬浮查看详情） */}
                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-[11px] font-medium text-muted-foreground">
                    {uiText('market_auditTitle')}
                  </span>
                  {audits.length === 0 ? (
                    <span className="text-[11px] text-muted-foreground/80">{uiText('market_auditEmpty')}</span>
                  ) : (
                    audits.map(entry => {
                      const passed = entry.status?.toLowerCase() === 'pass'
                      const label = entry.riskLevel || (passed ? uiText('market_auditPass') : uiText('market_auditFail'))
                      return (
                        <HoverCard key={entry.provider} openDelay={120} closeDelay={80}>
                          <HoverCardTrigger asChild>
                            <button
                              type="button"
                              className={cn(
                                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] transition-colors',
                                passed
                                  ? 'border-border/70 bg-muted/35 text-foreground/85 hover:bg-muted/70'
                                  : 'border-destructive/35 bg-destructive/8 text-destructive hover:bg-destructive/15',
                              )}
                            >
                              {passed ? (
                                <ShieldCheck className="size-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
                              ) : (
                                <ShieldAlert className="size-3 shrink-0 text-destructive" />
                              )}
                              <span className="font-medium">{entry.provider}</span>
                              <span className={cn('text-[10px]', passed ? 'text-muted-foreground' : 'font-semibold text-destructive')}>
                                {label}
                              </span>
                            </button>
                          </HoverCardTrigger>
                          <HoverCardContent align="start" className="w-72 space-y-1.5 p-3 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-foreground">{entry.provider}</span>
                              {entry.auditedAt && (
                                <span className="text-[11px] text-muted-foreground tabular-nums">
                                  {new Intl.DateTimeFormat(locale, { dateStyle: 'short' }).format(new Date(entry.auditedAt))}
                                </span>
                              )}
                            </div>
                            {entry.summary && (
                              <TranslatedMarketText
                                text={entry.summary}
                                allowManual
                                className="text-xs leading-relaxed text-foreground/85"
                              />
                            )}
                            <p className="border-t border-border/50 pt-1.5 text-[11px] text-muted-foreground">
                              {uiText('market_auditDisclaimer')}
                            </p>
                          </HoverCardContent>
                        </HoverCard>
                      )
                    })
                  )}
                </div>

                {/* 占满剩余空间的树形文件浏览器 */}
                <SkillFileTreeViewer
                  key={`${target.source}/${target.skillId}:${importId ?? ''}`}
                  files={files}
                  markdown={preview.data.skill.markdown}
                  loadFile={importId ? path => api.ReadSkillImportFile(importId, path) : undefined}
                  heightClass="min-h-0 flex-1"
                />

                {preview.data.nameConflict && (
                  <div className="flex shrink-0 items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/8 px-3 py-2 text-xs text-destructive">
                    <XCircle className="size-4 shrink-0" />
                    <span>{uiText('market_skillConflict')}</span>
                  </div>
                )}

                {install.isError && (
                  <FieldError className="shrink-0">
                    {install.error instanceof Error ? install.error.message : uiText('skillUI_check')}
                  </FieldError>
                )}
              </>
            ) : null}
          </DialogBody>

          <DialogFooter className="shrink-0 sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground">
              <AlertTriangle className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span className="truncate">{uiText('market_disclaimer')}</span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button type="button" size="sm" variant="outline" disabled={install.isPending} onClick={handleClose}>
                {uiText('list_cancel')}
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={!preview.data || preview.data.nameConflict || install.isPending}
                onClick={() => install.mutate()}
              >
                <CheckCircle2 className="size-3.5" />
                {install.isPending
                  ? uiText('market_installing')
                  : preview.data?.isUpdate
                    ? uiText('market_confirmUpdate')
                    : uiText('market_confirmInstall')}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  )
}
