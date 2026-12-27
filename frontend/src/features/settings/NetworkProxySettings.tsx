import { useUI } from '@/i18n'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Globe } from 'lucide-react'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { TabsTrigger } from '@/components/ui/tabs'
import * as netproxyAPI from '../../../bindings/github.com/coolerks/Fealdhord/internal/netproxy/service'
import type { Config, UpdateInput } from '../../../bindings/github.com/coolerks/Fealdhord/internal/netproxy/models'
import { SettingCard, SettingRow, SettingSection } from './settings-primitives'

const networkProxyKey = ['network-proxy'] as const

const schemeOptions = [
  { value: 'http', label: 'HTTP', keywords: ['http', 'https'] },
  { value: 'socks5', label: 'SOCKS5', keywords: ['socks', 'socks5', 'socks5h'] },
]

interface DraftState {
  mode: string
  scheme: string
  host: string
  port: string
  username: string
  password: string
  clearPassword: boolean
}

function draftFromConfig(config: Config): DraftState {
  return {
    mode: config.mode || 'system',
    scheme: config.scheme === 'socks5' ? 'socks5' : 'http',
    host: config.host ?? '',
    port: config.port ?? '',
    username: config.username ?? '',
    password: '',
    clearPassword: false,
  }
}

function parsePastedProxyAddress(raw: string): { scheme?: 'http' | 'socks5'; host: string; port?: string } | null {
  const trimmed = raw.trim()
  if (!trimmed.includes('://')) return null
  try {
    const parsed = new URL(trimmed)
    const protocol = parsed.protocol.replace(/:$/u, '').toLowerCase()
    const scheme = protocol === 'socks5' || protocol === 'socks5h' ? 'socks5' : protocol === 'http' ? 'http' : undefined
    if (!parsed.hostname) return null
    return {
      scheme,
      host: parsed.hostname.replace(/^\[|\]$/gu, ''),
      port: parsed.port || undefined,
    }
  } catch {
    return null
  }
}

function saveErrorMessage(error: Error, t: ReturnType<typeof useUI>): string {
  const message = String(error)
  if (message.includes('InvalidProxyHost')) return t('proxy_hostError')
  if (message.includes('InvalidProxyPort')) return t('proxy_portError')
  if (message.includes('InvalidProxyAuth')) return t('proxy_authError')
  if (message.includes('InvalidProxyScheme')) return t('proxy_protocolError')
  if (message.includes('ProxyCredentialError')) return t('proxy_credentialError')
  if (message.includes('ProxyStorageError')) return t('proxy_storageError')
  return t('proxy_error')
}

export function NetworkProxySettings() {
  const t = useUI()
  const cache = useQueryClient()
  const query = useQuery({
    queryKey: networkProxyKey,
    queryFn: () => netproxyAPI.Get(),
    retry: false,
  })
  const [draft, setDraft] = useState<DraftState | null>(null)

  const saved = query.data
  const current: DraftState = draft ?? (saved ? draftFromConfig(saved) : {
    mode: 'system',
    scheme: 'http',
    host: '',
    port: '',
    username: '',
    password: '',
    clearPassword: false,
  })

  const save = useMutation({
    mutationFn: (input: UpdateInput) => netproxyAPI.Save(input),
    onSuccess: async next => {
      await cache.cancelQueries({ queryKey: networkProxyKey })
      cache.setQueryData(networkProxyKey, next)
      setDraft(null)
    },
  })

  const passwordSet = Boolean(saved?.passwordSet) && !current.clearPassword
  const isCustom = current.mode === 'custom'
  const isDirty = Boolean(saved) && (
    current.mode !== (saved?.mode || 'system') ||
    current.scheme !== (saved?.scheme === 'socks5' ? 'socks5' : 'http') ||
    current.host.trim() !== (saved?.host ?? '') ||
    current.port.trim() !== (saved?.port ?? '') ||
    current.username.trim() !== (saved?.username ?? '') ||
    current.password !== '' ||
    current.clearPassword
  )

  function patchDraft(patch: Partial<DraftState>) {
    if (save.isError) save.reset()
    setDraft(prev => ({ ...(prev ?? current), ...patch }))
  }

  function handleModeChange(nextMode: string) {
    if (!saved || save.isPending || nextMode === current.mode) return
    if (save.isError) save.reset()
    if (nextMode === 'custom') {
      setDraft({ ...current, mode: 'custom' })
      return
    }
    const nextDraft: DraftState = { ...current, mode: nextMode }
    setDraft(nextDraft)
    save.mutate({
      mode: nextMode,
      scheme: nextDraft.scheme,
      host: nextDraft.host.trim(),
      port: nextDraft.port.trim(),
      username: nextDraft.username.trim(),
      password: nextDraft.password,
      clearPassword: nextDraft.clearPassword,
    })
  }

  function handleHostChange(value: string) {
    const parsed = parsePastedProxyAddress(value)
    if (parsed) {
      patchDraft({
        scheme: parsed.scheme ?? current.scheme,
        host: parsed.host,
        port: parsed.port ?? current.port,
      })
      return
    }
    patchDraft({ host: value })
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!saved || save.isPending) return
    save.mutate({
      mode: 'custom',
      scheme: current.scheme,
      host: current.host.trim(),
      port: current.port.trim(),
      username: current.username.trim(),
      password: current.password,
      clearPassword: current.clearPassword,
    })
  }

  const errorText = save.error ? saveErrorMessage(save.error, t) : ''

  return (
    <SettingSection settingId="general:network-proxy" title={t('proxy_title')}>
      <SettingCard>
        <SettingRow>
          <FieldLabel id="network-proxy-mode-label" className="font-normal">{t('proxy_mode')}</FieldLabel>
          {query.isError ? (
            <Button size="sm" variant="outline" onClick={() => void query.refetch()}>{t('reader_retry')}</Button>
          ) : (
            <ChoiceTabs
              disabled={!saved || save.isPending}
              value={current.mode}
              onValueChange={handleModeChange}
              aria-labelledby="network-proxy-mode-label"
            >
              <TabsTrigger value="system"><AnimatedGlyph meaning="monitor-cog" />{t('proxy_system')}</TabsTrigger>
              <TabsTrigger value="custom"><AnimatedGlyph icon={Globe} />{t('proxy_enable')}</TabsTrigger>
              <TabsTrigger value="off"><AnimatedGlyph meaning="x" />{t('reply_off')}</TabsTrigger>
            </ChoiceTabs>
          )}
        </SettingRow>

        {query.isError && (
          <SettingRow>
            <FieldError>{t('proxy_load')}</FieldError>
          </SettingRow>
        )}

        {isCustom && saved && (
          <form className="space-y-3.5 px-3.5 py-3.5" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[7.5rem_minmax(0,1fr)_6.5rem]">
              <Field>
                <FieldLabel htmlFor="network-proxy-scheme">{t('proxy_protocol')}</FieldLabel>
                <SearchableSelect
                  id="network-proxy-scheme"
                  label={t('proxy_scheme')}
                  className="w-full"
                  disabled={save.isPending}
                  value={current.scheme}
                  options={schemeOptions}
                  onValueChange={scheme => patchDraft({ scheme })}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="network-proxy-host">{t('proxy_host')}</FieldLabel>
                <Input
                  id="network-proxy-host"
                  required
                  spellCheck={false}
                  autoComplete="off"
                  disabled={save.isPending}
                  placeholder="127.0.0.1"
                  value={current.host}
                  onChange={event => handleHostChange(event.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="network-proxy-port">{t('proxy_port')}</FieldLabel>
                <Input
                  id="network-proxy-port"
                  required
                  inputMode="numeric"
                  spellCheck={false}
                  autoComplete="off"
                  disabled={save.isPending}
                  placeholder="7890"
                  value={current.port}
                  onChange={event => patchDraft({ port: event.target.value })}
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="network-proxy-username">{t('proxy_username')}</FieldLabel>
                <Input
                  id="network-proxy-username"
                  autoComplete="off"
                  disabled={save.isPending}
                  value={current.username}
                  onChange={event => patchDraft({ username: event.target.value })}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="network-proxy-password">{t('proxy_password')}</FieldLabel>
                <Input
                  id="network-proxy-password"
                  type="password"
                  autoComplete="off"
                  disabled={save.isPending}
                  placeholder={passwordSet ? t('proxy_saved') : ''}
                  value={current.password}
                  onChange={event => patchDraft({ password: event.target.value, clearPassword: false })}
                />
                {passwordSet && (
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    className="w-fit"
                    disabled={save.isPending}
                    onClick={() => patchDraft({ password: '', clearPassword: true })}
                  >
                    {t('proxy_clear')}
                  </Button>
                )}
              </Field>
            </div>

            {errorText && <FieldError>{errorText}</FieldError>}

            <div className="flex items-center justify-end gap-2">
              {isDirty && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={save.isPending}
                  onClick={() => {
                    save.reset()
                    setDraft(null)
                  }}
                >
                  {t('list_cancel')}
                </Button>
              )}
              <Button
                type="submit"
                size="sm"
                disabled={save.isPending || !current.host.trim() || !current.port.trim() || !isDirty}
              >
                {save.isPending ? t('proxy_saving') : t('note_save')}
              </Button>
            </div>
          </form>
        )}

        {!isCustom && errorText && (
          <SettingRow>
            <FieldError>{errorText}</FieldError>
          </SettingRow>
        )}
      </SettingCard>
    </SettingSection>
  )
}
