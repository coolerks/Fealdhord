import { useUI } from '@/i18n'
import { useEffect, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { access, accessErrorKey, status, type AccessStatus, type Rules } from '@/lib/access'
import { SettingSection } from './settings-primitives'

type AccessMessage = ReturnType<typeof accessErrorKey> | 'access_mismatch' | 'access_keep' | 'access_saved'

function PasswordForm({ info }: { info: AccessStatus }) {
  const t = useUI()
  const [error, setError] = useState<AccessMessage>()
  const [busy, setBusy] = useState(false)
  const [current, setCurrent] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const changing = info.authenticated && info.configured
  const login = !info.authenticated && info.configured
  const submit = async (action: string) => {
    setBusy(true)
    try {
      await access(action, { current, password })
      window.location.reload()
    } catch (e) { setError(accessErrorKey(e)); setBusy(false) }
  }
  return <form className="grid max-w-sm gap-3" onSubmit={e => {
    e.preventDefault()
    if (!login && password !== confirm) { setError('access_mismatch'); return }
    void submit(login ? 'login' : changing ? 'change' : 'setup')
  }}>
    {changing && <Input type="password" aria-label={t('access_current')} placeholder={t('access_current')} autoComplete="current-password" required value={current} onChange={e => setCurrent(e.target.value)} />}
    <Input type="password" aria-label={login ? t('access_password') : t('access_new')} placeholder={login ? t('access_password') : t('access_new')} autoComplete={login ? 'current-password' : 'new-password'} required value={password} onChange={e => setPassword(e.target.value)} />
    {!login && <Input type="password" aria-label={t('access_confirm')} placeholder={t('access_confirm')} autoComplete="new-password" required value={confirm} onChange={e => setConfirm(e.target.value)} />}
    {error && <p role="alert" className="text-sm text-destructive">{t(error)}</p>}
    <div className="flex flex-wrap gap-2">
      <Button disabled={busy} type="submit">{login ? t('access_login') : changing ? t('access_change') : t('access_set')}</Button>
      {changing && !info.web && <Button type="button" variant="outline" disabled={busy || !current} onClick={() => void submit('disable')}>{t('access_disable')}</Button>}
      {changing && <Button type="button" variant="outline" disabled={busy} onClick={() => void submit('logout')}>{info.web ? t('access_logout') : t('access_lock')}</Button>}
    </div>
  </form>
}

function RulesForm({ rules }: { rules: Rules }) {
  const t = useUI()
  const [hosts, setHosts] = useState((rules.hosts ?? []).join('\n'))
  const [origins, setOrigins] = useState((rules.origins ?? []).join('\n'))
  const [message, setMessage] = useState<AccessMessage>()
  const lines = (s: string) => s.split('\n').map(v => v.trim()).filter(Boolean)
  return <form className="mt-5 grid max-w-md gap-3" onSubmit={async e => {
    e.preventDefault()
    const next = { hosts: lines(hosts), origins: lines(origins) }
    if ((next.hosts.length && !next.hosts.includes(location.host)) || (next.origins.length && !next.origins.includes(location.origin))) {
      setMessage('access_keep'); return
    }
    try { await access('rules', { rules: next }); setMessage('access_saved') }
    catch (e) { setMessage(accessErrorKey(e)) }
  }}>
    <label>{t('access_hosts')}<Textarea value={hosts} placeholder={location.host} onChange={e => setHosts(e.target.value)} /></label>
    <label>{t('access_origins')}<Textarea value={origins} placeholder={location.origin} onChange={e => setOrigins(e.target.value)} /></label>
    <p className="text-xs text-muted-foreground">{t('access_help')}</p>
    <Button type="submit" variant="outline">{t('access_save')}</Button>
    <p role="status">{message && t(message)}</p>
  </form>
}

export function AccessSettings() {
  const t = useUI()
  const [info, setInfo] = useState<AccessStatus>()
  const [error,setError] = useState<AccessMessage>()
  useEffect(() => { void status().then(setInfo).catch(e => setError(accessErrorKey(e))) }, [])
  if (!info) return error ? <p role="alert">{t(error)}</p> : null
  return <SettingSection title={t('access_title')} settingId="general:access">
    <PasswordForm info={info} />
    {info.rules && <RulesForm rules={info.rules} />}
  </SettingSection>
}

export function AccessGate({ children }: { children: ReactNode }) {
  const t = useUI()
  const [info, setInfo] = useState<AccessStatus>()
  const [error, setError] = useState<AccessMessage>()
  useEffect(() => {
    const check = () => { void status().then(value => { setInfo(value); setError(undefined) }).catch(e => setError(accessErrorKey(e))) }
    check()
    window.addEventListener('focus', check)
    return () => window.removeEventListener('focus', check)
  }, [])
  if (!error && info?.authenticated) return children
  return <main className="grid h-dvh place-items-center bg-background text-foreground">
    <section className="grid w-full max-w-sm gap-5 rounded-xl border bg-card p-6 shadow-sm">
      <h1 className="text-xl font-semibold">{t('menu_product')}</h1>
      {error ? <><p role="alert">{t(error)}</p><Button onClick={() => location.reload()}>{t('reader_retry')}</Button></> : info && <>
        <h2>{info.configured ? t('access_enter') : t('access_setup')}</h2>
        <PasswordForm info={info} />
      </>}
    </section>
  </main>
}
