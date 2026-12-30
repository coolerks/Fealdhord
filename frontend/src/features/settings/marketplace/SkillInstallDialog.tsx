import { useLocale, useUI } from '@/i18n'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  BadgeCheck,
  CheckCircle2,
  ChevronLeft,
  ExternalLink,
  FileCode2,
  FolderTree,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import { SemanticButton } from '@/components/semantic-button'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FieldError } from '@/components/ui/field'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { ChatMarkdown } from '@/features/chat/ChatMarkdown'
import { native } from '@/lib/native'
import { notify } from '@/lib/notifications'
import { cn } from '@/lib/utils'
import { useSettingsOverlay } from '../settings-header-context'
import { ConfirmDialog, StatusBadge } from '../settings-primitives'
import { SkillFileTreeViewer } from './SkillFileTreeViewer'
import {
  MarketTranslationModeSwitch,
  TranslatedMarketText,
  useMarketAutoTranslate,
  useMarketTranslatedLookup,
} from './useMarketTranslation'
import * as api from '../../../../bindings/github.com/coolerks/Fealdhord/internal/appagent/api'

export interface SkillInstallTarget {
  source: string
  skillId: string
  name?: string
  repoUrl?: string
  marketUrl?: string
  installs?: number
  isOfficial?: boolean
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

function formatCompact(n: number, locale: string): string {
  try {
    return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(n)
  } catch {
    return String(n)
  }
}

/** 去除 SKILL.md 顶部的 YAML frontmatter，便于概览页直接用 Markdown 渲染正文。 */
function stripFrontmatter(markdown: string): string {
  const trimmed = markdown.replace(/^\uFEFF/, '')
  const match = trimmed.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/)
  if (!match) return trimmed
  return trimmed.slice(match[0].length).trimStart()
}

interface MarkdownSegment {
  kind: 'code' | 'prose'
  text: string
}

/**
 * 将 Markdown 按围栏代码块（``` / ~~~）与自然段落拆分，
 * 翻译时仅翻译自然语言段落，完整保护代码块与命令不被译坏。
 */
function splitMarkdownSegments(markdown: string): MarkdownSegment[] {
  const lines = markdown.split(/\r?\n/)
  const segments: MarkdownSegment[] = []
  let inFence = false
  let fenceMarker = ''
  let buf: string[] = []

  const flushProse = () => {
    const raw = buf.join('\n').trim()
    buf = []
    if (!raw) return
    for (const para of raw.split(/\n{2,}/)) {
      const cleaned = para.trim()
      if (cleaned) segments.push({ kind: 'prose', text: cleaned })
    }
  }

  for (const line of lines) {
    const trimmed = line.trimStart()
    if (!inFence) {
      const open = trimmed.match(/^(`{3,}|~{3,})/)
      if (open) {
        flushProse()
        inFence = true
        fenceMarker = open[1][0].repeat(open[1].length)
        buf.push(line)
      } else {
        buf.push(line)
      }
    } else {
      buf.push(line)
      if (trimmed.startsWith(fenceMarker) && trimmed.slice(fenceMarker.length).trim() === '') {
        segments.push({ kind: 'code', text: buf.join('\n') })
        buf = []
        inFence = false
        fenceMarker = ''
      }
    }
  }
  if (buf.length > 0) {
    if (inFence) {
      segments.push({ kind: 'code', text: buf.join('\n') })
    } else {
      flushProse()
    }
  }
  return segments
}

export function SkillMarketDetailView({
  target,
  onBack,
  onInstalled,
  inDialog = false,
}: {
  target: SkillInstallTarget
  onBack?: () => void
  onInstalled?: (name: string, isUpdate: boolean) => void
  inDialog?: boolean
}) {
  const uiText = useUI()
  const locale = useLocale()
  const cache = useQueryClient()
  const { overlayHost } = useSettingsOverlay()
  const [activeTab, setActiveTab] = useState<'overview' | 'files'>('overview')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [showStickyHero, setShowStickyHero] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const heroRef = useRef<HTMLDivElement>(null)

  const preview = useQuery({
    queryKey: ['market-skill-preview', target.source, target.skillId],
    queryFn: () => api.PreviewMarketSkill(target.source, target.skillId),
    retry: false,
    gcTime: 0,
    staleTime: 0,
  })

  const importId = preview.data?.skill.importId

  // 离开详情页或关闭弹窗时清理未提交的临时导入目录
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
      setConfirmOpen(false)
      void cache.invalidateQueries({ queryKey: ['ai-platform'] })
      void notify(
        result.isUpdate
          ? uiText('market_skillUpdated', { name: result.saved.name })
          : uiText('market_skillInstalled', { name: result.saved.name }),
      )
      onInstalled?.(result.saved.name, result.isUpdate)
      onBack?.()
    },
  })

  const handleBack = useCallback(() => {
    if (install.isPending) return
    if (importId && !install.isSuccess) {
      void api.CancelSkillImport(importId)
    }
    install.reset()
    onBack?.()
  }, [importId, install, onBack])

  const useOverlayShell = !inDialog && Boolean(overlayHost)

  useEffect(() => {
    const hero = heroRef.current
    const root = scrollRef.current
    if (!useOverlayShell || !hero || !root || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      entries => {
        const entry = entries[0]
        if (entry) setShowStickyHero(!entry.isIntersecting)
      },
      { root, threshold: 0 },
    )
    observer.observe(hero)
    return () => observer.disconnect()
  }, [useOverlayShell])

  const files = useMemo(
    () =>
      preview.data
        ? [
            { path: 'SKILL.md', size: preview.data.skill.markdown?.length ?? 0 },
            ...(preview.data.skill.resources ?? []).map(r => ({ path: r.path, size: r.size ?? 0 })),
          ]
        : [],
    [preview.data],
  )

  const audits = useMemo(() => {
    const raw = preview.data?.audit?.audits ?? []
    return [...raw].sort((a, b) => {
      const aPass = a.status?.toLowerCase() === 'pass' ? 1 : 0
      const bPass = b.status?.toLowerCase() === 'pass' ? 1 : 0
      return aPass - bPass
    })
  }, [preview.data?.audit?.audits])

  const skillMarkdown = preview.data?.skill.markdown ?? ''
  const readmeBody = useMemo(() => (skillMarkdown ? stripFrontmatter(skillMarkdown) : ''), [skillMarkdown])
  const readmeSegments = useMemo(() => (readmeBody ? splitMarkdownSegments(readmeBody) : []), [readmeBody])
  const translatableProseBlocks = useMemo(
    () =>
      readmeSegments
        .filter(seg => seg.kind === 'prose')
        .map(seg => seg.text)
        .slice(0, 40),
    [readmeSegments],
  )

  // 优先翻译简介与第三方安全审计摘要，再翻译 SKILL.md 正文，确保首屏侧栏更快出译文
  useMarketAutoTranslate([
    preview.data?.skill.description ?? '',
    ...audits.map(a => a.summary ?? ''),
  ])
  useMarketAutoTranslate(activeTab === 'overview' ? translatableProseBlocks : [])

  const translationLookup = useMarketTranslatedLookup()
  const readmeTranslating =
    translationLookup.mode !== 'off' &&
    translatableProseBlocks.some(block => translationLookup.isPending(block))

  const translatedMarkdown = useMemo(() => {
    if (translationLookup.mode !== 'translated') return readmeBody
    return readmeSegments
      .map(seg => (seg.kind === 'prose' ? (translationLookup.get(seg.text) ?? seg.text) : seg.text))
      .join('\n\n')
  }, [readmeBody, readmeSegments, translationLookup])

  const repoUrl = preview.data?.repoUrl || target.repoUrl
  const marketUrl = preview.data?.marketUrl || target.marketUrl
  const displayName = preview.data?.skill.name || target.name || target.skillId
  const letter = (displayName.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '')[0] || 'S').toUpperCase()
  const passedAudits = audits.filter(a => a.status?.toLowerCase() === 'pass').length
  const failedAudits = audits.length - passedAudits
  const canInstall = Boolean(preview.data && !preview.data.nameConflict && !install.isPending)

  const installLabel = install.isPending
    ? uiText('market_installing')
    : preview.data?.isUpdate
      ? uiText('market_update')
      : uiText('market_install')

  const mainContent = (
    <div className="space-y-5">
      {/* 独立渲染（无覆盖层宿主且非弹窗）时的后备顶栏 */}
      {!inDialog && !useOverlayShell && (
        <div className="flex items-center justify-between gap-2">
          {onBack ? (
            <SemanticButton
              icon={ChevronLeft}
              meaning="chevron-left"
              label={uiText('market_back')}
              disabled={install.isPending}
              onClick={handleBack}
            />
          ) : (
            <span />
          )}
          <MarketTranslationModeSwitch />
        </div>
      )}

      {/* App Store 风格 Hero 头区 */}
      <div ref={heroRef} className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-1 items-start gap-4">
          <span
            aria-hidden="true"
            className={cn(
              'flex size-14 shrink-0 items-center justify-center rounded-2xl text-xl font-semibold',
              avatarTone(`${target.source}/${target.skillId}`),
            )}
          >
            {letter}
          </span>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-xl font-semibold tracking-tight text-foreground">{displayName}</h2>
              {target.isOfficial && (
                <SimpleTooltip content={uiText('market_verified')}>
                  <BadgeCheck className="size-4.5 shrink-0 text-sky-500" />
                </SimpleTooltip>
              )}
              {preview.data?.isUpdate && <StatusBadge tone="active">{uiText('market_hasUpdate')}</StatusBadge>}
            </div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
              <span className="font-mono">{target.source}</span>
              {preview.data?.hash && (
                <span className="font-mono text-[11px] text-muted-foreground/75">
                  #{preview.data.hash.slice(0, 10)}
                </span>
              )}
            </div>
            {preview.data?.skill.description && (
              <TranslatedMarketText
                text={preview.data.skill.description}
                allowManual
                className="line-clamp-2 pt-0.5 text-xs leading-relaxed text-muted-foreground"
                originalClassName="line-clamp-2"
              />
            )}
          </div>
        </div>

        {/* 右上角主行动区（常规按钮形状） */}
        <div className="flex shrink-0 items-center gap-2 sm:pt-0.5">
          {repoUrl && (
            <SimpleTooltip content={uiText('market_openRepo')}>
              <Button
                type="button"
                size="icon-sm"
                variant="outline"
                aria-label={uiText('market_openRepo')}
                onClick={() => void native.openURL(repoUrl)}
              >
                <ExternalLink className="size-3.5" />
              </Button>
            </SimpleTooltip>
          )}
          <Button
            type="button"
            size="sm"
            disabled={!canInstall}
            onClick={() => setConfirmOpen(true)}
          >
            <CheckCircle2 className="size-3.5" />
            {installLabel}
          </Button>
        </div>
      </div>

      {/* App Store 式横向指标条 */}
      {preview.data && (
        <div className="flex flex-wrap items-center divide-x divide-border/70 border-y border-border/60 py-2.5 text-xs">
          {target.installs ? (
            <div className="flex flex-col gap-0.5 pr-5">
              <span className="text-[10px] text-muted-foreground">{uiText('market_metricInstalls')}</span>
              <span className="font-semibold text-foreground tabular-nums">
                {formatCompact(target.installs, locale)}
              </span>
            </div>
          ) : null}

          <div className={cn('flex flex-col gap-0.5', target.installs ? 'px-5' : 'pr-5')}>
            <span className="text-[10px] text-muted-foreground">{uiText('market_metricAudit')}</span>
            {audits.length === 0 ? (
              <span className="font-medium text-muted-foreground">—</span>
            ) : failedAudits > 0 ? (
              <span className="inline-flex items-center gap-1 font-semibold text-destructive tabular-nums">
                <ShieldAlert className="size-3.5" />
                {passedAudits}/{audits.length} · {uiText('market_auditFail')}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                <ShieldCheck className="size-3.5" />
                {passedAudits}/{audits.length} {uiText('market_auditPass')}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('files')}
            className="flex flex-col gap-0.5 px-5 text-left transition-colors hover:text-primary"
          >
            <span className="text-[10px] text-muted-foreground">{uiText('market_metricFiles')}</span>
            <span className="font-semibold text-foreground tabular-nums">{files.length}</span>
          </button>

          <div className="flex min-w-0 flex-col gap-0.5 pl-5">
            <span className="text-[10px] text-muted-foreground">{uiText('market_metricSource')}</span>
            {repoUrl ? (
              <button
                type="button"
                onClick={() => void native.openURL(repoUrl)}
                className="truncate font-mono text-xs font-medium text-foreground transition-colors hover:text-primary"
              >
                {target.source}
              </button>
            ) : (
              <span className="truncate font-mono text-xs font-medium text-foreground">{target.source}</span>
            )}
          </div>
        </div>
      )}

      {preview.isPending ? (
        <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
          {uiText('market_loading')}
        </div>
      ) : preview.isError ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/8 p-4 text-sm text-destructive">
          <span>{uiText('market_loadFailed')}</span>
          <Button type="button" size="xs" variant="outline" onClick={() => void preview.refetch()}>
            {uiText('reader_retry')}
          </Button>
        </div>
      ) : preview.data ? (
        <>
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

          {/* VS Code / IDEA 风格下划线 Tab */}
          <div className="flex items-center justify-between gap-4 border-b border-border/65">
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className={cn(
                  'relative inline-flex items-center gap-1.5 pb-2.5 text-xs font-medium transition-colors',
                  activeTab === 'overview'
                    ? 'text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <FileCode2 className="size-3.5" />
                <span>{uiText('market_overviewTab')}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('files')}
                className={cn(
                  'relative inline-flex items-center gap-1.5 pb-2.5 text-xs font-medium transition-colors',
                  activeTab === 'files'
                    ? 'text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <FolderTree className="size-3.5" />
                <span>{uiText('market_filesTab')}</span>
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-foreground/[0.08] px-1 text-[10px] tabular-nums">
                  {files.length}
                </span>
              </button>
            </div>
            {activeTab === 'overview' && readmeTranslating && (
              <span className="inline-flex items-center gap-1.5 pb-2 text-[11px] text-muted-foreground">
                <Loader2 className="size-3 animate-spin" />
                {uiText('market_transTranslating')}
              </span>
            )}
          </div>

          {activeTab === 'overview' ? (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_270px]">
              {/* 左侧主区：Markdown 渲染 SKILL.md 正文（支持原文 / 译文 / 双语，保护代码块） */}
              <div className="min-w-0 select-text rounded-xl border border-border/60 bg-card/60 p-5">
                {!readmeBody ? (
                  <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-foreground/90">
                    {preview.data.skill.markdown}
                  </pre>
                ) : translationLookup.mode === 'bilingual' ? (
                  <div className="space-y-3">
                    {readmeSegments.map((seg, idx) => {
                      if (seg.kind === 'code') {
                        return <ChatMarkdown key={idx} text={seg.text} streaming={false} />
                      }
                      const translated = translationLookup.get(seg.text)
                      const hasDiff = Boolean(translated && translated !== seg.text)
                      return (
                        <div key={idx} className="space-y-1.5">
                          <ChatMarkdown text={hasDiff ? translated! : seg.text} streaming={false} />
                          {hasDiff && (
                            <div className="border-l-2 border-border/70 pl-3 opacity-75">
                              <ChatMarkdown text={seg.text} streaming={false} />
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <ChatMarkdown
                    text={translationLookup.mode === 'translated' ? translatedMarkdown : readmeBody}
                    streaming={false}
                  />
                )}
              </div>

              {/* 右侧元信息侧栏：安全审计 + 精简外链 */}
              <aside className="space-y-5">
                <section className="space-y-2.5">
                  <h3 className="text-xs font-semibold text-foreground">{uiText('market_auditTitle')}</h3>
                  {audits.length === 0 ? (
                    <p className="text-xs text-muted-foreground">{uiText('market_auditEmpty')}</p>
                  ) : (
                    <div className="space-y-2">
                      {audits.map(entry => {
                        const passed = entry.status?.toLowerCase() === 'pass'
                        const label = entry.riskLevel || (passed ? uiText('market_auditPass') : uiText('market_auditFail'))
                        return (
                          <div
                            key={entry.provider}
                            className={cn(
                              'space-y-1 rounded-lg border p-2.5 text-xs',
                              passed
                                ? 'border-border/60 bg-card/60'
                                : 'border-destructive/35 bg-destructive/6',
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-foreground">
                                {passed ? (
                                  <ShieldCheck className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                ) : (
                                  <ShieldAlert className="size-3.5 shrink-0 text-destructive" />
                                )}
                                <span className="truncate">{entry.provider}</span>
                              </span>
                              <StatusBadge tone={passed ? 'active' : 'error'}>{label}</StatusBadge>
                            </div>
                            {entry.summary && (
                              <TranslatedMarketText
                                text={entry.summary}
                                allowManual
                                className="text-[11px] leading-relaxed text-muted-foreground"
                              />
                            )}
                            {entry.auditedAt && (
                              <p className="text-[10px] text-muted-foreground/75 tabular-nums">
                                {new Intl.DateTimeFormat(locale, { dateStyle: 'short' }).format(new Date(entry.auditedAt))}
                              </p>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                  <p className="text-[11px] leading-relaxed text-muted-foreground/80">
                    {uiText('market_auditDisclaimer')}
                  </p>
                </section>

                {(repoUrl || marketUrl) && (
                  <section className="flex flex-col gap-2 border-t border-border/60 pt-4 text-xs">
                    {repoUrl && (
                      <button
                        type="button"
                        onClick={() => void native.openURL(repoUrl)}
                        className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground"
                      >
                        <ExternalLink className="size-3.5" />
                        <span>{uiText('market_openRepo')}</span>
                      </button>
                    )}
                    {marketUrl && (
                      <button
                        type="button"
                        onClick={() => void native.openURL(marketUrl)}
                        className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground"
                      >
                        <ExternalLink className="size-3.5" />
                        <span>{uiText('market_openMarketPage')}</span>
                      </button>
                    )}
                  </section>
                )}
              </aside>
            </div>
          ) : (
            <SkillFileTreeViewer
              key={`${target.source}/${target.skillId}:${importId ?? ''}`}
              files={files}
              markdown={preview.data.skill.markdown}
              loadFile={importId ? path => api.ReadSkillImportFile(importId, path) : undefined}
              heightClass={inDialog ? 'h-[440px]' : 'h-[min(62vh,560px)]'}
            />
          )}
        </>
      ) : null}

      {/* 点击「安装 / 更新」后的极简二次确认小弹窗 */}
      <ConfirmDialog
        open={confirmOpen}
        title={
          preview.data?.isUpdate
            ? uiText('market_confirmUpdateDialogTitle', { name: displayName })
            : uiText('market_confirmDialogTitle', { name: displayName })
        }
        description={uiText('market_disclaimer')}
        confirmLabel={preview.data?.isUpdate ? uiText('market_confirmUpdate') : uiText('market_confirmInstall')}
        destructive={false}
        busy={install.isPending}
        error={install.isError ? (install.error instanceof Error ? install.error.message : uiText('skillUI_check')) : undefined}
        onOpenChange={setConfirmOpen}
        onConfirm={() => install.mutate()}
      />
    </div>
  )

  if (!useOverlayShell) {
    return mainContent
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header
        data-scrolled={showStickyHero}
        className="workspace-toolbar settings-workspace-heading shrink-0 justify-between border-b border-transparent transition-colors data-[scrolled=true]:border-border/60"
      >
        <div className="toolbar-start flex min-w-0 flex-1 items-center gap-1.5">
          {onBack && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
              aria-label={uiText('market_back')}
              disabled={install.isPending}
              onClick={handleBack}
            >
              <ChevronLeft className="size-3.5" />
              <span>{uiText('market_back')}</span>
            </Button>
          )}
          <span
            className="reader-toolbar-title inline-flex min-w-0 items-center gap-2 text-sm font-semibold text-foreground"
            data-visible={showStickyHero}
            aria-hidden={!showStickyHero || undefined}
          >
            <span
              aria-hidden="true"
              className={cn(
                'flex size-5 shrink-0 items-center justify-center rounded-md text-[10px] font-semibold',
                avatarTone(`${target.source}/${target.skillId}`),
              )}
            >
              {letter}
            </span>
            <span className="truncate">{displayName}</span>
          </span>
        </div>

        <div className="flex shrink-0 items-center">
          <MarketTranslationModeSwitch />
          <div
            className={cn(
              'overflow-hidden transition-all duration-150',
              showStickyHero ? 'ml-2 max-w-40 translate-y-0 opacity-100' : 'pointer-events-none ml-0 max-w-0 translate-y-1 opacity-0',
            )}
            aria-hidden={!showStickyHero || undefined}
          >
            <Button
              type="button"
              size="xs"
              tabIndex={showStickyHero ? 0 : -1}
              disabled={!canInstall}
              onClick={() => setConfirmOpen(true)}
            >
              <CheckCircle2 className="size-3" />
              {installLabel}
            </Button>
          </div>
        </div>
      </header>

      <div ref={scrollRef} className="settings-body flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[52rem]">
          {mainContent}
        </div>
      </div>
    </div>
  )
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
  return (
    <Dialog open={Boolean(target)} onOpenChange={open => { if (!open) onClose() }}>
      {target && (
        <DialogContent aria-describedby={undefined} className="sm:max-w-4xl">
          <DialogHeader>
            <div className="flex items-center justify-between gap-2 pr-7">
              <DialogTitle className="text-sm font-medium text-muted-foreground">
                {uiText('market_skillTab')}
              </DialogTitle>
              <MarketTranslationModeSwitch />
            </div>
          </DialogHeader>
          <DialogBody>
            <SkillMarketDetailView target={target} onBack={onClose} onInstalled={onInstalled} inDialog />
          </DialogBody>
        </DialogContent>
      )}
    </Dialog>
  )
}
