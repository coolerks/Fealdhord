import { useLocale, useUI } from '@/i18n'
import { webMode } from '@/lib/access'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { RotateCw, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { emitInboxNotice } from '@/lib/notifications'
import { toast } from '@/components/ui/toast-manager'
import { isDemoMode } from '@/demo/mode'
import {
  updaterClient,
  type ProgressEvent,
  type StatusSnapshot,
  type UpdaterClient,
} from '@/lib/updater'
import { ReleaseNotesMarkdown } from '@/features/settings/ReleaseNotesMarkdown'
import { useWorkspace } from '@/stores/workspace'

export interface ReadyUpdatePrompt {
  version: string
  tag: string
  notes: string
  canSelfReplace: boolean
}

export interface UpdaterMonitorState {
  downloading: boolean
  downloadTooltip: string | null
  hasBadge: boolean
  badgeTooltip: string | null
  readyPrompt: ReadyUpdatePrompt | null
  applying: boolean
  applyNow: () => Promise<void>
  dismissReadyPrompt: () => void
  ignorePromptVersion: () => Promise<void>
}

function formatVersionTag(version?: string, tag?: string): string {
  if (tag && tag.trim()) return tag.trim()
  if (!version) return ''
  return version.startsWith('v') ? version : `v${version}`
}

export function useUpdaterMonitor(client: UpdaterClient = updaterClient): UpdaterMonitorState {
  const uiText = useUI()
  const locale = useLocale()
  const queryClient = useQueryClient()
  const settingsOpen = useWorkspace((state) => state.settingsOpen)
  const settingsTab = useWorkspace((state) => state.settingsTab)

  const [status, setStatus] = useState<StatusSnapshot | null>(null)
  const [liveProgress, setLiveProgress] = useState<ProgressEvent | null>(null)
  const [seenAboutVersion, setSeenAboutVersion] = useState<string>('')
  const [readyPrompt, setReadyPrompt] = useState<ReadyUpdatePrompt | null>(null)
  const [applying, setApplying] = useState(false)

  const promptedReadyVersionRef = useRef<string>('')
  const notifiedInboxVersionRef = useRef<string>('')
  const settingsOnAboutRef = useRef<boolean>(false)
  const mountedRef = useRef(true)
  const statusSeqRef = useRef(0)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  useEffect(() => {
    settingsOnAboutRef.current = settingsOpen && settingsTab === 'about'
  }, [settingsOpen, settingsTab])

  const refreshStatus = useCallback(async (): Promise<StatusSnapshot | null> => {
    if (webMode || isDemoMode()) return null
    const seq = ++statusSeqRef.current
    try {
      const next = await client.getStatus()
      if (!mountedRef.current || seq !== statusSeqRef.current) return null
      setStatus(next)
      setLiveProgress(next.progress)
      return next
    } catch {
      return null
    }
  }, [client])

  useEffect(() => {
    if (webMode || isDemoMode()) return
    let active = true
    void refreshStatus()

    const unsubscribe = client.onProgress((event) => {
      if (!active) return
      setLiveProgress(event)
      if (
        event.phase === 'available' ||
        event.phase === 'ready' ||
        event.phase === 'idle' ||
        event.phase === 'error'
      ) {
        void refreshStatus()
        void queryClient.invalidateQueries({ queryKey: ['updater-status'] })
      }
    })

    return () => {
      active = false
      unsubscribe()
    }
  }, [client, queryClient, refreshStatus])

  const progress = liveProgress ?? status?.progress ?? null
  const syncedProgress = status?.progress ?? null
  const config = status?.config ?? null
  const lastCheck = status?.last_check ?? null

  const activeUpdateVersion =
    lastCheck?.has_update && !lastCheck.ignored
      ? lastCheck.latest_version
      : progress?.phase === 'ready' && progress.version && progress.version !== config?.ignored_version
        ? progress.version
        : ''

  // 用户打开「设置 → 关于」后自动清除徽标
  useEffect(() => {
    if (settingsOpen && settingsTab === 'about' && activeUpdateVersion) {
      setSeenAboutVersion(activeUpdateVersion)
    }
  }, [settingsOpen, settingsTab, activeUpdateVersion])

  // 自动下载开启且下载/缓存就绪时弹出确认框；未开启自动下载且发现新版本时写入通知中心
  useEffect(() => {
    if (isDemoMode() || !status) return

    const autoDownload = config?.auto_download ?? true
    const ignoredVersion = config?.ignored_version ?? ''

    if (syncedProgress?.phase === 'ready') {
      const ver = syncedProgress.version || lastCheck?.latest_version || ''
      const matchedLastCheck =
        lastCheck && (!lastCheck.latest_version || lastCheck.latest_version === ver)
          ? lastCheck
          : null
      if (!ver || ver === ignoredVersion || matchedLastCheck?.ignored) return

      if (autoDownload && promptedReadyVersionRef.current !== ver) {
        promptedReadyVersionRef.current = ver
        if (!settingsOnAboutRef.current) {
          setReadyPrompt({
            version: ver,
            tag: formatVersionTag(ver, matchedLastCheck?.tag),
            notes: matchedLastCheck?.notes ?? '',
            canSelfReplace: syncedProgress.can_self_replace || Boolean(matchedLastCheck?.can_self_replace),
          })
        }
      } else if (matchedLastCheck) {
        setReadyPrompt((prev) => {
          if (!prev || prev.version !== ver) return prev
          const nextTag = formatVersionTag(ver, matchedLastCheck.tag)
          const nextNotes = matchedLastCheck.notes ?? ''
          const nextCanSelfReplace =
            syncedProgress.can_self_replace || Boolean(matchedLastCheck.can_self_replace)
          if (
            prev.tag === nextTag &&
            prev.notes === nextNotes &&
            prev.canSelfReplace === nextCanSelfReplace
          ) {
            return prev
          }
          return {
            ...prev,
            tag: nextTag,
            notes: nextNotes,
            canSelfReplace: nextCanSelfReplace,
          }
        })
      }
      return
    }

    if (
      !autoDownload &&
      lastCheck?.has_update &&
      !lastCheck.ignored &&
      lastCheck.latest_version &&
      lastCheck.latest_version !== ignoredVersion &&
      progress?.phase !== 'downloading' &&
      progress?.phase !== 'verifying' &&
      progress?.phase !== 'ready' &&
      notifiedInboxVersionRef.current !== lastCheck.latest_version
    ) {
      const ver = lastCheck.latest_version
      const tag = formatVersionTag(ver, lastCheck.tag)
      notifiedInboxVersionRef.current = ver

      void emitInboxNotice({
        source: 'update',
        kind: 'update_available',
        severity: 'info',
        title: uiText('updaterPanel_found', { version: tag }),
        body: uiText('updateNotice_body'),
        action_state: 'none',
        sticky: true,
        dedupe_key: `update:${ver}`,
        merge_window_ms: 0,
        reopen_unread: false,
        silent: false,
        system_title: uiText('updaterPanel_found', { version: tag }),
        system_body: uiText('updateNotice_system'),
        target: { settings_section: 'about', version: ver },
      })
    }
  }, [config, lastCheck, progress, status, syncedProgress, uiText])

  const downloading = progress?.phase === 'downloading' || progress?.phase === 'verifying'
  const versionTag = formatVersionTag(progress?.version || lastCheck?.latest_version, lastCheck?.tag)

  let downloadTooltip: string | null = null
  if (progress?.phase === 'verifying') {
    downloadTooltip = versionTag ? uiText('updateNotice_verify', { version: versionTag }) : uiText('updaterPanel_verifying')
  } else if (progress?.phase === 'downloading') {
    const pct = progress.percent ?? 0
    if (pct > 0) {
      const percent = (pct / 100).toLocaleString(locale, { style: 'percent', maximumFractionDigits: 2 })
      downloadTooltip = versionTag
        ? uiText('updateNotice_progress', { version: versionTag, percent })
        : uiText('updateNotice_unknown', { percent })
    } else {
      downloadTooltip = versionTag ? uiText('updateNotice_download', { version: versionTag }) : uiText('updaterPanel_downloading')
    }
  }

  const hasBadge =
    !downloading &&
    Boolean(activeUpdateVersion) &&
    activeUpdateVersion !== seenAboutVersion

  const badgeTooltip = hasBadge
    ? versionTag
      ? uiText('updateNotice_badge', { version: versionTag })
      : uiText('updateNotice_generic')
    : null

  const applyNow = useCallback(async () => {
    setApplying(true)
    try {
      const res = await client.apply()
      setReadyPrompt(null)
      toast.add({ title: res.message })
    } catch (err) {
      setReadyPrompt(null)
      toast.add({ title: uiText('updaterPanel_failed'), description: String(err), type: 'error' })
    } finally {
      setApplying(false)
    }
  }, [client, uiText])

  const dismissReadyPrompt = useCallback(() => {
    setReadyPrompt(null)
  }, [])

  const ignorePromptVersion = useCallback(async () => {
    if (!readyPrompt) return
    const ver = readyPrompt.version
    try {
      await client.ignoreVersion(ver)
      setSeenAboutVersion(ver)
      setReadyPrompt(null)
      await refreshStatus()
      await queryClient.invalidateQueries({ queryKey: ['updater-status'] })
      toast.add({ title: uiText('updaterPanel_ignored') })
    } catch (err) {
      toast.add({ title: uiText('updateNotice_failed'), description: String(err), type: 'error' })
    }
  }, [client, queryClient, readyPrompt, refreshStatus, uiText])

  return {
    downloading,
    downloadTooltip,
    hasBadge,
    badgeTooltip,
    readyPrompt,
    applying,
    applyNow,
    dismissReadyPrompt,
    ignorePromptVersion,
  }
}

export function UpdateReadyDialog({ monitor }: { monitor: UpdaterMonitorState }) {
  const uiText = useUI()
  const { readyPrompt, applying, applyNow, dismissReadyPrompt, ignorePromptVersion } = monitor

  return (
    <Dialog
      open={Boolean(readyPrompt)}
      onOpenChange={(open) => {
        if (!open && !applying) dismissReadyPrompt()
      }}
    >
      <DialogContent
        className="sm:max-w-md"
        onPointerDownOutside={(event) => event.preventDefault()}
        onInteractOutside={(event) => event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>{uiText('updateNotice_ready', { version: readyPrompt?.tag ?? '' })}</DialogTitle>
          <DialogDescription className="flex items-center gap-1.5">
            <ShieldCheck className="size-4 shrink-0 text-emerald-500" />
            <span>{uiText('updateNotice_confirm')}</span>
          </DialogDescription>
        </DialogHeader>

        {readyPrompt?.notes && (
          <ReleaseNotesMarkdown notes={readyPrompt.notes} className="max-h-48" />
        )}

        <DialogFooter className="flex-wrap gap-2 sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={applying}
            onClick={() => {
              void ignorePromptVersion()
            }}
          >
            {uiText('common_skip')}
          </Button>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={applying}
              onClick={dismissReadyPrompt}
            >
              {uiText('updateNotice_later')}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={applying}
              onClick={() => {
                void applyNow()
              }}
            >
              <RotateCw className={`size-3.5 ${applying ? 'animate-spin' : ''}`} />
              {readyPrompt?.canSelfReplace ? uiText('updateNotice_restart') : uiText('updateNotice_install')}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
