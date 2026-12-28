import { useLocale, useUI } from '@/i18n'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'
import { Progress } from '@/components/ui/progress'
import { SettingCard, StatusBadge } from './settings-primitives'
import { useEffect, useRef, useState } from 'react'
import { desktopAPI } from '../../lib/api'
import type { Info, OperationSnapshot } from '../../lib/api'
import { mergeSnapshot } from '../../lib/operation-state'


export default function DiagnosticPanel() {
  const uiText = useUI()
  const locale = useLocale()
  const statusLabels: Record<string, string> = { running: uiText('aboutUI_running'), cancelled: uiText('delivery_cancelled'), succeeded: uiText('aboutUI_done') }
  const [info, setInfo] = useState<Info | null>(null)
  const [operation, setOperation] = useState<OperationSnapshot | null>(null)
  const [error, setError] = useState<string | { key: Parameters<typeof uiText>[0] }>('')
  const [pending, setPending] = useState(false)
  const mounted = useRef(false)
  const currentID = useRef<string | null>(null)
  const starting = useRef(false)
  const earlyEvents = useRef(new Map<string, OperationSnapshot>())
  const busy = pending || operation?.status === 'running'

  useEffect(() => {
    mounted.current = true
    const unsubscribe = desktopAPI.subscribe(snapshot => {
      if (starting.current) {
        earlyEvents.current.set(snapshot.operation_id, mergeSnapshot(earlyEvents.current.get(snapshot.operation_id) ?? null, snapshot))
      } else if (currentID.current === snapshot.operation_id) {
        setOperation(current => mergeSnapshot(current, snapshot))
      }
    })
    desktopAPI.info().then(value => { if (mounted.current) setInfo(value) }).catch(() => {
      if (mounted.current) setError({ key: 'aboutUI_connectionError' })
    })
    return () => { mounted.current = false; unsubscribe() }
  }, [])

  // 快照恢复防止事件丢失令 UI 永远停留在工作中。
  useEffect(() => {
    if (operation?.status !== 'running') return
    let disposed = false
    const id = operation.operation_id
    const timer = window.setInterval(() => {
      desktopAPI.snapshot(id).then(snapshot => {
        if (!disposed && currentID.current === id) setOperation(current => mergeSnapshot(current, snapshot))
      }).catch(() => { if (!disposed) setError({ key: 'aboutUI_syncError' }) })
    }, 1000)
    return () => { disposed = true; window.clearInterval(timer) }
  }, [operation?.operation_id, operation?.status])

  async function start() {
    if (starting.current || busy) return
    starting.current = true
    earlyEvents.current.clear()
    setPending(true)
    setError('')
    try {
      const snapshot = await desktopAPI.start()
      const early = earlyEvents.current.get(snapshot.operation_id)
      currentID.current = snapshot.operation_id
      if (mounted.current) setOperation(mergeSnapshot(snapshot, early ?? snapshot))
    } catch (cause) {
      if (mounted.current) setError(cause instanceof Error ? cause.message : { key: 'aboutUI_startError' })
    } finally {
      starting.current = false
      earlyEvents.current.clear()
      if (mounted.current) setPending(false)
    }
  }

  async function cancel() {
    if (!operation || pending) return
    setPending(true)
    setError('')
    try {
      const snapshot = await desktopAPI.cancel(operation.operation_id)
      if (mounted.current) setOperation(current => mergeSnapshot(current, snapshot))
    } catch (cause) {
      if (mounted.current) setError(cause instanceof Error ? cause.message : { key: 'aboutUI_cancelError' })
    } finally {
      if (mounted.current) setPending(false)
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium">{uiText('aboutUI_status')}</span>
        <StatusBadge tone={info ? 'active' : 'muted'}>{info ? uiText('aboutUI_connected') : uiText('aboutUI_connecting')}</StatusBadge>
      </div>
      {info && (
        <SettingCard>
          <dl className="grid grid-cols-1 divide-y divide-border text-[13px] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="px-3.5 py-2.5">
              <dt className="text-[11px] text-muted-foreground">{uiText('aboutUI_version')}</dt>
              <dd className="mt-0.5 font-medium tabular-nums">{info.version}</dd>
            </div>
            <div className="px-3.5 py-2.5">
              <dt className="text-[11px] text-muted-foreground">{uiText('aboutUI_platform')}</dt>
              <dd className="mt-0.5 font-medium">{info.platform} / {info.architecture}</dd>
            </div>
            <div className="px-3.5 py-2.5">
              <dt className="text-[11px] text-muted-foreground">{uiText('aboutUI_framework')}</dt>
              <dd className="mt-0.5 font-medium">Wails {info.wails_version}</dd>
            </div>
          </dl>
        </SettingCard>
      )}
      <SettingCard divided={false} className="space-y-3 p-3.5">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span role="status">{operation ? statusLabels[operation.status] ?? operation.status : uiText('aboutUI_idle')}</span>
          <span className="tabular-nums">{operation ? `${operation.completed.toLocaleString(locale)} / ${operation.total.toLocaleString(locale)}` : uiText('aboutUI_estimate')}</span>
        </div>
        <Progress aria-label={uiText('aboutUI_progress')} max={operation?.total ?? 20} value={operation?.completed ?? 0} />
        <div className="flex flex-wrap gap-2 pt-1">
          <Button size="sm" onClick={() => { void start() }} disabled={!info || busy}>{uiText('aboutUI_start')}</Button>
          <Button size="sm" variant="outline" onClick={() => { void cancel() }} disabled={operation?.status !== 'running' || pending}>{uiText('aboutUI_cancel')}</Button>
        </div>
      </SettingCard>
      {error && <FieldError>{typeof error === 'string' ? error : uiText(error.key)}</FieldError>}
    </section>
  )
}
