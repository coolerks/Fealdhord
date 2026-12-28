import { useLocale, useUI } from '@/i18n'
import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { FieldError, FieldLabel } from '@/components/ui/field'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { Input } from '@/components/ui/input'
import { TabsTrigger } from '@/components/ui/tabs'
import { SettingCard, SettingRow } from '@/features/settings/settings-primitives'
import * as backupAPI from '../../../bindings/github.com/coolerks/Fealdhord/internal/backup/service'
import type { PreviewResult, RemoteBackupItem } from '../../../bindings/github.com/coolerks/Fealdhord/internal/backup/models'

function formatBytes(bytes: number, locale: string): string {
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

function formatTime(iso: string | undefined, locale: string): string {
  if (!iso) return '—'
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleString(locale)
}

export function OnboardingRestoreView({ onOpenProxy }: { onOpenProxy: () => void }) {
  const uiText = useUI()
  const locale = useLocale()
  const [source, setSource] = useState<'local' | 's3'>('local')

  // 本地恢复状态
  const [localPath, setLocalPath] = useState('')
  const [localPassword, setLocalPassword] = useState('')
  const [localPreview, setLocalPreview] = useState<PreviewResult | null>(null)
  const [localLoading, setLocalLoading] = useState(false)
  const [localError, setLocalError] = useState('')

  // S3 恢复状态
  const configQuery = useQuery({ queryKey: ['backup', 'config'], queryFn: () => backupAPI.GetConfig(), retry: false })
  const [endpoint, setEndpoint] = useState('')
  const [bucket, setBucket] = useState('')
  const [prefix, setPrefix] = useState('')
  const [region, setRegion] = useState('')
  const [accessKey, setAccessKey] = useState('')
  const [secretKey, setSecretKey] = useState('')
  const [pathStyle, setPathStyle] = useState(false)
  const [s3Connecting, setS3Connecting] = useState(false)
  const [s3Error, setS3Error] = useState('')
  const [remoteItems, setRemoteItems] = useState<RemoteBackupItem[] | null>(null)
  const [selectedKey, setSelectedKey] = useState('')
  const [remotePassword, setRemotePassword] = useState('')
  const [remotePreview, setRemotePreview] = useState<PreviewResult | null>(null)
  const [remoteLoading, setRemoteLoading] = useState(false)
  const [remotePreviewError, setRemotePreviewError] = useState('')

  const [restoring, setRestoring] = useState(false)

  useEffect(() => {
    const s3 = configQuery.data?.s3
    if (!s3) return
    setEndpoint(current => current || s3.endpoint || '')
    setBucket(current => current || s3.bucket || '')
    setPrefix(current => current || s3.prefix || '')
    setRegion(current => current || s3.region || '')
    setAccessKey(current => current || s3.access_key || '')
    setPathStyle(Boolean(s3.path_style))
  }, [configQuery.data])

  async function pickLocalFile() {
    setLocalError('')
    try {
      const picked = await backupAPI.PickRestorePath()
      if (!picked) return
      setLocalPath(picked)
      setLocalPassword('')
      setLocalPreview(null)
      setLocalLoading(true)
      try {
        const preview = await backupAPI.PreviewLocalBackup(picked, '')
        setLocalPreview(preview)
      } catch (err) {
        setLocalError(err instanceof Error ? err.message : String(err))
      } finally {
        setLocalLoading(false)
      }
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : String(err))
    }
  }

  async function previewLocal() {
    if (!localPath) return
    setLocalLoading(true)
    setLocalError('')
    try {
      const preview = await backupAPI.PreviewLocalBackup(localPath, localPassword)
      setLocalPreview(preview)
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : String(err))
    } finally {
      setLocalLoading(false)
    }
  }

  async function confirmLocalRestore() {
    if (!localPath || restoring) return
    setRestoring(true)
    setLocalError('')
    try {
      const res = await backupAPI.RestoreLocalBackup({ file_path: localPath, password: localPassword })
      if (res.requires_restart) {
        await backupAPI.RestartApp()
      }
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : String(err))
      setRestoring(false)
    }
  }

  async function connectAndListS3() {
    setS3Connecting(true)
    setS3Error('')
    setRemotePreview(null)
    setRemotePreviewError('')
    try {
      const existing = configQuery.data
      const payload = {
        device_name: existing?.device_name || '',
        local_restore_keep_count: existing?.local_restore_keep_count || 3,
        s3: {
          enabled: true,
          endpoint: endpoint.trim(),
          bucket: bucket.trim(),
          prefix: prefix.trim(),
          region: region.trim(),
          access_key: accessKey.trim(),
          path_style: pathStyle,
          schedule_time: existing?.s3?.schedule_time || '03:00',
          keep_count: existing?.s3?.keep_count || 7,
          include_media: existing?.s3?.include_media ?? false,
          notify_on_failure: existing?.s3?.notify_on_failure ?? false,
        },
        s3_secret: secretKey,
        clear_s3_secret: false,
        backup_password: '',
        clear_backup_password: false,
      }
      const test = await backupAPI.TestS3Connection(payload)
      if (!test.connected) {
        setS3Error(test.message || uiText('modelUI_testFailed'))
        return
      }
      await backupAPI.SaveConfig(payload)
      const list = (await backupAPI.ListRemoteBackups()) ?? []
      setRemoteItems(list)
      setSelectedKey(list[0]?.key ?? '')
    } catch (err) {
      setS3Error(err instanceof Error ? err.message : String(err))
    } finally {
      setS3Connecting(false)
    }
  }

  async function previewRemote() {
    if (!selectedKey) return
    setRemoteLoading(true)
    setRemotePreviewError('')
    try {
      const preview = await backupAPI.PreviewRemoteBackup({ key: selectedKey, password: remotePassword })
      setRemotePreview(preview)
    } catch (err) {
      setRemotePreviewError(err instanceof Error ? err.message : String(err))
    } finally {
      setRemoteLoading(false)
    }
  }

  async function confirmRemoteRestore() {
    if (!selectedKey || restoring) return
    setRestoring(true)
    setRemotePreviewError('')
    try {
      const res = await backupAPI.RestoreRemoteBackup({ key: selectedKey, password: remotePassword })
      if (res.requires_restart) {
        await backupAPI.RestartApp()
      }
    } catch (err) {
      setRemotePreviewError(err instanceof Error ? err.message : String(err))
      setRestoring(false)
    }
  }

  const renderPreviewCard = (
    preview: PreviewResult,
    password: string,
    onPasswordChange: (value: string) => void,
    onPreview: () => void,
    onConfirm: () => void,
    loading: boolean,
  ) => (
    <SettingCard divided={false} className="p-3.5 space-y-3">
      {preview.encrypted && !preview.manifest ? (
        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="password"
            className="flex-1 min-w-44"
            value={password}
            disabled={loading || restoring}
            placeholder={uiText('onboarding_s3PasswordPlaceholder')}
            onChange={event => onPasswordChange(event.target.value)}
            onKeyDown={event => { if (event.key === 'Enter' && password.trim()) void onPreview() }}
          />
          <Button type="button" size="sm" variant="outline" disabled={loading || !password.trim()} onClick={onPreview}>
            {uiText('onboarding_restorePreview')}
          </Button>
        </div>
      ) : preview.manifest ? (
        <>
          <div className="space-y-1 text-xs">
            <p className="font-medium text-foreground">
              {uiText('onboarding_restoreMeta', {
                device: preview.manifest.device_name || preview.manifest.device_id || '—',
                version: preview.manifest.app_version || '—',
                files: (preview.manifest.files?.length ?? 0).toLocaleString(locale),
              })}
            </p>
            <p className="text-muted-foreground">{formatTime(preview.manifest.created_at, locale)}</p>
            <p className="text-amber-600 dark:text-amber-400">{uiText('onboarding_restoreWarning')}</p>
          </div>
          <Button type="button" size="sm" disabled={restoring} onClick={onConfirm}>
            {uiText('onboarding_restoreConfirm')}
          </Button>
        </>
      ) : null}
    </SettingCard>
  )

  return (
    <div className="space-y-4">
      <ChoiceTabs value={source} onValueChange={val => { if (val === 'local' || val === 's3') setSource(val) }}>
        <TabsTrigger value="local"><AnimatedGlyph meaning="upload" />{uiText('onboarding_restoreLocal')}</TabsTrigger>
        <TabsTrigger value="s3"><AnimatedGlyph meaning="cloud-backup" />{uiText('onboarding_restoreS3')}</TabsTrigger>
      </ChoiceTabs>

      {source === 'local' && (
        <div className="space-y-3">
          <SettingCard>
            <SettingRow>
              <span className="truncate text-[13px] text-muted-foreground">
                {localPath || uiText('onboarding_localPickFile')}
              </span>
              <Button type="button" size="sm" variant="outline" disabled={localLoading || restoring} onClick={() => void pickLocalFile()}>
                <AnimatedGlyph meaning="folder" />{uiText('onboarding_localPickFile')}
              </Button>
            </SettingRow>
          </SettingCard>
          {localError && <FieldError>{localError}</FieldError>}
          {localPreview && renderPreviewCard(
            localPreview,
            localPassword,
            setLocalPassword,
            () => void previewLocal(),
            () => void confirmLocalRestore(),
            localLoading,
          )}
        </div>
      )}

      {source === 's3' && (
        <div className="space-y-3">
          <SettingCard>
            <SettingRow>
              <div className="flex items-center gap-1.5">
                <FieldLabel htmlFor="ob-s3-endpoint" className="font-normal">
                  {uiText('backupUI_endpoint')}
                </FieldLabel>
                <HoverCard openDelay={150} closeDelay={100}>
                  <HoverCardTrigger asChild>
                    <button
                      type="button"
                      aria-label={uiText('backupUI_endpointHelp')}
                      className="inline-flex size-4 items-center justify-center rounded-full text-muted-foreground/80 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <AnimatedGlyph meaning="circle-help" className="size-3 [&_svg]:size-3" />
                    </button>
                  </HoverCardTrigger>
                  <HoverCardContent align="start" className="w-72 space-y-1.5 text-xs leading-relaxed">
                    <div className="font-medium text-foreground">{uiText('backupUI_s3Endpoint')}</div>
                    <p className="text-muted-foreground">{uiText('backupUI_endpointHint')}</p>
                  </HoverCardContent>
                </HoverCard>
              </div>
              <Input
                id="ob-s3-endpoint"
                className="max-w-72"
                placeholder="https://<account>.r2.cloudflarestorage.com"
                value={endpoint}
                onChange={e => setEndpoint(e.target.value)}
              />
            </SettingRow>

            <SettingRow>
              <FieldLabel htmlFor="ob-s3-bucket" className="font-normal">
                {uiText('backupUI_bucket')}
              </FieldLabel>
              <Input
                id="ob-s3-bucket"
                className="max-w-72"
                placeholder={uiText('backupUI_bucketName')}
                value={bucket}
                onChange={e => setBucket(e.target.value)}
              />
            </SettingRow>

            <SettingRow>
              <div className="flex items-center gap-1.5">
                <FieldLabel htmlFor="ob-s3-prefix" className="font-normal">
                  {uiText('backupUI_prefix')}
                </FieldLabel>
                <HoverCard openDelay={150} closeDelay={100}>
                  <HoverCardTrigger asChild>
                    <button
                      type="button"
                      aria-label={uiText('backupUI_prefixHelp')}
                      className="inline-flex size-4 items-center justify-center rounded-full text-muted-foreground/80 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <AnimatedGlyph meaning="circle-help" className="size-3 [&_svg]:size-3" />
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
                id="ob-s3-prefix"
                className="max-w-72"
                placeholder={uiText('backupUI_optional')}
                value={prefix}
                onChange={e => setPrefix(e.target.value)}
              />
            </SettingRow>

            <SettingRow>
              <FieldLabel htmlFor="ob-s3-region" className="font-normal">
                {uiText('backupUI_region')}
              </FieldLabel>
              <Input
                id="ob-s3-region"
                className="max-w-72"
                placeholder={uiText('backupUI_regionHint')}
                value={region}
                onChange={e => setRegion(e.target.value)}
              />
            </SettingRow>

            <SettingRow>
              <FieldLabel htmlFor="ob-s3-ak" className="font-normal">
                Access Key
              </FieldLabel>
              <Input
                id="ob-s3-ak"
                className="max-w-72"
                placeholder="AKIA..."
                value={accessKey}
                onChange={e => setAccessKey(e.target.value)}
              />
            </SettingRow>

            <SettingRow>
              <FieldLabel htmlFor="ob-s3-sk" className="font-normal">
                Secret
              </FieldLabel>
              <Input
                id="ob-s3-sk"
                type="password"
                className="max-w-72"
                placeholder={configQuery.data?.has_s3_secret ? uiText('backupUI_unchanged') : 'Secret Access Key'}
                value={secretKey}
                onChange={e => setSecretKey(e.target.value)}
              />
            </SettingRow>

            <SettingRow>
              <div className="flex items-center gap-1.5">
                <FieldLabel id="ob-s3-path-style-label" className="font-normal">
                  {uiText('backupUI_access')}
                </FieldLabel>
                <HoverCard openDelay={150} closeDelay={100}>
                  <HoverCardTrigger asChild>
                    <button
                      type="button"
                      aria-label={uiText('backupUI_accessHelp')}
                      className="inline-flex size-4 items-center justify-center rounded-full text-muted-foreground/80 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <AnimatedGlyph meaning="circle-help" className="size-3 [&_svg]:size-3" />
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
                aria-labelledby="ob-s3-path-style-label"
                value={pathStyle ? 'path' : 'vhost'}
                onValueChange={value => setPathStyle(value === 'path')}
              >
                <TabsTrigger value="vhost">
                  <AnimatedGlyph meaning="earth" />
                  {uiText('backupUI_virtual')}
                </TabsTrigger>
                <TabsTrigger value="path">
                  <AnimatedGlyph meaning="folder" />
                  {uiText('backupUI_path')}
                </TabsTrigger>
              </ChoiceTabs>
            </SettingRow>

            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-3">
              <div className="min-w-0 flex-1">
                {s3Error && (
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <FieldError>{s3Error}</FieldError>
                    <Button type="button" variant="link" size="xs" className="h-auto p-0 text-xs" onClick={onOpenProxy}>
                      {uiText('onboarding_openProxy')}
                    </Button>
                  </div>
                )}
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={s3Connecting || !endpoint.trim() || !bucket.trim() || !accessKey.trim()}
                onClick={() => void connectAndListS3()}
              >
                {s3Connecting ? uiText('backupUI_testing') : uiText('onboarding_s3FetchList')}
              </Button>
            </div>
          </SettingCard>

          {remoteItems !== null && (
            remoteItems.length === 0 ? (
              <p className="text-xs text-muted-foreground">{uiText('onboarding_s3Empty')}</p>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-muted-foreground">{uiText('onboarding_s3SelectHint')}</p>
                <SettingCard>
                  <div className="max-h-40 divide-y divide-border overflow-y-auto">
                    {remoteItems.map(item => {
                      const active = item.key === selectedKey
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => { setSelectedKey(item.key); setRemotePreview(null); setRemotePreviewError('') }}
                          className={`flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-xs transition-colors ${active ? 'bg-accent/60 font-medium text-foreground' : 'hover:bg-muted/40 text-muted-foreground'}`}
                        >
                          <span className="truncate">{item.device_name || item.device_id || item.key}</span>
                          <span className="shrink-0 tabular-nums">
                            {formatTime(item.created_at, locale)} · {formatBytes(item.size_bytes, locale)}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </SettingCard>
                {selectedKey && !remotePreview && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      type="password"
                      className="flex-1 min-w-44"
                      value={remotePassword}
                      disabled={remoteLoading || restoring}
                      placeholder={uiText('onboarding_s3PasswordPlaceholder')}
                      onChange={e => setRemotePassword(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter' && remotePassword.trim()) void previewRemote() }}
                    />
                    <Button type="button" size="sm" variant="outline" disabled={remoteLoading || !remotePassword.trim()} onClick={() => void previewRemote()}>
                      {uiText('onboarding_restorePreview')}
                    </Button>
                  </div>
                )}
                {remotePreviewError && (
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <FieldError>{remotePreviewError}</FieldError>
                    <Button type="button" variant="link" size="xs" className="h-auto p-0 text-xs" onClick={onOpenProxy}>
                      {uiText('onboarding_openProxy')}
                    </Button>
                  </div>
                )}
                {remotePreview && renderPreviewCard(
                  remotePreview,
                  remotePassword,
                  setRemotePassword,
                  () => void previewRemote(),
                  () => void confirmRemoteRestore(),
                  remoteLoading,
                )}
              </div>
            )
          )}
        </div>
      )}
    </div>
  )
}
