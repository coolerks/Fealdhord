import { useLocale, useUI } from '@/i18n'
import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Cloud,
  CloudUpload,
  Download,
  HardDriveDownload,
  HardDriveUpload,
  KeyRound,
  RefreshCw,
  ShieldAlert,
  Trash2,
} from 'lucide-react'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FieldLabel } from '@/components/ui/field'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { TabsTrigger } from '@/components/ui/tabs'
import { toast } from '@/components/ui/toast-manager'
import { SettingCard, SettingRow, SettingSection } from './settings-primitives'
import * as backupAPI from '../../../bindings/github.com/coolerks/Fealdhord/internal/backup/service'
import type {
  ConfigView,
  PreviewResult,
  RemoteBackupItem,
  RestoreBackupItem,
  S3TestResult,
} from '../../../bindings/github.com/coolerks/Fealdhord/internal/backup/models'

function localizedBytes(bytes: number, locale: string): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  let val = bytes
  let idx = 0
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024
    idx++
  }
  return `${val >= 10 || idx === 0 ? val.toFixed(0) : val.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ${units[idx]}`
}

function localizedTime(locale: string, iso?: string): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString(locale)
}

type RestoreModalState =
  | { kind: 'local'; filePath: string; title: string }
  | { kind: 'remote'; key: string; device: string; created: string }

export function BackupRestoreSettings() {
  const uiText = useUI()
  const locale = useLocale()
  const formatBytes = (bytes: number) => localizedBytes(bytes, locale)
  const formatTime = (iso?: string) => localizedTime(locale, iso)
  const queryClient = useQueryClient()

  const configQuery = useQuery({
    queryKey: ['backup', 'config'],
    queryFn: () => backupAPI.GetConfig(),
  })

  const restoreBackupsQuery = useQuery({
    queryKey: ['backup', 'restore-backups'],
    queryFn: () => backupAPI.ListRestoreBackups(),
  })

  // 本地导出状态
  const [exportEncrypt, setExportEncrypt] = useState(true)
  const [exportPassword, setExportPassword] = useState('')
  const [exportPasswordConfirm, setExportPasswordConfirm] = useState('')
  const [exportIncludeMedia, setExportIncludeMedia] = useState(false)
  const [exporting, setExporting] = useState(false)

  // S3 与本机配置表单状态
  const [deviceName, setDeviceName] = useState('')
  const [restoreKeepCount, setRestoreKeepCount] = useState('3')
  const [s3Enabled, setS3Enabled] = useState(false)
  const [endpoint, setEndpoint] = useState('')
  const [bucket, setBucket] = useState('')
  const [prefix, setPrefix] = useState('')
  const [region, setRegion] = useState('')
  const [accessKey, setAccessKey] = useState('')
  const [s3Secret, setS3Secret] = useState('')
  const [pathStyle, setPathStyle] = useState(false)
  const [scheduleTime, setScheduleTime] = useState('03:00')
  const [keepCount, setKeepCount] = useState('7')
  const [s3IncludeMedia, setS3IncludeMedia] = useState(false)
  const [notifyOnFailure, setNotifyOnFailure] = useState(false)
  const [backupPassword, setBackupPassword] = useState('')

  const [savingConfig, setSavingConfig] = useState(false)
  const [testingS3, setTestingS3] = useState(false)
  const [testResult, setTestResult] = useState<S3TestResult | null>(null)
  const [runningS3, setRunningS3] = useState(false)

  // 云端备份列表
  const [remoteItems, setRemoteItems] = useState<RemoteBackupItem[] | null>(null)
  const [loadingRemote, setLoadingRemote] = useState(false)
  const [remoteError, setRemoteError] = useState('')

  // 恢复确认弹窗状态
  const [restoreTarget, setRestoreTarget] = useState<RestoreModalState | null>(null)
  const [restorePassword, setRestorePassword] = useState('')
  const [restorePreview, setRestorePreview] = useState<PreviewResult | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewError, setPreviewError] = useState('')
  const [restoring, setRestoring] = useState(false)

  useEffect(() => {
    const cfg = configQuery.data
    if (!cfg) return
    setDeviceName(cfg.device_name || '')
    setRestoreKeepCount(String(cfg.local_restore_keep_count || 3))
    setS3Enabled(Boolean(cfg.s3?.enabled))
    setEndpoint(cfg.s3?.endpoint || '')
    setBucket(cfg.s3?.bucket || '')
    setPrefix(cfg.s3?.prefix || '')
    setRegion(cfg.s3?.region || '')
    setAccessKey(cfg.s3?.access_key || '')
    setPathStyle(Boolean(cfg.s3?.path_style))
    setScheduleTime(cfg.s3?.schedule_time || '03:00')
    setKeepCount(String(cfg.s3?.keep_count || 7))
    setS3IncludeMedia(Boolean(cfg.s3?.include_media))
    setNotifyOnFailure(Boolean(cfg.s3?.notify_on_failure))
  }, [configQuery.data])

  const cfg: ConfigView | undefined = configQuery.data
  const hasPasswordReady = Boolean(cfg?.has_backup_password || backupPassword.trim())
  const keyringOK = cfg ? cfg.keyring_available : true

  function buildSavePayload(overrideEnabled?: boolean) {
    return {
      device_name: deviceName.trim(),
      local_restore_keep_count: Math.max(1, Number.parseInt(restoreKeepCount, 10) || 3),
      s3: {
        enabled: overrideEnabled ?? s3Enabled,
        endpoint: endpoint.trim(),
        bucket: bucket.trim(),
        prefix: prefix.trim(),
        region: region.trim(),
        access_key: accessKey.trim(),
        path_style: pathStyle,
        schedule_time: scheduleTime.trim() || '03:00',
        keep_count: Math.max(1, Number.parseInt(keepCount, 10) || 7),
        include_media: s3IncludeMedia,
        notify_on_failure: notifyOnFailure,
      },
      s3_secret: s3Secret,
      clear_s3_secret: false,
      backup_password: backupPassword,
      clear_backup_password: false,
    }
  }

  async function handleLocalExport() {
    if (exportEncrypt) {
      if (!exportPassword) {
        toast.add({ title: uiText('backupUI_passwordRequired'), type: 'error' })
        return
      }
      if (exportPassword !== exportPasswordConfirm) {
        toast.add({ title: uiText('backupUI_mismatch'), type: 'error' })
        return
      }
    }
    setExporting(true)
    try {
      const dest = await backupAPI.PickExportPath()
      if (!dest) return
      const res = await backupAPI.ExportLocal({
        destination_path: dest,
        encrypt: exportEncrypt,
        password: exportEncrypt ? exportPassword : '',
        include_media: exportIncludeMedia,
      })
      toast.add({
        title: res.encrypted ? uiText('backupUI_encrypted') : uiText('backupUI_unencrypted'),
        description: `${res.file_path} · ${formatBytes(res.size_bytes)}`,
        type: 'success',
      })
      setExportPassword('')
      setExportPasswordConfirm('')
    } catch (err) {
      toast.add({ title: uiText('backupUI_exportFailed'), description: String(err), type: 'error' })
    } finally {
      setExporting(false)
    }
  }

  async function handlePickLocalRestore() {
    try {
      const filePath = await backupAPI.PickRestorePath()
      if (!filePath) return
      setRestoreTarget({ kind: 'local', filePath, title: filePath })
      setRestorePassword('')
      setRestorePreview(null)
      setPreviewError('')
      await loadPreview({ kind: 'local', filePath, title: filePath }, '')
    } catch (err) {
      toast.add({ title: uiText('backupUI_pickFailed'), description: String(err), type: 'error' })
    }
  }

  function handleOpenRemoteRestore(item: RemoteBackupItem) {
    const target: RestoreModalState = {
      kind: 'remote',
      key: item.key,
      device: item.device_name, created: item.created_at,
    }
    setRestoreTarget(target)
    setRestorePassword('')
    setRestorePreview(null)
    setPreviewError('')
  }

  async function loadPreview(target: RestoreModalState, pwd: string) {
    setPreviewLoading(true)
    setPreviewError('')
    try {
      const res =
        target.kind === 'local'
          ? await backupAPI.PreviewLocalBackup(target.filePath, pwd)
          : await backupAPI.PreviewRemoteBackup({ key: target.key, password: pwd })
      setRestorePreview(res)
    } catch (err) {
      setPreviewError(String(err))
      setRestorePreview(null)
    } finally {
      setPreviewLoading(false)
    }
  }

  async function restartAfterRestore() {
    try {
      await backupAPI.RestartApp()
    } catch (err) {
      toast.add({ title: uiText('backupUI_manualRestart'), description: String(err), type: 'error' })
    }
  }

  async function handleConfirmRestore() {
    if (!restoreTarget) return
    setRestoring(true)
    try {
      const res =
        restoreTarget.kind === 'local'
          ? await backupAPI.RestoreLocalBackup({ file_path: restoreTarget.filePath, password: restorePassword })
          : await backupAPI.RestoreRemoteBackup({ key: restoreTarget.key, password: restorePassword })
      if (!res.success && !res.rolled_back) {
        setRestorePreview(null)
        setPreviewError(res.message)
        toast.add({ title: uiText('backupUI_abort'), description: res.message, type: 'error' })
        return
      }
      if (res.rolled_back) {
        toast.add({
          title: uiText('backupUI_rollback'),
          description: res.message || uiText('backupUI_restart'),
          type: 'warning',
        })
        setRestoreTarget(null)
        if (res.requires_restart) {
          await restartAfterRestore()
        }
        return
      }
      toast.add({
        title: uiText('backupUI_restored'),
        description:
          res.paused_scheduled_tasks > 0
            ? uiText('backupUI_paused', { n: res.read_only_conversations.toLocaleString(locale), tasks: res.paused_scheduled_tasks.toLocaleString(locale) })
            : uiText('backupUI_readonly', { n: res.read_only_conversations.toLocaleString(locale), count: res.read_only_conversations }),
        type: 'success',
      })
      setRestoreTarget(null)
      await restartAfterRestore()
    } catch (err) {
      setPreviewError(String(err))
      toast.add({ title: uiText('backupUI_restoreFailed'), description: String(err), type: 'error' })
    } finally {
      setRestoring(false)
    }
  }

  async function handleSaveConfig() {
    setSavingConfig(true)
    try {
      const saved = await backupAPI.SaveConfig(buildSavePayload())
      queryClient.setQueryData(['backup', 'config'], saved)
      setS3Secret('')
      setBackupPassword('')
      toast.add({ title: uiText('backupUI_saved'), type: 'success' })
    } catch (err) {
      toast.add({ title: uiText('backupUI_saveFailed'), description: String(err), type: 'error' })
    } finally {
      setSavingConfig(false)
    }
  }

  async function handleTestS3() {
    setTestingS3(true)
    setTestResult(null)
    try {
      const res = await backupAPI.TestS3Connection(buildSavePayload())
      setTestResult(res)
    } catch (err) {
      setTestResult({
        connected: false,
        can_write: false,
        can_delete: false,
        message: String(err),
      })
    } finally {
      setTestingS3(false)
    }
  }

  async function handleRunS3Backup() {
    setRunningS3(true)
    try {
      const st = await backupAPI.RunS3BackupNow()
      await queryClient.invalidateQueries({ queryKey: ['backup', 'config'] })
      if (st.upload_status === 'succeeded' && st.cleanup_status === 'failed') {
        toast.add({ title: uiText('backupUI_partial'), description: st.cleanup_message, type: 'warning' })
      } else {
        toast.add({ title: uiText('backupUI_cloudDone'), description: st.cleanup_message || st.upload_message, type: 'success' })
      }
      if (remoteItems !== null) {
        await handleRefreshRemoteList()
      }
    } catch (err) {
      await queryClient.invalidateQueries({ queryKey: ['backup', 'config'] })
      toast.add({ title: uiText('backupUI_cloudFailed'), description: String(err), type: 'error' })
    } finally {
      setRunningS3(false)
    }
  }

  async function handleRefreshRemoteList() {
    setLoadingRemote(true)
    setRemoteError('')
    try {
      const items = await backupAPI.ListRemoteBackups()
      setRemoteItems(items ?? [])
    } catch (err) {
      setRemoteError(String(err))
    } finally {
      setLoadingRemote(false)
    }
  }

  async function handleDeleteRestoreBackup(id: string) {
    try {
      await backupAPI.DeleteRestoreBackup(id)
      await queryClient.invalidateQueries({ queryKey: ['backup', 'restore-backups'] })
      toast.add({ title: uiText('backupUI_removed'), type: 'success' })
    } catch (err) {
      toast.add({ title: uiText('backupUI_removeFailed'), description: String(err), type: 'error' })
    }
  }

  async function handleClearRestoreBackups() {
    try {
      await backupAPI.ClearRestoreBackups()
      await queryClient.invalidateQueries({ queryKey: ['backup', 'restore-backups'] })
      toast.add({ title: uiText('backupUI_cleared'), type: 'success' })
    } catch (err) {
      toast.add({ title: uiText('backupUI_clearFailed'), description: String(err), type: 'error' })
    }
  }

  const restoreBackups: RestoreBackupItem[] = Array.isArray(restoreBackupsQuery.data)
    ? restoreBackupsQuery.data
    : []
  const status = cfg?.status

  return (
    <div className="space-y-6">
      <SettingSection title={uiText('backupUI_local')}>
        <SettingCard>
          <SettingRow>
            <FieldLabel htmlFor="backup-local-encrypt" className="font-normal">
              {uiText('backupUI_encrypt')}
            </FieldLabel>
            <Switch id="backup-local-encrypt" checked={exportEncrypt} onCheckedChange={setExportEncrypt} />
          </SettingRow>
          {exportEncrypt && (
            <>
              <SettingRow>
                <FieldLabel htmlFor="backup-local-password" className="font-normal">
                  {uiText('backupUI_password')}
                </FieldLabel>
                <Input
                  id="backup-local-password"
                  type="password"
                  className="max-w-64"
                  placeholder={uiText('backupUI_unlockHint')}
                  value={exportPassword}
                  onChange={e => setExportPassword(e.target.value)}
                />
              </SettingRow>
              <SettingRow>
                <FieldLabel htmlFor="backup-local-password-confirm" className="font-normal">
                  {uiText('backupUI_confirmPassword')}
                </FieldLabel>
                <Input
                  id="backup-local-password-confirm"
                  type="password"
                  className="max-w-64"
                  placeholder={uiText('backupUI_repeat')}
                  value={exportPasswordConfirm}
                  onChange={e => setExportPasswordConfirm(e.target.value)}
                />
              </SettingRow>
            </>
          )}
          <SettingRow>
            <FieldLabel htmlFor="backup-local-media" className="font-normal">
              {uiText('backupUI_media')}
            </FieldLabel>
            <Switch id="backup-local-media" checked={exportIncludeMedia} onCheckedChange={setExportIncludeMedia} />
          </SettingRow>
          <SettingRow>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" onClick={handleLocalExport} disabled={exporting}>
                <HardDriveUpload className="size-4" />
                {exporting ? uiText('backupUI_exporting') : uiText('backupUI_export')}
              </Button>
              <Button type="button" variant="outline" onClick={handlePickLocalRestore}>
                <HardDriveDownload className="size-4" />
                {uiText('backupUI_restoreLocal')}
              </Button>
            </div>
          </SettingRow>
        </SettingCard>
      </SettingSection>

      <SettingSection title={uiText('backupUI_schedule')}>
        <SettingCard>
          <div className="space-y-2 px-3.5 py-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="font-medium text-foreground">
                  {uiText('backupUI_last', { time: formatTime(status?.last_success_at) })}
                </div>
                {status?.upload_status && (
                  <div className={status.upload_status === 'failed' ? 'text-destructive' : 'text-muted-foreground'}>
                    {uiText('backupUI_upload', { status: status.upload_message || status.upload_status })}
                  </div>
                )}
                {status?.cleanup_status && status.cleanup_message && (
                  <div className={status.cleanup_status === 'failed' ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground'}>
                    {uiText('backupUI_cleanup', { status: status.cleanup_message })}
                  </div>
                )}
              </div>
              <Button
                type="button"
                size="sm"
                variant={status?.pending_file ? 'default' : 'outline'}
                onClick={handleRunS3Backup}
                disabled={runningS3}
              >
                <CloudUpload className="size-4" />
                {runningS3 ? uiText('backupUI_running') : status?.pending_file ? uiText('backupUI_retry') : uiText('backupUI_now')}
              </Button>
            </div>
          </div>

          <SettingRow>
            <FieldLabel htmlFor="backup-s3-enabled" className="font-normal">
              {uiText('backupUI_enable')}
            </FieldLabel>
            <Switch
              id="backup-s3-enabled"
              checked={s3Enabled}
              disabled={!keyringOK || !hasPasswordReady}
              onCheckedChange={setS3Enabled}
            />
          </SettingRow>
          {!keyringOK && (
            <div className="px-3.5 pb-2 text-xs text-destructive">
              {uiText('backupUI_vault')}
            </div>
          )}

          <SettingRow>
            <FieldLabel htmlFor="backup-device-name" className="font-normal">
              {uiText('backupUI_device')}
            </FieldLabel>
            <Input
              id="backup-device-name"
              className="max-w-72"
              placeholder={uiText('backupUI_deviceHint')}
              value={deviceName}
              onChange={e => setDeviceName(e.target.value)}
            />
          </SettingRow>

          <SettingRow>
            <FieldLabel htmlFor="backup-s3-password" className="font-normal">
              {uiText('backupUI_secret')}
            </FieldLabel>
            <Input
              id="backup-s3-password"
              type="password"
              className="max-w-72"
              placeholder={cfg?.has_backup_password ? uiText('backupUI_unchanged') : uiText('backupUI_required')}
              value={backupPassword}
              onChange={e => setBackupPassword(e.target.value)}
            />
          </SettingRow>

          <SettingRow>
            <div className="flex items-center gap-1.5">
              <FieldLabel htmlFor="backup-s3-endpoint" className="font-normal">
                {uiText('backupUI_endpoint')}
              </FieldLabel>
              <HoverCard openDelay={150} closeDelay={100}>
                <HoverCardTrigger asChild>
                  <button
                    type="button"
                    aria-label={uiText('backupUI_endpointHelp')}
                    className="inline-flex size-5 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <AnimatedGlyph meaning="circle-help" className="size-3.5" />
                  </button>
                </HoverCardTrigger>
                <HoverCardContent align="start" className="w-72 space-y-1.5 text-xs leading-relaxed">
                  <div className="font-medium text-foreground">{uiText('backupUI_s3Endpoint')}</div>
                  <p className="text-muted-foreground">
                    {uiText('backupUI_endpointHint')}
                  </p>
                </HoverCardContent>
              </HoverCard>
            </div>
            <Input
              id="backup-s3-endpoint"
              className="max-w-72"
              placeholder="https://<account>.r2.cloudflarestorage.com"
              value={endpoint}
              onChange={e => setEndpoint(e.target.value)}
            />
          </SettingRow>

          <SettingRow>
            <FieldLabel htmlFor="backup-s3-bucket" className="font-normal">
              {uiText('backupUI_bucket')}
            </FieldLabel>
            <Input
              id="backup-s3-bucket"
              className="max-w-72"
              placeholder={uiText('backupUI_bucketName')}
              value={bucket}
              onChange={e => setBucket(e.target.value)}
            />
          </SettingRow>

          <SettingRow>
            <div className="flex items-center gap-1.5">
              <FieldLabel htmlFor="backup-s3-prefix" className="font-normal">
                {uiText('backupUI_prefix')}
              </FieldLabel>
              <HoverCard openDelay={150} closeDelay={100}>
                <HoverCardTrigger asChild>
                  <button
                    type="button"
                    aria-label={uiText('backupUI_prefixHelp')}
                    className="inline-flex size-5 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <AnimatedGlyph meaning="circle-help" className="size-3.5" />
                  </button>
                </HoverCardTrigger>
                <HoverCardContent align="start" className="w-72 space-y-1.5 text-xs leading-relaxed">
                  <div className="font-medium text-foreground">{uiText('backupUI_objectPrefix')}</div>
                  <p className="text-muted-foreground">
                    {uiText('backupUI_prefixHint', { path: '<prefix>/fealdhord/<deviceID>/' })}
                  </p>
                </HoverCardContent>
              </HoverCard>
            </div>
            <Input
              id="backup-s3-prefix"
              className="max-w-72"
              placeholder={uiText('backupUI_optional')}
              value={prefix}
              onChange={e => setPrefix(e.target.value)}
            />
          </SettingRow>

          <SettingRow>
            <FieldLabel htmlFor="backup-s3-region" className="font-normal">
              {uiText('backupUI_region')}
            </FieldLabel>
            <Input
              id="backup-s3-region"
              className="max-w-72"
              placeholder={uiText('backupUI_regionHint')}
              value={region}
              onChange={e => setRegion(e.target.value)}
            />
          </SettingRow>

          <SettingRow>
            <FieldLabel htmlFor="backup-s3-ak" className="font-normal">
              Access Key
            </FieldLabel>
            <Input
              id="backup-s3-ak"
              className="max-w-72"
              placeholder="AKIA..."
              value={accessKey}
              onChange={e => setAccessKey(e.target.value)}
            />
          </SettingRow>

          <SettingRow>
            <FieldLabel htmlFor="backup-s3-sk" className="font-normal">
              Secret
            </FieldLabel>
            <Input
              id="backup-s3-sk"
              type="password"
              className="max-w-72"
              placeholder={cfg?.has_s3_secret ? uiText('backupUI_unchanged') : 'Secret Access Key'}
              value={s3Secret}
              onChange={e => setS3Secret(e.target.value)}
            />
          </SettingRow>

          <SettingRow>
            <div className="flex items-center gap-1.5">
              <FieldLabel id="backup-s3-path-style-label" className="font-normal">
                {uiText('backupUI_access')}
              </FieldLabel>
              <HoverCard openDelay={150} closeDelay={100}>
                <HoverCardTrigger asChild>
                  <button
                    type="button"
                    aria-label={uiText('backupUI_accessHelp')}
                    className="inline-flex size-5 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <AnimatedGlyph meaning="circle-help" className="size-3.5" />
                  </button>
                </HoverCardTrigger>
                <HoverCardContent align="start" className="w-80 space-y-2.5 text-xs leading-relaxed">
                  <div className="font-medium text-foreground">{uiText('backupUI_position')}</div>
                  <div className="space-y-1.5">
                    <div>
                      <div className="font-medium text-foreground">{uiText('backupUI_virtualDefault')}</div>
                      <code className="block truncate rounded bg-muted px-1.5 py-1 text-[11px] text-muted-foreground">
                        https://bucket.s3.example.com/backup.fhbak
                      </code>
                      <p className="mt-0.5 text-muted-foreground">{uiText('backupUI_virtualHint')}</p>
                    </div>
                    <div>
                      <div className="font-medium text-foreground">{uiText('backupUI_path')}</div>
                      <code className="block truncate rounded bg-muted px-1.5 py-1 text-[11px] text-muted-foreground">
                        https://s3.example.com/bucket/backup.fhbak
                      </code>
                      <p className="mt-0.5 text-muted-foreground">{uiText('backupUI_pathHint')}</p>
                    </div>
                  </div>
                </HoverCardContent>
              </HoverCard>
            </div>
            <ChoiceTabs
              aria-labelledby="backup-s3-path-style-label"
              value={pathStyle ? 'path' : 'vhost'}
              onValueChange={value => setPathStyle(value === 'path')}
            >
              <TabsTrigger value="vhost">
                <AnimatedGlyph meaning="earth" />
                {uiText('backupUI_virtual')}
              </TabsTrigger>
              <TabsTrigger value="path">
                <AnimatedGlyph meaning="folder-root" />
                {uiText('backupUI_path')}
              </TabsTrigger>
            </ChoiceTabs>
          </SettingRow>

          <SettingRow>
            <FieldLabel htmlFor="backup-s3-schedule" className="font-normal">
              {uiText('backupUI_daily')}
            </FieldLabel>
            <Input
              id="backup-s3-schedule"
              className="max-w-32"
              placeholder="03:00"
              value={scheduleTime}
              onChange={e => setScheduleTime(e.target.value)}
            />
          </SettingRow>

          <SettingRow>
            <FieldLabel htmlFor="backup-s3-keep" className="font-normal">
              {uiText('backupUI_keep')}
            </FieldLabel>
            <Input
              id="backup-s3-keep"
              type="number"
              min={1}
              max={90}
              className="max-w-28"
              value={keepCount}
              onChange={e => setKeepCount(e.target.value)}
            />
          </SettingRow>

          <SettingRow>
            <FieldLabel htmlFor="backup-s3-media" className="font-normal">
              {uiText('backupUI_scheduledMedia')}
            </FieldLabel>
            <Switch id="backup-s3-media" checked={s3IncludeMedia} onCheckedChange={setS3IncludeMedia} />
          </SettingRow>

          <SettingRow>
            <FieldLabel htmlFor="backup-s3-notify" className="font-normal">
              {uiText('backupUI_notify')}
            </FieldLabel>
            <Switch id="backup-s3-notify" checked={notifyOnFailure} onCheckedChange={setNotifyOnFailure} />
          </SettingRow>

          {testResult && (
            <div className="space-y-1 px-3.5 py-2 text-xs">
              <div className={testResult.connected ? 'text-emerald-600 dark:text-emerald-400' : 'text-destructive'}>
                {testResult.message}
              </div>
              {testResult.cleanup_warning && (
                <div className="text-amber-600 dark:text-amber-400">{testResult.cleanup_warning}</div>
              )}
            </div>
          )}

          <SettingRow>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" onClick={handleSaveConfig} disabled={savingConfig}>
                {savingConfig ? uiText('proxy_saving') : uiText('backupUI_save')}
              </Button>
              <Button type="button" variant="outline" onClick={handleTestS3} disabled={testingS3}>
                <Cloud className="size-4" />
                {testingS3 ? uiText('backupUI_testing') : uiText('backupUI_test')}
              </Button>
            </div>
          </SettingRow>
        </SettingCard>
      </SettingSection>

      <SettingSection title={uiText('backupUI_remote')}>
        <SettingCard>
          <SettingRow>
            <span className="text-xs text-muted-foreground">{uiText('backupUI_all')}</span>
            <Button type="button" size="sm" variant="outline" onClick={handleRefreshRemoteList} disabled={loadingRemote}>
              <RefreshCw className={loadingRemote ? 'size-3.5 animate-spin' : 'size-3.5'} />
              {loadingRemote ? uiText('backupUI_loading') : uiText('backupUI_refresh')}
            </Button>
          </SettingRow>
          {remoteError && <div className="px-3.5 py-2 text-xs text-destructive">{remoteError}</div>}
          {remoteItems && remoteItems.length === 0 && (
            <div className="px-3.5 py-3 text-xs text-muted-foreground">{uiText('backupUI_empty')}</div>
          )}
          {remoteItems && remoteItems.length > 0 && (
            <div className="divide-y divide-border/60">
              {remoteItems.map(item => (
                <div key={item.key} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 font-medium text-foreground">
                      <span className="truncate">{item.device_name}</span>
                      {item.is_current && (
                        <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] text-primary">{uiText('backupUI_here')}</span>
                      )}
                      {item.os && <span className="text-muted-foreground">{item.os}</span>}
                    </div>
                    <div className="text-muted-foreground">
                      {formatTime(item.created_at)} · {formatBytes(item.size_bytes)}
                    </div>
                  </div>
                  <Button type="button" size="xs" variant="outline" onClick={() => handleOpenRemoteRestore(item)}>
                    <Download className="size-3.5" />
                    {uiText('common_restore')}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </SettingCard>
      </SettingSection>

      <SettingSection title={uiText('backupUI_copies')}>
        <SettingCard>
          <SettingRow>
            <FieldLabel htmlFor="backup-restore-keep" className="font-normal">
              {uiText('backupUI_max')}
            </FieldLabel>
            <div className="flex items-center gap-2">
              <Input
                id="backup-restore-keep"
                type="number"
                min={1}
                max={20}
                className="w-24"
                value={restoreKeepCount}
                onChange={e => setRestoreKeepCount(e.target.value)}
              />
              {restoreBackups.length > 0 && (
                <Button type="button" size="sm" variant="outline" onClick={handleClearRestoreBackups}>
                  {uiText('backupUI_clear')}
                </Button>
              )}
            </div>
          </SettingRow>
          {restoreBackups.length === 0 ? (
            <div className="px-3.5 py-3 text-xs text-muted-foreground">{uiText('backupUI_none')}</div>
          ) : (
            <div className="divide-y divide-border/60">
              {restoreBackups.map(item => (
                <div key={item.id} className="flex items-center justify-between gap-3 px-3.5 py-2 text-xs">
                  <div>
                    <div className="font-medium text-foreground">{formatTime(item.created_at)}</div>
                    <div className="text-muted-foreground">{formatBytes(item.size_bytes)}</div>
                  </div>
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    aria-label={uiText('backupUI_delete', { id: String(item.id) })}
                    onClick={() => handleDeleteRestoreBackup(item.id)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </SettingCard>
      </SettingSection>

      <Dialog open={restoreTarget !== null} onOpenChange={open => { if (!open && !restoring) setRestoreTarget(null) }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{uiText('backupUI_restore')}</DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-4">
            <div className="text-xs text-muted-foreground break-all">{restoreTarget?.kind === 'remote' ? `${restoreTarget.device} · ${formatTime(restoreTarget.created)}` : restoreTarget?.title}</div>

            {(!restorePreview || restorePreview.needs_password) && (
              <div className="space-y-2">
                <FieldLabel htmlFor="restore-decrypt-password" className="flex items-center gap-1.5 text-xs">
                  <KeyRound className="size-3.5" />
                  {uiText('backupUI_enter')}
                </FieldLabel>
                <div className="flex items-center gap-2">
                  <Input
                    id="restore-decrypt-password"
                    type="password"
                    placeholder={uiText('backupUI_decrypt')}
                    value={restorePassword}
                    onChange={e => setRestorePassword(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter' && restoreTarget && !previewLoading) {
                        void loadPreview(restoreTarget, restorePassword)
                      }
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={previewLoading || !restoreTarget}
                    onClick={() => restoreTarget && void loadPreview(restoreTarget, restorePassword)}
                  >
                    {previewLoading ? uiText('backupUI_verifying') : uiText('backupUI_unlock')}
                  </Button>
                </div>
              </div>
            )}

            {previewError && <div className="rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">{previewError}</div>}

            {restorePreview?.manifest && (
              <div className="space-y-3">
                <div className="rounded-md border border-border/70 bg-muted/30 p-3 text-xs space-y-1.5">
                  <div>{uiText('backupUI_time', { time: formatTime(restorePreview.manifest.created_at) })}</div>
                  <div>
                    {uiText('backupUI_source', { name: restorePreview.manifest.device_name, platform: `${restorePreview.manifest.os}/${restorePreview.manifest.arch}` })}
                  </div>
                  <div>
                    {uiText('backupUI_scope')}
                    <div>{restorePreview.manifest.includes.media_cache ? uiText('backupUI_images') : uiText('backupUI_without')}</div>
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
                  <ShieldAlert className="mt-0.5 size-4 shrink-0" />
                  <div className="space-y-1">
                    <div className="font-medium">{uiText('backupUI_replace')}</div>
                    <div className="text-destructive/90">
                      {uiText('backupUI_warning')}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={restoring} onClick={() => setRestoreTarget(null)}>
              {uiText('list_cancel')}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={restoring || !restorePreview?.manifest}
              onClick={handleConfirmRestore}
            >
              {restoring ? uiText('backupUI_restoring') : uiText('backupUI_confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
