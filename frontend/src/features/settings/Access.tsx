import { useEffect, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { access, status, type AccessStatus, type Rules } from '@/lib/access'
import { SettingSection } from './settings-primitives'

function PasswordForm({ info }: { info: AccessStatus }) {
  const [error, setError] = useState('')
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
    } catch (e) { setError((e as Error).message); setBusy(false) }
  }
  return <form className="grid max-w-sm gap-3" onSubmit={e => {
    e.preventDefault()
    if (!login && password !== confirm) { setError('两次输入的密码不一致。'); return }
    void submit(login ? 'login' : changing ? 'change' : 'setup')
  }}>
    {changing && <Input type="password" aria-label="当前密码" placeholder="当前密码" autoComplete="current-password" required value={current} onChange={e => setCurrent(e.target.value)} />}
    <Input type="password" aria-label={login ? '密码' : '新密码'} placeholder={login ? '密码' : '新密码'} autoComplete={login ? 'current-password' : 'new-password'} required value={password} onChange={e => setPassword(e.target.value)} />
    {!login && <Input type="password" aria-label="确认密码" placeholder="确认密码" autoComplete="new-password" required value={confirm} onChange={e => setConfirm(e.target.value)} />}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex flex-wrap gap-2">
      <Button disabled={busy} type="submit">{login ? '登录' : changing ? '修改密码' : '设置密码'}</Button>
      {changing && !info.web && <Button type="button" variant="outline" disabled={busy || !current} onClick={() => void submit('disable')}>关闭密码保护</Button>}
      {changing && <Button type="button" variant="outline" disabled={busy} onClick={() => void submit('logout')}>{info.web ? '退出登录' : '锁定'}</Button>}
    </div>
  </form>
}

function RulesForm({ rules }: { rules: Rules }) {
  const [hosts, setHosts] = useState((rules.hosts ?? []).join('\n'))
  const [origins, setOrigins] = useState((rules.origins ?? []).join('\n'))
  const [message, setMessage] = useState('')
  const lines = (s: string) => s.split('\n').map(v => v.trim()).filter(Boolean)
  return <form className="mt-5 grid max-w-md gap-3" onSubmit={async e => {
    e.preventDefault()
    const next = { hosts: lines(hosts), origins: lines(origins) }
    if ((next.hosts.length && !next.hosts.includes(location.host)) || (next.origins.length && !next.origins.includes(location.origin))) {
      setMessage('请保留当前地址，避免失去访问权限。'); return
    }
    try { await access('rules', { rules: next }); setMessage('访问规则已保存。') }
    catch (e) { setMessage((e as Error).message) }
  }}>
    <label>允许的 Host<Textarea value={hosts} placeholder={location.host} onChange={e => setHosts(e.target.value)} /></label>
    <label>允许的 Origin<Textarea value={origins} placeholder={location.origin} onChange={e => setOrigins(e.target.value)} /></label>
    <p className="text-xs text-muted-foreground">每行一个地址，留空取消额外限制。失去访问时可修改 config/server.yaml 并重启。</p>
    <Button type="submit" variant="outline">保存访问规则</Button>
    <p role="status">{message}</p>
  </form>
}

export function AccessSettings() {
  const [info, setInfo] = useState<AccessStatus>()
  const [error,setError] = useState('')
  useEffect(() => { void status().then(setInfo).catch(e => setError(e.message)) }, [])
  if (!info) return error ? <p role="alert">{error}</p> : null
  return <SettingSection title="安全与访问" settingId="general:access">
    <PasswordForm info={info} />
    {info.rules && <RulesForm rules={info.rules} />}
  </SettingSection>
}

export function AccessGate({ children }: { children: ReactNode }) {
  const [info, setInfo] = useState<AccessStatus>()
  const [error, setError] = useState('')
  useEffect(() => {
    const check = () => { void status().then(value => { setInfo(value); setError('') }).catch(e => setError(e.message)) }
    check()
    window.addEventListener('focus', check)
    return () => window.removeEventListener('focus', check)
  }, [])
  if (!error && info?.authenticated) return children
  return <main className="grid h-dvh place-items-center bg-background text-foreground">
    <section className="grid w-full max-w-sm gap-5 rounded-xl border bg-card p-6 shadow-sm">
      <h1 className="text-xl font-semibold">折栈</h1>
      {error ? <><p role="alert">{error}</p><Button onClick={() => location.reload()}>重试</Button></> : info && <>
        <h2>{info.configured ? '请输入密码' : '设置管理员密码'}</h2>
        <PasswordForm info={info} />
      </>}
    </section>
  </main>
}
