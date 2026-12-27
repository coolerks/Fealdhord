import { useLocale, useUI } from '@/i18n'
import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Download, RefreshCw, RotateCw, ShieldCheck, X } from 'lucide-react'
import { AnimatedCollapse } from '@/components/ui/animated-collapse'
import { Button } from '@/components/ui/button'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { Switch } from '@/components/ui/switch'
import { TabsTrigger } from '@/components/ui/tabs'
import { toast } from '@/components/ui/toast-manager'
import { native } from '@/lib/native'
import {
  updaterClient,
  type ApplyResult,
  type Channel,
  type ProgressEvent,
  type UpdaterClient,
} from '@/lib/updater'
import { ReleaseNotesMarkdown } from './ReleaseNotesMarkdown'
import { SettingCard, SettingRow, SettingSection } from './settings-primitives'

const updaterStatusKey = ['updater-status'] as const

const channelOptions = (uiText: ReturnType<typeof useUI>) => [
  { value: 'stable', label: uiText('updaterPanel_stable'), keywords: ['stable', '正式', 'release'] },
  { value: 'beta', label: uiText('updaterPanel_beta'), keywords: ['beta', '测试', 'rc'] },
  { value: 'alpha', label: uiText('updaterPanel_alpha'), keywords: ['alpha', '预览', 'dev', 'nightly'] },
]

function formatBytes(locale: string, bytes: number): string {
  if (!bytes || bytes <= 0) return '0 MB'
  return `${(bytes / (1024 * 1024)).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MB`
}

function installKindLabel(kind: string, uiText: ReturnType<typeof useUI>): string {
  switch (kind) {
    case 'portable':
      return uiText('updaterPanel_portable')
    case 'installer':
      return uiText('updaterPanel_installer', { type: 'Setup' })
    case 'msi':
      return uiText('updaterPanel_installer', { type: 'MSI' })
    case 'app_bundle':
      return uiText('updaterPanel_bundle')
    case 'dmg':
      return uiText('updaterPanel_installer', { type: 'DMG' })
    case 'pkg':
      return uiText('updaterPanel_installer', { type: 'PKG' })
    case 'appimage':
      return 'AppImage'
    case 'deb':
      return uiText('updaterPanel_package', { type: 'DEB' })
    case 'rpm':
      return uiText('updaterPanel_package', { type: 'RPM' })
    case 'arch':
      return uiText('updaterPanel_package', { type: 'Arch' })
    case 'tar_gz':
      return uiText('updaterPanel_archive')
    default:
      return uiText('updaterPanel_dev')
  }
}

export function UpdateSection({ client = updaterClient }: { client?: UpdaterClient }) {
  const locale = useLocale()
  const t = useUI()
  const queryClient = useQueryClient()
  const statusQuery = useQuery({
    queryKey: updaterStatusKey,
    queryFn: () => client.getStatus(),
    retry: false,
  })

  const [liveProgress, setLiveProgress] = useState<ProgressEvent | null>(null)
  const [sourceModeDraft, setSourceModeDraft] = useState<'default' | 'custom' | null>(null)
  const [customURLDraft, setCustomURLDraft] = useState<string | null>(null)
  const [errorText, setErrorText] = useState<string>('')
  const [applyFeedback, setApplyFeedback] = useState<ApplyResult | null>(null)

  useEffect(() => {
    return client.onProgress((event) => {
      setLiveProgress(event)
      if (event.phase === 'ready' || event.phase === 'error') {
        void queryClient.invalidateQueries({ queryKey: updaterStatusKey })
      }
    })
  }, [client, queryClient])

  const status = statusQuery.data
  const config = status?.config
  const lastCheck = status?.last_check ?? null
  const progress = liveProgress ?? status?.progress ?? null
  const savedSourceMode: 'default' | 'custom' = config?.custom_base_url ? 'custom' : 'default'
  const sourceMode = sourceModeDraft ?? savedSourceMode
  const currentCustomURL = customURLDraft ?? config?.custom_base_url ?? ''
  const customURLDirty = customURLDraft !== null && customURLDraft.trim() !== (config?.custom_base_url ?? '')

  const saveConfigMutation = useMutation({
    mutationFn: (input: { channel: Channel; auto_check: boolean; auto_download: boolean; custom_base_url: string }) =>
      client.saveConfig(input),
    onSuccess: (saved) => {
      setErrorText('')
      setCustomURLDraft(null)
      setSourceModeDraft(saved.custom_base_url ? 'custom' : 'default')
      void queryClient.invalidateQueries({ queryKey: updaterStatusKey })
      toast.add({ title: t('updaterPanel_saved') })
    },
    onError: (err) => {
      setErrorText(String(err))
    },
  })

  const checkMutation = useMutation({
    mutationFn: () => client.check(),
    onSuccess: (res) => {
      setErrorText('')
      setApplyFeedback(null)
      void queryClient.invalidateQueries({ queryKey: updaterStatusKey })
      if (res.has_update) {
        toast.add({ title: t('updaterPanel_found', { version: res.tag || res.latest_version || '' }) })
      } else {
        toast.add({ title: t('updaterPanel_latest') })
      }
    },
    onError: (err) => {
      setErrorText(String(err))
    },
  })

  const downloadMutation = useMutation({
    mutationFn: () => client.download(),
    onSuccess: () => {
      setErrorText('')
      void queryClient.invalidateQueries({ queryKey: updaterStatusKey })
      toast.add({ title: t('updaterPanel_ready') })
    },
    onError: (err) => {
      setErrorText(String(err))
    },
  })

  const applyMutation = useMutation({
    mutationFn: () => client.apply(),
    onSuccess: (res) => {
      setErrorText('')
      setApplyFeedback(res)
      toast.add({ title: res.message })
    },
    onError: (err) => {
      toast.add({ title: t('updaterPanel_failed'), description: String(err), type: 'error' })
    },
  })

  const ignoreMutation = useMutation({
    mutationFn: (version: string) => client.ignoreVersion(version),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: updaterStatusKey })
      toast.add({ title: t('updaterPanel_ignored') })
    },
  })

  const isChecking = checkMutation.isPending || progress?.phase === 'checking'
  const isDownloading = downloadMutation.isPending || progress?.phase === 'downloading' || progress?.phase === 'verifying'
  const isReady = progress?.phase === 'ready' && (!lastCheck || progress.version === lastCheck.latest_version)

  function updateChannel(nextChannel: string) {
    if (!config) return
    saveConfigMutation.mutate({
      channel: nextChannel as Channel,
      auto_check: config.auto_check,
      auto_download: config.auto_download ?? true,
      custom_base_url: currentCustomURL.trim(),
    })
  }

  function updateAutoCheck(enabled: boolean) {
    if (!config) return
    saveConfigMutation.mutate({
      channel: config.channel,
      auto_check: enabled,
      auto_download: config.auto_download ?? true,
      custom_base_url: currentCustomURL.trim(),
    })
  }

  function updateAutoDownload(enabled: boolean) {
    if (!config) return
    saveConfigMutation.mutate({
      channel: config.channel,
      auto_check: config.auto_check,
      auto_download: enabled,
      custom_base_url: currentCustomURL.trim(),
    })
  }

  function updateSourceMode(nextMode: string) {
    const mode = nextMode === 'custom' ? 'custom' : 'default'
    setErrorText('')
    setSourceModeDraft(mode)
    if (mode === 'default') {
      setCustomURLDraft('')
      if (config && config.custom_base_url) {
        saveConfigMutation.mutate({
          channel: config.channel,
          auto_check: config.auto_check,
          auto_download: config.auto_download ?? true,
          custom_base_url: '',
        })
      }
    }
  }

  function saveCustomURL() {
    if (!config) return
    saveConfigMutation.mutate({
      channel: config.channel,
      auto_check: config.auto_check,
      auto_download: config.auto_download ?? true,
      custom_base_url: currentCustomURL.trim(),
    })
  }

  return (
    <SettingSection title={t('updaterPanel_title')}>
      <SettingCard>
        <SettingRow>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[13px]">
              <span>{t('updaterPanel_current', { version: status?.current_version ?? t('updaterPanel_loading') })}</span>
              {status?.install_kind && (
                <span className="rounded border border-border px-1.5 py-0.5 text-[11px] text-muted-foreground">
                  {installKindLabel(status.install_kind, t)}
                </span>
              )}
            </div>
            {config?.last_checked_at && (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t('reply_checked', {time:new Date(config.last_checked_at).toLocaleString(locale)})}
              </p>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isChecking || isDownloading}
            onClick={() => checkMutation.mutate()}
          >
            <RefreshCw className={`size-3.5 ${isChecking ? 'animate-spin' : ''}`} />
            {isChecking ? t('updaterPanel_checking') : t('updaterPanel_check')}
          </Button>
        </SettingRow>

        <SettingRow>
          <FieldLabel htmlFor="updater-channel" className="font-normal">{t('updaterPanel_channel')}</FieldLabel>
          <SearchableSelect
            id="updater-channel"
            label={t('updaterPanel_channel')}
            value={config?.channel ?? 'alpha'}
            onValueChange={updateChannel}
            options={channelOptions(t)}
            placeholder={t('updaterPanel_choose')}
            disabled={!config || saveConfigMutation.isPending}
          />
        </SettingRow>

        <SettingRow>
          <FieldLabel htmlFor="updater-auto-check" className="font-normal">{t('updaterPanel_autoCheck')}</FieldLabel>
          <Switch
            id="updater-auto-check"
            checked={config?.auto_check ?? true}
            onCheckedChange={updateAutoCheck}
            disabled={!config || saveConfigMutation.isPending}
          />
        </SettingRow>

        <SettingRow>
          <FieldLabel htmlFor="updater-auto-download" className="font-normal">{t('updaterPanel_autoDownload')}</FieldLabel>
          <Switch
            id="updater-auto-download"
            checked={config?.auto_download ?? true}
            onCheckedChange={updateAutoDownload}
            disabled={!config || saveConfigMutation.isPending}
          />
        </SettingRow>

        <SettingRow>
          <span className="text-[13px]">{t('updaterPanel_source')}</span>
          <ChoiceTabs value={sourceMode} onValueChange={updateSourceMode} aria-label={t('updaterPanel_source')}>
            <TabsTrigger value="default" disabled={!config || saveConfigMutation.isPending}>
              {t('updaterPanel_official')}
            </TabsTrigger>
            <TabsTrigger value="custom" disabled={!config || saveConfigMutation.isPending}>
              {t('common_custom')}
            </TabsTrigger>
          </ChoiceTabs>
        </SettingRow>

        <AnimatedCollapse open={sourceMode === 'custom'}>
          <div className="border-t border-border px-4 py-3">
            <Field>
              <FieldLabel htmlFor="updater-custom-url" className="sr-only">{t('updaterPanel_domain')}</FieldLabel>
              <div className="flex items-center gap-2">
                <Input
                  id="updater-custom-url"
                  value={currentCustomURL}
                  onChange={(e) => setCustomURLDraft(e.target.value)}
                  placeholder={status?.default_base_url || 'https://fealdhord.vercel.app'}
                  disabled={!config || saveConfigMutation.isPending}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!customURLDirty || saveConfigMutation.isPending}
                  onClick={saveCustomURL}
                >
                  {t('note_save')}
                </Button>
              </div>
              {errorText && <FieldError>{errorText}</FieldError>}
            </Field>
          </div>
        </AnimatedCollapse>

        {lastCheck?.has_update && (
          <div className="space-y-3 px-4 py-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[13px] font-semibold">
                  {t('updaterPanel_available', { version: lastCheck.tag || lastCheck.latest_version || '' })}
                </span>
                {lastCheck.fallback_used && (
                  <span className="rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">
                    {t('updaterPanel_fallback')}
                  </span>
                )}
              </div>
              {lastCheck.asset && (
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <ShieldCheck className="size-3.5 text-emerald-500" />
                  {formatBytes(locale, lastCheck.asset.size)} · {t('updaterPanel_checksum')}
                </span>
              )}
            </div>

            {lastCheck.notes && (
              <ReleaseNotesMarkdown notes={lastCheck.notes} className="max-h-40" />
            )}

            {isDownloading && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
                  <span>{progress?.phase === 'verifying' ? t('updaterPanel_verifying') : t('updaterPanel_downloading')}</span>
                  <span>
                    {formatBytes(locale, progress?.downloaded_bytes ?? 0)} / {formatBytes(locale, progress?.total_bytes ?? lastCheck.asset?.size ?? 0)} ({progress?.percent ?? 0}%)
                  </span>
                </div>
                <Progress value={progress?.percent ?? 0} />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {isDownloading ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    void client.cancelDownload()
                  }}
                >
                  <X className="size-3.5" />
                  {t('updaterPanel_cancel')}
                </Button>
              ) : isReady ? (
                <Button
                  type="button"
                  size="sm"
                  disabled={applyMutation.isPending}
                  onClick={() => applyMutation.mutate()}
                >
                  <RotateCw className="size-3.5" />
                  {lastCheck.can_self_replace ? t('updaterPanel_restart') : t('updaterPanel_open')}
                </Button>
              ) : lastCheck.asset ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => downloadMutation.mutate()}
                >
                  <Download className="size-3.5" />
                  {t('updaterPanel_download')}
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void native.openURL(lastCheck.release_url)
                  }}
                >
                  {t('updaterPanel_release')}
                </Button>
              )}

              {!lastCheck.ignored && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={ignoreMutation.isPending}
                  onClick={() => ignoreMutation.mutate(lastCheck.latest_version)}
                >
                  {t('common_skip')}
                </Button>
              )}
            </div>

            {applyFeedback?.command && (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs">
                <code className="truncate font-mono">{applyFeedback.command}</code>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    void native.copy(applyFeedback.command ?? '').then(() => {
                      toast.add({ title: t('updaterPanel_copied') })
                    })
                  }}
                >
                  {t('updaterPanel_copy')}
                </Button>
              </div>
            )}
          </div>
        )}
      </SettingCard>
    </SettingSection>
  )
}
