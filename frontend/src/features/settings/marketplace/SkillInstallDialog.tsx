import { useLocale, useUI } from '@/i18n'
import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, CheckCircle2, ExternalLink, FileCode2, FileText, ShieldAlert, ShieldCheck, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FieldError } from '@/components/ui/field'
import { native } from '@/lib/native'
import { notify } from '@/lib/notifications'
import { cn } from '@/lib/utils'
import { StatusBadge } from '../settings-primitives'
import { MarketTranslationModeSwitch, TranslatedMarketText, useMarketAutoTranslate } from './useMarketTranslation'
import * as api from '../../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/api'
import type { SkillFilePreview } from '../../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/models'

export interface SkillInstallTarget {
  source: string
  skillId: string
  name?: string
  repoUrl?: string
  marketUrl?: string
}

function formatFileSize(bytes: number | undefined): string {
  if (!bytes || bytes <= 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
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
  const [selectedPath, setSelectedPath] = useState('SKILL.md')
  const [fileCache, setFileCache] = useState<Record<string, SkillFilePreview>>({})
  const [loadingFile, setLoadingFile] = useState(false)
  const [fileError, setFileError] = useState<string>()

  const preview = useQuery({
    queryKey: ['market-skill-preview', target?.source, target?.skillId],
    queryFn: () => api.PreviewMarketSkill(target!.source, target!.skillId),
    enabled: Boolean(target),
    retry: false,
    gcTime: 0,
    staleTime: 0,
  })

  const importId = preview.data?.skill.importId

  // 每次打开或切换目标时重置选中的文件
  useEffect(() => {
    setSelectedPath('SKILL.md')
    setFileCache({})
    setFileError(undefined)
  }, [target?.source, target?.skillId])

  // 关闭时清理未提交的临时导入目录
  useEffect(() => {
    return () => {
      if (importId) {
        void api.CancelSkillImport(importId)
      }
    }
  }, [importId])

  async function selectFile(path: string) {
    setSelectedPath(path)
    setFileError(undefined)
    if (path === 'SKILL.md' || !importId || fileCache[path]) return
    setLoadingFile(true)
    try {
      const res = await api.ReadSkillImportFile(importId, path)
      setFileCache(prev => ({ ...prev, [path]: res }))
    } catch {
      setFileError(uiText('skillUI_SkillFileUnreadable'))
    } finally {
      setLoadingFile(false)
    }
  }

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

  const activeFile: SkillFilePreview | null =
    selectedPath === 'SKILL.md' && preview.data
      ? { path: 'SKILL.md', content: preview.data.skill.markdown, size: preview.data.skill.markdown.length }
      : fileCache[selectedPath] ?? null

  const audits = preview.data?.audit?.audits ?? []
  useMarketAutoTranslate([
    preview.data?.skill.description ?? '',
    ...audits.map(a => a.summary ?? ''),
  ])
  const repoUrl = preview.data?.repoUrl || target?.repoUrl
  const marketUrl = preview.data?.marketUrl || target?.marketUrl

  return (
    <Dialog open={Boolean(target)} onOpenChange={open => { if (!open) handleClose() }}>
      {target && (
        <DialogContent aria-describedby={undefined} className="sm:max-w-4xl">
          <DialogHeader>
            <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
              <DialogTitle className="flex flex-wrap items-center gap-2">
                <span>{preview.data?.isUpdate ? uiText('market_skillUpdateTitle') : uiText('market_skillPreviewTitle')}</span>
                <span className="font-mono text-xs font-normal text-muted-foreground">
                  {target.source}/{target.skillId}
                </span>
              </DialogTitle>
              <MarketTranslationModeSwitch />
            </div>
          </DialogHeader>

          <DialogBody className="space-y-4">
            {/* 免责声明与来源跳转 */}
            <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-amber-500/30 bg-amber-500/8 px-3.5 py-2.5 text-xs">
              <div className="flex min-w-0 items-start gap-2">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <p className="leading-relaxed text-foreground/90">{uiText('market_disclaimer')}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {repoUrl && (
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => void native.openURL(repoUrl)}
                  >
                    <ExternalLink className="size-3" />
                    {uiText('market_openRepo')}
                  </Button>
                )}
                {marketUrl && (
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    onClick={() => void native.openURL(marketUrl)}
                  >
                    <ExternalLink className="size-3" />
                    {uiText('market_openMarketPage')}
                  </Button>
                )}
              </div>
            </div>

            {preview.isPending ? (
              <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
                {uiText('market_loading')}
              </div>
            ) : preview.isError ? (
              <div className="rounded-lg border border-destructive/30 bg-destructive/8 p-4 text-sm text-destructive">
                {uiText('market_loadFailed')}
              </div>
            ) : preview.data ? (
              <>
                {/* 技能摘要与 Hash */}
                <div className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-border/70 bg-muted/20 px-3.5 py-2.5">
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold">{preview.data.skill.name}</span>
                      {preview.data.isUpdate && <StatusBadge tone="active">{uiText('market_hasUpdate')}</StatusBadge>}
                      {preview.data.hash && (
                        <span className="font-mono text-[11px] text-muted-foreground">
                          #{preview.data.hash.slice(0, 12)}
                        </span>
                      )}
                    </div>
                    {preview.data.skill.description && (
                      <TranslatedMarketText
                        text={preview.data.skill.description}
                        allowManual
                        className="text-xs leading-relaxed text-muted-foreground"
                      />
                    )}
                  </div>
                </div>

                {/* 第三方审计结果 */}
                <div className="space-y-2 rounded-lg border border-border/70 bg-card p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground">{uiText('market_auditTitle')}</span>
                    <span className="text-[11px] text-muted-foreground">{uiText('market_auditDisclaimer')}</span>
                  </div>
                  {audits.length === 0 ? (
                    <p className="text-xs text-muted-foreground">{uiText('market_auditEmpty')}</p>
                  ) : (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {audits.map(entry => {
                        const passed = entry.status?.toLowerCase() === 'pass'
                        return (
                          <div
                            key={entry.provider}
                            className="flex items-start gap-2 rounded-md border border-border/60 bg-muted/20 px-2.5 py-2 text-xs"
                          >
                            {passed ? (
                              <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-destructive" />
                            )}
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-medium text-foreground">{entry.provider}</span>
                                <StatusBadge tone={passed ? 'active' : 'error'}>
                                  {entry.riskLevel || (passed ? uiText('market_auditPass') : uiText('market_auditFail'))}
                                </StatusBadge>
                              </div>
                              {entry.summary && (
                                <TranslatedMarketText
                                  text={entry.summary}
                                  allowManual
                                  className="line-clamp-2 text-[11px] leading-relaxed text-muted-foreground"
                                  originalClassName="line-clamp-2"
                                />
                              )}
                              {entry.auditedAt && (
                                <p className="text-[10px] text-muted-foreground/80 tabular-nums">
                                  {new Intl.DateTimeFormat(locale, { dateStyle: 'short' }).format(new Date(entry.auditedAt))}
                                </p>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>

                {/* 左侧文件树 + 右侧只读内容预览 */}
                <div className="grid h-[340px] min-h-0 overflow-hidden rounded-lg border border-border/75 bg-card sm:grid-cols-[210px_minmax(0,1fr)]">
                  <div className="flex min-h-0 flex-col border-b border-border/60 bg-muted/20 sm:border-r sm:border-b-0">
                    <div className="border-b border-border/50 px-3 py-2 text-[11px] font-medium text-muted-foreground">
                      {uiText('market_skillFiles')} ({files.length})
                    </div>
                    <div className="min-h-0 flex-1 overflow-auto p-1.5">
                      <ul className="space-y-0.5">
                        {files.map(file => {
                          const active = selectedPath === file.path
                          const isMD = file.path.toLowerCase().endsWith('.md')
                          return (
                            <li key={file.path}>
                              <button
                                type="button"
                                onClick={() => void selectFile(file.path)}
                                className={cn(
                                  'flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors',
                                  active
                                    ? 'bg-primary/12 font-medium text-primary'
                                    : 'text-foreground/85 hover:bg-muted/60',
                                )}
                              >
                                <span className="flex min-w-0 items-center gap-1.5">
                                  {isMD ? <FileText className="size-3.5 shrink-0" /> : <FileCode2 className="size-3.5 shrink-0" />}
                                  <span className="truncate font-mono text-[11px]" title={file.path}>{file.path}</span>
                                </span>
                                <span className="shrink-0 font-mono text-[10px] text-muted-foreground tabular-nums">
                                  {formatFileSize(file.size)}
                                </span>
                              </button>
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                  </div>

                  <div className="flex min-h-0 flex-col bg-background">
                    <div className="flex items-center justify-between gap-2 border-b border-border/50 px-3 py-2">
                      <span className="truncate font-mono text-xs font-medium text-foreground">{selectedPath}</span>
                      {activeFile?.truncated && (
                        <span className="text-[11px] text-amber-600 dark:text-amber-400">{uiText('market_skillTruncated')}</span>
                      )}
                    </div>
                    <div className="min-h-0 flex-1 overflow-auto p-3">
                      {loadingFile ? (
                        <p className="text-xs text-muted-foreground">{uiText('market_loading')}</p>
                      ) : fileError ? (
                        <FieldError>{fileError}</FieldError>
                      ) : activeFile?.binary ? (
                        <p className="text-xs text-muted-foreground">{uiText('market_skillBinaryFile')}</p>
                      ) : (
                        <pre className="select-text whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-foreground/90">
                          {activeFile?.content ?? ''}
                        </pre>
                      )}
                    </div>
                  </div>
                </div>

                {preview.data.nameConflict && (
                  <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/8 px-3 py-2 text-xs text-destructive">
                    <XCircle className="size-4 shrink-0" />
                    <span>{uiText('market_skillConflict')}</span>
                  </div>
                )}

                {install.isError && (
                  <FieldError>
                    {install.error instanceof Error ? install.error.message : uiText('skillUI_check')}
                  </FieldError>
                )}
              </>
            ) : null}
          </DialogBody>

          <DialogFooter>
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
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  )
}
