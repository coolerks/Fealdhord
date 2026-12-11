import { useEffect, useRef, useState } from 'react'
import { ConfirmDialog } from '@/features/settings/settings-primitives'
import type { ConfirmRestrictedFeed } from '@/lib/rss-api'

type Pending = {
  target: string
  recurring: boolean
}

export function useRestrictedFeedConfirmation() {
  const [pending, setPending] = useState<Pending | null>(null)

  const active = useRef(false)
  const resolvePending = useRef<((allowed: boolean) => void) | null>(null)

  useEffect(() => {
    active.current = true
    return () => {
      active.current = false
      resolvePending.current?.(false)
      resolvePending.current = null
    }
  }, [])

  const confirm: ConfirmRestrictedFeed = (target, recurring) =>
    new Promise(resolve => {
      if (!active.current || resolvePending.current) {
        resolve(false)
        return
      }
      resolvePending.current = resolve
      setPending({ target, recurring })
    })

  function close(allowed: boolean) {
    const resolve = resolvePending.current
    resolvePending.current = null
    setPending(null)
    resolve?.(allowed)
  }

  const dialog = pending && (
    <ConfirmDialog
      open
      title="允许访问受限订阅地址？"
      description={`${pending.target}。该地址可能访问这台电脑上的服务或局域网设备。${pending.recurring ? '保存后，折栈会在刷新此订阅时再次连接已确认的目标。' : '此次确认仅用于查找订阅。'}`}
      confirmLabel="确认访问"
      onOpenChange={open => { if (!open) close(false) }}
      onConfirm={() => close(true)}
    />
  )

  return { confirm, dialog }
}
