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

function saveErrorMessage(error: Error): string {
  const message = String(error)
  if (message.includes('InvalidProxyHost')) return '请输入有效的代理服务器地址。'
  if (message.includes('InvalidProxyPort')) return '请输入 1 到 65535 之间的有效端口。'
  if (message.includes('InvalidProxyAuth')) return '填写密码时必须同时填写用户名，且不能包含非法字符。'
  if (message.includes('InvalidProxyScheme')) return '仅支持 HTTP 或 SOCKS5 代理协议。'
  if (message.includes('ProxyCredentialError')) return '无法访问系统钥匙串以保存代理密码。'
  if (message.includes('ProxyStorageError')) return '保存网络代理配置失败，请检查数据目录权限。'
  return '保存网络代理设置失败，请重试。'
}

export function NetworkProxySettings() {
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

  const errorText = save.error ? saveErrorMessage(save.error) : ''

  return (
    <SettingSection settingId="general:network-proxy" title="网络代理">
      <SettingCard>
        <SettingRow>
          <FieldLabel id="network-proxy-mode-label" className="font-normal">代理模式</FieldLabel>
          {query.isError ? (
            <Button size="sm" variant="outline" onClick={() => void query.refetch()}>重试</Button>
          ) : (
            <ChoiceTabs
              disabled={!saved || save.isPending}
              value={current.mode}
              onValueChange={handleModeChange}
              aria-labelledby="network-proxy-mode-label"
            >
              <TabsTrigger value="system"><AnimatedGlyph meaning="monitor-cog" />遵循系统</TabsTrigger>
              <TabsTrigger value="custom"><AnimatedGlyph icon={Globe} />启用代理</TabsTrigger>
              <TabsTrigger value="off"><AnimatedGlyph meaning="x" />关闭</TabsTrigger>
            </ChoiceTabs>
          )}
        </SettingRow>

        {query.isError && (
          <SettingRow>
            <FieldError>无法读取网络代理设置。</FieldError>
          </SettingRow>
        )}

        {isCustom && saved && (
          <form className="space-y-3.5 px-3.5 py-3.5" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[7.5rem_minmax(0,1fr)_6.5rem]">
              <Field>
                <FieldLabel htmlFor="network-proxy-scheme">协议</FieldLabel>
                <SearchableSelect
                  id="network-proxy-scheme"
                  label="代理协议"
                  className="w-full"
                  disabled={save.isPending}
                  value={current.scheme}
                  options={schemeOptions}
                  onValueChange={scheme => patchDraft({ scheme })}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="network-proxy-host">地址</FieldLabel>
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
                <FieldLabel htmlFor="network-proxy-port">端口</FieldLabel>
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
                <FieldLabel htmlFor="network-proxy-username">用户名（选填）</FieldLabel>
                <Input
                  id="network-proxy-username"
                  autoComplete="off"
                  disabled={save.isPending}
                  value={current.username}
                  onChange={event => patchDraft({ username: event.target.value })}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="network-proxy-password">密码（选填）</FieldLabel>
                <Input
                  id="network-proxy-password"
                  type="password"
                  autoComplete="off"
                  disabled={save.isPending}
                  placeholder={passwordSet ? '已保存' : ''}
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
                    清除已保存密码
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
                  取消
                </Button>
              )}
              <Button
                type="submit"
                size="sm"
                disabled={save.isPending || !current.host.trim() || !current.port.trim() || !isDirty}
              >
                {save.isPending ? '正在保存…' : '保存'}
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
