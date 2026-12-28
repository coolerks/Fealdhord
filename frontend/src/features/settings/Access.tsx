import { useUI } from '@/i18n'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { access, accessErrorKey, status, type AccessStatus, type Rules } from '@/lib/access'
import { SettingCard, SettingRow, SettingSection } from './settings-primitives'

type AccessMessage = ReturnType<typeof accessErrorKey> | 'access_mismatch' | 'access_keep' | 'access_saved'
type PasswordAction = 'setup' | 'change' | 'disable'

function GatePasswordForm({ info }: { info: AccessStatus }) {
  const t = useUI()
  const [error, setError] = useState<AccessMessage>()
  const [busy, setBusy] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const login = info.configured
  const submit = async (action: string) => {
    setBusy(true)
    try {
      await access(action, { password })
      window.location.reload()
    } catch (e) { setError(accessErrorKey(e)); setBusy(false) }
  }
  return (
    <form className="grid gap-3" onSubmit={e => {
      e.preventDefault()
      if (!login && password !== confirm) { setError('access_mismatch'); return }
      void submit(login ? 'login' : 'setup')
    }}>
      <Input type="password" aria-label={login ? t('access_password') : t('access_new')} placeholder={login ? t('access_password') : t('access_new')} autoComplete={login ? 'current-password' : 'new-password'} required disabled={busy} value={password} onChange={e => setPassword(e.target.value)} />
      {!login && <Input type="password" aria-label={t('access_confirm')} placeholder={t('access_confirm')} autoComplete="new-password" required disabled={busy} value={confirm} onChange={e => setConfirm(e.target.value)} />}
      {error && <FieldError>{t(error)}</FieldError>}
      <Button disabled={busy} type="submit">{login ? t('access_login') : t('access_set')}</Button>
    </form>
  )
}

function PasswordDialog({
  action,
  onClose,
  onCloseAutoFocus,
}: {
  action: PasswordAction | null
  onClose: () => void
  onCloseAutoFocus?: (event: Event) => void
}) {
  const t = useUI()
  const [current, setCurrent] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<AccessMessage>()
  const [busy, setBusy] = useState(false)

  const handleClose = () => {
    if (busy) return
    setCurrent('')
    setPassword('')
    setConfirm('')
    setError(undefined)
    onClose()
  }

  const title = action === 'setup'
    ? t('access_set')
    : action === 'change'
      ? t('access_change')
      : action === 'disable'
        ? t('access_disable')
        : ''

  return (
    <Dialog open={action !== null} onOpenChange={open => { if (!open) handleClose() }}>
      {action !== null && (
        <DialogContent className="sm:max-w-sm" showCloseButton={!busy} onCloseAutoFocus={onCloseAutoFocus}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>
          <form className="grid gap-4" onSubmit={async e => {
            e.preventDefault()
            if (busy) return
            if (action !== 'disable' && password !== confirm) {
              setError('access_mismatch')
              return
            }
            setBusy(true)
            setError(undefined)
            try {
              const payload = action === 'setup'
                ? { password }
                : action === 'change'
                  ? { current, password }
                  : { current }
              await access(action, payload)
              window.location.reload()
            } catch (err) {
              setError(accessErrorKey(err))
              setBusy(false)
            }
          }}>
            {action !== 'setup' && (
              <Field>
                <FieldLabel htmlFor="access-current-password">{t('access_current')}</FieldLabel>
                <Input
                  id="access-current-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  disabled={busy}
                  value={current}
                  onChange={e => { setCurrent(e.target.value); if (error) setError(undefined) }}
                />
              </Field>
            )}
            {action !== 'disable' && (
              <>
                <Field>
                  <FieldLabel htmlFor="access-new-password">{t('access_new')}</FieldLabel>
                  <Input
                    id="access-new-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    disabled={busy}
                    value={password}
                    onChange={e => { setPassword(e.target.value); if (error) setError(undefined) }}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="access-confirm-password">{t('access_confirm')}</FieldLabel>
                  <Input
                    id="access-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    disabled={busy}
                    value={confirm}
                    onChange={e => { setConfirm(e.target.value); if (error) setError(undefined) }}
                  />
                </Field>
              </>
            )}
            {error && <FieldError>{t(error)}</FieldError>}
            <DialogFooter>
              <Button type="button" variant="outline" disabled={busy} onClick={handleClose}>
                {t('list_cancel')}
              </Button>
              <Button type="submit" variant={action === 'disable' ? 'destructive' : 'default'} disabled={busy}>
                {title}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      )}
    </Dialog>
  )
}

function RulesForm({ rules }: { rules: Rules }) {
  const t = useUI()
  const [hosts, setHosts] = useState((rules.hosts ?? []).join('\n'))
  const [origins, setOrigins] = useState((rules.origins ?? []).join('\n'))
  const [message, setMessage] = useState<AccessMessage>()
  const [saving, setSaving] = useState(false)
  const lines = (s: string) => s.split('\n').map(v => v.trim()).filter(Boolean)
  return (
    <form className="space-y-3.5 px-3.5 py-3.5" onSubmit={async e => {
      e.preventDefault()
      if (saving) return
      const next = { hosts: lines(hosts), origins: lines(origins) }
      if ((next.hosts.length && !next.hosts.includes(location.host)) || (next.origins.length && !next.origins.includes(location.origin))) {
        setMessage('access_keep')
        return
      }
      setSaving(true)
      try {
        await access('rules', { rules: next })
        setMessage('access_saved')
      } catch (err) {
        setMessage(accessErrorKey(err))
      } finally {
        setSaving(false)
      }
    }}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="access-hosts">{t('access_hosts')}</FieldLabel>
          <Textarea
            id="access-hosts"
            rows={3}
            spellCheck={false}
            disabled={saving}
            className="font-mono text-xs"
            value={hosts}
            placeholder={location.host}
            onChange={e => { setHosts(e.target.value); if (message) setMessage(undefined) }}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="access-origins">{t('access_origins')}</FieldLabel>
          <Textarea
            id="access-origins"
            rows={3}
            spellCheck={false}
            disabled={saving}
            className="font-mono text-xs"
            value={origins}
            placeholder={location.origin}
            onChange={e => { setOrigins(e.target.value); if (message) setMessage(undefined) }}
          />
        </Field>
      </div>
      <p className="text-xs text-muted-foreground">{t('access_help')}</p>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          {message && (
            message === 'access_saved'
              ? <p role="status" className="text-xs text-muted-foreground">{t(message)}</p>
              : <FieldError>{t(message)}</FieldError>
          )}
        </div>
        <Button type="submit" size="sm" variant="outline" disabled={saving}>
          {t('access_save')}
        </Button>
      </div>
    </form>
  )
}

export function AccessSettings() {
  const t = useUI()
  const [info, setInfo] = useState<AccessStatus>()
  const [error, setError] = useState<AccessMessage>()
  const [action, setAction] = useState<PasswordAction | null>(null)
  const [logoutBusy, setLogoutBusy] = useState(false)
  const [logoutError, setLogoutError] = useState<AccessMessage>()
  const triggerRef = useRef<HTMLButtonElement | null>(null)

  const load = () => {
    setError(undefined)
    void status().then(setInfo).catch(e => setError(accessErrorKey(e)))
  }

  useEffect(() => {
    void status().then(value => { setInfo(value); setError(undefined) }).catch(e => setError(accessErrorKey(e)))
  }, [])

  const openDialog = (next: PasswordAction, trigger: HTMLButtonElement) => {
    triggerRef.current = trigger
    setLogoutError(undefined)
    setAction(next)
  }

  const handleLogout = async () => {
    setLogoutBusy(true)
    setLogoutError(undefined)
    try {
      await access('logout', {})
      window.location.reload()
    } catch (e) {
      setLogoutError(accessErrorKey(e))
      setLogoutBusy(false)
    }
  }

  if (!info) {
    if (!error) return null
    return (
      <SettingSection title={t('access_title')} settingId="general:access">
        <SettingCard>
          <SettingRow>
            <FieldError>{t(error)}</FieldError>
            <Button type="button" size="sm" variant="outline" onClick={load}>
              {t('reader_retry')}
            </Button>
          </SettingRow>
        </SettingCard>
      </SettingSection>
    )
  }

  return (
    <SettingSection title={t('access_title')} settingId="general:access">
      <SettingCard>
        <SettingRow>
          <span className="text-sm leading-snug text-foreground">{t('access_password')}</span>
          <div className="flex flex-wrap items-center gap-2">
            {!info.configured ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={e => openDialog('setup', e.currentTarget)}
              >
                {t('access_set')}
              </Button>
            ) : (
              <>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={logoutBusy}
                  onClick={e => openDialog('change', e.currentTarget)}
                >
                  {t('access_change')}
                </Button>
                {!info.web && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={logoutBusy}
                    onClick={e => openDialog('disable', e.currentTarget)}
                  >
                    {t('access_disable')}
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={logoutBusy}
                  onClick={() => void handleLogout()}
                >
                  {info.web ? t('access_logout') : t('access_lock')}
                </Button>
              </>
            )}
          </div>
        </SettingRow>
        {logoutError && (
          <SettingRow>
            <FieldError>{t(logoutError)}</FieldError>
          </SettingRow>
        )}
        {info.rules && <RulesForm rules={info.rules} />}
      </SettingCard>
      <PasswordDialog
        action={action}
        onClose={() => setAction(null)}
        onCloseAutoFocus={event => {
          const trigger = triggerRef.current
          if (trigger && trigger.isConnected) {
            event.preventDefault()
            trigger.focus()
          }
        }}
      />
    </SettingSection>
  )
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
  return (
    <main className="grid h-dvh place-items-center bg-background text-foreground">
      <section className="grid w-full max-w-sm gap-5 rounded-xl border bg-card p-6 shadow-sm">
        <h1 className="text-xl font-semibold">{t('menu_product')}</h1>
        {error ? <><FieldError>{t(error)}</FieldError><Button onClick={() => location.reload()}>{t('reader_retry')}</Button></> : info && <>
          <h2>{info.configured ? t('access_enter') : t('access_setup')}</h2>
          <GatePasswordForm info={info} />
        </>}
      </section>
    </main>
  )
}
