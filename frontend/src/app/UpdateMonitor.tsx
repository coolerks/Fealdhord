import { useUI } from '@/i18n'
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

  useEffect(() => {
    settingsOnAboutRef.current = settingsOpen && settingsTab === 'about'
  }, [settingsOpen, settingsTab])

  const refreshStatus = useCallback(async (): Promise<StatusSnapshot | null> => {
    if (webMode || isDemoMode()) return null
    try {
      const next = await client.getStatus()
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

    if (progress?.phase === 'ready') {
      const ver = progress.version || lastCheck?.latest_version || ''
      if (!ver || ver === ignoredVersion || lastCheck?.ignored) return

      if (autoDownload && promptedReadyVersionRef.current !== ver) {
        promptedReadyVersionRef.current = ver
        if (!settingsOnAboutRef.current) {
          setReadyPrompt({
            version: ver,
            tag: formatVersionTag(ver, lastCheck?.tag),
            notes: lastCheck?.notes ?? '',
            canSelfReplace: progress.can_self_replace || Boolean(lastCheck?.can_self_replace),
          })
        }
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
      notifiedInboxVersionRef.current !== lastCheck.latest_version
    ) {
      const ver = lastCheck.latest_version
      const tag = formatVersionTag(ver, lastCheck.tag)
      notifiedInboxVersionRef.current = ver

      void emitInboxNotice({
        source: 'update',
        kind: 'update_available',
        severity: 'info',
        title: `发现新版本 ${tag}`,
        body: '可在「设置 → 关于」查看更新日志并决定是否下载。',
        action_state: 'none',
        sticky: true,
        dedupe_key: `update:${ver}`,
        merge_window_ms: 0,
        reopen_unread: false,
        silent: false,
        system_title: `发现新版本 ${tag}`,
        system_body: '打开折栈查看更新详情',
        target: { settings_section: 'about', version: ver },
      })
    }
  }, [config, lastCheck, progress, status])

  const downloading = progress?.phase === 'downloading' || progress?.phase === 'verifying'
  const versionTag = formatVersionTag(progress?.version || lastCheck?.latest_version, lastCheck?.tag)

  let downloadTooltip: string | null = null
  if (progress?.phase === 'verifying') {
    downloadTooltip = versionTag ? `正在校验新版本 ${versionTag}…` : '正在校验新版本…'
  } else if (progress?.phase === 'downloading') {
    const pct = progress.percent ?? 0
    if (pct > 0) {
      downloadTooltip = versionTag ? `正在下载新版本 ${versionTag}（${pct}%）` : `正在下载新版本（${pct}%）`
    } else {
      downloadTooltip = versionTag ? `正在下载新版本 ${versionTag}…` : '正在下载新版本…'
    }
  }

  const hasBadge =
    !downloading &&
    Boolean(activeUpdateVersion) &&
    activeUpdateVersion !== seenAboutVersion

  const badgeTooltip = hasBadge
    ? versionTag
      ? `发现新版本 ${versionTag} · 打开设置`
      : '发现新版本 · 打开设置'
    : null

  const applyNow = useCallback(async () => {
    setApplying(true)
    try {
      const res = await client.apply()
      setReadyPrompt(null)
      toast.add({ title: res.message })
    } catch (err) {
      setReadyPrompt(null)
      toast.add({ title: '启动更新失败', description: String(err), type: 'error' })
    } finally {
      setApplying(false)
    }
  }, [client])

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
      toast.add({ title: '已忽略该版本提醒' })
    } catch (err) {
      toast.add({ title: '忽略版本失败', description: String(err), type: 'error' })
    }
  }, [client, queryClient, readyPrompt, refreshStatus])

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
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>新版本 {readyPrompt?.tag} 已下载完成</DialogTitle>
          <DialogDescription className="flex items-center gap-1.5">
            <ShieldCheck className="size-4 shrink-0 text-emerald-500" />
            <span>安装包已通过 SHA-256 校验，是否现在更新？</span>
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
              暂不更新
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
              {readyPrompt?.canSelfReplace ? '立即更新并重启' : '立即安装更新'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
